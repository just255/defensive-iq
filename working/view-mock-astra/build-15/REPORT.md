# SHEET-15 REPORT: the Count's fair window is tin-look's (foul line at +-50 ms)

Built 2026-12-15 08:17-08:30Z by the lead (no builder), to plan v3 (`build-15/plan.md`). Plan reviews: 1 FAIL, 2 FAIL,
3 PASS (`artifacts/SHEET-15/plan-review-{1,2,3}/review.md`). Nothing committed.

## What changed (file:line, each printed with awk on the built tree)
Every edit came from a rehearsed patch script. Each built file's sha256 equals its `build-15/proto/` copy (index
b8b378cb, physics-check aa415fb3, shoot 5a1c1c26, stats-check ff98d78c), with LF endings only (0 CR).
- `index.html` (`lead15_patch.py`):
  - :1474 `WINDOW_CONTACT: 0.050` (contact.gd:74). Its comment says it is the spray's width only and the tiers stay
    SHEET-10's (R2).
  - :1556 `window_for(base)` (contact.gd:103-110). `foul_window` (:1549) now calls it, so `NORMAL_SPEED` has 2
    readers, and the value is unchanged.
  - :1528 `resolve` passes `dt` in seconds: `Contact._spray(dt, at.p.x, bats)`.
  - :1580 `_spray(dt, x, bats)`. This is the left-handed mirror, a COUNT EXTENSION: `mirror * BattedBall.bat_angle(dt,
    mirror * x)`, with `mirror = -Field.batter_side(bats)`.
  - :1614 new `BattedBall`: `MAX_SPRAY_DEG` 75, `SPRAY_TIMING_SHAPE` 1.0, `SPRAY_PER_PLATE_HALF` 22, plus
    `timing_spray` :1627, `location_spray` :1633 and `bat_angle` :1638 (batted_ball.gd:38, 225-233, 253, 283-288,
    255-280). It is exported in `TL` at :1669.
  - Removed: `SPRAY_PER_MS` 1.6, `SPRAY_PER_HALF_PLATE` 20 and the old `_spray` body (base :1478-1480, :1572-1576).
- `physics-check.mjs` (`lead15_patch_physics.py`): `BattedBall` is in the TL destructure (:36). New `groupBatAngle`
  (:534, 28 rows) and its `CONTACT_GROUPS` entry (:998).
- `shoot.mjs` (`lead15_patch_shoot.py`):
  - :481 holds the `swing` spec's late pitch on the batter's outside edge.
  - :518 adds ` spray <deg>°` to the at-bat log's `contact` field.
  - :2117 adds `BATTER` to `window.proof`.
- `stats-check.mjs` (`lead15_patch_stats.py`): the S1 "in play ruled foul" input moves to the inside edge (:218,
  `x: -1`), and the comment above it explains why (:211).

R1 reader grep: `grep -rl -e SPRAY_PER_MS -e SPRAY_PER_HALF_PLATE` over the repo, excluding the build, artifacts,
.proof and index-v records. It finds only:
- `docs/research/tin-physics-port-inventory.md` (a record);
- `working/stats-mock/stats-mock.html` and `stats-mock-v2.html` (layout mocks, not wired into the game; P3 below);
- this sheet.
`grep -cE "SPRAY_PER_MS|SPRAY_PER_HALF_PLATE|out\.dt_ms, at\.p\.x" index.html` returns 0.

## Rows that pinned the old 1.6 deg/ms or 20 deg, rewritten to tin-look's numbers
1. **stats-check S1 input 5** (`stats-check.mjs:218`). At mid-plate, 30 ms early now sprays -27 deg, which is fair,
   so the row failed on the patched page (`build-15/r2proto-stats.txt:21`). It now uses `x: -1`, the R batter's
   inside edge. That gives spray -49.0 and a landing bearing of -50.24, which is 5.2 deg past the line
   (`r2proto-stats3.txt`). The row is renamed `four-seam at (-1, 0) dt dx dy -30 0 0`.
2. **The `swing` spec's late tap** (`shoot.mjs:481`). A late tap at the middle is now fair, which would end at-bat 1
   at pitch 3 and fail TAPS. It is held on the outside edge, where every lateness the oval connects is foul.

