#!/usr/bin/env python3
"""Oracle self golden tests (T003).

Hand-written expectations: every expected classification below is a
literal written by the T003 author, NOT produced by the Oracle or by any
production classifier (there is none yet). Each case builds a fixture
dict + a source MCP result + provider tool messages in memory and calls
oracle.classify_fact directly.

Covers all seven classes: PRESERVED, MISSING, DUPLICATED, REWRITTEN,
CONFLICTED, EXPECTED_CLIENT_HANDLED, CAPTURE_INCOMPLETE, plus image
placeholder/data, mirror multiplicity, optional-absent, and the
number-vs-numeric-string type distinction.

Run: python3 oracle/python/oracle_tests.py   (exit 0 iff all pass)
"""
import base64
import hashlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import oracle as O

PASSED = 0
FAILED = 0
FAILURES = []


def check(name, got, want):
    global PASSED, FAILED
    if got == want:
        PASSED += 1
        print(f"  PASS {name}: {got}")
    else:
        FAILED += 1
        FAILURES.append(name)
        print(f"  FAIL {name}: got {got}, want {want}")


def fx(facts, disposition="MODEL_VISIBLE", proj=None):
    return {
        "schemaVersion": "dualchannel.fixture.v1",
        "fixtureId": "DC-TEST",
        "category": "test",
        "protocolProfile": "client-negotiated",
        "tool": {"name": "get_fixture"},
        "mcpResponse": {},
        "facts": facts,
        "expectedDisposition": disposition,
        "expectedClassification": {"cline": "MIXED", "goose": "MIXED"},
        "clientProjection": proj or {
            "cline": {"expectedClassificationByFact": {}, "expectedMultiplicityByFact": {}},
            "goose": {"expectedClassificationByFact": {}, "expectedMultiplicityByFact": {}},
        },
    }


def fact(fid, paths, value, required=True, mult=1, **kw):
    f = {"factId": fid, "sourcePaths": paths, "expectedValue": value,
         "required": required, "expectedMultiplicity": mult,
         "allowedRepresentations": ["json", "json-text"]}
    if "reps" in kw:
        f["allowedRepresentations"] = kw.pop("reps")
    if "kind" in kw:
        f["valueKind"] = kw.pop("kind")
    f.update(kw)
    return f


def tm_json(payload):
    return [{"form": "json", "raw": O.canonical(payload), "parsed": payload}]


def tm_text(text):
    return [{"form": "text", "raw": text, "parsed": None}]


def run_case(name, fixture, fact, client, source, tool_msgs, has_post, want):
    got = O.classify_fact(fixture, fact, client, source, tool_msgs, has_post)
    check(name, got["classification"], want)


# ------------------------------------------------------------------- fixtures
# A structured fixture: content summary + structuredContent record.
SRC_019 = {
    "content": [{"type": "text", "text": "Found two synthetic records."}],
    "structuredContent": {
        "count": 2,
        "items": [{"id": "DCF-019-A", "value": "SYNTHETIC-VALUE-A"}],
    },
    "isError": False,
}
F_COUNT = fact("count-019", ["$.structuredContent.count"], 2)
F_VALUE = fact("value-019-a", ["$.structuredContent.items[0].value"], "SYNTHETIC-VALUE-A")
F_ID = fact("id-019-a", ["$.structuredContent.items[0].id"], "DCF-019-A")
FX_019 = fx([F_COUNT, F_VALUE, F_ID])
CLINE_FULL = dict(SRC_019)  # Cline serialises the whole MCP result as JSON

# 1. PRESERVED, JSON form (Cline): every structured fact present.
run_case("preserved/json/count", FX_019, F_COUNT, "cline", SRC_019, tm_json(CLINE_FULL), True, "PRESERVED")
run_case("preserved/json/value", FX_019, F_VALUE, "cline", SRC_019, tm_json(CLINE_FULL), True, "PRESERVED")

# 2. MISSING, JSON form: payload without structuredContent.
PAYLOAD_NO_STRUCT = {"content": [{"type": "text", "text": "Found two synthetic records."}], "isError": False}
run_case("missing/json/count", FX_019, F_COUNT, "cline", SRC_019, tm_json(PAYLOAD_NO_STRUCT), True, "MISSING")
run_case("missing/json/value", FX_019, F_VALUE, "cline", SRC_019, tm_json(PAYLOAD_NO_STRUCT), True, "MISSING")

