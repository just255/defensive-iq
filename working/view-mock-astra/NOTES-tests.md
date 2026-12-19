# Test notes - the Count (view-mock-astra)

The page's code lives in `page/`, one file per job, and `node build-page.mjs` builds `index.html` from it: `page/README.md` says where each job lives and how to add a feature.

## What tests each feature

`node test-all.mjs <prefix>` runs every unit check below, and the browser specs that the changes since their last pass call for (owner, bb-1659). `spec-table.mjs` says which specs a file reaches: a new file gets its row there, and until it has one a change to it runs all 18. `build-18/passed.json` keeps each spec's last pass, with the version and the files' hashes; `--all <prefix>` runs every spec, and `--counts` prints what ran and what was carried. A new feature ships with a happy-path row in one of these, and `node test-all.mjs <prefix>` passes before publishing (owner, bb-1646).

| Feature | Unit check (node, no browser) | Browser spec (`node shoot.mjs <spec>`) |
|---|---|---|
| Main menu and Back | NONE | `check` (`menuModes`: each sign, the logo, the phone's Back); `derby` (the two groups, Back closes the pair) |
| Exhibition | `rules-check.mjs` (balls, strikes, outs, runners, tally) | `game` (170 pitches against each pitcher at each level, a refresh); `derby` (Exhibition starts the game) |
| The five pitchers | `staff-check.mjs` (who they are, their plans); `pitch-check.mjs`, `pitcher-check.mjs` (the throw and the call zone) | `strategy` (their odds over 840,000 pitches); `fuzz` (all five, random play); `game` |
| Holding to load a swing, its ring and the ring's size | `hold-check.mjs` (the levels, the press, slide and letting go through the page's own functions, what the ring draws, the kept size); `rules-check.mjs` (Work the Count's three aim shares) | `game` (a tap, a short and a full hold; a slide; held through; let go in the windup; the ring; the derby's press). Checks swing through `kit.tap`, which presses and lets go |
| Settings | `hold-check.mjs` (size limits, save and reset, and a pitch's input and clocks while the sheet is up) | `check` (the gear and level at 412, 375 and 360 px, opening from the menu and each mode, live preview, reload, Reset, Done, Escape, tap outside, phone Back, and pausing both an automatic pitch and one in flight) |
| Nine hitters and the cards | `lineup-check.mjs` (the numbers, the saved book) | `cards` (the card, its sliders, Back, the pitcher's card) |
| Work the Count | `rules-check.mjs` (the points a pitch earns) | `slow` (every level, the pick and the slowdown); `fuzz` |
| Home Run Derby: rules, fire, record | `derby-check.mjs` (ten outs, the fifth homer lights the ball and the fourth, the sixth and an out do not, only the pitch with four in a row smokes, records; `firstTouch` on a grid of about 900 balls and two that meet the wall). `flame-check.mjs` checks the flying ball's glows against v56's burn() glow for glow (place, size, lift, sway, strength, gradient stops) at three pitch and three homer times, the clock-based tail, the additive layer laid once over the field, the clear front quarter of the ball's disc with its soft edge, the steady glow on the ball, and the held flame. | `derby` (a round, the fire, the final; `derby-rows.mjs` D1-D5: the groove, a soft toss that reaches the plate as soon as Swing Away's fastball, the homer-only camera, the first touch, the card over a bare field, a tap as early or late counts as in Swing Away); `game` (a lit ball burns, pitched and hit; the pitch with four in a row has smoke behind it and glowing stitches, and no other pitch has; the fire stays within two ball widths of the ball, leaves the center of the pitch's face clear, leaves a tail of glows, and is mostly hidden while the ball is in the glove; the fifth homer has fire at contact and burns in flight; a first homer has none at contact or past the wall; a round, the record after a refresh) |
| Home Run Derby: camera | NONE | `derby` (a homer stays in view past the wall); `game` (the camera drops low as a homer leaves) |
| Leaderboard | `leaderboard-check.mjs` (rank, ties, neighbors, a second source, the ten saved rounds, version 51's record, the rivals' data, the real people's typed rows, his own typed row left out on his phone) | `leaderboard` (his place on the card that ends a round, the board's rows, every way in and out, no pitch while it is open, what is saved and what is not, a name that is HTML, a real person's gold row and star beside "You", no gold row for a round this phone played, both screens at four sizes) |
| Cameras and Look around | NONE | `test` (`testCameras`, file and HTTP page); `look`; `look-test` (drag, pinch, wheel, views restored); `game` (the camera pill) |
| Levels and Slow x4 | NONE | `slow` (the four levels); `game` (Slow x4 turns on, a new level mid-pitch); `test` |
| Update button | NONE | `check` (`updateButton`) |
| Installing | NONE | `check` (`installable`) |
| Saved stats and slider reset | `stats-check.mjs` (the record, the store, the filter); `lineup-check.mjs` (a reset clears one player) | `cards` (the second tap clears him and nobody else); `game` (a refresh keeps the stats and resets the sliders) |
| Throws, fielding and base running | `play-check.mjs` (Tin League's cases, the Count's park, cutoff plays) | `hit` (a grounder to the third baseman, thrown to first); `game` (men on base) |
| Batted-ball physics | `physics-check.mjs` (Tin League's baselines); `real-check.mjs` (MLB 2025 carry and spray) | `hit`; `follow` (the camera on the ball); `swing`; `forgive`; `oval`; `batter` |
| The park and wall | `backstop-check.mjs` (the net and stand behind home); `play-check.mjs` (the park data) | `wall` (pad and sign matrices against the rounded wall); `follow` |
| Tables looked up by name | `tables-check.mjs` (every table the page looks up by name has a row for each name: pitch kinds, counts, levels, the cards, the play's words) | NONE |
| The page is what its source files build | `page-check.mjs` (names the file and line that differ; no code in the markup file; no file left out); `test-all.mjs --passed` runs it again before publishing | NONE |
| Every function of the page's logic blocks | `coverage.mjs` (names each page function no unit check runs; fails on a new one; `test-all.mjs` runs each check once and takes this verdict from the same runs) | NONE |

Not in the list the player sees but run by it: `swing`, `forgive`, `oval` and `batter` cover tapping and the batter's pose. `swing-rig`, `owner`, `home`, `sweep` and `physics` are `shoot.mjs` specs that `test-all.mjs` does not run. `gpu-lost-check.mjs` needs a real graphics card and is run by hand.
`node shoot.mjs rivals` is a maker, not a test: it plays the computer rivals' ten rounds each in the page and writes `leaderboard/rivals.js` from `leaderboard/people.json`. Two runs on one page give the same bytes.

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
- **`node shoot.mjs forgive`** runs `forgive-proof.mjs`: the bat, ball, line and dot read off the overlay canvas as they are drawn, and the two scale sliders; it writes `shots/forgive-*.png`. Every other spec judges swings at the page's starting scales (1/3 and 1/2) except `check`, `follow` and `hit`, whose fixed taps run at `?tap=1&slide=1` (`REAL_SCALES`).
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
- The 3D scene draws `smoke` and the held flame `fire` before the zone and ball. The flying ball's glows are drawn on the overlay canvas, as v56 drew them (`page/derby/tail.js`); `fireDrawn` and `fireThrough` still read the removed `fire-tail` and `fire-leather` meshes and need moving to the overlay (v63 open item). `fireDrawn` compares frames with and without the held flame or the flying glow on the ball. `sparksSeen` reads the flash and sparks on the overlay canvas.
- The derby's arm tosses at 68 mph, and its `haste` (`FASTBALL_MPH` over 68) makes the pitch fly in as fast as Swing Away's fastball. `throwPitch` and `pitchAt` apply it to the ball's path, so `flightMs`, `tapMs`, `timingMs` and `t_contact` are all the time seen; `pitch.path` alone is on the thrown clock. Not in `pitch.stretch`: taps are judged on that clock, so a stretch under 1 would count every miss for more.
- A change to the derby's toss, to the contact physics or to the park makes the computer players' rounds stale: run `node shoot.mjs rivals` again. `haste` does not change them.
- `sparksSeen` at contact in `game-spec.mjs` counts mostly the flash (about 696,000 pixels): it would not notice missing sparks.
