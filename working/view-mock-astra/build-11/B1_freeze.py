"""SHEET-11 B1 step 0: freeze the unchanged page and harness before any edit (plan 7a)."""
import hashlib
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROGRESS = os.path.join(ROOT, "build-11", "B1-progress.txt")
BYTE_COPIES = (("index.html", "index-pre11.html"), ("shoot.mjs", "shoot-pre11.mjs"))
PROBE = ("contact-probe.mjs", "contact-probe-pre11.mjs")
PROBE_SWAPS = (
    (b"readFileSync('shoot.mjs'", b"readFileSync('shoot-pre11.mjs'"),
    (b"readFileSync('index.html'", b"readFileSync('index-pre11.html'"),
)


def sha(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def read(name):
    with open(os.path.join(ROOT, name), "rb") as f:
        return f.read()


def write_new(name, data):
    path = os.path.join(ROOT, name)
    if os.path.exists(path):
        sys.exit("STOP: %s already exists" % name)
    with open(path, "wb") as f:
        f.write(data)


def main():
    lines = []
    for src, dst in BYTE_COPIES:
        write_new(dst, read(src))
        a, b = sha(os.path.join(ROOT, src)), sha(os.path.join(ROOT, dst))
        lines.append("freeze %s %s -> %s %s equal=%s" % (src, a, dst, b, a == b))
        if a != b:
            sys.exit("STOP: copy differs: " + dst)
    data = read(PROBE[0])
    for old, new in PROBE_SWAPS:
        hits = data.count(old)
        lines.append("freeze swap %r hits=%d" % (old.decode(), hits))
        if hits != 1:
            sys.exit("STOP: %r hits %d, want 1" % (old.decode(), hits))
        data = data.replace(old, new)
    write_new(PROBE[1], data)
    lines.append("freeze %s %s -> %s %s" % (PROBE[0], sha(os.path.join(ROOT, PROBE[0])),
                                          PROBE[1], sha(os.path.join(ROOT, PROBE[1]))))
    with open(PROGRESS, "a", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))


main()
