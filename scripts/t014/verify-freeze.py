#!/usr/bin/env python3
"""T014 release verification for P018 DualChannel.

Usage (from the repository root; this VM has no bare `python`, use python3):

    python3 scripts/t014/verify-freeze.py

Checks, all against the freeze commit recorded in release/commit.txt:
  1. P018-dualchannel-source.zip, extracted to a temp dir, contains exactly the
     files of `git ls-tree -r <freeze-commit>`, each byte-identical (SHA-256
     compared against `git show <commit>:<path>`).
  2. source-manifest.csv rows match the source zip contents exactly
     (relative path, byte size, SHA-256).
  3. SHA256SUMS.txt entries match the files on disk (and it lists the source
     zip, the dist zip, package-lock.json, source-manifest.csv, RELEASE_NOTES.md,
     REVIEW_INDEX.md, every REVIEW_PACK_*.md and commit.txt; it must not list
     itself or any zip's own hash).
  4. P018-dualchannel-dist.zip, extracted to a temp dir, is byte-identical to
     the current dist/ build on disk.

Any mismatch exits non-zero. No network, no model calls, no media reads.
"""

from __future__ import annotations

import csv
import hashlib
import pathlib
import subprocess
import sys
import tempfile
import zipfile

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
RELEASE_DIR = REPO_ROOT / "release"
SOURCE_ZIP = RELEASE_DIR / "P018-dualchannel-source.zip"
DIST_ZIP = RELEASE_DIR / "P018-dualchannel-dist.zip"
MANIFEST = RELEASE_DIR / "source-manifest.csv"
SUMS = RELEASE_DIR / "SHA256SUMS.txt"
COMMIT_TXT = RELEASE_DIR / "commit.txt"
DIST_DIR = REPO_ROOT / "dist"

SOURCE_PREFIX = "P018-dualchannel-source/"
DIST_PREFIX = "P018-dualchannel-dist/"

REQUIRED_SUMS_ENTRIES = {
    "P018-dualchannel-source.zip",
    "P018-dualchannel-dist.zip",
    "package-lock.json",
    "source-manifest.csv",
    "RELEASE_NOTES.md",
    "REVIEW_INDEX.md",
    "REVIEW_PACK_01.md",
    "REVIEW_PACK_02.md",
    "commit.txt",
}


