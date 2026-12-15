"""Fits the two numbers of the lab's COR-against-closing-speed line to Nathan's exit speeds, and shows the grip each case needs.

Usage: python fit-cor.py. The bat's effective mass is the lab's own (0.682 kg at the sweet spot of the 34 in, 32 oz bat).
"""
from math import asin, cos, radians
from importlib import import_module
cc = import_module("collision-check")
MEFF, ROLL, GRIP = 0.682, 3.2e-4, 0.3
cases = cc.T[:3] + cc.T[4:]
ev = lambda c, q: cc.coll(c[1], c[2], c[3], 70, c[4], c[5], q, GRIP, MEFF, Ib=ROLL)[0]
pts = []
for c in cases:
    lo, hi = 0.0, 0.5
    for _ in range(50):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ev(c, mid) < c[6] else (lo, mid)
    q, r = lo, cc.m / MEFF
    pts.append((c[0], c[1] + 70, q, q * (1 + r) + r))
n = len(pts); mx = sum(p[1] for p in pts) / n; my = sum(p[3] for p in pts) / n
slope = sum((p[1] - mx) * (p[3] - my) for p in pts) / sum((p[1] - mx) ** 2 for p in pts)
for p in pts:
    print("%-18s closing %5.1f mph  q %.3f  cor %.3f  line %.3f" % (*p, my + slope * (p[1] - mx)))
print("slope %.6f per mph; cor 0.500 at %.1f mph" % (slope, mx + (0.5 - my) / slope))
for mu in (0.3, 0.4, 0.55, 9):
    print("mu", mu, [tuple(round(v, 1) for v in cc.coll(*c[1:4], 70, *c[4:6], 0.2, GRIP, MEFF, mu=mu, Ib=ROLL)) for c in cc.T])
