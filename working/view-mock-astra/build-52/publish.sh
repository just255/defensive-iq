#!/usr/bin/env bash
# Step A only (the four derby fixes); the board comes as version 53.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-52/publish.sh"
  $J/{shoot.mjs,derby-rows.mjs,derby-check.mjs,physics-check.mjs,play-check.mjs,tables-check.mjs,coverage.mjs,NOTES-tests.md}
  $J/build-50/derby-rules.md $J/build-51/{derby.js,mode.js}
)
# git add with one missing path stages nothing, so name the missing one before anything is written
for f in "${FILES[@]}"; do [ -e "$f" ] || { echo "missing: $f"; exit 1; }; done
cat >> .claude/jobs/review-later.md <<'EOF'

## v52: four derby fixes (2026-12-17)

1. Every derby pitch is a four-seam within 1 in of the middle of the zone (`DERBY_ARM`, `GROOVE_IN` in `build-51/mode.js`); `shoot.mjs derby` throws 200 and measures each.
2. The low, climbing camera is for a derby homer only (`follow.homer`); every other ball gets the plain follow, looking at the grass under it. In v51 every derby ball got the climb.
3. An out ends at its first touch: caught, or on the ground (`Derby.firstTouch` in `build-51/derby.js`; `derby-check.mjs` runs it on about 900 balls and two off the wall). "Out, fly ball, N feet" now says where it came down.
4. The round's card covers a bare field (`derbyMode.finished`): no bat, dotted lines, ball, zone, aim or legend of the last swing, broken since v51. The button says "Play again". Rows for 1 to 4 are in `derby-rows.mjs`; five page copies with one fix undone each fail theirs.
5. `zone.visible` has one writer now, in `updateUI`.
6. New node check `tables-check.mjs`: every table the page looks up by name has a row for each name. `coverage.mjs` names the page functions no check runs; it is not part of `test-all.mjs` yet. `physics-check.mjs` and `play-check.mjs` got rows for functions nothing ran.
EOF
COUNTS=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).tests;console.log(t.filter(x=>x.endsWith("-check.mjs")).length+" node checks and "+t.filter(x=>x.startsWith("shoot.mjs ")).length+" browser specs")' $J/build-18/passed.json)
echo "| 2026-12-17 | the Count v52: four derby fixes (bb-1652) | lead and builder | claude-opus-5-5 | - | - | - | live; $COUNTS pass; plan reviewed, no separate work review |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v52: derby fixes

Home Run Derby now throws only fastballs down the middle. Only a home run gets
the low camera that climbs with the ball; everything else gets the normal view
and ends as soon as it is caught or touches the ground.

When a round ends, nothing from the last swing is left over the score card, and
the button says Play again.

Adds a check that every table the game looks up by name is complete.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":52' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=52" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
