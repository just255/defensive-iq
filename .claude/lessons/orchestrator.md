# Orchestrator lessons - the Count (read before writing a sheet)

- **Name a pitch by its coordinates and print where it crosses.** Negative y is HIGH (`working/view-mock-astra/NOTES-tests.md:8`), and SHEET-18 rev 1 still had high and low swapped in its table and in row S1, so its worst
  case (Youth low inside, (-0.9, 0.9)) was named "high inside" (sheet review 1, finding 1; `artifacts/SHEET-18/scripts/rv18_1/y.txt`).
- **Take label and tolerance numbers from a fine scan.** A height read first hit to last hit on a grid is up to two steps short: SHEET-18's 0.25 in grid gave 2.5 in where a 0.02 in scan gives 2.74, so its +-0.1 row would have
  failed correct code (finding 2; `rv18_1/h.txt`).
- **Before a row reuses a helper from another spec file, check that it is exported, what it returns on BOTH sides, and that its file is in the Fence.** `outlineGap` returns 0 for every inside point, and `forgive-proof.mjs`'s
  canvas recorder was a local function (finding 3).
- **Give every check in the after list a run in the before list** (finding 5), and say how a changed picture goes back without git (finding 6).
- **A row cannot ask for a tap the page refuses.** `handlePointer` returns early at or past `LATE_TAP_MS` (90 ms), so SHEET-18's 100 ms late row had to set `game.swing` itself (`artifacts/SHEET-18/build-report.md`, "What the sheet got wrong").
- **A "redraws by itself" row uses `listen()` from `overlay-marks.mjs`, never `record()`**, which renders and so hides a missing redraw (same report, LESSONS).
- **Pick swings whose tap is off the ball when a wrong version moves the center:** on the ball and on time, the ball's and the bat's centers are the same point and the wrong version looks right (same report, LESSONS).
- **Prove "contact did not change" with `hit`, `follow` and `forgive`, not `swing`**, which taps in real time (10 ms early in one run, 21 in the next). A spec that printed "Console errors: 0" and then exited 1 with `EPERM` on its `.headless-*`
  folder failed only its cleanup: read the `.err`, repeat the run, remove the folder (same report).
- **The bat has two angles.** The attack angle (about 9 deg) is the way the barrel moves and sets the launch; the bat's lean (`vba_for`, about -32 deg) is how it is held and turns the oval. SHEET-16 read the owner's "swing tilt" (bb-1543) as the first and got the
  oval wrong until bb-1556. When the owner names an angle, say in plain words which of the two is meant.
- **Ask before adding anything to a view the owner did not ask for.** SHEET-18's shaded line-drive area was my idea; I "told" the owner, took no reply as a yes, and spent most of 751,186 tokens on it. It was cut (bb-1560: "It's confusing and doesn't tell me anything").
- **When "remove that" could mean two things on the screen, name both before removing.** bb-1560's "that line" was the shaded band only; I also removed the green ring and had to put it back (bb-1561).
- **`listen`, `record` and `outlineEdge` are not in the live tree:** `overlay-marks.mjs` and `oval-proof.mjs` are in `working/view-mock-astra/artifacts/SHEET-18/removed-green-area/`; the live recorder is the local one in `forgive-proof.mjs`.
- **Stopping a `build-*/runs.sh` run leaves its node and Chrome alive.** Run `working/view-mock-astra/build-18/stop-run.ps1` (it names the spec in its node filter) before the next run.
- **"It can't happen" from a sweep is only as true as the field it counted.** Asked how to hit a home run, I counted `ruling === "home_run"` (over the wall) in 148,500 swings, got 0 and told the owner "you can't"; minutes later the owner had one: `scoring` "home_run" is also
  an inside-the-park one. Count `scoring` / `bases`, the thing the player reads on the screen (`artifacts/SHEET-20/findings.md`).
- **Codex has a short-term limit too.** The SHEET-19 build (8,559,970 in / 39,699 out) used it up and its work review had to wait about 50 minutes (reset 23:02). `agent_run.py --max-wait-minutes 90` waits by itself.
- **Before writing a fielding rule, read DPB's positioning chapter and code, not only the sim file the Count was ported from.** SHEET-20 sent outfield throws to a base and put cutoffs under "not in this job"; the owner: "Outfielders throw to cutoffs. Not to bases" (bb-1568). The rule was already written in `E:/dev/baseball-game-tin/docs/library/baseball/bases-and-backups.md:66-77`
  and `scripts/game/responsibility.gd`. I had opened `relay.gd` and left it for later without asking. Cost: one build (3.0M Codex tokens in).
- **The drawn park bends with one function.** Everything past the infield is built round a 100 m circle (`padding`, `terraces`, `lights`), so one radial bend at load reshapes it (`artifacts/SHEET-21/scripts/wallproto2.py`, pictures `cmp-mlb.png`). Place a light tower whole; bent part by part, the corner lamps shear off their frames.
- **A copy of `shoot.mjs` in a `build-*/` folder runs from that folder:** it changes to its own folder first, so give `PAGE` and output paths relative to it.
- **Read `run.jsonl` a minute after starting Codex, before telling the owner it is working.** The SHEET-20 rev 3 review hit Codex's usage limit on its first request (2026-12-15 23:41, limit resets 04:04); `agent_run.py` waits silently, and I told the
  owner "Codex is reviewing the plan now" 13 minutes later. A `turn.failed` line in `<out-dir>/run.jsonl` is the sign.
