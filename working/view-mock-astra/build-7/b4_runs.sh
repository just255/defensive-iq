#!/bin/sh
# B4 proof runs, one after another (one shoot.mjs at a time in this folder).
D=E:/dev/defensive-iq/working/view-mock-astra
B=$D/build-7
cd "$D" || exit 1
sha256sum shoot.mjs index.html > "$B/B4-run-sha256.txt"
node shoot.mjs physics > "$B/B4-physics.txt" 2>&1; echo "exit $?" >> "$B/B4-physics.txt"
node shoot.mjs follow > "$B/B4-follow.txt" 2>&1; echo "exit $?" >> "$B/B4-follow.txt"
node shoot.mjs batter > "$B/B4-batter-after.txt" 2>&1; echo "exit $?" >> "$B/B4-batter-after.txt"
{
  test -e "$D/.proof-7-hold" && { echo "STOP: .proof-7-hold already exists"; exit 1; }
  mv "$D/.proof-7" "$D/.proof-7-hold" && echo "renamed .proof-7 -> .proof-7-hold"
  ls -d "$D/.proof-7" 2>&1
} > "$B/B4-fresh.txt"
node shoot.mjs swing-rig > "$B/B4-swing-rig.txt" 2>&1; echo "exit $?" >> "$B/B4-swing-rig.txt"
{
  echo "after run:"; ls -la "$D/.proof-7"
  rm -rf "E:/dev/defensive-iq/working/view-mock-astra/.proof-7" && echo "deleted new .proof-7"
  mv "$D/.proof-7-hold" "$D/.proof-7" && echo "renamed .proof-7-hold -> .proof-7"
  ls -d "$D/.proof-7" "$D/.proof-7-hold" 2>&1
} >> "$B/B4-fresh.txt"
echo done > "$B/B4-runs.done"
