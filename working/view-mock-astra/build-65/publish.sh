#!/usr/bin/env bash
# Version 65 of the Count: timing decides on Standard, the page can aim a tap, and the derby's hitter can be changed before and during a round.
# All of v65 sits in the worktree E:/dev/defensive-iq-swing65 (branch swing65, cut from the live main). This runs there and pushes swing65 to
# origin's main. The local main, with its records that are not published, is neither read nor pushed.
# It goes live the moment it is run: only after the owner's yes. Fill in the three lines under WHAT THE YES BRINGS first. Run from anywhere.
# Before it writes anything it refuses: one of those three empty or not filled in, another branch, records that already hold v65, something
# already staged, an origin/main that this branch does not hold, a page whose tests have not all passed or whose files changed since
# (node test-all.mjs <prefix>), a missing path, a changed source of the page or any other changed file that FILES leaves out, and a listed file
# with a Windows user-folder path or an email address in it.
set -e
# ---- WHAT THE YES BRINGS ----
DATE="2026-12-24"
YES="bb-2115"
REVIEW="fresh work review PASS, no P1; not tried on a real phone by us"
UNFILLED=$(grep -nE '^[A-Z]+="(<[^"]*>)?"' "${BASH_SOURCE[0]}" || true)
[ -z "$UNFILLED" ] || { echo "not filled in yet:"; echo "$UNFILLED"; exit 1; }

J=working/view-mock-astra
BRANCH=swing65
cd /e/dev/defensive-iq-swing65
[ "$(git symbolic-ref --short HEAD)" = "$BRANCH" ] || { echo "this folder is not on the branch $BRANCH"; exit 1; }
for record in review-later.md ledger.md; do
  ! grep -qE '^## v65:|the Count v65:' .claude/jobs/$record || { echo "$record already holds v65: an earlier run stopped partway, look at git log and git status first"; exit 1; }
