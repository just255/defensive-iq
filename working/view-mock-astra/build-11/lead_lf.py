"""Converts the worktree's CRLF checkout (core.autocrlf=true; the main tree's working copies are LF) of the page and
check sources in working/view-mock-astra/ (top level: *.html, *.mjs, *.js) to LF, so the node checks' LF regexes
(tl-blocks.mjs loadTL `<script id="...">\\n`) read them as they do in the main tree. Git's index is LF already
(`git ls-files --eol`: i/lf w/crlf), so git sees no change. Logs each file's sha256 before and after.
Run: python -B build-11/lead_lf.py
"""
import glob
import hashlib
import os

folder = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
log = []
for pattern in ("*.html", "*.mjs", "*.js"):
    for path in sorted(glob.glob(os.path.join(folder, pattern))):
        data = open(path, "rb").read()
        if b"\r\n" not in data:
            continue
        new = data.replace(b"\r\n", b"\n")
        if b"\r" in new:
            raise SystemExit(f"lone CR left in {path}; not converted")
        open(path, "wb").write(new)
        log.append(f"{os.path.basename(path)} {hashlib.sha256(data).hexdigest()[:12]} -> {hashlib.sha256(new).hexdigest()[:12]}")
out = os.path.join(folder, "build-11", "lead-lf.txt")
open(out, "w", encoding="utf-8", newline="\n").write("\n".join(log) + "\n")
print(len(log), "files converted; log", out)