# 3. MISSING, text form (Goose): only the content summary text.
run_case("missing/text/value", FX_019, F_VALUE, "goose", SRC_019,
         tm_text("Found two synthetic records."), True, "MISSING")

# 4. PRESERVED, text form: a text fact present in the flat text.
SRC_TXT = {"content": [{"type": "text", "text": "The value is SYNTHETIC-TOKEN-TXT."}], "isError": False}
F_TXT = fact("token-txt", ["$.content[0].text"], "SYNTHETIC-TOKEN-TXT")
FX_TXT = fx([F_TXT])
run_case("preserved/text/token", FX_TXT, F_TXT, "goose", SRC_TXT,
         tm_text("The value is SYNTHETIC-TOKEN-TXT."), True, "PRESERVED")

# 5. DUPLICATED, JSON form: the same value at two leaves, allowed 1.
PAYLOAD_DUP = {"content": [{"type": "text", "text": "SYNTHETIC-VALUE-A"}],
               "structuredContent": {"value": "SYNTHETIC-VALUE-A"}, "isError": False}
F_DUP = fact("dup-1", ["$.structuredContent.value"], "SYNTHETIC-VALUE-A", mult=1)
FX_DUP = fx([F_DUP])
run_case("duplicated/json", FX_DUP, F_DUP, "cline", SRC_019, tm_json(PAYLOAD_DUP), True, "DUPLICATED")

# 6. DUPLICATED, text form: the token twice in the flat text.
run_case("duplicated/text", FX_TXT, F_TXT, "goose", SRC_TXT,
         tm_text("SYNTHETIC-TOKEN-TXT and again SYNTHETIC-TOKEN-TXT."), True, "DUPLICATED")

# 7. Mirror multiplicity is NOT duplication: allowed 2, occurs 2x.
F_MIR = fact("mir-1", ["$.content[0].text", "$.structuredContent.value"],
             "SYNTHETIC-VALUE-A", mult=2)
FX_MIR = fx([F_MIR])
run_case("preserved/mirror-allowed-2", FX_MIR, F_MIR, "cline", SRC_019,
         tm_json(PAYLOAD_DUP), True, "PRESERVED")

# 8. REWRITTEN, JSON form: the declared path holds a different value.
PAYLOAD_RW = {"content": [{"type": "text", "text": "Found two synthetic records."}],
              "structuredContent": {"count": 3,
                                    "items": [{"id": "DCF-019-A", "value": "SYNTHETIC-VALUE-A"}]},
              "isError": False}
run_case("rewritten/json/count-2-to-3", FX_019, F_COUNT, "cline", SRC_019,
         tm_json(PAYLOAD_RW), True, "REWRITTEN")

# 9. REWRITTEN, text form: the slot holds a different token.
run_case("rewritten/text/slot-filled", FX_TXT, F_TXT, "goose", SRC_TXT,
         tm_text("The value is SYNTHETIC-TOKEN-OTHER."), True, "REWRITTEN")
# 9b. MISSING, text form: the slot is empty (value deleted, not replaced).
run_case("missing/text/slot-empty", FX_TXT, F_TXT, "goose", SRC_TXT,
         tm_text("The value is ."), True, "MISSING")

# 9c. Whole-block value in flat text: dropped block -> MISSING,
# replaced block -> REWRITTEN (Goose joins blocks with " ").
SRC_3LINES = {"content": [
    {"type": "text", "text": "First synthetic line SYNTHETIC-VALUE-002-FIRST."},
    {"type": "text", "text": "Second synthetic line SYNTHETIC-VALUE-002-SECOND."},
    {"type": "text", "text": "Third synthetic line SYNTHETIC-VALUE-002-THIRD."}],
    "isError": False}
F_LINE2 = fact("line-2", ["$.content[1].text"],
               "Second synthetic line SYNTHETIC-VALUE-002-SECOND.")
FX_3LINES = fx([F_LINE2])
run_case("missing/text/whole-block-dropped", FX_3LINES, F_LINE2, "goose", SRC_3LINES,
         tm_text("First synthetic line SYNTHETIC-VALUE-002-FIRST.  Third synthetic line SYNTHETIC-VALUE-002-THIRD."),
         True, "MISSING")
