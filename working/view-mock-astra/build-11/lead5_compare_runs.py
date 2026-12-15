"""SHEET-11 lead 5: compares section C's base and after Chrome runs (build-11/c5/, written by lead5-section-c.sh).

Per spec: rc, [PASS] and [FAIL] counts, the 'Console errors' line, stderr line count, and the [FAIL] row names that
are in one run and not the other (a row name is the text before its first ' | ' or digit-heavy detail is kept as
printed, so a row that fails in both runs is listed once under 'both'). Then the mutant run's first [FAIL]/error line.

Run: python -B build-11/lead5_compare_runs.py   (writes build-11/c5/compare-runs.txt and prints it)
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C5 = os.path.join(ROOT, "build-11", "c5")
OUT = os.path.join(C5, "compare-runs.txt")


def read(name):
    path = os.path.join(C5, name)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read().replace("\r\n", "\n")


def fail_names(text):
    # The row id: the words after [FAIL] up to the first number-and-unit detail.
    return {re.split(r" \d", line[len("[FAIL] "):], maxsplit=1)[0] for line in text.splitlines()
            if line.startswith("[FAIL] ")}


def summary(tag, spec):
    text, err, rc = read("%s-%s.txt" % (tag, spec)), read("%s-%s.err" % (tag, spec)), read("%s-%s.rc" % (tag, spec))
    if text is None:
        return None
    console = next((l for l in text.splitlines() if l.startswith("Console errors")), "no Console errors line")
    return {"rc": (rc or "missing").strip(), "pass": text.count("\n[PASS]") + text.startswith("[PASS]"),
            "fail": len(fail_names(text)), "console": console,
            "err": len([l for l in (err or "").splitlines() if l.strip()]), "fails": fail_names(text)}


def main():
    specs = read("summary.txt").splitlines()[0].split(":", 1)[1].split() + ["probe"]
    lines = []
    for spec in specs:
        b, a = summary("base", spec), summary("after", spec)
        if b is None or a is None:
            lines.append("%s: MISSING base=%s after=%s" % (spec, b is not None, a is not None))
            continue
        lines.append("%s: base rc %s pass %d fail %d err %d [%s] | after rc %s pass %d fail %d err %d [%s]" % (
            spec, b["rc"], b["pass"], b["fail"], b["err"], b["console"], a["rc"], a["pass"], a["fail"], a["err"],
            a["console"]))
        for label, names in (("only base", b["fails"] - a["fails"]), ("only after", a["fails"] - b["fails"]),
                             ("both", b["fails"] & a["fails"])):
            for name in sorted(names):
                lines.append("  %s: %s" % (label, name))
    mut = read("mutT1-check.txt") or ""
    mut_err = read("mutT1-check.err") or ""
    first = next((l for l in (mut + "\n" + mut_err).splitlines() if "T1" in l and ("FAIL" in l or "Error" in l)),
                 "no T1 failure line")
    lines.append("mutT1 check: rc %s; first T1 failure line: %s" % ((read("mutT1-check.rc") or "missing").strip(),
                                                                   first[:300]))
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    print("\n".join(lines))


main()