## Check counts, before and after (all capped, rc files deleted first, every `.err` empty unless noted)
| check | base (`base.summary.txt`) | after (`after.summary.txt`) |
|---|---|---|
| physics-check | PASS 725/725, contact 94 | PASS 725/725, contact 122 (`bat_angle: 28/28`) |
| play-check | PASS 85 | PASS 85 (only a `sample()` timing line differs) |
| pitch-check | PASS 9 | PASS 9 (identical) |
| pitcher-check | PASS 22 | PASS 22 (identical) |
| backstop-check | PASS 28 | PASS 28 (identical) |
| stats-check | PASS 143 | PASS 143. Diff: the S1 row name, and a page line number inside one message (5335 -> 5377) |
| strategy-cases | rc 0, module | rc 0 |
| tap-timing-proof | rc 0, module | rc 0 |
| leverage-slice | rc 0, table | rc 0, identical |
| sweep15 (new) | - | `SWEEP: PASS` |

Mutants on the built page (`build-15/mut/`, `mut.summary.txt`). Each exits rc 1 with its own row in its FAIL lines:
| mutant | contact |
|---|---|
| M1 timing slope | 106/122 |
| M2 location | 115/122 |
| M3 clamp | 121/122 |
| M4 sign | 105/122 |
| M5 hand | 115/122 |
| M6 ms-for-s in resolve | 120/122 |

Chrome runs (`aftershoot.summary.txt`, one at a time, capped; every watch file starts `affinity 15 priority BelowNormal`
and ends `watcher done`; the recap counts are 7-9, base had 7-10):
- **swing** rc 0, 0 `[FAIL]`, Console errors 0. TAPS 2/2 PASS. The late taps were 53 and 55 ms late, both "Foul
  ball", spray 69.6 and 71.3 deg.
- **sweep** rc 0. Its output is byte-identical to base: the on-time control rows did not move.
- **follow** rc 1. It is the same pre-existing pop-up crash as base (bb-q1230): stderr is identical except for one
  shoot.mjs line number. The fly leg ran, and its spray went from -8 to -4.5. It is still "Flyout to CF".
- **check** rc 1, which counts as PASS under R-EPERM. Its stdout is identical to base, with 0 `[FAIL]` and Console
  errors 0. Its stderr holds exactly one error: `EPERM ... .headless-1tdK6p` at the profile cleanup `rmSync`
  (shoot.mjs:2156; it was :2026 when the rule was written). The leftover folder was deleted only after a CIM query
  showed no chrome.exe on it. Note: "cleanup EPERM under the CPU cap".
- **owner** rc 0. The owner swing (8 ms early) sprays -0.6 (old -6.8).
- **probe** `contact-probe.mjs youth 2 A`, rc 0, `Page exceptions: 0`. Oracle (`after-probe-oracle.txt`): "104 swung
  taps, 0 disagree with the oracle". The results equal base apart from the stamp lines. build-10's tracked results
  file was copied back, so git shows it clean. The jsonl is in `build-15/after-probe-run.jsonl`.

## Sweep table (`build-15/after-sweep.txt`; spray deg at launch, negative = left field, F = foul |spray| > 45)
```
bats spot                   -60     -55     -50     -45     -40     -35     -30     -25     -20     -15     -10      -5       0      +5     +10     +15     +20     +25     +30     +35     +40     +45     +50     +55     +60
R    edge -x (3B side)   -75.0F  -71.5F  -67.0F  -62.5F  -58.0F  -53.5F  -49.0F  -44.5   -40.0   -35.5   -31.0   -26.5   -22.0   -17.5   -13.0    -8.5    -4.0     0.5     5.0     9.5    14.0    18.5    23.0    27.5    32.0
R    mid-plate           -54.0F  -49.5F  -45.0   -40.5   -36.0   -31.5   -27.0   -22.5   -18.0   -13.5    -9.0    -4.5     0.0     4.5     9.0    13.5    18.0    22.5    27.0    31.5    36.0    40.5    45.0    49.5F   54.0F
R    edge +x (1B side)   -32.0   -27.5   -23.0   -18.5   -14.0    -9.5    -5.0    -0.5     4.0     8.5    13.0    17.5    22.0    26.5    31.0    35.5    40.0    44.5    49.0F   53.5F   58.0F   62.5F   67.0F   71.5F   75.0F
L    edge -x (3B side)    32.0    27.5    23.0    18.5    14.0     9.5     5.0     0.5    -4.0    -8.5   -13.0   -17.5   -22.0   -26.5   -31.0   -35.5   -40.0   -44.5   -49.0F  -53.5F  -58.0F  -62.5F  -67.0F  -71.5F  -75.0F
L    mid-plate            54.0F   49.5F   45.0    40.5    36.0    31.5    27.0    22.5    18.0    13.5     9.0     4.5     0.0    -4.5    -9.0   -13.5   -18.0   -22.5   -27.0   -31.5   -36.0   -40.5   -45.0   -49.5F  -54.0F
L    edge +x (1B side)    75.0F   71.5F   67.0F   62.5F   58.0F   53.5F   49.0F   44.5    40.0    35.5    31.0    26.5    22.0    17.5    13.0     8.5     4.0    -0.5    -5.0    -9.5   -14.0   -18.5   -23.0   -27.5   -32.0
```
Mid-plate is fair from -50.00 to +50.00 ms for both hands (searched in 0.01 ms steps) and foul beyond. At a plate edge
the line comes 24.4 ms sooner on the pull-or-push side. The clamp holds at +-75.

