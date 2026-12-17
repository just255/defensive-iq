#!/usr/bin/env bash
# Version 53: the derby's leaderboard.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-53/publish.sh"
  $J/{shoot.mjs,test-all.mjs,coverage.mjs,leaderboard-check.mjs,NOTES-tests.md}
  $J/leaderboard/{board.js,rounds.js,rivals.js,rivals.mjs,people.json,screen.js,board.css,spec.mjs}
  $J/build-50/derby-rules.md $J/build-51/{derby.css,mode.js,edit.mjs}
)
# git add with one missing path stages nothing, so name the missing one before anything is written
for f in "${FILES[@]}"; do [ -e "$f" ] || { echo "missing: $f"; exit 1; }; done
cat >> .claude/jobs/review-later.md <<'EOF'

## v53: the derby's leaderboard (2026-12-17)

1. New folder `leaderboard/`. `board.js` ranks rows from any number of sources; `rounds.js` keeps his ten best rounds; `screen.js` and `board.css` are the two screens; `people.json` is who the computer players are; `rivals.mjs` plays their rounds and writes `rivals.js`, which is never edited by hand; `spec.mjs` is the browser test. `build-51/edit.mjs` puts the parts into the page.
2. The computer players really played ten rounds each in the page (`node shoot.mjs rivals`, the same scores every run). Power is each man's own; contact and timing only set how far off he taps. He bats with average contact and timing, so a rating counts once.
3. The board ranks by feet, then homers, then the longest homer. Men equal on all three share a place and the next one skips. A number that is not known counts as 0 and shows as a dash.
4. He has one row, his best round. A record from version 51 that is higher than every saved round shows with dashes for homers and longest: that record keeps each best apart. `?streak=` rounds are never saved.
5. The board is a step in the tab's history, as the players' cards are: the phone's Back button closes it, and no pitch comes while it is open. Names are never put into the page as HTML; friends' scores can come in later as one more source.
6. `coverage.mjs` is part of `test-all.mjs` now: a function in one of the eight rules blocks it lists fails the run when no node check runs it. The main page script is not counted yet. The screen's own code is not in that count; `shoot.mjs leaderboard` covers it. Five page copies, each with one line undone, fail that spec.
7. Not reviewed or tested: the board on a real phone; a phone held sideways (the four tested sizes are 412x807, 412x694, 360x640 and 1280x900); the game open in two tabs (the last one to save wins); a screen reader. At 360x640 the card shows the place without the three men. There, the words "In a row" over the field wrap to two lines beside a score like 7,156 feet; this version did not touch that line.
EOF
COUNTS=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).tests;console.log(t.filter(x=>x.endsWith("-check.mjs")).length+" node checks and "+t.filter(x=>x.startsWith("shoot.mjs ")).length+" browser specs")' $J/build-18/passed.json)
echo "| 2026-12-17 | the Count v53: the derby leaderboard (bb-q1350) | lead and builders | claude-opus-5-5 | - | - | - | live; $COUNTS pass; plan and work reviewed |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v53: the derby leaderboard

After a derby round the card says where it ranks, and a button opens the full
board: eleven computer players and your best round. The record under the field
opens it too.

The computer players' scores come from rounds they really played, with the
game's own pitches, bats and park. Your ten best rounds are kept on the phone.

Every test run now also fails when a function in the game's rules blocks has
no test. The main page script is not counted yet.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":53' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=53" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
