"""SHEET-11 B1 step 10: diff capture, CRLF counts, line lengths, index.html greps (no node)."""
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROOT, "build-11")
EDITED = ("index.html", "shoot.mjs", "contact-probe.mjs")
NEW = ("tap-timing-proof.mjs", "index-pre11.html", "shoot-pre11.mjs", "contact-probe-pre11.mjs", "index-mutT1.html",
       "build-11/B1_freeze.py", "build-11/B1-mut-T1.py", "build-11/B1_checks.py")
WHOLE_NEW = ("tap-timing-proof.mjs", "build-11/B1_freeze.py", "build-11/B1-mut-T1.py", "build-11/B1_checks.py")
MAX = 120
GREPS = ("contact.t_contact", "tapMs", "CONTACT_POSE_MS", "fieldOfBearing")


def git(*args):
    r = subprocess.run(("git",) + args, cwd=ROOT, capture_output=True)
    return r.stdout.decode("utf-8", "replace").replace("\r\n", "\n")


def main():
    bad = 0
    stat = git("diff", "--stat")
    diff = git("diff", "-U0", "--", *EDITED)
    with open(os.path.join(B, "B1-diff.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write(stat + "\n" + diff)
    out = ["diff --stat files: %d" % stat.count("|")]
    for name in EDITED + NEW:
        with open(os.path.join(ROOT, name), "rb") as f:
            n = f.read().count(b"\r\n")
        out.append("crlf %s %d" % (name, n))
        bad += n != 0
    plus = [l[1:] for l in diff.split("\n") if l.startswith("+") and not l.startswith("+++")]
    long_plus = [l for l in plus if len(l) >= MAX]
    out.append("diff + lines %d, >=%d chars: %d" % (len(plus), MAX, len(long_plus)))
    out += ["  long: %d %s" % (len(l), l[:60]) for l in long_plus]
    bad += len(long_plus)
    if not plus:
        out.append("FAIL: no + lines in the diff")
        bad += 1
    for name in WHOLE_NEW:
        with open(os.path.join(ROOT, name), encoding="utf-8") as f:
            lines = f.read().split("\n")
        longs = [i + 1 for i, l in enumerate(lines) if len(l) >= MAX]
        out.append("new %s lines %d, >=%d chars: %s" % (name, len(lines), MAX, longs or 0))
        bad += len(longs)
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        page = f.read().split("\n")
    for word in GREPS:
        hits = [(i + 1, l.strip()) for i, l in enumerate(page) if word in l]
        out.append("grep index.html %r: %d hits" % (word, len(hits)))
        out += ["  %d: %s" % (n, l[:100]) for n, l in hits]
    out.append("B1_checks bad=%d" % bad)
    with open(os.path.join(B, "B1-progress.txt"), "a", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(out) + "\n")
    print("\n".join(out))
    sys.exit(1 if bad else 0)


main()
