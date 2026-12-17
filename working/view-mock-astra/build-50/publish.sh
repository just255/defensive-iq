#!/usr/bin/env bash
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
cat >> .claude/jobs/review-later.md <<'EOF'

## v50: the five pitchers (2026-12-16)

1. New block `staff` (pure): the five men, what each throws and how he leans, what he learns about the batter, and `choose`; `staff-check.mjs` covers it. Pitches, roles, control and velocity are Double Play's starters; composure, plans and leans are the Count's own.
2. How he picks: twelve ideas from his own plan, then a lean (`reads`) toward those that save the most runs against this batter here. With nothing known and nobody on, the plan alone decides. He knows swings and results, never a tap's aim or a pick.
3. A pitch's place: MLB's right-on-right odds (all eight kinds) drawn nearer the middle by the miss he expects, so the table's misses are not counted twice.
4. The season on his card is simulated against average hitters by resampling real 2025 pitches (`build-50/season.mjs`); nothing is typed by hand. Simulated before `SPOT.full` went from 1.8 to 1.3 and not rerun: rerun `season.mjs --write` with the next pitcher change.
5. The old one-pitcher set-up stays as the practice arm: it measures the park and is what the proofs throw.
6. Not reviewed: PLACEHOLDERS in MEMORY and SPOT; the memory is the page's (a refresh forgets); a game has no end, so a new pitcher comes only from the menu or a refresh.
EOF
echo '| 2026-12-16 | the Count v50: five pitchers who learn the batter (bb-1609, bb-1628) | orchestrator | claude-opus-5-5 | - | - | - | live; 9 node checks and 13 browser specs pass; no separate review |' >> .claude/jobs/ledger.md
git add $J/index.html $J/version.json $J/staff-check.mjs $J/stats-check.mjs $J/pitch-check.mjs $J/strategy-cases.mjs $J/shoot.mjs $J/cards .claude/jobs/review-later.md .claude/jobs/ledger.md \
  $J/build-50/{staff.js,tables.mjs,spread.mjs,season.mjs,write-seasons.mjs,probe.mjs,edit.mjs,patch.mjs,fix-tests.mjs,add-slow-fit.mjs,css.mjs,publish.sh,derby-rules.md}
git diff --cached --stat | tail -40
git commit -q -F - <<'EOF'
The Count v50: five pitchers who learn the batter

Power, Ground ball, Painter, Chaser and Crafty take the mound, a new one each
game, with Double Play's pitches, control and velocity and a plan of their own.
Each leans toward the pitch that would do best against this batter in this
spot, from what he has seen him swing at, take and hit; Crafty adjusts most.
His card has his plan, how to beat him, what he has noticed, and a season
simulated from his ratings. Work the Count asks about his own four or five
pitches.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":50' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=50" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
for p in pit-lift pit-finish pit-set pit-release pit-drive; do curl -s -o /dev/null -w "$p %{http_code}\n" "$U/cards/$p.jpg"; done
