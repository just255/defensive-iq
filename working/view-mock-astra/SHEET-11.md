# SHEET 11 - the Count: the player's stats panel (P2)

Owner, 2026-12-14: *"Can you add maybe a log or stats/perf tab/page/menu that shows the player's metrics like
timing/location per pitch type/location (hot zones could also be useful), etc"*. The mock
(`E:/dev/defensive-iq/working/stats-mock/stats-mock.html`, shots in `stats-mock/shots/`) was approved: *"Those all
look great"*, and the improvements 1-5 below were recommended to him (bb-q1204; taken under bb-1472 unless he vetoes).
Base: the commit that lands SHEET-10 (the hit oval). This sheet runs only after that commit.

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `working/stats-mock/`.
- Headless Chrome only; never touch a visible window or resize anything; never `chrome.exe --version`. Never commit;
  never add `anim/*.glb`. Never Python from stdin.

## What to build
- The mock's panel, in the page: the Stats button in the header, the panel over the game, and its sections in the
  mock's order and look (summary, hot zones with the metric toggle, timing histogram with the habit line, spray
  chart, aim map, pitch log, reset). Port the mock's code; do not rewrite what it already does right.
- **Real data, not sample data:** one record per pitch, written when the pitch resolves, from the page's own values
  (pitch kind, level, count, location, in-zone, swing or take, timing delta, the SHEET-10 read: `off`, `taper`,
  `sweet`, `onBarrel`, the aim miss in inches, the result, exit mph, launch and spray angle). The spray chart uses
  each ball's real landing point and the level's real fence (`Park` / the wall function), not the mock's shapes.
