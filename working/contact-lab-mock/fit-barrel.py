"""Checks the game's bat (bat.gd: a tapered rod) against a measured wood bat, and fits liveliness along the barrel.

Source: Nathan, Smith & Russell, "Studies of the Torpedo Bat", ISEA 2026 (baseball.physics.illinois.edu). Standard bat
S154/S155: 35.15 in, 33.95 oz, MOI 13,328 oz-in2 about 6 in from the knob (Table 1). BBCOR at 100 mph (Figure 4) and exit
speed in game conditions (Figure 6) are READ OFF THE FIGURES, so about +-0.002 and +-0.3 mph.
Usage: python fit-barrel.py
"""
from math import sqrt
IN, OZ, M_BALL = .0254, .0283495, .145
BBCOR = {4.0: .470, 4.6: .490, 5.2: .502, 5.6: .510, 6.1: .513, 6.7: .511, 7.2: .505, 7.7: .4925, 8.1: .479}
EV = {3: 88.2, 4.0: 96.2, 4.6: 99.4, 5.2: 101.6, 5.6: 102.8, 6.1: 103.5, 6.7: 103.1, 7.2: 102.4, 7.7: 100.6, 8.1: 98.6, 9: 93.0}


def rod(length, mass, cm):
    a = (cm - .5) / (1 / 3 - cm / 2)
    knob = mass * length ** 2 * (1 / 3 + a / 4) / (1 + a / 2)
    return cm * length, knob - mass * (cm * length) ** 2


def meff(length, mass, cm, tip_in):
    c, i = rod(length, mass, cm)
    return 1 / (1 / mass + (length - tip_in * IN - c) ** 2 / i)


L, W = 35.15 * IN, 33.95 * OZ
real = 13328 * OZ * IN ** 2 / (L - 12.3 * IN) ** 2
print("measured bat: effective mass 6.3 in from the tip %.3f kg (pivot at 6 in)" % real)
for cm in (.62, .64, .65, .66):
    c, i = rod(L, W, cm)
    print("rod, balance %.2f: MOI about 6 in %.0f oz-in2, effective mass there %.3f (free)" % (cm, (i + W * (c - 6 * IN) ** 2) / OZ / IN ** 2, meff(L, W, cm, 6.3)))
# liveliness parabola
best = min(((sum((p - k * (x - x0) ** 2 - v) ** 2 for x, v in BBCOR.items()), x0, p, k)
            for x0 in [5.8 + .02 * i for i in range(50)] for p in [.505 + .0005 * i for i in range(24)] for k in [.006 + .0001 * i for i in range(60)]))
_, x0, p, k = best
print("liveliness at 100 mph = %.4f - %.4f (inches from %.2f in off the tip)^2, worst miss %.4f" % (p, k, x0, max(abs(p - k * (x - x0) ** 2 - v) for x, v in BBCOR.items())))
# Game exit speeds: the measured bat's own effective mass (MOI about 6 in / arm squared, as BBCOR is defined), and a bat
# turning about a point `hub` in below the knob. Pitch speed 85 mph at the plate is assumed; the paper gives none.
fit = None
for hub in (0, -2, -4, 2, 4):
    for D in [.0002 + .0001 * i for i in range(20)]:
        for vb in [62 + .5 * i for i in range(30)]:
            e = []
            for x, want in EV.items():
                b = vb * (35.15 + hub - x) / (35.15 + hub - x0); vp = 85
                r = M_BALL * ((L - x * IN) - 6 * IN) ** 2 / (13328 * OZ * IN ** 2)
                q = (p - k * (x - x0) ** 2 - D * (vp + b - 100) - r) / (1 + r)
                e.append(q * vp + (1 + q) * b - want)
            s = sum(v * v for v in e)
            if fit is None or s < fit[0]:
                fit = (s, hub, D, vb, e)
print("exit speeds: hub %d in, drop %.4f per mph, bat %.1f mph, misses" % fit[1:4], [round(v, 1) for v in fit[4]])
# The same curve with the lab's DROP (fitted to MLB's published maximums, check-lab.js), bat speed free.
LAB_DROP = .00041
rows = []
for vb in [60 + .1 * i for i in range(200)]:
    e = []
    for x, want in EV.items():
        b = vb * (35.15 - x) / (35.15 - x0)
        r = M_BALL * ((L - x * IN) - 6 * IN) ** 2 / (13328 * OZ * IN ** 2)
        q = (p - k * (x - x0) ** 2 - LAB_DROP * (85 + b - 100) - r) / (1 + r)
        e.append(q * 85 + (1 + q) * b - want)
    rows.append((sum(v * v for v in e), vb, e))
_, vb, e = min(rows)
print("exit speeds at the lab's drop %.5f: bat %.1f mph, misses" % (LAB_DROP, vb), [round(v, 1) for v in e])
# Nathan's swing cases (collision-check.py), struck on the sweet spot of a 34 in, 32 oz bat: the liveliness each needs.
from importlib import import_module
cc = import_module("collision-check")


def moi6(length, mass, cm=.62):
    c, i = rod(length, mass, cm)
    return i + mass * (c - 6 * IN) ** 2


l, w = 34 * IN, 32 * OZ
I6 = 13328 * OZ * IN ** 2 * moi6(l, w) / moi6(L, W)
tip = x0 * 34 / 35.15
M = I6 / (l - (tip + 6) * IN) ** 2
print("34 in, 32 oz: MOI about 6 in %.0f oz-in2, effective mass at the sweet spot %.3f kg" % (I6 / OZ / IN ** 2, M))
pts = []
for c in cc.T[:3] + cc.T[4:]:
    lo, hi = 0., .5
    for _ in range(50):
        mid = (lo + hi) / 2
        if cc.coll(*c[1:4], 70, *c[4:6], mid, .3, M, mu=.55, Ib=3.2e-4)[0] < c[6]:
            lo = mid
        else:
            hi = mid
    r = M_BALL / M
    pts.append((c[1] + 70, lo * (1 + r) + r))
    print("%-18s closing %5.1f mph needs %.3f" % (c[0], *pts[-1]))
D = sum((p - y) * (x - 100) for x, y in pts) / sum((x - 100) ** 2 for x, y in pts)
print("line through the measured %.3f at 100 mph: drop %.5f per mph; misses" % (p, D), [round(p - D * (x - 100) - y, 3) for x, y in pts])
