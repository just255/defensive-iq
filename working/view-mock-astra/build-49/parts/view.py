"""Draws the parts export.mjs wrote, so their maker can look at them. Run in this folder:
  python -B view.py piece upper_arm.L [more pieces]   out/piece.png: the pieces alone, front, side and back, over player 24's
  python -B view.py player batter|pitcher [body]      out/player.png: the whole player, standing, front, side and back
  python -B view.py pose batter|pitcher [body]        out/pose.png: the joints bent as in a stance, a swing, a throw and a run
Flat shading, one color per face, the game's own palette; faces seen from behind are drawn magenta, so a hole shows."""
import json
import math
import sys

import numpy as np
from PIL import Image

PALETTE = {'cloth': 0xfff2d5, 'ivory': 0xfffbeb, 'trim': 0x0c4547, 'green': 0x25867c, 'navy': 0x132439, 'oxblood': 0x772c36, 'red': 0xb3413c,
           'gold': 0xf1b75b, 'shoe': 0x172630, 'hair': 0x322529, 'skin': 0xe59a65, 'shadow': 0x9c5134, 'leather': 0xa05428, 'rawhide': 0xd48643,
           'web': 0x542b20, 'lid': 0x192c43, 'wood': 0xc98d4b, 'steel': 0x6b7278, 'eye': 0xf6ece0, 'iris': 0x5a3420, 'pupil': 0x1c1412}
SWAPPED = ('head', 'eyes')  # a player wears one piece of each of these slots: the one named after `with`, else the first
SIZE, LIGHT = 460, np.array([.45, .7, .55]) / np.linalg.norm([.45, .7, .55])
REFS = {'hair': 'head', 'neck': 'head', 'belt': 'pelvis', 'shoe': 'foot', 'sock': 'shin', 'glove': 'hand', 'cap': 'cap', 'helmet': 'helmet'}


def turn(axis, deg):
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    return {'x': np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), 'y': np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), 'z': np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[axis]


def placed(player, pose):
    """joint -> (rotation, position) with `pose` joint -> [(axis, degrees), ...] applied down the chain."""
    done = {}

    def of(j):
        if j in done:
            return done[j]
        at, up = np.array(player['joints'][j]), player['parent'][j]
        r = np.eye(3)
        for axis, deg in pose.get(j, []):
            r = r @ turn(axis, deg)
        if up is None:
            done[j] = (r, at)
        else:
            pr, pp = of(up)
            done[j] = (pr @ r, pp + pr @ (at - np.array(player['joints'][up])))
        return done[j]
    for j in player['joints']:
        of(j)
    return done


def triangles(player, names, pose):
    where = placed(player, pose)
    tris, colors = [], []
    for n in names:
        p = player['pieces'][n]
        r, pos = where[p['joint']]
        base = np.array(player['joints'][p['joint']])
        for s in p['surfaces']:
            pts = (np.array(s['points'], float) - base) @ r.T + pos
            c = PALETTE.get(s['color'], 0xff00ff)
            for f in s['faces']:
                for i in range(1, len(f) - 1):
                    tris.append(pts[[f[0], f[i], f[i + 1]]])
                    colors.append([(c >> 16) & 255, (c >> 8) & 255, c & 255])
    return np.array(tris), np.array(colors, float)