- Pitch-type names as the game names them ("Fastball", not "Four-seam").
- Improvements (all five):
  1. **Swing decisions:** zone swing % and taken strikes beside chase %; a hot-zone metric "Swing %" per cell, and
     a swing/take grade (swing at a strike or take a ball = good decision).
  2. **Per-type habits in All:** the habit line names each pitch type's lean when one exists (for example "late on
     fastballs (+18 ms), early on changeups (-22 ms)"); the same for the aim map's up/down and in/out miss.
  3. **Level filter:** defaults to the level being played, with an "All levels" choice.
  4. **Today / All time:** records saved on the device (localStorage, works from file:// and the GitHub Pages site),
     a toggle between today and all time, and Reset clears all (with a confirm inside the panel, not a browser
     dialog).
  5. **By count:** contact %, whiff % and chase % when ahead, even, behind and at two strikes.

## Calls made by the orchestrator (vetoable)
1. "Today" is the device's local calendar day.
2. Every swing and take is recorded, including pitches that are taken with no tap.
3. The mock's choices stand (catcher's view, warm = good for the hitter, gray under 3, hard-hit 95+ mph, the on-time
   rule from the game's one home of that value).

## MUST-PLAN (the lead decides, states each in the plan and the report)
- Where the record is built (one place, from the values the page already computes) and the storage format with a
  version field.
- How the panel's code sits in the page (one section, its own functions), and how it reads the game's values
  without a second copy of any constant.
- How each section is shown by a check that can fail: seeded pitches with known taps produce known records and known
  numbers in each section; mutants.

## Amendment, 2026-12-14 (bb-1506, bb-1507) - these lines override anything above that they contradict
- **Base and place:** SHEET-10 landed (d136fe8); base is `main` at 8877528 (CF drawn). Work ONLY in the worktree
  `E:/dev/defensive-iq-wt/sheet-11` (branch `sheet-11`), inside its `working/view-mock-astra/`. Never touch
  `E:/dev/defensive-iq` itself: SHEET-12 (Tin's rated pitcher, `tl-pitching` and the pitcher code in `index.html`) is
  building there at the same time. Never switch branches, rebase, merge or commit; the orchestrator merges.
- **Chrome gate:** node checks are allowed (CPU-capped through `build-10/run-capped.ps1`, `build-10/CPU-CAP-RULE.md`).
  NO headless Chrome run of any kind until the orchestrator messages "chrome ok" (after SHEET-12 commits and the
  orchestrator has brought `sheet-11` up to it). Plan so that everything except the browser proof is done before that.
- **Modular, not a monolith** (owner: *"Be sure to keep things broken up"*; bb-1507): the stats panel, its record
  store and its sections live in their OWN module file(s) beside `index.html`, each file and function with one job
  (separation of concerns). `index.html` gains only hook lines: where a pitch's record is handed over, and where the
  panel is mounted. No game constant is copied into the new files; they read the page's one home of each value.
  `index.html` is being split into modules by a later job (SHEET-14), so do not grow its app module with panel code.
- **Tap timing (bb-1506, owner picked A):** contact is judged when the drawn bat arrives - the tap plus the whip time
  `CONTACT_POSE_MS` (50 ms, `index.html:6259`), the same one constant the whip uses, not a new number. Today the tap
  IS the contact moment (`swingAt`, `index.html:6612-6616`). Every reader of the tap's time must agree with the new
  judged moment: the timing bar (Early / On time / Late), the record's timing delta, and any window on the tap
  (`LATE_TAP_MS` `index.html:4887`, the earliest tap `LOAD_LEAD_S`). Owner's reason: he was ~60 ms early on average
  because the result was judged before the bat on screen reached the ball.
- **Every swing records its early/late ms** (signed, as judged above); the timing section shows the player's average.

### MUST-PLAN additions
- Every reader of the tap time (grep, `file:line`), what each does after the change, and which (if any) should stay
  on the raw tap - with the reason.
- The module layout: file names, what each owns, and the exact hook lines added to `index.html`.
- How the existing checks and reference shots are affected by the timing change (scripted taps now land 50 ms
  later): the expected count changes, and how a changed shot is told apart from noise (compare with a same-session
  capture of the page before the change, as SHEET-CF did).

### Proof additions
- A seeded check: a tap `CONTACT_POSE_MS` before the ball's plate crossing scores a timing delta of 0 and "On time";
  a mutant that drops the 50 ms fails it.

## Proof
- A seeded check: N scripted pitches (swings and takes, known timing and aim) produce records whose fields match the
  page's own values, and each section's numbers match a hand count.
- Shots at 390x844 of each section with real recorded data from a scripted session, the level filter, Today vs All
  time, and the empty state after Reset.
- Every existing suite still PASSES with 0 console errors (counts beside the SHEET-10 numbers).
- Report: the MUST-PLAN answers, the shots, anything not asked about.

## Progress (handoff)
Written 2026-12-15 02:49Z (`date -u`) by SHEET-11 lead 4 (chain c20261215T02114575535f), started by hand from
`build-11/handoff-lead-3.md`.
**Done and verified:** (tracker) B1 (chain c20261215T0226311c6819, `build-11/B1.done`), B2a (c20261215T022631259526,
`build-11/B2a.done`), B2b (c20261215T02375176bb59, `build-11/B2b.done`), lead T1 (`build-11/after12.end`). Lead checks:
each builder's files 0 CRLF, no new 120+ line, sha256 equal to its done file (`build-11/lead_verify_files.py`); B1's
diff read against sheet-B1; `node --check` (capped) rc 0 on shoot.mjs, contact-probe.mjs, tap-timing-proof.mjs
(`build-11/lead-chk-*`); combined suite `build-11/after12.end`: PHYSICS 725/725, PLAY 85, PITCH 10, BACKSTOP 28 (txt
byte-equal to base2 for physics/pitch/backstop), STATS: PASS 143, all .err empty. Mutants M1-M17 all killed by their
expected [FAIL] row (`build-11/B2a-mutants.txt`, `build-11/B2b-2-mutants.txt`). Plan v4 PASSED plan review 4. First
worker started 2026-12-15 02:26:31Z. Test plan (review-4 TEST PLAN v3): T-4, T-5, T-6, T-7, T-10, T-11, T-13, T-15,
T-16 pass in node; T-1, T-2, T-3, T-8 (Chrome half), T-9, T-12, T-14 not run (Chrome gate).
**Done (claimed, unproven):** none. Rulings: S10 (log order) moves to B3 with `stats-log.js` (plan section 8);
B2a's six choices accepted (its report); lead edit to `shoot.mjs` playPitch's stale tap comment.
**Tree state:** code edited: `index.html`, `shoot.mjs`, `contact-probe.mjs`, `tl-blocks.mjs`; new:
`tap-timing-proof.mjs`, `stats-record.js`, `stats-store.js`, `stats-filter.js`, `stats-math.js`, `stats-text.js`,
`stats-check.mjs`; scratch `index-pre11.html`, `shoot-pre11.mjs`, `contact-probe-pre11.mjs`, `index-mutT1.html`
(delete after section 7a's comparison); the 21 CRLF->LF files (`build-11/lead-lf.txt`); `?? build-11/`, `?? artifacts/`.
**Next:** B3 needs a worker sheet (plan section 8: stats-kit/zones/timing/spray/aim/log + render rows + S10), then its
review; B4 waits for the owner's mock verdict (bb-q1236); C (section 7a base and after runs, T1 + `index-mutT1.html`,
shot pairs) waits for "chrome ok".
**Verdicts received:** orchestrator Q1 = A, Q3 = A, Q2 pending a mock (plan section 0). Plan reviews 1-3 FAIL, 4 PASS
(`artifacts/SHEET-11/plan-review-{1,2,3,4}/review.md`).
**Dead ends:** first base run failed on the worktree's CRLF checkout (`build-11/base.end`). A `localStorage` getter
defined on a vm context object from outside is not seen inside (it read undefined); define it with
`vm.runInContext` instead (`lead-proto-blocked.mjs`).
