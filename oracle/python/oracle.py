#!/usr/bin/env python3
"""P018 DualChannel independent Reference Oracle (T003).

Python 3.12+ standard library ONLY. This file is an independent
implementation: it does not import any TypeScript production code, does
not call any production HTTP API, and does not share canonicalize /
path-extractor / fact-matcher / classify code with the product. It reads
fixture truth files and capture envelopes itself, extracts values,
compares them, and classifies each fact.

Classification (PROJECT_BOOK §5.6):
  PRESERVED / MISSING / DUPLICATED / REWRITTEN / CONFLICTED /
  EXPECTED_CLIENT_HANDLED / CAPTURE_INCOMPLETE

Rules (deterministic, hand-written here):
  * Source first: values are read from the captured MCP result via the
    fact's sourcePaths. If two source paths carry different values for
    the same fact, the fact is CONFLICTED (source-level).
  * If no post-tool Provider request exists (envelope says the chosen
    Provider request carries no tool message): EXPECTED_CLIENT_HANDLED
    when the fixture disposition says so, else CAPTURE_INCOMPLETE.
  * Cline form (tool message is a JSON string of the full MCP result):
    path-aware comparison, type-sensitive (42 != "42", null is a value,
    not "missing"). A value present at an undeclared path still counts
    as PRESERVED (with a path-mismatch note). More occurrences than the
    client-specific allowed multiplicity is DUPLICATED. Two different
    values at the fact's paths is CONFLICTED. One different value at
    the fact's path is REWRITTEN. Multiplicity counts only occurrences
    attributable to this fact: a same-valued leaf at a path where the
    source carries the same value is a different source field (e.g.
    height:1 next to width:1), not another copy of this fact. A string
    leaf that parses as JSON carries the values inside it (a content
    block holding '{"total": 55.25}' carries the number 55.25).
  * Goose form (tool message is flattened plain text): substring
    presence counting for strings; standalone-token counting for
    numbers, booleans and null, so a digit inside a longer token (e.g.
    "2" inside "DCF-026-A") is not mistaken for the value. A missing
    value is REWRITTEN (not MISSING) only when the local text slot that
    held the value is filled with something else; otherwise MISSING.
  * Protocol-error fixtures (source is a JSON-RPC error object): the
    clients render the error as text, so code/message facts are matched
    by substring presence of their JSON form in the tool-message text.
    Multiplicity is counted per tool message, not per substring
    occurrence, because a client's error wrapper may echo the code
    inside one rendering (Goose: "-32603: -32602: MCP error -32602:").
  * Image facts: expectedValue is the SHA-256 of the 1x1 placeholder
    bytes. PRESERVED if the exact base64 data (hash matches) is found,
    or if the MIME string is retained in a text placeholder (only when
    "image-placeholder" is an allowed representation). Otherwise
    MISSING, or REWRITTEN when an image block with the same MIME but
    different data is present.
  * Optional facts (required=false) whose source path is absent:
    PRESERVED when consistently absent in the provider request,
    REWRITTEN when a value is invented at that path.

Usage:
  python3 oracle/python/oracle.py --verify fixtures/ captures/
Exit 0 iff every envelope was read and every fact classified (prediction
agreement is reported, not gated: predictions are observations).
Prints a human summary and a final line: CANONICAL_SHA256=<hex> over
the canonical analysis (timestamps, runIds, ports, PIDs and absolute
paths excluded), which hash:replay uses. The provider-body contribution
to that hash is NOT the raw body hash: it is the hash of the body after
provider-body normalization (see normalize_provider_body, rules N1-N6),
because clients inject wall-clock timestamps into the request body.
The raw providerBodySha256 is still recorded untouched in analysis.json
for evidence integrity; only the canonical hash uses the normalized form.
"""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

CLASSES = (
    "PRESERVED",
    "MISSING",
    "DUPLICATED",
    "REWRITTEN",
    "CONFLICTED",
    "EXPECTED_CLIENT_HANDLED",
    "CAPTURE_INCOMPLETE",
)


def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sha256_hex(data):
    if isinstance(data, str):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()