- **Do not add an exception to the owner's own words and count silence as a yes.** bb-1568 said "Not to bases"; SHEET-20 rev 3 still let an outfielder throw to a base for an out ("my call, no veto"). The Codex review failed it; following the words exactly changed 2 of 490 throws (`working/view-mock-astra/artifacts/SHEET-20/rev4/rows.txt`).
- **When a shape or rule in a sheet changes, re-run its typed test balls.** MLB 99.5 / 30 / 32 cleared the pointed wall and is a double off the rounded one (`artifacts/SHEET-21/scripts/clear.mjs`).
- **Publishing a small change while a bigger one sits uncommitted in the same file (2026-12-16, five builds in an hour).** Write the edit as an exact-text script (`build-23/apply-*.mjs <folder>`), run it on a clean copy of HEAD (`git -c core.autocrlf=false -c core.eol=lf archive HEAD . | tar -x -C <folder>`; without those settings the copy comes out CRLF and every check fails to find its blocks) and on the working files, test the clean copy, then stage its files with `git hash-object -w --no-filters` and `git update-index --cacheinfo`. The bigger change stays uncommitted and its diff against HEAD stays its own.
- **Every publish of `index.html` is stamped first:** `node version.mjs stamp <folder>` writes `VERSION` in the page and `version.json` together; commit both. `node version.mjs check` fails when they differ. The link is `?v=<version>`.
- **A default or scale that moves breaks typed expectations in the browser specs, not only in the node checks.** After the timing change I pushed with `forgive` failing (its slide was typed for the old scale). Run `forgive` whenever a slider's meaning, start or address changes.
- **"Too rare" starts from what the code can reach.** Home runs: 0 of 1,200 swings clear a 400 ft circle at any power; the rounded wall alone gives 1.7% at power 50 and 4.8% at 99 (`artifacts/play-feel-2026-12-16/homers3.txt`).
- **A Codex run that hits its limit sleeps, then resumes and edits the files again.** Build 2 of the fielder jobs stopped at 10:00 with the work done and only its report missing; I finished it from `build-24/` and stopped the sleeping task (TaskStop) before publishing. Check `ls -lat build-<n>/` at a limit stop: the evidence may already be complete.
- **"Covers stay as they are" must say which men and which balls.** The fielder-jobs prompt kept the covers of first, second and third and forgot home when the catcher fields; Codex stopped on it (a Youth roller became a home run, `build-24/late-infield.txt`).
- **A mock that plays the real game is a script over the live page, not a second page.** `working/view-mock-astra/build-26/make.mjs` inserts one module and one stylesheet into `index.html` at seven exact-text places and wraps `updateUI`, `finishPitch`, `nextAtBat` and `advance`; built and published in about 15 minutes (5decda5). It stops with an error when the live page's text moves.
- **The contact code already does the slow mode's guesses (measured, `build-26/calib.mjs`, MLB fastball down the middle, aim share 1/3):** right cell 107 mph; one cell low 86 mph at 49 deg; one cell high 86 mph at -31; the far corner a miss; 55 ms early (fastball named, changeup thrown) about 60 mph and foul. An INTENDED early or late swing must not slide the bat off the ball: add back the slide of the preferred part, or every pull is weak.
- **Say which number is the owner's 80%:** `latest.json` is written by every session and one field differs (48, 49 and 78 within an hour); read `rate_limits.seven_day.used_percentage`, not the first `used_percentage` a grep finds.
- **Publishing while Codex edits `index.html` in the main folder (2026-12-16, v26 and v27).** `git worktree add --detach E:/dev/defensive-iq-menu HEAD`, build and commit there, `git push origin HEAD:main`, then in the main folder `git reset -q <hash>` and `git checkout --` only the files Codex is not editing. The main folder's `index.html` then LACKS the published change: bring it in with `git merge-file <ours> <base> <theirs>` (all three with LF endings; the menu merged with no conflict) before any commit from there.
- **A new worktree checks files out with CRLF,** so `backstop-check` K6 and K8 fail on `park-home.js` and `index-v8.html` until those two are LF (`sed -i 's/\r$//'`, then 28 of 28 pass). It is not the change.
- **Codex's limit can be lifted before the time it states.** It said 2:08 PM; a run started at 12:41 went through at once. Try a run before planning round the stated time.
- **The owner's taste in names (bb-1586):** no slogans or descriptions on a menu, and no ad-copy or generic game words (Full Speed, Arcade, Strategy all refused). What landed were a coach's phrases: Swing Away, Work the Count.
- **A browser spec's cleanup must not throw** (2026-12-16, v28): `shoot.mjs`'s `finally` deleted a locked Chrome
  profile folder and its EPERM replaced the spec's own error, in s30, s31 and s32. It now prints `left behind`. A spec
  that fails with EPERM only says nothing about the page: look for the first error.
