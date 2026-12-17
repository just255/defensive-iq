"""Halves the facets of out/sculpt.json and draws it: python -B ../parts-run-1/bake.py [half's triangles]   out/head-mine.png, out/baked.json"""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, '.')
import view
src = open('half.py', encoding='utf8').read().split("skin, ear, *rest = head")[0]
exec(compile(src, 'half.py', 'exec'))
doc = json.load(open('out/sculpt.json'))
scale = np.array(doc['scale'])
for s in doc['surfaces']:
    s['points'] = [list(np.array(p) * scale) for p in s['points']]
skin, ear, *rest = doc['surfaces']
half_skin, half_ear = right(tris_of(skin)), right(tris_of(ear))
keep = {p for s in rest for t in tris_of(s) for p in t}
nose = [[0,.455,.478],[.179,.458,.397],[.072,.455,.466],[.085,.512,.428],[0,.366,.552],[.088,.36,.528],[0,.334,.538],[.082,.329,.51],[.215,.35,.424],[0,.311,.447],[.231,.327,.414],[0,.51,.437],[.176,.502,.392],[.216,.55,.431],[0,.565,.424],[.18,.570,.421],[.216,.566,.423],[.166,.177,.394],[.335,.186,.355],[.103,.314,.443]]
keep |= {tuple(np.round(np.array(p) * scale, 6)) for p in nose}
n = int(sys.argv[1]) if len(sys.argv) > 1 else 125
small = decimate(half_skin, n, keep)
ears = decimate(half_ear, 22)
groups = [('skin', both(small)), ('skin', both(ears))] + [(s['color'], tris_of(s)) for s in rest]
count = len(small) * 2 + len(ears) * 2
json.dump({'skin': small, 'ear': ears, 'scale': list(scale), 'rest': {s['color']: right(tris_of(s)) for s in rest}}, open('out/baked.json', 'w'))
S = view.SIZE
tris = np.array([t for _, ts in groups for t in ts]); colors = np.array([[(view.PALETTE[c] >> k) & 255 for k in (16, 8, 0)] for c, ts in groups for _ in ts], float)
lo, hi = tris.min((0, 1)), tris.max((0, 1))
sheet = Image.new('RGB', (S * 4, S))
for i, yaw in enumerate((0, -20, -65, -110)):
    sheet.paste(view.draw(tris, colors, yaw, (lo + hi) / 2, 1.12 * float((hi - lo).max())), (i * S, 0))
ImageDraw.Draw(sheet).text((14, 12), f'{count} facets', fill='white', font=ImageFont.truetype('arialbd.ttf', 24))
sheet.save('out/head-mine.png'); print(count, len(tris))
