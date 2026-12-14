#!/bin/sh
# Headless screenshots of the view mock at phone size (390 x 844). Usage: sh shoot.sh
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
DIR="E:/dev/defensive-iq/working/view-mock"
for spec in "A 13u" "B 13u" "A youth" "A mlb"; do
  set -- $spec
  "$CHROME" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader \
    --user-data-dir="$TEMP/view-mock-profile" --hide-scrollbars --window-size=500,900 \
    --virtual-time-budget=6000 --screenshot="$DIR/shots/cam-$1-$2.png" \
    "file:///$DIR/index.html?cam=$1&level=$2&ball=0.55" 2>/dev/null
done
ls -la "$DIR/shots"
