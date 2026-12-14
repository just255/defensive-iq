#!/bin/bash
# SHEET-9 phase 2, L1 probe: is H-v8's 1-3 px a per-launch state of the BASE page too?
# Runs the home spec's H-v8 (first in the spec) on index-v8.html in N fresh Chrome launches, one at a time,
# and keeps each launch's A shots. The rest of the home spec fails on the base page (no stand); only H-v8 is read.
cd /e/dev/defensive-iq/working/view-mock-astra || exit 2
P=artifacts/SHEET-9/p2/v8-probe
N=${1:-4}
for i in $(seq 1 "$N"); do
  PAGE=index-v8.html timeout 300 node shoot.mjs home > "$P/base-run$i.txt" 2>&1
  echo "base run $i rc $?"
  grep "H-v8" "$P/base-run$i.txt" | cut -c1-160
  mkdir -p "$P/base-run$i"
  cp shots/A-13u.png shots/A-mlb.png shots/A-youth.png "$P/base-run$i/"
  md5sum "$P/base-run$i/"*.png
done
