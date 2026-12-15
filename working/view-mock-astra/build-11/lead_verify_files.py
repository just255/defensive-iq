# Lead check of a delivery: per file, CRLF bytes, sha256, and lines of 120+ characters that are NEW against a base
# copy (git HEAD text, or a frozen copy). Usage: python -B lead_verify_files.py <file>[=<base file>] ...
import hashlib
import subprocess
import sys

for arg in sys.argv[1:]:
    path, _, base = arg.partition("=")
    data = open(path, "rb").read()
    if base:
        old = open(base, "rb").read().decode("utf-8").replace("\r\n", "\n").split("\n")
    else:
        r = subprocess.run(["git", "show", "HEAD:./" + path], capture_output=True)
        old = r.stdout.decode("utf-8").replace("\r\n", "\n").split("\n") if r.returncode == 0 else []
    olds = set(old)
    long_new = [(i + 1, len(l)) for i, l in enumerate(data.decode("utf-8").split("\n")) if len(l) >= 120 and l not in olds]
    print(path, "crlf", data.count(b"\r\n"), "sha", hashlib.sha256(data).hexdigest()[:16], "new long lines", long_new)
