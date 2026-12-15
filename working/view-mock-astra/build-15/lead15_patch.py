"""SHEET-15 patch: the Count's spray becomes tin-look's bat_angle (index.html), with exact-text replacements, each of
which must match exactly once. Line endings are kept (the file is read and written as bytes-decoded text, newline="").

Run from J: python -B build-15/lead15_patch.py <in page> <out page>
"""
import sys

OLD_CONST = """\t\t// A rigid-body model gives 1.4-1.6; 1.1 is the softer start (contact.gd:30-32).
\t\tLAUNCH_PER_PHI: 1.1,
\t\t// Spray per ms of timing and per plate half-width inside (contact.gd:33-36).
\t\tSPRAY_PER_MS: 1.6,
\t\tSPRAY_PER_HALF_PLATE: 20.0,
"""
NEW_CONST = """\t\t// A rigid-body model gives 1.4-1.6; 1.1 is the softer start (contact.gd:30-32).
\t\tLAUNCH_PER_PHI: 1.1,
"""

OLD_WINDOWS = """\t\tWINDOW_FOUL: 0.090,
\t\tWINDOW_NARROW: 0.30,
"""
NEW_WINDOWS = """\t\tWINDOW_FOUL: 0.090,
\t\tWINDOW_NARROW: 0.30,
\t\t// Tin game contact.gd:74 (tin-look, SHEET-15 R2): the CONTACT window. It enters the Count ONLY as the spray's
\t\t// width (BattedBall.timing_spray reaches the foul line exactly here); the Count's tiers stay SHEET-10's (the FOUL
\t\t// window above, foul_window, the page's LATE_TAP_MS).
\t\tWINDOW_CONTACT: 0.050,
"""

OLD_CALL = "\t\t\tout.spray_deg = Contact._spray(out.dt_ms, at.p.x, bats);\n"
NEW_CALL = "\t\t\tout.spray_deg = Contact._spray(dt, at.p.x, bats);\n"

OLD_FOUL = """\t\tfoul_window(x) {
\t\t\tconst k = 1.0 - Contact.WINDOW_NARROW * clampf(Math.abs(x) / Field.PLATE_HALF, 0.0, 1.0);
\t\t\treturn Contact.WINDOW_FOUL / HitOval.NORMAL_SPEED * k;
\t\t},
"""
NEW_FOUL = """\t\tfoul_window(x) {
\t\t\tconst k = 1.0 - Contact.WINDOW_NARROW * clampf(Math.abs(x) / Field.PLATE_HALF, 0.0, 1.0);
\t\t\treturn Contact.window_for(Contact.WINDOW_FOUL) * k;
\t\t},

\t\t// Timing window `base` (a WINDOW_*) for the NORMAL swing: divided by its bat speed, the one place the swing's
\t\t// speed reaches a timing window (window_for, contact.gd:109-110).
\t\twindow_for(base) {
\t\t\treturn base / HitOval.NORMAL_SPEED;
\t\t},
"""

OLD_SPRAY = """\t\t// The spray at launch, deg (negative = left field): early pulls, late goes the other way, inside pulls
\t\t// (contact.gd:127-133).
\t\t_spray(dt_ms, x, bats) {
\t\t\tconst pull = Field.batter_side(bats);
\t\t\tconst x_inside = Field.batter_side(bats) * x / Field.PLATE_HALF;
\t\t\treturn pull * (Contact.SPRAY_PER_MS * (-dt_ms) + Contact.SPRAY_PER_HALF_PLATE * x_inside);
\t\t},
"""
NEW_SPRAY = """\t\t// The spray at launch, deg (negative = left field), of a swing `dt` s off (negative early) at a ball crossing at
\t\t// `x` m, by batter `bats`: Tin game's BattedBall.bat_angle (SHEET-15). COUNT EXTENSION: tin-look's batter is
\t\t// right-handed only, so a left-handed one is its mirror image (x and the spray negated); early still pulls.
\t\t_spray(dt, x, bats) {
\t\t\tconst mirror = -Field.batter_side(bats);
\t\t\treturn mirror * BattedBall.bat_angle(dt, mirror * x);
\t\t},
"""

