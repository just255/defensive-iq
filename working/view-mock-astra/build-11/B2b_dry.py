"""B2b: dry count of build-11/stats-mutants.py's table before the run: every mutant's old text must occur exactly once
in the REAL stats file it names (the run copies that file), and its new text must differ. Writes nothing.
Run: python -B build-11/B2b_dry.py"""
import importlib.util
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("stats_mutants", os.path.join(HERE, "stats-mutants.py"))
mutants = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mutants)

bad = 0
checked = 0
skipped = 0
for mid, file, old, new, want in mutants.MUTANTS:
    if file is None:
        skipped += 1
        print(f"{mid}: control, no replacement")
        continue
    with open(os.path.join(mutants.ROOT, file), "r", encoding="utf-8", newline="") as f:
        hits = f.read().count(old)
    ok = hits == 1 and old != new and bool(want)
    bad += 0 if ok else 1
    checked += 1
    print(f"{mid} {file}: old hits {hits}, new differs {old != new} -> {'ok' if ok else 'BAD'}")
print(f"mutants checked {checked}, skipped {skipped} (control), bad {bad}")
sys.exit(1 if bad or checked == 0 else 0)
