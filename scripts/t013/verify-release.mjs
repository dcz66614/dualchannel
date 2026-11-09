// T013 — read-only release verification harness (DualChannel).
//
// Added by the T013 independent reviewer: `npm run verify:release` did
// not exist at the T012 gate commit (d0c512f), although
// IMPLEMENTATION_PLAN §T013 / §T014 lists it as a T013 acceptance
// command. This script performs NO product change and writes NO files
// except the build output under gitignored `dist/` (via `npm run build`,
// invoked as a subprocess) and its own stdout log when the caller
// redirects it. It only READS the worktree and reports:
//
//   1. git HEAD commit + worktree cleanliness (tracked modifications);
//   2. tracked source-tree hash: SHA-256 over `git ls-files` content
//      for src/, fixtures/, oracle/, scripts/, tests/ and the root
//      config/lock files (a stable fingerprint of the frozen tree);
//   3. `npm run build` (tsc + Vite) exit code — dist must rebuild
//      from the locked dependencies;
//   4. secret scan of committed evidence: the fixed dummy key literal
//      DUALCHANNEL_LOCAL_ONLY must not appear in evidence/ in the
//      clear (redact.ts contract: it "must never reach a log or a
//      report in the clear"), and no mock-log Authorization value
//      other than "<REDACTED>" may appear;
//   5. license artefacts required by PROJECT_BOOK §9.2 / §11.3:
//      LICENSE and THIRD_PARTY_NOTICES.md must exist at the repo root.
//
// Exit 0 iff every check passes. Any failure is printed as FAIL with
// the offending evidence; the script never edits source, fixtures,
// oracle code or evidence. Intended for T013 review and T014 freeze;
// T014 may extend it with source.zip / dist.zip manifest comparison.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");
const FAKE_KEY = "DUALCHANNEL_LOCAL_ONLY";

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { cwd: PROJECT_ROOT, encoding: "utf8", ...opts });
}

// 1. git HEAD + worktree status (read-only).
try {
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: PROJECT_ROOT, encoding: "utf8" }).trim();
  const status = execFileSync("git", ["status", "--porcelain"], { cwd: PROJECT_ROOT, encoding: "utf8" }).trim();
  const dirty = status === "" ? [] : status.split("\n");
  check("git-head", true, `HEAD=${head}`);
  check("git-worktree-clean", dirty.length === 0, dirty.length === 0 ? "clean" : `${dirty.length} dirty entries:\n${dirty.slice(0, 10).join("\n")}`);
} catch (err) {
  check("git-head", false, `git unavailable: ${err.message}`);
  check("git-worktree-clean", false, "git unavailable");
}

// 2. Tracked source-tree hash (read-only: git ls-files + git hash-object).
try {
  const files = execFileSync("git", ["ls-files"], { cwd: PROJECT_ROOT, encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .filter((f) => /^(src|fixtures|oracle|scripts|tests)\//.test(f) || /^(package\.json|package-lock\.json|tsconfig.*\.json|vite\.config\.ts|playwright\.config\.ts)$/.test(f))
    .sort();
  const hash = createHash("sha256");
  for (const f of files) {
    const blob = execFileSync("git", ["hash-object", f], { cwd: PROJECT_ROOT, encoding: "utf8" }).trim();
    hash.update(`${blob}  ${f}\n`);
  }
  check("source-tree-hash", files.length > 0, `${files.length} tracked source/config files, tree-sha256=${hash.digest("hex")}`);
} catch (err) {
  check("source-tree-hash", false, `could not compute: ${err.message}`);
}

// 3. Build from the frozen tree (writes only gitignored dist/).
{
  const build = run("npm", ["run", "build"]);
  const tail = `${build.stdout ?? ""}${build.stderr ?? ""}`.trim().split("\n").slice(-3).join(" | ");
  check("build", build.status === 0, build.status === 0 ? "tsc + vite build ok" : `exit ${build.status}: ${tail}`);
}

// 4a. Dummy-key literal must not appear in evidence/ in the clear.
{
  const hits = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) {
        const buf = fs.readFileSync(p);
        if (buf.includes(Buffer.from(FAKE_KEY))) hits.push(path.relative(PROJECT_ROOT, p));
      }
    }
  };
  const evidenceDir = path.join(PROJECT_ROOT, "evidence");
  if (fs.existsSync(evidenceDir)) walk(evidenceDir);
  check(
    "evidence-no-dummy-key-literal",
    hits.length === 0,
    hits.length === 0 ? "0 files in evidence/ contain the dummy key literal" : `${hits.length} files contain it, e.g. ${hits.slice(0, 5).join(", ")}`,
  );
}

