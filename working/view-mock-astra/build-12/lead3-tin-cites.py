"""SHEET-12 lead 3: print every Tin League cite claim_check flags FILE NOT FOUND, from git at the pinned commit.

claim_check cannot see Tin's files (they are read with `git show <commit>:<path>`, R7), so each of its
FILE NOT FOUND flags on a Tin name is resolved here against the commit's own tree and printed line by line.
Usage: python -B lead3-tin-cites.py <claim_check output> <tin repo> <commit>
"""
import re
import subprocess
import sys

cc_out, repo, commit = sys.argv[1:4]
tree = subprocess.run(["git", "-C", repo, "ls-tree", "-r", "--name-only", commit],
                      capture_output=True, text=True, check=True).stdout.split("\n")
cite = re.compile(r"^sheet:(\d+)\s+(\S+?):(\d+)(?:-(\d+))?\s+FLAG FILE NOT FOUND")
unresolved = 0
for line in open(cc_out, encoding="utf8"):
    m = cite.match(line)
    if not m:
        continue
    plan_line, name, a, b = m.group(1), m.group(2), int(m.group(3)), int(m.group(4) or m.group(3))
    paths = [p for p in tree if p == name or p.endswith("/" + name)]
    if len(paths) != 1:
        unresolved += 1
        print(f"plan:{plan_line} {name}:{a}-{b} UNRESOLVED ({len(paths)} paths: {paths[:4]})")
        continue
    text = subprocess.run(["git", "-C", repo, "show", f"{commit}:{paths[0]}"],
                          capture_output=True, text=True, check=True, encoding="utf8").stdout.split("\n")
    print(f"plan:{plan_line} {paths[0]}:{a}-{b} (file has {len(text)} lines)")
    for n in range(a, b + 1):
        print(f"    {n}: {text[n - 1] if n <= len(text) else '<PAST END>'}")
print(f"unresolved {unresolved}")
