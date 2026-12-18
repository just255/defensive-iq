#!/usr/bin/env bash
# Version 60: the player card gets a Power slider beside Contact and Timing.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-60/publish.sh"
  $J/page/main/{player-cards,version}.js
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v60: a Power slider on the player card (2026-12-17)

1. The player card's Ratings has a Power slider like Contact and Timing (`page/main/player-cards.js`), for testing the top and bottom of the scale (bb-1698: "I meant sliders in the player cards"). Edits last for the session, as Contact's do.
2. Not reviewed, not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v60: Power slider on the player card (bb-1698) | codex | claude-opus-5-5 | - | - | - | live; $COUNTS; Codex built, no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v60: a Power slider on the player card

The card's Ratings now lets Power be dragged like Contact and Timing,
so the top and bottom of the rating scale can be played.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":60' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=60" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
