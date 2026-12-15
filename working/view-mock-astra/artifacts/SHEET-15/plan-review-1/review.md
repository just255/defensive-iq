FAIL
review-record: 1
review-agent: a2c60927949d349f6
review-description: [SHEET-15|plan-review|r1] review SHEET-15 plan
review-agent-start: 2026-12-15T07:53:13.922Z
review-saved: 2026-12-15T08:00:59.667584Z
review-state: kept
review-input: plan f22d06ba32beda2d23bd3ea174a706b3f5d4c9efb3d6a467198a2af0d52f6959 kept/plan.md
review-input: sheet e1686b2611dcd11c2cc9e79e705b6a1ff9314605d6c9cee0c3193b084781a618 kept/sheet.md


**Graded state:** plan.md `f22d06ba…6f0959` and sheet.md `e1686b26…a618` (the kept copies). The live files match the plan's base: index.html `f5ef53f4…`, physics-check.mjs `1d423be8…`, shoot.mjs `12e61932…`, stats-check.mjs `e216320c…`. The hashes were the same at 07:53Z and 08:00Z. Git HEAD is 34302b6, and the four tracked files have no changes. Diffing the live files against `build-15/proto/` gives exactly `proto/{index,physics-check,shoot}.diff` (same sha256 prefixes), and all six files are LF only (0 CRLF).

## Blocking findings

**1. The plan misses a check that pinned the old spray, so its "all others equal" claim is wrong (P1, rule (a)).**
- **What the plan says.** §3 says "No check row pinned 1.6 or 20 … the one implicit pin is the `swing` spec's late tap". §7.4 expects the node counts after the change to be "all others equal" (stats-check `STATS: PASS 143`).
- **The row it missed.** stats-check has its own pin:
  - `stats-check.mjs:217`: `{ type: 0, x: 0, y: 0, tap: [-30, 0, 0], cls: "in play ruled foul", ruling: "FOUL", ... }`
  - `:203` decides the class from the landing bearing: `Math.abs(TL.Field.bearing_of(landing)) > TL.Field.FOUL_LINE_DEG ? "in play ruled foul" : "in play fair"`
  - `:269` asserts it: `S1 input ${spec.name} is ${spec.cls}`
  - `build-11/plan-11.md:384` says why this input was chosen: "in play ruled foul `-30, 0, 0` (in_play, spray -48, landing bearing past `FOUL_LINE_DEG`)". That is the old 1.6 deg/ms slope.
- **Why it fails after the change.** On the patched page, `build-15/proto-sweep.txt` gives R mid-plate at -30 ms as `-27.0`, which is fair. The base passes it today (`base-stats-check.txt:21`: `[PASS] S1 input four-seam at (0, 0) dt dx dy -30 0 0 is in play ruled foul`). After the build, this row should come out as "in play fair" and stats-check should fail.
- **How far I confirmed it.** I read the code and the rehearsal outputs only. I did not re-run stats-check on `proto/index.html`, because it is outside the node runs my prompt allows. The lead can confirm with one capped run of `node stats-check.mjs` on the proto page.
- **What must be true.** The plan names this row as a pin of the old slope and lists it (Proof: "Rows that pinned the old … values are rewritten to tin-look's numbers, each listed"). It gives the S1 input a fixed foul under tin-look's numbers, and it rehearses stats-check on the patched page.
- **The search missed a class, not just one row.** The plan looked for pins with a grep for `1\.6|20\.0` plus "spray". That cannot find a pin set by an input's timing, so the build should sweep every check fixture that expects a foul or fair outcome from a timed tap. I checked the obvious others: play-check and backstop-check launch their own sprays, the probe oracle counts kinds, and the follow fly is still `Flyout to CF` in `protoshoot-follow.txt`.

**2. Two new rows describe WINDOW_CONTACT as the Count's foul tier, which contradicts R2 (P2, rule (e)).**
- **What the rows print.** In `build-15/lead15_group.js`, as `proto/physics-check.diff` shows it:
  - `["the tier calls foul from 50 ms", Math.abs(tierMs - 50.0) < 0.01, …]` with `tierMs = Contact.WINDOW_CONTACT * Contact.MS_PER_S`
  - `"and the geometry reaches the foul line at the same moment"`, which prints `geometry … vs tier …`
