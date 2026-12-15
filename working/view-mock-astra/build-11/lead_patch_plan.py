"""Exact-text replacements in plan-11.md; each old text must occur exactly once. Run: python -B lead_patch_plan.py"""
import os
import sys

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "plan-11.md")
text = open(path, encoding="utf-8").read()
EDITS = [
    ("`CountStats.store.make(storage)` -> `{all(), add(r), clear(),",
     "`CountStats.store.make(storage, problemOf)` -> `{all(), add(r), clear(),"),
    ("| `stats-record.js` | builds the ONE record of a resolved pitch from the page's own values | `CountStats.record.of(input)`, `.ROUND` |",
     "| `stats-record.js` | builds the ONE record of a resolved pitch from the page's own values, and names what a stored record lacks | `CountStats.record.of(input)`, `.problemOf(r)` (null or the first missing field), `.ROUND` |"),
    ("- unparsable JSON, a value without a `records` array, or a record missing a section-2 field -> empty in memory, the",
     "- unparsable JSON, a value without a `records` array, or a record for which the injected `problemOf` (main store:\n  `record.problemOf`) names a missing field -> empty in memory, the"),
    ("any JSON-able records and any `Storage`-shaped object (localStorage, a fake in the check); knows no r",
     "any JSON-able records (their check is injected: `problemOf`) and any `Storage`-shaped object (localStorage, a fake in the check); knows no r"),
]
for old, new in EDITS:
    n = text.count(old)
    if n != 1:
        sys.exit(f"{n} matches for: {old[:60]}")
    text = text.replace(old, new)
open(path, "w", encoding="utf-8", newline="").write(text)
print("applied", len(EDITS))
