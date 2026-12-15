"""SHEET-11 lead 5: the taps of one probe row whose outcome differs between two probe runs (jsonl, one tap per line).
Prints each differing tap's key and, from both runs, every scalar field whose value differs (nested keys joined by .).
Usage: python -B build-11/lead5_probe_rowdiff.py <base.jsonl> <after.jsonl> "<row name>"
"""
import json
import sys


def flat(obj, prefix=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield from flat(v, prefix + k + ".")
    elif isinstance(obj, list) and all(not isinstance(v, (dict, list)) for v in obj):
        yield prefix[:-1], obj
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            yield from flat(v, prefix + str(i) + ".")
    else:
        yield prefix[:-1], obj


def load(path, row):
    with open(path, encoding="utf-8") as f:
        taps = [json.loads(line) for line in f if line.strip()]
    return {t["key"]: dict(flat(t)) for t in taps if t.get("row") == row}


base, after = load(sys.argv[1], sys.argv[3]), load(sys.argv[2], sys.argv[3])
print("taps base %d after %d" % (len(base), len(after)))
OUTCOME = ("kind", "contact")
for key in sorted(set(base) & set(after)):
    b, a = base[key], after[key]
    outcome_keys = [k for k in b if k in OUTCOME]
    if all(b.get(k) == a.get(k) for k in outcome_keys) and outcome_keys:
        continue
    diffs = {k: (b.get(k), a.get(k)) for k in sorted(set(b) | set(a)) if b.get(k) != a.get(k)}
    print(key, json.dumps(diffs)[:1500])
