// T003 fixtures:validate — 32/32 fixture schema + contract checks.
//   * exactly 32 fixtures, grouped per PROJECT_BOOK §7
//     (DC-001-006 text, 007-012 nested-json, 013-018 image,
//      019-026 structured, 027-032 error)
//   * schemaVersion / fixtureId (matches filename) / category / tool
//   * mcpResponse is either a CallToolResult (content array + isError)
//     or a protocol error ({error: {code number, message string}})
//   * facts: unique factIds, valid JSONPath-subset sourcePaths,
//     expectedValue present (may be null), required boolean,
//     expectedMultiplicity integer >= 1, allowedRepresentations from
//     the enum, image facts decode to the declared data SHA-256
//   * clientProjection: cline + goose, each with a toolMessageForm,
//     locations, expectedClassificationByFact covering every fact,
//     expectedMultiplicityByFact values >= 1
//   * expectedDisposition in {MODEL_VISIBLE, EXPECTED_CLIENT_HANDLED}
//   * self SHA-256 recomputed from canonical JSON (without sha256)
// Exit 0 iff 32/32 fixtures pass every check.
// Usage: npm run fixtures:validate
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");

const GROUPS = [
  ["DC-001", "DC-006", "text"],
  ["DC-007", "DC-012", "nested-json"],
  ["DC-013", "DC-018", "image"],
  ["DC-019", "DC-026", "structured"],
  ["DC-027", "DC-032", "error"],
];
const CLASSES = new Set([
  "PRESERVED", "MISSING", "DUPLICATED", "REWRITTEN", "CONFLICTED",
  "EXPECTED_CLIENT_HANDLED", "CAPTURE_INCOMPLETE",
]);
const REPS = new Set(["text", "json", "json-text", "image-data", "image-placeholder"]);
const PATH_RE = /^\$(\.[^.\[\]]+|\[\d+\])+$/;

function canonicalJson(obj) {
  if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
}

