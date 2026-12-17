#!/usr/bin/env bash
# Version 56: the pitch smokes before it catches fire, and the derby's toss arrives as soon as a fastball. Run from anywhere, after the stamp and the tests.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-56/publish.sh"
  $J/page/page.html $J/page/README.md $J/page/derby/{derby.js,fire.js,mode.js} $J/page/main/{ball.js,pitch-loop.js,render.js,version.js,physics-adapter.js,pitch-clock.js,pitch-maker.js,panels.js}
  $J/{derby-check,derby-rows,game-spec,spec-table,stats-check}.mjs $J/NOTES-tests.md
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}" ":(exclude)$J/leaderboard/nicknames.js")   # the friends server's word list, no part of this page
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v56: the pitch smokes before it catches fire, and comes at game speed (2026-12-17)

1. The pitch with four homers in a row trails gray smoke, and its stitches glow orange (`page/derby/fire.js`, `page/main/ball.js`). The smoke is in the 3D scene, drawn before the zone's lines and the ball, so it covers neither. Both run on the pitch's own clock (`pitch.clock`, `page/main/pitch-loop.js`). `Derby.smokes` (`page/derby/derby.js`) is the rule; `derby-check.mjs` and `shoot.mjs game` cover it.
2. A pitch thrown while the ball is lit keeps version 55's flames. The fire's drawing moved out of `page/derby/mode.js` into `page/derby/fire.js`, unchanged.
3. The derby's pitch reaches the plate in about 419 ms, as Swing Away's fastball does, where it took 579. The arm still tosses at 68 mph and the bat meets a 68 mph ball: only the speed the pitch is seen at changed (`haste`, `page/main/physics-adapter.js`), and the screen names that speed. A tap as many ms early or late counts as it does in Swing Away. `derby-rows.mjs` D1 and D5 and `stats-check.mjs` cover it.
4. The computer players' rounds were played again and came out the same, so `leaderboard/rivals.js` and every saved score stand.
5. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v56: the pitch smokes before it catches fire, and comes at game speed (bb-1664, bb-1665, bb-1666) | builder | claude-opus-5-5 | - | - | - | live; $COUNTS; no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v56: smoke before the fire, and game-speed derby pitches

In the derby, the pitch that can light the ball trails smoke and its stitches
glow. Once the ball is lit, pitches fly in on fire as before. The derby's
pitches now reach the plate as soon as Swing Away's fastball does, so the
timing is the same in both. The bat still meets the same soft toss, so
distances and the leaderboard are unchanged.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":56' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=56" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
