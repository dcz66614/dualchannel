// T008 Oracle-agreement verification: full (not sampled) comparison
// of the production classifier against the independent Python Oracle
// on the same 64-capture sets — BOTH the S0 set
// (evidence/s0/captures/) and the fresh T009 matrix set
// (evidence/clients/captures/).
//
// FIX-T013-P1-01: the script used to verify only the S0 set, so a
// fresh matrix re-run that silently left classifier copies in
// evidence/clients/captures/analysis.json was never caught here.
// It now verifies each set separately (each 166 facts) and FAILS if
// either set disagrees. The two sets are expected to agree with the
// Oracle independently and to share the same canonical set hash
// (77b309d7…ee4b) when the captures are unchanged.
//
// Per set, the steps are:
//   1. Run the Oracle itself (python3 oracle/python/oracle.py --verify
//      fixtures/ <captures-dir>) so its analysis.json files are
//      fresh for exactly the capture set being compared. The Oracle is
//      run as a separate process; nothing here imports Oracle code.
//   2. Run the production classifier (src/analysis/classify.ts) over
//      the same 64 captures and compare EVERY fact (166): classification
//      and multiplicity must match the Oracle exactly.
//   3. Also compare each fact against the fixture's per-fact
//      expectedClassificationByFact (clean-golden false-positive check).
//   4. Compare the production canonical Provider-body hash (rules
//      N1–N6, src/analysis/canonicalize.ts) per capture against the
//      Oracle's providerBodyCanonicalSha256, and compare the whole-set
//      canonical hash (Oracle-shaped items) against the Oracle's
//      CANONICAL_SHA256 line.
//
// Any disagreement in either set is a FAIL: exit 1 and list every
// mismatch. Nothing is averaged, sampled, or hand-picked.
//
// Usage: node scripts/t008/verify-oracle-agreement.mjs [--out evidence/tests/t008/oracle-agreement.json]
// Exit 0 iff, for EACH set, classification agreement is 166/166,
// multiplicity agreement is 166/166, clean-golden agreement is
// 166/166, canonical body hashes agree 64/64, and the set canonical
// hash matches the Oracle's.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { classifyCapture, sourceObject } from "../../dist/analysis/classify.js";
import {
  canonicalJson,
  canonicalHash,
  providerBodyCanonicalSha256,
} from "../../dist/analysis/canonicalize.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FIXTURES_DIR = path.join(PROJECT_ROOT, "fixtures");
const S0_CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "s0", "captures");
const T009_CAPTURES_DIR = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
const DEFAULT_OUT = path.join(PROJECT_ROOT, "evidence", "tests", "t008", "oracle-agreement.json");

