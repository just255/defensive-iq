"""SHEET-15 patch of stats-check.mjs: the S1 "in play ruled foul" input pinned the old spray (1.6 deg/ms put a
mid-plate tap 30 ms early at -48 deg, build-11/plan-11.md:384). Under tin-look's rule that tap sprays -27 deg (fair),
so the input moves its pitch to the right-handed batter's inside edge, where timing and location add past the line.
Exact text, each match once, line endings kept.

Run from J: python -B build-15/lead15_patch_stats.py <in stats-check.mjs> <out stats-check.mjs>
"""
import sys

EDITS = [
    ("S1 ruled-foul input",
     '\t{ type: 0, x: 0, y: 0, tap: [-30, 0, 0], cls: "in play ruled foul", ruling: "FOUL", balls: 0, strikes: 1 },\n',
     '\t{ type: 0, x: -1, y: 0, tap: [-30, 0, 0], cls: "in play ruled foul", ruling: "FOUL", balls: 0, strikes: 1 },\n'),
    ("S1 comment",
     "// fixture count it was thrown in.\n",
     "// fixture count it was thrown in. The ruled-foul input is 30 ms early on the batter's inside edge (x -1): tin-look's\n"
     "// spray (SHEET-15) is fair to 50 ms at mid-plate, so the pull needs timing and location together.\n"),
]


def main(src, dst):
    with open(src, encoding="utf-8", newline="") as f:
        text = f.read()
    for name, old, new in EDITS:
        n = text.count(old)
        if n != 1:
            raise SystemExit(f"edit {name}: the old text matches {n} times, want 1")
        text = text.replace(old, new)
        print(f"edit {name}: applied")
    with open(dst, "w", encoding="utf-8", newline="") as f:
        f.write(text)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
