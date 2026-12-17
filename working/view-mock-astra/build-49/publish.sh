#!/usr/bin/env bash
set -e
J=working/view-mock-astra
cd /e/dev/defensive-iq
cat >> .claude/jobs/review-later.md <<'EOF'

## v49: nine hitters, saved stats and baseball cards (2026-12-16)

1. New block `lineup` (pure: the order, what an at-bat is worth, the saved book) with its own `lineup-check.mjs`; the cards and who is up live in the page's "The lineup at the plate" section; a `cards` browser spec.
2. Tin League's play layer now takes the men in the play: speed was an input already, aggressiveness sets the margin a runner wants (`Runners.margin_of`: 0.3 s at 50 as before, 0.6 at 0, none at 100). Bases hold each man's place in the order, so runs go to the man who scored.
3. Contact and timing are ratings on his card. Timing: half a miss counts at 50, as the slider's 50% did; a quarter near 99.
4. Work the Count keeps one batter, the slugger at 50 / 50, as it played before. The proofs pin that same batter.
5. Not reviewed: a saved book open in two tabs (the last one to write wins); RBI on an error (the Count has no errors); caution only at decisions, not at tags.
EOF
echo '| 2026-12-16 | the Count v49: nine-man lineup, per-player stats, baseball cards, score in the score bug (bb-1619 to bb-1627) | orchestrator | claude-opus-5-5 | - | - | - | live; 8 node checks and 13 browser specs pass; no separate review |' >> .claude/jobs/ledger.md
git add $J/index.html $J/version.json $J/play-check.mjs $J/lineup-check.mjs $J/forgive-proof.mjs $J/shoot.mjs $J/cards .claude/jobs/review-later.md .claude/jobs/ledger.md .claude/lessons/orchestrator.md \
  $J/build-49/{patch.mjs,lineup.js,cards-ui.js,cards.css,add-spec.mjs,bones.mjs,fix-forgive.mjs,publish.sh,prompt-players.txt,start-astra.md} $J/build-49/parts/{body.mjs,export.mjs,view.py,pieces.mjs,measure24.py,checkpoint.py,prompt.txt,prompt-1-head.txt} $J/build-49/parts/ref/24.json
git diff --cached --stat | tail -40
git commit -q -F - <<'EOF'
The Count v49: nine hitters, stats kept for each, and baseball cards

Swing Away bats a nine-man order. Each hitter has his own contact, timing,
power, speed and aggressiveness; the last two now reach the runners in Tin
League's play layer. His numbers start at zero, stay on the device and reset
one player at a time. A tap on a name opens his card, a tap on the card turns
it over, and Back closes it. The score takes the count's place in the bar.

Also the kit for modeling new players one part at a time (build-49/parts).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
git push -q origin main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":49' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=49" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
for p in bat-load bat-finish bat-stance bat-portrait pit-lift; do curl -s -o /dev/null -w "$p %{http_code}\n" "$U/cards/$p.jpg"; done