- **When a rule becomes the same for every level, the browser specs need the same sweep as the Node checks**
  (2026-12-16, v28): the levels build updated the Node rows, but `forgive` still expected each level's old bat, and
  `follow` a 13U ground ball that used to be a single. Both were stale tests, not page bugs (commit a9b2fd9).
- **Home runs at v29 (2026-12-16, bb-1590):** the hitter's power was what kept them rare, not the wall or the air. At
  power 50 the best ball to center carries 382 ft against a 399 ft wall; at 99, 405 ft (`build-19/hr-why.mjs`). The
  sweep went from 1.2% to 3.7% of fair balls. A power change moves `stats-check`'s typed speeds only.
- **A menu screenshot taken right after a load catches the fade-in** (2026-12-16): wait 4 s before the picture.
- **A quiet Codex run may be waiting out its limit** (2026-12-16): `agent_run.py` prints nothing until the end, so a
  run with an empty `last.txt` can have stopped in its first minute. Read the last line of its `run.jsonl`: it names the
  limit and the hour it lifts. Its files may already be usable; the seven signs were.
- **The owner's taste in screen parts (2026-12-16, bb-1596 to bb-1604):** a pull-up drawer for the menu was "awful" as
  drawn; a floating banner lost to a button inside the bar that was already there; cameras went into an existing pill;
  a small copy of the logo lost to the real logo; words ("Bases empty") lost to a picture (the diamond). So: reuse the
  part already on the screen before adding a new one.
- **A gradient inside a hidden (`display: none`) SVG paints nothing** (2026-12-16): the header's copy of the logo lost
  its cream fill. Shared art lives in its own zero-size SVG outside both users (`svg.art` in `index.html`).
- **The sign mocks embed three.js in their import map (1 MB)**; the live page loads it from the CDN. Copying a mock over
  `index.html` must put the live import map back, and the three version-check lines in `watchVersion`.
- **The worktree's push is refused after a ledger commit from the main folder.** Reset the worktree to `origin/main`,
  check out only the changed files from the refused commit, and commit again (`git commit -C`).
- **chrome-devtools saves screenshots only under its workspace roots:** use the session scratchpad, not `E:/`.

- **A 2D canvas used as a three.js texture needs `willReadFrequently: true`, and the page needs a redraw on
  `webglcontextrestored`** (v35, b086ec7, 2026-12-16). A phone drops graphics memory while the tab is in the
  background; three re-uploads each texture from its canvas, and a canvas that also lived in graphics memory comes back
  blank (black sky, no crowd, no lettering), while a `DataTexture` survives. A screen that draws only on demand stays
  empty until something redraws it. Re-check: `node gpu-lost-check.mjs <folder>` (CDP `Browser.crashGpuProcess`, real
  GPU; the swiftshader runs in `shoot.mjs` cannot show it). Before the fix 419 of 765 worst change, after it 0.
- **A mock built in a subfolder keeps `../` paths; after copying it over the live page, `grep -n '\.\./' index.html` and
  read `git diff` without the art** (v34 to v36, 2026-12-16). Sign 7's copy gave a 404 on Work the Count and silently
  stopped the Update button (`../version.json`; the failure is only a console warning). The owner found both. The live
  page's console showed that 404 while I was checking another bug, and I passed over it: an error on the live page is
  followed up the moment it is seen. `shoot.mjs check` now serves the folder as Pages does (`/site/`, real 404s),
  presses every sign and tests the Update button.
- **A mode merged in from its own page inherits every session-wide value** (v39, a06ce68). `game.tally` leaked Work the Count's strikeouts into Swing
  Away: `nextAtBat` does not reset it, and the mode check only read the mode's name. The independent review found it; my own runs had
  not. List what the page keeps between at-bats (tally, sliders, address, camera) and test each across a mode switch.
- **Prove a new spec on a page with its feature disconnected:** 52 `slow` rows passed with all four picks ignored. Run the copy with
  `PAGE=<path> bash build-18/runs.sh <prefix> "shoot.mjs slow"`.
- **A stepped run draws every frame in software:** replace `renderer.render` first (NOTES-tests.md), or one level takes over a minute.

- **The computer pitcher has one fixed intent per count** (measured 2026-12-16, 1,500 pitches a count): in the zone 100% in 8 of 12
  counts, 0% at 0-2, 17% at 1-2 and 2-2, 49% at 0-1. MLB 2019-20: 36% at 0-2, 46% in the other two-strike counts, 49% outside 0-2
  (blogs.fangraphs.com/how-should-pitchers-approach-0-2-counts). Waiting on bb-q1306.
- **A late swing meets the ball nearer the hands, an early one nearer the bat's end** (geometry: contact is out in front of the body,
  so a late ball is closer to him; INFERRED, no published source found). `HitOval.slide` already does this.
- **Tin League's `Choice.pick` always plays the lead runner it can get**, and its man on first goes halfway on every fly: with two out
  73% of grounders with a man on second became tags at third, and 41% of pop-ups with a man on first became double plays
  (`build-40/realism.mjs`). The Count's port differs on both (its header says how); tell the baseball session (bb-q1287).