function sha256Hex(s) {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

function expectedCategory(fixtureId) {
  const n = Number(fixtureId.slice(3));
  for (const [lo, hi, cat] of GROUPS) {
    if (n >= Number(lo.slice(3)) && n <= Number(hi.slice(3))) return cat;
  }
  return null;
}

const failures = [];
let passed = 0;

function check(fixtureId, name, ok, detail = "") {
  if (!ok) failures.push(`${fixtureId}: ${name}${detail ? ` (${detail})` : ""}`);
  return ok;
}

const files = fs.readdirSync(FIXTURES_DIR).filter((f) => /^DC-\d{3}\.json$/.test(f)).sort();
check("ALL", "exactly 32 fixture files", files.length === 32, `found ${files.length}`);

for (const file of files) {
  const fixtureId = file.replace(".json", "");
  const fx = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, file), "utf8"));
  let ok = true;
  const c = (name, cond, detail = "") => {
    ok = check(fixtureId, name, cond, detail) && ok;
  };
  c("schemaVersion", fx.schemaVersion === "dualchannel.fixture.v1", fx.schemaVersion);
  c("fixtureId matches filename", fx.fixtureId === fixtureId, fx.fixtureId);
  c("category matches §7 group", fx.category === expectedCategory(fixtureId),
    `${fx.category} vs ${expectedCategory(fixtureId)}`);
  c("tool name", fx.tool?.name === "get_fixture");
  c("tool inputSchema requires fixture_id",
    Array.isArray(fx.tool?.inputSchema?.required) &&
      fx.tool.inputSchema.required.includes("fixture_id"));
  const mcp = fx.mcpResponse;
  if (mcp && typeof mcp === "object" && "error" in mcp) {
    c("protocol error code is a number", typeof mcp.error?.code === "number");
    c("protocol error message is a string", typeof mcp.error?.message === "string");
  } else {
    c("mcpResponse.content is an array", Array.isArray(mcp?.content));
    c("mcpResponse.isError is boolean", typeof mcp?.isError === "boolean");
    for (const b of mcp?.content ?? []) {
      c(`content block type ${b?.type}`, b?.type === "text" || b?.type === "image");
      if (b?.type === "image") {
        c("image block has data + mimeType",
          typeof b.data === "string" && typeof b.mimeType === "string");
      }
    }
  }
  c("facts non-empty", Array.isArray(fx.facts) && fx.facts.length >= 1);
  const ids = new Set();
  for (const f of fx.facts ?? []) {
    c(`fact ${f?.factId} id unique`, typeof f?.factId === "string" && !ids.has(f.factId));
    ids.add(f?.factId);
    c(`fact ${f?.factId} sourcePaths valid`,
      Array.isArray(f?.sourcePaths) && f.sourcePaths.length >= 1 &&
        f.sourcePaths.every((p) => PATH_RE.test(p) || p === "$"),
      JSON.stringify(f?.sourcePaths));
    c(`fact ${f?.factId} has expectedValue key`, f && "expectedValue" in f);
    c(`fact ${f?.factId} required is boolean`, typeof f?.required === "boolean");
    c(`fact ${f?.factId} expectedMultiplicity >= 1`,
      Number.isInteger(f?.expectedMultiplicity) && f.expectedMultiplicity >= 1);
    c(`fact ${f?.factId} allowedRepresentations valid`,
      Array.isArray(f?.allowedRepresentations) && f.allowedRepresentations.length >= 1 &&
        f.allowedRepresentations.every((r) => REPS.has(r)));
    if (f?.valueKind === "image-sha256") {
      let imgOk = false;
      let detail = "";
      try {
        const b64 = (mcp.content ?? []).find((b) => b?.type === "image")?.data;
        // Find the image block at the fact's first path instead of the
        // first image block when there are several.
        const firstPath = f.sourcePaths[0] ?? "";
        const m = firstPath.match(/content\[(\d+)\]/);
        const block = m ? mcp.content[Number(m[1])] : undefined;
        const data = Buffer.from((block?.data ?? b64 ?? ""), "base64");
        imgOk = sha256Hex(data) === f.expectedValue;
        detail = `sha ${sha256Hex(data).slice(0, 12)}… vs ${String(f.expectedValue).slice(0, 12)}…`;
      } catch (e) {
        detail = e.message;
      }
      c(`fact ${f?.factId} image data SHA-256 matches`, imgOk, detail);
      c(`fact ${f?.factId} image mime present`, typeof f.mime === "string");
    }
  }
  c("expectedDisposition valid",
    fx.expectedDisposition === "MODEL_VISIBLE" ||
      fx.expectedDisposition === "EXPECTED_CLIENT_HANDLED",
    fx.expectedDisposition);
  c("expectedClassification has cline+goose",
    typeof fx.expectedClassification?.cline === "string" &&
      typeof fx.expectedClassification?.goose === "string");
  for (const client of ["cline", "goose"]) {
    const p = fx.clientProjection?.[client];
    c(`projection ${client} present`, Boolean(p));
    if (!p) continue;
    c(`projection ${client} toolMessageForm`,
      ["json", "text"].includes(p.toolMessageForm), p.toolMessageForm);
    c(`projection ${client} locations non-empty`,
      Array.isArray(p.locations) && p.locations.length >= 1);
    const expMap = p.expectedClassificationByFact ?? {};
    c(`projection ${client} expected classification covers all facts`,
      [...ids].every((id) => CLASSES.has(expMap[id])),
      `missing: ${[...ids].filter((id) => !CLASSES.has(expMap[id])).join(",")}`);
    const multMap = p.expectedMultiplicityByFact ?? {};
    c(`projection ${client} multiplicity overrides >= 1`,
      Object.values(multMap).every((v) => Number.isInteger(v) && v >= 1));
  }
  const { sha256, ...rest } = fx;
  c("self SHA-256 recomputes",
    typeof sha256 === "string" && sha256Hex(canonicalJson(rest)) === sha256);
  if (ok) passed++;
}

console.log(`fixtures:validate: ${passed}/32 fixtures pass all checks`);
if (failures.length) {
  console.log(`FAILURES (${failures.length}):`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log("=== fixtures:validate PASS ===");
process.exit(0);