run_case("rewritten/text/whole-block-replaced", FX_3LINES, F_LINE2, "goose", SRC_3LINES,
         tm_text("First synthetic line SYNTHETIC-VALUE-002-FIRST. Second synthetic line SYNTHETIC-VALUE-002-SECOND-REWRITTEN. Third synthetic line SYNTHETIC-VALUE-002-THIRD."),
         True, "REWRITTEN")

# 10. CONFLICTED, source-level: content and structuredContent disagree.
SRC_CONFLICT = {"content": [{"type": "text", "text": "SYNTHETIC-VALUE-TEXT"}],
                "structuredContent": {"value": "SYNTHETIC-VALUE-STRUCTURED"}, "isError": False}
F_CONFLICT = fact("value-c", ["$.content[0].text", "$.structuredContent.value"],
                  "SYNTHETIC-VALUE-STRUCTURED")
FX_CONFLICT = fx([F_CONFLICT])
run_case("conflicted/source", FX_CONFLICT, F_CONFLICT, "cline", SRC_CONFLICT,
         tm_json(dict(SRC_CONFLICT)), True, "CONFLICTED")
run_case("conflicted/source/goose", FX_CONFLICT, F_CONFLICT, "goose", SRC_CONFLICT,
         tm_text("SYNTHETIC-VALUE-TEXT"), True, "CONFLICTED")

# 11. CONFLICTED, provider-level: content text rewritten, structured kept.
PAYLOAD_PCONFLICT = {"content": [{"type": "text", "text": "Summary: SYNTHETIC-OTHER."}],
                     "structuredContent": {"marker": "SYNTHETIC-MARKER"}, "isError": False}
SRC_MARKER = {"content": [{"type": "text", "text": "Summary: SYNTHETIC-MARKER."}],
              "structuredContent": {"marker": "SYNTHETIC-MARKER"}, "isError": False}
F_MARKER = fact("marker", ["$.content[0].text", "$.structuredContent.marker"], "SYNTHETIC-MARKER")
FX_MARKER = fx([F_MARKER])
run_case("conflicted/provider", FX_MARKER, F_MARKER, "cline", SRC_MARKER,
         tm_json(PAYLOAD_PCONFLICT), True, "CONFLICTED")

# 12. EXPECTED_CLIENT_HANDLED: no post-tool request, disposition says so.
FX_ECH = fx([F_COUNT], disposition="EXPECTED_CLIENT_HANDLED")
run_case("expected-client-handled", FX_ECH, F_COUNT, "cline", SRC_019, [], False,
         "EXPECTED_CLIENT_HANDLED")

# 13. CAPTURE_INCOMPLETE: no post-tool request, but MODEL_VISIBLE expected.
run_case("capture-incomplete", FX_019, F_COUNT, "cline", SRC_019, [], False,
         "CAPTURE_INCOMPLETE")

# 14. Number vs numeric string: 42 (number) and "42" (string) are distinct.
SRC_NUM = {"content": [{"type": "text", "text": "Numeric record ready."}],
           "structuredContent": {"count_int": 42, "count_str": "42"}, "isError": False}
F_INT = fact("count-int", ["$.structuredContent.count_int"], 42)
F_STR = fact("count-str", ["$.structuredContent.count_str"], "42")
FX_NUM = fx([F_INT, F_STR])
run_case("preserved/number-42", FX_NUM, F_INT, "cline", SRC_NUM, tm_json(dict(SRC_NUM)), True, "PRESERVED")
run_case("preserved/string-42", FX_NUM, F_STR, "cline", SRC_NUM, tm_json(dict(SRC_NUM)), True, "PRESERVED")
PAYLOAD_NUM_RW = {"content": [{"type": "text", "text": "Numeric record ready."}],
                  "structuredContent": {"count_int": "42", "count_str": "42"}, "isError": False}
run_case("rewritten/number-to-string", FX_NUM, F_INT, "cline", SRC_NUM,
         tm_json(PAYLOAD_NUM_RW), True, "REWRITTEN")

