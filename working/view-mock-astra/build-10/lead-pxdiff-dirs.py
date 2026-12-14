"""Lead's pixel compare of two snapshot folders (SHEET-10 fix round): for each named PNG, changed pixel count, max
channel delta and the changed box, folder A against folder B.
Usage: python -B lead-pxdiff-dirs.py <dirA> <dirB> <name.png>..."""
import os
import sys

from PIL import Image, ImageChops

a_dir, b_dir, names = sys.argv[1], sys.argv[2], sys.argv[3:]
print(f"A {a_dir} vs B {b_dir}")
for name in names:
    a = Image.open(os.path.join(a_dir, name)).convert("RGBA")
    b = Image.open(os.path.join(b_dir, name)).convert("RGBA")
    d = ImageChops.difference(a, b)
    mask = d.convert("L").point(lambda v: 255 if v else 0)
    px = sum(1 for v in mask.getdata() if v)
    delta = max(hi for _, hi in d.getextrema())
    print(f"{name}: {px} px changed, max channel delta {delta}, box {mask.getbbox()}")
