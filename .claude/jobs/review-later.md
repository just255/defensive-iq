# The Count: changes to review again later

Owner, 2026-12-16: until the usage reset, big changes get one quick review (or none, for small ones) and every change is
logged here, so the later, deeper reviews have a list to work from. "The idea is to catch the big stuff first and we can
come back later to see the smaller stuff."

One row per build: what changed, what was checked, and what a deeper review should look at. Mark a row DONE with the
review's date when it has had one.

| Build | Commit | What changed | Checked already | Look deeper at | State |
|---|---|---|---|---|---|
| v28 to v34 | a9b2fd9 to ee0df33 | Rounded wall, speed-only levels, slugger, batter reset, menu signs, top bar | Node checks, browser specs, pictures | Look around mode; old phones' memory; menu-6 and menu-7 still lose their sky in the background | open |
| v35 to v37 | b086ec7 to 2e257c5 | Sky survives a phone dropping graphics memory; mode links; Update button | Emulated memory loss, link checks | The real phone: background, wait, return | open |
| v38 | e68c156 | Installable app | Manifest and icon load | Install on a real phone, and an update after installing | open |
| v39 | a06ce68 | Work the Count runs in the main page | One review, browser specs | Saved settings, leaving mid pitch, the two modes sharing state | open |
| v40 | 2d6a728 | Runners on base | One review (0 P1, 0 P2), every state of bases and outs | Tag plays, rundowns, runner choices against real rates, long result texts | open |
| v41 | 6ccda93 | Batted balls tuned to MLB 2025; Runs box; Work the Count timing picks re-aimed | real-check.mjs, six node checks, browser specs, one quick review | Results with runners on; left-handed batters (an inside pitch counts as outside for them, index.html:1798); the landing ring starts up to 64 ft short (zero spin by ruling); the timing picks' feel; very slow and very fast contact | open |
| v42 | 119b2b1 | The barrel's arc: late and early both leave it toward the batter (bb-1612); `?miss=` in the address | real-check's arc rows, the node checks, browser specs, pictures; no review | Homers rose from 14% to 20% of fair balls in simulated swings; Work the Count with the wrong pitch named | open |
| v43 | 3c1d345 | The game fits any screen: the field takes what the panels leave; panels beside it when the screen is wider than tall | Sizes measured at 12 screens in both modes (`build-43/shots.mjs`), 11 browser specs, pictures; no review | A real phone held sideways (and its notch); turning it mid pitch; the Adjust panel open on a short screen; small tap targets sideways (34 px chips); a near-square window scrolls | open |
| v44 | 5b23621 | Runners leave early on a ball they are sure will drop; they time the throw through the cutoff; a held man looks again; two men can run home together | One Codex review (FAIL: 1 P1, 1 P2, both fixed and now check rows), `play-check.mjs` AIR rows, 8,000 random plays with mixed speeds, browser specs; the fixes had no second review | Wrong reads and who gets doubled off; a man held at first restarts from a standstill instead of rounding the bag; no throw home ever gets a runner, because caution is one fixed number until traits (bb-q1315); a tag takes no time; the man between bases at the last out | open |

## Test plan per build

Written before the build's checks run, five parts, short:

1. **What changed for the player**, one line each.
2. **What must be true now**, each with the check that would fail if it were not.
3. **What must not have changed**, and the check that holds it.
4. **What to look at** on a 412 x 694 phone screen.
5. **What was not tested**, so the later review starts there.

### v41

1. Hard fastballs carry; on-time contact is pulled; grounders are pulled and flies go the other way; outfielders read the
   ball a beat longer; a Runs box.
2. Carry within 10 ft rms of MLB, a curve and a fastball carry alike, both directions bend, on-time is 13 deg to the pull
   side, results within a few points of MLB (`real-check.mjs`; each setting put back fails it, `build-41/mutants.mjs`;
   v40 fails its carry and direction rows but passes the results rows).
3. Tin League's recorded physics and plays with the new settings off (`physics-check.mjs`, `play-check.mjs`).
4. Five boxes in the totals; a home run to left; a grounder pulled; Work the Count's timing labels.
5. Runner advancement on the new mix of balls; foul balls (a real hitter fouls off about half his contact, ours fewer).

### v42