- **A command over about 32 KB does not reach the shell:** write a patch script with the Write tool, then run it.
- **Well-hit balls off a fastball fell about 45 ft short at line-drive angles** (owner's 109.1 mph, 22 deg lineout,
  2026-12-16, bb-1607). MLB 2023-25, 108-110.2 mph at 21-23 deg within 6 deg of center: 97 balls, median 414 ft, 51
  home runs, 19 outs (`working/view-mock-astra/build-40/savant.mjs`); ours 368 ft to a 400 ft wall. Cause:
  `Spin.of_contact` scales the whole friction impulse by GRIP 0.40, tuned with NO incoming pitch spin, so the ball also
  keeps ~71% of the pitch's spin: at 22 deg, 29 rpm off a 2,200 rpm fastball, 1,601 rpm and 404 ft with none
  (`build-40/cf-cause.mjs`). Tin League's `sim/physics/spin.gd` has the same constant.
- **`scratchpad/rv` already holds another agent's files:** a reviewer's `mkdir -p` + `cp` went into it. A review prompt
  names a scratch folder of its own.
- Tin League's play files are in `E:/dev/tin-league/sim/play`; `E:/dev/baseball-game-tin` has none.

- **The pitch's spin does not reach the batted ball** (v41, bb-1607). MLB 2025: at one exit speed and launch, balls off fastballs and off
  breaking balls carry within a few feet of each other (`build-41/real-carry.mjs`), and Nathan's page says the outgoing spin is
  nearly independent of the incoming (baseball.physics.illinois.edu/oblique.html). With the pitch's spin out, GRIP 0.40 is still the best
  fit. Carry off a fastball: 39 ft rms from MLB's medians in v40, 8 ft in v41 (`build-41/carry.mjs`).
- **High flies carried 15 to 40 ft too far** for want of drag that grows with the spin factor. One term above S = 0.30 fixes it
  and leaves pitches alone (`build-41/fit2.mjs`). Wind is not the cause: roofed and open parks have the same medians within 5 ft, only a
  narrower spread (`build-41/wind-pull.mjs`).
- **The bat's lean makes grounders pulled and flies go the other way.** Launch and spray were independent before. On-time contact on a
  middle pitch is pulled about 13 deg in MLB 2025, and location turns it 13.4 deg per half plate, not 22.
- **Send REAL balls through the game before blaming the fielders or the park** (`build-41/outcomes.mjs`): speed, angle and bearing
  from Statcast, our play engine, then compare the results. It split "what the swing makes" from "what the field does" in one run.
- **Keep recorded baselines, switch the new settings off for them** (`tinLeagueSettings` in tl-blocks.mjs), and hold the Count's own
  values to outside data in their own check (`real-check.mjs`, which v40 fails). No row was re-based.
- A batch of play simulations that keeps its result objects runs out of memory at about 5,000 plays: keep the words, not the play.
- **"The old build fails this check" does not show that each row can fail** (v41 review, a963f671): v40 failed 6 of real-check's 14
  rows, yet five of v41's new settings could be put back with all 14 passing. Put each new value back, one at a time
  (`build-41/mutants.mjs`), before calling a check its holder.
- **A helper that resets settings can make an old row compare a value with itself** (same review): `tinLeagueSettings` sets
  REACT_IF_MEAN to the 0.35 that play-check.mjs:274 compares it with. Grep the checks for each value such a helper sets.
- **A timing window also sets which directions a swing can reach** (v42): spray turns 0.9 deg per ms, so tightening the complete miss from
  52 to 40 ms would have cut the opposite field from 34 to 22 deg on a middle pitch. The owner saw it before I did. Show the
  reachable angles (`build-41/spray-range.mjs`) with any timing option.
- **A curve with the same end point is kinder everywhere between** (v42): the arc keeps the 52 ms miss, and contact 20 to 40 ms off
  gained up to 24 mph. Compare homers before and after any change of path, not only the window.
- **A panel added below the field broke a hand-typed height** (v41 to v43): `.park` was `100svh - 279px`, so the Runs row pushed the totals off a
  412 x 807 phone, a size no spec opens. The field now flexes. Check new panels at 412 x 807 too (`build-43/shots.mjs` measures 12 sizes).
- **Why runners stop after one base** (bb-q1315, measured on the 1,200 real balls, `build-43/advance.mjs`, none or one out): second to home 11% on a
  single (MLB about 50 to 60%) and 25% on a double; with a man on first 6 doubles where two outs gives 63, since a held runner caps the batter. Two wrong
  reads: with fewer than two outs they freeze or tag until the ball LANDS, however sure the hit; and `_defense_dt` times a direct throw, though
  our outfielders always throw to the cutoff. Timing the relay alone (`build-43/proto.mjs`) only moved 11% to 13%: the late start is the bigger part.
- **DPB has no better runners to copy**: its playable version takes one base and stops (`baseball-game-tin/scripts/game/play.gd`, `_step_runners`), and its sim's
  margins are untuned starting values (tin-league `docs/backlog.md:226`). The owner's rule (bb-1613): do not tune to a rate; give runners traits.
  DPB does have pitcher speeds: 80 to 102 mph by rating, `pitcher.gd:102-149`.
- **A reviewer that "is waiting on its own background work" is still grading** (v41, a963f671): I fixed and committed while it ran, and its late
  run printed "FAIL 3 of 21" for a check that had 14 rows when it began. Start the fixes, but expect a second report, and take the last one.
