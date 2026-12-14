"""B4 step 4: for each named PNG, compare shots/<name> with build-10/<base>/<name> (base defaults to B4-shots-before;
pass `--base B4-shots-run1` as the first two arguments to compare against another snapshot).
Prints changed pixel count and max channel delta per file, then how many files it compared and skipped."""
import os
import sys

from PIL import Image, ImageChops

J = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
base = "B4-shots-before"
if args[:1] == ["--base"]:
    base, args = args[1], args[2:]
print(f"base build-10/{base} vs shots/")
compared = skipped = 0
for name in args:
    a_path = os.path.join(J, "build-10", base, name)
    b_path = os.path.join(J, "shots", name)
    if not (os.path.isfile(a_path) and os.path.isfile(b_path)):
        print(f"{name}: SKIP (missing file)")
        skipped += 1
        continue
    a = Image.open(a_path).convert("RGBA")
    b = Image.open(b_path).convert("RGBA")
    if a.size != b.size:
        print(f"{name}: SIZE {a.size} -> {b.size}")
        compared += 1
        continue
    diff = ImageChops.difference(a, b)
    changed = sum(1 for px in diff.getdata() if any(px))
    max_delta = max(hi for _, hi in diff.getextrema())
    print(f"{name}: {changed} px changed, max channel delta {max_delta}, size {a.size}")
    compared += 1
print(f"compared {compared}, skipped {skipped}")