1. A late swing's barrel is still close to the batter, an early one's is on its way back in, and the ball meets either nearer the tip.
2. Short by the same amount either way, hardly at all near on time, contact at 52 ms and a miss at 53 (`real-check.mjs`, the arc rows).
3. The fair angles at every pitch location (`build-42/compare.mjs`); Tin League's straight slide with the arc off (`physics-check.mjs`).
4. The bat after a late swing and an on-time one, side by side.
5. How it feels; power far from on time (107 mph at 40 ms off, 83 before).

### v44

1. With fewer than two outs a runner goes on a sure hit instead of waiting for it to land, so doubles score him from second and the batter is not stuck at first.
2. Nobody leaves on an easy fly; a wrong read is put out or goes back; nobody scores before a catch, passes a man or shares his base (`play-check.mjs`, the AIR rows; `build-44/fuzz.mjs`).
3. Tin League's recorded plays with the read off (`play-check.mjs`), the physics and results (`physics-check.mjs`, `real-check.mjs`).
4. A man on second on a ball in the gap; men on second and third on the same ball.
5. Runner traits do not exist yet, so every runner takes the same risk.

### v45

1. The phone's Back button goes from a game to the main menu; from the menu it leaves the game (`shoot.mjs check`, the MODES rows; `build-47/back.mjs`).
2. Back never shows the old Work the Count page: its saved copy in the tab is replaced (`build-47/back.mjs`, the old page first in the tab; v44 fails it).
3. A refresh in a game now stays in that game (before, it went to the menu); Update goes to the menu.
4. Back on a real phone, in the browser and in the installed app.

### v46

1. The totals count home runs (Swing Away only): a grand slam and an inside-the-park homer add one each.
2. Six boxes at 360 px wide and on a phone held sideways ("Strikeouts" is the tight one).

**Homers in v46** (`build-47/homers.mjs`, rows in `build-47/homers.txt`; simulated taps, so a guide and not a target): homers per
fair ball with the same taps are 18.5% at power 99 and 5.5% at 50 with the swing help on, 11.9% and 3.7% with it off. The help
raises homers per swing from 5.4% to 15.0% at power 99, mostly by cutting misses from 34.0% to 7.6%.

### v47

1. The batter's contact rating (0 to 99) is the aim assist: 50 counts a third of a tap's miss as before, 0 all of it, 99 a ninth; it also sizes the sweet core and how well he fits his swing to a pitch's height, as in Tin League (`real-check.mjs`, the contact rows; `HitOval.hitter_of`, `aim_share`).
2. The Contact slider replaces Tap miss and works in both modes; a refresh puts it back at 50; `?tap=` is for tests only.
3. Simulated at power 99 with the same taps (`build-47/contact.txt`): a lower rating misses and fouls more and hits for a lower average, but homers per fair ball only fall from 18.8% at 50 to 15.4% at 20.

## v48: the pitcher picks his spot by odds (2026-12-16)

1. Tin League's fixed target per count (heart at 0-0, waste at 0-2, always the away side) is gone. `PitchSpots` in the tl-pitching block draws how far off the middle by the count, then which way by the pitch; both tables are where 43,550 MLB pitches of ten 2025 days went (`build-48/make-tables.mjs`).
2. Before, 0-0 was 100% strikes and 95% over the heart, 0-2 was 0% strikes; now 51% and 29%, and 33% (MLB 54%, 30%, 33%): `build-48/by-count-v47.txt`, `by-count-v48.txt`.
3. Not changed: which pitch he throws. He throws fewer fastballs than MLB at 3-0 (52% against 93%) and 3-1 (52% against 77%).
4. Checks: pitch-check P2 and P9 and strategy S2, S12 and S13 tested the old target and are retired; P3, S4 and S5 now test the odds. v47's page fails the new pitch-check.
5. Not reviewed: how a ring drawn evenly inside a band compares with the real spread inside it; a left-handed batter (mirrored, no batter uses it yet).

## v49: nine hitters, saved stats and baseball cards (2026-12-16)

