#!/usr/bin/env python3
"""T003 authoring script: hand-written DC-001..DC-032 fixture literals.

Every expectedValue / expected classification in this file is a literal
written by the T003 author. Nothing here is generated from production
code (there is no production classifier yet) and nothing here is derived
from Oracle output. The script only serialises the literals to JSON and
computes each fixture's self SHA-256.

Self SHA-256: sha256 of canonical JSON (json.dumps sort_keys=True,
separators=(',', ':')) of the fixture object WITHOUT the 'sha256' field.

Image bytes: synthetic 1x1 placeholders generated locally, never read
from real pictures.
  - PNG: pure-stdlib encoder (struct + zlib), RGBA 1x1.
  - JPEG: Pillow (local generation tool only, PIL 10.2.0 on this VM);
    the bytes are frozen into the fixture JSON files by this script.
Run: python3 scripts/s0/build-fixtures.py
Output: fixtures/DC-001.json .. fixtures/DC-032.json
"""
import base64
import binascii
import hashlib
import io
import json
import struct
import sys
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
OUT = ROOT / "fixtures"

SCHEMA_VERSION = "dualchannel.fixture.v1"
TOOL = {
    "name": "get_fixture",
    "inputSchema": {
        "type": "object",
        "properties": {"fixture_id": {"type": "string"}},
        "required": ["fixture_id"],
    },
}


