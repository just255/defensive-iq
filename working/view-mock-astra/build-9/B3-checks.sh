#!/bin/sh
# B3's checks C1-C4 on J/shoot.mjs (run from J). Usage: sh build-9/B3-checks.sh
f=shoot.mjs
echo "md5 $(md5sum $f | cut -d' ' -f1)"
node --check $f; echo "C1 node --check exit $?"
echo "C2 readPixels lines:"; grep -n readPixels $f
echo "C2 parkPreview count: $(grep -c parkPreview $f)"
echo "C2 park-shoot|park-preview count: $(grep -c 'park-shoot\|park-preview' $f)"
echo "C2 size literals:"; grep -n '390,844,2\]\|1280,900,1\]' $f
echo "C2 'index.html' count: $(grep -c "'index.html'" $f)"; grep -n "'index.html'\|index-v7.html'" $f
echo "C3 covered += count: $(grep -c 'covered +=' $f) (base: $(grep -c 'covered +=' build-9/B3-shoot-base.mjs))"
grep -n 'covered +=' $f; echo "  backstopFace starts at: $(grep -n '^function backstopFace' $f)"
echo "  backstopFace ends at: $(awk '/^function backstopFace/{s=1} s&&/^}/{print NR; exit}' $f)"
echo "C3 backstop-check.mjs lines:"; grep -n 'backstop-check.mjs' $f
echo "C3 specs list:"; grep -n "const specs = " $f
echo "C4 new lines over 120: $(diff build-9/B3-shoot-base.mjs $f | grep '^>' | cut -c3- | awk 'length > 120' | wc -l)"
echo "C4 new lines total: $(diff build-9/B3-shoot-base.mjs $f | grep -c '^>')"
echo "C4 typed lengths in new lines: $(diff build-9/B3-shoot-base.mjs $f | grep '^>' | grep -c '12\.192\|24\.384\|\.3048\|7\.62\|18\.288')"
echo "C4 known-bad probe (must be 1): $(echo '> x=.3048' | grep -c '12\.192\|24\.384\|\.3048\|7\.62\|18\.288')"
echo "LF check: CR bytes $(tr -cd '\r' < $f | wc -c), LF bytes $(tr -cd '\n' < $f | wc -c)"
