#!/usr/bin/env bash
# SHEET-18's runs: bash build-18/runs.sh <prefix> "<node args>" ["<node args>" ...]
# Each is drawn by the chip which-chip.mjs names for it; COUNT_DRAW=card or cpu in front of the command wins over that.
# One capped node run at a time; each waits until no .headless- Chrome of another run is alive.
# Logs build-18/<prefix>-<name>.txt/.err/.rc/.watch.txt, name = the args with every other character as "-".
cd "$(dirname "$0")/.." || exit 1
prefix=$1; shift
for args in "$@"; do
  name=$(echo "$args" | sed 's/\.mjs//g; s/[^A-Za-z0-9]/-/g')
  out=build-18/$prefix-$name
  chip=$(node which-chip.mjs chip "$args") || exit 1
  if [ -e "$out.txt" ]; then echo "$out.txt exists, not overwritten"; exit 1; fi
  until [ "$(powershell -NoProfile -Command "@(Get-CimInstance Win32_Process -Filter \"Name='chrome.exe' or Name='chrome-headless-shell.exe'\" | Where-Object { \$_.CommandLine -match '\.headless-' }).Count" | tr -d '\r')" = 0 ]; do sleep 5; done
  rm -f "$out.rc"
  COUNT_DRAW=$chip powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "$out.txt" -Err "$out.err" -Rc "$out.rc" -NodeArgs "$args" > "$out.watch.txt" 2>&1
  echo "$(date +%H:%M:%S) $out on $chip rc $(tr -d '\r' < "$out.rc")"
done
echo "ALL DONE $prefix"
