"""B0 step 4 (SHEET-12): per-pixel compare of build-12/shots-before/<name> (committed) with build-12/base-shots/<name>
(the UNCHANGED page's capture), in the style of build-10/B4-pxdiff.py. Per file: changed pixel count, max channel
delta, how many changed pixels exceed delta 1/8/32, and the bounding box of the changed region. Prints how many files
it compared and skipped. Usage (from J): python -B build-12/b0_pxdiff.py [--a <folder under J>] <name.png> ...
(`--a` replaces build-12/shots-before as the first side, e.g. `--a build-10/B4-shots-run1`)."""
import os
import sys

from PIL import Image, ImageChops

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
a_rel = "build-12/shots-before"
if args[:1] == ["--a"]:
    a_rel, args = args[1], args[2:]
A_DIR = os.path.join(J, a_rel)
B_DIR = os.path.join(J, "build-12", "base-shots")
print(f"{a_rel} vs build-12/base-shots")
compared = skipped = 0
for name in args:
    a_path, b_path = os.path.join(A_DIR, name), os.path.join(B_DIR, name)
    if not (os.path.isfile(a_path) and os.path.isfile(b_path)):
        print(f"{name}: SKIP (missing file)")
        skipped += 1
        continue
    a = Image.open(a_path).convert("RGBA")
    b = Image.open(b_path).convert("RGBA")
    compared += 1
    if a.size != b.size:
        print(f"{name}: SIZE {a.size} -> {b.size}")
        continue
    diff = ImageChops.difference(a, b)
    deltas = [max(px) for px in diff.getdata()]
    changed = sum(1 for d in deltas if d)
    over = {t: sum(1 for d in deltas if d > t) for t in (1, 8, 32)}
    max_delta = max(deltas)
    bbox = diff.getbbox(alpha_only=False)
    print(f"{name}: {changed} px changed, max channel delta {max_delta}, >1: {over[1]}, >8: {over[8]}, "
          f">32: {over[32]}, bbox {bbox}, size {a.size}")
print(f"compared {compared}, skipped {skipped}")
