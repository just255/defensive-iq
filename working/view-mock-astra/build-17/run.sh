#!/bin/bash
# One capped node run at a time. Usage: build-17/run.sh <prefix> <name>=<node args> ...   (logs: build-17/runs/<prefix>-<name>.txt/.err/.rc/.watch.txt)
# A PAGE in the environment reaches shoot.mjs. A log that exists already is never overwritten.
cd "$(dirname "$0")/.." || exit 1
prefix=$1; shift
for job in "$@"; do
  out="build-17/runs/$prefix-${job%%=*}"
  if [ -e "$out.txt" ]; then echo "$out.txt exists, not run"; exit 1; fi
  sha256sum index.html shoot.mjs physics-check.mjs stats-check.mjs forgive-proof.mjs ${PAGE:+"$PAGE"} > "$out.sha256" 2>/dev/null
  powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$out.txt" -Err "$out.err" -Rc "$out.rc" -NodeArgs "${job#*=}" > "$out.watch.txt" 2>&1
  echo "$prefix-${job%%=*} rc $(cat "$out.rc") | $(tail -n 1 "$out.txt" | cut -c1-160)"
done
