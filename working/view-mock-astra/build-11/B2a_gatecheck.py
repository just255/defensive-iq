"""B2a: proves stats-mutants.py's gate exits non-zero when a mutant is not killed by its expected row. Loads the
script as a module, swaps its table for the control plus M8 with an expected row that does not exist, and runs main()
with the tag B2a-gatecheck. Prints the SystemExit code; want 1.
"""
import importlib.util
import os
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("stats_mutants", os.path.join(HERE, "stats-mutants.py"))
mutants = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mutants)
m8 = next(m for m in mutants.MUTANTS if m[0] == "M8")
mutants.MUTANTS = [mutants.MUTANTS[0], m8[:4] + ("S9 no such row",)]
sys.argv = [sys.argv[0], "B2a-gatecheck"]
try:
    mutants.main()
    print("gate exit code: 0 (main returned)")
except SystemExit as e:
    print(f"gate exit code: {e.code}")
