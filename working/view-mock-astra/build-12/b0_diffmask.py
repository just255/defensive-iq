"""B0 step 4 helper (SHEET-12): for each named shot, write build-12/b0_mask_<name> - the base capture side by side with
the committed one and a mask of the pixels whose max channel delta is over 8 (red) - and print the bounding box of
those pixels and how many 40 px grid cells they fall in. Usage (from J): python -B build-12/b0_diffmask.py <name.png> ..."""
import os
import sys

from PIL import Image, ImageChops

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THRESHOLD = 8
CELL = 40
for name in sys.argv[1:]:
    a = Image.open(os.path.join(J, "build-12", "shots-before", name)).convert("RGB")
    b = Image.open(os.path.join(J, "build-12", "base-shots", name)).convert("RGB")
    diff = ImageChops.difference(a, b)
    mask = Image.new("RGB", a.size, (0, 0, 0))
    px = mask.load()
    cells = set()
    hot = 0
    w, h = a.size
    for i, d in enumerate(diff.getdata()):
        if max(d) > THRESHOLD:
            x, y = i % w, i // w
            px[x, y] = (255, 0, 0)
            cells.add((x // CELL, y // CELL))
            hot += 1
    out = Image.new("RGB", (w * 3, h))
    out.paste(a, (0, 0))
    out.paste(b, (w, 0))
    out.paste(mask, (2 * w, 0))
    out = out.resize((w * 3 // 2, h // 2))
    out.save(os.path.join(J, "build-12", "b0_mask_" + name))
    print(f"{name}: {hot} px over delta {THRESHOLD}, bbox {mask.getbbox()}, in {len(cells)} cells of {CELL} px: "
          f"{sorted(cells)[:12]}")