# ------------------------------------------- provider-body canonicalization
# T003-FIX: the canonical hash must be stable across independent matrix
# runs (IMPLEMENTATION_PLAN §8.2, PROJECT_BOOK §9.3: hash input excludes
# timestamps, random runIds, temporary ports, PIDs and absolute paths),
# while providerBodySha256 stays the SHA-256 of the untouched original
# body (evidence integrity: raw provider-request.json files are never
# rewritten). The two requirements conflict when a client injects a
# wall-clock timestamp into the request body — the raw hash then differs
# across runs although the analysis is identical. Resolution: keep the
# raw hash as-is, and hash a NORMALIZED copy of the body for the
# canonical hash (providerBodyCanonicalSha256).
#
# Normalization rules (audited 2026-11-07 against all 64 captures of the
# coordinator's re-run; every volatile field actually found is listed
# with its evidence — only N5 is defensive, and it is marked as such):
#   N1  Goose <current-time>...</current-time> in the user message's
#       <turn-context> block: wall-clock timestamp, minute granularity
#       ("2026-11-07 23:35:00 +00:00" .. "23:41:00 +00:00" within ONE
#       run; 23:25 vs 23:38 across the two runs that exposed this bug).
#       -> "<current-time><NORMALIZED></current-time>".
#       Reason: client-injected operational context, not fixture
#       content; Goose's own system prompt says the block "is not part
#       of the user's request".
#   N2  Goose <working-directory>...</working-directory> in the same
#       block: absolute checkout path. -> placeholder.
#       Reason: §8.2 excludes absolute paths.
#   N3  Cline system-prompt <env> block "Date: M/D/YYYY" line:
#       wall-clock date ("11/7/2026"). Stable within one day (hence
#       Cline bodies were byte-identical across the two same-day runs),
#       but changes across days, so the canonical hash would break on
#       the next day without this rule. -> "Date: <NORMALIZED>".
#       Scoped to <env>...</env> only, so a fact value that happens to
#       contain "Date: ..." elsewhere is never touched.
#   N4  Cline <env> block "Working Directory: <path>" line: absolute
#       path. -> placeholder. Also scoped to <env>...</env>.
#   N5  (DEFENSIVE — absent from all 64 audited bodies) Goose
#       <turn-budget>...</turn-budget>: Goose documents it as possible
#       operational context in the same <turn-context> block, and it is
#       a remaining-budget counter, volatile by construction. If a
#       future Goose run emits it, its value is normalized; its
#       presence/absence is a structural change and is NOT papered over.
#   N6  Any other occurrence of the literal checkout absolute path (the
#       value seen in N2/N4) anywhere in the body. -> placeholder.
#       Reason: §8.2 excludes absolute paths. Verified that no fixture
#       fact value contains this string (grep over fixtures/*.json: 0
#       hits), so this cannot mask a fact.
#   Deliberately NOT normalized: tool_call ids ("call_dc_dc_NNN" —
#       deterministic per fixture, 32 distinct ids, identical across
#       clients and runs); model name; tool definitions; the tool-message
#       content itself (the MCP result text carrying the facts); the MCP
#       response hash (raw responses contain no timestamps — verified by
#       scan of all 64 mcp-response.json files). No UUIDs, ports or /tmp
#       paths occur anywhere in the 64 provider bodies (verified by
#       scan); if a future client version introduces one, the canonical
#       hash will change and the new field must be audited and added
#       here as a numbered rule, not silently dropped.
_PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
_CURRENT_TIME_RE = re.compile(r"<current-time>.*?</current-time>", re.DOTALL)
_WORKING_DIR_RE = re.compile(r"<working-directory>.*?</working-directory>", re.DOTALL)
_TURN_BUDGET_RE = re.compile(r"<turn-budget>.*?</turn-budget>", re.DOTALL)
_ENV_BLOCK_RE = re.compile(r"<env>.*?</env>", re.DOTALL)
_ENV_DATE_RE = re.compile(r"Date: \d{1,2}/\d{1,2}/\d{4}")
_ENV_WD_RE = re.compile(r"Working Directory: [^\n]*")


def normalize_provider_body_text(text):
    """Apply rules N1-N6 to one string leaf of a provider body."""
    if not isinstance(text, str):
        return text
    text = _CURRENT_TIME_RE.sub("<current-time><NORMALIZED></current-time>", text)
    text = _WORKING_DIR_RE.sub("<working-directory><NORMALIZED></working-directory>", text)
    text = _TURN_BUDGET_RE.sub("<turn-budget><NORMALIZED></turn-budget>", text)

    def _norm_env(m):
        block = m.group(0)
        block = _ENV_DATE_RE.sub("Date: <NORMALIZED>", block)
        block = _ENV_WD_RE.sub("Working Directory: <NORMALIZED>", block)
        return block

    text = _ENV_BLOCK_RE.sub(_norm_env, text)
    text = text.replace(str(_PROJECT_ROOT), "<NORMALIZED-PATH>")
    return text


