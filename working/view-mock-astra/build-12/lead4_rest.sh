#!/bin/bash
# Lead 4: after B2r's swing STOP, run B2's remaining capped specs one at a time on the current tree so the decision
# sees every result at once. After each run: changed shots are kept in build-12/lead4-shots/<spec>/ and restored from
# build-12/shots-before/. After the probe: its oval record is kept and restored, its new tap logs moved into build-12.
# Usage (from J): bash build-12/lead4_rest.sh
J=E:/dev/defensive-iq/working/view-mock-astra
cd "$J" || exit 1
run() {  # $1 = log name, $2 = node args
  rm -f "build-12/lead4-$1.rc"
  echo "$(date -u) start $1" >> build-12/lead4-rest-progress.txt
  powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log "build-12/lead4-$1.txt" \
    -Err "build-12/lead4-$1.err" -Rc "build-12/lead4-$1.rc" -NodeArgs "$2" > "build-12/lead4-$1.watch.txt" 2>&1
  echo "$(date -u) end $1 rc $(cat "build-12/lead4-$1.rc")" >> build-12/lead4-rest-progress.txt
  mkdir -p "build-12/lead4-shots/$1"
  for f in shots/*.png; do
    b=$(basename "$f")
    if ! cmp -s "$f" "build-12/shots-before/$b"; then
      cp "$f" "$J/build-12/lead4-shots/$1/$b"
      cp "$J/build-12/shots-before/$b" "$J/shots/$b"
      echo "  moved $b (kept, restored)" >> build-12/lead4-rest-progress.txt
    fi
  done
}
run check "shoot.mjs check"
run look "shoot.mjs look"
run owner "shoot.mjs owner"
run swing-rig "shoot.mjs swing-rig"
run probe "contact-probe.mjs youth 2 A"
cp "$J/build-10/probe-results-oval.txt" "$J/build-12/lead4-probe-results-oval.txt"
cp "$J/build-12/probe-results-oval.before.txt" "$J/build-10/probe-results-oval.txt"
for f in build-10/probe-run-*.jsonl; do
  b=$(basename "$f")
  if ! grep -q "$b" build-12/B2-probe-runs-before.txt; then
    mv "$J/build-10/$b" "$J/build-12/$b"
    echo "  moved tap log $b into build-12" >> build-12/lead4-rest-progress.txt
  fi
done
echo "$(date -u) all done" >> build-12/lead4-rest-progress.txt