// Verify one 64-capture set against the Oracle. Returns the per-set
// report object, or null if the Oracle step itself failed (the caller
// then fails the whole run).
function verifySet(capturesDir, label) {
  const relDir = path.relative(PROJECT_ROOT, capturesDir);

  // Step 1 — refresh the Oracle's own analysis.json on this exact set.
  console.log(`\n[${label}] running Oracle: python3 oracle/python/oracle.py --verify fixtures/ ${relDir}/`);
  let oracleStdout;
  try {
    oracleStdout = execFileSync(
      "python3",
      ["oracle/python/oracle.py", "--verify", "fixtures/", relDir, "--quiet"],
      { cwd: PROJECT_ROOT, encoding: "utf8" },
    );
  } catch (err) {
    console.log(`[${label}] Oracle --verify FAILED (exit ${err.status}):\n${err.stdout ?? ""}\n${err.stderr ?? ""}`);
    return null;
  }
  const oracleHashMatch = /CANONICAL_SHA256=([0-9a-f]+)/.exec(oracleStdout);
  const oracleSetHash = oracleHashMatch ? oracleHashMatch[1] : null;
  console.log(oracleStdout.trim());
  if (!oracleSetHash) {
    console.log(`[${label}] FAIL: Oracle output did not contain CANONICAL_SHA256=`);
    return null;
  }

  // Step 2–4 — production classifier over the same 64 captures.
  const dirs = fs
    .readdirSync(capturesDir)
    .filter((d) => /^(cline|goose)-DC-\d{3}$/.test(d))
    .sort();
  const mismatches = [];
  const perCapture = [];
  const oracleShapedItems = [];
  let totalFacts = 0;
  let classAgreed = 0;
  let multAgreed = 0;
  let expectedAgreed = 0;
  let bodyHashAgreed = 0;
  const counts = {};
  for (const dir of dirs) {
    const [client, num] = dir.split("-DC-");
    const fixtureId = `DC-${num}`;
    const captureDir = path.join(capturesDir, dir);
    const fixture = JSON.parse(fs.readFileSync(path.join(FIXTURES_DIR, `${fixtureId}.json`), "utf8"));
    const envelope = JSON.parse(fs.readFileSync(path.join(captureDir, "envelope.json"), "utf8"));
    const source = sourceObject(JSON.parse(fs.readFileSync(path.join(captureDir, "mcp-response.json"), "utf8")));
    const body = JSON.parse(fs.readFileSync(path.join(captureDir, "provider-request.json"), "utf8"));
    const oracleAnalysis = JSON.parse(fs.readFileSync(path.join(captureDir, "analysis.json"), "utf8"));
    const oracleByFact = new Map(oracleAnalysis.facts.map((f) => [f.factId, f]));
    const mine = classifyCapture(fixture, source, body, client, {
      hasPostTool: envelope.providerTrace?.containsToolResult,
    });
    const myBodyHash = providerBodyCanonicalSha256(body);
    const bodyHashOk = myBodyHash === oracleAnalysis.providerBodyCanonicalSha256;
    if (bodyHashOk) bodyHashAgreed += 1;
    else {
      mismatches.push({
        capture: dir, factId: "<provider-body>",
        kind: "providerBodyCanonicalSha256",
        classifier: myBodyHash, oracle: oracleAnalysis.providerBodyCanonicalSha256,
      });
    }
    let captureAgreed = 0;
    for (const f of mine.facts) {
      const o = oracleByFact.get(f.factId);
      counts[f.classification] = (counts[f.classification] ?? 0) + 1;
      totalFacts += 1;
      const classOk = o && o.classification === f.classification;
      const multOk = o && o.multiplicity === f.multiplicity;
      if (classOk) { classAgreed += 1; captureAgreed += 1; }
      if (multOk) multAgreed += 1;
      if (f.agreesWithExpected === true) expectedAgreed += 1;
      if (!classOk || !multOk) {
        mismatches.push({
          capture: dir, client, fixtureId, factId: f.factId,
          kind: !classOk && !multOk ? "classification+multiplicity" : !classOk ? "classification" : "multiplicity",
          classifier: { classification: f.classification, multiplicity: f.multiplicity, witness: f.witness },
          oracle: o ? { classification: o.classification, multiplicity: o.multiplicity, witness: o.witness } : null,
          expectedClassification: f.expectedClassification ?? null,
        });
      }
    }
    perCapture.push({
      capture: dir, client, fixtureId, facts: mine.facts.length, agreed: captureAgreed,
      providerBodyCanonicalSha256Agrees: bodyHashOk,
    });
    oracleShapedItems.push({
      fixtureId,
      clientId: client,
      fixtureSha256: fixture.sha256,
      mcpResponseSha256: envelope.mcpTrace?.rawResponseSha256 ?? null,
      providerBodyCanonicalSha256: myBodyHash,
      facts: mine.facts.map((f) => ({
        factId: f.factId,
        classification: f.classification,
        multiplicity: f.multiplicity,
        observedValues: [...f.observedValues].sort((a, b) =>
          canonicalJson(a) < canonicalJson(b) ? -1 : canonicalJson(a) > canonicalJson(b) ? 1 : 0,
        ),
      })),
    });
  }
  // Same item order as the Oracle's canonical list (sorted capture
  // order: cline-* then goose-*, fixture ascending).
  oracleShapedItems.sort((a, b) =>
    `${a.clientId}/${a.fixtureId}`.localeCompare(`${b.clientId}/${b.fixtureId}`),
  );
  const mySetHash = canonicalHash(oracleShapedItems);
  const setHashOk = mySetHash === oracleSetHash;

  console.log(`\n[${label}] captures: ${dirs.length}  facts: ${totalFacts}`);
  console.log(`[${label}] classification agreement with Oracle: ${classAgreed}/${totalFacts}`);
  console.log(`[${label}] multiplicity agreement with Oracle: ${multAgreed}/${totalFacts}`);
  console.log(`[${label}] clean-golden agreement with fixture predictions: ${expectedAgreed}/${totalFacts}`);
  console.log(`[${label}] canonical Provider-body hash agreement: ${bodyHashAgreed}/${dirs.length}`);
  console.log(`[${label}] set canonical hash: classifier=${mySetHash} oracle=${oracleSetHash} match=${setHashOk}`);
  console.log(`[${label}] classifier counts: ${JSON.stringify(counts)}`);
  if (!setHashOk) {
    mismatches.push({
      capture: "<set>", factId: "<canonical-set-hash>", kind: "setHash",
      classifier: mySetHash, oracle: oracleSetHash,
    });
  }
  const setPass =
    dirs.length === 64 &&
    totalFacts === 166 &&
    classAgreed === totalFacts &&
    multAgreed === totalFacts &&
    expectedAgreed === totalFacts &&
    bodyHashAgreed === dirs.length &&
    setHashOk &&
    mismatches.length === 0;
  return {
    set: label,
    capturesDir: relDir,
    captures: dirs.length,
    totalFacts,
    classificationAgreement: `${classAgreed}/${totalFacts}`,
    multiplicityAgreement: `${multAgreed}/${totalFacts}`,
    cleanGoldenAgreement: `${expectedAgreed}/${totalFacts}`,
    providerBodyCanonicalHashAgreement: `${bodyHashAgreed}/${dirs.length}`,
    classifierSetHash: mySetHash,
    oracleSetHash,
    setHashMatches: setHashOk,
    classifierCounts: counts,
    pass: setPass,
    perCapture,
    mismatches,
  };
}

