"""SHEET-15 MUST-PLAN 3 mutants: one per term of the ported spray, each a copy of a patched page with one exact-text
change (it must match once). Writes <out dir>/<id>/index.html and prints each mutant's id and the row that must FAIL.

Run from J: python -B build-15/lead15_mutants.py <patched page> <out dir>
"""
import os
import sys

MUTANTS = [
    ("M1-timing-slope", "the spray's width is the FOUL window, not the CONTACT window",
     "Contact.window_for(Contact.WINDOW_CONTACT));", "Contact.window_for(Contact.WINDOW_FOUL));",
     "timing slope: 10 ms late sprays"),
    ("M2-location-slope", "the location slope is the old 20 deg per plate half-width",
     "SPRAY_PER_PLATE_HALF: 22.0,", "SPRAY_PER_PLATE_HALF: 20.0,",
     "location slope: the plate's edge sprays"),
    ("M3-clamp", "the sum is not clamped",
     "return clampf(sum, -BattedBall.MAX_SPRAY_DEG, BattedBall.MAX_SPRAY_DEG);", "return sum;",
     "clamp: 80 ms late at the first-base edge"),
    ("M4-sign", "the timing term's sign is flipped (late pulls)",
     "return Math.sign(u) * Field.FOUL_LINE_DEG", "return -Math.sign(u) * Field.FOUL_LINE_DEG",
     "sign: batter R -30 ms at x -0.1 m sprays -37.1899 deg"),
    ("M5-hand", "no mirror for a left-handed batter",
     "const mirror = -Field.batter_side(bats);", "const mirror = 1.0;",
     "a left-handed batter's spray is the right-handed one's mirror image"),
    ("M6-units", "resolve hands _spray its timing in ms, not s",
     "out.spray_deg = Contact._spray(dt, at.p.x, bats);", "out.spray_deg = Contact._spray(out.dt_ms, at.p.x, bats);",
     "resolve: 20 ms early at mid-plate sprays"),
]


def main(page, out_dir):
    with open(page, encoding="utf-8", newline="") as f:
        text = f.read()
    for mid, what, old, new, row in MUTANTS:
        n = text.count(old)
        if n != 1:
            raise SystemExit(f"{mid}: the old text matches {n} times, want 1")
        os.makedirs(os.path.join(out_dir, mid), exist_ok=True)
        with open(os.path.join(out_dir, mid, "index.html"), "w", encoding="utf-8", newline="") as f:
            f.write(text.replace(old, new))
        print(f"{mid}\t{what}\tmust FAIL: {row}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