- **What fixed the runners** (v44, `build-43/advance.mjs` before and after): leaving early on a sure hit, not tuning. With none out a man on second scores on a
  double 91% (25% before) and on a single 28% (11%). What still holds him at third: he needs 0.3 s to spare, and half the time the play at the plate is
  closer than that (`build-44/third.mjs`: median spare 0.00 s). That risk belongs to the traits (bb-q1318), not to a number of ours.
- **"How close was the nearest fielder" must count only chances still to come** (v44): taken over the whole flight, the ball passing the catcher off the bat made
  every ball look 0.2 s from caught. A check row with an impossible number showed it.
- **A reviewer found in 198 s what 173 passing rows missed** (v44, Codex Astra high): men on second and third on the same hit. Draw runner cases with two and three men on,
  mixed speeds, and look for a pass, a shared base and a stop (`build-44/fuzz.mjs`).
- **A browser spec run beside a heavy node job can fail on timing** (v44, s63 `shoot.mjs test`, "Phone touch"; passed alone as s64): rerun it alone before reading it as a bug.
- **Keep the decade he named** (bb-1614 to bb-1616): after three 90s looks were turned down he asked for a "modern retro look"; I drew the 1970s. He meant
  "modern 90s retro. not 70s". Say the direction in one line before drawing.
- **When Codex dies at its limit, look for its unfinished files first** (bb-1614): the style sheet and the script were complete; one wrong assert had stopped the script.

- **A page retired by a redirect lives on in phones' tab history** (The Count v45, 2026-12-16). The phone's Back button
  shows a tab's saved copy however old it is, so the owner saw the Work the Count page retired in v39. A redirect alone does not
  reach it: `fetch(url, { cache: "reload" })` on the tab's own entries (`navigation.entries()`) replaces the saved copy. A screen
  that opens without a new address needs `history.pushState`, or Back leaves the app. Proof: `build-47/back.mjs` (v44 fails it).

- **A ported rule carries its old partner's assumption** (The Count v48, 2026-12-16). Tin League's aim rule sends every 0-0 pitch to the
  heart because its first pitcher missed widely; SHEET-12 swapped in a rated pitcher who misses by inches and nobody re-measured, so first
  pitches were 100% strikes for 35 versions while every check passed. When one half of a pair is swapped, print the RESULT the player sees
  (`build-48/by-count.mjs`: strikes and bands by count) beside MLB's, not only each half's own checks.
- **League rates as a pitcher's plan are not a personality** (same day). The owner asked of v48 "is he pitching for a result or is he
  pitching because that's his style?" A league table is a starting point a player's type moves away from; say so before he has to ask.

- **Start an owner-watched art job at its smallest step** (The Count, 2026-12-16). Astra's player job was started and stopped four times in
  one evening: a whole remodel, then a whole kit of parts, then the kit in priority order, then the head alone, each cut short as the owner
  said how he wanted to follow it ("one body part at a time and pause. start with the head"; a picture at every 20% of the limit). He is on the
  $20 plan and judging whether to upgrade. For art he will look at: one piece a job, stop for his look, and say the job's size before starting it.
- **Give the modeler eyes and a ruler** (same evening). Codex cannot open Chrome or Blender in its sandbox, so it modeled blind. `build-49/parts`
  has the fix: `view.py` draws its pieces beside the reference's, bent into real poses, and `measure24.py` reads exact sizes off the reference model
  instead of asking a picture generator for measurements. Unproven until the first part comes back.

- **A table of where pitches LANDED already holds the misses** (The Count v50, 2026-12-16). v48 aimed by MLB's landing odds and then added the
  pitcher's own miss. With a control-80 arm that hid; with real control ratings the misses counted twice (walks at 6-7 per nine innings).
  Aim nearer the middle by the miss he expects (`build-50/spread.mjs`), and print the zone rate and BB/9 whenever a new rating goes in.
- **"Realistic features" at a few hundred facets is a mannequin** (same day). My prompt asked Astra for eye sockets, cheekbones and lips on a
  faceted head, and the owner called the face creepy. He picked the same head with half the facets, a plain nose and a flat mouth. For this
  look, ask for few big planes and flat features from the start, and give a triangle budget near the final one, not the most allowed.
- **A picture of his idea answers faster than options** (same day). "What would it look like with half the quads" took one script
  (`build-49/parts/half.py`, an edge-collapse cut) and settled the look in one message, with no Codex usage.
- **A guard that refuses one line refuses the whole command** (third time): an empty `python -` tacked on as filler threw away the long file
  written above it. No filler commands; long files go in with the Write tool.

- **Measure in the page before believing a mode is fun** (The Count v51, the derby, 2026-12-16). The first real pitches showed three faults no
  reading had: perfect swings died at 392 ft (a 68 mph toss takes about 5 mph off the bat, so the derby needs the power swing), a third of the
  pitches could not be hit (a zone's middle is ay = .5, not 0), and a new game threw an error when the last play had moved the pitcher (it
  measured his fastball from where he stood; v50 has this too). `shoot.mjs derby` plays 600 swings; do that for every new mode first.
- **A browser test that changes the layout waits for the redraw** (same day). The oval spec closed a panel and tapped in the same frame; on a busy
  PC the oval was drawn 53 px off and the spec failed once in three runs. Two animation frames fixed it.
