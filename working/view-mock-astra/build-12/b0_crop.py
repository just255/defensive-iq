"""B0 step 4 helper (SHEET-12): crop one box from the committed shot and the base capture, scale both up 4x, and write
them side by side with a delta-over-8 mask to build-12/b0_crop_<tag>.png.
Usage (from J): python -B build-12/b0_crop.py <name.png> <left> <top> <right> <bottom> <tag>"""
import os
import sys

from PIL import Image, ImageChops

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCALE = 4
THRESHOLD = 8
name, box, tag = sys.argv[1], tuple(int(v) for v in sys.argv[2:6]), sys.argv[6]
a = Image.open(os.path.join(J, "build-12", "shots-before", name)).convert("RGB").crop(box)
b = Image.open(os.path.join(J, "build-12", "base-shots", name)).convert("RGB").crop(box)
mask = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > THRESHOLD else 0)
w, h = a.size
out = Image.new("RGB", (w * 3, h))
out.paste(a, (0, 0))
out.paste(b, (w, 0))
out.paste(mask.convert("RGB"), (2 * w, 0))
out = out.resize((w * 3 * SCALE, h * SCALE), Image.NEAREST)
out.save(os.path.join(J, "build-12", f"b0_crop_{tag}.png"))
print(f"{name} box {box} -> build-12/b0_crop_{tag}.png")