def normalize_provider_body(body):
    """Return a normalized deep copy of a parsed provider body (the
    input is never mutated). Only string leaves are rewritten, per
    rules N1-N6; structure, keys, numbers and fact-bearing tool-message
    content are preserved byte-for-byte apart from those rules."""
    if isinstance(body, dict):
        return {k: normalize_provider_body(v) for k, v in body.items()}
    if isinstance(body, list):
        return [normalize_provider_body(v) for v in body]
    if isinstance(body, str):
        return normalize_provider_body_text(body)
    return body


def provider_body_canonical_sha256(provider_body):
    """SHA-256 of the canonical JSON of the NORMALIZED provider body.
    Returns None when there is no parsed provider body."""
    if provider_body is None:
        return None
    return sha256_hex(canonical(normalize_provider_body(provider_body)))


# ---------------------------------------------------------------- JSONPath
_SEGMENT_RE = re.compile(r"\.([^.\[\]]+)|\[(\d+)\]")


def jsonpath_get(obj, path):
    """Minimal JSONPath subset: $.a.b[0].c (keys may contain unicode).
    Returns (found, value)."""
    if not isinstance(path, str) or not path.startswith("$"):
        return False, None
    cur = obj
    rest = path[1:]
    if rest == "":
        return True, cur
    pos = 0
    while pos < len(rest):
        m = _SEGMENT_RE.match(rest, pos)
        if not m:
            return False, None
        pos = m.end()
        if m.group(1) is not None:
            key = m.group(1)
            if not isinstance(cur, dict) or key not in cur:
                return False, None
            cur = cur[key]
        else:
            idx = int(m.group(2))
            if not isinstance(cur, list) or idx >= len(cur):
                return False, None
            cur = cur[idx]
    return True, cur


def leaves(obj, prefix="$"):
    """All (path, value) leaves of a JSON value, depth-first."""
    if isinstance(obj, dict):
        out = []
        for k in sorted(obj.keys()):
            out.extend(leaves(obj[k], f"{prefix}.{k}"))
        return out
    if isinstance(obj, list):
        out = []
        for i, v in enumerate(obj):
            out.extend(leaves(v, f"{prefix}[{i}]"))
        return out
    return [(prefix, obj)]


def values_equal_strict(a, b):
    """Type-sensitive equality. bool is not int; int/float compare by
    numeric value (JSON numbers); None only equals None."""
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return a == b
    if type(a) is not type(b):
        return False
    return a == b


def leaf_matches(leaf, expected):
    """Does one provider leaf carry the expected value? Exact
    type-sensitive equality, or (for strings) substring containment."""
    if values_equal_strict(leaf, expected):
        return True
    if isinstance(leaf, str) and isinstance(expected, str):
        return expected.strip() != "" and expected.strip() in leaf.strip()
    return False


def normalize_carried(leaf, expected):
    """The fact value a leaf carries: `expected` when the leaf equals or
    contains it, otherwise the raw leaf (for conflict detection). A
    string leaf that parses as JSON counts as carrying the value when
    one of its parsed leaves matches (e.g. a content block holding the
    JSON text '{"total": 55.25}' carries the number 55.25)."""
    if leaf_matches(leaf, expected):
        return expected
    if isinstance(leaf, str):
        try:
            parsed = json.loads(leaf)
        except (ValueError, TypeError):
            parsed = None
        # Only a JSON object/array text carries nested values. A bare
        # scalar string must NOT count: the string "42" parsing as the
        # JSON number 42 is exactly the number-vs-string distinction
        # (DC-010), and treating it as carrying 42 would erase it.
        if isinstance(parsed, (dict, list)):
            for (_p, v) in leaves(parsed):
                if leaf_matches(v, expected):
                    return expected
    return leaf


# ------------------------------------------------------------ tool messages
def tool_messages(provider_body):
    """Extract tool messages from a Provider request body.

    Returns a list of {form, raw, parsed}:
      form "json"       -- content parses as a JSON object with content /
                           structuredContent (Cline form)
      form "json-error" -- content parses as a JSON object with an error
                           key (Cline rendering of a protocol error)
      form "text"       -- anything else (Goose flattened text)
    """
    out = []
    messages = provider_body.get("messages") if isinstance(provider_body, dict) else None
    if not isinstance(messages, list):
        return out
    for m in messages:
        if not isinstance(m, dict) or m.get("role") != "tool":
            continue
        content = m.get("content")
        if isinstance(content, list):
            parts = []
            for p in content:
                if isinstance(p, dict) and isinstance(p.get("text"), str):
                    parts.append(p["text"])
                elif isinstance(p, str):
                    parts.append(p)
            raw = "".join(parts)
        elif isinstance(content, str):
            raw = content
        else:
            raw = "" if content is None else json.dumps(content, ensure_ascii=False)
        parsed = None
        try:
            parsed = json.loads(raw)
        except (ValueError, TypeError):
            parsed = None
        if isinstance(parsed, dict) and ("content" in parsed or "structuredContent" in parsed):
            out.append({"form": "json", "raw": raw, "parsed": parsed})
        elif isinstance(parsed, dict) and "error" in parsed:
            out.append({"form": "json-error", "raw": raw, "parsed": parsed})
        else:
            out.append({"form": "text", "raw": raw, "parsed": None})
    return out


