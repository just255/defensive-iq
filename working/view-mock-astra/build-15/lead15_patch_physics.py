"""SHEET-15 patch of physics-check.mjs: the `bat_angle` group (build-15/lead15_group.js, inserted after groupSpray),
its CONTACT_GROUPS entry, and BattedBall in the TL destructure. Exact text, each match once, line endings kept.

Run from J: python -B build-15/lead15_patch_physics.py <in physics-check.mjs> <out physics-check.mjs>
"""
import os
import sys

GROUP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lead15_group.js")

ANCHOR = "// contact_cases.gd:227-253. TL's sign: off_y > 0 is the bat UNDER the ball"


def edits(group):
    return [
        ("destructure",
         "HitOval, Contact, Launch, Flight } = TL;\n",
         "HitOval, Contact, BattedBall, Launch, Flight } = TL;\n"),
        ("header",
         "// CONTACT: groups ported from TL's tests/batting/contact_cases.gd, with its own sheet numbers and tolerances.\n",
         "// CONTACT: groups ported from TL's tests/batting/contact_cases.gd, with its own sheet numbers and tolerances; then\n"
         "// Tin game's hit oval (SHEET-10) and tin-look's spray (SHEET-15).\n"),
        ("group", ANCHOR, group + "\n" + ANCHOR),
        ("groups comment",
         "// the disc, SHEET-10). Then `oval`: Tin game's hit oval (plan-10 MUST-PLAN 3).\n",
         "// the disc, SHEET-10). Then `oval`: Tin game's hit oval (plan-10 MUST-PLAN 3), and `bat_angle`: tin-look's spray\n"
         "// (SHEET-15).\n"),
        ("groups",
         "\t[\"power\", groupPower], [\"foul_bands\", groupFoulBands], [\"inverse\", groupInverse], [\"oval\", groupOval],\n",
         "\t[\"power\", groupPower], [\"foul_bands\", groupFoulBands], [\"inverse\", groupInverse], [\"oval\", groupOval],\n"
         "\t[\"bat_angle\", groupBatAngle],\n"),
    ]


def main(src, dst):
    with open(GROUP, encoding="utf-8", newline="") as f:
        group = f.read()
    with open(src, encoding="utf-8", newline="") as f:
        text = f.read()
    for name, old, new in edits(group):
        n = text.count(old)
        if n != 1:
            raise SystemExit(f"edit {name}: the old text matches {n} times, want 1")
        text = text.replace(old, new)
        print(f"edit {name}: applied")
    with open(dst, "w", encoding="utf-8", newline="") as f:
        f.write(text)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