1. New block `lineup` (pure: the order, what an at-bat is worth, the saved book) with its own `lineup-check.mjs`; the cards and who is up live in the page's "The lineup at the plate" section; a `cards` browser spec.
2. Tin League's play layer now takes the men in the play: speed was an input already, aggressiveness sets the margin a runner wants (`Runners.margin_of`: 0.3 s at 50 as before, 0.6 at 0, none at 100). Bases hold each man's place in the order, so runs go to the man who scored.
3. Contact and timing are ratings on his card. Timing: half a miss counts at 50, as the slider's 50% did; a quarter near 99.
4. Work the Count keeps one batter, the slugger at 50 / 50, as it played before. The proofs pin that same batter.
5. Not reviewed: a saved book open in two tabs (the last one to write wins); RBI on an error (the Count has no errors); caution only at decisions, not at tags.

## v50: the five pitchers (2026-12-16)

1. New block `staff` (pure): the five men, what each throws and how he leans, what he learns about the batter, and `choose`; `staff-check.mjs` covers it. Pitches, roles, control and velocity are Double Play's starters; composure, plans and leans are the Count's own.
2. How he picks: twelve ideas from his own plan, then a lean (`reads`) toward those that save the most runs against this batter here. With nothing known and nobody on, the plan alone decides. He knows swings and results, never a tap's aim or a pick.
3. A pitch's place: MLB's right-on-right odds (all eight kinds) drawn nearer the middle by the miss he expects, so the table's misses are not counted twice.
4. The season on his card is simulated against average hitters by resampling real 2025 pitches (`build-50/season.mjs`); nothing is typed by hand. Simulated before `SPOT.full` went from 1.8 to 1.3 and not rerun: rerun `season.mjs --write` with the next pitcher change.
5. The old one-pitcher set-up stays as the practice arm: it measures the park and is what the proofs throw.
6. Not reviewed: PLACEHOLDERS in MEMORY and SPOT; the memory is the page's (a refresh forgets); a game has no end, so a new pitcher comes only from the menu or a refresh.

## v51: Home Run Derby and Swing Away's two modes (2026-12-17)

