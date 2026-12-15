"""Mutants of the Count's stats files (SHEET-11, plan-11 section 7b), each killed only by a [FAIL] line of
stats-check.mjs.

For each mutant: copy the page (index.html) and every stats-*.js beside it into build-11/mut-<id>/, apply the ONE
replacement to the mutant's file there (asserting the old text occurs exactly once), and run
`node stats-check.mjs build-11/mut-<id>/index.html` through the CPU cap (build-10/run-capped.ps1). stats-check loads
the stats files beside the page it is given, so it tests the mutated copy. A mutant is killed only when the run prints
a [FAIL] line; the log names every failed row and whether the expected one is among them. A control copy with no
replacement must print no [FAIL] (so a kill is the mutant's, not the copy's). The real files are never written: their
sha256 is logged before and after, and must match.

Run from anywhere: python -B build-11/stats-mutants.py [tag]   (tag names the logs, default "B2a":
build-11/<tag>-mutants.txt and build-11/<tag>-mut-<id>.txt/.err/.rc/.watch.txt). Exit 0 only when the control
passes, every mutant is killed by its expected row, and the real files are unchanged.
"""
import datetime
import glob
import hashlib
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = "index.html"
CHECK = "stats-check.mjs"
CAP = "build-10/run-capped.ps1"

# (id, stats file, exact old text, new text, the stats-check row expected to kill it). The control has no file.
MUTANTS = [
    ("M0-control", None, None, None, None),
    ("M1", "stats-math.js",
     "\t\tif (!s.contact) {\n",
     '\t\tif (!s.contact || s.kind === "swinging_strike") {\n',
     "S4 C1 outcome of each pitch"),
    ("M2", "stats-math.js",
     ">= page.hardHitMph ? HARD : PLAY;",
     "> page.hardHitMph ? HARD : PLAY;",
     "S4 hard-hit edge: 95.0 mph is hard, 94.9 is not"),
    ("M3", "stats-math.js",
     "TL.Builtins.clampf(Math.floor((u + 1) * GRID / 2), 0, GRID - 1);",
     "Math.floor((u + 1) * GRID / 2);",
     "S5 C1 zone cell of each pitch"),
    ("M4", "stats-math.js",
     "return (zy < 0 ? 11 : 13)",
     "return (zy > 0 ? 11 : 13)",
     "S5 C1 zone cell of each pitch"),
    ("M5", "stats-math.js",
     "return ratio(swingsOf(outside).length, outside.length);",
     "return ratio(swingsOf(records).length, records.length);",
     "S4 C1 summary and swing decisions"),
    ("M6", "stats-math.js",
     "const taken = zone.length - zoneSwings;",
     "const taken = takenOut.length;",
     "S4 C3 summary and swing decisions"),
    ("M7", "stats-filter.js",
     '(span === "all" || sameLocalDay(r.t, now))',
     '(span === "all" || (now - r.t >= 0 && now - r.t < 86400000))',
     "S3 span today keeps now's local day, its first and last ms"),
    ("M8", "stats-filter.js",
     '(level === "all" || r.level === level)',
     '(r.level === level)',
     "S3 kind four-seam keeps only that type, of every level and day"),
    ("M9", "stats-store.js",
     "\t\t\tif (own) {\n",
     "\t\t\tif (true) {\n",
     "S2 stored value with version 2: problem named, value left byte-equal, one warning"),
    ("M10", "stats-math.js",
     "mid + Math.round(msOf(r) / BUCKET_MS)",
     "mid + Math.floor(msOf(r) / BUCKET_MS)",
     "S6 C1 histogram bars and best outcome"),
    ("M11", "stats-math.js",
     "return onTime(ms, page) ? [] : [[text.msSide(ms), text.plusMs(ms)]];",
     "return [[text.msSide(ms), text.plusMs(ms)]];",
     "S6 per-type timing lean edge: a type's mean of 7.99 ms names none, 8.0 and -8.0 name one"),
    ("M12", "stats-math.js",
     "if (Math.abs(y) >= page.ballRIn) {",
     "if (Math.abs(y) > 0) {",
     "S7 C1 per-type aim leans"),
    ("M13", "stats-math.js",
     'two: (r) => need(r.strikes, "strikes") === twoStrikes,',
     'two: (r) => need(r.strikes, "strikes") >= 1,',
     "S9 C1 by count"),
    ("M14", "stats-math.js",
     "const outside = -TL.Field.batter_side(page.bats);",
     "const outside = TL.Field.batter_side(page.bats);",
     "S7 C1 per-type aim leans"),
    ("M15", "stats-math.js",
     "const pullName = page.fieldOfBearing(pullLine);",
     'const pullName = "right";',
     "S8 C1 spray pull, center, oppo"),
    ("M16", "stats-record.js",
     'ms: round(p("swing.timingMs"), ROUND.ms),',
     'ms: round(p("swing.tapMs") - p("pitch.flightMs"), ROUND.ms),',
     "S1 record whiff: every field equals its source after rounding"),
    ("M17", "stats-record.js",
     '\t\t\tconsole.error("Count stats: pitch not recorded: " + e.message);\n'
     '\t\t\tstore.report("A pitch could not be recorded: " + e.message);\n'
     "\t\t\treturn;\n",
     "\t\t\tthrow e;\n",
     "S1 record.hand with pitch.type missing records nothing, reports it, one console.error"),
]