def sha256_file(path: pathlib.Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def git(args: list[str]) -> str:
    return subprocess.run(
        ["git", *args], cwd=REPO_ROOT, check=True,
        capture_output=True, text=True,
    ).stdout


def git_bytes(args: list[str]) -> bytes:
    return subprocess.run(
        ["git", *args], cwd=REPO_ROOT, check=True,
        capture_output=True,
    ).stdout


def fail(msg: str) -> None:
    print(f"FAIL  {msg}")
    sys.exit(1)


def main() -> None:
    freeze = COMMIT_TXT.read_text(encoding="utf-8").strip()
    if len(freeze) != 40 or any(c not in "0123456789abcdef" for c in freeze):
        fail(f"commit.txt does not hold a full 40-hex commit: {freeze!r}")
    print(f"freeze commit: {freeze}")

    # 1. source.zip vs freeze commit.
    expected = git(["ls-tree", "-r", "--name-only", freeze]).split()
    with zipfile.ZipFile(SOURCE_ZIP) as zf:
        names = [n for n in zf.namelist() if not n.endswith("/")]
        actual = sorted(n[len(SOURCE_PREFIX):] for n in names if n.startswith(SOURCE_PREFIX))
        stray = [n for n in names if not n.startswith(SOURCE_PREFIX)]
        if stray:
            fail(f"source.zip has entries outside prefix {SOURCE_PREFIX}: {stray[:5]}")
        if actual != sorted(expected):
            missing = sorted(set(expected) - set(actual))
            extra = sorted(set(actual) - set(expected))
            fail(f"source.zip file set != freeze tree: missing {missing[:5]} ({len(missing)}), extra {extra[:5]} ({len(extra)})")
        mismatched = []
        with tempfile.TemporaryDirectory() as tmp:
            zf.extractall(tmp)
            root = pathlib.Path(tmp) / "P018-dualchannel-source"
            for rel in expected:
                disk = root / rel
                want = git_bytes(["show", f"{freeze}:{rel}"])
                if sha256_file(disk) != sha256_bytes(want):
                    mismatched.append(rel)
        if mismatched:
            fail(f"source.zip byte mismatch vs freeze commit: {mismatched[:5]} ({len(mismatched)})")
    print(f"PASS  source.zip: {len(expected)} files, byte-identical to freeze commit")

    # 2. source-manifest.csv vs source.zip.
    rows = []
    with open(MANIFEST, newline="", encoding="utf-8") as f:
        for row in csv.reader(f):
            if not row or row[0].startswith("#"):
                continue
            if row == ["path", "bytes", "sha256"]:
                continue  # column header, not a file row
            rows.append(row)
    with zipfile.ZipFile(SOURCE_ZIP) as zf:
        zip_info = {}
        for info in zf.infolist():
            if info.filename.endswith("/"):
                continue
            rel = info.filename[len(SOURCE_PREFIX):]
            zip_info[rel] = (info.file_size, sha256_bytes(zf.read(info.filename)))
    if len(rows) != len(zip_info):
        fail(f"manifest rows {len(rows)} != source.zip files {len(zip_info)}")
    bad = []
    for row in rows:
        if len(row) != 3:
            bad.append(str(row[:3]))
            continue
        path, size, sha = row
        if path not in zip_info:
            bad.append(f"{path} not in zip")
        elif zip_info[path] != (int(size), sha):
            bad.append(f"{path} size/sha mismatch")
    if bad:
        fail(f"manifest mismatches: {bad[:5]} ({len(bad)})")
    print(f"PASS  source-manifest.csv: {len(rows)} rows match source.zip exactly")

    # 3. SHA256SUMS.txt.
    entries = {}
    for line in SUMS.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) != 2:
            fail(f"SHA256SUMS.txt malformed line: {line!r}")
        entries[parts[1]] = parts[0]
    if set(entries) != REQUIRED_SUMS_ENTRIES:
        fail(f"SHA256SUMS.txt entries != required: missing {sorted(REQUIRED_SUMS_ENTRIES - set(entries))}, extra {sorted(set(entries) - REQUIRED_SUMS_ENTRIES)}")
    for name, want in sorted(entries.items()):
        target = REPO_ROOT / name if name == "package-lock.json" else RELEASE_DIR / name
        if sha256_file(target) != want:
            fail(f"SHA256SUMS.txt mismatch for {name}")
    print(f"PASS  SHA256SUMS.txt: {len(entries)} entries match files on disk")

    # 4. dist.zip vs current dist/ build.
    disk_files = {}
    for p in sorted(DIST_DIR.rglob("*")):
        if p.is_file():
            disk_files[str(p.relative_to(DIST_DIR))] = sha256_file(p)
    with zipfile.ZipFile(DIST_ZIP) as zf:
        names = [n for n in zf.namelist() if not n.endswith("/")]
        actual = sorted(n[len(DIST_PREFIX):] for n in names if n.startswith(DIST_PREFIX))
        stray = [n for n in names if not n.startswith(DIST_PREFIX)]
        if stray:
            fail(f"dist.zip has entries outside prefix {DIST_PREFIX}: {stray[:5]}")
        if actual != sorted(disk_files):
            missing = sorted(set(disk_files) - set(actual))
            extra = sorted(set(actual) - set(disk_files))
            fail(f"dist.zip file set != dist/ on disk: missing {missing[:5]}, extra {extra[:5]}")
        bad = []
        for rel in disk_files:
            if sha256_bytes(zf.read(f"{DIST_PREFIX}{rel}")) != disk_files[rel]:
                bad.append(rel)
        if bad:
            fail(f"dist.zip byte mismatch vs dist/: {bad[:5]} ({len(bad)})")
    print(f"PASS  dist.zip: {len(disk_files)} files, byte-identical to dist/ on disk")

    print("\nverify-freeze: ALL CHECKS PASS")


if __name__ == "__main__":
    main()