def source_object(mcp_response):
    """The MCP result object (or protocol error object) from a raw
    JSON-RPC response line."""
    if isinstance(mcp_response, dict):
        if "result" in mcp_response:
            return mcp_response["result"]
        if "error" in mcp_response:
            return mcp_response["error"]
        return mcp_response
    return mcp_response


def content_text_blocks(source):
    """Concatenated text of the source content blocks (for slot tests)."""
    texts = []
    if isinstance(source, dict):
        for block in source.get("content") or []:
            if isinstance(block, dict) and block.get("type") == "text":
                texts.append(block.get("text") or "")
    return texts


# ------------------------------------------------------------- image facts
def image_source_data(source, fact):
    """(base64, mime) of the source image block at the fact's first path."""
    for p in fact.get("sourcePaths", []):
        found, v = jsonpath_get(source, p)
        if found and isinstance(v, str):
            return v, fact.get("mime")
    return None, fact.get("mime")


def classify_image_fact(fact, tool_msgs, allowed):
    """Image facts: data-hash match, MIME placeholder, or missing."""
    expected_sha = fact.get("expectedValue")
    mime = fact.get("mime")
    for tm in tool_msgs:
        if tm["form"] == "json":
            payload = tm["parsed"]
            blocks = []
            if isinstance(payload, dict):
                for b in payload.get("content") or []:
                    if isinstance(b, dict) and b.get("type") == "image":
                        blocks.append(b)
            matching = 0
            same_mime_other_data = False
            for b in blocks:
                try:
                    data = base64.b64decode(b.get("data") or "", validate=False)
                    sha = sha256_hex(data)
                except Exception:
                    continue
                if sha == expected_sha:
                    if mime and b.get("mimeType") and b.get("mimeType") != mime:
                        return ("REWRITTEN", 1, ["<image-block>"],
                                "image-data", f"image data hash matches but MIME changed to {b.get('mimeType')}")
                    matching += 1
                elif mime and b.get("mimeType") == mime:
                    same_mime_other_data = True
            if matching > 0:
                if matching > allowed:
                    return ("DUPLICATED", matching, ["<image-block>"], "image-data",
                            f"{matching} image blocks carry the expected data (allowed {allowed})")
                return ("PRESERVED", matching, ["<image-block>"], "image-data",
                        "image block data SHA-256 matches the fixture")
            if same_mime_other_data:
                return ("REWRITTEN", 0, [], "image-data",
                        "image block present with the same MIME but different data")
            # No image block: fall through to the placeholder check below.
            raw = tm["raw"]
            if mime and mime in raw and "image-placeholder" in (fact.get("allowedRepresentations") or []):
                return ("PRESERVED", 1, ["<text>"], "image-placeholder",
                        "MIME retained in a text placeholder (no image data)")
            return ("MISSING", 0, [], "image-data", "no image block carries the expected data")
    # Text form (or no json tool message at all).
    for tm in tool_msgs:
        raw = tm["raw"]
        if tm["form"] == "text":
            # Base64 data inline?
            for p in [fact.get("_source_b64")]:
                if p and p in raw:
                    try:
                        if sha256_hex(base64.b64decode(p, validate=False)) == expected_sha:
                            return ("PRESERVED", 1, ["<text>"], "image-data",
                                    "image base64 data present in text, hash matches")
                    except Exception:
                        pass
            if mime and mime in raw and "image-placeholder" in (fact.get("allowedRepresentations") or []):
                return ("PRESERVED", 1, ["<text>"], "image-placeholder",
                        "MIME retained in a text placeholder (no image data)")
            return ("MISSING", 0, [], "image-data",
                    "no image data and no MIME placeholder in the flattened text")
    return ("MISSING", 0, [], "image-data", "no tool message to inspect")