done
STAGED=$(git diff --cached --name-only)
[ -z "$STAGED" ] || { echo "already staged, so it would go along:"; echo "$STAGED"; exit 1; }
# origin's main only ever moves forward: what is live now has to be part of what goes out.
holds_live() {
  git fetch -q origin main
  git merge-base --is-ancestor origin/main HEAD || { echo "origin/main has moved on: $(git log --oneline -1 origin/main) is not in $BRANCH"; exit 1; }
}
holds_live
(cd $J && node test-all.mjs --passed)
FILES=(
  # the page, the records and this script
  $J/index.html
  $J/version.json
  .claude/jobs/review-later.md
  .claude/jobs/ledger.md
  $J/build-65/publish.sh
  # the page's parts
  $J/page/README.md
  $J/page/blocks/lineup.js
  $J/page/blocks/tl-physics.js
  $J/page/derby/derby.css
  $J/page/derby/derby.js
  $J/page/derby/hitter-card.css
  $J/page/derby/hitter-card.js
  $J/page/derby/mode.js
  $J/page/derby/step-out.css
  $J/page/derby/step-out.js
  $J/page/derby/words.js
  $J/page/main/advance.js
  $J/page/main/aim-choice.js
  $J/page/main/aim-setting.js
  $J/page/main/ball.js
  $J/page/main/bat-turn.js
  $J/page/main/bat.js
  $J/page/main/batter.js
  $J/page/main/batting-options.js
  $J/page/main/best-moment.js
  $J/page/main/card-face.js
  $J/page/main/controls.js
  $J/page/main/device-store.js
  $J/page/main/elements.js
  $J/page/main/fielders-and-runners.js
  $J/page/main/figure-kit.js
  $J/page/main/finish-pitch.js
  $J/page/main/gloves-and-shoes.js
  $J/page/main/hit-oval.js
  $J/page/main/hitting-choice.js
  $J/page/main/hitting-setting.js
  $J/page/main/imports.js
  $J/page/main/kept-choice.js
  $J/page/main/level.js
  $J/page/main/lineup-at-the-plate.js
  $J/page/main/menu.js
  $J/page/main/mesh-kit.js
  $J/page/main/open-page.js
  $J/page/main/overlay.js
  $J/page/main/panels.js
  $J/page/main/physics-adapter.js
  $J/page/main/pitch-loop.js
  $J/page/main/play-figures.js
  $J/page/main/play-words.js
  $J/page/main/play.js
  $J/page/main/player-cards.js
  $J/page/main/player-figures.js
  $J/page/main/result-card.js
  $J/page/main/review-bat.js
  $J/page/main/review-contact.js
  $J/page/main/review-tags.js
  $J/page/main/settings.js
  $J/page/main/swing-aim.js
  $J/page/main/swing-clip.js
  $J/page/main/swing-marks.js
  $J/page/main/swing-scales.js
  $J/page/main/tag-placement.js
  $J/page/main/taps.js
  $J/page/main/tuning.js
  $J/page/main/uniform.js
  $J/page/main/version.js
  $J/page/main/work-the-count.js
  $J/page/page.html
  $J/page/styles/camera.css
  $J/page/styles/cards.css
  $J/page/styles/feedback.css
  $J/page/styles/field.css
  $J/page/styles/later-touches.css
  $J/page/styles/players-strip.css
  $J/page/styles/review-tags.css
  $J/page/styles/scoreboard.css
  $J/page/styles/settings.css
  $J/page/styles/slow-button.css
  $J/page/styles/wide-screen.css
  $J/page/styles/work-the-count.css
  # the modules it loads, with the drawn player's sources
  $J/geom/batting.mjs
  $J/geom/geom-contact.mjs
  $J/geom/geom-flight.mjs
  $J/geom/swing-carry.mjs
  $J/geom/swing-geom.mjs
  $J/player/.gitignore
  $J/player/build.mjs
  $J/player/package-lock.json
  $J/player/package.json
  $J/player/player.mjs
  $J/player/sources-hash.mjs
  $J/player/src/assembly.mjs
  $J/player/src/bat-figure.mjs
  $J/player/src/choices/choices.mjs
  $J/player/src/choices/cloth.mjs
  $J/player/src/choices/colors.mjs
  $J/player/src/choices/gear-kinds.mjs
  $J/player/src/choices/labels.mjs
  $J/player/src/choices/numbers-text.mjs
  $J/player/src/choices/player.mjs
  $J/player/src/choices/sliders.mjs
  $J/player/src/dressing.mjs
  $J/player/src/figure-mesh.mjs
  $J/player/src/gear/contours.mjs
  $J/player/src/gear/gear-choices.mjs
  $J/player/src/gear/gear-looks.mjs
  $J/player/src/gear/knuckle-pads.mjs
  $J/player/src/gear/logo-paths.mjs
  $J/player/src/gear/logos.mjs
  $J/player/src/gear/maps.mjs
  $J/player/src/gear/noise.mjs
  $J/player/src/gear/paint-tools.mjs
  $J/player/src/gear/paint.mjs
  $J/player/src/gear/part-colors.mjs
  $J/player/src/gear/parts-in-use.mjs
  $J/player/src/gear/patterns.mjs
  $J/player/src/gear/patterns/bat-bands.mjs
  $J/player/src/gear/patterns/camo.mjs
  $J/player/src/gear/patterns/fade.mjs
  $J/player/src/gear/patterns/glove-panels.mjs
  $J/player/src/gear/patterns/grips.mjs
  $J/player/src/gear/patterns/marble.mjs
  $J/player/src/gear/patterns/shoe-panels.mjs
  $J/player/src/gear/patterns/splatter.mjs
  $J/player/src/gear/patterns/topo.mjs
  $J/player/src/gear/patterns/wood.mjs
  $J/player/src/gear/shoe-edges.mjs
  $J/player/src/gear/swatches.mjs
  $J/player/src/index.mjs
  $J/player/src/mesh-shape.mjs
  $J/player/src/motion/bat-pose.mjs
  $J/player/src/motion/blend.mjs
  $J/player/src/motion/clip-map.mjs
  $J/player/src/motion/clip-pose.mjs
  $J/player/src/motion/clip-rest.mjs
  $J/player/src/motion/close-hand.mjs
  $J/player/src/motion/cuff.mjs
  $J/player/src/motion/elbow.mjs
  $J/player/src/motion/feet.mjs
  $J/player/src/motion/figure-motion.mjs
  $J/player/src/motion/hold.mjs
  $J/player/src/motion/reach.mjs
  $J/player/src/motion/size.mjs
  $J/player/src/motion/soles.mjs
  $J/player/src/motion/swing-facts.mjs
  $J/player/src/motion/swing-lift.mjs
  $J/player/src/motion/turns.mjs
  $J/player/src/muscles.mjs
  $J/player/src/painted-figure.mjs
  $J/player/src/pieces/abdomen.mjs
  $J/player/src/pieces/arm.mjs
  $J/player/src/pieces/bat.mjs
  $J/player/src/pieces/bat_grip.mjs
  $J/player/src/pieces/bat_hold.mjs
  $J/player/src/pieces/batting_cuff.mjs
  $J/player/src/pieces/batting_fingers.mjs
  $J/player/src/pieces/batting_glove.mjs
  $J/player/src/pieces/batting_hand.mjs
  $J/player/src/pieces/batting_map.mjs
  $J/player/src/pieces/batting_palm.mjs
  $J/player/src/pieces/beard_short.mjs
  $J/player/src/pieces/body.mjs
  $J/player/src/pieces/brows.mjs
  $J/player/src/pieces/cap.mjs
  $J/player/src/pieces/chest.mjs
  $J/player/src/pieces/eyes.mjs
  $J/player/src/pieces/glove.mjs
  $J/player/src/pieces/glove_closed.mjs
  $J/player/src/pieces/hair_short.mjs
  $J/player/src/pieces/hair_swept.mjs
  $J/player/src/pieces/hand.mjs
  $J/player/src/pieces/hang.mjs
  $J/player/src/pieces/head-neck.mjs
  $J/player/src/pieces/head-shapes.mjs
  $J/player/src/pieces/head.mjs
  $J/player/src/pieces/helmet.mjs
  $J/player/src/pieces/laid.mjs
  $J/player/src/pieces/lay.mjs
  $J/player/src/pieces/legguard.mjs
  $J/player/src/pieces/mask.mjs
  $J/player/src/pieces/mitt.mjs
  $J/player/src/pieces/mitt_block.mjs
  $J/player/src/pieces/mouth.mjs
  $J/player/src/pieces/moved-by.json
  $J/player/src/pieces/muscles.mjs
  $J/player/src/pieces/neck.mjs
  $J/player/src/pieces/nose.mjs
  $J/player/src/pieces/palettes.json
  $J/player/src/pieces/pelvis.mjs
  $J/player/src/pieces/pieces.mjs
  $J/player/src/pieces/protector.mjs
  $J/player/src/pieces/rays.mjs
  $J/player/src/pieces/shapes.mjs
  $J/player/src/pieces/shin.mjs
  $J/player/src/pieces/shoe.mjs
  $J/player/src/pieces/shoe_cleats.mjs
  $J/player/src/pieces/shoe_collar.mjs
  $J/player/src/pieces/shoe_laces.mjs
  $J/player/src/pieces/shoe_last.mjs
  $J/player/src/pieces/shoe_midsole.mjs
  $J/player/src/pieces/shoe_sole.mjs
  $J/player/src/pieces/shoe_tongue.mjs
  $J/player/src/pieces/shoe_upper.mjs
  $J/player/src/pieces/shoe_zones.mjs
  $J/player/src/pieces/thigh.mjs
  $J/player/src/pieces/wear.mjs
  $J/player/src/runner-figure.mjs
  $J/player/src/save.mjs
  $J/player/src/skins.mjs
  $J/player/src/stride.mjs
  $J/player/src/swing-figure.mjs
  $J/player/src/watched.mjs
  # the leaderboard
  $J/leaderboard/rivals.js
  $J/leaderboard/spec.mjs
  # what builds, stamps, checks and publishes the page, and the notes
  $J/NOTES-tests.md
  $J/aim-check.mjs
  $J/aim-spec.mjs
  $J/backstop-check.mjs
  $J/build-54/proof.mjs
  $J/build-page.mjs
  $J/contact-probe.mjs
  $J/cost-spec.mjs
  $J/derby-check.mjs
  $J/derby-hitter-spec.mjs
  $J/derby-ratings-check.mjs
  $J/derby-rows.mjs
  $J/drawn-batter-spec.mjs
  $J/field-spot-spec.mjs
  $J/flame-check.mjs
  $J/flame-pics.mjs
  $J/forgive-proof.mjs
  $J/game-spec.mjs
  $J/gpu-lost-check.mjs
  $J/hitting-check.mjs
  $J/hitting-spec.mjs
  $J/hold-check.mjs
  $J/lineup-check.mjs
  $J/new-publish.sh
  $J/page-call.mjs
  $J/page-check.mjs
  $J/physics-check.mjs
  $J/play-check.mjs
  $J/player-check.mjs
  $J/real-check.mjs
  $J/results-spec.mjs
  $J/rules-check.mjs
  $J/shoot.mjs
  $J/spec-table.mjs
  $J/stand-in-page.mjs
  $J/stats-check.mjs
  $J/sweet-spot-check.mjs
  $J/swing-by-hand.mjs
  $J/swing-check.mjs
  $J/tables-check.mjs
  $J/tap-timing-proof.mjs
  $J/test-record.mjs
  $J/tl-blocks.mjs
  $J/turn-check.mjs
  $J/version.mjs
)
# Changed or new in this folder and left out on purpose: pictures, run logs, mocks and what browsers and proofs left behind.
# Anything else that is changed has to be in FILES. A star here also takes the folders below.
LEFT_OUT=(
  "$J/shots/*.png"
  "$J/build-18/*.txt" "$J/build-18/*.rc" "$J/build-18/*.err" "$J/build-18/*.log"   # logs of the test runs, msg.txt too
  "$J/build-18/passed.json" "$J/build-18/rivals-before-v65.js" "$J/build-18/sw65p-nobuffer/stop"
  "$J/build-25/wall.png"
  "$J/build-63/*"
  "$J/.headless-*/*"
  "$J/.proof-*/*"
  ".proof-result-codex/*"
)
# git add with one missing path stages nothing, so name the missing one before anything is written (a removed file git still has is fine)
for f in "${FILES[@]}"; do [ -e "$f" ] || git ls-files --error-unmatch -- "$f" > /dev/null 2>&1 || { echo "missing: $f"; exit 1; }; done
# The page never goes live without what builds it: the top folder or file of every part page/page.html names and of every module
# the page loads, and the tools that build, stamp and check the page. One of them that is changed, new or removed has to be in FILES.
# A module that is not there at all stops it here, by name.
SOURCES=$(cd $J && node --input-type=module -e 'import { pageModules, pagePieces } from "./build-page.mjs"; for (const top of new Set([...pagePieces(".").map(({ file }) => file), ...pageModules(".")].map((file) => file.split("/")[0]))) console.log(process.argv[1] + "/" + top);' $J)
UNLISTED=$(git status --porcelain --untracked-files=all -- $SOURCES $J/{build-page,read-text,version,page-check,tl-blocks,test-all,test-record,spec-table,coverage,run-checks}.mjs "${FILES[@]/#/:(exclude)}")
[ -z "$UNLISTED" ] || { echo "changed, but not in FILES:"; echo "$UNLISTED"; exit 1; }
# Every other changed, new or removed file too, the checks and the notes with them: in FILES, or in LEFT_OUT.
UNNAMED=$(git status --porcelain --untracked-files=all -- . "${FILES[@]/#/:(exclude)}" "${LEFT_OUT[@]/#/:(exclude)}")
[ -z "$UNNAMED" ] || { echo "changed, but neither in FILES nor in LEFT_OUT:"; echo "$UNNAMED"; exit 1; }
# The repo is public: no path into a Windows user folder and no email address but the one the commit message is signed with.
PRESENT=()
for f in "${FILES[@]}"; do [ ! -e "$f" ] || PRESENT+=("$f"); done
private() { grep -aHnoiE "$1" -- "${PRESENT[@]}" || [ $? -eq 1 ]; }   # 1 is "nothing found"; a file it cannot read stops the script
PATHS=$(private '[a-z]:[\\/]+users[\\/]+[^\\/ ]*|/[a-z]/users/[^/ ]*|\b[a-z]--users-[a-z0-9_-]*')
MAILS=$(private '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}')
PRIVATE=$(printf '%s\n' "$PATHS" "$MAILS" | grep -v -e ':noreply@anthropic\.com$' -e '^$' || true)
[ -z "$PRIVATE" ] || { echo "a user-folder path or an email address in a listed file:"; echo "$PRIVATE"; exit 1; }