## Shots (snapshot `build-15/shots-snapshot/`; base captures `build-15/shots-base/`; after captures `build-15/shots-after/`; side-by-side panels `build-15/shot-pairs/`)
Kept as the new references (4):
- `follow-fly.png`: the same 74.5 mph, 34° fly. The whole catcher-wide view is turned a few degrees toward center
  field: the infield dirt edge and the fielders sit in new places. The camera follows the ball's heading, which is
  now -4.5° (was -8°). Base vs snapshot differed by noise only (max delta 5); after vs base differs by 644k px, max 237.
- `follow-return.png`: "What happened", Flyout to CF, 5 ms early. Only the dotted fly path changed: the changed box
  is x 271-726, y 220-680, the trail's area, 2,889 px. By eye the move is small, a few degrees, matching -8° -> -4.5°.
  Everything else in the shot is unchanged. This shot did not move at base.
- `swing-late.png`: Foul ball, 53 ms late. The pitch now crosses at the zone's right (outside) edge, and its dotted
  path curves off toward the first-base side. In the snapshot it crossed mid-zone and its path ran straight up the
  middle (47 ms late).
- `swing-live-contact.png`: Groundout 2B to 1B, 9 ms early, spray +13.6°. The ball's trail now runs to the right of
  the zone (first-base side). In the snapshot it ran left, toward short (Groundout SS to 1B, 21 ms early, old spray).
Restored (1): `swing-miss.png`. A swinging strike has no ball in play; only the real-time "ms early" text (105 vs 114)
and the pitch's dotted line differ. That is the R-SHOTS real-time noise. It was copied back from the snapshot, and
the hash equals the snapshot.
The other 42 shots did not move.

## Not run, and why
- `hit-*` shots: stale (bb-q1240), not regenerated.
- `follow`'s pop-up leg: crashes before and after (bb-q1230).
- No other spec shows a batted ball's direction (plan section 5).

## Held (FOR THE BACKLOG)
- P2: in the `owner` spec, the same owner swing (96.8 mph, -18.5°, spray -0.6) gives "Groundout, 2B to 1B" under
  camera B and "Caught on the fly by C" under camera A. A chopper at a nearly-straight spray is caught "on the fly" by
  the catcher. This is not new with this sheet: the phrase appears 72 times in build-10's probe jsonl files, for
  example `probe-run-2026-12-14T21-38-57-533Z.jsonl`. One bounded look only.
- P2, not looked at: whether sidespin makes a ball launched at 40-45° spray land foul in the Count's play.
- P3: `working/stats-mock/stats-mock*.html` (layout mocks) still copy the old spray constants.
- P3: `Contact.REPORT_FOUL_SPRAY` and `Field.FOUL_LINE_DEG` both hold 45 for one rule.
- P3: the `-Field.batter_side(bats)` mirror is now written out in a third place in `Contact`.
- P3: `Contact.EV_FLOOR_MPH` and `taper_exit` (from batted_ball.gd) stay in `Contact` while `BattedBall` exists.
- P3 (plan review 3 notes):
  - The row name "the spray's width (WINDOW_CONTACT) is 50 ms" types 50 twice.
  - The tolerance comment cites mutant-run values.
  - The group comment shortens Tin's cases.gd:501 quote.
- P3: the R-EPERM rule cites `shoot.mjs:2026`; the cleanup line is now :2156.
