"""SHEET-15 shot judging aid: for each name, one PNG with the snapshot (left), the base capture when there is one
(middle) and the after capture (right), scaled to half size, written to <out dir>/pair-<name>.png.

Run from J: python -B build-15/lead15_pairs.py <out dir> <name.png> [...]
"""
import os
import sys

from PIL import Image

SOURCES = ["build-15/shots-snapshot", "build-15/shots-base", "build-15/shots-after"]


def pair(out_dir, name):
    imgs = [Image.open(os.path.join(d, name)).convert("RGB") for d in SOURCES if os.path.exists(os.path.join(d, name))]
    w, h = imgs[0].size
    sheet = Image.new("RGB", (w * len(imgs) // 2, h // 2), "white")
    for i, im in enumerate(imgs):
        sheet.paste(im.resize((w // 2, h // 2)), (i * w // 2, 0))
    path = os.path.join(out_dir, "pair-" + name)
    sheet.save(path)
    print(f"{path}: {len(imgs)} panels")


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    for n in sys.argv[2:]:
        pair(sys.argv[1], n)
