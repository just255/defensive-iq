#!/usr/bin/env bash
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
(cd $J && node test-all.mjs --passed)
FILES=(
  $J/index.html $J/version.json $J/shoot.mjs $J/derby-check.mjs $J/staff-check.mjs .claude/jobs/review-later.md .claude/jobs/ledger.md
  $J/build-49/start-astra.md $J/build-49/parts/{prompt-5-arm-hand.txt,prompt-6-shoe.txt,prompt-7-helmet.txt} $J/build-50/derby-rules.md
  $J/build-51/{derby.js,mode.js,derby.css,signs.mjs,patch.mjs,edit.mjs,add-spec.mjs,chase.mjs,beyond.mjs,fix-burst.mjs,low-shot.mjs,low-shot2.mjs,frames.mjs,fuzz-add.mjs,sweeper.mjs,publish.sh}
  $J/{rules-check.mjs,game-spec.mjs,test-all.mjs,new-publish.sh,NOTES-tests.md}
  $J/build-51/five.mjs
)
# git add with one missing path stages nothing, so name the missing one before anything is written
for f in "${FILES[@]}"; do [ -e "$f" ] || { echo "missing: $f"; exit 1; }; done
cat >>.claude/jobs/review-later.md <<'EOF'

## v51: Home Run Derby and Swing Away's two modes (2026-12-17)

1. New block `derby` (pure rules and records; `derby-check.mjs`) and `derbyMode` on the page. Source files: `build-51/derby.js`, `mode.js`, `derby.css`; `edit.mjs` puts them into the page.
2. A homer plays on past the wall in the derby only (`flyOn` wraps the play's `sample`), and the follow camera watches the ball there, not the grass under it (`DERBY_RISE`, `DERBY_LOOK`). Other modes keep Tin League's follow.
3. A lit ball leaves 6% faster: the one place a result is pushed, by the owner's ruling (bb-1637).
4. Fixed: a new game after a play that moved the pitcher measured his fastball from where he stood and could throw an error (live in v50).
5. Fixed: the sweeper (Brannigan's) had no physics row since v50: every one thrown stopped the game, and no swing against him in Work the Count went off. `staff-check.mjs` now flies every kind; `shoot.mjs fuzz` plays Work the Count at random against all five.
6. A derby homer is first seen from the dirt behind the plate, then the camera races to the follow (`LOW_SHOT`); `?shot=up` only looks up from where it is, for the owner to compare.
7. Every mode: dark ground now reaches the painted city behind the park, where a high camera saw a gap.
EOF
COUNTS=$(node -e 'const t=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).tests;console.log(t.filter(x=>x.endsWith("-check.mjs")).length+" node checks and "+t.filter(x=>x.startsWith("shoot.mjs ")).length+" browser specs")' $J/build-18/passed.json)
echo "| 2026-12-17 | the Count v51: Home Run Derby, Swing Away sub-menu (bb-1629, bb-1637) | orchestrator | claude-opus-5-5 | - | - | - | live; $COUNTS pass; no separate review |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v51: Home Run Derby

Swing Away now opens two modes, Exhibition and Home Run Derby. Ten outs, scored
in feet. Five homers in a row set the ball on fire: it leaves the bat faster and
burns until the streak ends. A homer is seen from the dirt behind the plate, then the
camera races after it over the wall. Records stay on the phone.

Fixes the sweeper, which had no physics since v50: one thrown stopped the
game, and no swing at its pitcher went off in Work the Count. Also fixes an
error when a new game followed a play that moved the pitcher.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":51' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=51" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