printf '\n## v65: timing decides, the page can aim, and changing the derby hitter (%s)\n\n' "$DATE" >> .claude/jobs/review-later.md
cat >> .claude/jobs/review-later.md <<'EOF'
1. Standard stays the default hitting. When the page aims, timing decides: its miss is small on time and grows to the whole miss at 65 ms early or late. The approach picks the kind of hit (Ground ball, Line drive, Fly ball), and the contact rating decides how close the hit comes to it: a perfectly timed swing keeps a quarter of the page's miss (`page/main/swing-aim.js`, `tuning.js`; `aim-check.mjs`).
2. Settings > Aim: Automatic (the default) or Where I tap. Before, a tap always aimed where the finger was. A hold is always aimed by the page, and Work the Count still asks him to guess the spot (`page/main/aim-choice.js`, `aim-setting.js`; `aim-check.mjs`).
3. The approach is a menu on the field, in place of the pickers under it: the swing (Contact, Normal, Power), the kind of hit, or both, whichever the controls leave to him (`page/main/batting-options.js`; `hitting-check.mjs`).
4. Settings > Hitting: Standard, or New (testing), which works out where the bat and the ball meet. For a fly ball the bat is sent a little under the ball there; that fly swing is in New only (`geom/`, `page/main/physics-adapter.js`; `swing-check.mjs`).
5. New hitting has a reach and a sweet spot inside it, both bigger with a better contact rating. A swing aimed inside the sweet spot counts as one on the ball, and one outside the reach misses. Camera > Adjust > Swing geometry draws both as rings; they are off until he turns them on (`page/main/hit-oval.js`; `sweet-spot-check.mjs`).
6. Home Run Derby starts at the hitter's screen: pick one of the nine and change his contact, timing and power. Step out opens the same card during a round, after the pitch that is on its way, and the round is kept. Another hitter starts a new round. A round with changed ratings counts for neither the record nor the leaderboard, and the screen says so (`page/derby/step-out.js`, `hitter-card.js`; `derby-ratings-check.mjs`, `derby-hitter-spec.mjs`).
7. The result card is on the field: a short result, the exit speed and launch angle in color, and the timing in ms. Tags on the picture name the pitch and say how far off the aim was. The two player cards are on the field too, and Slow x4 is in Settings (`page/main/result-card.js`, `review-tags.js`; `page-check.mjs`, `field-spot-spec.mjs`).
8. The man at the plate and on the bases is a new drawn player (`player/`, `page/main/player-figures.js`; `player-check.mjs`, `drawn-batter-spec.mjs`).
9. The computer players' derby rounds on the leaderboard were played again: Boone Maddox and Deshawn Pike score about what they did, the other nine less (`leaderboard/rivals.js`).
10. Timing and the pitch's location alone decide which way a hit goes, the same for every hitter, every kind of hit and both hittings. On time, a middle pitch goes up the middle, an inside one to the pull side and an outside one the other way. An early swing pulls it and a late one sends it the other way: on a middle pitch about 50 ms either way is still fair (`page/main/bat-turn.js`, `geom/`; `turn-check.mjs`).
11. Known and left as it is: on Standard a well-timed Fly ball swing is a homer more often than in v64, so older derby scores do not compare.
EOF
echo "12. Review: $REVIEW" >> .claude/jobs/review-later.md
# What ran for this version, and what is carried from an earlier one: the same line the test run ended with.
COUNTS=$(cd $J && node test-all.mjs --counts)
echo "| $DATE | the Count v65: timing decides, the page can aim, changing the derby hitter ($YES) | claude | claude-opus-5-6 | - | - | - | live; $COUNTS; $REVIEW |" >> .claude/jobs/ledger.md
git add "${FILES[@]}"
git diff --cached --stat | tail -30
git commit -q -F - <<'EOF'
The Count v65: timing decides, the page can aim, changing the derby hitter