# -------------------------------------------------------------- fact classify
def classify_fact(fixture, fact, client_id, source, tool_msgs, has_post_tool):
    """Classify one fact. Returns a result dict (never raises)."""
    fact_id = fact.get("factId")
    expected = fact.get("expectedValue")
    required = bool(fact.get("required", True))
    proj = (fixture.get("clientProjection") or {}).get(client_id) or {}
    allowed = (proj.get("expectedMultiplicityByFact") or {}).get(
        fact_id, fact.get("expectedMultiplicity", 1))
    expected_cls = (proj.get("expectedClassificationByFact") or {}).get(fact_id)
    disposition = fixture.get("expectedDisposition")

    def done(cls, multiplicity, provider_paths, representation, witness, observed=None):
        return {
            "factId": fact_id,
            "classification": cls,
            "expectedValue": expected,
            "observedValues": observed if observed is not None else [],
            "multiplicity": multiplicity,
            "allowedMultiplicity": allowed,
            "providerPaths": provider_paths,
            "representation": representation,
            "witness": witness,
            "expectedClassification": expected_cls,
            "agreesWithExpected": (cls == expected_cls) if expected_cls else None,
        }

    # ---- image facts take their own path (expectedValue is a data hash)
    if fact.get("valueKind") == "image-sha256":
        if not has_post_tool:
            if disposition == "EXPECTED_CLIENT_HANDLED":
                return done("EXPECTED_CLIENT_HANDLED", 0, [], "none",
                            "no post-tool Provider request; fixture expects client handling")
            return done("CAPTURE_INCOMPLETE", 0, [], "none",
                        "no post-tool Provider request; cannot judge the image fact")
        b64data, _mime = image_source_data(source, fact)
        fact = dict(fact)
        fact["_source_b64"] = b64data
        cls, mult, paths, rep, witness = classify_image_fact(fact, tool_msgs, allowed)
        return done(cls, mult, paths, rep, witness,
                    observed=[expected] if cls == "PRESERVED" else [])

    # ---- source extraction
    source_found = []
    for p in fact.get("sourcePaths", []):
        found, v = jsonpath_get(source, p)
        if found:
            source_found.append(v)

    # Optional fact whose source path is absent: consistent absence is
    # PRESERVED; an invented value at that path is REWRITTEN.
    if not required and not source_found:
        if not has_post_tool:
            if disposition == "EXPECTED_CLIENT_HANDLED":
                return done("EXPECTED_CLIENT_HANDLED", 0, [], "none",
                            "no post-tool Provider request; fixture expects client handling")
            return done("CAPTURE_INCOMPLETE", 0, [], "none",
                        "no post-tool Provider request; cannot judge the optional fact")
        invented = False
        for tm in tool_msgs:
            if tm["form"] == "json":
                for p in fact.get("sourcePaths", []):
                    if jsonpath_get(tm["parsed"], p)[0]:
                        invented = True
            else:
                needle = expected if isinstance(expected, str) else json.dumps(expected, ensure_ascii=False)
                if needle and needle in tm["raw"]:
                    invented = True
        if invented:
            return done("REWRITTEN", 1, ["<provider>"], "json" if any(t["form"] == "json" for t in tool_msgs) else "text",
                        "optional fact absent in the source but a value appears in the provider request",
                        observed=[expected])
        return done("PRESERVED", 0, [], "none",
                    "optional fact absent in the source and consistently absent in the provider request")

    # ---- source conflict (two source paths, two different values)
    if len(source_found) >= 2:
        carried = [normalize_carried(v, expected) for v in source_found]
        distinct = {canonical(v) for v in carried}
        if len(distinct) >= 2:
            return done("CONFLICTED", len(source_found),
                        list(fact.get("sourcePaths", [])), "source",
                        f"source carries conflicting values: {sorted(distinct)}",
                        observed=[json.loads(d) for d in sorted(distinct)])

    # ---- no post-tool Provider request
    if not has_post_tool:
        if disposition == "EXPECTED_CLIENT_HANDLED":
            return done("EXPECTED_CLIENT_HANDLED", 0, [], "none",
                        "no post-tool Provider request; fixture expects client handling")
        return done("CAPTURE_INCOMPLETE", 0, [], "none",
                    "no post-tool Provider request; cannot judge the fact")

    # ---- protocol-error fixtures: clients render the error as text
    is_protocol_error = isinstance(source, dict) and "code" in source and "message" in source \
        and fixture.get("mcpResponse", {}).get("error") is not None
    if is_protocol_error:
        # Multiplicity is counted PER TOOL MESSAGE, not per substring
        # occurrence: a client's error wrapper may echo the code inside a
        # single rendering (Goose renders "-32603: -32602: MCP error
        # -32602: ..." — one error, the code mentioned twice). Counting
        # substrings would flag that echo as DUPLICATED, which is an
        # Oracle false positive, not client duplication of the fact.
        needle = expected if isinstance(expected, str) else json.dumps(expected, ensure_ascii=False)
        total = sum(1 for tm in tool_msgs if needle and needle in tm["raw"])
        if total == 0:
            return done("MISSING", 0, [], "text",
                        f"error rendering does not contain {needle!r}")
        if total > allowed:
            return done("DUPLICATED", total, ["<error-rendering>"], "text",
                        f"error rendering contains {needle!r} in {total} tool messages (allowed {allowed})")
        return done("PRESERVED", total, ["<error-rendering>"], "text",
                    f"error rendering contains {needle!r}", observed=[expected])

    # ---- object form (Cline): path-aware, type-sensitive
    json_msgs = [t for t in tool_msgs if t["form"] == "json"]
    if json_msgs:
        payload = json_msgs[0]["parsed"]
        path_values = []
        path_hits = []
        for p in fact.get("sourcePaths", []):
            found, v = jsonpath_get(payload, p)
            if found:
                path_values.append(v)
                path_hits.append(p)
        carried = [normalize_carried(v, expected) for v in path_values]
        distinct = {canonical(v) for v in carried}
        all_leaves = leaves(payload)
        declared = set(fact.get("sourcePaths", []))
        matching_paths = []
        for (p, v) in all_leaves:
            if not leaf_matches(v, expected):
                continue
            if p in declared:
                matching_paths.append(p)
                continue
            # A same-valued leaf at a path where the SOURCE carries the
            # same value is a different source field (e.g. height:1 next
            # to width:1), not another copy of this fact: do not count it
            # towards this fact's multiplicity.
            found_s, sv = jsonpath_get(source, p)
            if found_s and leaf_matches(sv, expected):
                continue
            matching_paths.append(p)
        count = len(matching_paths)
        observed = [json.loads(d) for d in sorted(distinct)] if distinct else []
        if any(values_equal_strict(c, expected) for c in carried):
            # Expected value is carried at (at least) one declared path.
            if len(distinct) > 1:
                return done("CONFLICTED", count, path_hits, "json",
                            f"declared paths carry different values: {sorted(distinct)}",
                            observed=observed)
            if count > allowed:
                return done("DUPLICATED", count, matching_paths, "json",
                            f"expected value occurs {count}x (allowed {allowed})",
                            observed=[expected])
            return done("PRESERVED", count, matching_paths, "json",
                        "expected value present at a declared path with matching type",
                        observed=[expected])
        if count > 0:
            return done("PRESERVED", count, matching_paths, "json",
                        "expected value present in the provider request at an undeclared path (path mismatch noted)",
                        observed=[expected])
        if distinct:
            if len(distinct) == 1:
                return done("REWRITTEN", 1, path_hits, "json",
                            f"declared path carries a different value: {sorted(distinct)}",
                            observed=observed)
            return done("CONFLICTED", len(distinct), path_hits, "json",
                        f"declared paths carry different values: {sorted(distinct)}",
                        observed=observed)
        return done("MISSING", 0, [], "json",
                    "expected value absent from the provider request")

    # ---- text form (Goose): substring counting + slot test
    text_msgs = [t for t in tool_msgs if t["form"] in ("text", "json-error")]
    text = "\n".join(t["raw"] for t in text_msgs)
    needle = expected if isinstance(expected, str) else json.dumps(expected, ensure_ascii=False)
    if isinstance(expected, str):
        count = text.count(needle) if needle else 0
    else:
        # Numbers / booleans / null: count standalone tokens only, so a
        # digit inside a longer token (e.g. "2" inside "DCF-026-A") is not
        # mistaken for the value.
        pat = re.compile(r"(?<![0-9A-Za-z_.])" + re.escape(needle) + r"(?![0-9A-Za-z_.])")
        count = len(pat.findall(text)) if needle else 0
    if count > 0:
        if count > allowed:
            return done("DUPLICATED", count, ["<text>"], "text",
                        f"value occurs {count}x in the flattened text (allowed {allowed})",
                        observed=[expected])
        return done("PRESERVED", count, ["<text>"], "text",
                    "value present in the flattened tool text", observed=[expected])
    # Absent: REWRITTEN only if the local slot that held the value is
    # filled with something else; otherwise MISSING.
    if isinstance(expected, str) and expected.strip():
        blocks = content_text_blocks(source)
        for bi, block in enumerate(blocks):
            if expected not in block:
                continue
            idx = block.index(expected)
            pre = block[max(0, idx - 40):idx]
            post = block[idx + len(expected):idx + len(expected) + 40]
            if pre or post:
                pat = re.compile(re.escape(pre) + r"(.+?)" + re.escape(post), re.DOTALL)
                m = pat.search(text)
                if m and m.group(1) and m.group(1) != expected:
                    return done("REWRITTEN", 0, ["<text>"], "text",
                                f"text slot holds {m.group(1)!r} instead of {expected!r}")
            else:
                # The expected value IS a whole content block. Compare
                # the block sequence: if the other blocks appear in
                # order with something non-empty between them, the slot
                # is filled by a different value (REWRITTEN); if the
                # slot is simply gone, it is MISSING. The join between
                # blocks is matched as flexible whitespace, since
                # clients join blocks differently (Goose uses " ").
                parts = []
                for j, blk in enumerate(blocks):
                    parts.append("(.+?)" if j == bi else re.escape(blk))
                m = re.search(r"\s*".join(parts), text, re.DOTALL)
                if m and m.group(1) and m.group(1).strip() and m.group(1) != expected:
                    return done("REWRITTEN", 0, ["<text>"], "text",
                                f"text slot holds {m.group(1)!r} instead of {expected!r}")
            break
    return done("MISSING", 0, [], "text",
                "value absent from the flattened tool text")


