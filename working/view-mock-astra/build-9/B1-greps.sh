#!/bin/sh
# B1 check C5: each grep with its expected value, then what it printed.
cd E:/dev/defensive-iq/working/view-mock-astra || exit 1
run() { want=$1; shift; got=$("$@"); echo "want $want | $* -> $got"; }
run 1 grep -c 'SIDE: "side"' index.html
run 2 grep -c "\.\.\.WALL_KIND" index.html
run 0 grep -c "foul_crossing() {" index.html
run 0 grep -c "no foul wall" index.html
run 0 grep -c "TL_PARK.BACKSTOP" index.html
run "1 line" grep -n "home,playField,selectLevel,FT,PLATE_DEPTH" shoot.mjs
run 1 grep -c readPixels shoot.mjs
run 0 grep -c tlSpots tl-blocks.mjs
run 0 grep -c 'label: "' pitch-check.mjs