def draw(tris, colors, yaw, center, span):
    view = turn('x', 8) @ turn('y', yaw)
    img = np.full((SIZE, SIZE, 3), (92, 110, 128), np.uint8)
    depth = np.full((SIZE, SIZE), -1e9)
    normal = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    size = np.linalg.norm(normal, axis=1, keepdims=True)
    normal = normal / np.maximum(size, 1e-12)
    cam = (tris - center) @ view.T
    facing = (normal @ view.T)[:, 2]
    px = SIZE / 2 + cam[..., 0] / span * SIZE
    py = SIZE / 2 - cam[..., 1] / span * SIZE
    for k in range(len(tris)):
        x, y, z = px[k], py[k], cam[k, :, 2]
        x0, x1, y0, y1 = max(0, int(x.min())), min(SIZE - 1, int(x.max()) + 1), max(0, int(y.min())), min(SIZE - 1, int(y.max()) + 1)
        area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        if x0 > x1 or y0 > y1 or abs(area) < 1e-9:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        w1 = ((gx - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (gy - y[0])) / area
        w2 = ((x[1] - x[0]) * (gy - y[0]) - (gx - x[0]) * (y[1] - y[0])) / area
        zz = z[0] + w1 * (z[1] - z[0]) + w2 * (z[2] - z[0])
        hit = (w1 >= 0) & (w2 >= 0) & (w1 + w2 <= 1) & (zz > depth[y0:y1 + 1, x0:x1 + 1])
        shade = .42 + .58 * max(0, float(normal[k] @ LIGHT))
        img[y0:y1 + 1, x0:x1 + 1][hit] = np.clip(colors[k] * shade, 0, 255) if facing[k] > 0 else (255, 0, 255)
        depth[y0:y1 + 1, x0:x1 + 1][hit] = zz[hit]
    return Image.fromarray(img)


def row(player, names, pose, span=None, yaws=(-20, -110, -200)):
    tris, colors = triangles(player, names, pose)
    lo, hi = tris.min((0, 1)), tris.max((0, 1))
    return [draw(tris, colors, yaw, (lo + hi) / 2, span or 1.12 * float((hi - lo).max())) for yaw in yaws]


def sheet(rows, path):
    out = Image.new('RGB', (SIZE * max(map(len, rows)), SIZE * len(rows)), (20, 30, 40))
    for j, r in enumerate(rows):
        for i, im in enumerate(r):
            out.paste(im.resize((SIZE, SIZE)), (i * SIZE, j * SIZE))
    out.save(path)
    print(path)


def mirror(pose):
    return {j.replace('.L', '.x').replace('.R', '.L').replace('.x', '.R'): [(a, d if a == 'x' else -d) for a, d in v] for j, v in pose.items()}


STANCE = {'pelvis': [('y', 20)], 'spine': [('x', 14)], 'chest': [('x', 10)], 'head': [('y', 55)], 'shoulder.L': [('x', -70), ('z', 35)], 'elbow.L': [('x', -105)], 'shoulder.R': [('x', -50), ('z', -50)], 'elbow.R': [('x', -125)],
          'hip.L': [('x', -38), ('z', 14)], 'knee.L': [('x', 48)], 'ankle.L': [('x', -12)], 'hip.R': [('x', -38), ('z', -14)], 'knee.R': [('x', 48)], 'ankle.R': [('x', -12)]}
SWING = {'pelvis': [('y', 60)], 'spine': [('y', 20), ('x', -6)], 'chest': [('y', 25)], 'head': [('y', -60)], 'shoulder.L': [('x', -85), ('z', 10)], 'elbow.L': [('x', -15)], 'shoulder.R': [('x', -70), ('z', -5)], 'elbow.R': [('x', -50)],
         'hip.L': [('x', -15), ('z', 25)], 'knee.L': [('x', 8)], 'hip.R': [('x', 15), ('z', -20)], 'knee.R': [('x', 75)], 'ankle.R': [('x', 35)]}
THROW = {'pelvis': [('x', 20)], 'spine': [('x', 15), ('z', 12)], 'chest': [('x', 10), ('z', 12)], 'neck': [('x', -20)], 'shoulder.R': [('z', -120), ('x', -35)], 'elbow.R': [('x', -80)], 'shoulder.L': [('x', -40), ('z', 25)], 'elbow.L': [('x', -120)],
         'hip.L': [('x', -85)], 'knee.L': [('x', 45)], 'hip.R': [('x', 35)], 'knee.R': [('x', 60)], 'ankle.R': [('x', 40)]}
RUN = {'spine': [('x', 12)], 'shoulder.L': [('x', 50)], 'elbow.L': [('x', -95)], 'shoulder.R': [('x', -55)], 'elbow.R': [('x', -95)], 'hip.L': [('x', -95)], 'knee.L': [('x', 110)], 'hip.R': [('x', 25)], 'knee.R': [('x', 25)], 'ankle.R': [('x', 25)]}

if __name__ == '__main__':
    what, rest = sys.argv[1], [a for a in sys.argv[2:] if a != 'with']
    chosen = rest  # the names after `with`
    if 'with' in sys.argv:
        rest = sys.argv[2:sys.argv.index('with')]
    data = json.load(open('out/parts.json'))
    if what == 'piece':
        player = data['athlete']
        rows = [row(player, rest, {})]
        base = rest[0].split('.')[0]
        ref = next((v for k, v in REFS.items() if k in base), base)
        for tail in ('', '_L'):
            try:
                rows.append([Image.open(f'ref/{ref}{tail}-{v}.png').convert('RGB') for v in ('front', 'side', 'back')])
                break
            except FileNotFoundError:
                pass
        sheet(rows, 'out/piece.png')
    else:
        player = data[rest[1] if len(rest) > 1 else 'athlete']
        names = [n for n, p in player['pieces'].items() if p['group'] in ('both', rest[0])]
        for slot in SWAPPED:
            same = [n for n in names if player['pieces'][n]['slot'] == slot]
            worn = [n for n in same if n in chosen] or same[:1]
            names = [n for n in names if n not in same or n in worn]
        if what == 'player':
            sheet([row(player, names, {}, 2.0)], 'out/player.png')
        else:
            sheet([row(player, names, p, 2.1) for p in (STANCE, SWING, THROW, RUN)], 'out/pose.png')
