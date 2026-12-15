#!/bin/bash
# Runs the node checks one after another, each through build-10/run-capped.ps1 (orchestrator: every node check is
# capped). Usage: bash build-11/lead-node-suite.sh <tag> [extra check files...]
# Writes build-11/<tag>-<check>.txt/.err/.rc/.watch.txt and build-11/<tag>.end last.
cd "$(dirname "$0")/.." || exit 2
tag=$1; shift
rm -f "build-11/$tag.end"
for check in physics-check play-check pitch-check backstop-check "$@"; do
  out="build-11/$tag-$check"
  rm -f "$out.rc"
  powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$out.txt" -Err "$out.err" \
    -Rc "$out.rc" -NodeArgs "$check.mjs" > "$out.watch.txt" 2>&1
  echo "$check rc=$(cat "$out.rc" 2>/dev/null) last=$(tail -n 1 "$out.txt" | tr -d '\r')" >> "build-11/$tag.end.tmp"
done
mv "build-11/$tag.end.tmp" "build-11/$tag.end"
