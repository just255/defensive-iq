#!/bin/bash
# SHEET-11 lead 5, plan-11 section 7a/7c (orchestrator ruling 2c): the Chrome base and after runs, T1's mutant, all
# one at a time through build-10/run-capped.ps1. Every run's files go to build-11/c5/<tag>-<name>.txt/.err/.rc/
# .watch.txt; one summary line per run is appended to build-11/c5/summary.txt, and build-11/c5/done is written last.
# The specs are shoot.mjs's own default list (the same text in shoot-pre11.mjs, checked before launch).
# Usage: bash build-11/lead5-section-c.sh
cd "$(dirname "$0")/.." || exit 2
out=build-11/c5
if [ -e "$out" ]; then echo "STOP: $out exists; use a new folder"; exit 2; fi
mkdir -p "$out"
specs=$(sed -n '/const specs = requested.length/,/];/p' shoot.mjs | grep -o "'[A-Za-z0-9.-]*'" | tr -d "'" | tr '\n' ' ')
echo "specs: $specs" > "$out/summary.txt"

# One capped run: tag, name, node args (PAGE comes from the environment).
run() {
	local f="$out/$1-$2"
	date -u +"start %H:%M:%SZ $1 $2" >> "$out/summary.txt"
	powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$f.txt" -Err "$f.err" \
		-Rc "$f.rc" -NodeArgs "$3" > "$f.watch.txt" 2>&1
	local errs
	errs=$(grep -c . "$f.err")
	echo "$1 $2 rc=$(cat "$f.rc" 2>/dev/null) errlines=$errs fails=$(grep -c '\[FAIL\]\|FAIL ' "$f.txt") \
$(grep -m1 'Console errors' "$f.txt" | tr -d '\r') | last=$(tail -n 1 "$f.txt" | tr -d '\r')" >> "$out/summary.txt"
}

# (0) The committed references.
cp -r shots "$out/shots-committed"
cp build-10/probe-results-oval.txt "$out/probe-committed.txt"

# (1) Base: main's page and harness (re-frozen from 76c6ecf, build-11/lead5-refreeze.txt).
for s in $specs; do PAGE=index-pre11.html run base "$s" "shoot-pre11.mjs $s"; done
run base probe "contact-probe-pre11.mjs"
cp build-10/probe-results-oval.txt "$out/probe-pre11.txt"
cp -r shots "$out/shots-pre11"

# (2) After: SHEET-11's page and harness (the `check` spec runs T1 first).
for s in $specs; do run after "$s" "shoot.mjs $s"; done
run after probe "contact-probe.mjs"
cp build-10/probe-results-oval.txt "$out/probe-after.txt"
cp -r shots "$out/shots-after"

# (3) T1's mutant (judged = elapsedMs): must stop on 'T1 judged on time'.
PAGE=index-mutT1.html run mutT1 check "shoot.mjs check"

date -u +"done %H:%M:%SZ" >> "$out/summary.txt"
date -u +%FT%TZ > "$out/done"
