// T005 — Temporary capture store (DualChannel).
// Run data lives ONLY in a fresh temporary directory (os.tmpdir() by
// default, prefix `dualchannel-run-`); nothing is written to the repo,
// the home directory, the cloud, or any telemetry endpoint.
//
// Contract (PROJECT_BOOK §11.1, IMPLEMENTATION_PLAN §7.2 / §8.2 / §T005):
//   - `clearRun(runId)` / `clearAll()` delete run data; after deletion a
//     recursive scan finds 0 remaining run files.
//   - Deletion logs list RELATIVE names only — never absolute paths, so
//     no user path can leak through a log.
//   - The storage path NEVER enters the canonical hash input: the store
//     refuses to write an envelope whose serialised form contains the
//     absolute store root (envelopes must not carry absolute paths at
//     all, PLAN §8.2), and the store never injects its own path into
//     stored content.
//   - Path traversal is rejected: run ids and file names must stay inside
//     the store root (`..`, absolute paths and NUL bytes throw).
//   - No network access of any kind; this module only uses node:fs/os/path.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const DEFAULT_STORE_PREFIX = "dualchannel-run-";

export interface CaptureStoreOptions {
  /** Explicit store root. When omitted, a fresh mkdtemp dir under os.tmpdir(). */
  root?: string;
  /** Prefix for the mkdtemp directory (default "dualchannel-run-"). */
  prefix?: string;
}

export interface DeletionLog {
  /** Relative file names removed (never absolute paths). */
  removedFiles: string[];
  /** Number of directories removed (run dirs / the store root). */
  removedDirs: number;
  /** Files still present afterwards (0 when deletion succeeded). */
  remainingFiles: number;
  /** True when the store root itself no longer exists. */
  rootRemoved: boolean;
}

function assertNoNul(value: string, what: string): void {
  if (value.includes("\0")) throw new Error(`CaptureStore: ${what} must not contain NUL`);
}

/** Validates a run id: non-empty, no separators, no "..", no absolute path. */
export function validateRunId(runId: string): void {
  assertNoNul(runId, "runId");
  if (runId === "" || runId === "." || runId === "..") {
    throw new Error(`CaptureStore: invalid runId ${JSON.stringify(runId)}`);
  }
  if (runId.includes("/") || runId.includes("\\") || path.isAbsolute(runId)) {
    throw new Error(`CaptureStore: runId must be a plain directory name: ${JSON.stringify(runId)}`);
  }
}

/** Validates a file name relative to a run dir: no absolute path, no ".." segment. */
export function validateRelativeName(name: string): void {
  assertNoNul(name, "file name");
  if (name === "" || path.isAbsolute(name)) {
    throw new Error(`CaptureStore: file name must be relative: ${JSON.stringify(name)}`);
  }
  const segments = name.split(/[\\/]/);
  if (segments.some((s) => s === ".." || s === "")) {
    throw new Error(`CaptureStore: file name must not escape the run directory: ${JSON.stringify(name)}`);
  }
}

/** True when `candidate` is inside `root` (or equal to it). */
export function isPathInside(root: string, candidate: string): boolean {
  const rel = path.relative(path.resolve(root), path.resolve(candidate));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function listFilesRecursive(dir: string, base: string, out: string[]): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      listFilesRecursive(full, base, out);
    } else if (entry.isFile()) {
      out.push(path.relative(base, full));
    }
  }
}

export class CaptureStore {
  readonly root: string;

  constructor(options: CaptureStoreOptions = {}) {
    if (options.root !== undefined) {
      assertNoNul(options.root, "root");
      this.root = path.resolve(options.root);
      fs.mkdirSync(this.root, { recursive: true });
    } else {
      this.root = fs.mkdtempSync(
        path.join(os.tmpdir(), options.prefix ?? DEFAULT_STORE_PREFIX),
      );
    }
  }

  /** Absolute run directory for a run id (created on demand by createRun/write). */
  runDir(runId: string): string {
    validateRunId(runId);
    return path.join(this.root, runId);
  }

