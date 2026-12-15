"""SHEET-15 MUST-PLAN 1: the worked rows, computed independently of the page (tin-look's numbers typed from
batted_ball.gd / contact.gd at HEAD 148e8f15). Prints each row's old (SPRAY_PER_MS 1.6, SPRAY_PER_HALF_PLATE 20) and
new (tin-look bat_angle, mirrored for a left-handed batter) spray.

Run from J: python -B build-15/lead15_rows.py
"""
FOUL_LINE_DEG = 45.0      # batted_ball.gd:37
MAX_SPRAY_DEG = 75.0      # batted_ball.gd:38
SHAPE = 1.0               # batted_ball.gd:225
PER_PLATE_HALF = 22.0     # batted_ball.gd:253
PLATE_HALF = 8.5 * 0.0254  # OBR 2.02, 8.5 in; tin-look types 0.2159 (batted_ball.gd:254)
WINDOW_CONTACT = 0.050    # contact.gd:74
SPEED = 1.0               # NORMAL swing speed
OLD_MS, OLD_HALF = 1.6, 20.0


def sign(v):
    return (v > 0) - (v < 0)


def bat_angle(delta, x):
    u = delta / max(0.001, WINDOW_CONTACT / SPEED)
    timing = sign(u) * FOUL_LINE_DEG * abs(u) ** SHAPE
    where = x / PLATE_HALF * PER_PLATE_HALF
    return min(max(timing + where, -MAX_SPRAY_DEG), MAX_SPRAY_DEG)


def side(bats):
    return -1.0 if bats == "R" else 1.0  # Field.batter_side: -1 right-handed (at -x)


def new_spray(dt_s, x, bats):
    m = -side(bats)  # +1 right-handed (tin-look's own frame), -1 left-handed (mirrored)
    return m * bat_angle(dt_s, m * x)


def old_spray(dt_ms, x, bats):
    pull = side(bats)
    return pull * (OLD_MS * (-dt_ms) + OLD_HALF * side(bats) * x / PLATE_HALF)


ROWS = [("R", -30.0, -0.10), ("R", 30.0, -0.10), ("L", -30.0, 0.10), ("L", 30.0, 0.10),
        ("R", -20.0, 0.10), ("L", -20.0, 0.10), ("R", 60.0, PLATE_HALF), ("L", 60.0, -PLATE_HALF)]

print("bats  dt_ms   x_m      old_deg   new_deg")
for bats, dt_ms, x in ROWS:
    print(f"{bats}    {dt_ms:+6.1f} {x:+.4f}  {old_spray(dt_ms, x, bats):+9.4f} {new_spray(dt_ms / 1000.0, x, bats):+9.4f}")
print(f"timing_spray(10 ms) = {bat_angle(0.010, 0.0):.6f}; location_spray(PLATE_HALF) = {bat_angle(0.0, PLATE_HALF):.6f}")
print(f"bat_angle(80 ms, PLATE_HALF) = {bat_angle(0.080, PLATE_HALF):.6f} (unclamped {72.0 + 22.0:.1f})")
print(f"bat_angle(0, -0.15) = {bat_angle(0.0, -0.15):.4f}; bat_angle(0, 0.15) = {bat_angle(0.0, 0.15):.4f}")
print(f"|bat_angle(-20 ms, -PLATE_HALF)| = {abs(bat_angle(-0.020, -PLATE_HALF)):.4f}; "
      f"|bat_angle(-20 ms, 0)| = {abs(bat_angle(-0.020, 0.0)):.4f}")
