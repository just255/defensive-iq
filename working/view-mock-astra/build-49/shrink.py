"""Shrinks the card photos for the mock: python build-49/shrink.py  (photo-*.jpg in, small-*.jpg out, 750 px wide)."""
import glob
from PIL import Image

for path in glob.glob("build-49/photo-*.jpg"):
    im = Image.open(path).convert("RGB")
    im.resize((750, round(750 * im.height / im.width)), Image.LANCZOS).save(
        path.replace("photo-", "small-"), quality=82, optimize=True)
