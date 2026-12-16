# Adds rev 3 (bb-1560) to the top of SHEET-18.md.
import pathlib

p = pathlib.Path(__file__).resolve().parent.parent / "SHEET-18.md"
t = p.read_text(encoding="utf-8")
assert "Rev 3" not in t
head, rest = t.split("\n", 1)
p.write_bytes((
    "# SHEET 18 - the Count: MLB is the default level, and the Hit oval view loses its green ring (P1)\n\n"
    "**Rev 3 (2026-12-15), replaces items 1 to 5, S1 to S3 and U1 below.** Owner, bb-1560: \"Remove that line. It's "
    "confusing and doesn't tell me anything\".\n"
    "- Gone: the green line-drive area and its corner text, and the live page's older green \"Sweet core\" ring and its "
    "text. The barrel ring, the weak-ends ring, the dashed ring and the tilt line stay.\n"
    "- Kept from the build: MLB as the default level (item 6; row S5, now in `shoot.mjs`'s `oval` spec), the hidden-ball "
    "fix and S4 (item 7).\n"
    "- Rebuilt from the live commit ed74e13 by `build-18/rev3.py`. The removed work is kept in "
    "`artifacts/SHEET-18/removed-green-area/`; `artifacts/SHEET-18/build-report.md` describes that older build.\n"
    "- Work review 1 was stopped before it reported, because most of what it was checking was removed.\n\n"
    "Everything below is rev 2, kept for the record.\n" + rest).encode("utf-8"))
