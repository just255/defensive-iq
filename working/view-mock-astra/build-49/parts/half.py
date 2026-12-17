"""Astra's head with fewer facets, for the owner's question (2026-12-16): python -B half.py   out/head-half.png
Rows: as it stands; half the facets; a third of them with simple flat features. Edge collapse by quadric error, one half
of the head, the other mirrored; the seam stays on the middle."""
import heapq
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import view

head = json.load(open('out/parts.json'))['athlete']['pieces']['head']['surfaces']
tris_of = lambda s: [[tuple(np.round(s['points'][i], 6)) for i in (f[0], f[k], f[k + 1])] for f in s['faces'] for k in range(1, len(f) - 1)]
right = lambda tris: [t for t in tris if all(p[0] >= -1e-6 for p in t)]


def decimate(tris, target, locked=()):
    index, points, faces = {}, [], []
    for t in tris:
        faces.append([index.setdefault(p, len(index)) for p in t])
    points = np.array(list(index), float)
    faces = [f for f in faces if len(set(f)) == 3]
    mid = np.abs(points[:, 0]) < 1e-6
    lock = np.array([p in locked for p in index])
    q = np.zeros((len(points), 4, 4))
    edges = {}
    for f in faces:
        a, b, c = points[f]
        n = np.cross(b - a, c - a)
        area = np.linalg.norm(n)
        if area < 1e-14:
            continue
        n = n / area
        plane = np.append(n, -n @ a)
        for v in f:
            q[v] += np.outer(plane, plane) * area
        for i in range(3):
            e = tuple(sorted((f[i], f[(i + 1) % 3])))
            edges.setdefault(e, []).append(n)
    for (a, b), ns in edges.items():
        if len(ns) == 1 and not (mid[a] and mid[b]):
            d = points[b] - points[a]
            n = np.cross(d, ns[0])
            n = n / max(np.linalg.norm(n), 1e-12)
            plane = np.append(n, -n @ points[a])
            for v in (a, b):
                q[v] += np.outer(plane, plane) * 10 * (d @ d)
    alive = [True] * len(points)
    at = [set() for _ in points]
    for i, f in enumerate(faces):
        for v in f:
            at[v].add(i)
    stamp = [0] * len(points)
    live = set(range(len(faces)))

    def best(a, b):
        if lock[a] and lock[b]:
            return None
        both = q[a] + q[b]
        spots = [points[a]] if lock[a] else [points[b]] if lock[b] else [points[a], points[b], (points[a] + points[b]) / 2]
        if not (lock[a] or lock[b]):
            m = both[:3, :3] + np.eye(3) * 1e-9
            x = np.linalg.solve(m, -both[:3, 3] + 1e-9 * (points[a] + points[b]) / 2)
            if np.linalg.norm(x - (points[a] + points[b]) / 2) < np.linalg.norm(points[a] - points[b]):
                spots.append(x)
        if mid[a] != mid[b]:
            spots = [points[a] if mid[a] else points[b]]
        if mid[a] and mid[b]:
            spots = [np.array([0, s[1], s[2]]) for s in spots]
        costs = [np.append(s, 1) @ both @ np.append(s, 1) for s in spots]
        k = int(np.argmin(costs))
        return costs[k] + 1e-7 * np.linalg.norm(points[a] - points[b]) ** 2, spots[k]
    heap = []

    def push(a, b):
        got = best(a, b)
        if got:
            heapq.heappush(heap, (got[0], a, b, stamp[a], stamp[b], tuple(got[1])))
    for a, b in edges:
        push(a, b)
    while len(live) > target and heap:
        _, a, b, sa, sb, to = heapq.heappop(heap)
        if not (alive[a] and alive[b]) or stamp[a] != sa or stamp[b] != sb:
            continue
        to, flips = np.array(to), False
        for v, w in ((a, b), (b, a)):
            for i in at[v]:
                if w in faces[i]:
                    continue
                old = points[faces[i]]
                new = np.array([to if u == v else points[u] for u in faces[i]])
                n0, n1 = np.cross(old[1] - old[0], old[2] - old[0]), np.cross(new[1] - new[0], new[2] - new[0])
                if np.linalg.norm(n1) < 1e-9 or n0 @ n1 < .25 * np.linalg.norm(n0) * np.linalg.norm(n1):
                    flips = True
        ring = lambda v: {u for i in at[v] for u in faces[i]} - {v}
        if flips or len(ring(a) & ring(b)) > 2:
            continue
        points[a], q[a], lock[a], mid[a] = to, q[a] + q[b], lock[a] or lock[b], mid[a] or mid[b]
        alive[b] = False
        for i in list(at[b]):
            f = faces[i]
            if a in f:
                live.discard(i)
                for u in f:
                    at[u].discard(i)
            else:
                faces[i] = [a if u == b else u for u in f]
                at[a].add(i)
        stamp[a] += 1
        for u in ring(a):
            push(*sorted((a, u)))
    return [[tuple(points[v]) for v in faces[i]] for i in live]