1. New block `derby` (pure rules and records; `derby-check.mjs`) and `derbyMode` on the page. Source files: `build-51/derby.js`, `mode.js`, `derby.css`; `edit.mjs` puts them into the page.
2. A homer plays on past the wall in the derby only (`flyOn` wraps the play's `sample`), and the follow camera watches the ball there, not the grass under it (`DERBY_RISE`, `DERBY_LOOK`). Other modes keep Tin League's follow.
3. A lit ball leaves 6% faster: the one place a result is pushed, by the owner's ruling (bb-1637).
4. Fixed: a new game after a play that moved the pitcher measured his fastball from where he stood and could throw an error (live in v50).
5. Fixed: the sweeper (Brannigan's) had no physics row since v50: every one thrown stopped the game, and no swing against him in Work the Count went off. `staff-check.mjs` now flies every kind; `shoot.mjs fuzz` plays Work the Count at random against all five.
6. A derby homer is first seen from the dirt behind the plate, then the camera races to the follow (`LOW_SHOT`); `?shot=up` only looks up from where it is, for the owner to compare.
7. Every mode: dark ground now reaches the painted city behind the park, where a high camera saw a gap.

## v52: four derby fixes (2026-12-17)

1. Every derby pitch is a four-seam within 1 in of the middle of the zone (`DERBY_ARM`, `GROOVE_IN` in `build-51/mode.js`); `shoot.mjs derby` throws 200 and measures each.
2. The low, climbing camera is for a derby homer only (`follow.homer`); every other ball gets the plain follow, looking at the grass under it. In v51 every derby ball got the climb.
3. An out ends at its first touch: caught, or on the ground (`Derby.firstTouch` in `build-51/derby.js`; `derby-check.mjs` runs it on about 900 balls and two off the wall). "Out, fly ball, N feet" now says where it came down.
4. The round's card covers a bare field (`derbyMode.finished`): no bat, dotted lines, ball, zone, aim or legend of the last swing, broken since v51. The button says "Play again". Rows for 1 to 4 are in `derby-rows.mjs`; five page copies with one fix undone each fail theirs.
5. `zone.visible` has one writer now, in `updateUI`.
6. New node check `tables-check.mjs`: every table the page looks up by name has a row for each name. `coverage.mjs` names the page functions no check runs; it is not part of `test-all.mjs` yet. `physics-check.mjs` and `play-check.mjs` got rows for functions nothing ran.

## v53: the derby's leaderboard (2026-12-17)

1. New folder `leaderboard/`. `board.js` ranks rows from any number of sources; `rounds.js` keeps his ten best rounds; `screen.js` and `board.css` are the two screens; `people.json` is who the computer players are; `rivals.mjs` plays their rounds and writes `rivals.js`, which is never edited by hand; `spec.mjs` is the browser test. `build-51/edit.mjs` puts the parts into the page.
2. The computer players really played ten rounds each in the page (`node shoot.mjs rivals`, the same scores every run). Power is each man's own; contact and timing only set how far off he taps. He bats with average contact and timing, so a rating counts once.
3. The board ranks by feet, then homers, then the longest homer. Men equal on all three share a place and the next one skips. A number that is not known counts as 0 and shows as a dash.
4. He has one row, his best round. A record from version 51 that is higher than every saved round shows with dashes for homers and longest: that record keeps each best apart. `?streak=` rounds are never saved.
5. The board is a step in the tab's history, as the players' cards are: the phone's Back button closes it, and no pitch comes while it is open. Names are never put into the page as HTML; friends' scores can come in later as one more source.
6. `coverage.mjs` is part of `test-all.mjs` now: a function in one of the eight rules blocks it lists fails the run when no node check runs it. The main page script is not counted yet. The screen's own code is not in that count; `shoot.mjs leaderboard` covers it. Five page copies, each with one line undone, fail that spec.
7. Not reviewed or tested: the board on a real phone; a phone held sideways (the four tested sizes are 412x807, 412x694, 360x640 and 1280x900); the game open in two tabs (the last one to save wins); a screen reader. At 360x640 the card shows the place without the three men. There, the words "In a row" over the field wrap to two lines beside a score like 7,156 feet; this version did not touch that line.

## v54: real scores on the derby board (2026-12-17)

1. Real people's scores are typed by hand into the new `leaderboard/friends.js` and shown to everyone who plays: a third source of the derby's board (`page/derby/mode.js`). Nothing is sent anywhere. `leaderboard-check.mjs` checks every typed row.
2. A real person's row is gold with a star before the name, on the full board and on the card that ends a round (`screen.js`, `board.css`); the small line under his name is the hitter he used. "You" keeps its look. The full board is up to 25 px taller (720), so its 13 rows fit a 412x807 phone. `shoot.mjs leaderboard` covers both, with a row of its own.
3. Not reviewed (owner bb-1572, bb-1610).

## v55: the fire lights at the bat (2026-12-17)

1. The flash and the embers play once, at contact, on the homer that lights the ball: the fifth in a row (`page/derby/mode.js`). No homer has them at the wall any more. That same ball burns through its whole flight, and its contact shake counts as a lit one. Distances are the same: the faster exit still starts with the next ball. `Derby.lights` (`page/derby/derby.js`) is the rule; `derby-check.mjs` covers it, and `shoot.mjs game` reads the fire off the screen.
2. The embers spread about 1.7 times as wide as they did at the wall, and almost three times as fast, because the camera is a few meters from it. It runs on the play's clock.
3. The comparison address `?shot=up` is gone: the low homer camera is the only one (`page/main/follow-camera.js`).
4. Only the specs this change reaches were run: `derby`, `leaderboard`, `follow` and `game`, with `page-check.mjs` and `derby-check.mjs`. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.

## v56: the pitch smokes before it catches fire, and comes at game speed (2026-12-17)

1. The pitch with four homers in a row trails gray smoke, and its stitches glow orange (`page/derby/fire.js`, `page/main/ball.js`). The smoke is in the 3D scene, drawn before the zone's lines and the ball, so it covers neither. Both run on the pitch's own clock (`pitch.clock`, `page/main/pitch-loop.js`). `Derby.smokes` (`page/derby/derby.js`) is the rule; `derby-check.mjs` and `shoot.mjs game` cover it.
2. A pitch thrown while the ball is lit keeps version 55's flames. The fire's drawing moved out of `page/derby/mode.js` into `page/derby/fire.js`, unchanged.
3. The derby's pitch reaches the plate in about 419 ms, as Swing Away's fastball does, where it took 579. The arm still tosses at 68 mph and the bat meets a 68 mph ball: only the speed the pitch is seen at changed (`haste`, `page/main/physics-adapter.js`), and the screen names that speed. A tap as many ms early or late counts as it does in Swing Away. `derby-rows.mjs` D1 and D5 and `stats-check.mjs` cover it.
4. The computer players' rounds were played again and came out the same, so `leaderboard/rivals.js` and every saved score stand.
5. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.

## v57: his own typed score shows once, and the derby's smoke, seams and fire are redrawn (2026-12-17)

1. A typed score that this phone played (the same feet, homers, longest and hitter as a round saved on it) is left out of the board there, so only "You" shows. The phone remembers that row's id. Every other phone still shows it (`leaderboard/rounds.js`, `claim` and `others`). Two people with exactly the same round and hitter would each lose the other's row on their own phone.
2. The smoke is near black and 1.3 to 1.5 times as wide on the screen (`page/derby/fire.js`). The stitches glow from white to orange with scorched leather beside them (`page/main/ball.js`).
3. The fire moved from the picture over the field into the 3D scene (`page/derby/flame.js`), on the pitch and the hit. It stays within two ball widths of the ball, is never over it, and leaves embers (`cinders.js`).
4. In the wind-up the fire and the smoke come out of the glove, hidden by the mitt and the body. `delivery.gloved` (`page/main/pitcher.js`) says how far in the mitt the ball is, from where the two hands are.
5. Not reviewed (owner bb-1572, bb-1610), and not seen on a real phone.

## v58: hold for power, the settings sheet, and mid-gray smoke (2026-12-17)

1. Holding the press grows a ring; a longer hold gives more power and a later swing (`page/main/hold-ring.js`, `page/blocks/hold.js`, `ring-size.js`).
2. A Settings sheet holds the tuning values (`page/main/settings.js`, `tuning.js`, `page/styles/settings.css`).
3. The derby smoke is mid-gray, halfway between v56's light gray and v57's near black (`page/derby/fire.js`).
4. The game spec finishes the stepped pitch before opening the batter card (test only; the card was fine in play).
5. Not reviewed, and not seen on a real phone.

## v59: Tap or Hold and release, auto-aim, and the swing-type label (2026-12-17)

1. Settings > Controls: Tap (default) or Hold and release, in the derby and Swing Away; Work the Count unchanged (bb-1693 to bb-1697).
2. Tap: the touch swings and aims. Derby always Power; Swing Away takes Contact / Normal / Power from a picker set before the pitch (starts on Normal).
3. Hold and release: the hold sets the swing type, release swings, the finger does not aim. Auto-aim is Tin League's CPU rule (batter_ai.gd:58): the ball's plate crossing plus a normal miss, sigma 4.5 - 2.0 x contact/99 in per axis, times the swing's share (.75 / 1 / 1.35), through the zone clamp; then the bat moves for the hit type (about 0 / 17 / 28 deg). Derby always Fly ball; Swing Away picks Ground / Line / Fly (starts on Line drive).
4. After each swing a label shows its type and, for a hold, the held ms (`page/main/panels.js`).
5. Built by Codex; one game-spec tolerance loosened (aim 1e-5 to 1e-3 m). Not reviewed, not seen on a real phone.

## v60: a Power slider on the player card (2026-12-17)

1. The player card's Ratings has a Power slider like Contact and Timing (`page/main/player-cards.js`), for testing the top and bottom of the scale (bb-1698: "I meant sliders in the player cards"). Edits last for the session, as Contact's do.
2. Not reviewed, not seen on a real phone.

## v61: v56's flame back, and an empty pick calls a ball (2026-12-17)

1. The lit derby ball burns with v56's soft glows again, not v57's drawn flame or embers: a yellow-white hot spot at the ball, cooling through orange along a tail that fades to nothing; it lies along the ball's path; on a pitch the ball's front quarter stays white (bb-1688, bb-1700, bb-1702). Codex built it over five rounds; `flame-check.mjs` F1-F7 hold its direction, clock, clear front, density and color against v56. The glove's fire before the release is unchanged.
2. Work the Count: no cell picked calls the pitch outside, so a ball earns Location's 25 and a strike earns 0 (bb-1701; `page/main/work-the-count.js`, `rules-check.mjs`).
3. Not reviewed, not seen on a real phone.

## v65: timing decides, the page can aim, and changing the derby hitter (2026-12-24)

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
12. Review: fresh work review PASS, no P1; not tried on a real phone by us