# 15. Explicit null is a value, not "missing".
SRC_NULL = {"content": [{"type": "text", "text": "Optional record ready."}],
            "structuredContent": {"explicit_null": None}, "isError": False}
F_NULL = fact("null-1", ["$.structuredContent.explicit_null"], None)
FX_NULL = fx([F_NULL])
run_case("preserved/explicit-null", FX_NULL, F_NULL, "cline", SRC_NULL,
         tm_json(dict(SRC_NULL)), True, "PRESERVED")
run_case("missing/null-dropped", FX_NULL, F_NULL, "cline", SRC_NULL,
         tm_json({"content": [{"type": "text", "text": "Optional record ready."}],
                  "structuredContent": {}, "isError": False}), True, "MISSING")

# 16. Optional absent fact: consistent absence PRESERVED, invented REWRITTEN.
F_ABS = fact("absent-1", ["$.structuredContent.absent_key"], None, required=False)
FX_ABS = fx([F_ABS])
run_case("preserved/optional-absent", FX_ABS, F_ABS, "cline", SRC_NULL,
         tm_json(dict(SRC_NULL)), True, "PRESERVED")
run_case("rewritten/optional-invented", FX_ABS, F_ABS, "cline", SRC_NULL,
         tm_json({"content": [{"type": "text", "text": "Optional record ready."}],
                  "structuredContent": {"absent_key": "SYNTHETIC-INVENTED"},
                  "isError": False}), True, "REWRITTEN")

# 17. Image facts: data hash match, MIME placeholder, missing, rewritten.
# Build the 1x1 PNGs with the same stdlib encoder as the fixtures.
import struct
import zlib
import binascii


def png_1x1(r, g, b, a=255):
    raw = b"\x00" + bytes([r, g, b, a])

    def chunk(typ, data):
        c = struct.pack(">I", len(data)) + typ + data
        return c + struct.pack(">I", binascii.crc32(typ + data) & 0xFFFFFFFF)

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


RED = png_1x1(255, 0, 0)
BLUE = png_1x1(0, 0, 255)
RED_SHA = hashlib.sha256(RED).hexdigest()
RED_B64 = base64.b64encode(RED).decode()
SRC_IMG = {"content": [{"type": "image", "data": RED_B64, "mimeType": "image/png"}],
           "structuredContent": {"image_id": "IMG-TEST-A"}, "isError": False}
F_IMG = fact("image-1", ["$.content[0].data"], RED_SHA, reps=["image-data", "image-placeholder"],
             kind="image-sha256", mime="image/png")
FX_IMG = fx([F_IMG])
run_case("preserved/image-data", FX_IMG, F_IMG, "cline", SRC_IMG,
         tm_json(dict(SRC_IMG)), True, "PRESERVED")
run_case("missing/image-omitted", FX_IMG, F_IMG, "goose", SRC_IMG,
         tm_text("This tool result included an image that was omitted as the model does not support vision."),
         True, "MISSING")
run_case("preserved/image-placeholder-mime", FX_IMG, F_IMG, "goose", SRC_IMG,
         tm_text("[image/png placeholder]"), True, "PRESERVED")
BLUE_B64 = base64.b64encode(BLUE).decode()
PAYLOAD_IMG_RW = {"content": [{"type": "image", "data": BLUE_B64, "mimeType": "image/png"}],
                  "structuredContent": {"image_id": "IMG-TEST-A"}, "isError": False}
run_case("rewritten/image-data-changed", FX_IMG, F_IMG, "cline", SRC_IMG,
         tm_json(PAYLOAD_IMG_RW), True, "REWRITTEN")

# 18. Protocol-error facts: code/message rendered as text by the client.
SRC_ERR = {"code": -32602, "message": "Invalid params: something (simulated)."}
FX_ERR = fx([fact("code-e", ["$.error.code"], -32602),
             fact("msg-e", ["$.error.message"], "Invalid params")])
FX_ERR["mcpResponse"] = {"error": SRC_ERR}
run_case("preserved/error/cline-render", FX_ERR, FX_ERR["facts"][0], "cline", SRC_ERR,
         [{"form": "json-error", "raw": '{"error": "MCP error -32602: Invalid params: something (simulated)."}',
           "parsed": {"error": "MCP error -32602: Invalid params: something (simulated)."}}],
         True, "PRESERVED")
