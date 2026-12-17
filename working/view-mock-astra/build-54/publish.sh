#!/usr/bin/env bash
# Version 54: real scores on the derby board. Run from anywhere, after the stamp and the full suite.
# It refuses a page that has not passed every test (node test-all.mjs <prefix>), a missing path, and a changed source of the
# page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-54/publish.sh"
  $J/leaderboard/{friends.js,screen.js,board.css,spec.mjs}
  $J/page/page.html $J/page/derby/mode.js $J/page/main/version.js
  $J/leaderboard-check.mjs $J/NOTES-tests.md
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v54: real scores on the derby board (2026-12-17)

1. Real people's scores are typed by hand into the new `leaderboard/friends.js` and shown to everyone who plays: a third source of the derby's board (`page/derby/mode.js`). Nothing is sent anywhere. `leaderboard-check.mjs` checks every typed row.
2. A real person's row is gold with a star before the name, on the full board and on the card that ends a round (`screen.js`, `board.css`); the small line under his name is the hitter he used. "You" keeps its look. The full board is up to 25 px taller (720), so its 13 rows fit a 412x807 phone. `shoot.mjs leaderboard` covers both, with a row of its own.
3. Not reviewed (owner bb-1572, bb-1610).
EOF
COUNTS=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).tests;console.log(t.filter(x=>x.endsWith("-check.mjs")).length+" node checks and "+t.filter(x=>x.startsWith("shoot.mjs ")).length+" browser specs")' $J/build-18/passed.json)
echo "| 2026-12-17 | the Count v54: real scores on the derby board (bb-1572, bb-1610) | builder | claude-opus-5-5 | - | - | - | live; $COUNTS pass; no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v54: real scores on the derby board

The derby's leaderboard shows a real person's best round beside the computer
players', with the hitter he used. His row is gold with a star before the
name, on the full board and on the card that ends a round. The board is a
little taller, so every row fits on a common phone.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":54' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=54" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