On Standard hitting, still the default, timing now decides a swing the
page aims. The approach picks the kind of hit, and the contact rating
decides how close the hit comes to it: a perfectly timed swing keeps a
quarter of the page's miss. Settings has Aim, Automatic or Where I tap,
and Hitting, Standard or New (testing). New works out where the bat and
the ball meet, with a reach, a sweet spot and a fly ball swing of its own.

On both, timing and the pitch's location alone decide which way a hit
goes, the same for every hitter: on a middle pitch about 50 ms either way
is still fair.

Home Run Derby starts at the hitter's screen, where his contact, timing
and power can be changed. Step out opens it during a round and keeps the
round. A round with changed ratings counts for neither the record nor the
leaderboard. The computer players' rounds were played again.

The result card, the player cards and the approach menu are on the field,
tags name the pitch and the aim, and the batter and runner are a new
drawn player.

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01XHLFzTkWtpKWR8W9H4K8ma
EOF
# Again, on the new commit: main may have moved while this ran. The push is never forced, so origin refuses a later move by itself.
holds_live
echo "going to origin's main:"
git log --oneline origin/main..HEAD
git push -q origin $BRANCH:main
git log --oneline -1
U=https://just255.github.io/defensive-iq/$J
for i in $(seq 1 40); do curl -s "$U/version.json?x=$RANDOM" | grep -q '"version":65' && break; sleep 8; done
curl -s "$U/version.json?x=$RANDOM"; echo
curl -s "$U/index.html?v=65" | tr -d '\r' | sha256sum; git show HEAD:$J/index.html | tr -d '\r' | sha256sum
