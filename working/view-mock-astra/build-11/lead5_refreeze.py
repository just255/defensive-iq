"""SHEET-11 lead 5, orchestrator ruling 2a: re-freeze the *-pre11 scratch copies from main's commit (the new base,
SHEET-12's 76c6ecf) with `git show <commit>:<path>`, so section 7a's base run is the page and harness without
SHEET-11. Overwrites only the scratch copies B1 step 0 made (B1_freeze.py), with the same two contact-probe swaps,
each asserted to hit once. Logs every sha256 (old copy, blob, new copy) to build-11/lead5-refreeze.txt.

Run: python -B build-11/lead5_refreeze.py <commit>
"""
import hashlib
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG = os.path.join(ROOT, "build-11", "lead5-refreeze.txt")
# The page's folder inside the repo, for `git show <commit>:<folder>/<name>`.
REPO_DIR = subprocess.run(["git", "rev-parse", "--show-prefix"], cwd=ROOT, capture_output=True, text=True,
                          check=True).stdout.strip()
BYTE_COPIES = (("index.html", "index-pre11.html"), ("shoot.mjs", "shoot-pre11.mjs"))
PROBE = ("contact-probe.mjs", "contact-probe-pre11.mjs")
PROBE_SWAPS = (
    (b"readFileSync('shoot.mjs'", b"readFileSync('shoot-pre11.mjs'"),
    (b"readFileSync('index.html'", b"readFileSync('index-pre11.html'"),
)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(commit, name):
    return subprocess.run(["git", "show", "%s:%s%s" % (commit, REPO_DIR, name)], cwd=ROOT, capture_output=True,
                          check=True).stdout


def replace_copy(name, data, lines):
    path = os.path.join(ROOT, name)
    if not os.path.exists(path):
        sys.exit("STOP: %s does not exist; B1 step 0 made it, so this is not a re-freeze" % name)
    with open(path, "rb") as f:
        lines.append("old %s %s" % (name, sha(f.read())))
    if b"\r\n" in data:
        sys.exit("STOP: the blob for %s holds CRLF" % name)
    with open(path, "wb") as f:
        f.write(data)
    with open(path, "rb") as f:
        got = sha(f.read())
    lines.append("new %s %s equal-to-written=%s" % (name, got, got == sha(data)))
    if got != sha(data):
        sys.exit("STOP: %s differs from what was written" % name)


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: lead5_refreeze.py <commit>")
    commit = sys.argv[1]
    lines = ["re-freeze from %s (folder %s)" % (commit, REPO_DIR)]
    for src, dst in BYTE_COPIES:
        data = blob(commit, src)
        lines.append("blob %s:%s %s" % (commit, src, sha(data)))
        replace_copy(dst, data, lines)
    data = blob(commit, PROBE[0])
    lines.append("blob %s:%s %s" % (commit, PROBE[0], sha(data)))
    for old, new in PROBE_SWAPS:
        hits = data.count(old)
        lines.append("swap %r hits=%d" % (old.decode(), hits))
        if hits != 1:
            sys.exit("STOP: %r hits %d, want 1" % (old.decode(), hits))
        data = data.replace(old, new)
    replace_copy(PROBE[1], data, lines)
    with open(LOG, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))


main()
