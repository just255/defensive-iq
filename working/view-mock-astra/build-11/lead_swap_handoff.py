# Replaces the "## Progress (handoff)" section (to the end of the file) of a job sheet with a new text file.
# Usage: python -B lead_swap_handoff.py <sheet.md> <new section file>
import sys

p, new = sys.argv[1], open(sys.argv[2], encoding="utf-8").read()
t = open(p, encoding="utf-8").read()
head = "## Progress (handoff)"
assert t.count(head) == 1, t.count(head)
t = t[:t.index(head)] + new.rstrip("\n") + "\n"
open(p, "w", encoding="utf-8", newline="\n").write(t)
print("ok")
