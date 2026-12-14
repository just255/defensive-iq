"""SHEET-10 plan: the new CONTACT rows' expected values, from Tin's formulas (lead10_oracle.py's constants).
Run: python -B .proof-10/lead10_rows.py"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lead10_oracle as O  # noqa: E402

IN = O.IN


def read(rel_x, rel_y):
    dx, dy = rel_x / O.RX, rel_y / O.RY
    d = math.hypot(dx, dy)
    td = math.hypot(rel_x / (O.RX * O.TAPER_X), dy)
    taper = 0.0 if d <= 1.0 else O.clampf((td - 1 / O.TAPER_X) / (1 - 1 / O.TAPER_X), 0.0, 1.0)
    return dict(hit=td <= 1.0, onBarrel=d <= 1.0, dx=round(dx, 6), dy=round(dy, 6), td=round(td, 6), taper=round(taper, 6))


f = 0.26 + (0.52 - 0.26) * 0.5
core_rx = min(min(O.RX * f, O.RX * 0.8) + (0.06 + 0.10 * 0.5) * 0.15, O.RX * 0.8)
print(f"rx {O.RX:.6f} m ry {O.RY:.6f} m core_rx {core_rx:.6f} core_ry {core_rx * O.ASPECT:.7f}")
print(f"slide per ms {O.TIMING_RADIUS / 30:.7f} m; 20 ms -> {20 / 30 * O.TIMING_RADIUS:.7f} m")
print("O1 ASPECT  off (0, +-0.99):", read(0, 0.99 * O.RY), " (0, +-1.01):", read(0, 1.01 * O.RY))
print("   mutant ASPECT 1.0 at (0, 1.01 ry):", round(1.01 * O.RY / O.RX, 6), "-> hit")
print("O2 TAPER   off (1.74, 0):", read(1.74 * O.RX, 0), " (1.76, 0):", read(1.76 * O.RX, 0))
print("O3 barrel  off (0.99, 0):", read(0.99 * O.RX, 0), " (1.01, 0):", read(1.01 * O.RX, 0))
print("   off (1.5, 0):", read(1.5 * O.RX, 0))
for ms in (20, -20, 52, -52, 53, -53):
    s = O.clampf(ms / 1000 / O.TIMING_FULL, -3, 3) * O.TIMING_RADIUS
    print(f"O4 slide aim on ball, dt {ms:+d} ms: slide_m {s:+.7f}", read(-s, 0))
for x in (0.30, -0.30):
    for ms in (62, 64, -62, -64):
        s = ms / 1000 / O.TIMING_FULL * O.TIMING_RADIUS
        aim = x - s
        inside = abs(aim) <= O.PLATE_HALF
        w = O.foul_window_s(x) * 1000
        print(f"O5 window ball x {x:+.2f}, dt {ms:+d} ms, aim x {aim:+.5f} (inside plate {inside}), window {w:.2f} ms ->"
              f" {'contact' if abs(ms) <= w else 'MISS (window)'}; oval alone", read(x - (aim + s), 0)["hit"])
lo = 1.60 * 0.3048
print(f"O6 clamp y: ball 5 in below TL zone bottom ({lo:.5f} m), aim on ball:", read(0, -5 * IN),
      " no clamp:", read(0, 0))
print("O6 clamp x: ball x 0.40 m, aim on ball:", read(0.40 - O.PLATE_HALF, 0), " no clamp:", read(0, 0))
