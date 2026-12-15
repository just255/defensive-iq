"""SHEET-15 patch of shoot.mjs's `swing` spec (exact text, each match once, line endings kept): the late tap's pitch is
held on the batter's outside edge, the proof hook exposes the page's BATTER, and the at-bat log shows the spray.

Run from J: python -B build-15/lead15_patch_shoot.py <in shoot.mjs> <out shoot.mjs>
"""
import sys

EDITS = [
    ("late pitch",
     "    const x=proof.clamp(p.x,-1,1), y=proof.clamp(p.y,-1,1);\n",
     "    // The late tap's pitch is held on the batter's outside edge (SHEET-15): there tin-look's spray takes every late\n"
     "    // swing the oval still connects past the foul line (build-15/plan.md, MUST-PLAN 4), so the late tap stays a foul\n"
     "    // and at-bat 1 keeps its 4 pitches whatever the real-time lateness.\n"
     "    const x=late?-proof.TL.Field.batter_side(proof.BATTER.bats):proof.clamp(p.x,-1,1), y=proof.clamp(p.y,-1,1);\n"),
    ("log spray",
     "game.swing.contact.launch_deg.toFixed(1)+'°':''):'–',\n",
     "game.swing.contact.launch_deg.toFixed(1)+'° spray '+\n"
     "      game.swing.contact.spray_deg.toFixed(1)+'°':''):'–',\n"),
    ("proof BATTER", "window.proof={THREE,TL,home,", "window.proof={THREE,TL,BATTER,home,"),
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