def both(tris):
    return tris + [[(-p[0], p[1], p[2]) for p in reversed(t)] for t in tris]


def front(tris, x, y):
    """How far forward the surface is at x, y."""
    z = -9
    for a, b, c in np.array(tris):
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-12:
            continue
        u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d
        v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d
        if u >= 0 and v >= 0 and u + v <= 1:
            z = max(z, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]))
    return z


def mark(tris, outline, lift=.0035):
    """A flat mark on the face: `outline` [x, y] around, laid on the surface in small pieces."""
    ring, center, steps = np.array(outline), np.mean(outline, 0), 4
    out = []
    lay = lambda p: (p[0], p[1], front(tris, *p) + lift)
    for i in range(len(ring)):
        a, b = ring[i], ring[(i + 1) % len(ring)]
        for s in range(steps):
            a0, a1 = center + (a - center) * s / steps, center + (a - center) * (s + 1) / steps
            b0, b1 = center + (b - center) * s / steps, center + (b - center) * (s + 1) / steps
            out += [[lay(a0), lay(a1), lay(b1)], [lay(a0), lay(b1), lay(b0)]]
    out = [t for t in out if len(set(t)) == 3]
    return [t if np.cross(np.subtract(t[1], t[0]), np.subtract(t[2], t[0]))[2] > 0 else t[::-1] for t in out]


def picture(groups):
    tris = np.array([t for _, ts in groups for t in ts])
    colors = np.array([[(view.PALETTE[c] >> s) & 255 for s in (16, 8, 0)] for c, ts in groups for _ in ts], float)
    lo, hi = tris.min((0, 1)), tris.max((0, 1))
    return [view.draw(tris, colors, yaw, (lo + hi) / 2, 1.12 * float((hi - lo).max())) for yaw in (-20, -65, -110)]


skin, ear, *rest = head
now = [(s['color'], tris_of(s)) for s in head]
half_skin, half_ear = right(tris_of(skin)), right(tris_of(ear))
edge_points = {p for s in rest for t in tris_of(s) for p in t}
less = [('skin', both(decimate(half_skin, len(half_skin) // 2, edge_points))), ('skin', both(decimate(half_ear, len(half_ear) // 2)))] + [(s['color'], tris_of(s)) for s in rest]
whole = half_skin + [t for s in rest for t in right(tris_of(s))]
plain = both(decimate(whole, len(whole) // 4))
x0, y0, z0 = np.array([p for t in half_skin for p in t]).min(0)
x1, y1, z1 = np.array([p for t in half_skin for p in t]).max(0)
W, H = x1, y1 - y0
spot = lambda pts: [(x * W, y0 + y * H) for x, y in pts]
eye = [(.40 + .10 * np.cos(a), .525 + .026 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)]
brow = [(.25, .585), (.56, .592), (.57, .615), (.26, .612)]
lip = [(-.21, .252), (.21, .252), (.21, .268), (-.21, .268)]
flip = lambda pts: [(-x, y) for x, y in reversed(pts)]
marks = [('navy', mark(plain, spot(eye)) + mark(plain, spot(flip(eye)))), ('hair', mark(plain, spot(brow)) + mark(plain, spot(flip(brow)))), ('shadow', mark(plain, spot(lip)))]
simple = [('skin', plain), ('skin', both(decimate(half_ear, len(half_ear) // 3)))] + marks
S = view.SIZE
sheet = Image.new('RGB', (S * 3, S * 3), (20, 30, 40))
font = ImageFont.truetype('arialbd.ttf', 24)
for j, (title, groups) in enumerate((('Now', now), ('Half the facets', less), ('A quarter of the facets, simple features', simple))):
    n = sum(len(t) for _, t in groups if _ in ('skin',)) if title else 0
    for i, im in enumerate(picture(groups)):
        sheet.paste(im, (i * S, j * S))
    ImageDraw.Draw(sheet).text((14, j * S + 12), f'{title} ({n} on the skin)', fill='white', font=font)
sheet.save('out/head-half.png')
print('out/head-half.png')
