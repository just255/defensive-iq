#!/bin/bash
# Runs look-around.mjs on one page in a new scratch copy. Usage: build-17/look-around.sh <page> <new folder> <log prefix>
J=$(cd "$(dirname "$0")/.." && pwd)
page=$(realpath "$1"); copy=$2; log="$J/build-17/runs/$3"
if [ -e "$copy" ] || [ -e "$log.txt" ]; then echo "$copy or $log.txt exists, not run"; exit 1; fi
mkdir -p "$copy/build-10" "$copy/shots"
cp "$J"/*.mjs "$J"/*.js "$copy/"
cp "$J/build-10/run-capped.ps1" "$copy/build-10/"
cp "$page" "$copy/index.html"
cp "$J/build-17/look-around.mjs" "$copy/forgive-proof.mjs"
cd "$copy" || exit 1
# The committed page has no scales to hand out.
grep -q "swingScales" index.html || sed -i "s/swingScales,//" shoot.mjs
powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log out.txt -Err out.err -Rc out.rc -NodeArgs "shoot.mjs forgive" > out.watch
for kind in txt err rc; do cp out.$kind "$log.$kind"; done
echo "$3 rc $(cat out.rc) | $(tail -n 1 out.txt)"