function main() {
  const outIndex = process.argv.indexOf("--out");
  const outPath = outIndex >= 0 ? path.resolve(process.argv[outIndex + 1]) : DEFAULT_OUT;

  // FIX-T013-P1-01: verify BOTH sets. The S0 set is the frozen
  // baseline; the T009 set is the fresh matrix output, which the
  // matrix runner now refreshes with the Oracle itself — this check
  // proves that refresh actually happened (classifier copies would
  // disagree on providerBodyCanonicalSha256 and on the set hash).
  const s0 = verifySet(S0_CAPTURES_DIR, "s0");
  const t009 = verifySet(T009_CAPTURES_DIR, "t009");
  const allMismatches = [
    ...(s0 ? s0.mismatches : [{ capture: "<s0>", factId: "<oracle-run>", kind: "oracleRunFailed" }]),
    ...(t009 ? t009.mismatches : [{ capture: "<t009>", factId: "<oracle-run>", kind: "oracleRunFailed" }]),
  ];
  const pass = Boolean(s0 && t009 && s0.pass && t009.pass);

  const report = {
    schemaVersion: "dualchannel.t008-oracle-agreement.v1",
    sets: [s0, t009],
    totalFacts: (s0?.totalFacts ?? 0) + (t009?.totalFacts ?? 0),
    pass,
    mismatches: allMismatches,
  };
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  console.log(`\nreport: ${outPath}`);
  console.log(`overall: s0 ${s0 ? (s0.pass ? "PASS" : "FAIL") : "ORACLE-RUN-FAILED"} / t009 ${t009 ? (t009.pass ? "PASS" : "FAIL") : "ORACLE-RUN-FAILED"} — ${pass ? "ALL SETS PASS" : "FAIL"}`);
  if (allMismatches.length > 0) {
    console.log("\nMISMATCHES:");
    for (const m of allMismatches) console.log(`  - ${JSON.stringify(m)}`);
    return 1;
  }
  return 0;
}

process.exit(main());
