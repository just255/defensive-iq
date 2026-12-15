"""Compare two shot folders: per PNG, changed pixel count, max channel delta and the changed box."""
import os
import sys

import numpy as np
from PIL import Image

# A channel delta above this is a real drawing change, not the capped launch's wash (B4 saw wash at max delta 5).
BIG_DELTA = 40


def compare(a_dir, b_dir):
    names = sorted(n for n in os.listdir(a_dir) if n.endswith(".png"))
    changed = 0
    for n in names:
        pb = os.path.join(b_dir, n)
        if not os.path.exists(pb):
            print(f"{n}: missing in {b_dir}")
            continue
        a = np.asarray(Image.open(os.path.join(a_dir, n)).convert("RGB")).astype(int)
        b = np.asarray(Image.open(pb).convert("RGB")).astype(int)
        if a.shape != b.shape:
            print(f"{n}: size {a.shape} vs {b.shape}")
            changed += 1
            continue
        d = np.abs(a - b).max(axis=2)
        mask = d > 0
        if mask.any():
            ys, xs = np.nonzero(mask)
            changed += 1
            line = f"{n}: {int(mask.sum())} px, max {int(d.max())}, box x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}"
            big = d > BIG_DELTA
            if big.any():
                ys, xs = np.nonzero(big)
                line += f"; >{BIG_DELTA}: {int(big.sum())} px, box x {xs.min()}-{xs.max()} y {ys.min()}-{ys.max()}"
            print(line)
    print(f"compared {len(names)}, changed {changed}")


if __name__ == "__main__":
    compare(sys.argv[1], sys.argv[2])
