#!/usr/bin/env bash
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
cat >> .claude/jobs/review-later.md <<'EOF'

## v48: the pitcher picks his spot by odds (2026-12-16)

1. Tin League's fixed target per count (heart at 0-0, waste at 0-2, always the away side) is gone. `PitchSpots` in the tl-pitching block draws how far off the middle by the count, then which way by the pitch; both tables are where 43,550 MLB pitches of ten 2025 days went (`build-48/make-tables.mjs`).
2. Before, 0-0 was 100% strikes and 95% over the heart, 0-2 was 0% strikes; now 51% and 29%, and 33% (MLB 54%, 30%, 33%): `build-48/by-count-v47.txt`, `by-count-v48.txt`.
3. Not changed: which pitch he throws. He throws fewer fastballs than MLB at 3-0 (52% against 93%) and 3-1 (52% against 77%).
4. Checks: pitch-check P2 and P9 and strategy S2, S12 and S13 tested the old target and are retired; P3, S4 and S5 now test the odds. v47's page fails the new pitch-check.
5. Not reviewed: how a ring drawn evenly inside a band compares with the real spread inside it; a left-handed batter (mirrored, no batter uses it yet).
EOF
echo '| 2026-12-16 | the Count v48: the pitcher picks his spot by odds, and the player cards mock (bb-1619) | orchestrator | claude-opus-5-5 | - | - | - | live; 7 node checks and 12 browser specs pass; no separate review |' >> .claude/jobs/ledger.md
git add $J/index.html $J/version.json $J/pitch-check.mjs $J/shoot.mjs $J/strategy-cases.mjs .claude/jobs/review-later.md .claude/jobs/ledger.md \
  $J/build-48/mlb-pitches.mjs $J/build-48/by-count.mjs $J/build-48/by-count-v47.txt $J/build-48/by-count-v48.txt $J/build-48/where.mjs $J/build-48/make-tables.mjs \
  $J/build-48/make-cards.mjs $J/build-48/card-shots.mjs $J/build-48/field.jpg $J/build-48/cards.html
git diff --cached --stat | tail -18
git commit -q -F - <<'EOF'
The Count v48: the pitcher picks his spot by odds, not one target per count

Every 0-0 pitch was aimed at the heart of the plate, and the pitcher misses by
inches, so first pitches were 100% strikes. PitchSpots now draws how far off
the middle by the count and which way by the pitch, from where MLB's pitches
went in 2025: 0-0 is 51% strikes against MLB's 54%.

Also a tappable mock of the batter and pitcher cards (build-48/cards.html).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":48' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=48" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
curl -s -o /dev/null -w 'cards %{http_code}\n' "$U/build-48/cards.html"
