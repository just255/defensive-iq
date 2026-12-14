"""SHEET-10 oracle: Tin's hit oval worked by hand in Python, applied to the contact probe's own taps.

Independent of index.html: every constant below is typed from Tin's files at HEAD (cited), never read from the page.
Run: python -B .proof-10/lead10_oracle.py <probe-run.jsonl> [--per-tap]
  - On TODAY's run (build-10/probe-run-...-725Z.jsonl) it prints the PREDICTED table for the new page.
  - On the NEW run it also checks every swung tap: page contact / kind against the oracle's (--per-tap lists misses).
"""
import json
import math
import sys
from collections import defaultdict, OrderedDict

# hitter.gd:94-95 VISION_REACH_WORST/BEST, :138-139 contact_reach = lerp(worst, best, vision); SHEET-10 call 1 vision 0.5
VISION = 0.5
REACH = 0.070 + (0.115 - 0.070) * VISION
# swing_types.gd:64 WINDOW NORMAL 1.00, :90-91 size_oval = contact_reach * window
WINDOW_NORMAL = 1.00
# hit_oval.gd:33 ASPECT, :47 BARREL_HALF, :55 TAPER_X, :110-111 rx = max(0.02, reach + BARREL_HALF), ry = rx * ASPECT
ASPECT, BARREL_HALF, TAPER_X = 0.58, 0.076, 1.75
RX = max(0.02, REACH * WINDOW_NORMAL + BARREL_HALF)
RY = RX * ASPECT
# hit_oval.gd:195 TIMING_RADIUS, :206 TIMING_FULL, :229 shift = clamp(delta / FULL, -3, 3) * RADIUS (late = +x)
TIMING_RADIUS, TIMING_FULL = 0.1685, 0.030
# contact.gd:75 WINDOW_FOUL, :88 WINDOW_NARROW, :89 PLATE_HALF, :97-99 window_scale; swing_types.gd:18 SPEED NORMAL 1.0
WINDOW_FOUL, WINDOW_NARROW, PLATE_HALF, SPEED_NORMAL = 0.090, 0.30, 0.2159, 1.00
# TLsim contact.gd:37-40 (the Count's Contact.FOUL_TIP / FOUL_BACK), kept by SHEET-10 call 6
FOUL_TIP, FOUL_BACK = 0.95, 0.75
# index.html LEVELS zone [bottom, top] m (hand copy, 2026-12-14) - the clamp's zone (aim_modes.gd:356-375, margin 0)
ZONES = {"youth": (0.38, 0.84), "13u": (0.40, 0.91), "hs": (0.45, 1.04), "mlb": (0.46, 1.07)}
# The new late gate: a tap counts while elapsed < flightMs + WINDOW_FOUL (Tin at_bat.gd:2137, the bare FOUL window)
LATE_GATE_MS = 1000.0 * WINDOW_FOUL / SPEED_NORMAL
IN = 0.0254


def clampf(v, lo, hi):
    return max(lo, min(hi, v))


def foul_window_s(cross_x):
    k = 1.0 - WINDOW_NARROW * clampf(abs(cross_x) / PLATE_HALF, 0.0, 1.0)
    return WINDOW_FOUL / SPEED_NORMAL * k


def judge(level, point, crossing, dt_s):
    """(contact, kind, read) for a tap at plane `point` (x, y) on a ball crossing at `crossing` (x, y), dt_s late."""
    lo, hi = ZONES[level]
    cx = clampf(point[0], -PLATE_HALF, PLATE_HALF)
    cy = clampf(point[1], lo, hi)
    shift = clampf(dt_s / TIMING_FULL, -3.0, 3.0) * TIMING_RADIUS
    cx += shift
    rel_x, rel_y = crossing[0] - cx, crossing[1] - cy
    dx, dy = rel_x / RX, rel_y / RY
    d = math.hypot(dx, dy)
    td = math.hypot(rel_x / (RX * TAPER_X), dy)
    taper = 0.0 if d <= 1.0 else clampf((td - 1.0 / TAPER_X) / (1.0 - 1.0 / TAPER_X), 0.0, 1.0)
    read = {"dx": dx, "dy": dy, "d": d, "td": td, "taper": taper, "shift": shift}
    in_window = abs(dt_s) <= foul_window_s(crossing[0])
    if td > 1.0 or not in_window:
        return False, "swinging_strike", read
    if abs(dy) > FOUL_TIP:
        return True, "tip", read
    if abs(dy) > FOUL_BACK:
        return True, "foul", read
    return True, "in_play", read