// 4b. Mock-log Authorization values must all be "<REDACTED>".
{
  const bad = [];
  let checked = 0;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile() && entry.name.startsWith("mock-requests-")) {
        for (const line of fs.readFileSync(p, "utf8").split("\n")) {
          if (!line.trim()) continue;
          checked += 1;
          try {
            const ev = JSON.parse(line);
            const headers = ev.headers ?? {};
            for (const [k, v] of Object.entries(headers)) {
              if (k.toLowerCase() === "authorization" && v !== "<REDACTED>") {
                bad.push(`${path.relative(PROJECT_ROOT, p)}: ${k}=${String(v).slice(0, 24)}…`);
              }
            }
          } catch {
            // Unparseable mock-log line: not an auth leak; out of scope here.
          }
        }
      }
    }
  };
  const caps = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
  if (fs.existsSync(caps)) walk(caps);
  check("mock-log-authorization-redacted", bad.length === 0, `${checked} mock-log lines checked${bad.length ? `; leaks: ${bad.slice(0, 5).join("; ")}` : "; all Authorization values are <REDACTED>"}`);
}

// 5. License artefacts at the repo root.
{
  const license = fs.existsSync(path.join(PROJECT_ROOT, "LICENSE"));
  const notices = fs.existsSync(path.join(PROJECT_ROOT, "THIRD_PARTY_NOTICES.md"));
  check("license-present", license, license ? "LICENSE exists" : "LICENSE missing (PROJECT_BOOK §11.3: project license Apache-2.0 suggested)");
  check("third-party-notices-present", notices, notices ? "THIRD_PARTY_NOTICES.md exists" : "THIRD_PARTY_NOTICES.md missing (PROJECT_BOOK §9.2 / §11.3: dependency license list)");
}

// 6. Fresh-matrix analysis.json files must be Oracle output (F-T012-01
// regression guard): every evidence/clients/captures/*/analysis.json
// must carry the Oracle-only providerBodyCanonicalSha256 field.
// A bare `test:client-matrix` re-run overwrites these files with
// classifier copies (which lack the field); without this check the
// export step would silently emit null canonical hashes while
// verify:report-hashes still passes (self-consistency only).
{
  const caps = path.join(PROJECT_ROOT, "evidence", "clients", "captures");
  let total = 0;
  const bad = [];
  if (fs.existsSync(caps)) {
    for (const dir of fs.readdirSync(caps).sort()) {
      const p = path.join(caps, dir, "analysis.json");
      if (!fs.existsSync(p)) continue;
      total += 1;
      try {
        const a = JSON.parse(fs.readFileSync(p, "utf8"));
        if (a.schemaVersion !== "dualchannel.analysis.v1" || typeof a.providerBodyCanonicalSha256 !== "string" || !a.providerBodyCanonicalSha256) {
          bad.push(dir);
        }
      } catch {
        bad.push(`${dir} (unparseable)`);
      }
    }
  }
  check(
    "matrix-analysis-is-oracle-output",
    total === 64 && bad.length === 0,
    total === 0 ? "no capture analysis.json files found" : `${total - bad.length}/${total} analysis.json are Oracle output${bad.length ? `; not Oracle output: ${bad.slice(0, 5).join(", ")}` : ""}`,
  );
}

const failed = results.filter((r) => !r.ok);
console.log(`\nverify:release: ${results.length - failed.length}/${results.length} checks passed${failed.length ? ` — FAILING: ${failed.map((f) => f.name).join(", ")}` : ""}`);
process.exit(failed.length === 0 ? 0 : 1);
