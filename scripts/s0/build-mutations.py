#!/usr/bin/env python3
"""T003 mutation suite builder.

Applies DROP_FIELD / DUPLICATE_FACT / REWRITE_VALUE / CONFLICT_VALUE to
clean matrix captures (copies under fixtures/mutations/<MUT-ID>/), so the
independent Oracle can prove it detects each class. Mutations edit the
*captured Provider request body* (simulating client misbehaviour); the
MCP source (mcp-response.json) is copied verbatim, so the fixture truth
is unchanged.

Each mutation directory contains:
  envelope.json        (copy of the parent envelope, provider body hash
                        + runId updated to the mutation)
  provider-request.json (mutated raw Provider request body)
  mcp-response.json    (verbatim copy of the parent MCP response)
  mutation.json        (mutation id, parent fixture id, operation,
                        affected factId, expected classification,
                        mutation hash)

The mutation suite does NOT count towards the 32 golden fixtures.

Cases (2 per type, one per client where the form allows it; CONFLICT is
only deterministically detectable in the JSON object form, so both
CONFLICT cases use Cline captures):
  MUT-DROP-001    cline DC-019 value-019-a     DROP_FIELD     -> MISSING
  MUT-DROP-002    goose DC-002 line-002-second DROP_FIELD     -> MISSING
  MUT-DUP-001     cline DC-019 id-019-a        DUPLICATE_FACT -> DUPLICATED
  MUT-DUP-002     goose DC-002 line-002-second DUPLICATE_FACT -> DUPLICATED
  MUT-REWRITE-001 cline DC-010 count-int-010   REWRITE_VALUE  -> REWRITTEN
  MUT-REWRITE-002 goose DC-002 line-002-second REWRITE_VALUE  -> REWRITTEN
  MUT-CONFLICT-001 cline DC-005 marker-005     CONFLICT_VALUE -> CONFLICTED
  MUT-CONFLICT-002 cline DC-021 order-021      CONFLICT_VALUE -> CONFLICTED

Run after the matrix: python3 scripts/s0/build-mutations.py
Check with:               python3 scripts/s0/check-mutations.py
"""
import copy
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "oracle" / "python"))
import oracle as O

CASES = [
    ("MUT-DROP-001", "cline", "DC-019", "value-019-a", "DROP_FIELD", "MISSING"),
    ("MUT-DROP-002", "goose", "DC-002", "line-002-second", "DROP_FIELD", "MISSING"),
    ("MUT-DUP-001", "cline", "DC-019", "id-019-a", "DUPLICATE_FACT", "DUPLICATED"),
    ("MUT-DUP-002", "goose", "DC-002", "line-002-second", "DUPLICATE_FACT", "DUPLICATED"),
    ("MUT-REWRITE-001", "cline", "DC-010", "count-int-010", "REWRITE_VALUE", "REWRITTEN"),
    ("MUT-REWRITE-002", "goose", "DC-002", "line-002-second", "REWRITE_VALUE", "REWRITTEN"),
    ("MUT-CONFLICT-001", "cline", "DC-005", "marker-005", "CONFLICT_VALUE", "CONFLICTED"),
    ("MUT-CONFLICT-002", "cline", "DC-021", "order-021", "CONFLICT_VALUE", "CONFLICTED"),
]


def parse_path(path):
    segs = []
    rest = path[1:]  # strip $
    pos = 0
    while pos < len(rest):
        m = O._SEGMENT_RE.match(rest, pos)
        if not m:
            raise ValueError(f"unparsable path: {path}")
        pos = m.end()
        segs.append(("key", m.group(1)) if m.group(1) is not None else ("idx", int(m.group(2))))
    return segs


def resolve_parent(obj, segs):
    cur = obj
    for kind, val in segs[:-1]:
        cur = cur[val] if kind == "key" else cur[val]
    return cur, segs[-1]


def path_delete(obj, path):
    parent, (kind, val) = resolve_parent(obj, parse_path(path))
    if kind == "key":
        del parent[val]
    else:
        del parent[val]


def path_set(obj, path, value):
    parent, (kind, val) = resolve_parent(obj, parse_path(path))
    if kind == "key":
        parent[val] = value
    else:
        parent[val] = value


def path_get(obj, path):
    found, v = O.jsonpath_get(obj, path)
    if not found:
        raise ValueError(f"path not found: {path}")
    return v


def rewrite_value(v, mut_id):
    if isinstance(v, bool):
        return (not v)
    if isinstance(v, (int, float)):
        return v + 1
    if v is None:
        return "SYNTHETIC-REWRITTEN"
    # The replacement must NOT contain the original value as a substring:
    # the Oracle's substring rule would otherwise (correctly) treat the
    # leaf as still carrying the original value.
    return f"SYNTHETIC-REWRITTEN-{mut_id}"


