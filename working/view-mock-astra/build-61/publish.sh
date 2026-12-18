#!/usr/bin/env bash
# Version 61: v56's glowing flame comes back on the derby ball, and an empty pick in Work the Count calls a ball.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-61/publish.sh"
  $J/page/main/{version,work-the-count,pitcher,render}.js $J/page/derby/{cinders,cloud,fire,flame,mode,tail}.js
  $J/page/page.html $J/page/README.md
  $J/{NOTES-tests.md,game-spec.mjs,shoot.mjs,spec-table.mjs,rules-check.mjs,flame-check.mjs,flame-pics.mjs}
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v61: v56's flame back, and an empty pick calls a ball (2026-12-17)

1. The lit derby ball burns with v56's soft glows again, not v57's drawn flame or embers: a yellow-white hot spot at the ball, cooling through orange along a tail that fades to nothing; it lies along the ball's path; on a pitch the ball's front quarter stays white (bb-1688, bb-1700, bb-1702). Codex built it over five rounds; `flame-check.mjs` F1-F7 hold its direction, clock, clear front, density and color against v56. The glove's fire before the release is unchanged.
2. Work the Count: no cell picked calls the pitch outside, so a ball earns Location's 25 and a strike earns 0 (bb-1701; `page/main/work-the-count.js`, `rules-check.mjs`).
3. Not reviewed, not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v61: v56 flame back, empty pick calls a ball (bb-1702, bb-1701) | codex | claude-opus-5-5 | - | - | - | live; $COUNTS; Codex built, no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v61: v56's flame back; an empty pick calls a ball

The lit derby ball burns with v56's glows again: a bright core at the
ball, an orange tail fading to its tip, along the ball's path, with the
pitch's front quarter left white. v57's drawn flame and embers are gone
(page/derby/tail.js replaces cinders.js; flame-check.mjs holds it).
Work the Count: no cell picked calls a ball (Location 25; 0 on a strike).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":61' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=61" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