  createRun(runId: string): string {
    const dir = this.runDir(runId);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  /**
   * Writes a file inside a run directory. The name is relative to the
   * run dir; parent directories are created. Returns the relative name.
   */
  writeRunFile(runId: string, name: string, contents: string | Buffer): string {
    validateRelativeName(name);
    const dir = this.createRun(runId);
    const target = path.join(dir, name);
    if (!isPathInside(dir, target)) {
      throw new Error(`CaptureStore: file name escapes the run directory: ${JSON.stringify(name)}`);
    }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, contents);
    return name;
  }

  /**
   * Writes an envelope plus its companion files into a run directory:
   * `envelope.json` plus one file per entry of `files`. Refuses to store
   * an envelope whose serialised form contains the absolute store root —
   * storage paths must never enter stored content or the canonical hash.
   * Returns the relative names written.
   */
  writeEnvelope(
    runId: string,
    envelope: Record<string, unknown>,
    files: Record<string, string>,
  ): string[] {
    const serialised = JSON.stringify(envelope, null, 2);
    if (serialised.includes(this.root)) {
      throw new Error(
        "CaptureStore: refusing to store an envelope containing the absolute store path",
      );
    }
    const written: string[] = [];
    written.push(this.writeRunFile(runId, "envelope.json", serialised + "\n"));
    for (const [name, contents] of Object.entries(files)) {
      written.push(this.writeRunFile(runId, name, contents));
    }
    return written;
  }

  /** Run ids present in the store (subdirectory names). */
  listRuns(): string[] {
    if (!fs.existsSync(this.root)) return [];
    return fs
      .readdirSync(this.root, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  }

  /** Relative file names inside one run (recursive, sorted). */
  listFiles(runId: string): string[] {
    const out: string[] = [];
    listFilesRecursive(this.runDir(runId), this.runDir(runId), out);
    return out.sort();
  }

  /** Number of files in one run, or in the whole store when runId is omitted. */
  fileCount(runId?: string): number {
    if (runId !== undefined) return this.listFiles(runId).length;
    return this.scanRemaining().count;
  }

  /** Recursive scan of the whole store: relative file names + count. */
  scanRemaining(): { files: string[]; count: number } {
    const files: string[] = [];
    listFilesRecursive(this.root, this.root, files);
    files.sort();
    return { files, count: files.length };
  }

  /**
   * Deletes one run directory and everything in it. The deletion log
   * lists relative names only. Returns the log; remainingFiles is 0 on
   * success (verified by a post-delete scan of that run dir).
   */
  clearRun(runId: string): DeletionLog {
    validateRunId(runId);
    const dir = this.runDir(runId);
    const removedFiles = this.listFiles(runId);
    let removedDirs = 0;
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      removedDirs = 1;
    }
    const remainingFiles = fs.existsSync(dir) ? this.listFiles(runId).length : 0;
    return { removedFiles, removedDirs, remainingFiles, rootRemoved: false };
  }

  /**
   * Deletes the whole store root and everything in it. Returns the
   * deletion log; rootRemoved is true and remainingFiles is 0 on success.
   */
  clearAll(): DeletionLog {
    const removedFiles = this.scanRemaining().files;
    let removedDirs = 0;
    if (fs.existsSync(this.root)) {
      fs.rmSync(this.root, { recursive: true, force: true });
      removedDirs = 1;
    }
    const rootRemoved = !fs.existsSync(this.root);
    const remainingFiles = rootRemoved ? 0 : this.scanRemaining().count;
    return { removedFiles, removedDirs, remainingFiles, rootRemoved };
  }

  /** Alias for clearAll(): removes the temporary store entirely. */
  dispose(): DeletionLog {
    return this.clearAll();
  }
}

/** Creates a fresh temporary capture store (default: mkdtemp under os.tmpdir()). */
export function createCaptureStore(options: CaptureStoreOptions = {}): CaptureStore {
  return new CaptureStore(options);
}