- **What the sheet says.** R2: "`WINDOW_CONTACT` 0.050 enters the Count only as the spray's width; the Count's tiers stay as SHEET-10 set them (FOUL tier window 0.090 …)". `index.html:1466` already says the same in code: "the FOUL tier's window is the outer timing window".
- **Why it matters.** The labels are Tin's, but in the Count they state something false. The M1 rehearsal shows the confusion: `protophys-M1.txt:51` prints `geometry 90.04999999999703 ms vs tier 50 ms`. That is, when the spray matches the Count's real FOUL tier (90 ms), the row reports it as disagreeing with "the tier".
- **What must be true.** The row names say what the Count has: 50 ms is the spray's width, and the geometry reaches the line there. They do not call it a tier.

## Non-blocking findings: 5

### FOR THE BACKLOG
- Idea, Major, P2: no node row checks that `resolve` passes `dt` in seconds to `_spray`.
  - The new group and `sweep15.mjs` call `Contact._spray` directly.
  - `groupSpray` (`physics-check.mjs:477-497`) only checks signs, and passing `out.dt_ms` would just saturate at ±75 with the right sign. So the units bug would pass every node check.
  - Only §7.3's one-time grep catches it (and probably the Chrome `swing` spec, indirectly).
  - What would close it: a `resolveAt` row with a known magnitude, for example 20 ms early at mid-plate gives -18 deg.
- Idea, Minor, P3: the same mirror is now written out in a third place in `Contact`.
  - `-Field.batter_side(bats)`, meaning "the right-handed frame, +1 for R", is already at `index.html:1566` (`_head_on`) and `:1584` (`in_play_state`). The plan adds the new `_spray` mirror, and the shoot.mjs late pitch also uses it.
  - I judged it a note, not a second implementation: each copy is a call to the one hand rule (`_hand_sign`) plus the frame's negation.
  - Tin homes this kind of sign in `tilt_sign(bats_right)` (`hit_oval.gd:254`).
- Defect, Minor, P3: `timing_spray` copies Tin's `Math.max(0.001, …)` guard, but the code comment does not say so. Only plan §6 states it. It can never fire, because the window is a constant 0.050.
- Idea, Minor, P3: code ported from `batted_ball.gd` now lives in two objects. `Contact.EV_FLOOR_MPH` and `taper_exit` (from `batted_ball.gd:559-562`, `index.html:1471-1473, 1553-1557`) stay in `Contact` while the new `BattedBall` exists. That is outside this sheet's scope.
- Idea, Minor, P3: the shot-judging rule does not give an expected value for `swing-live-contact`.
  - For each real-time `swing-*` shot, the plan should name the spray the new log field shows. Then "visibly moves with the new spray" is read against a number and not guessed through base noise (max delta 238 at base).
  - `swing-late` already has its numbers (60.0 and 61.4 deg in the rehearsal).

## Answers to your five points

**(1) The left-handed mirror is a faithful port and is signed correctly.**
- Tin says handedness is a mirror (`hitter.gd:52-54`, "lefty hitters are backlog bb-q950, and handedness is a mirror").
- The Count's frame is: +x toward first base (`index.html:632`), `ground_point(+45)` is first base (`:686-687`), and `batter_side` is -1 for R (`:651`).
- `_spray(dt,x,L) = -bat_angle(dt,-x)` gives L early on the inside as +37.19 (pulled to right), the mirror of R's -37.19. I re-did the arithmetic for all four worked rows: -27 - 10.19, and +27 - 10.19 = 16.81.
- M5 and the L sign rows kill a wrong mirror (`protophys-M5.txt:53-56`), and `groupSpray`'s L rows check the physical direction independently.

**(2) Placement passes.**
- The table has all 5 columns.
- `BattedBall` sits in `tl-physics` with a stated reason, and the reason is true. `Contact._spray` calls it. Six checks load the block through `loadTL` or `loadPage` (I counted them by grep). It replaces a responsibility the page already had.
- `WINDOW_CONTACT` and `window_for` sit beside `WINDOW_FOUL` and `WINDOW_NARROW`, which also come from Tin's `contact.gd`.
- `foul_window` gives exactly the same value as before: `(A/B)*k` both ways.

