#!/usr/bin/env python3
"""T003 mutation checker.

Runs the independent Oracle over every fixtures/mutations/<MUT-ID>/
directory and asserts the affected fact classifies exactly as the
mutation record expects. Also checks the parent (clean) control: the
same fact in the unmutated parent capture must classify as the fixture
predicts for that client, otherwise the mutation result would be
uninterpretable.

Prints per-type detection rates. Exit 0 iff every mutation is detected
(100% per type) and every parent control agrees.

Run: python3 scripts/s0/check-mutations.py
"""
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "oracle" / "python"))
import oracle as O


def main():
    mut_root = ROOT / "fixtures" / "mutations"
    records = sorted((mut_root).glob("*/mutation.json"))
    if not records:
        print("no mutations found — run python3 scripts/s0/build-mutations.py first")
        return 2
    by_type = defaultdict(lambda: [0, 0])  # op -> [detected, total]
    failures = []
    for rec_path in records:
        rec = json.loads(rec_path.read_text(encoding="utf-8"))
        mut_dir = rec_path.parent
        fixture = json.loads(
            (ROOT / "fixtures" / f"{rec['parentFixtureId']}.json").read_text(encoding="utf-8"))
        envelope = json.loads((mut_dir / "envelope.json").read_text(encoding="utf-8"))
        analysis = O.classify_capture(fixture, envelope, mut_dir)
        fact_result = next(
            (r for r in analysis["facts"] if r["factId"] == rec["affectedFactId"]), None)
        got = fact_result["classification"] if fact_result else "<missing>"
        want = rec["expectedClassification"]
        ok = got == want
        by_type[rec["operation"]][1] += 1
        if ok:
            by_type[rec["operation"]][0] += 1
        # Parent control: same fact in the clean parent capture.
        parent_dir = ROOT / rec["parentCaptureDir"]
        parent_analysis_path = parent_dir / "analysis.json"
        if not parent_analysis_path.exists():
            parent_envelope = json.loads((parent_dir / "envelope.json").read_text(encoding="utf-8"))
            parent_analysis = O.classify_capture(fixture, parent_envelope, parent_dir)
        else:
            parent_analysis = json.loads(parent_analysis_path.read_text(encoding="utf-8"))
        parent_fact = next(
            (r for r in parent_analysis["facts"] if r["factId"] == rec["affectedFactId"]), None)
        parent_got = parent_fact["classification"] if parent_fact else "<missing>"
        client = rec["parentClient"]
        parent_want = ((fixture.get("clientProjection") or {}).get(client) or {}).get(
            "expectedClassificationByFact", {}).get(rec["affectedFactId"])
        parent_ok = parent_got == parent_want
        status = "PASS" if (ok and parent_ok) else "FAIL"
        print(f"  [{status}] {rec['mutationId']}: {rec['operation']} on "
              f"{client}-{rec['parentFixtureId']} fact {rec['affectedFactId']}: "
              f"Oracle={got} (want {want}); parent control={parent_got} (want {parent_want})")
        if not ok:
            failures.append(f"{rec['mutationId']}: Oracle said {got}, want {want}")
        if not parent_ok:
            failures.append(f"{rec['mutationId']}: parent control said {parent_got}, want {parent_want}")
    print("\ndetection rate per mutation type (must be 100%):")
    for op in sorted(by_type):
        det, total = by_type[op]
        print(f"  {op}: {det}/{total} = {det / total:.0%}")
    if failures:
        print("\nFAILURES:")
        for f in failures:
            print(f"  - {f}")
        return 1
    print("\n=== mutations:check PASS (all types 100%, all parent controls agree) ===")
    return 0


if __name__ == "__main__":
    sys.exit(main())