- **`git add` with one path that is not there stages nothing** and says so on stderr, which a `2>/dev/null` hides: check
  `git diff --cached --name-only` before the commit.

- **Fly every kind a new table adds** (The Count v50, found by the owner 2026-12-17). Brannigan's sweeper had a name, odds, a role and a color but
  no row in `Arsenal.KINDS`, so each one thrown stopped the game, and in Work the Count no swing at him went off at all (it times every pitch he
  has). All 22 checks passed because none threw one. `staff-check.mjs` now flies every kind, and `shoot.mjs fuzz` plays Work the Count at random
  against all five (about 850 pitches, 2 minutes; it hit the bug on pitch 2). Run `fuzz` before every publish.
- **Look at the moment the owner asked for, frame by frame** (v51). The derby's checks passed while the burning ball was out of the frame (the
  follow looks at the grass) and the sparks never drew (a homer's play ended as it cleared the wall). `node build-51/frames.mjs on` then
  `FRAMES=1 ... shoot.mjs derby` pictures a whole homer; `off` takes the line out again.
- **Answers to his questions go in the last message of the turn.** Written between tool calls they do not reach him ("i didn't see any answers").
- **A photo search by name brings back junk** (1888 cards, gloves on grass): look at every picture, keep the few clear modern ones, and tell him which.
  Wikimedia answers "too many requests" after a few quick calls: 4 s between pictures, 20 s between searches.

- **A mock drawn over a capture of the live page also shows that page's faults** (v52, lead ad2e56f6): the leaderboard mock kept the aim pill, the legend and
  SWING AGAIN, and the lead stopped because they read as approved. The sheet says which parts of a mock are only backdrop.
- **One publishable step per builder, packaged when its full run passes** (v52, lead a732932f): two steps in one builder reached its context limit with the
  first tested but not packaged. Publishing the owner's fixes alone, ahead of the leaderboard, kept them safe.
- **A plan's dictated code is run before its review, a random seed is named, and one mutant page is run before the plan says how to make them** (v52).
- **The session cannot write a publish script itself** (hand-off guard, 2026-12-17): ask the builder for `build-<N>/publish.sh`, then read and run it.

- **An empty test-all log is not a hang** (v53): `test-all.mjs` prints nothing until every node test has finished, about 8 minutes now that coverage.mjs is in it.
- **A "fits inside" check passes when the card touches the edge** (v53, leads a01e2606): at 412x694 a 290 px card 40 px down a 332 px field passed; only the
  capture showed it. Ask for a minimum gap. Also: `.park::after` paints over any card in `.park` that has no `z-index`.
- **A background test command ends with the test's own exit code** (v53): one that ended in `date` said "exit code 0" whatever the tests did.
- **A builder writes its closing script before the long run** (v53): C2 reached its context limit during the 25-minute run; its ready `c2_done.sh` closed the step.
- **A tie-break test needs a row where each two neighboring ranking fields disagree** (v53 review): swapping homers and longest in `board.js` stayed green (bb-q1354).
- **coverage.mjs sees only its BLOCKS list** (v53 review): a new function in the main page script passes the gate (bb-q1354). To try the gate on a copy: cut BLOCKS,
  keep one check, write `.rc` files holding 0, run `test-all.mjs --from`.
- **The rivals' rounds are cheap to replay** (v53): 110 derby rounds with drawing off take 25 s; `shoot.mjs derby` takes about 5 minutes.
- **Waiting on Codex by process name never ends** (2026-12-17): the Codex desktop app is always running. Wait on `parts-run-<N>/last.txt`, or run run-next.sh itself in the background.
- **A page rewritten with the same bytes makes its recorded browser results read as stale** (page split, a9e46304, 2026-12-17): `--from <prefix>` compares file times, so compare them before a sheet promises that route (page 03:44, s113 about 03:30).
- **A scratch copy of the Count needs `cards/` and `build-11/stats-*.json`** besides the scripts: without `cards/`, tables-check T11 and T12 fail and a 9-minute run ends rc 1 (a9e46304, a00f0434).
- **A check that names where two texts differ** needs a case at the last character of a part and one past the end of the file; a search for code in page attributes needs a quoted `>`, a missing space and a slash among its cases. The plan's proof had none of them and all passed wrongly (a00f0434).
- **`anim/pitching-alt.glb` and `cmu-swing.glb` equal the page's two data blocks, but git does not track them**: a build must not read them (a9e46304).
- **`~/.claude/usage/latest.json` belongs to whichever session wrote last** (ab0229fc, 2026-12-17: 90 for 6729b300, then 49 for f208e3bd nine minutes later): a sheet with a usage stop names the session id to read.
- **Testing the publish gate** (ab2dd489): `test-all.mjs --passed` stops at the page's hash first, so write the changed page's hash into the copy's `passed.json` to reach the page check behind it. Include good copies that must pass: one missing file made every broken copy fail for the wrong reason. Run any folder argument with `.` too.
- **`review_save.py --review` knows only sheet-review and plan-review**: a work review is saved with `--to <artifacts>/<job>/work-review-<n>/review.md`, before the fix builder that reads it starts.
- **A sheet that runs a browser spec may not fence off `shots/`** (v54, builder a4fe3753, 2026-12-17): `shoot.mjs leaderboard` rewrites the tracked `shots/leaderboard-*.png`. Say "restore them after".
  A one-off picture needs no edit to `shoot.mjs`: `node --import <hook>` with `registerHooks` swaps in a scratch spec.
- **A resumed session ends its background timers** (2026-12-17): the 8:50 am Astra timer died at about 7:42 with exit code 4 when the session was resumed, and its failure notice went unread until the owner wrote. After a resume, or on any "failed" notice, look at the job and set it again.
- **Read a builder's comments for family or tester words before the full test run** (v54): "Example Cousin" sat in a comment of the built page; taking it out after the run would have cost another 27 minutes (bb-q1360).

## 2026-12-17 midday filing (session 6729b300)
- **A feel complaint about timing is about what the player SEES, not the physics.** "67mph is SLOW and it messes with timing" became a true
  94 mph toss on my call, and the computer players hit up to 177 homers in a round (42 before). The levels already had the mechanism
  (bb-1585: change only the speed a pitch is seen at). Before a game number moves, look for that split and read what else uses the number.
- Run `node --check` on every edited `.mjs` before `test-all.mjs`: a name declared twice in `game-spec.mjs` failed all 18 browser specs at
  load, and a shortened copy of the spec had hidden it (builder aefb3217).
- `test-all.mjs` goes on after a failure: read the `.rc` files as they appear (builder aefb3217).
- Smoke behind a pitch is seen end-on from the plate: it took puffs growing from .075 to .35 m and rising 1.2 m/s to show (builder aefb3217).
- The derby swings with `TL.Swing.POWER`, not `NORMAL` (`page/main/taps.js`): a sweep with `NORMAL` gave a longest homer of 435 ft where
  recorded play has 458. Check a simulated limit against recorded play (builder a71fb53c).
- Cloudflare turns Workers Logs on for a new Worker, and they can hold callers' addresses: `[observability] enabled = false` (builder a71fb53c).
- Cloudflare's docs come as clean markdown with `curl -H "Accept: text/markdown"`. WebFetch's summary missed facts the pages do hold
  (Supabase's one-week pause): read the raw text for prices and limits (researcher acbac5b2).
- A phone mock with several screens: one `srcdoc` iframe per phone, so the game's own `100vw` and `100dvh` rules work unchanged, and
  `leaderboard/screen.js` runs in node with a stand-in dialog (builder a8604bec).
- `shots/leaderboard-*-board.png` shows the owner's name: not for a picture that must have no real names (builder a8604bec).
- A per-address limit needs a test from many addresses in one IPv6 /64: 300 of 300 got through where one IPv4 got 5 (reviewer a1eb5967).
- "Nothing is logged" needs the output of EVERY call searched, not one refused call: three leaks passed 112 of 112 rows (reviewer a1eb5967).
- A server sheet says how much may be STORED in all and what happens at the free plan's limit, not only how fast calls may come (reviewer a1eb5967).
- To make a pitch look faster, speed up the ball's path (`haste`, `physics-adapter.js`), not `pitch.stretch`: taps are judged on the stretched
  clock, and a tap 40 ms early read as 55 and missed (builder accfe0fc).
- A mutant page for `stats-check.mjs` needs the `stats-*.js` files beside it; run the unchanged control first (builder accfe0fc).
- A browser row that steps the clock many times turns drawing off and steps 10 ms: 17 s against over 170 (builder accfe0fc).
- A fixed miss in real ms means less at slower levels: 70 ms early is 48 at Youth, no miss there (builder accfe0fc).
- A publish script refuses any uncommitted file under `leaderboard/`: keep another job's new file out of there, or name it in the script (v56).
- Never show a pitch at one speed and hit it at another (v56, bb-1678): the owner calls it messing with the physics. Get the timing from a real
  cause (where the arm stands, the real speed) and let the scores follow.
- A round is saved before the derby's end card gathers its rows (`finish()` in `page/derby/mode.js`), so anything that reads the old rounds runs in `start()` (builder aba79e4c).
- `node coverage.mjs` takes over 120 s: in the background, with no build during it, since it reads `index.html` (builder aba79e4c).
- A check on what is logged captures every console method and prints objects in full, not only `log` and `error` (builder a05a8e6e).
- `lines[0].includes(...)` crashes instead of failing when nothing was logged: `lines[0]?.includes` (builder a05a8e6e).
- A new rule on how long data is kept: look again at every test player, an old row can be erased by it (builder a05a8e6e).
- `server-check.mjs`'s 8 s are the homer search: give mutant copies its saved result (153 mutants in under 100 s) (builder a05a8e6e).
- Presses in Swing Away count only in the zone and a small margin (`page/main/taps.js` `inTouchArea`), so anything drawn round the thumb covers the zone: never ask a mock for a ring round the press that also keeps the zone clear (builder a00f5524).
- Mutants without copying the tree: Node 24's `module.registerHooks` changes a file's text as it loads; 47 mutants of live files ran in 33 s (reviewer aa44f82e).
- A storage limit can be attacked at one tenth scale by changing its settings as they load: 60 days in 1.5 s (reviewer aa44f82e).
- A database fault test fails each query in turn, not only the first (39 faults over 14 calls) (reviewer aa44f82e).
- Node's SQLite returns text only up to a zero character though all bytes are stored: not data loss (reviewer aa44f82e).
- `wrangler deploy` with no one to answer registers a workers.dev name by itself, from the folder's name (`derby-server`, 2026-12-17): run it from a folder whose name may be public. The account's email must be verified first (error 10034).
- PowerShell 5.1's `Invoke-RestMethod` hides a server's JSON error sentence and shows only the status: a README names the code (builder af0fcbec).
- A range in a test's pattern can let in what it should refuse (`B-HJ` took E, through two reviews): compare the set of characters seen with a typed list (builder af0fcbec).
- A patch made from a scratch copy: diff the copy's base against the real folder again before applying it; J changed under the smoke builder at 12:31 (builder a690ac41).
- From the plate camera the pitcher is about 35 CSS px tall and the ball 1.4 px in radius halfway: an effect needs about .2 m to show on a phone (builder a690ac41).
- A GIF with one median-cut palette turns fire beige and white smoke green: give the fire and the whites palette entries of their own (builder a690ac41).
- `pitch.flightMs` is empty until the release: a picture script that reads it in the windup stays at the release with no error (builder a690ac41).
- `git diff --no-index a b` doubles the paths (`a/a/page`): rewrite them before `patch -p1` (builder a690ac41).
- The first minutes after a Worker's first publish some calls answer 500 with "error code: 1104" (2 of 14 preflights, 2026-12-17), then none: repeat a failed call 10 times over 30 s before tracing it.
- Opened pictures only: `shots/` mixes old and new looks under fresh dates, and there is no current 412 x 807 picture of the top main menu (builder a2835173).
- A picture script that calls `main()` at import rewrites approved pictures when another script borrows from it: ask for a guarded `main()` (builder a2835173).

## 2026-12-17 afternoon filing (session 6729b300)
- Apply a patch to this LF tree with `git -c core.autocrlf=false apply` (add `-C1` when a neighbor line moved). Plain `git apply` wrote CRLF into all 24 files (builder a1d3e7d6).
- A scratch copy of J needs `index-v8.html` and `run-checks.mjs`: `--exclude='./run-*'` drops the second, so exclude `run-v*`, `run-9-1` and `run-17-bat` by name (builders aa8682ae, a1d3e7d6).
- `pitch.releaseAt` comes from `performance.now()`, not the stepped clock: after the release, step from `releaseAt`, not `windupAt + ms` (he showed about 1.5 s late; builder aa8682ae).
- The Mixamo clips `Throw Object`, `Goalkeeper Overhand Throw` and `Baseball Pitching Alt` share one resting skeleton, so one dressed figure plays them all (builder aa8682ae).
- The fastest-hand rule for a release fails on `cut/throw` and `throw_deep` (a hand height of 2.9 ft; builder aa8682ae).
- Keep a Chrome run out of a background shell that starts with slow node checks: the order to free Chrome could not be met (builder aa8682ae). A background shell's exit 0 covers only its last command: read the logs.
- A fake canvas in a node check needs working `save` and `restore` for `globalAlpha`. Run the unmutated page first and stop if it fails (builder a1d3e7d6).
- Judge a pulse at the plate, not by its average: a .4 s period beside a 415 ms flight always lands one phase there (.805, pale seams; builder a4fa07d1).
- `leaderboard/spec.mjs` throws at its first failed row, so a mutant proves only the first row it breaks; `game-spec.mjs` prints them all (builder a4fa07d1).
- The glove hangs open side down and his raised leg hides it from about .5 to .9 s of the delivery: what comes out of it has to lean out in front of him (builder a4fa07d1).
- `find / -maxdepth 6` in Git Bash walks every drive (36 minutes and still going); `git status --short` in J prints over 100 KB. Give both a path (builders a1d3e7d6, a4fa07d1).
- A pick by letters and numbers in one line ("B.2.") can be read two ways: say back what each was taken as, and watch for his next message before the builder starts. He swapped smoke B for the old smoke three minutes later.
- When he says an old version looked better, start the sheet from the old code and list only what must differ from it. The flame (bb-1688..bb-1702) took 5 Codex rounds because the sheet kept v57's drawn flame and replaced only v56's tail; each round peeled off one more v57 piece (pale color, density, drawn shape, hot core) that a revert of v56's fire would have brought back at once.
- v56's flight fire is 22 glows summed with 'lighter' on a transparent 2D layer, then laid over the scene with source-over, so the ball under it is dimmed and recolored; one-pass WebGL One/One blending turns the white ball white-hot and source-over stacking shows separate circles (v61/v62). v63 went back to the canvas draw (builder a4c43867, bb-1714).
- shoot.mjs helpers that read page UI break flame-pics against older versions: `#batting-controls` only exists from v59, so the v56 comparison had never run since v59 until v63 made it optional (builder a4c43867).
- To show the owner an old version, serve its commit: https://raw.githack.com/just255/defensive-iq/<commit>/working/view-mock-astra/index.html (the whole old game runs; used for v56/v60/v61, 2026-12-18).