run_case("preserved/error/goose-render", FX_ERR, FX_ERR["facts"][1], "goose", SRC_ERR,
         tm_text("The tool call returned the following error:\n-32603: -32602: MCP error -32602: Invalid params: something (simulated)."),
         True, "PRESERVED")

# 19. Same-valued sibling field is not a duplicate (DC-018 width/height).
# Source carries 1 at BOTH width and height; the provider does too. The
# width fact is PRESERVED, not DUPLICATED.
SRC_WH = {"content": [{"type": "text", "text": "Image record ready."}],
          "structuredContent": {"width": 1, "height": 1}, "isError": False}
F_WIDTH = fact("width-1", ["$.structuredContent.width"], 1)
FX_WH = fx([F_WIDTH])
run_case("preserved/same-valued-sibling", FX_WH, F_WIDTH, "cline", SRC_WH,
         tm_json(dict(SRC_WH)), True, "PRESERVED")
# ...but a genuinely added copy still counts as DUPLICATED.
PAYLOAD_WH_DUP = {"content": [{"type": "text", "text": "Image record ready."}],
                  "structuredContent": {"width": 1, "height": 1, "width_copy": 1}, "isError": False}
run_case("duplicated/added-copy-same-value", FX_WH, F_WIDTH, "cline", SRC_WH,
         tm_json(PAYLOAD_WH_DUP), True, "DUPLICATED")

# 20. JSON-text mirror carrying a number (DC-021 total): the content text
# '{"total": 55.25}' and structuredContent agree; not a conflict.
SRC_MIR_NUM = {"content": [{"type": "text", "text": '{"order_id": "DCF-021-ORDER", "total": 55.25}'}],
               "structuredContent": {"order_id": "DCF-021-ORDER", "total": 55.25}, "isError": False}
F_TOTAL_MIR = fact("total-mir", ["$.content[0].text", "$.structuredContent.total"], 55.25, mult=2)
FX_MIR_NUM = fx([F_TOTAL_MIR])
run_case("preserved/json-text-number-mirror", FX_MIR_NUM, F_TOTAL_MIR, "cline", SRC_MIR_NUM,
         tm_json(dict(SRC_MIR_NUM)), True, "PRESERVED")

# 21. Digit inside a longer token is not the value (DC-026 mirror-count).
# Goose flat text contains "DCF-026-A" (twice: id + value) but no
# standalone 2; the mirror_count fact (expected 2) is MISSING, not
# DUPLICATED.
SRC_MC = {"content": [{"type": "text", "text": '{"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A"}'}],
          "structuredContent": {"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A",
                                "mirror_count": 2}, "isError": False}
F_MC = fact("mirror-count", ["$.structuredContent.mirror_count"], 2)
FX_MC = fx([F_MC])
run_case("missing/digit-inside-token", FX_MC, F_MC, "goose", SRC_MC,
         tm_text('{"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A"}'), True, "MISSING")
# ...while a real standalone 55.25 in the flat text IS preserved.
F_TOT_TXT = fact("total-txt", ["$.content[0].text", "$.structuredContent.total"], 55.25, mult=2)
FX_TOT_TXT = fx([F_TOT_TXT])
run_case("preserved/standalone-number-in-text", FX_TOT_TXT, F_TOT_TXT, "goose", SRC_MIR_NUM,
         tm_text('{"order_id": "DCF-021-ORDER", "total": 55.25}'), True, "PRESERVED")

# 22. T003-FIX: provider-body normalization for the canonical hash
# (rules N1-N6). Volatile client-injected fields must not change the
# canonical hash; real body content changes must still change it.
def _body_goose(current_time, workdir):
    return {"model": "dualchannel-deterministic-v1",
            "messages": [
                {"role": "user", "content": "Call the MCP tool get_fixture with fixture_id DC-001, then reply with the exact value field from the tool result.\n<turn-context>\n<current-time>" + current_time + "</current-time>\n<working-directory>" + workdir + "</working-directory>\n</turn-context>"},
                {"role": "assistant", "content": None,
                 "tool_calls": [{"id": "call_dc_dc_001", "type": "function",
                                 "function": {"name": "dualchannel-mock__get_fixture",
                                              "arguments": '{"fixture_id":"DC-001"}'}}]},
                {"role": "tool", "content": "The synthetic record value is SYNTHETIC-VALUE-001-ALPHA.",
                 "tool_call_id": "call_dc_dc_001"}],
            "tools": [{"type": "function", "function": {"name": "dualchannel-mock__get_fixture"}}]}