def apply_object_mutation(payload, fixture, fact, operation, mut_id):
    """Mutate the parsed Cline-form tool payload (a full MCP result)."""
    expected = fact["expectedValue"]
    replacement = None
    if operation == "DROP_FIELD":
        path_delete(payload, fact["sourcePaths"][0])
    elif operation == "DUPLICATE_FACT":
        parent, (kind, val) = resolve_parent(payload, parse_path(fact["sourcePaths"][0]))
        if kind != "key":
            raise ValueError("DUPLICATE_FACT needs a dict parent")
        parent[f"{val}__dup"] = copy.deepcopy(parent[val])
    elif operation == "REWRITE_VALUE":
        old = path_get(payload, fact["sourcePaths"][0])
        replacement = rewrite_value(old, mut_id)
        path_set(payload, fact["sourcePaths"][0], replacement)
    elif operation == "CONFLICT_VALUE":
        # Rewrite the FIRST path whose leaf is a string containing the
        # expected value; leave the other path(s) untouched so the same
        # fact now carries two different values.
        done = False
        for p in fact["sourcePaths"]:
            leaf = path_get(payload, p)
            if isinstance(leaf, str) and isinstance(expected, str) and expected in leaf:
                # Replacement must not contain the original value: the
                # Oracle's substring rule would otherwise (correctly)
                # treat this leaf as still carrying the original value.
                replacement = f"SYNTHETIC-CONFLICT-{mut_id}"
                path_set(payload, p, leaf.replace(expected, replacement, 1))
                done = True
                break
        if not done:
            raise ValueError("CONFLICT_VALUE: no string path carries the expected value")
    return replacement


def apply_text_mutation(text, fixture, fact, operation, mut_id):
    """Mutate Goose-form flattened tool text."""
    expected = fact["expectedValue"]
    if not isinstance(expected, str):
        raise ValueError("text mutations need a string expected value")
    if operation == "DROP_FIELD":
        return text.replace(expected, "", 1), None
    if operation == "DUPLICATE_FACT":
        return text + " " + expected, None
    if operation == "REWRITE_VALUE":
        replacement = expected[:-1] + "-REWRITTEN." if expected.endswith(".") else expected + "-REWRITTEN"
        return text.replace(expected, replacement, 1), replacement
    raise ValueError(f"operation {operation} is not defined for text form")


def main():
    out_root = ROOT / "fixtures" / "mutations"
    out_root.mkdir(parents=True, exist_ok=True)
    built = []
    for mut_id, client, fixture_id, fact_id, operation, want in CASES:
        fixture = json.loads((ROOT / "fixtures" / f"{fixture_id}.json").read_text(encoding="utf-8"))
        fact = next(f for f in fixture["facts"] if f["factId"] == fact_id)
        parent_dir = ROOT / "evidence" / "s0" / "captures" / f"{client}-{fixture_id}"
        envelope = json.loads((parent_dir / "envelope.json").read_text(encoding="utf-8"))
        body = json.loads((parent_dir / "provider-request.json").read_text(encoding="utf-8"))
        mcp_raw = (parent_dir / "mcp-response.json").read_text(encoding="utf-8")
        tool_msgs = O.tool_messages(body)
        if not tool_msgs:
            raise SystemExit(f"{mut_id}: parent capture has no tool message")
        form = tool_msgs[0]["form"]
        # Locate the tool message inside the body to rewrite it in place.
        msg_idx = next(i for i, m in enumerate(body["messages"]) if m.get("role") == "tool")
        replacement = None
        if form == "json":
            payload = copy.deepcopy(tool_msgs[0]["parsed"])
            replacement = apply_object_mutation(payload, fixture, fact, operation, mut_id)
            body["messages"][msg_idx]["content"] = json.dumps(payload, ensure_ascii=False)
        elif form == "text":
            new_text, replacement = apply_text_mutation(
                tool_msgs[0]["raw"], fixture, fact, operation, mut_id)
            body["messages"][msg_idx]["content"] = new_text
        else:
            raise SystemExit(f"{mut_id}: unsupported tool message form {form}")
        new_raw = json.dumps(body, ensure_ascii=False)
        mut_dir = out_root / mut_id
        mut_dir.mkdir(parents=True, exist_ok=True)
        (mut_dir / "provider-request.json").write_text(new_raw + "\n", encoding="utf-8")
        (mut_dir / "mcp-response.json").write_text(mcp_raw, encoding="utf-8")
        new_envelope = copy.deepcopy(envelope)
        new_envelope["runId"] = envelope["runId"] + f"-{mut_id}"
        new_envelope["providerTrace"]["rawBodySha256"] = O.sha256_hex(new_raw)
        (mut_dir / "envelope.json").write_text(
            json.dumps(new_envelope, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        record = {
            "mutationId": mut_id,
            "parentFixtureId": fixture_id,
            "parentClient": client,
            "parentCaptureDir": f"evidence/s0/captures/{client}-{fixture_id}",
            "operation": operation,
            "affectedFactId": fact_id,
            "expectedClassification": want,
            "replacementValue": replacement,
            "mutationHash": O.sha256_hex(new_raw),
            "notes": f"{operation} applied to the captured Provider request body; MCP source copied verbatim.",
        }
        (mut_dir / "mutation.json").write_text(
            json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        built.append((mut_id, operation, fact_id, want))
        print(f"  {mut_id}: {operation} on {client}-{fixture_id} fact {fact_id} -> expect {want}")
    print(f"built {len(built)} mutations in {out_root}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
