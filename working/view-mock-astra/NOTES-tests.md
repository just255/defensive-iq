# Test notes - the Count (view-mock-astra)

The page's code lives in `page/`, one file per job, and `node build-page.mjs` builds `index.html` from it: `page/README.md` says where each job lives and how to add a feature.

## What tests each feature

`node test-all.mjs <prefix>` runs every unit check below, and the browser specs that the changes since their last pass call for (owner, bb-1659). `spec-table.mjs` says which specs a file reaches: a new file gets its row there, and until it has one a change to it runs every browser spec. `build-18/passed.json` keeps each spec's last pass, with the version and the files' hashes; `--all <prefix>` runs every spec, and `--counts` prints what ran and what was carried. A new feature ships with a happy-path row in one of these, and `node test-all.mjs <prefix>` passes before publishing (owner, bb-1646).

| Feature | Unit check (node, no browser) | Browser spec (`node shoot.mjs <spec>`) |
|---|---|---|
| Main menu and Back | NONE | `check` (`menuModes`: each sign, the logo, the phone's Back); `derby` (the two groups, Back closes the pair) |
| Exhibition | `rules-check.mjs` (balls, strikes, outs, runners, tally) | `game` (170 pitches against each pitcher at each level, a refresh); `derby` (Exhibition starts the game) |
| The five pitchers | `staff-check.mjs` (who they are, their plans); `pitch-check.mjs`, `pitcher-check.mjs` (the throw and the call zone) | `strategy` (their odds over 840,000 pitches); `fuzz` (all five, random play); `game` |
| Holding to load a swing, its ring and the ring's size | `hold-check.mjs` (the levels, in Swing Away and the derby, the press, slide and letting go through the page's own functions, what the ring draws, the kept size); `rules-check.mjs` (Work the Count's three aim shares) | `game` (a tap, a short and a full hold; a slide; held through; let go in the windup; the ring; the derby's press). Checks swing through `kit.tap`, which presses and lets go |
| Settings | `hold-check.mjs` (size limits, save and reset, and a pitch's input and clocks while the sheet is up) | `check` (the gear and level at 412, 375 and 360 px, opening from the menu and each mode, live preview, reload, Reset, Done, Escape, tap outside, phone Back, and pausing both an automatic pitch and one in flight) |
| Standard or New hitting (the Hitting setting, `?contact=`) | `hitting-check.mjs` (the row's words; what is in force after a load, a change, a refresh or failing storage; which values leave the address; the judge that takes each tap, hold and Work the Count swing, and each tap and hold in the derby, every one beside the contact worked out in `swing-by-hand.mjs`; a change between pitches, in a derby round and with a homer in the air; swings at one pitch with a change between them (N10); the aim of a hold after a change; the pill's 12 states and the picks it keeps; the reach slider, the debug switch and the debug drawing before a swing, after a load and a change) | `check` (`hitting-spec.mjs`: which hitting an address opens with, New chosen under `?contact=old` after a refresh, a change with the pitch in the air, a real tap, hold and derby swing with Standard, the widths of the Aim, Hitting and Controls selects, with 8 px to spare at 360, 390 and 412 px, and of the pill); `game`, `derby` and `field-spot` play both hittings |
| Who aims a tap (the Aim setting, `?aim=`), and how much of the page's own miss counts | `aim-check.mjs` (what is in force after a load, a change, a refresh or failing storage; `kept-choice.js` by itself; the pill's 16 states and the picks it keeps; the words before and after a swing; when the row is there and greyed; an Automatic tap is the same from nine spots, and is the hold of that swing at that moment, in Swing Away and the derby; the aim, the share and the time shift the judge is given on a tap and a hold, at four contact ratings and under `?tap=`; everything a swing is judged with, and where and when the bat then goes, for the page's aim and for his own, in Swing Away and the derby (T3, A7); New's reach at the edges of its tilted oval, in every mode (R2), and its cutoff in time in Swing Away and the derby (A26); Work the Count left alone; the words for a swing off the ball, "off target" under Standard (A23); a derby round kept once in the records and among his rounds under each Aim (A24); the size of the page's own miss at three contact ratings, for every swing, in both modes (A25), and how it grows with the timing miss, from .25 of it on time under Standard and none under New to all of it 65 ms off, alike in both modes, on a tap and a hold (A27 to A29), and that on time under Standard a better contact rating brings the launch nearer to the pick (A31), while a tap he aims is left alone (A30)). What a swing must be judged with is worked out in `swing-by-hand.mjs`, never by the page's own functions. `node aim-check.mjs . <older copy>` also plays a copy of the page from before the setting, with its `hashes.txt`: under Standard a tap he aims and Work the Count give what they gave there, and so does a hold once the page has all of its miss at any timing and all of it counts. The .15 it holds the page to is `AUTO_AIM_REST` in `derby-rows.mjs`, and the .25 `ON_TIME_PART` in `swing-by-hand.mjs`: typed, never read from the page | `check` (`aim-spec.mjs`, with nothing saved, at 390 and 412 px, in Swing Away and the derby under both hittings: a real tap away from the ball swings and shows its result, a hit and a miss; the review's dot and line are at the page's aim, nothing is at the finger, and the tag says "Auto aim"; the pill's labels; the row under Tap, under Hold and with a pitch in the air. `hitting-spec.mjs`: which aim an address opens with, and the width of the row's two choices); `game` (where a hold let go on time sends the bat) |
| The sweet spot and the reach: how much of a New swing's miss counts, whoever aims it (`countedShare`) | `sweet-spot-check.mjs` (at contact 20, 50 and 99: a tap in the spot is the perfect tap's swing; past its edge only the distance beyond it counts, by his share and the swing's; outside the reach he misses; the same in Swing Away, the derby and Work the Count; a swing the page aims is the swing of his own tap at that spot but for his type of swing (K7), in the spot, past it and out of reach (K10), and has the same rings (K6); the type counts once, past the spot in a tap he aims and in the size of the page's miss (K11, K12); `?tap=` in Work the Count; the debug view's rings, their colors and words). `node sweet-spot-check.mjs . <older copy>` also plays a copy of the page from before the spot: Standard gives what it gave there, a swing the page aims too once the page has all of its miss at any timing. The half it holds the page to is `SWEET_SHARE` in `derby-rows.mjs`: typed, never read from the page | `oval` (`reachMarks`: the spot's green ring in the reach's yellow one, and its words, at 390x844 and 412x807); `slow` (the share of the miss that a Work the Count swing counts) |
| Where the New hitting sends the ball, and when its bat meets it | `swing-check.mjs` (a pitch's best moment at seven places (N1), and from it, inside, middle and outside: Standard's tap at the crossing (N2), where each hit lands on time (N3), what a swing 20 ms early keeps (N4), and that a contact is where the pitch is then (N7); New's edge in time at three timing ratings (N5); the hands' carry by itself (N11); every hit on five middle pitches, tapped and held, on time; a line drive 20 ms early and late; the pick's own time shift at two timing ratings, in Swing Away at MLB and Youth and in the derby; the cutoff without it, early and late; New's reach, which holds a tap and a hold alike; the share of an early and a late miss that counts; the derby on time, its aim, and its homer tap on 8 pitches; the bat alone: its shaft against its path, and its climb, inside, middle and outside; a turned swing turns whole (S15)). The numbers it holds the page to are `NEW_PICKS` in `derby-rows.mjs`: typed, never read from the page | `game`, `derby` (the picks and the fixed taps) |
| Nine hitters and the cards | `lineup-check.mjs` (the numbers, the ratings he can change and each man's own, the saved book) | `cards` (the card, its sliders, Back, the pitcher's card) |
| Which way a hit goes: his timing and the pitch's place decide it, the same for every hitter, every hit and both hittings (bb-2101) | `turn-check.mjs`, both hittings, "comes down" being where the fair or foul call reads the ball (three ratings send a swing the same way (T1); on time over the middle goes up the middle (T2); each 10 ms moves the ball 9 degrees (T3); line to line and foul on both sides (T4); what a better timing rating still gives (T5); Work the Count's meant timings and their words (T6, T6b); 45 ms off is fair and 55 foul, by the play's own call (T7); how near the turn brings the ball (T8), at places up to 12 in out (T9), on fire (T10); the play keeps its own steps (T11); a swing he aims himself (T12); no ball on fire in a live game after a derby left on a streak (T13)). Where a ball has to come down is worked out in `swing-by-hand.mjs`; how the page hands the turn to the two judges is `hitting-check.mjs`'s | `derby`, `hit`, `follow` (their fixed taps) |
| Work the Count | `rules-check.mjs` (the points a pitch earns); `hitting-check.mjs` (C9b, C9c: every timing, swing and spot on the ball under each hitting; C9d: New's cutoff reads the timing he meant too, and its edge in time does not; N8: the right pitch with the middle timing is on time everywhere; N9: the time he means counts as any miss does on New); `aim-check.mjs` (N12: no guide panel on Look around); `page-check.mjs` (N12: the plate dot is drawn over the ball and the bat) | `slow` (every level, the pick and the slowdown); `fuzz` |
| Home Run Derby: rules, fire, record | `derby-check.mjs` (ten outs, the fifth homer lights the ball and the fourth, the sixth and an out do not, only the pitch with four in a row smokes, records, and the mark a pitch to a man with changed ratings leaves on the round; `firstTouch` on a grid of about 900 balls and two that meet the wall). `flame-check.mjs` checks the flying ball's glows against v56's burn() glow for glow (place, size, lift, sway, strength, gradient stops) at three pitch and three homer times, the clock-based tail, the additive layer laid once over the field, the clear front quarter of the ball's disc with its soft edge, the steady glow on the ball, and the held flame. `derby-ratings-check.mjs` plays whole rounds and reads back what the phone kept: a round with a rating that was not his own at any pitch is neither his record nor on the leaderboard, one changed and put back before the next pitch is both. | `derby` (a round, the fire, the final; `derby-hitter-spec.mjs`: the hitter's screen after the sign, Step out and its cancel, the round kept, another man, the phone's Back, Change hitter after the last out, what it says of a round that won't count, and its fit on five sizes; `derby-rows.mjs` D1-D5: the groove, a soft toss that reaches the plate as soon as Swing Away's fastball, the homer-only camera, the first touch, the card over a bare field, a tap as early or late counts as in Swing Away); `game` (a lit ball burns, pitched and hit; the pitch with four in a row has smoke behind it and glowing stitches, and no other pitch has; the fire stays within two ball widths of the ball, leaves the front of the ball clear, leaves a tail of glows, and is mostly hidden while the ball is in the glove; the fifth homer has fire at contact and burns in flight; a first homer has none at contact or past the wall; a round, the record after a refresh) |
| Home Run Derby: camera | NONE | `derby` (a homer stays in view past the wall); `game` (the camera drops low as a homer leaves) |
| The splash after an update, What's New, and the versions' notes | `news-check.mjs` (who sees the splash, by the page's own opening on made-up devices: C1 to C5, T14, T15, T26 to T29; every key the page saves is in the list it goes by: T16; the version as people read it, and that the notes start at this page's version: C7; the folds and their dates: C12; the digits: T17. Each row also runs wrong versions of the page's files, and fails when one is not caught). The row "the notes' newest version is this page's" fails from the day the notes are written until the stamp | `news` (`news-spec.mjs`; every id is a row's name: the park and the camera after Play (C6); Back, Done, Escape and a reload from the three ways into What's New (C8); where an update may start, and the button during a pitch (C9); the derby waits for the message, on the real clock with a real touch (C10); the message covers no button in three modes at four sizes (C11); Back after the update (C13); three versions skipped (S6); a new player who opened a mode first (T14); the scoreboard after a turn of the phone and a lost graphics context (T18); focus, Tab and taps (T19); the corner (T20); when the site is asked (T22); What's New and Settings close by every way after every way, the browser's own included (T24); no bar between pitches (T25); two quick taps update once (T30)). `--only=C8,T18` runs some. It goes on after a failed row and says what it saw |
| Leaderboard | `leaderboard-check.mjs` (rank, ties, neighbors, a second source, the ten saved rounds, version 51's record, the rivals' data, the real people's typed rows, his own typed row left out on his phone) | `leaderboard` (his place on the card that ends a round, the board's rows, every way in and out, no pitch while it is open, what is saved and what is not, a name that is HTML, a real person's gold row and star beside "You", no gold row for a round this phone played, both screens at four sizes) |
| Cameras and Look around | NONE | `test` (`testCameras`, file and HTTP page); `look`; `look-test` (drag, pinch, wheel, views restored); `game` (the camera pill) |
| Levels and Slow x4 | NONE | `slow` (the four levels); `game` (Slow x4 turns on, a new level mid-pitch); `test` |
| Update button | NONE | `news` (C9, C13, T22); `check` (`updateButton`: one tap on the main menu, on the page as the site serves it) |
| Installing | NONE | `check` (`installable`) |
| Saved stats and slider reset | `stats-check.mjs` (the record, the store, the filter); `lineup-check.mjs` (a reset clears one player) | `cards` (the second tap clears him and nobody else); `game` (a refresh keeps the stats and resets the sliders) |
| Throws, fielding and base running | `play-check.mjs` (Tin League's cases, the Count's park, cutoff plays) | `hit` (a grounder to the third baseman, thrown to first); `game` (men on base) |
| Batted-ball physics | `physics-check.mjs` (Tin League's baselines); `real-check.mjs` (MLB 2025 carry and spray) | `hit`; `follow` (the camera on the ball); `swing`; `forgive`; `oval`; `batter` |
| Exhibition and Derby result display | `page-check.mjs` (exit speed and angle color boundaries after rounding, barrel weight; the timing bar's green and mark at every place (N6)) | `field-spot` (pill edges and menus, scoreboard clearance at 360×640, both swing tags clear of the ball and controls, offscreen arrows, resize and camera changes, take and miss); `forgive` (projected wood outline, leather and seams, whichever of the bat and the ball is nearer the camera covers the other, no bare wood beside the grip and the gold band, Hit oval switch); `check` (every result `playText` and `derbyText` can give fits one line beside the widest numbers at 360 and 390 px); `derby` (automatic advance and round card) |
| The drawn man at the plate and on the bases | `player-check.mjs` (the players' module, and how the page dresses, shows and moves him); `page-check.mjs` (he is painted before a game starts) | `drawn-batter` (one man in every picture of a hit; nothing built or painted in the first pitch; the derby and the menu; the nine in the saved look; no dressing during a pitch; his feet's shadows; his size as the page opens) |
| The park and wall | `backstop-check.mjs` (the net and stand behind home); `play-check.mjs` (the park data) | `wall` (pad and sign matrices against the rounded wall); `follow` |
| Tables looked up by name | `tables-check.mjs` (every table the page looks up by name has a row for each name: pitch kinds, counts, levels, the cards, the play's words) | NONE |
| The page is what its source files build | `page-check.mjs` (names the file and line that differ; no code in the markup file; no file left out; every module the page loads is there, and its address in the import map has the page's version, for imports inside modules too); `build-page.mjs` refuses a part that holds a byte-order mark, which makes the browser drop the rule after it; `test-all.mjs --passed` runs it again before publishing | NONE |
| Every function of the page's logic blocks | `coverage.mjs` (names each page function no unit check runs; fails on a new one; `test-all.mjs` runs each check once and takes this verdict from the same runs) | NONE |

Not in the list the player sees but run by it: `swing`, `forgive`, `oval` and `batter` cover tapping and the batter's pose. `swing-rig`, `owner`, `home`, `sweep` and `physics` are `shoot.mjs` specs that `test-all.mjs` does not run. `gpu-lost-check.mjs` needs a real graphics card and is run by hand.
`node shoot.mjs rivals` is a maker, not a test: it plays the computer rivals' ten rounds each in the page and writes `leaderboard/rivals.js` from `leaderboard/people.json`. Two runs on one page give the same bytes.
`node shoot.mjs results` and `node shoot.mjs cost` compare this page with another copy of it, so they are run by hand: first with `PAGE=<the other copy>/index.html` and `--out=<its file>`, then without `PAGE`, with `--out=<this page's file> --against=<its file>`. Give full paths, and write every option as `--name=value`. `results` plays the same seeded swings at the four levels and wants every number equal; `--nudge` shows it failing. `cost` slows the computer 4 times and compares the median frame and the time to load; `--add-ms=3` and `--add-load-ms=1100` show it failing. Without `--against` they only measure, and say so. A `results` run takes about 20 s, a `cost` run about 2.5 minutes.
How to read `cost` (measured 2026-12-22): runs of one page differ by up to 0.2 ms a frame and 0.15 s a load. Chrome's slowdown hardly reaches a frame this short: 3 ms of added work at full speed shows as about 3 ms more, not 12. The time to load holds about 2.5 s of the page before it, which is still drawing. The frame time is the script's only; drawing on the graphics side is not in it.
What `swing-rig` measures (2026-12-22): the batter is a hidden skeleton and the figure drawn from it, `hitter.drawn`.
- On what is drawn: R9, R9g and R10 (the drawn bat), R11 and R12 (each palm to the drawn bat, at most 5 mm), C4 (both palms, and the sweet spot's height at contact within 10 mm, on all six ready-made bodies, each saved and put on), C22 (the feet's shadows within 30 mm of the middle of the drawn shoes, on the tall and the short one), R13 (what he hides) and the `crops-*` rows (both drawn hands in sight). `R12` allowed 50 mm before, which a bat 2 cm off the hands passes.
- On the hidden skeleton: R1 to R8, R12i, R12r, R12p, R15, R16 and R17.
- R7 and R17 were red on the graphics card until 2026-12-25, by the check's own fault, on v65 and v66 alike:
  - R7 expected Standard's whip (`WHIP_S`, 33 ms), but `go` opens every check with New hitting, whose whip ends as the bat meets the ball, about 50 ms after the tap. It now expects that moment, `contact.t_contact`. Its allowance is the largest gap between two poses, so it proves something only at a high frame rate: on the CPU gaps of 703 ms passed the wrong number. Run `swing-rig` on the card. Standard's whip is checked by R3 alone, on the clip's formula.
  - R17 read bones' quaternions with `angleTo`, which takes one that is shorter than 1 for a turned one. The arm's reach (`aimBone`) leaves the top arm's a little shorter at each frame of the stance: 249 frames read as .039 rad where the turn was .000008. It now compares them at length 1. It was also blind: `rig.logPoses` passed on only the clip time, so he jumped to his stance and never eased while the log was on; it now passes the ease on too. The shortening itself moves him at most .03 px and changes no dot of the picture (412x807).
  - Seen to fail on the card: R7 with a whip of 33 ms and with one 1.3 times too long; R17 when the page stops drawing, or the ease back stops, at 90 percent of the ease.
- Each row on what is drawn fails on a wrong page of its own: a copy of `index.html`, given as `PAGE`, in which `hitter.wear(figure)` puts on a changed figure. Run those in a scratch copy of this folder, because the spec writes its pictures into `shots/` and `.proof-7/`.

What `drawn-batter` measures (2026-12-22), at 390x844 and 412x807, in about 2 minutes. It looks at which of his two figures is in view each time the page draws, on a stepped clock with the drawing itself switched off. Each row was seen to fail at both sizes on a wrong copy of `index.html`, given as `PAGE` in a scratch copy of this folder:
- C5, from the plate to the bases on a homer, another hit and an out: both figures in view for one frame, and neither for one frame.
- C24, nothing of him made in the page's first pitch, from each `?mode=` address and from the menu: he is built at that pitch's first pose. It counts the geometries and textures three.js numbers. Paint left waiting in timers is seen only when some of it is still waiting as the pitch starts, so `page-check.mjs` is what holds `finishPaint()` in its place.
- C30, he stays in the box in the derby and is hidden behind the menu: he runs in the derby; he is in view behind the menu.
- C31, all nine wear the saved look: the second hitter wears the default one. One row compares him with a figure the players' module makes, so it cannot see what the module itself leaves out. The other reads five colors and three sizes off the drawn man and holds them against typed values, `SAVED_DRAWN`; it also fails when the module drops his saved forearms, his helmet's color or the color painted on his gloves.
- C32, `dressPlayer()` works between pitches and refuses during one: its guard is taken out.
- C42, the shadows of his feet are under them at the plate and none is left there once he is away: they stay at the plate; they are never there.
- C43, as the page opens he is as large as he is made: `open-page.js` dresses him before `placeField()`, and he stands there 5 percent too large until he is dressed again. The other rows see him after that.
- A derby opened through `go()` has the practice arm on the mound, whose pitches can be out of a tap's reach. Call `proof.newGame()` first, then `proof.nextAtBat(true)`.

## Which chip draws a browser check (2026-12-25)

- `which-chip.mjs` is the one place that says it: the graphics card for every check, except those in its `STAYS_ON_CPU`, each with its reason. `build-18/runs.sh`, and so `test-all.mjs`, reads it.
- `COUNT_DRAW=cpu bash build-18/runs.sh <prefix> "shoot.mjs <check>"` draws one run on the other chip; `COUNT_DRAW=card` does so for a check that stays on the CPU. `node shoot.mjs <check>` by itself draws on the CPU unless `COUNT_DRAW=card` is set.
- Take the Chrome turn first, then start the shared line inside it, with `--uses $(node which-chip.mjs threads "shoot.mjs <check>")`: 2 for the card.
- `drawing-chip.mjs` reads which chip really drew. The log ends with `CHIP PASS` or `CHIP FAIL`; a FAIL (another chip, a lost context, a second graphics process) fails the run. `node drawing-chip-test.mjs` tests it and the choice, without a browser.
- A pass on the CPU does not turn a fail on the card into a pass: find its cause first, and never loosen the row.
- Never compare a picture drawn by one chip with one drawn by the other: 18 to 52 percent of the dots differ, most by a little.
- One Chrome start for each check, as `runs.sh` does it: `test` fails after `look-test` in the same Chrome, on both chips.
- `contact-probe.mjs` reads its Chrome flags out of `shoot.mjs`'s text and always gets the CPU's.
- A new check: plant a fault and see it fail in the right row on the card before it is relied on.

Facts about this page's test harness and data that a sheet or a check needs. Each names where it was read or
measured. Filed from the SHEET-7 (swing) and SHEET-9 (park) agents' lessons, 2026-12-14.

## Facts

- **Pitch targets are in half-zone units:** |x|, |y| <= 1 is in the zone, negative y is high, and the generator
  clamps at `maxX` 1.36 and `maxY` 1.67 (`index.html` `const TARGET`, read at commit 4aef979).
- **`window.proof` is the only test hook into the page.** `shoot.mjs` injects it on the `/proof/` route (the
  `window.proof={THREE,TL,renderer,scene,camera,...}` line). The scene, renderer and camera are reachable only
  through it, so a helper that touches them cannot avoid `proof`; only scene-free helpers (the level switch) can.
  New check helpers add members to it; they never inject a second hook.
- **Check functions run in the page from their source text** (`'(' + fn.toString() + ')(...)'` in `shoot.mjs`), so a
  module-level helper cannot reach them. Code they share is installed in the page once after each load as a
  `window.*` library (`window.rig`, `rigHelpers()` in `shoot.mjs`). `testCameras` runs on the file page and `/demo/`,
  where `proof` is undefined: a sheet that puts a helper on `window.rig` lists each caller's page or route.
- **The Count's park is `TL.PlayCount.COUNT_PARK`.** All four levels use it. `LEVELS` only holds labels and
  flight clock shares. `pitch.flightMs` is ball time and `pitch.flightMs * pitch.stretch` is display time.
- **`TL_PARK` is reachable from the page only as `TL.PlayCount.TL_PARK`; `Vec2` as `TL.Vec2`** (park lead a2cb4e16).
- **SHEET-21:** `node shoot.mjs wall` checks the MLB pad and sign matrices against the rounded wall and writes `build-25/wall.png`.
- **`swing-rig` timing:** a passing run takes about 50 s (M0 49.9 s). A mutant that breaks the view-A gate takes
  6-8 minutes, because R13 then renders almost every frame (M13: "5046 rendered" against M0's "211 rendered").
  Plan a mutant batch's waits around the failing mutants (builder a486560c, `build-7/`).
- **`swing-rig` throws on a failed row** ("Error: swing-rig failed: R1 ..."), so it never prints `Console errors:`;
  a runner that reads that line gets nothing on a failed run (builder a486560c, `M1/run.log`).
- **Live-timed rows:** R3live, R7 and R16 (largest clip t after the tap: 0.9019, 0.9142, 0.9219, 0.9072 s over four
  runs) change between identical runs. A "results identical" comparison filters all three (builder aa307eb3).
- **The R13 window runs to the latest tap, the plate plus 60 ms** (`LATE_TAP_MS`); most view-A failures sat in those
  after-plate frames (lead ac801fc8).
- **A failing check can be reproduced without editing `shoot.mjs`:** cut the check's page function out of the file's
  text and run it in a probe; it gave the same failing number (4861 in both; builder afb87045).
- **Earlier Astra (Codex) runs started Chrome only as the headless shell** at
  `.proof-2/chrome-headless-shell-win64/chrome-headless-shell.exe` with `--no-sandbox`; plain Chrome failed in
  `run-v1` ("Chrome failed to start"). Astra could not run `park-shoot.mjs` as written in run 9-1 (no local network or
  CDN in its sandbox) and used its own wrapper, so its "all PASS" was a variant run (lead ac423d23, `run-9-1/run.jsonl`).

## Facts from SHEET-8 (pitcher strategy) and SHEET-9 phase 2 (park), 2026-12-14

- **The physics and play counts cannot move with `makePitch`:** `physics-check.mjs` loads only the `tl-physics`
  block (`loadTL(["tl-physics"])`) and `play-check.mjs` only `tl-play`; 725 and 72 come from physics-check, 85 from
  play-check (lead a53d226d).
- **Tin League's WASTE LOW aim (ring 7/3 of the call zone) lands below the ground on every Count zone** (-0.013 to
  -0.033 m, against +0.031 m on Tin League's own zone), because the Count's zones are taller; the floor for it is
  `PitchPath.MIN_TARGET_Y` (3 in), applied where `PitchPath.make` builds `aim` (lead a53d226d,
  `.proof-8/lead_probe1.txt`).
- **`nextAtBat` does not reset `game.pitchNumber`** (its `Object.assign(game, {...})` omits it), so `testRules` throws
  pitches 1-4 across the four levels and its slow pitch is number 17 (lead a8d96b81).
- **The touch area is the drawn zone plus `SWING_MARGIN_ZONE_WIDTH` (0.5) plate widths on every side**
  (`inTouchArea`); Tin League's miss carries many 2-strike pitches outside it (lead a8d96b81).
- **Page functions can also run in node:** a `vm` context built from the page's own blocks and glue ran the strategy
  rows and 10 of 11 browser mutants in about 16 s a run with no browser (builder a9d669a0, `b2_harness.mjs`,
  `b2_mutants.mjs`). A function passed by `toString()` can take its helpers as arguments
  (`'(' + fn.toString() + ')(cases,key,' + tally.toString() + ')'`), which shares one home with node with no install
  step (builder aa3c2a70).
- **The `strategy` spec takes about 15 s for 840,000 pitches** (builder aa3c2a70, `b3_run1_shoot-strategy.txt`), so
  browser mutants on it are cheap.
- **A scratch mirror of the checks needs the sibling modules:** copying only the edited files and `index.html`
  failed with `ERR_MODULE_NOT_FOUND ... input-tally.mjs`; copy `input-tally.mjs`, `strategy-cases.mjs` and
  `physics-check.mjs` too (reviewer a38e9984). Since `page/`, also `read-text.mjs`, `build-page.mjs`, `page/`, `leaderboard/`,
  `park-home.js` and `cards/` (`tables-check.mjs` T11 and T12 look for the photos).
- **`node shoot.mjs home` rewrites the delivered `shots/A-13u|B-13u|A-mlb|B-mlb|A-youth.png`** (through H-v8's
  `presetShot`); one run changed 4 of them. A "read-only" run snapshots `shots/` first and copies it back (reviewer
  a23e0197).
- **Headless Chrome (SwiftShader) pixels are not exact across launches:** some launches draw a few pixels 1 off in one
  channel, the same pixels in every take of that launch, so a retake inside one launch never changes the result
  (lead a2fba565, `artifacts/SHEET-9/p2/L1-mut-M4.txt`, `p2/v8-probe/`). A second kind is about 107k px at max delta 1
  over the whole frame, on a different shot each launch (builder a18f1089, `p2/B4-v8-rows.txt`). Two identical
  `node shoot.mjs home` runs gave 1-3 px and then 0 px (lead aafbcdf3, `p2/L1-home-1.txt`, `L1-home-2.txt`), and A-13u
  was 3 px off as the third spec and 0 px as the first (lead a7280d0a).
- **Committed shots can be stale:** SHEET-8 changed the page without re-shooting A-mlb, B-mlb and A-youth, which then
  differed from the base page by up to 297k px; re-shoot the base before using `shots/` as a reference (lead a7280d0a,
  `lead9p2_pxdiff.py`).
- **Paths:** `OVERNIGHT-CALLS.md` is `working/view-mock-astra/OVERNIGHT-CALLS.md`, not the repo root, and defensive-iq
  has no `.claude/team-brief.md` (reviewer a888e900). SHEET-9's "folder J" is `working/view-mock-astra/` itself, not a
  `J/` subfolder (builders ac3cb571, a7ceef22).

## 2026-12-14 filing (session 6729b300)
- **Same changed-pixel counts per row band across two camera views mean the noise is a layer that does not depend on the view** (page or compositor), not the 3D render. H-v8's 107k-px noise: A-13u and B-mlb match in 14 of 15 bands (only rows 200-299 differ, 5509 vs 5003) (reviewer adf102ff, `B4-v8-rows.txt`). Also check that each noise kind was measured on the base page, not only the changed page: `10[67][0-9]{3} px` appears only in B4's two merged-page runs.
- **`shoot.mjs` cannot be imported:** no `export`, and its top level spawns Chrome and runs the default spec list from `process.argv` (includes `home`, which rewrites `shots/`). Cut a launch from its text instead (builder a0794ac7).
- **CDP `Input.dispatchTouchEvent` honors its `timestamp`** (epoch seconds): the page's `event.timeStamp` matched within +-0.14 ms over 9,000 taps (`probe-results.txt` lines 8-9), so there is no need to fake `timeStamp` the way `hitCase` does. On 390x844 the field canvas is [13, 110, 364x479] CSS px; 150 of 9,000 probe touches hit a BUTTON below it (line 10), so record the pointerdown target. `event.timeStamp` is coarsened to 0.1 ms: test window edges at +-59 and +-61 ms, never at 60.
- **Headless Chrome `--window-size=390,844 --screenshot` did not give a 390 px layout** (page laid out wider, PNG clipped). Set the viewport with `Emulation.setDeviceMetricsOverride` (Node 24 built-in WebSocket) and have the script print the page's layout width (builder a691d56b, first `1-top.png`).
- **A node-check mirror needs every sibling the checks read:** backstop-check also reads `backstop-sheet.mjs`, `park-home.js` and `index-v8.html` (K6, K8 FAIL with ENOENT otherwise); the list above names only `input-tally.mjs`, `strategy-cases.mjs`, `physics-check.mjs` (lead a8be7016). Applying a page change as an exact-text patch script to the mirror first shows which old rows can no longer run (`lead10_patch.py`).
- **`Console errors: N` also counts page exceptions** (`Runtime.exceptionThrown` feeds the same counter, `shoot.mjs:1972-1974`); there is no separate page-error line (builder ae65eddd).
- **testRules already declares `mid=at(0)` at `shoot.mjs:650`**, and `shoot.mjs:631`'s `contact(...)` fake lacks the `timing_miss` field; `'Off the disc misses'` (`shoot.mjs:653`) asserts old behavior in prose (reviewers acd3f631, a2b72562).
- **The `check` spec and physics-check ran a row's details only on FAIL**; print a precondition from inside the group each run (builder a8b622f4).
- **A mid-task re-run of the shots overwrites `shots/shoot-log.txt`**, breaking a closed task's proof hash; name each run's proof log separately (builder a691d56b, sha 03d08db40633).

## 2026-12-14 afternoon (session 6729b300, after the PC reset)
- **Headless runs pin the CPU.** shoot/probe Chrome runs `--use-angle=swiftshader` (software WebGL): its gpu-process held 11-14 of 28 logical cores (another session mistook it for the owner's tab). Every headless run is capped: `build-10/run-capped.ps1` + `build-10/CPU-CAP-RULE.md`. An affinity cap set on node is lost - the GPU process resets itself to all cores at AboveNormal (`build-10/lead-cap-cpu-smoke-inherit-only.txt`); a job object with affinity+priority limits hung the probe before its first tap (`artifacts/SHEET-10/lead-cap-check.txt`). Live page on the hardware GPU: 0 frames, 0 draw calls while idle; ~142 fps during a pitch (lead a947f525, orchestrator probe).
- **`ideal: undefined` in a probe log is a tap with no swing** (`readTap` sets `kind` only when `game.swing` exists), not a defect (lead a947f525).
- **Delete a run's `.rc` file before each launch**; a stale rc reads as the new run's result, and `echo $? > rc` reads 1 for both a kill and a LATE GATE fail (lead a947f525). `contact-probe.mjs` has no stall watchdog (P2, backlog).
- **The page's `sim/physics/*.gd` cites resolve in `E:/dev/tin-league`, not `baseball-game-tin`**; the page's `tl-physics` script block (`index.html:392-1633`) runs in node verbatim via `indexOf` + `(0,eval)` (researcher ad6b909f).
- **Home-run tests:** a ball clears only if its height at the wall radius is over the fence (a 407 ft landing was 2.59 m at a 3.0 m fence); state whether a harness applies the foul-pole rule (10-20% of HRs on a circle fence); a script meant for import needs a main-guard (researchers ad6b909f, acd73b7a).
- **"Tin League's depths" is two shapes:** `tin-league data/park.json:2-4` = `baseball-game-tin data/exhibition_park/field.json:1125` (325/395/330 ft, 8 ft, full park) vs `baseball-game-tin scripts/game/park.gd:45-53` (symmetric 330/400). bb-1497 uses the first (researcher acd73b7a).

## 2026-12-15 (SHEET-17: the tap and timing scales, the review's bat)
- **SHEET-19:** `play-check.mjs <page>` loads that page's play blocks. Its PL-63 fingerprints cover rulings, events, times, x/z, holder and phase across frames and half-frames.
- **SHEET-20:** Read `Play.decision` as soon as `_choose` returns and check `play.throw.to` for the cutoff's receiving point. The receiver can overwrite the decision, and the last sample reports OVER even if a throw is still in flight.
- **`node shoot.mjs forgive`** runs `forgive-proof.mjs`: the bat, ball, line and dot read off the overlay canvas as they are drawn, and the two scale sliders; it writes `shots/forgive-*.png`. Every other spec judges swings at the page's starting scales (1/3 and 1/2) except `check`, `follow` and `hit`, whose fixed taps run at `?tap=1&slide=0.5` (`REAL_SCALES`).
- **Switch off 3D drawing for a big camera sweep:** about 3,900 redraws in one call were followed by a Chrome graphics restart and a stuck run. Replacing `renderer.render` with `camera.updateMatrixWorld()` still tests the overlay, and two sweeps finished in under three minutes (reviewer a03847e4, `artifacts/SHEET-17/scripts/wr2/`).
- **`timeout` around `run-capped.ps1` kills the watcher and can leave its Chrome running.** Run it in the background and wait for the `.rc` file (reviewer a03847e4).
- **"The player can't get the camera there" must cover every control that moves it:** Height and Tilt stay enabled during a pitch, "Look around" does not (reviewer a03847e4, `artifacts/SHEET-17/scripts/wr2/rim-high.txt`).

## SHEET-24 (fielder assignments)

- **Use the primary's run target for the 150 ft split** (`Play._spot_run_target` at contact). It includes the field
  clamp's correction to the intercept. Check the assignment there and use `sample(t)` for the actual run after
  reaction time (`play-check.mjs`, B01–B20).
- **The catcher fielding the ball sends the pitcher to home.** The delayed Youth roller at 40 mph / -8° / 28° stays
  a triple. An infield ball with the catcher free leaves home open. The late sweep sets the same delay for all nine
  fielders with the `reactions` seam (`build-24/late-sweep.mjs`).
- **Node evidence:** `build-24/sweep.mjs` compares outcomes, throws, random draws and fielder distances against
  `base.html`. `build-24/job-mutants.mjs` runs the play check against each wrong page and prints its failing row.

## 2026-12-17 (the derby's four fixes, v52)
- **An arm's `choose` aims in zone cells, y 0 the bottom and 1 the top** (`TL.Pitch.zone_point(x, y, zone)`), not in the half-zone units of a pitch's `x`, `y` (`DERBY_ARM`, `mode.js`; `makePitch` converts both).
- **`derby-rows.mjs` plays pitch number 10 of a fresh `?seed=shots` page** (`proof.game.pitchNumber=9` first), so its fixed taps give the same ball every run; a round's nine misses come first. Its probe of taps: dy -3 (fly 382 ft, caught), -2 (homer), 1 with ms -40 (foul), 2 (grounder).

## 2026-12-16 (Work the Count in index.html)
- **`node shoot.mjs slow`** plays Work the Count at every level on a stepped clock. Drawing is switched off (`renderer.render` replaced): with it, one level took over a minute in software.
- **`game.pitch.releaseAt` is the real clock even in a stepped run**, so a stepped time is measured from the test's own `now`.
- **The server's `/site/` serves the folder as Pages does**, with real 404s. `page` (the address most specs use) is on it.
- **`node gpu-lost-check.mjs <folder> "index.html?mode=slow"`** needs a real GPU and runs outside `shoot.mjs`.

## 2026-12-17 night filing (session 6729b300)
- Two pitch frames: an arm's `choose` aims in zone cells, y 0 the bottom and 1 the top; a thrown pitch's x and y are half-zone units, 0 the middle and
  negative high. A plan mixed them and put 200 of 200 pitches 12 in low. A flown pitch crosses up to 0.0034 in off its target: give a position row 0.01 in.
- `TL.HitOval.aim_share` takes a batter object. A bare number reads as an average rating (0.333 for 38, 50 and 88 alike), with no error.
- A play's `t_ball` is when the play is decided, not the first touch, and its AIR phase ends at the wall. Use `Derby.firstTouch`.
- A mutant copy of the page in a subfolder fails with "Scene did not load": its assets resolve from its own folder. Put
  `if(location.pathname.startsWith("/site/"))document.write('<base href="../">')` in the copy. Each takes 4 to 6 minutes; one that ends in seconds never launched.
- `row(name, ok || text)` can never fail: the text is always true. In `evaluate`, elements with ids are globals; other things come through `proof`.
- `go` in `shoot.mjs` opens an address that has a key other than `v` with `contact=new`, unless it names `contact` itself, and with `aim=tap`, unless it
  names `aim` itself, because the specs were written for the New hitting and for taps aimed by the finger. `go(address, { asOwner: true })` leaves the
  address alone: the page as the owner gets it, with Standard and Automatic aim. A row that touches the ball on purpose there adds `&aim=tap` itself.
  A game started from the menu gets neither: its address has only `v`, so the phone must have saved what the row needs.
- `stand-in-page.mjs` exports `openPage(folder, search, storage)`: the page's own parts that decide something, played in node with no pictures (presses, the pitch clock, the settings sheet and its history step). `refresh()` on what it returns loads the page again in the same tab: the storage and the history stay. About 50 ms to open.
  It also holds what the rows of `hitting-check.mjs` and `aim-check.mjs` share: `everyPick`, `everyToss` and `countSwing` play every swing and hit, `pillShows` reads the approach pill.
  Who bats in the derby's judged swings (T3 in `aim-check.mjs`; C8b, C9a and C10a in `hitting-check.mjs`): two men, `DERBY_MEN`. The first is the one the page sends (contact 35, timing 50, power 99), the second is typed (contact 84, timing 72, power 34) and seated by `seat`. With the first alone, a timing share fixed at .5 in the derby passed every check: his timing of 50 gives the same number.
- `swing-by-hand.mjs` works out what a swing has to be judged with, and its contact: the page's aim, the shares (a New tap's past the sweet spot too: `newTapShare`), New's reach and its edge in time, where the bat is sent and when, and where the ball has to come down (`landsAt`) and does (`calledAt`). The turn of a swing is the page's own, held to that place. A pitch's best moment is `bestMsOf` in `stand-in-page.mjs`, and `pressAt` counts from it. Its numbers are typed, but for a tap's own share, which is the page's `TL.HitOval.aim_share` (T2 holds it to typed values at contact 50). A man put at the plate with `seat` is judged by the ratings the check typed, not by the page's `BATTER`. Never call the page's own function for a wanted value: scatter x .8 in the derby passed every check while `autoAimAt` ran the page's `autoAim`.
- Swings of two opened pages are compared as text (`sameSwings` in `aim-check.mjs`): each page is its own vm context, so `isDeepStrictEqual` calls equal objects of the two different, and a row that wants a difference passes on anything.
- `page-call.mjs` exports `pageCaller(evaluate)`: it runs a page function from node, with values and other page functions as arguments. A browser spec that needs one imports it.
- A new `*-check.mjs` in this folder blocks a publish that is already tested (`--passed` counts every one): keep the next version's out until it is live.
- `coverage.mjs` is the whole node part of `test-all.mjs`, and runs every time: about 3 minutes, nearly all of it `play-check.mjs` (it was 9, with each check run twice, in series).
- The node checks run at the same time in this folder (`run-checks.mjs`), so a check may not write a file here or read what another one writes.
- A typed line number of a growing file in a proof goes stale at the next version: `build-54/proof.mjs` expected `page/page.html` line 388, and v54 made it 391.
  That one is counted now; its other typed ones (255, 12, 42) can go the same way (builder a1650bfc).
- A scratch copy of the node checks also needs `build-11/stats-expected.json` and `build-11/stats-fixture.json` (`stats-check.mjs` reads both; builder a1650bfc).
- A fixture for a "newer than" rule sets its file times itself (`datedAhead` in `build-54/proof.mjs`): files written in one go can share a time, and the first run failed at random (builder a02c91b0).
- "His star does not cut a name of 14 characters" depends on the letters, not the count: on the narrowest screen "Example Hudson" is cut and "Example Player" is not. That name was changed after v54's last run, so it first failed at v55; the record now hashes the test files too.
- `build-18/passed.json` is not in git, so overwriting it loses the only copy: copy it first.
- The derby's effects run on the play's clock (`play.now - play.t_contact`), never `performance.now()`, or stepped tests and pictures show the wrong moment (builder a2f71bb1).
- `pitch.clock` is the pitch's own time, s: the delivery's up to the release, then the ball's. The smoke and the glowing stitches run on it, so a stepped pitch shows the right moment.
- The 3D scene draws `smoke` and the held flame `fire` before the zone and ball. The flying ball's glows are drawn on the overlay canvas, as v56 drew them (`page/derby/tail.js`); `fireDrawn`, `fireThrough` and `fireGlows` read them there. `fireDrawn` compares frames with and without the held flame or the flying glow on the ball. `sparksSeen` reads the flash and sparks on the overlay canvas.
- The derby's arm tosses at 68 mph, and its `haste` (`FASTBALL_MPH` over 68) makes the pitch fly in as fast as Swing Away's fastball. `throwPitch` and `pitchAt` apply it to the ball's path, so `flightMs`, `tapMs`, `timingMs` and `t_contact` are all the time seen; `pitch.path` alone is on the thrown clock. Not in `pitch.stretch`: taps are judged on that clock, so a stretch under 1 would count every miss for more.
- A change to the derby's toss, to the contact physics, to the park or to how a tap's miss is counted (the contact rating's share, the reach, the sweet spot) makes the computer players' rounds stale: run `node shoot.mjs rivals` again. `haste` does not change them.
- `sparksSeen` at contact in `game-spec.mjs` counts mostly the flash (about 696,000 pixels): it would not notice missing sparks.
- **The Derby camera shake runs on the real clock** (`derbyMode.shake`, 420 ms), so a stepped spec can reach the result while the
  camera still moves. Wait until `shake(...)` is null and render again before measuring (`field-spot`, lead acfad2f7, 2026-12-21).
- **A page mutant can be made in the built `index.html` alone:** `node build-page.mjs` restores the same bytes. The spec still
  saves pictures of the broken page into `shots/`, so run it again afterward.
- **`hitCase` in `shoot.mjs` throws on a New swing that misses**, saying where its tap landed: a sweep that includes misses needs a `try`.
  After a panel opens or closes, wait for `fieldDrawn()` before a tap: until the next frame `screen` gives places in the old picture.

## 2026-12-25 (the splash, What's New, `news`)
- `shoot.mjs` stores this build as the last one seen before every page loads (`keepBuildSeen`), for every spec but `news`. Without it any spec that opens the menu on a phone with saved data meets the splash.
- `news` plays on `/proof/`, so `PAGE=<a wrong copy of index.html>` works with it from any folder.
- A page opened twice at the same address is a refresh and keeps its history step. `news` opens a plain file of the site in between, which is also what Back must find behind the game.
- **A dialog's `close` event comes with the next drawn frame, not at once.** A spec that opens the same sheet again before it plays on another page than it thinks: the late event goes a step back too many (`derby` failed so once on a busy PC, with taps that "hit" because the page before aims by itself). After a sheet closes, wait for a frame (`gone` in `derby-hitter-spec.mjs`).
- A browser closes a dialog without asking (no `cancel`) on a second quick Escape, and on the first one after a reload. T24 has both.
