"""Lead plan-time proof that build-12/r6-check.mjs can fail on a retired DEFINITION left behind (plan review 2,
finding 1). Builds three scratch J folders from index.html de56f69e and pitch-check.mjs f8c3adc6 by line ranges:
clean (every retired item removed), keep_t_mean (index.html keeps `t_mean(nu) {...}`), keep_deg (pitch-check keeps
`const DEG`). Usage: python -B lead-r6-sim.py <J> <scratch dir>; then run r6-check.mjs b1 <scratch>/<variant>."""
import hashlib
import os
import re
import shutil
import sys

J, OUT = sys.argv[1], sys.argv[2]
WANT = {"index.html": "de56f69e", "pitch-check.mjs": "f8c3adc6"}


def read(name):
    raw = open(os.path.join(J, name), "rb").read()
    assert hashlib.sha256(raw).hexdigest().startswith(WANT[name]), name
    return raw.decode("utf-8").split("\n")


def drop(lines, ranges):
    out = list(lines)
    for a, b in sorted(ranges, reverse=True):
        del out[a - 1:b]
    return out


def page(keep_t_mean):
    L = read("index.html")
    L[6568 - 1] = "  const miss = [0, 0];"
    for n in (4864, 4866, 4868, 4870):
        L[n - 1] = re.sub(r'command: "\w+",\s*', "", L[n - 1])
    L[4270 - 1] = L[4270 - 1].replace("PitchMiss.offset", "the retired offset")
    L[4279 - 1] = L[4279 - 1].replace("PitchMiss.mean_m(league)", "the mean")
    L[6560 - 1] = L[6560 - 1].replace("PitchMiss.offset", "the retired offset")
    tail = (4788, 4809) if keep_t_mean else (4788, 4820)
    return drop(L, [(4823, 4823), tail, (4763, 4782), (4757, 4761), (4749, 4750), (4860, 4860)])


def check(keep_deg):
    L = read("pitch-check.mjs")
    ranges = [(321, 383), (254, 277), (240, 249), (19, 33)]
    if not keep_deg:
        ranges.append((43, 44))
    return drop(L, ranges)


for name, kt, kd in (("clean", False, False), ("keep_t_mean", True, False), ("keep_deg", False, True)):
    d = os.path.join(OUT, name)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "index.html"), "wb").write("\n".join(page(kt)).encode("utf-8"))
    open(os.path.join(d, "pitch-check.mjs"), "wb").write("\n".join(check(kd)).encode("utf-8"))
    print("wrote", d)
