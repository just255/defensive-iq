"""Builds contact-lab-mock.html: lab.src.html plus the Count page's own physics block and level tables.

Usage: python build.py. The physics is taken from the Count's index.html at build time, never retyped here.
Fails if the page no longer declares one of the pieces.
"""
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAGE = HERE.parent / "view-mock-astra" / "index.html"


def one(pattern, text, what):
    found = re.findall(pattern, text, re.M | re.S)
    if len(found) != 1:
        raise SystemExit(f"{PAGE} has {len(found)} matches for {what}, want 1")
    return found[0]


page = PAGE.read_text(encoding="utf-8")
physics = one(r'(<script id="tl-physics">\n.*?\n</script>)', page, "the tl-physics block")
constants = "\n".join([
    one(r"^(const FT = [^\n]*)$", page, "FT and IN"),
    one(r"^(const LEVELS = \{\n.*?\n\};)$", page, "LEVELS"),
    one(r"^(const PITCH_TYPES = \[\n.*?\n\];)$", page, "PITCH_TYPES"),
    one(r"^(const FENCE_H = [^\n]*)$", page, "FENCE_H"),
    one(r"^(const HARD_HIT_MPH = [^\n]*)$", page, "HARD_HIT_MPH"),
])
out = (HERE / "lab.src.html").read_text(encoding="utf-8")
for mark, text in (("<!--PHYSICS-->", physics), ("/*PAGE-CONSTANTS*/", constants)):
    if out.count(mark) != 1:
        raise SystemExit(f"lab.src.html has {out.count(mark)} of {mark}, want 1")
    out = out.replace(mark, text)
(HERE / "contact-lab-mock.html").write_text(out, encoding="utf-8", newline="\n")
print("built", len(out), "chars")