**(3) The parity rows and mutants meet MUST-PLAN 3, apart from finding 2's labels.**
- The rows match Tin's cases. I checked against `cases.gd:300-522` and `swinging.gd:218-287` at HEAD 148e8f15.
- Each of the 5 mutants exits rc 1 with its own row in its FAIL lines (`protophys-M*.rc` all 1, and the rows named in plan §4 appear).

**(4) The `swing` change is within the sheet. It is not a STOP.**
- The `swing` spec's purpose is the 4-pitch at-bat (`shoot.mjs:482-483`), not spray.
- Holding the late pitch on the outside edge keeps that purpose with tin-look's numbers: 0.9×40 + 22 = 58 deg, and the rehearsal shows foul balls at 60.0 and 61.4 deg with TAPS 2/2.
- It is the same kind of move SHEET-12 ruling 11 made for the take, and the plan lists it as Proof asks.
- The same reasoning now also has to cover finding 1.

**(5) The shot-judging method is adequate.** Each shot is compared with both the snapshot and the base capture, and noise is restored. See the last backlog note above.

## Coverage
Of 12 rows I ran 11 (by reading code and saved outputs): 9 passed and 2 failed (T6 is finding 1, T5 is finding 2). T10 was not run: grading the shots is for the build. I re-ran no node or Chrome checks. Deviation: finding 1 was confirmed from the code, `base-stats-check.txt` and `proto-sweep.txt`, not by re-running stats-check, because my prompt limits which node runs I may do.

## TEST PLAN (v2, from the plan)
| id | P | check | wrong version it catches |
|---|---|---|---|
| T1 | P1 | 4 worked rows R/L × early/late equal `lead15_rows.py` to 1e-4 | mirror missing or applied to one factor (M5) |
| T2 | P1 | timing slope 9 deg at 10 ms | wrong spray width (M1) |
| T3 | P1 | location 22 deg at the plate edge | old 20 (M2) |
| T4 | P1 | clamp ±75 | no clamp (M3) |
| T5 | P1 | sign rows; row labels true under R2 | late pulls (M4); "tier" label (finding 2) |
| T6 | P1 | all 9 node checks pass after, counts beside base | a missed pin (finding 1: stats-check S1) |
| T7 | P1 | sweep: mid-plate fair to exactly ±50 ms, both hands | width or slope off |
| T8 | P2 | `resolve` spray magnitude at known dt | `out.dt_ms` passed (no row today; backlog note) |
| T9 | P2 | swing TAPS 2/2, late tap foul with spray logged | late tap fair, ending at-bat 1 at 3 pitches |
| T10 | P3 | moved shots kept with what is seen, noise restored | a noisy shot kept as a reference |
| T11 | P2 | grep: 0 old constants, 2 `NORMAL_SPEED` readers | old path left behind |
| T12 | P2 | `foul_window` value unchanged | `window_for` changes the FOUL tier |

## FOR TASK.MD
- `build-11/plan-11.md:384` (why the stats-check S1 foul fixture is at -30 ms)
- `stats-check.mjs:199-217, 269`
- `git -C E:/dev/baseball-game-tin show HEAD:scripts/game/hitter.gd` :52-54 (Tin's handedness is a mirror)
- `HEAD:scripts/game/hit_oval.gd` :250-255

## LESSONS
- An implicit pin that comes from a fixture's timed input cannot be found by grepping the constant's value. The plan's grep `"1\.6\b\|20\.0\b" | grep -i spray` found nothing, while `stats-check.mjs:217` (`tap: [-30, 0, 0], cls: "in play ruled foul"`) depended on the old slope. The fixture's own plan stated the dependence (`build-11/plan-11.md:384`: "spray -48, landing bearing past FOUL_LINE_DEG"). When a rule changes, grep every check fixture whose expected class depends on the rule's output (here `bearing_of` and `FOUL_LINE_DEG` across the `*.mjs` checks), not only the constant's value.
- A Tin test ported with Tin's row names can state something false in a project whose rulings separate two concepts Tin keeps together (here the tier and the spray width, R2). Read each ported row's name against the sheet's rulings, not only its assertion.