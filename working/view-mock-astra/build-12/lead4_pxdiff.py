"""Lead 4: per-pixel compare of <dir A>/<name> with <dir B>/<name> (b0_pxdiff.py's measures: changed pixel count, max
channel delta, changed pixels over delta 1/8/32, bounding box), for any two capture folders.
Usage: python -B lead4_pxdiff.py <dir A> <dir B> <name.png> ...
"""
import os
import sys

from PIL import Image, ImageChops

a_dir, b_dir, names = sys.argv[1], sys.argv[2], sys.argv[3:]
print(a_dir, "vs", b_dir)
for name in names:
    a, b = (os.path.join(d, name) for d in (a_dir, b_dir))
    missing = [p for p in (a, b) if not os.path.exists(p)]
    if missing:
        print(name, "MISSING", missing)
        continue
    ia, ib = Image.open(a).convert("RGB"), Image.open(b).convert("RGB")
    if ia.size != ib.size:
        print(name, "SIZE", ia.size, ib.size)
        continue
    diff = ImageChops.difference(ia, ib)
    px = [max(p) for p in diff.getdata()]
    over = [sum(1 for d in px if d > t) for t in (0, 1, 8, 32)]
    print(name, "changed", over[0], "max", max(px), ">1", over[1], ">8", over[2], ">32", over[3], "bbox", diff.getbbox())
