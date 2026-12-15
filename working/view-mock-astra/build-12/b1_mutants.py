# B1 step 10 (plan-12 MUST-PLAN 4 mutant table): write each mutant copy of index.html (one exact-text replacement that
# must match exactly once), or, with "summary", read each run's log and write build-12/B1-mutants.txt.
# Usage: python -B b1_mutants.py write <J>   |   python -B b1_mutants.py summary <J>
import hashlib
import os
import sys

# id, old text, new text, the row whose [FAIL] line kills it.
MUTANTS = [
    ("MU-band", "SHRINK: 0.4,", "SHRINK: 0.5,", "2a-L2"),
    ("MU-landing", "LATE_IN_PER_PX: 0.12,", "LATE_IN_PER_PX: 0.13,", "2a-L6"),
    ("MU-clicks", "/ v + ComputerMeter.sigma_s(", "/ v - ComputerMeter.sigma_s(", "2b-U4"),
    ("MU-reach", "REACH_EFFORT: 1.10,", "REACH_EFFORT: 1.05,", "U22"),
    ("MU-order", "\t\t\tconst u_reach = uniform();\n\t\t\tconst u_push = uniform();\n",
     "\t\t\tconst u_push = uniform();\n\t\t\tconst u_reach = uniform();\n", "K-DRAWS"),
    ("MU-li", "`${balls}-${strikes}`", "`${strikes}-${balls}`", "K-LI-READ"),
    ("MU-table", "1.664,2.007]", "1.664,2.008]", "K-LI-TABLE"),
    ("MU-press", "const arm = ComputerPitch.meter_arm_for(card, kind, f, li, d);",
     "const arm = ComputerPitch.meter_arm_for(card, kind, f, 1.0, d);", "K-LI-PRESS"),
    ("MU-units", "const shift = landing.map((inches) => inches / Units.M_TO_IN);",
     "const shift = landing.map((inches) => inches);", "K-LI-PRESS"),
    ("MU-mph", "MPH_EASE: 0.12,", "MPH_EASE: 0.10,", "K-MPH"),
    ("MU-stamina", "MPH_AT_EMPTY: 3.0,", "MPH_AT_EMPTY: 2.0,", "K-MPH"),
]


def write(j):
    text = open(os.path.join(j, "index.html"), "rb").read().decode("utf-8")
    bad = 0
    for mid, old, new, _ in MUTANTS:
        n = text.count(old)
        print(f"{mid}: pattern matches {n}")
        if n != 1:
            bad += 1
            continue
        folder = os.path.join(j, "build-12", "mutants", mid)
        os.makedirs(folder, exist_ok=True)
        body = text.replace(old, new).encode("utf-8")
        open(os.path.join(folder, "index.html"), "wb").write(body)
        print(f"  wrote build-12/mutants/{mid}/index.html sha256 {hashlib.sha256(body).hexdigest()}")
    print(f"mutants {len(MUTANTS)}, patterns not matching exactly once {bad}")
    sys.exit(1 if bad else 0)


def summary(j):
    lines = ["id | pattern matches | must fail | [FAIL] rows | rc | verdict"]
    killed = 0
    for mid, old, _, must in MUTANTS:
        base = os.path.join(j, "build-12", f"B1-mut-{mid}")
        log = open(base + ".txt", encoding="utf-8").read().splitlines()
        rc = open(base + ".rc", encoding="utf-8-sig").read().strip()
        fails = [ln.split(" ")[1] for ln in log if ln.startswith("[FAIL] ")]
        ok = must in fails and rc == "1"
        killed += ok
        n = open(os.path.join(j, "index.html"), "rb").read().decode("utf-8").count(old)
        lines.append(f"{mid} | {n} | {must} | {' '.join(fails) or 'none'} | {rc} | {'KILLED' if ok else 'SURVIVED'}")
    lines.append(f"killed {killed}/{len(MUTANTS)}")
    out = "\n".join(lines) + "\n"
    open(os.path.join(j, "build-12", "B1-mutants.txt"), "w", encoding="utf-8", newline="\n").write(out)
    print(out, end="")
    sys.exit(0 if killed == len(MUTANTS) else 1)


{"write": write, "summary": summary}[sys.argv[1]](sys.argv[2])