OLD_BALLTYPE = """\t// ---- sim/play/ball_type.gd: Statcast's bb_type by launch angle (ball_type.gd:3-6) ----
"""
NEW_BALLTYPE = """\t// ---- Tin game scripts/game/batted_ball.gd (tin-look, E:/dev/baseball-game-tin HEAD 148e8f15; SHEET-15): the
\t// spray from the swing's timing and the pitch's location, for the NORMAL swing (the Count's only one). Its foul line
\t// is Field.FOUL_LINE_DEG (batted_ball.gd:37, the same value) and its plate half-width Field.PLATE_HALF (:254, the
\t// same value). Not ported: `spray_per_frame` (a report on Tin's frame grid, :236-243; a Count tap carries its own
\t// time stamp) and `timing_shift` (removed in tin-look, :290-313). ----
\tconst BattedBall = {
\t\t// The largest spray either way, deg (batted_ball.gd:38).
\t\tMAX_SPRAY_DEG: 75.0,
\t\t// The timing curve's shape; 1.0 is linear, the foul line's angle spread evenly over the CONTACT window
\t\t// (batted_ball.gd:220-225).
\t\tSPRAY_TIMING_SHAPE: 1.0,
\t\t// Spray per plate half-width of location, deg (batted_ball.gd:245-253).
\t\tSPRAY_PER_PLATE_HALF: 22.0,

\t\t// Spray from timing alone, deg, of a swing `delta` s off (negative early): odd in delta, early pulls, the foul
\t\t// line exactly at the CONTACT window. Not narrowed toward the plate's edge: tin-look reads window_for, not
\t\t// window_scale (batted_ball.gd:227-233). The 0.001 s floor is tin-look's own guard against a zero window (the
\t\t// Count's window is the constant WINDOW_CONTACT, so it never acts).
\t\ttiming_spray(delta) {
\t\t\tconst u = delta / Math.max(0.001, Contact.window_for(Contact.WINDOW_CONTACT));
\t\t\treturn Math.sign(u) * Field.FOUL_LINE_DEG * Math.pow(Math.abs(u), BattedBall.SPRAY_TIMING_SHAPE);
\t\t},
\t\t// Spray from where the ball is met, deg, for a right-handed batter: `contact_x` m across the plate (+x first
\t\t// base), inside (-x) pulled to third, outside to first (batted_ball.gd:283-288).
\t\tlocation_spray(contact_x) {
\t\t\treturn contact_x / Field.PLATE_HALF * BattedBall.SPRAY_PER_PLATE_HALF;
\t\t},
\t\t// The spray, deg, of a right-handed batter's swing `delta` s off at a ball met at `contact_x` m: timing and
\t\t// location ADD (a fade was tried and reverted), clamped to MAX_SPRAY_DEG (batted_ball.gd:255-280).
\t\tbat_angle(delta, contact_x) {
\t\t\tconst sum = BattedBall.timing_spray(delta) + BattedBall.location_spray(contact_x);
\t\t\treturn clampf(sum, -BattedBall.MAX_SPRAY_DEG, BattedBall.MAX_SPRAY_DEG);
\t\t},
\t};

\t// ---- sim/play/ball_type.gd: Statcast's bb_type by launch angle (ball_type.gd:3-6) ----
"""

OLD_EXPORT = "\t\tHitOval, Contact, Launch, Flight, Park, BallType,\n"
NEW_EXPORT = "\t\tHitOval, Contact, BattedBall, Launch, Flight, Park, BallType,\n"

EDITS = [("constants", OLD_CONST, NEW_CONST), ("windows", OLD_WINDOWS, NEW_WINDOWS), ("call", OLD_CALL, NEW_CALL),
         ("foul_window", OLD_FOUL, NEW_FOUL), ("spray", OLD_SPRAY, NEW_SPRAY), ("batted_ball", OLD_BALLTYPE, NEW_BALLTYPE),
         ("export", OLD_EXPORT, NEW_EXPORT)]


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
