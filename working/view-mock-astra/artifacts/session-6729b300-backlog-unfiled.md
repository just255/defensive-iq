# Backlog lines from SHEET-11 / SHEET-12 agent reports, held for filing (session 6729b300, 2026-12-15; bb-q1229)

Each line came from an agent report; priority as the agent gave it. File each into the Count's backlog or the open list.

## SHEET-12 (pitcher port, committed 76c6ecf)
- P3 r6-check's default folder should use `fileURLToPath`.
- P3 add a Failure-behavior row for `Pitcher.mph_for`.
- P3 r6-check cannot see a leftover `cases.missIn` in S6.
- P2 correct `build-10/B4-shots-verdict.txt`, which called the two stale swing shots noise.
- P3 R15 should read the slowest speed a pitch can now be thrown at, not the level's rated speed.
- P3 the CPU-cap rule (R-EPERM) cites `shoot.mjs:2026`; name the call (`rmSync` of the profile folder) instead.
- P3 swing-rig sometimes exits 1 on EPERM when removing its Chrome profile folder.
- P3 (final review) pitcher-check cannot catch a wrong ceiling argument in `throw` (index.html ~5248); add a scripted
  gauss above 2.5 row.
- P3 (final review) untested port paths: `Leverage.li`'s diff clamp, `Stamina.miss_scale`, `throw` passing f to
  `mph_for` (the Count fixes f = 0, diff = 0).
- Minor (final review) tl-pitching header still lists `randfn`; the forced-take comment in shoot.mjs says at-bat 1 but
  applies to both at-bats; shoot.mjs:480 `-2:2` and :1731 `p.effort>1` are literals for named values.

## SHEET-11 part 1 (tap timing + stats logic, committed a305c77)
- P2 S1-era speed copies: `shoot.mjs` ~751 and ~1053 still build pitches at the rated speed (`mph * speedRatio`).
- P3 copies of `kit.finish` remain: `hitEnd`, `contact-probe.mjs` ~109 and ~169-171, `shoot.mjs` ~668 and ~687; nothing
  checks `kit.finish` on the slow clock (T-14 at stretch 4).
- P3 `"Count stats: "` and `"in_play"` typed in two stats files each; store reports "version undefined" for a saved
  value with neither version nor records.
- P2 (old debt) `index.html` retypes `bearing_of` (~2123).
- P3 testRules' stamped tap could use `rig.tap`'s stamp argument.
- P2 `tl-blocks.mjs` should accept CRLF, or worktrees made with `core.autocrlf=false` (bb-q1237).
- P2 home's 5 H-v8 failures: covered by bb-q1222.
- Idea: SHEET-11 has no case table with case ids.
- (final review) Major idea: run mutants for T-2 (late gate on raw tap) and T-3 (whip on judged moment) in Chrome.
- (final review) P2 no row pins `fieldOfBearing`'s +-15.0 edge; P2 S0 lacks duplicate/unended `pageDecl` cases;
  `SHEET-11.md` Progress lines 138-140 stale; `fieldOfBearing` comment; `tl-blocks.mjs` header misses pitcher-check;
  Statcast corner numbers 11/13 and `ZERO_IN` duplicated in stats-math/text; `stats-text.js` helpers unpinned until
  B3; `loadPage` resolves `files` without containment; plan section 6 predicted hit-* shots would move, they did not.
- P3 `review_keep.py` should take `--also <glob>` (worker sheets); review tools need `--jobs` in a worktree.

## SHEET-15 lead (ae00ab32), plan stage
- P3 `working/stats-mock/stats-mock*.html` (layout mocks) still copy the old spray constants (1.6 / 20).
- P3 `Contact.REPORT_FOUL_SPRAY` repeats 45 (`Field.FOUL_LINE_DEG`); the `-batter_side` mirror is now written in a
  third place; `Contact.EV_FLOOR_MPH` / `taper_exit` (from batted_ball.gd) stay in `Contact` while `BattedBall` exists.
- P2 not looked at: whether sidespin makes a ball launched at 40-45 deg land foul in the Count's play.
- P3 `contact-probe.mjs` overwrites tracked `build-10/probe-results-oval.txt` and writes its jsonl into build-10.
- Lesson: a pin set by a fixture's timed input is not found by grepping the constant's value (`stats-check.mjs:217`
  tap -30 ms depended on 1.6 deg/ms); grep every fixture reading the rule's output, and run every node check on the
  rehearsed patched page before plan review.

## SHEET-15 lead successor (adaab5a6), build
- P2 `owner` spec: the same chopper (spray -0.6) is a groundout with camera B but "Caught on the fly by C" with
  camera A; existed before SHEET-15 (72 hits in earlier probe runs).
- P3 R-EPERM rule cites `shoot.mjs:2026`; that cleanup line is now :2156. Three wording notes from plan review 3
  (artifacts/SHEET-15/).
- Library: `stats-check.mjs` on a page copy needs the `stats-*.js` files beside it; `play-check.mjs` takes no page
  argument and always reads `index.html`.
- Lessons: run every node check that accepts a page path on the patched copy before plan review; when a finding is
  about a row's name, re-read every row name in the group; Python stdout redirected to a file is CRLF here, strip
  `\r` before read-loops (a count of 0 meant missing stripping).

## SHEET-15 final review (a6242a01), PASS - backlog notes
- P3 `build-15/sweep15.mjs` exits on the 5 ms grid only; its 0.01 ms fair range is printed, not checked (physics-check
  rows at 50 vs 50.5 ms do catch it).
- P3 index.html:395 tl-physics header says every constant comes from tin-league; HitOval and BattedBall come from
  baseball-game-tin (feeds bb-q1244 audit).
- P3 the +-50 ms edge sits exactly on the foul line; a mid-plate ball carries ~1e-4 deg of location term (no play effect).
- P3 team-reviewer skill should name the case where the prompt asks for a verdict file; a read-only reviewer cannot run
  mutants under the CPU cap from the C: scratchpad (relative -NodeArgs rule).

## Oval debug view review (a2f31d77) and SHEET-16 build - backlog notes
- P2 `shoot.mjs test` fails now and then on its real-time clock check on a busy PC: the live page failed 1 of 3, the tilt build 2 of 4, with a
  Godot build running (build-16/head-test1.err, test.err). Make it tolerate load or retry.
- P3 the hit oval is right-handed only: the tilt, the slide and `off.x` must be mirrored together before a left-handed batter bats.
- P2 the debug view does not show the timing window, so it can draw the ball inside the barrel on a swing called a miss.

## SHEET-16 work review (a1219b86) - backlog notes
- P3 contact-probe.mjs:46 predicts "foul tip (dy -0.962)" 3.7 in below the zone; the tilted oval reads about -0.935, a foul back. The table's other
  figures are the level oval's too.
- P3 `shoot.mjs oval` compares the read with `o.shape`, never the drawn ring: a wrong turn in `ovalRing` would pass.
- P3 SHEET-10.md:48 still says "swing-plane tilt 0" with no pointer to SHEET-16.
- (round 2, a8419e6b) P3 three wrong versions `physics-check.mjs` still passes: spin fed `launch_deg` (needs an off-center row), the aim clamped to TL's
  zone, `zone_y` with TL's bottom (needs a low Youth ball). The page is right in all three.
