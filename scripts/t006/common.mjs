// T006 shared helpers: canonical JSON + SHA-256 + fixture loading.
// Canonicalisation MUST match scripts/s0/validate-fixtures.mjs exactly:
// sorted object keys, no whitespace, JSON.stringify scalars.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const PROJECT_ROOT = path.resolve(import.meta.dirname, "..", "..");
export const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
export const SCHEMA_PATH = path.join(FIXTURES_DIR, "schema", "fixture.schema.json");
export const MANIFEST_PATH = path.join(FIXTURES_DIR, "manifest.json");
export const SHA256SUMS_PATH = path.join(FIXTURES_DIR, "SHA256SUMS.txt");
export const MUTATIONS_DIR = path.join(FIXTURES_DIR, "mutations");
export const MUTATION_INDEX_PATH = path.join(MUTATIONS_DIR, "index.json");

// PROJECT_BOOK §7 fixed groups (IMPLEMENTATION_PLAN §6.1).
export const GROUPS = [
  ["DC-001", "DC-006", "text"],
  ["DC-007", "DC-012", "nested-json"],
  ["DC-013", "DC-018", "image"],
  ["DC-019", "DC-026", "structured"],
  ["DC-027", "DC-032", "error"],
];

export function expectedCategory(fixtureId) {
  const n = Number(fixtureId.slice(3));
  for (const [lo, hi, cat] of GROUPS) {
    if (n >= Number(lo.slice(3)) && n <= Number(hi.slice(3))) return cat;
  }
  return null;
}

export function canonicalJson(obj) {
  if (obj === null || typeof obj !== "object") return JSON.stringify(obj);
  if (Array.isArray(obj)) return `[${obj.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(obj[k])}`).join(",")}}`;
}

export function sha256Hex(s) {
  return crypto.createHash("sha256").update(s, "utf8").digest("hex");
}

export function sha256Bytes(buf) {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

/** Canonical self-hash of a fixture object (sha256 field excluded). */
export function fixtureSelfHash(fx) {
  const { sha256, ...rest } = fx;
  return sha256Hex(canonicalJson(rest));
}

export function listFixtureFiles() {
  return fs
    .readdirSync(FIXTURES_DIR)
    .filter((f) => /^DC-\d{3}\.json$/.test(f))
    .sort();
}

export function loadFixture(file) {
  const raw = fs.readFileSync(path.join(FIXTURES_DIR, file), "utf8");
  return { fixture: JSON.parse(raw), rawBytes: Buffer.from(raw, "utf8") };
}

export function loadAllFixtures() {
  return listFixtureFiles().map((file) => {
    const { fixture, rawBytes } = loadFixture(file);
    return { file, fixtureId: file.replace(".json", ""), fixture, rawBytes };
  });
}
