"""Builds contact-lab-mock.html: lab.src.html plus the Count page's own physics block and level tables,
and Tin League's contact constants read from its committed code (TIN_REPO, HEAD).

Usage: python build.py. The physics is taken from the Count's index.html at build time, never retyped here.
Fails if the page no longer declares one of the pieces.
"""
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
PAGE = HERE.parent / "view-mock-astra" / "index.html"
TIN_REPO = "E:/dev/baseball-game-tin"
TIN = {"batted_ball.gd": """X_ENERGY_COST EV_FLOOR EV_AVERAGE_MAX EV_CURVE PLANE_FALLOFF_WORST PLANE_FALLOFF_BEST EV_PLANE_WEIGHT
        PLANE_TRUST LAUNCH_PER_OFFSET_IN LAUNCH_AT_SQUARE LAUNCH_PER_ATTACK EV_INSIDE_BONUS EV_OUTSIDE_COST EV_PEAK_X
        REF_PITCH_MPH LAUNCH_MIN LAUNCH_MAX TILT_AUTO_PER_ZONE TILT_PER_PLATE_HALF VBA_PER_ZONE VBA_PER_PLATE_HALF
        VBA_STEEPEST VBA_FLATTEST VBA_LEAGUE VBA_DEMAND_PER_ZONE VBA_DEMAND_PER_PLATE_HALF LAUNCH_PER_VBA_MISS
        ADAPT_WORST ADAPT_BEST""".split(), "oval_gate.gd": ["TIP_OFF_Y"]}


def one(pattern, text, what):
    found = re.findall(pattern, text, re.M | re.S)
    if len(found) != 1:
        raise SystemExit(f"{PAGE} has {len(found)} matches for {what}, want 1")
    return found[0]


def tin_constants():
    git = lambda *a: subprocess.run(["git", "-C", TIN_REPO, *a], capture_output=True, text=True, encoding="utf-8", check=True).stdout
    found = {}
    for name, keys in TIN.items():
        text = git("show", f"HEAD:scripts/game/{name}")
        for key in keys:
            found[key] = float(one(rf"^const {key} := (-?[\d.]+)", text, f"{name} {key}"))
    return f"// Tin League, {git('rev-parse', '--short', 'HEAD').strip()}\nconst TIN = {json.dumps(found)};"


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
for mark, text in (("<!--PHYSICS-->", physics), ("/*PAGE-CONSTANTS*/", constants), ("/*TIN-CONSTANTS*/", tin_constants())):
    if out.count(mark) != 1:
        raise SystemExit(f"lab.src.html has {out.count(mark)} of {mark}, want 1")
    out = out.replace(mark, text)
(HERE / "contact-lab-mock.html").write_text(out, encoding="utf-8", newline="\n")
print("built", len(out), "chars")
