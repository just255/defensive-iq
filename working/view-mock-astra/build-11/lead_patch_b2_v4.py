# Plan v4 edits to sheet-B2a.md and sheet-B2b.md. Usage: python -B lead_patch_b2_v4.py <build-11 folder>
import os
import sys

d = sys.argv[1]


def patch(name, edits):
    p = os.path.join(d, name)
    t = open(p, encoding="utf-8").read()
    for a, b in edits:
        n = t.count(a)
        if n != 1:
            sys.exit("%s: hits %d: %r" % (name, n, a[:70]))
        t = t.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(t)


def swap_step(name, start, end, new_file):
    p = os.path.join(d, name)
    lines = open(p, encoding="utf-8").read().split("\n")
    s = [i for i, l in enumerate(lines) if l.startswith(start)]
    e = [i for i, l in enumerate(lines) if l.startswith(end)]
    assert len(s) == 1 and len(e) == 1 and s[0] < e[0], (s, e)
    new = open(os.path.join(d, new_file), encoding="utf-8").read().rstrip("\n").split("\n")
    open(p, "w", encoding="utf-8", newline="\n").write("\n".join(lines[:s[0]] + new + lines[e[0]:]))


patch("sheet-B2a.md", [
    ("and plan `build-11/plan-11.md` (v2):", "and plan `build-11/plan-11.md` (v4):"),
    ("`build-11/stats-expected.json`, `build-11/lead-proto-pagedecl.mjs` (the lead's prototype of `pageDecl`).",
     "`build-11/stats-expected.json`, `build-11/lead-proto-pagedecl.mjs` (the lead's prototype of `pageDecl` and of\n"
     "S1's page reads), `build-11/lead-proto-blocked.mjs` (the blocked-storage prototype)."),
])
swap_step("sheet-B2a.md", "6. `stats-check.mjs` S0-S3", "7. `build-11/stats-mutants.py`", "lead_b2a_step6_v4.txt")
patch("sheet-B2b.md", [
    ("Job: SHEET-11 and plan `build-11/plan-11.md` (v2):", "Job: SHEET-11 and plan `build-11/plan-11.md` (v4):"),
])
print("ok")