def sha256(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def real_files():
    stats = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, "stats-*.js")))
    if not stats:
        raise SystemExit("no stats-*.js beside " + PAGE)
    return [PAGE] + stats


def read_text(path):
    with open(path, "r", encoding="utf-8", newline="") as f:
        return f.read()


def prepare(mid, file, old, new, files):
    """Copies the page and the stats files into build-11/mut-<mid>/ and applies the one replacement."""
    folder = os.path.join(ROOT, "build-11", "mut-" + mid)
    os.makedirs(folder, exist_ok=True)
    for name in files:
        shutil.copyfile(os.path.join(ROOT, name), os.path.join(folder, name))
    if file is None:
        return folder, 0
    target = os.path.join(folder, file)
    text = read_text(target)
    hits = text.count(old)
    if hits != 1:
        raise SystemExit(f"{mid}: old text occurs {hits} times in {file}, want 1")
    with open(target, "w", encoding="utf-8", newline="") as f:
        f.write(text.replace(old, new))
    return folder, hits


def run_capped(mid, tag):
    """Runs stats-check on build-11/mut-<mid>/index.html through the cap; returns (rc, output lines)."""
    out = f"build-11/{tag}-mut-{mid}"
    rc_path = os.path.join(ROOT, out + ".rc")
    if os.path.exists(rc_path):
        os.remove(rc_path)
    with open(os.path.join(ROOT, out + ".watch.txt"), "wb") as watch:
        subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", CAP,
                        "-Log", out + ".txt", "-Err", out + ".err", "-Rc", out + ".rc",
                        "-NodeArgs", f"{CHECK} build-11/mut-{mid}/{PAGE}"],
                       cwd=ROOT, stdout=watch, stderr=subprocess.STDOUT, check=False)
    rc = read_text(rc_path).strip() if os.path.exists(rc_path) else "missing"
    lines = read_text(os.path.join(ROOT, out + ".txt")).splitlines()
    return rc, lines


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else "B2a"
    log_path = os.path.join(ROOT, "build-11", f"{tag}-mutants.txt")
    if os.path.exists(log_path):
        raise SystemExit(f"{log_path} exists; pass a new tag (evidence is never overwritten)")
    files = real_files()
    before = {name: sha256(os.path.join(ROOT, name)) for name in files}
    log = open(log_path, "w", encoding="utf-8", newline="\n")

    def say(line):
        print(line, flush=True)
        log.write(line + "\n")
        log.flush()

    say(f"start {datetime.datetime.now(datetime.timezone.utc).isoformat()} tag {tag}")
    say(f"script sha256 {sha256(os.path.abspath(__file__))}")
    for name in files:
        say(f"before {before[name]} {name}")
    bad = 0
    for mid, file, old, new, want in MUTANTS:
        folder, hits = prepare(mid, file, old, new, files)
        rc, lines = run_capped(mid, tag)
        fails = [line[len("[FAIL] "):].split(" | ")[0] for line in lines if line.startswith("[FAIL] ")]
        last = lines[-1] if lines else "(no output)"
        if file is None:
            ok = rc == "0" and not fails and last.startswith("STATS: PASS")
            verdict = "CONTROL PASSES" if ok else "CONTROL FAILS"
        else:
            ok = bool(fails) and want in fails
            verdict = ("KILLED by expected row" if ok else "KILLED, expected row did not fail" if fails
                       else "SURVIVED")
        bad += 0 if ok else 1
        say(f"{mid} {file or '-'} hits {hits} rc {rc} fails {len(fails)} -> {verdict}; last: {last}")
        if want:
            say(f"  expected: [FAIL] {want}")
        for name in fails:
            say(f"  [FAIL] {name}")
    after = {name: sha256(os.path.join(ROOT, name)) for name in files}
    changed = [name for name in files if after[name] != before[name]]
    for name in files:
        say(f"after  {after[name]} {name}")
    say(f"real files changed: {len(changed)} {changed}")
    say(f"mutants {len(MUTANTS) - 1}, control 1, not as expected {bad}")
    say(f"end {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    log.close()
    sys.exit(1 if bad or changed else 0)


if __name__ == "__main__":
    main()