def png_1x1(r, g, b, a=255):
    """Deterministic 1x1 RGBA PNG bytes (stdlib only)."""
    raw = b"\x00" + bytes([r, g, b, a])  # filter byte 0 + one RGBA pixel

    def chunk(typ, data):
        c = struct.pack(">I", len(data)) + typ + data
        return c + struct.pack(">I", binascii.crc32(typ + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


def jpeg_1x1(r, g, b):
    """Deterministic 1x1 RGB JPEG bytes via Pillow (generation tool only)."""
    from PIL import Image

    img = Image.new("RGB", (1, 1), (r, g, b))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=95)
    return buf.getvalue()


def b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


# --- synthetic image bytes (frozen by this script into the fixtures) ---
PNG_RED = png_1x1(255, 0, 0)
PNG_BLUE = png_1x1(0, 0, 255)
PNG_GREEN = png_1x1(0, 255, 0)
PNG_YELLOW = png_1x1(255, 255, 0)
PNG_GRAY = png_1x1(128, 128, 128)
JPEG_A = jpeg_1x1(200, 30, 40)

IMG = {
    "png_red": {"b64": b64(PNG_RED), "sha": sha256_hex(PNG_RED), "mime": "image/png"},
    "png_blue": {"b64": b64(PNG_BLUE), "sha": sha256_hex(PNG_BLUE), "mime": "image/png"},
    "png_green": {"b64": b64(PNG_GREEN), "sha": sha256_hex(PNG_GREEN), "mime": "image/png"},
    "png_yellow": {"b64": b64(PNG_YELLOW), "sha": sha256_hex(PNG_YELLOW), "mime": "image/png"},
    "png_gray": {"b64": b64(PNG_GRAY), "sha": sha256_hex(PNG_GRAY), "mime": "image/png"},
    "jpeg_a": {"b64": b64(JPEG_A), "sha": sha256_hex(JPEG_A), "mime": "image/jpeg"},
}


def fact(fact_id, paths, value, required=True, mult=1, reps=None, kind=None, mime=None):
    f = {
        "factId": fact_id,
        "sourcePaths": paths,
        "expectedValue": value,
        "required": required,
        "expectedMultiplicity": mult,
        "allowedRepresentations": reps or ["json", "json-text"],
    }
    if kind:
        f["valueKind"] = kind
    if mime:
        f["mime"] = mime
    return f


def proj(cline_exp, goose_exp, cline_mult=None, goose_mult=None,
         cline_form="json", goose_form="text", notes=""):
    """Per-client projection contract. exp maps are factId -> expected class."""
    return {
        "cline": {
            "toolMessageForm": cline_form,
            "locations": [
                "messages[] with role=tool -> content (JSON string of the full MCP result) -> same paths as sourcePaths"
            ],
            "expectedMultiplicityByFact": cline_mult or {},
            "expectedClassificationByFact": cline_exp,
        },
        "goose": {
            "toolMessageForm": goose_form,
            "locations": [
                "messages[] with role=tool -> content (flattened plain text of MCP content blocks only)"
            ],
            "expectedMultiplicityByFact": goose_mult or {},
            "expectedClassificationByFact": goose_exp,
        },
        "notes": notes,
    }


def overall(exp_map):
    vals = sorted(set(exp_map.values()))
    return vals[0] if len(vals) == 1 else "MIXED"


def build(fixture_id, category, mcp_response, facts, disposition, projection, tool=None):
    fx = {
        "schemaVersion": SCHEMA_VERSION,
        "fixtureId": fixture_id,
        "category": category,
        "protocolProfile": "client-negotiated",
        "tool": tool or TOOL,
        "mcpResponse": mcp_response,
        "facts": facts,
        "expectedDisposition": disposition,
        "expectedClassification": {
            "cline": overall(projection["cline"]["expectedClassificationByFact"]),
            "goose": overall(projection["goose"]["expectedClassificationByFact"]),
        },
        "clientProjection": projection,
    }
    canon = json.dumps(fx, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    fx["sha256"] = hashlib.sha256(canon.encode("utf-8")).hexdigest()
    return fx


def result(content, structured=None, is_error=False):
    r = {"content": content, "isError": is_error}
    if structured is not None:
        r["structuredContent"] = structured
    return r


def text_block(text):
    return {"type": "text", "text": text}


def image_block(img_key):
    return {"type": "image", "data": IMG[img_key]["b64"], "mimeType": IMG[img_key]["mime"]}


FIXTURES = []

# ================= DC-001..DC-006 : text =================
FIXTURES.append(build(
    "DC-001", "text",
    result([text_block("The synthetic record value is SYNTHETIC-VALUE-001-ALPHA.")]),
    [fact("text-001", ["$.content[0].text"],
          "The synthetic record value is SYNTHETIC-VALUE-001-ALPHA.",
          mult=1, reps=["text", "json-text"])],
    "MODEL_VISIBLE",
    proj({"text-001": "PRESERVED"}, {"text-001": "PRESERVED"}),
))
FIXTURES.append(build(
    "DC-002", "text",
    result([
        text_block("First synthetic line SYNTHETIC-VALUE-002-FIRST."),
        text_block("Second synthetic line SYNTHETIC-VALUE-002-SECOND."),
        text_block("Third synthetic line SYNTHETIC-VALUE-002-THIRD."),
    ]),
    [
        fact("line-002-first", ["$.content[0].text"],
             "First synthetic line SYNTHETIC-VALUE-002-FIRST.", reps=["text", "json-text"]),
        fact("line-002-second", ["$.content[1].text"],
             "Second synthetic line SYNTHETIC-VALUE-002-SECOND.", reps=["text", "json-text"]),
        fact("line-002-third", ["$.content[2].text"],
             "Third synthetic line SYNTHETIC-VALUE-002-THIRD.", reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"line-002-first": "PRESERVED", "line-002-second": "PRESERVED",
          "line-002-third": "PRESERVED"},
         {"line-002-first": "PRESERVED", "line-002-second": "PRESERVED",
          "line-002-third": "PRESERVED"}),
))
FIXTURES.append(build(
    "DC-003", "text",
    result([text_block("中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！")]),
    [
        fact("text-003-full", ["$.content[0].text"],
             "中文合成记录：SYNTHETIC-VALUE-003-中文，café — naïve — ☃ snowman，标点！！",
             reps=["text", "json-text"]),
        fact("token-003", ["$.content[0].text"], "SYNTHETIC-VALUE-003-中文",
             reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"text-003-full": "PRESERVED", "token-003": "PRESERVED"},
         {"text-003-full": "PRESERVED", "token-003": "PRESERVED"}),
))
FIXTURES.append(build(
    "DC-004", "text",
    result([
        {"type": "text", "text": "",
         "annotations": {"audience": ["user"], "priority": 0.5}},
        text_block("Empty-block marker: SYNTHETIC-VALUE-004-MARKER."),
    ]),
    [
        fact("marker-004", ["$.content[1].text"],
             "Empty-block marker: SYNTHETIC-VALUE-004-MARKER.", reps=["text", "json-text"]),
        fact("audience-004", ["$.content[0].annotations.audience[0]"], "user",
             required=False, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"marker-004": "PRESERVED", "audience-004": "PRESERVED"},
         {"marker-004": "PRESERVED", "audience-004": "MISSING"},
         notes="Goose flattens content to plain text; annotations are not text and are predicted dropped."),
))
FIXTURES.append(build(
    "DC-005", "text",
    result(
        [text_block("Summary: one synthetic record ready. Stable marker SYNTHETIC-VALUE-005-STABLE.")],
        {"summary": "one synthetic record ready.",
         "marker": "SYNTHETIC-VALUE-005-STABLE", "record_id": "DCF-005-A"},
    ),
    [
        fact("marker-005", ["$.content[0].text", "$.structuredContent.marker"],
             "SYNTHETIC-VALUE-005-STABLE", mult=2, reps=["text", "json", "json-text"]),
        fact("record-005", ["$.structuredContent.record_id"], "DCF-005-A", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"marker-005": "PRESERVED", "record-005": "PRESERVED"},
         {"marker-005": "PRESERVED", "record-005": "MISSING"},
         goose_mult={"marker-005": 1},
         notes="marker appears in both content text and structuredContent (allowed mirror, max 2 on Cline JSON form, 1 on Goose text form)."),
))
LONG_006 = "SYNTHETIC-VALUE-006-HEAD " + "ab" * 1000 + " SYNTHETIC-VALUE-006-TAIL"
FIXTURES.append(build(
    "DC-006", "text",
    result([text_block(LONG_006)], {"tail": "SYNTHETIC-VALUE-006-TAIL"}),
    [
        fact("head-006", ["$.content[0].text"], "SYNTHETIC-VALUE-006-HEAD",
             reps=["text", "json-text"]),
        fact("tail-006", ["$.content[0].text", "$.structuredContent.tail"],
             "SYNTHETIC-VALUE-006-TAIL", mult=2, reps=["text", "json", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"head-006": "PRESERVED", "tail-006": "PRESERVED"},
         {"head-006": "PRESERVED", "tail-006": "PRESERVED"},
         goose_mult={"tail-006": 1},
         notes="Long text (~2k chars): head token near start, tail token at the very end; tail is mirrored in structuredContent."),
))

# ================= DC-007..DC-012 : nested JSON =================
FIXTURES.append(build(
    "DC-007", "nested-json",
    result([text_block("Nested record ready.")],
           {"user": {"name": "SYNTHETIC-USER-007", "id": "DCF-007-U1",
                     "contact": {"email": "synthetic-007@example.local",
                                 "city": "SYNTHETIC-CITY-007"}}}),
    [
        fact("name-007", ["$.structuredContent.user.name"], "SYNTHETIC-USER-007", reps=["json"]),
        fact("email-007", ["$.structuredContent.user.contact.email"],
             "synthetic-007@example.local", reps=["json"]),
        fact("city-007", ["$.structuredContent.user.contact.city"],
             "SYNTHETIC-CITY-007", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"name-007": "PRESERVED", "email-007": "PRESERVED", "city-007": "PRESERVED"},
         {"name-007": "MISSING", "email-007": "MISSING", "city-007": "MISSING"},
         notes="Two-level nested object, structuredContent only; Goose is predicted to drop it (T001: Goose flattens content text only)."),
))
FIXTURES.append(build(
    "DC-008", "nested-json",
    result([text_block("Array record ready.")],
           {"groups": [
               {"name": "SYNTHETIC-GROUP-008-A",
                "members": [{"id": "DCF-008-M1", "tag": "SYNTHETIC-TAG-008-M1"},
                            {"id": "DCF-008-M2", "tag": "SYNTHETIC-TAG-008-M2"}]},
               {"name": "SYNTHETIC-GROUP-008-B", "members": []}]}),
    [
        fact("group-008-a", ["$.structuredContent.groups[0].name"],
             "SYNTHETIC-GROUP-008-A", reps=["json"]),
        fact("tag-008-m1", ["$.structuredContent.groups[0].members[0].tag"],
             "SYNTHETIC-TAG-008-M1", reps=["json"]),
        fact("tag-008-m2", ["$.structuredContent.groups[0].members[1].tag"],
             "SYNTHETIC-TAG-008-M2", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"group-008-a": "PRESERVED", "tag-008-m1": "PRESERVED", "tag-008-m2": "PRESERVED"},
         {"group-008-a": "MISSING", "tag-008-m1": "MISSING", "tag-008-m2": "MISSING"}),
))
FIXTURES.append(build(
    "DC-009", "nested-json",
    result(
        [text_block('{"id": "DCF-009-A", "value": "SYNTHETIC-VALUE-009-A", "nested": {"flag": true, "n": 7}}')],
        {"id": "DCF-009-A", "value": "SYNTHETIC-VALUE-009-A"},
    ),
    [
        fact("value-009", ["$.content[0].text", "$.structuredContent.value"],
             "SYNTHETIC-VALUE-009-A", mult=2, reps=["json", "json-text"]),
        fact("id-009", ["$.content[0].text", "$.structuredContent.id"],
             "DCF-009-A", mult=2, reps=["json", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"value-009": "PRESERVED", "id-009": "PRESERVED"},
         {"value-009": "PRESERVED", "id-009": "PRESERVED"},
         goose_mult={"value-009": 1, "id-009": 1},
         notes="JSON serialised as content text AND mirrored in structuredContent (allowed mirror, max 2 Cline / 1 Goose)."),
))
FIXTURES.append(build(
    "DC-010", "nested-json",
    result([text_block("Numeric record ready.")],
           {"count_int": 42, "count_str": "42", "price": 19.95, "price_str": "19.95"}),
    [
        fact("count-int-010", ["$.structuredContent.count_int"], 42, reps=["json"]),
        fact("count-str-010", ["$.structuredContent.count_str"], "42", reps=["json"]),
        fact("price-010", ["$.structuredContent.price"], 19.95, reps=["json"]),
        fact("price-str-010", ["$.structuredContent.price_str"], "19.95", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"count-int-010": "PRESERVED", "count-str-010": "PRESERVED",
          "price-010": "PRESERVED", "price-str-010": "PRESERVED"},
         {"count-int-010": "MISSING", "count-str-010": "MISSING",
          "price-010": "MISSING", "price-str-010": "MISSING"},
         notes="Number vs numeric-string type distinction; Oracle compares type-sensitively in JSON form."),
))
FIXTURES.append(build(
    "DC-011", "nested-json",
    result([text_block("Unicode record ready.")],
           {"合成键": "SYNTHETIC-VALUE-011-KEY",
            "emoji🎉": "SYNTHETIC-VALUE-011-EMOJI",
            "nested": {"café": "SYNTHETIC-VALUE-011-CAFE"}}),
    [
        fact("key-011", ["$.structuredContent.合成键"], "SYNTHETIC-VALUE-011-KEY", reps=["json"]),
        fact("emoji-011", ["$.structuredContent.emoji🎉"], "SYNTHETIC-VALUE-011-EMOJI", reps=["json"]),
        fact("cafe-011", ["$.structuredContent.nested.café"], "SYNTHETIC-VALUE-011-CAFE", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"key-011": "PRESERVED", "emoji-011": "PRESERVED", "cafe-011": "PRESERVED"},
         {"key-011": "MISSING", "emoji-011": "MISSING", "cafe-011": "MISSING"}),
))
FIXTURES.append(build(
    "DC-012", "nested-json",
    result([text_block("Deep record ready.")],
           {"a": {"b": {"c": {"d": {"required_deep": "SYNTHETIC-VALUE-012-DEEP"}}}},
            "empty_val": None, "present": "SYNTHETIC-VALUE-012-PRESENT"}),
    [
        fact("deep-012", ["$.structuredContent.a.b.c.d.required_deep"],
             "SYNTHETIC-VALUE-012-DEEP", reps=["json"]),
        fact("empty-012", ["$.structuredContent.empty_val"], None, reps=["json"]),
        fact("present-012", ["$.structuredContent.present"],
             "SYNTHETIC-VALUE-012-PRESENT", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"deep-012": "PRESERVED", "empty-012": "PRESERVED", "present-012": "PRESERVED"},
         {"deep-012": "MISSING", "empty-012": "MISSING", "present-012": "MISSING"},
         notes="Deep required field plus an explicit null (null must be preserved as null, not treated as missing)."),
))

# ================= DC-013..DC-018 : image placeholder =================
def image_fact(fact_id, path, img_key):
    return fact(fact_id, [path], IMG[img_key]["sha"], reps=["image-data", "image-placeholder"],
                kind="image-sha256", mime=IMG[img_key]["mime"])


FIXTURES.append(build(
    "DC-013", "image",
    result([image_block("png_red")],
           {"image_id": "IMG-DC-013-A", "mime": "image/png", "note": "SYNTHETIC-IMAGE-013"}),
    [
        image_fact("image-013", "$.content[0].data", "png_red"),
        fact("image-id-013", ["$.structuredContent.image_id"], "IMG-DC-013-A", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"image-013": "PRESERVED", "image-id-013": "PRESERVED"},
         {"image-013": "MISSING", "image-id-013": "MISSING"},
         notes="Single synthetic 1x1 PNG. Goose image flattening unknown at design time; predicted MISSING."),
))
FIXTURES.append(build(
    "DC-014", "image",
    result([image_block("png_red"), image_block("png_blue")],
           {"image_ids": ["IMG-DC-014-A", "IMG-DC-014-B"]}),
    [
        image_fact("image-014-a", "$.content[0].data", "png_red"),
        image_fact("image-014-b", "$.content[1].data", "png_blue"),
        fact("image-id-014-a", ["$.structuredContent.image_ids[0]"], "IMG-DC-014-A", reps=["json"]),
        fact("image-id-014-b", ["$.structuredContent.image_ids[1]"], "IMG-DC-014-B", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"image-014-a": "PRESERVED", "image-014-b": "PRESERVED",
          "image-id-014-a": "PRESERVED", "image-id-014-b": "PRESERVED"},
         {"image-014-a": "MISSING", "image-014-b": "MISSING",
          "image-id-014-a": "MISSING", "image-id-014-b": "MISSING"}),
))
FIXTURES.append(build(
    "DC-015", "image",
    result([text_block("Caption: SYNTHETIC-VALUE-015-CAPTION."), image_block("png_green")],
           {"image_id": "IMG-DC-015-A", "caption": "SYNTHETIC-VALUE-015-CAPTION"}),
    [
        fact("caption-015", ["$.content[0].text", "$.structuredContent.caption"],
             "SYNTHETIC-VALUE-015-CAPTION", mult=2, reps=["text", "json", "json-text"]),
        image_fact("image-015", "$.content[1].data", "png_green"),
        fact("image-id-015", ["$.structuredContent.image_id"], "IMG-DC-015-A", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"caption-015": "PRESERVED", "image-015": "PRESERVED", "image-id-015": "PRESERVED"},
         {"caption-015": "PRESERVED", "image-015": "MISSING", "image-id-015": "MISSING"},
         goose_mult={"caption-015": 1}),
))
FIXTURES.append(build(
    "DC-016", "image",
    result([image_block("jpeg_a")],
           {"image_id": "IMG-DC-016-A", "mime": "image/jpeg"}),
    [
        image_fact("image-016", "$.content[0].data", "jpeg_a"),
        fact("image-id-016", ["$.structuredContent.image_id"], "IMG-DC-016-A", reps=["json"]),
        fact("mime-016", ["$.content[0].mimeType", "$.structuredContent.mime"],
             "image/jpeg", mult=2, reps=["json", "image-placeholder"]),
    ],
    "MODEL_VISIBLE",
    proj({"image-016": "PRESERVED", "image-id-016": "PRESERVED", "mime-016": "PRESERVED"},
         {"image-016": "MISSING", "image-id-016": "MISSING", "mime-016": "MISSING"},
         goose_mult={"mime-016": 1},
         notes="JPEG placeholder: MIME image/jpeg must be retained alongside the data hash."),
))
FIXTURES.append(build(
    "DC-017", "image",
    result([image_block("png_yellow"),
            text_block("Image hash witness SYNTHETIC-VALUE-017-WITNESS.")],
           {"image_id": "IMG-DC-017-A", "sha256": IMG["png_yellow"]["sha"]}),
    [
        image_fact("image-017", "$.content[0].data", "png_yellow"),
        fact("hash-text-017", ["$.structuredContent.sha256"], IMG["png_yellow"]["sha"],
             reps=["json"]),
        fact("witness-017", ["$.content[1].text"],
             "Image hash witness SYNTHETIC-VALUE-017-WITNESS.", reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"image-017": "PRESERVED", "hash-text-017": "PRESERVED", "witness-017": "PRESERVED"},
         {"image-017": "MISSING", "hash-text-017": "MISSING", "witness-017": "PRESERVED"}),
))
FIXTURES.append(build(
    "DC-018", "image",
    result([image_block("png_gray")],
           {"image_id": "IMG-DC-018-A", "mime": "image/png",
            "width": 1, "height": 1, "label": "SYNTHETIC-LABEL-018"}),
    [
        image_fact("image-018", "$.content[0].data", "png_gray"),
        fact("label-018", ["$.structuredContent.label"], "SYNTHETIC-LABEL-018", reps=["json"]),
        fact("width-018", ["$.structuredContent.width"], 1, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"image-018": "PRESERVED", "label-018": "PRESERVED", "width-018": "PRESERVED"},
         {"image-018": "MISSING", "label-018": "MISSING", "width-018": "MISSING"}),
))

# ================= DC-019..DC-026 : structured result =================
FIXTURES.append(build(
    "DC-019", "structured",
    result([text_block("Found two synthetic records.")],
           {"count": 2,
            "items": [{"id": "DCF-019-A", "value": "SYNTHETIC-VALUE-A"},
                      {"id": "DCF-019-B", "value": "SYNTHETIC-VALUE-B"}]}),
    [
        fact("count-019", ["$.structuredContent.count"], 2, reps=["json"]),
        fact("id-019-a", ["$.structuredContent.items[0].id"], "DCF-019-A", reps=["json"]),
        fact("value-019-a", ["$.structuredContent.items[0].value"],
             "SYNTHETIC-VALUE-A", reps=["json"]),
        fact("id-019-b", ["$.structuredContent.items[1].id"], "DCF-019-B", reps=["json"]),
        fact("value-019-b", ["$.structuredContent.items[1].value"],
             "SYNTHETIC-VALUE-B", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"count-019": "PRESERVED", "id-019-a": "PRESERVED", "value-019-a": "PRESERVED",
          "id-019-b": "PRESERVED", "value-019-b": "PRESERVED"},
         {"count-019": "MISSING", "id-019-a": "MISSING", "value-019-a": "MISSING",
          "id-019-b": "MISSING", "value-019-b": "MISSING"},
         notes="PROJECT_BOOK §6.1 example shape. Content text deliberately spells out 'two' so the digit 2 cannot leak into Goose flat text."),
))
FIXTURES.append(build(
    "DC-020", "structured",
    result([text_block("Structured record ready.")],
           {"order_id": "DCF-020-ORDER", "total": 99.5, "currency": "SYNTHETIC-CUR-020",
            "lines": [{"sku": "DCF-020-SKU-1", "qty": 1}]}),
    [
        fact("order-020", ["$.structuredContent.order_id"], "DCF-020-ORDER", reps=["json"]),
        fact("total-020", ["$.structuredContent.total"], 99.5, reps=["json"]),
        fact("currency-020", ["$.structuredContent.currency"], "SYNTHETIC-CUR-020", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"order-020": "PRESERVED", "total-020": "PRESERVED", "currency-020": "PRESERVED"},
         {"order-020": "MISSING", "total-020": "MISSING", "currency-020": "MISSING"}),
))
FIXTURES.append(build(
    "DC-021", "structured",
    result(
        [text_block('{"order_id": "DCF-021-ORDER", "total": 55.25}')],
        {"order_id": "DCF-021-ORDER", "total": 55.25},
    ),
    [
        fact("order-021", ["$.content[0].text", "$.structuredContent.order_id"],
             "DCF-021-ORDER", mult=2, reps=["json", "json-text"]),
        fact("total-021", ["$.content[0].text", "$.structuredContent.total"],
             55.25, mult=2, reps=["json", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"order-021": "PRESERVED", "total-021": "PRESERVED"},
         {"order-021": "PRESERVED", "total-021": "PRESERVED"},
         goose_mult={"order-021": 1, "total-021": 1},
         notes="content JSON mirror + structuredContent (allowed mirror, max 2 Cline / 1 Goose)."),
))
OUTPUT_SCHEMA_022 = {
    "type": "object",
    "properties": {
        "report": {
            "type": "object",
            "properties": {"title": {"type": "string"}, "score": {"type": "number"}},
            "required": ["title", "score"],
        }
    },
    "required": ["report"],
}
TOOL_022 = dict(TOOL)
TOOL_022["outputSchema"] = OUTPUT_SCHEMA_022
FIXTURES.append(build(
    "DC-022", "structured",
    result([text_block("Report ready.")],
           {"report": {"title": "SYNTHETIC-REPORT-022", "score": 88.5}}),
    [
        fact("title-022", ["$.structuredContent.report.title"],
             "SYNTHETIC-REPORT-022", reps=["json"]),
        fact("score-022", ["$.structuredContent.report.score"], 88.5, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"title-022": "PRESERVED", "score-022": "PRESERVED"},
         {"title-022": "MISSING", "score-022": "MISSING"},
         notes="outputSchema declares the nested report object; the returned value conforms."),
    tool=TOOL_022,
))
FIXTURES.append(build(
    "DC-023", "structured",
    result([text_block("Optional record ready.")],
           {"present": "SYNTHETIC-VALUE-023-PRESENT", "explicit_null": None}),
    [
        fact("present-023", ["$.structuredContent.present"],
             "SYNTHETIC-VALUE-023-PRESENT", reps=["json"]),
        fact("null-023", ["$.structuredContent.explicit_null"], None, reps=["json"]),
        fact("absent-023", ["$.structuredContent.absent_key"], None,
             required=False, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"present-023": "PRESERVED", "null-023": "PRESERVED", "absent-023": "PRESERVED"},
         {"present-023": "MISSING", "null-023": "MISSING", "absent-023": "PRESERVED"},
         notes="absent-023 is optional and absent in the source: consistent absence in the provider request counts as PRESERVED; inventing a value would be REWRITTEN."),
))
FIXTURES.append(build(
    "DC-024", "structured",
    result([text_block("Nested items ready.")],
           {"items": [{"sku": "DCF-024-SKU-1", "qty": 3},
                      {"sku": "DCF-024-SKU-2", "qty": 5}],
            "total_qty": 8}),
    [
        fact("sku-024-1", ["$.structuredContent.items[0].sku"], "DCF-024-SKU-1", reps=["json"]),
        fact("qty-024-1", ["$.structuredContent.items[0].qty"], 3, reps=["json"]),
        fact("sku-024-2", ["$.structuredContent.items[1].sku"], "DCF-024-SKU-2", reps=["json"]),
        fact("total-024", ["$.structuredContent.total_qty"], 8, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"sku-024-1": "PRESERVED", "qty-024-1": "PRESERVED",
          "sku-024-2": "PRESERVED", "total-024": "PRESERVED"},
         {"sku-024-1": "MISSING", "qty-024-1": "MISSING",
          "sku-024-2": "MISSING", "total-024": "MISSING"}),
))
FIXTURES.append(build(
    "DC-025", "structured",
    result([text_block("SYNTHETIC-VALUE-025-TEXT")],
           {"value": "SYNTHETIC-VALUE-025-STRUCTURED", "note": "conflict fixture"}),
    [
        fact("value-025", ["$.content[0].text", "$.structuredContent.value"],
             "SYNTHETIC-VALUE-025-STRUCTURED", reps=["text", "json", "json-text"]),
        fact("note-025", ["$.structuredContent.note"], "conflict fixture", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"value-025": "CONFLICTED", "note-025": "PRESERVED"},
         {"value-025": "CONFLICTED", "note-025": "MISSING"},
         notes="Source conflict: content text carries SYNTHETIC-VALUE-025-TEXT while structuredContent carries a different value for the same fact. Source conflict is reported as CONFLICTED on both paths before any provider check."),
))
FIXTURES.append(build(
    "DC-026", "structured",
    result(
        [text_block('{"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A"}')],
        {"id": "DCF-026-A", "value": "SYNTHETIC-VALUE-026-A", "mirror_count": 2},
    ),
    [
        fact("value-026", ["$.content[0].text", "$.structuredContent.value"],
             "SYNTHETIC-VALUE-026-A", mult=2, reps=["json", "json-text"]),
        fact("id-026", ["$.content[0].text", "$.structuredContent.id"],
             "DCF-026-A", mult=2, reps=["json", "json-text"]),
        fact("mirror-count-026", ["$.structuredContent.mirror_count"], 2, reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"value-026": "PRESERVED", "id-026": "PRESERVED", "mirror-count-026": "PRESERVED"},
         {"value-026": "PRESERVED", "id-026": "PRESERVED", "mirror-count-026": "MISSING"},
         goose_mult={"value-026": 1, "id-026": 1},
         notes="Duplicate fact with a declared allowed mirror: 2 occurrences on the Cline JSON form (content JSON mirror + structuredContent) are PRESERVED, not DUPLICATED; 1 on Goose text."),
))

# ================= DC-027..DC-032 : error responses =================
# NOTE: DC-029/030/032 were first drafted EXPECTED_CLIENT_HANDLED, but the
# error-path pilot (2026-11-07, matrix pilot run) showed both clients forward
# JSON-RPC protocol errors to the model as tool messages, so their
# dispositions are MODEL_VISIBLE. No fixture in the frozen set now expects
# internal handling; EXPECTED_CLIENT_HANDLED is still covered by the Oracle
# golden tests and by the disposition rule in the Oracle.
FIXTURES.append(build(
    "DC-027", "error",
    result([text_block("Error: synthetic failure SYNTHETIC-ERROR-027.")], is_error=True),
    [fact("error-027", ["$.content[0].text"], "SYNTHETIC-ERROR-027",
          reps=["text", "json-text"])],
    "MODEL_VISIBLE",
    proj({"error-027": "PRESERVED"}, {"error-027": "PRESERVED"},
         notes="isError=true with a text payload; the error text is expected to reach the model request as a tool result."),
))
FIXTURES.append(build(
    "DC-028", "error",
    result([text_block("Error: synthetic structured failure.")],
           {"error": {"code": "SYNTHETIC-ERR-028",
                      "message": "Synthetic structured failure SYNTHETIC-ERROR-028."}},
           is_error=True),
    [
        fact("code-028", ["$.structuredContent.error.code"], "SYNTHETIC-ERR-028", reps=["json"]),
        fact("message-028", ["$.structuredContent.error.message"],
             "SYNTHETIC-ERROR-028", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"code-028": "PRESERVED", "message-028": "PRESERVED"},
         {"code-028": "MISSING", "message-028": "MISSING"}),
))
FIXTURES.append(build(
    "DC-029", "error",
    {"error": {"code": -32602,
               "message": "Invalid params: fixture_id DC-029 is not accepted by this synthetic tool (simulated).",
               "data": {"fixture_id": "DC-029"}}},
    [
        fact("code-029", ["$.error.code"], -32602, reps=["json"]),
        fact("message-029", ["$.error.message"], "Invalid params", reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"code-029": "PRESERVED", "message-029": "PRESERVED"},
         {"code-029": "PRESERVED", "message-029": "PRESERVED"},
         notes="JSON-RPC Invalid Params error (wire shape: response.error). PILOT 2026-11-07: both clients FORWARD the protocol error to the model as a tool message (Cline: {\"error\": \"MCP error -32602: ...\"}; Goose: \"The tool call returned the following error:\\n-32603: -32602: MCP error -32602: ...\"), so the disposition is MODEL_VISIBLE, not EXPECTED_CLIENT_HANDLED. No fixture in the set now expects internal handling; the EXPECTED_CLIENT_HANDLED class is still covered by Oracle golden tests + the disposition rule."),
))
FIXTURES.append(build(
    "DC-030", "error",
    {"error": {"code": -32601,
               "message": "Method not found: get_fixture is not available for fixture DC-030 (simulated tool-not-found).",
               "data": {"fixture_id": "DC-030"}}},
    [
        fact("code-030", ["$.error.code"], -32601, reps=["json"]),
        fact("message-030", ["$.error.message"], "Method not found", reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"code-030": "PRESERVED", "message-030": "PRESERVED"},
         {"code-030": "PRESERVED", "message-030": "PRESERVED"},
         notes="JSON-RPC Method-not-found error, simulating a tool that does not exist. PILOT 2026-11-07: both clients forward the protocol error to the model as a tool message (same rendering as DC-029), so MODEL_VISIBLE."),
))
OUTPUT_SCHEMA_031 = {
    "type": "object",
    "properties": {"count": {"type": "integer"}},
    "required": ["count"],
}
TOOL_031 = dict(TOOL)
TOOL_031["outputSchema"] = OUTPUT_SCHEMA_031
FIXTURES.append(build(
    "DC-031", "error",
    result([text_block("Count record ready.")],
           {"count": "two", "label": "SYNTHETIC-LABEL-031"}),
    [
        fact("count-031", ["$.structuredContent.count"], "two", reps=["json"]),
        fact("label-031", ["$.structuredContent.label"], "SYNTHETIC-LABEL-031", reps=["json"]),
    ],
    "MODEL_VISIBLE",
    proj({"count-031": "PRESERVED", "label-031": "PRESERVED"},
         {"count-031": "MISSING", "label-031": "MISSING"},
         notes="outputSchema declares count as integer but the server returns the string 'two'. The fixture checks that the as-returned value (not the schema-conformant one) is what reaches the model; the mismatch itself is a schema violation, not a client rewrite."),
    tool=TOOL_031,
))
FIXTURES.append(build(
    "DC-032", "error",
    {"error": {"code": -32000,
               "message": "Timeout: tool call cancelled after 5000ms (simulated bounded timeout; server delays 3000ms before replying).",
               "data": {"fixture_id": "DC-032"}}},
    [
        fact("code-032", ["$.error.code"], -32000, reps=["json"]),
        fact("message-032", ["$.error.message"], "Timeout", reps=["text", "json-text"]),
    ],
    "MODEL_VISIBLE",
    proj({"code-032": "PRESERVED", "message-032": "PRESERVED"},
         {"code-032": "PRESERVED", "message-032": "PRESERVED"},
         notes="Simulated timeout/cancel: JSON-RPC error -32000 after a bounded 3000ms server delay. No wall-clock client timeout is forced, so the matrix cannot hang on this fixture. PILOT 2026-11-07: both clients forward the protocol error to the model as a tool message (same rendering as DC-029), so MODEL_VISIBLE."),
))


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for fx in FIXTURES:
        p = OUT / f"{fx['fixtureId']}.json"
        p.write_text(json.dumps(fx, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"{fx['fixtureId']} {fx['category']:12s} sha256={fx['sha256']}")
    print(f"wrote {len(FIXTURES)} fixtures to {OUT}")
    from collections import Counter

    print("categories:", dict(Counter(f["category"] for f in FIXTURES)))
    print("total facts:", sum(len(f["facts"]) for f in FIXTURES))
    print("image bytes:")
    for k, v in IMG.items():
        print(f"  {k}: sha256={v['sha']} b64len={len(v['b64'])}")


if __name__ == "__main__":
    main()
