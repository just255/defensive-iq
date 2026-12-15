"""B2b: line endings and line lengths of the files B2b writes (LF only; every line under 120 characters, a tab
counted as 1, as B2a measured; tab = 4 printed for information). Prints one line per file and exits 1 on any defect.
Run: python -B build-11/B2b_lint.py"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["stats-math.js", "stats-text.js", "stats-check.mjs", "build-11/stats-mutants.py"]
LIMIT = 120

bad = 0
for name in FILES:
    with open(os.path.join(ROOT, name), "rb") as f:
        data = f.read()
    crlf = data.count(b"\r\n")
    lines = data.decode("utf-8").split("\n")
    long = [(i + 1, len(line)) for i, line in enumerate(lines) if len(line) >= LIMIT]
    wide = [(i + 1, len(line.expandtabs(4))) for i, line in enumerate(lines) if len(line.expandtabs(4)) >= LIMIT]
    bad += crlf + len(long)
    print(f"{name}: lines {len(lines)}, crlf {crlf}, chars >= {LIMIT}: {long}; with tab = 4 (info): {wide}")
print(f"files {len(FILES)}, defects {bad}")
sys.exit(1 if bad else 0)
