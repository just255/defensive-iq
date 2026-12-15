#!/bin/bash
# SHEET-15 runner: each pair "<name> <node args>" runs through build-10/run-capped.ps1, one at a time, from J.
# Usage (from anywhere): bash build-15/run15.sh <prefix> <name> "<node args>" [<name> "<node args>" ...]
# Files: build-15/<prefix>-<name>.{txt,err,rc,watch.txt}; then build-15/<prefix>.done with one line per run.
cd "$(dirname "$0")/.." || exit 2
prefix=$1; shift
summary="build-15/$prefix.summary.txt"
rm -f "build-15/$prefix.done" "$summary"
while [ $# -ge 2 ]; do
  name=$1; args=$2; shift 2
  base="build-15/$prefix-$name"
  rm -f "$base.rc"
  echo "$(date -u +%FT%TZ) start $name: node $args" >> "$summary"
  powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$base.txt" -Err "$base.err" \
    -Rc "$base.rc" -NodeArgs "$args" > "$base.watch.txt" 2>&1
  rc=$(cat "$base.rc" 2>/dev/null || echo MISSING)
  echo "$(date -u +%FT%TZ) end $name rc $rc; last: $(tail -n 1 "$base.txt" | cut -c1-160)" >> "$summary"
done
date -u +%FT%TZ > "build-15/$prefix.done"
