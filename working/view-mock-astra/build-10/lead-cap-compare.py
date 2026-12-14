"""Lead's per-tap outcome compare for the SHEET-10 CPU cap check: two probe jsonl files (uncapped, capped) must give
the same outcome on every tap, matched by (key, row). Outcome fields compared exactly: swung, kind, contact,
timeFail, distFail, onBarrel, phase, result. dt_ms is reported as the largest |difference| (stamp jitter), not graded.
Usage: python -B lead-cap-compare.py <uncapped.jsonl> <capped.jsonl>"""
import json
import sys

FIELDS = ("swung", "kind", "contact", "timeFail", "distFail", "onBarrel", "phase", "result")


def load(path):
    rows = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.strip():
                r = json.loads(line)
                k = (r["key"], r["row"])
                rows.setdefault(k, []).append(r)
    return rows


a, b = load(sys.argv[1]), load(sys.argv[2])
diffs, worst_dt, n = [], 0.0, 0
for k in sorted(set(a) | set(b)):
    ra, rb = a.get(k, []), b.get(k, [])
    if len(ra) != len(rb):
        diffs.append((k, "tap count", len(ra), len(rb)))
        continue
    for x, y in zip(ra, rb):
        n += 1
        for f in FIELDS:
            if x.get(f) != y.get(f):
                diffs.append((k, f, x.get(f), y.get(f)))
        if x.get("dt_ms") is not None and y.get("dt_ms") is not None:
            worst_dt = max(worst_dt, abs(x["dt_ms"] - y["dt_ms"]))
print(f"{n} taps matched by (key, row); {len(diffs)} outcome differences; worst |dt_ms| difference {worst_dt:.3f} ms")
for d in diffs[:20]:
    print("DIFF", d)
