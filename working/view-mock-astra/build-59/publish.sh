#!/usr/bin/env bash
# Version 59: two control schemes (Tap default, Hold and release with auto-aim) and the swing-type label. Run from anywhere, after the stamp and the tests.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-59/publish.sh"
  $J/page/page.html $J/page/blocks/{hold,tl-physics}.js
  $J/page/main/{hold-ring,opening-choices,panels,physics-adapter,pitch-loop,settings,taps,version,work-the-count,batting-options}.js
  $J/page/styles/{feedback,settings,wide-screen,work-the-count}.css
  $J/{derby-rows.mjs,game-spec.mjs,hold-check.mjs,shoot.mjs,spec-table.mjs,tables-check.mjs}
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v59: Tap or Hold and release, auto-aim, and the swing-type label (2026-12-17)

1. Settings > Controls: Tap (default) or Hold and release, in the derby and Swing Away; Work the Count unchanged (bb-1693 to bb-1697).
2. Tap: the touch swings and aims. Derby always Power; Swing Away takes Contact / Normal / Power from a picker set before the pitch (starts on Normal).
3. Hold and release: the hold sets the swing type, release swings, the finger does not aim. Auto-aim is Tin League's CPU rule (batter_ai.gd:58): the ball's plate crossing plus a normal miss, sigma 4.5 - 2.0 x contact/99 in per axis, times the swing's share (.75 / 1 / 1.35), through the zone clamp; then the bat moves for the hit type (about 0 / 17 / 28 deg). Derby always Fly ball; Swing Away picks Ground / Line / Fly (starts on Line drive).
4. After each swing a label shows its type and, for a hold, the held ms (`page/main/panels.js`).
5. Built by Codex; one game-spec tolerance loosened (aim 1e-5 to 1e-3 m). Not reviewed, not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v59: Tap / Hold and release controls, auto-aim, swing label (bb-1693 to bb-1697) | codex | claude-opus-5-5 | - | - | - | live; $COUNTS; Codex built, no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v59: tap or hold controls, auto-aim, swing label

Settings has a Controls choice. Tap (the default) swings and aims on the
touch, with power from a picker in Swing Away and full power in the derby.
Hold and release loads power with the hold and aims automatically from the
hitter's contact rating, for the hit type picked (fly ball in the derby).
A label after each swing names its type and how long it was held.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":59' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=59" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
