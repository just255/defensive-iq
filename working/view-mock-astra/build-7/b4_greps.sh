#!/bin/sh
# B4 acceptance greps. Range: installPix through rigView (the rig page functions), per the coordinator's Q2 ruling.
f=${1:-E:/dev/defensive-iq/working/view-mock-astra/shoot.mjs}
s=$(grep -n '^function installPix' "$f" | cut -d: -f1)
e=$(grep -n '^function rigCompose' "$f" | cut -d: -f1)
echo "file $f; range $s-$e (installPix .. rigView, up to rigCompose)"
echo "== whole file: readPixels"
grep -n 'readPixels' "$f"
echo "count $(grep -c 'readPixels' "$f")"
for p in 'row=(' 'near=' '1e-9' 'W=o=>' "dispatchEvent(new Event('change'))"; do
  echo "== range: $p"
  awk -v s="$s" -v e="$e" -v p="$p" 'NR>=s && NR<e && index($0,p) {print NR": "$0; n++} END {print "count " n+0}' "$f"
done
echo "== whole file (out of range, left as ruled): near= / 1e-9 / dispatchEvent change"
grep -n "near=\|1e-9\|dispatchEvent(new Event('change'))" "$f" | awk -F: -v s="$s" -v e="$e" '$1<s || $1>=e'
echo "== whole file: writeFileSync / writeOut"
grep -n 'writeFileSync\|writeOut' "$f"