def main():
    path = sys.argv[1]
    per_tap = "--per-tap" in sys.argv
    recs = [json.loads(line) for line in open(path, encoding="utf8")]
    ideal = {r["key"]: r for r in recs if r["row"] == "ideal"}
    rows = OrderedDict()
    disagree, near_edge, checked = [], 0, 0
    for r in recs:
        row = rows.setdefault(r["row"], defaultdict(int))
        row["taps"] += 1
        level = r["pitch"]["level"]
        cross = r["prep"]["crossing"]
        point = r.get("point")
        dt_ms = r.get("dt_ms")
        late_ignored_old = False
        if not r.get("swung"):
            # A tap the OLD page ignored. Under the new gate it swings if it was ignored only for being late: a "time"
            # row at the ideal position, whose ideal tap swung (same screen point, so the same target and plane point).
            name = r["row"]
            if name.startswith("time +") and ideal.get(r["key"], {}).get("swung"):
                off = float(name.split()[1].lstrip("+"))
                if off < LATE_GATE_MS:
                    point = ideal[r["key"]]["point"]
                    dt_ms = off
                    late_ignored_old = True
            if point is None:
                row["no swing"] += 1
                continue
        row["swung"] += 1
        contact, kind, rd = judge(level, point, cross, dt_ms / 1000.0)
        if abs(rd["td"] - 1.0) < 0.01:
            row["near edge"] += 1
            near_edge += 1
        if contact:
            row["contact"] += 1
            row[kind] += 1
        else:
            row["miss:window" if abs(dt_ms / 1000.0) > foul_window_s(cross[0]) else "miss:oval"] += 1
        if late_ignored_old:
            row["(predicted from ideal point)"] += 1
        if r.get("swung") and "contact" in r and "--check" in sys.argv:
            checked += 1
            page_kind = r["kind"]
            if page_kind == "swinging_strike" and r["contact"]:
                page_kind = "tip"
            if bool(r["contact"]) != contact or (contact and page_kind != kind):
                disagree.append((r["key"], r["row"], r["contact"], page_kind, contact, kind, round(rd["td"], 4)))
    print(f"oracle: rx {RX:.6f} m = {RX / IN:.4f} in, ry {RY:.6f} m = {RY / IN:.4f} in, taper edge {RX * TAPER_X / IN:.4f} in,"
          f" slide {TIMING_RADIUS / IN:.4f} in per {TIMING_FULL * 1000:.0f} ms, ideal-aim taper edge"
          f" {TAPER_X * RX / TIMING_RADIUS * TIMING_FULL * 1000:.2f} ms, FOUL window 90*k ms (k 0.70..1.00), late gate"
          f" {LATE_GATE_MS:.0f} ms")
    cols = ["taps", "swung", "contact", "in_play", "foul", "tip", "miss:oval", "miss:window", "no swing", "near edge",
            "(predicted from ideal point)"]
    print("row\t" + "\t".join(cols))
    for name, row in rows.items():
        print(name + "\t" + "\t".join(str(row.get(c, 0)) for c in cols))
    print(f"taps within 1% of the taper edge: {near_edge}")
    if "--check" in sys.argv:
        print(f"per-tap check: {checked} swung taps, {len(disagree)} disagree with the oracle")
        for d in disagree[: (len(disagree) if per_tap else 20)]:
            print("  DISAGREE", d)


if __name__ == "__main__":
    main()
