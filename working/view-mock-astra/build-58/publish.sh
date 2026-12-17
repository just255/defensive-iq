#!/usr/bin/env bash
# Version 58: hold for power, the settings sheet, and mid-gray derby smoke. Run from anywhere, after the stamp and the tests.
# It refuses a page whose tests have not all passed, or whose files changed since (node test-all.mjs <prefix>), a missing path,
# and a changed source of the page that FILES leaves out, before it writes anything.
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json .claude/jobs/review-later.md .claude/jobs/ledger.md
  "$J/build-58/publish.sh"
  $J/page/page.html $J/page/README.md $J/page/derby/{fire,mode}.js
  $J/page/main/{advance,controls,menu,open-page,opening-choices,overlay,panels,pitch-loop,settings,swing-clip,taps,work-the-count,version,hold-ring,tuning}.js
  $J/page/blocks/{hold,ring-size}.js $J/page/styles/{field,settings}.css
  $J/{NOTES-tests.md,contact-probe.mjs,coverage.mjs,derby-rows.mjs,game-spec.mjs,rules-check.mjs,shoot.mjs,spec-table.mjs,tables-check.mjs,tap-timing-proof.mjs,hold-check.mjs}
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names, and the tools that
# build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
SOURCES=$(cd $J && node --input-type=module -e 'import { pagePieces } from "./build-page.mjs"; for (const top of new Set(pagePieces(".").map(({ file }) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
cat >> .claude/jobs/review-later.md <<'EOF'

## v58: hold for power, the settings sheet, and mid-gray smoke (2026-12-17)

1. Holding the press grows a ring; a longer hold gives more power and a later swing (`page/main/hold-ring.js`, `page/blocks/hold.js`, `ring-size.js`).
2. A Settings sheet holds the tuning values (`page/main/settings.js`, `tuning.js`, `page/styles/settings.css`).
3. The derby smoke is mid-gray, halfway between v56's light gray and v57's near black (`page/derby/fire.js`).
4. The game spec finishes the stepped pitch before opening the batter card (test only; the card was fine in play).
5. Not reviewed, and not seen on a real phone.
EOF
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| 2026-12-17 | the Count v58: hold for power, settings sheet, mid-gray smoke (smoke bb-1688) | codex | claude-opus-5-5 | - | - | - | live; $COUNTS; Codex built, no review round |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v58: hold for power, a settings sheet, gray smoke

Holding the swing press grows a ring for more power. A settings sheet
holds the tuning values. The derby smoke is mid-gray. The game spec now
finishes the pitch before it opens the batter card.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":58' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=58" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
