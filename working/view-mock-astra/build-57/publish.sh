#!/usr/bin/env bash
# Version 57: his own typed score shows once on his own phone, and the derby's smoke, seams and fire are redrawn. Run from anywhere, after the stamp and the tests.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-57/publish.sh"
  $J/page/page.html $J/page/README.md $J/page/derby/{cloud,cinders,flame,fire,mode}.js $J/page/main/{ball,pitcher,version}.js
  $J/leaderboard/{rounds.js,spec.mjs} $J/{leaderboard-check,game-spec,spec-table}.mjs $J/NOTES-tests.md
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v57: his own typed score shows once, and the derby's smoke, seams and fire are redrawn (2026-12-17)

1. A typed score that this phone played (the same feet, homers, longest and hitter as a round saved on it) is left out of the board there, so only "You" shows. The phone remembers that row's id. Every other phone still shows it (`leaderboard/rounds.js`, `claim` and `others`). Two people with exactly the same round and hitter would each lose the other's row on their own phone.
2. The smoke is near black and 1.3 to 1.5 times as wide on the screen (`page/derby/fire.js`). The stitches glow from white to orange with scorched leather beside them (`page/main/ball.js`).
3. The fire moved from the picture over the field into the 3D scene (`page/derby/flame.js`), on the pitch and the hit. It stays within two ball widths of the ball, is never over it, and leaves embers (`cinders.js`).
4. In the wind-up the fire and the smoke come out of the glove, hidden by the mitt and the body. `delivery.gloved` (`page/main/pitcher.js`) says how far in the mitt the ball is, from where the two hands are.
5. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v57: his own score once, black smoke, hot seams, close fire, fire out of the glove (bb-1667, bb-1673 to bb-1679) | builder | claude-opus-5-5 | - | - | - | live; $COUNTS; no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v57: your own score once, and a better fire

A typed score no longer shows beside "You" on the phone that played it.
In the derby, the smoke is darker and a little bigger, the seams glow like
hot metal, and the fire stays close to the ball and leaves embers. During
the wind-up both come out of the glove.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":57' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=57" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
