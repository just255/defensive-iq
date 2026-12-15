"""Crop boxes out of a capture and scale them up, side by side, to look at the outfielders. Args: src out x0,y0,x1,y1 ..."""
import sys

from PIL import Image

src, out, boxes = sys.argv[1], sys.argv[2], [tuple(int(v) for v in b.split(",")) for b in sys.argv[3:]]
img = Image.open(src).convert("RGB")
scale = 6
crops = [img.crop(b).resize(((b[2] - b[0]) * scale, (b[3] - b[1]) * scale), Image.NEAREST) for b in boxes]
sheet = Image.new("RGB", (sum(c.width for c in crops) + 10 * (len(crops) - 1), max(c.height for c in crops)), "white")
x = 0
for c in crops:
    sheet.paste(c, (x, 0))
    x += c.width + 10
sheet.save(out)
print(out, sheet.size)
