"""SHEET-11 lead 5: side-by-side of one shot, base (left) and after (right), with the changed pixels (delta > 5)
marked red on a third panel, scaled to half size. Usage: python -B build-11/lead5_pair.py <dirA> <dirB> <name.png> <out.png>
"""
import sys

from PIL import Image, ImageChops

a_dir, b_dir, name, out = sys.argv[1:5]
a = Image.open("%s/%s" % (a_dir, name)).convert("RGB")
b = Image.open("%s/%s" % (b_dir, name)).convert("RGB")
# Delta 5 and under is the render noise both runs show on unchanged shots (build-11/c5/pxdiff-after-vs-pre11.txt).
NOISE = 5
mask = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > NOISE else 0)
marked = b.copy()
marked.paste((255, 0, 0), mask=mask)
w, h = a.size
sheet = Image.new("RGB", (3 * w, h), "white")
for i, im in enumerate((a, b, marked)):
    sheet.paste(im, (i * w, 0))
sheet.resize((3 * w // 2, h // 2)).save(out)
print(out, "changed above noise:", sum(1 for v in mask.getdata() if v), "box", mask.getbbox())
