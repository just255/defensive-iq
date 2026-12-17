#!/usr/bin/env bash
# Version 55: the fire lights at the bat. Run from anywhere, after the stamp and the tests.
# It refuses a page that has not passed every test (node test-all.mjs <prefix>), a missing path, and a changed source of the
# page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-55/publish.sh"
  $J/page/derby/{derby.js,mode.js} $J/page/main/{follow-camera.js,version.js} $J/leaderboard/{friends.js,spec.mjs}
  $J/derby-check.mjs $J/game-spec.mjs $J/NOTES-tests.md $J/page/README.md
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v55: the fire lights at the bat (2026-12-17)

1. The flash and the embers play once, at contact, on the homer that lights the ball: the fifth in a row (`page/derby/mode.js`). No homer has them at the wall any more. That same ball burns through its whole flight, and its contact shake counts as a lit one. Distances are the same: the faster exit still starts with the next ball. `Derby.lights` (`page/derby/derby.js`) is the rule; `derby-check.mjs` covers it, and `shoot.mjs game` reads the fire off the screen.
2. The embers spread about 1.7 times as wide as they did at the wall, and almost three times as fast, because the camera is a few meters from it. It runs on the play's clock.
3. The comparison address `?shot=up` is gone: the low homer camera is the only one (`page/main/follow-camera.js`).
4. Only the specs this change reaches were run: `derby`, `leaderboard`, `follow` and `game`, with `page-check.mjs` and `derby-check.mjs`. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.
EOF
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v55: the fire lights at the bat (bb-1657, bb-1658) | builder | claude-opus-5-5 | - | - | - | live; $COUNTS; no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v55: the fire lights at the bat

In the derby, the flash and the embers burst at the bat on the fifth homer in
a row, and that ball burns all the way out. Other homers leave without them.
The fire no longer plays as a homer clears the wall.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":55' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=55" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