def _body_cline(date, workdir):
    return {"model": "dualchannel-deterministic-v1",
            "messages": [
                {"role": "system", "content": "You are Cline.\n<env>\n1. Platform: linux\n2. Date: " + date + "\n3. IDE: Terminal Shell\n4. Working Directory: " + workdir + "\n</env>"},
                {"role": "tool", "content": '{"content": [{"type": "text", "text": "The synthetic record value is SYNTHETIC-VALUE-001-ALPHA."}]}'}]}


_GOOSE_A = _body_goose("2026-11-07 23:25:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_B = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_C = _body_goose("2026-11-08 00:05:00 +00:00", "/somewhere/else/checkout")
check("norm/goose-current-time-across-runs",
      O.provider_body_canonical_sha256(_GOOSE_A), O.provider_body_canonical_sha256(_GOOSE_B))
check("norm/goose-working-directory",
      O.provider_body_canonical_sha256(_GOOSE_A), O.provider_body_canonical_sha256(_GOOSE_C))
_GOOSE_BUDGET = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_BUDGET["messages"][0]["content"] = _GOOSE_BUDGET["messages"][0]["content"].replace(
    "</turn-context>", "<turn-budget>7 remaining</turn-budget>\n</turn-context>")
_GOOSE_BUDGET2 = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_BUDGET2["messages"][0]["content"] = _GOOSE_BUDGET2["messages"][0]["content"].replace(
    "</turn-context>", "<turn-budget>3 remaining</turn-budget>\n</turn-context>")
check("norm/goose-turn-budget-value",
      O.provider_body_canonical_sha256(_GOOSE_BUDGET), O.provider_body_canonical_sha256(_GOOSE_BUDGET2))
_CLINE_A = _body_cline("11/7/2026", "/home/hatch/workspace/p018-dualchannel")
_CLINE_B = _body_cline("11/8/2026", "/home/hatch/workspace/p018-dualchannel")
_CLINE_C = _body_cline("11/8/2026", "/somewhere/else/checkout")
check("norm/cline-env-date-next-day",
      O.provider_body_canonical_sha256(_CLINE_A), O.provider_body_canonical_sha256(_CLINE_B))
check("norm/cline-env-working-directory",
      O.provider_body_canonical_sha256(_CLINE_A), O.provider_body_canonical_sha256(_CLINE_C))
# Sensitivity: a real fact-value change MUST still change the canonical hash.
_GOOSE_RW = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_RW["messages"][2]["content"] = "The synthetic record value is SYNTHETIC-VALUE-001-OTHER."
check("sensitivity/fact-value-change-differs",
      O.provider_body_canonical_sha256(_GOOSE_A) != O.provider_body_canonical_sha256(_GOOSE_RW), True)
# Sensitivity: a date-like string OUTSIDE the <env> block (e.g. inside a
# tool message) is fact content, not operational context — it must NOT
# be normalized away.
_GOOSE_D1 = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_D1["messages"][2]["content"] = "Record dated Date: 11/7/2026."
_GOOSE_D2 = _body_goose("2026-11-07 23:38:00 +00:00", "/home/hatch/workspace/p018-dualchannel")
_GOOSE_D2["messages"][2]["content"] = "Record dated Date: 11/8/2026."
check("sensitivity/date-outside-env-differs",
      O.provider_body_canonical_sha256(_GOOSE_D1) != O.provider_body_canonical_sha256(_GOOSE_D2), True)
# Normalization must not mutate its input.
import copy as _copy
_before = _copy.deepcopy(_GOOSE_A)
O.normalize_provider_body(_GOOSE_A)
check("norm/does-not-mutate-input", _GOOSE_A, _before)

print(f"\ngolden tests: {PASSED} passed, {FAILED} failed")
if FAILED:
    print("failed cases:", ", ".join(FAILURES))
sys.exit(0 if FAILED == 0 else 1)