# ------------------------------------------------------------ capture verify
def classify_capture(fixture, envelope, capture_dir):
    """Classify every fact of one capture. Writes analysis.json."""
    capture_dir = Path(capture_dir)
    fixture_id = fixture.get("fixtureId")
    client_id = (envelope.get("client") or {}).get("id", "unknown")
    mcp_path = capture_dir / "mcp-response.json"
    provider_path = capture_dir / "provider-request.json"
    problems = []
    if not mcp_path.exists():
        problems.append("mcp-response.json missing")
    if not provider_path.exists():
        problems.append("provider-request.json missing")
    source = None
    provider_body = None
    if not problems:
        try:
            source = source_object(json.loads(mcp_path.read_text(encoding="utf-8")))
        except Exception as e:
            problems.append(f"mcp-response.json unreadable: {e}")
        try:
            provider_body = json.loads(provider_path.read_text(encoding="utf-8"))
        except Exception as e:
            problems.append(f"provider-request.json unreadable: {e}")
    pt = envelope.get("providerTrace") or {}
    has_post_tool = bool(pt.get("containsToolResult")) and provider_body is not None
    tool_msgs = tool_messages(provider_body) if provider_body is not None else []
    if has_post_tool and not tool_msgs:
        # Envelope claims a tool result but the body has no tool message:
        # treat as no usable post-tool evidence.
        has_post_tool = False
    results = []
    if problems:
        for fact in fixture.get("facts", []):
            results.append({
                "factId": fact.get("factId"),
                "classification": "CAPTURE_INCOMPLETE",
                "expectedValue": fact.get("expectedValue"),
                "observedValues": [],
                "multiplicity": 0,
                "allowedMultiplicity": fact.get("expectedMultiplicity", 1),
                "providerPaths": [],
                "representation": "none",
                "witness": "; ".join(problems),
                "expectedClassification": ((fixture.get("clientProjection") or {}).get(client_id) or {}).get("expectedClassificationByFact", {}).get(fact.get("factId")),
                "agreesWithExpected": None,
            })
    else:
        for fact in fixture.get("facts", []):
            try:
                results.append(classify_fact(fixture, fact, client_id, source, tool_msgs, has_post_tool))
            except Exception as e:  # never let one fact kill the run
                results.append({
                    "factId": fact.get("factId"),
                    "classification": "CAPTURE_INCOMPLETE",
                    "expectedValue": fact.get("expectedValue"),
                    "observedValues": [],
                    "multiplicity": 0,
                    "allowedMultiplicity": fact.get("expectedMultiplicity", 1),
                    "providerPaths": [],
                    "representation": "none",
                    "witness": f"oracle internal error: {e}",
                    "expectedClassification": None,
                    "agreesWithExpected": None,
                })
    required = [r for r in results if _fact_required(fixture, r["factId"])]
    preserved = sum(1 for r in required if r["classification"] == "PRESERVED")
    counts = {c: 0 for c in CLASSES}
    for r in results:
        counts[r["classification"]] = counts.get(r["classification"], 0) + 1
    agreed = sum(1 for r in results if r.get("agreesWithExpected") is True)
    with_expected = sum(1 for r in results if r.get("agreesWithExpected") is not None)
    analysis = {
        "schemaVersion": "dualchannel.analysis.v1",
        "fixtureId": fixture_id,
        "clientId": client_id,
        "fixtureSha256": fixture.get("sha256"),
        "mcpResponseSha256": (envelope.get("mcpTrace") or {}).get("rawResponseSha256"),
        # Raw body hash: evidence integrity, never rewritten. Canonical
        # hash: normalized body (rules N1-N6) — this is what the
        # canonical analysis hash is built from (see verify()).
        "providerBodySha256": (envelope.get("providerTrace") or {}).get("rawBodySha256"),
        "providerBodyCanonicalSha256": provider_body_canonical_sha256(provider_body),
        "facts": results,
        "summary": {
            "counts": counts,
            "requiredTotal": len(required),
            "preservedRequired": preserved,
            "retentionRate": (preserved / len(required)) if required else None,
            "predictionAgreement": f"{agreed}/{with_expected}",
        },
        "problems": problems,
    }
    (capture_dir / "analysis.json").write_text(
        json.dumps(analysis, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return analysis


def _fact_required(fixture, fact_id):
    for f in fixture.get("facts", []):
        if f.get("factId") == fact_id:
            return bool(f.get("required", True))
    return True


def verify(fixtures_dir, captures_dir, quiet=False):
    fixtures_dir = Path(fixtures_dir)
    captures_dir = Path(captures_dir)
    envelope_paths = sorted(captures_dir.glob("*/envelope.json"))
    canonical_items = []
    total_facts = 0
    total_agree = 0
    total_with_expected = 0
    errors = []
    per_client = {}
    for ep in envelope_paths:
        capture_dir = ep.parent
        try:
            envelope = json.loads(ep.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"{capture_dir.name}: envelope unreadable: {e}")
            continue
        fixture_id = envelope.get("fixtureId")
        client_id = (envelope.get("client") or {}).get("id", "unknown")
        fx_path = fixtures_dir / f"{fixture_id}.json"
        if not fx_path.exists():
            errors.append(f"{capture_dir.name}: fixture {fixture_id} not found")
            continue
        fixture = json.loads(fx_path.read_text(encoding="utf-8"))
        # Fixture self-hash check (canonical JSON without the sha256 field).
        check = {k: v for k, v in fixture.items() if k != "sha256"}
        if sha256_hex(canonical(check)) != fixture.get("sha256"):
            errors.append(f"{capture_dir.name}: fixture {fixture_id} self-hash mismatch")
        analysis = classify_capture(fixture, envelope, capture_dir)
        total_facts += len(analysis["facts"])
        for r in analysis["facts"]:
            if r.get("agreesWithExpected") is True:
                total_agree += 1
            if r.get("agreesWithExpected") is not None:
                total_with_expected += 1
        per_client.setdefault(client_id, {"captures": 0, "facts": 0, "preserved": 0, "required": 0})
        per_client[client_id]["captures"] += 1
        per_client[client_id]["facts"] += len(analysis["facts"])
        per_client[client_id]["preserved"] += analysis["summary"]["preservedRequired"]
        per_client[client_id]["required"] += analysis["summary"]["requiredTotal"]
        canonical_items.append({
            "fixtureId": fixture_id,
            "clientId": client_id,
            "fixtureSha256": fixture.get("sha256"),
            "mcpResponseSha256": analysis["mcpResponseSha256"],
            # Canonical input uses the NORMALIZED provider-body hash
            # (T003-FIX, rules N1-N6): the raw body hash would carry the
            # clients' injected wall-clock timestamps across runs.
            # The raw hash stays in analysis.json for evidence integrity
            # and is deliberately NOT part of the canonical hash.
            "providerBodyCanonicalSha256": analysis["providerBodyCanonicalSha256"],
            "facts": [
                {"factId": r["factId"], "classification": r["classification"],
                 "multiplicity": r["multiplicity"],
                 "observedValues": r["observedValues"]}
                for r in analysis["facts"]
            ],
        })
        if not quiet:
            s = analysis["summary"]
            print(f"  {client_id:6s} {fixture_id}: {s['counts']} "
                  f"retention={s['preservedRequired']}/{s['requiredTotal']} "
                  f"agree={s['predictionAgreement']}")
    canon_hash = sha256_hex(canonical(canonical_items))
    print(f"captures: {len(envelope_paths)}  facts: {total_facts}  "
          f"prediction agreement: {total_agree}/{total_with_expected}")
    for cid in sorted(per_client):
        pc = per_client[cid]
        rate = (pc["preserved"] / pc["required"]) if pc["required"] else 0
        print(f"  retention {cid}: {pc['preserved']}/{pc['required']} = {rate:.3f} "
              f"({pc['captures']} captures)")
    print(f"CANONICAL_SHA256={canon_hash}")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(f"  - {e}")
    return 0 if not errors else 1


def main(argv):
    if len(argv) >= 4 and argv[1] == "--verify":
        quiet = "--quiet" in argv
        return verify(argv[2], argv[3], quiet=quiet)
    print("usage: oracle.py --verify <fixtures_dir> <captures_dir> [--quiet]")
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
