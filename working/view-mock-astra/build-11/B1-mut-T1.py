"""SHEET-11 T1 mutant (plan-11 7c): index-mutT1.html = index.html with swingAt judging at the raw tap."""
import hashlib
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC, DST = os.path.join(ROOT, "index.html"), os.path.join(ROOT, "index-mutT1.html")
OLD, NEW = b"judged = elapsedMs + CONTACT_POSE_MS", b"judged = elapsedMs"


def main():
    with open(SRC, "rb") as f:
        data = f.read()
    hits = data.count(OLD)
    print("mutant hits:", hits)
    if hits != 1:
        print("FAIL: want exactly 1 hit of %r" % OLD.decode())
        sys.exit(1)
    with open(DST, "wb") as f:
        f.write(data.replace(OLD, NEW))
    for path in (SRC, DST):
        with open(path, "rb") as f:
            print(hashlib.sha256(f.read()).hexdigest(), os.path.basename(path))


main()
