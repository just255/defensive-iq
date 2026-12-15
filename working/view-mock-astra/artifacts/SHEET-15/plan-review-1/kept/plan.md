# SHEET-15 plan (lead): the Count's spray becomes tin-look's `bat_angle` - foul line at +-50 ms

J = `E:/dev/defensive-iq/working/view-mock-astra`. Sheet `SHEET-15.md` sha256 e1686b2611dcd11c... Base: git HEAD
34302b6, `index.html` f5ef53f4b55d7032..., `physics-check.mjs` 1d423be84d00e20b..., `shoot.mjs` 12e61932782c39a5...
(`build-15/base-hashes.txt`). Every edit below is ALREADY a tested patch script (exact text, each match once, LF kept);
the build applies them to J and re-runs everything (section 7).

## 1. Base run (before any edit, all through `build-10/run-capped.ps1`, `build-15/run15.sh`)
Files `build-15/base-<check>.{txt,err,rc,watch.txt}`, `build-15/base.summary.txt`; every watch file starts `capped pid
... affinity 15 priority BelowNormal` and ends `watcher done: 0 recaps; node exit 0`; every `.err` is empty.

| check | rc | count (base) |
|---|---|---|
| physics-check | 0 | `PHYSICS: PASS 725/725` (CSV rows); contact groups 94/94 (`contact spray: 8/8`) |
| play-check | 0 | `PLAY: PASS 85` |
| pitch-check | 0 | `PITCH: PASS 9` |
| pitcher-check | 0 | `PITCHER: PASS 22` |
| backstop-check | 0 | `BACKSTOP: PASS 28` |
| stats-check | 0 | `STATS: PASS 143` |
| strategy-cases | 0 | no output: a module with no CLI (`shoot.mjs` and `pitch-check.mjs` import it); rc 0 = it loads |
| tap-timing-proof | 0 | no output: a module with no CLI; its test runs in the page through `shoot.mjs check` (below) |
| leverage-slice | 0 | prints the TABLE slice (its proof is pitcher-check's paste rows) |

Chrome base runs (`build-15/baseshoot-*`, one at a time): `swing` rc 0 (TAPS 2/2 PASS, 0 `[FAIL]`, Console errors 0),
`sweep` rc 0, `check` rc 0, `owner` rc 0, `follow` rc 1 = the pre-existing pop-up crash (`TypeError ... reading 'x'
at followTrace`), open-list item bb-q1230 (build-CF/progress.txt 00:57:44Z showed it on the pre-CF page too); the fly
leg and its two shots run before it. Probe smoke `contact-probe.mjs youth 2 A` rc 0, `Page exceptions: 0`, oracle
`build-15/base-probe-oracle.txt`: "104 swung taps, 0 disagree with the oracle". The probe writes
`build-10/probe-results-oval.txt` and a jsonl in build-10: both are moved/copied to build-15 and build-10's file is
copied back from `build-15/probe-results-oval.build10-before.txt` (git status clean after).
Shots: `shots/` snapshot `build-15/shots-snapshot/` (47 PNGs, sha256 list). The base Chrome runs moved 4 shots
(`build-15/base-shots-moved.txt`), saved as `build-15/shots-base/` and restored (hash list equal):
`follow-fly` (max channel delta 5: launch noise), `swing-late`, `swing-live-contact`, `swing-miss` (max delta 238:
the real-time `swing` spec, R-SHOTS in `build-10/sheet-B4-r2.md`). No base failure other than bb-q1230; `hit-*`
are stale (bb-q1240) and not run.

## 2. MUST-PLAN 1: sign and handedness
tin-look's frame: right-handed batter, `delta` s (negative early), `contact_x` m (+x first base), spray negative = left
field: `bat_angle = clamp(45 * delta/0.050 + 22 * contact_x/PLATE_HALF, -75, 75)`. The Count's frame is the same
(`Field` +x first-base side, index.html:632-633; spray negative = left field; `dt` negative = early, `resolve`'s `dt`
in s). `Field.batter_side` is -1 for a right-handed batter, +1 left (index.html:651-654). tin-look has right-handed
batters only, so the Count mirrors for a left-handed one: `mirror = -Field.batter_side(bats)` (R +1, L -1) and
`spray = mirror * BattedBall.bat_angle(dt, mirror * x)` (x and the spray negated). The old rule had the same structure
(`pull * (1.6*(-dt_ms) + 20 * side*x/PH)`), so signs keep: early pulls, inside pulls, both hands. The clamp is new.
Rows (`build-15/lead15_rows.txt`, an independent Python copy `build-15/lead15_rows.py`; x = -0.10 m is inside for R):

| bats | dt | x (m) | old deg | new deg | reads as |
|---|---|---|---|---|---|
| R | -30 ms (early) | -0.10 (inside) | -57.26 (foul) | -37.19 | pulled to left, fair |
| R | +30 ms (late) | -0.10 (inside) | +38.74 | +16.81 | right-center |
| L | -30 ms (early) | +0.10 (inside) | +57.26 (foul) | +37.19 | pulled to right, fair (R mirrored) |
| L | +30 ms (late) | +0.10 (inside) | -38.74 | -16.81 | left-center |
| R | -20 ms | +0.10 (outside) | -22.74 | -7.81 | timing pull minus location oppo |
| L | -20 ms | +0.10 (inside) | +41.26 | +28.19 | |

Prototype sweep (`build-15/proto-sweep.txt`, the patched page): mid-plate fair from -50.00 to +50.00 ms both hands
(0.01 ms search), foul at +-55; plate edges reach the line 24.4 ms sooner on the pull-or-push side and the clamp holds
+-75 (e.g. R third-base edge at -60 ms: -76 clamped to -75).

## 3. MUST-PLAN 2: Placement

| responsibility | file / function | that file's existing jobs | why it is the home | generic over |
|---|---|---|---|---|
| tin-look's spray: `MAX_SPRAY_DEG` 75, `SPRAY_TIMING_SHAPE` 1.0, `SPRAY_PER_PLATE_HALF` 22, `timing_spray`, `location_spray`, `bat_angle` (batted_ball.gd:38, 225, 253, 227-233, 283-288, 255-280) | `index.html` `<script id="tl-physics">`, a new object `BattedBall` after `Contact`, exported in `TL` | the block is the page's one port of the batting physics chain, ~17 objects each named after its source file (Field, Bat, Swing, HitOval, Contact, Launch, Flight, ...), one job per object | it REPLACES the rule `Contact._spray` held (no new responsibility on the page); the block's convention is one object per source file, as SHEET-10 did for `HitOval` (hit_oval.gd); every node check loads this block by id through `tl-blocks.loadTL`, so a separate block or file would add a load path to the 6 checks that call `loadTL`/`loadPage` and to `shoot.mjs`, for 3 functions | any timing and any location; NORMAL swing only (the Count's one swing type, SHEET-10 call 2), so tin's `t` argument is dropped exactly as `HitOval.of_hitter` folds `NORMAL_WINDOW`; foul line = `Field.FOUL_LINE_DEG`, plate = `Field.PLATE_HALF` (neither value retyped) |
| `WINDOW_CONTACT` 0.050 (contact.gd:74), the spray's width only (R2) | `Contact` constants, beside `WINDOW_FOUL` | Contact: resolve, at_plate, foul_window, taper_exit, _head_on, _spray, in_play_state, off_y_for_launch, spray_foul_for_reports | contact.gd's windows live in Contact (WINDOW_FOUL, WINDOW_NARROW already); comment says it is the spray's width only, tiers stay SHEET-10's | one value |
| `window_for(base)` (contact.gd:103-110): a window divided by the NORMAL swing's speed | `Contact.window_for`; `foul_window` now calls it | as above | `foul_window` already inlined `WINDOW_FOUL / HitOval.NORMAL_SPEED`; the spray needs the same division, so it gets its one home (tin: "the one place the swing type reaches a timing window") | any `WINDOW_*`; `foul_window`'s value is bit-identical (`(A / B) * k` either way) |
| the left-handed mirror and the call into `bat_angle` (COUNT EXTENSION) | `Contact._spray(dt, x, bats)` (body and comment rewritten; `resolve` passes `dt` s, not `out.dt_ms`) | as above | it is the slot `resolve` already calls for the spray; the mirror is the Count's (tin-look is right-handed only) | both hands via `Field.batter_side`; no hand typed |
| removed: `SPRAY_PER_MS`, `SPRAY_PER_HALF_PLATE` and the old `_spray` body | index.html:1478-1480, 1572-1576 | - | deleted in the same change | - |
| parity rows `bat_angle` (section 4) | `physics-check.mjs`, new function `groupBatAngle` + its `CONTACT_GROUPS` entry, after `groupSpray` | the tl-physics port's checks: TL's CSV baselines and the contact groups (contact_cases.gd, then SHEET-10's `oval`) | it is the check of this block's Contact chain; the new group sits with `spray` and `oval`, the same job | Tin's own test cases with Tin's numbers as literals (`SHEET_PLATE_HALF` reused, `RIGHT`/`LEFT` reused); expected values never read from the code under test except where Tin's test itself reads the constant (FOUL_LINE_DEG, WINDOW_CONTACT) |
| the `swing` spec's late pitch held on the outside edge; `proof.BATTER`; spray in the at-bat log | `shoot.mjs` `playPitch` (the `const x=proof.clamp(p.x,-1,1)` line), the `window.proof={...}` hook, the `contact:` log field | the Chrome proof runner (specs, rigs, shots) | this fixture is where the late tap's pitch is placed (section 5) | the outside edge from `Field.batter_side(proof.BATTER.bats)`, either hand |
| sweep table | `build-15/sweep15.mjs` (a build record, not a suite check) | new | the sheet's Proof asks for it in build-15 | both hands, three spots, any step |

`tl-blocks.mjs`: no change (it loads blocks by id; `BattedBall` reaches every check through `TL`). `tl-physics`: the
block above; no other block changes (`tl-play`, `tl-pitching`, the module never read `SPRAY_*` or call `_spray`).
`Contact.REPORT_FOUL_SPRAY` (45, reports only, no caller in the page's play) is old tin-league's and untouched (P3
backlog: it and `Field.FOUL_LINE_DEG` hold the same 45 for one rule).

Readers of the old constants (R1, `grep -rl -e SPRAY_PER_MS -e SPRAY_PER_HALF_PLATE` over the repo): `index.html`
(changed); records not edited: `index-v5..v9.html` (kept old pages), `.proof-*`, `build-*`, `artifacts/`,
`docs/research/tin-physics-port-inventory.md`; NOT edited and listed: `working/stats-mock/stats-mock.html` and
`stats-mock-v2.html`, layout mocks "not wired into the game" (their header) whose synthetic data copy the old rule
(P3 backlog line). No check row pinned 1.6 or 20 (`grep -n "1\.6\b\|20\.0\b" *.mjs | grep -i spray`: one hit, physics-check.mjs:85, a launch-velocity CSV axis, not the rule; `physics-check`
`groupSpray` is sign-only and passes on both rules); the one implicit pin is the `swing` spec's late tap (section 5).

## 4. MUST-PLAN 3: parity rows and mutants
`physics-check.mjs` group `bat_angle`, 26 rows (`build-15/lead15_group.js`; rehearsed: `build-15/protophys-clean.txt`
`contact bat_angle: 26/26`, contact total 94 -> 120). From tin-look `tests/physics/cases.gd`: odd symmetry
(:300-309), inside pulls / outside oppo (:319-342), tier at 50 ms and geometry at the same moment (:479-493), inside
sprays further (:516-521). From `tests/game/actions/swinging.gd`: the 3x7 grid's inside < -15 / outside > 15
(:236-243), timing moves every spot by >= 20 deg and monotonically (:249-263), 0.4-2.0 deg/ms (:270-274), edge of the
contact window exactly on the line (:283-286). Rows both files hold are ported once (named in the group's comment);
cases.gd's one-frame row (:344-358) is not ported (Tin's 240 fps frame grid; a Count tap carries its own time stamp).
Count rows: timing slope 9 deg at 10 ms, location slope 22 deg at the plate edge, clamp +-75, six worked sign rows
(section 2's table), the mirror property over 20 points, the fair window at +-50/50.5 ms both hands.

Mutants (`build-15/lead15_mutants.py`, one exact-text change each on the patched page; killed only by a `FAIL <its
row>` line, rc 1). Rehearsed on the prototype (`build-15/protophys-M*.txt`):

| id | change | its own row (FAIL seen) | contact |
|---|---|---|---|
| M1 timing slope | spray width `WINDOW_FOUL` | `timing slope: 10 ms late sprays 9 deg: 5` | 106/120 |
| M2 location slope | `SPRAY_PER_PLATE_HALF` 20 | `location slope: the plate's edge sprays 22 deg: 20` | 113/120 |
| M3 clamp | `return sum;` | `clamp: ... 75 deg, its mirror at -75: 94, -94` | 119/120 |
| M4 sign | `-Math.sign(u)` | `sign: batter R -30 ms at x -0.1 m sprays -37.1899 deg: 16.81` | 105/120 |
| M5 hand | `mirror = 1.0` | `a left-handed batter's spray is the right-handed one's mirror image: 81.0` | 114/120 |

## 5. MUST-PLAN 4: specs that show a batted ball's direction, and how each moved shot is judged
- `follow` (shots `follow-fly`, `follow-return`): the fly leg taps 5 ms early at the middle: spray -8.0 (old) ->
  about -4.5 plus location; the ball and the camera's heading move a few degrees. Runs until the pop-up crash
  (bb-q1230, rc 1 before and after; judged by: same crash text, fly leg printed, its two shots written).
- `swing` (shots `swing-late`, `swing-live-contact`, `swing-miss`): real-time, noisy at base already. The late tap
  (40 ms judged late, landing 42-54 ms in practice) was foul only because 1.6 deg/ms put it at 64 deg; tin-look's 0.9
  puts it at 36 + location, fair on the inside half, which ends at-bat 1 at pitch 3 and fails TAPS ("each at least
  once") - the one row that pinned the old slope. Rewritten to tin-look's numbers: the late pitch is held on the
  batter's outside edge (x = -batter_side, the pitch frame's plate half-widths), where 0.9 * 40 + 22 = 58 deg is foul
  for every lateness the oval connects (it misses past ~52.5 ms: `build-10/B3-oracle.txt` taper edge). Rehearsed
  (`build-15/protoshoot2-swing.txt`): late taps 42 and 44 ms -> "Foul ball", spray 60.0 and 61.4 deg; TAPS 2/2 PASS.
  The log's `contact` field gains ` spray <deg>°` so the late foul is read, not guessed.
- `sweep` (no shots): on-time taps at x 0, spray 0.0 on both rules (base 36 rows) - a control: must print the same rows.
- `check` (no shots; Tap timing T1 + Rules & geometry): no spray row; must pass unchanged (R3: tap timing unchanged).
- `owner` (no shots): the owner swing (8 ms early) logs its spray: -6.8 (old) -> about -4 + location.
- `hit` (`hit-*`): stale (bb-q1240), not run, listed.
- Not ball direction, not run: `home`, `physics` (= the node checks), `strategy`, `look`, `look-test`, `batter`,
  `swing-rig` (poses, no flight), `camera`, presets, `test`.
Judging: every after-shot is compared with BOTH the committed snapshot and the base-run capture
(`build-CF/cf_shotdiff.py`, per PNG changed px, max delta, box). A shot whose base capture already differed from
the snapshot by the same class (follow-fly max 5; swing-* real-time) is judged by opening the after-shot next to the
base capture: a shot whose ball/landing/camera visibly moves with the new spray is KEPT as the new reference with
what I see in it written in REPORT.md; any other moved shot is restored from the snapshot (noise) and listed.

## 6. Failure behavior
`timing_spray` keeps tin's `max(0.001, window)` guard (a zero window cannot divide); `Contact._spray` throws through
`Field.batter_side`'s assert on a hand other than "R"/"L" (`_hand_sign`, unchanged: no default hand); `bat_angle`
clamps by rule, not as a fallback. No catch, no default. The checks fail loudly: physics-check prints `FAIL <row>`
and exits 1; the new group throws (rc 1, stack) on a page without `BattedBall` (seen on the base page,
`build-15/protophys-base.err`). `sweep15.mjs` prints `[FAIL]` lines and exits 1 if mid-plate is not fair to exactly
+-50 ms. `shoot.mjs`'s late pitch throws (`proof.BATTER` undefined) if the hook lacks BATTER.

## 7. Build and Proof (the lead does it; the patches are the rehearsed scripts)
1. Freeze: `sha256sum` of index.html, physics-check.mjs, shoot.mjs equal section 0's base hashes (else STOP).
2. Apply: `python -B build-15/lead15_patch.py index.html index.html`, `... lead15_patch_physics.py physics-check.mjs
   physics-check.mjs`, `... lead15_patch_shoot.py shoot.mjs shoot.mjs`; each result's sha256 equals the rehearsed
   `build-15/proto/` copy (index baa020e7..., physics-check bef658f8..., shoot 5a1c1c26...); LF only (0 CR).
3. Grep: `SPRAY_PER_MS|SPRAY_PER_HALF_PLATE|out.dt_ms, at.p.x` in index.html = 0; `NORMAL_SPEED` readers = 2
   (its definition, `window_for`).
4. After run (`run15.sh after`): the 9 node checks; counts beside the base (physics contact 94 -> 120, all others
   equal); `sweep15.mjs` -> `build-15/after-sweep.txt` (the sweep table, `SWEEP: PASS`).
5. Mutants: `lead15_mutants.py index.html build-15/mut`, each `node physics-check.mjs build-15/mut/<id>/index.html`
   capped; each must show its row's FAIL (table in 4).
6. Chrome after runs, one at a time: `swing`, `sweep`, `follow`, `check`, `owner`, probe smoke (oracle 0
   disagreements; build-10 file restored as in 1). Pass: rc 0 (follow: rc 1 with only the bb-q1230 crash), 0
   `[FAIL]`, `Console errors: 0`, empty `.err` (R-EPERM applies), watch first/last lines.
7. Shots: diff against snapshot and base captures, judge per section 5, restore noise, record.
8. `build-15/REPORT.md`: changes (file:line, printed with awk), counts before/after, the sweep table, moved shots with
   what is seen, restored shots, not run (hit-*, follow's pop-up leg bb-q1230), and the P3 backlog lines.

## 8. Stop rules (the sheet's, word for word)
An ambiguity, a tin-look function whose behavior the port cannot match, or a reader the change would break in a way
this sheet does not settle: STOP and report. Never commit. Never Python from stdin. No uncapped Chrome. One headless
Chrome at a time on this machine.
