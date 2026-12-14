# Plan 9 - park stage 1, behind home plate (SHEET-9), v5

Lead: chain c20261214T1026252ef26c. Sheet: `SHEET-9.md` (md5 in the review request). Research:
`E:/dev/defensive-iq/docs/research/park-behind-home.md`. v1 and its review: `artifacts/SHEET-9/plan-review-1/`; v2 and
its review: `artifacts/SHEET-9/plan-review-2/` (v2 itself: `plan-review-2/plan-9.v2.md`); v3:
`artifacts/SHEET-9/plan-review-3/plan-9.v3.md` and its review there; v4: `artifacts/SHEET-9/plan-review-4/plan-9.v4.md`
and its review there.

## Answers to plan review 4 (FAIL on phase-2 detail only; the phase-1 part passed on its own)
| # | Finding | Settled in |
|---|---|---|
| 1 | `fit`/`homeEffect` moved into `shoot.mjs` with no reader; B1 measures the face a second way | moved to "Phase-2 MUST-PLAN" item P2-1 (the orchestrator's rule for phase-2-only findings); MUST-PLAN 2's move list is no longer binding |
Phase-1 notes taken: the stand-step grep in a table cell could not fail as printed (markdown `\|`); it and the new T23
(no retyped `12.192`, `1.2192`, `7.3152`, `24.384`) are now one script, `artifacts/SHEET-9/probes/lead9_static.mjs`,
run after every Astra round. On the stub both PASS (`probes/lead9_static-stub.txt`); on a file holding `.81`, `0.34`
and the four sizes both FAIL, exit 1, and `0.815`, `3.81`, `112.192`, `0.345` are not hits (`probes/lead9_static-mutant.txt`).
H2's sunk-padding gap (P3) is listed for phase 2 (P2-4). The harness run is refreshed by Astra's round 1 itself.

## Answers to plan review 3
| # | Finding | Settled in |
|---|---|---|
| 1 | which hook the moved helpers read | MUST-PLAN 2: they read `window.proof`, which gains the members it lacks; no second hook (T19) |
| 2 | a second render-and-read block (`rigHelpers()`'s `lit`) | MUST-PLAN 2: every render-then-`readPixels` block on phase 2's base, found by grep there, calls `grab()` (T18) |
| 3 | B6's generator has no home | B6 draws no random numbers: a fixed 13 x 13 lattice of steps, in one script `artifacts/SHEET-9/probes/lead9_b6.mjs`; re-measured |
Notes taken: `LIMIT` comments and `footEdge` (was `behindFace`); H2's ground condition stated here and in the
prompt; B6's record file named; B5's launch height and spin; `shoot.mjs`'s wall-hold block cited by its block.

## Answers to plan review 2
| # | Finding | Settled in |
|---|---|---|
| 1 | B5 cannot fail (`Ball.fly` ends every ball done) | B5 now counts balls whose LAST event is not `out_of_play` and whose rest point is in the strip; M5 fails it |
| 2 | the patch retypes the kind `"backstop"` | `park-preview-build.mjs` reads `TL_PARK.BACKSTOP` (`WALL_KIND.BACKSTOP` once (a) lands); re-run: 27 views, patchSame 27 of 27 |
| 3 | `SIDE_WALL_H` in the Count's park has no reader | dropped from (c); B2's window and M3 read `BACKSTOP.wallH` |
| 4 | a second render-and-read block beside `shoot.mjs`'s `batterCheck()` | MUST-PLAN 2: one in-page `grab()` in `shoot.mjs`, called by `batterCheck()` and the `home` spec |
| 5 | harness: `.01` retyped, `LEVEL_KEYS`, a dead render | `LIMIT.face`/`LIMIT.onGround` passed to `fit`; level keys from the page's `LEVELS`; the render gone; stub and probes re-run (`run-stub-3.txt`, `probes/probe-*.txt`: same results) |
Notes taken: T13 (the move of `foul_crossing` proven on TL's wall), T14 (play-check's reader prints and throws), B3's
crossing height defined, B4's tie case, `simulate()`'s doc comment, the frozen-copy line for the follow camera, B2's
spin. H4 on a real net is round 1's first number.

## Answers to plan review 1 (each blocking finding, where v2 settles it)
| # | Finding | Settled in |
|---|---|---|
| 1 | `park_of` callers outside the fence get a NaN wall | MUST-PLAN 3 (c), (f): `park_of` throws without a positive `backstopFt`; every caller listed with how it passes it; play-check's table must not move |
| 2 | `in_field` strip vs the drawn stand; the clamp undefined | Lead call 2 (the stand is exactly as wide as the strip, H1 `maxAbsX`); MUST-PLAN 3 (d) defines the clamp; B4, B5 |
| 3 | B2's tolerance on the boundary; M3 survives | B2: wall event at `D - (Bat.BALL_R + Surface.BALL_CLEAR)` within 1e-6; crossing height window printed as a precondition |
| 4 | B1's measuring rule unstated | B1 measures the child group `backstop` (the same `boxesIn` code H2 uses); expected width from `PARK_JSON`'s own edge; M1-M6 traced |
| 5 | second copies of `out_normal`/`behind`; unused `DUGOUT_*` | MUST-PLAN 3 (a), (b): `WALL_KIND` shared; `out_normal`/`foul_crossing` bodies move to `ParkGeom`; no `behind`, no `DUGOUT_*` in the Count's park |
| 6 | Astra's kit lacks crowd rows, lamp glow, `mesh` | done in `park-preview-build.mjs`: `crowd(rand)`, `lampGlow`/`lampFlare`, `mesh` extracted and passed; patchSame proves the extraction changes no pixel |
| 7 | orbit choice left open | Lead call 3: stated as a limit; neither phase builds it; queued for the owner in OVERNIGHT-CALLS |
| 8 | harness duplicates and a dead parameter | `park-shoot.mjs` v2: one in-page `parkLib` (`grab`, `hash`, `forEachPart`, `corners`, `boxesIn`, `clearance`); `withHome` gone; `fromCenterField`/`CF_BACK`; distances from the patched page's `LEVELS` |
Review 1's notes, all taken: Chrome flags and `$CHROME` (Astra's sandbox), no unit-cube assumption (every part's own
geometry box), H5 over `B-<level>` at all four levels, H2 on the `backstop` child only, H4 judged on Astra's real net in
round 1, the stand-step grep confined to `park-home.js`, the sheet's shot names used as view names, the drift past
the strip's side stated as a limit (MUST-PLAN 3 (e)).

## Scope of this run (the orchestrator's order) and of phase 2
- **Phase 1 (this run):** this plan and its review; Astra builds `park-home.js` (models and look) against the lead's
  preview harness; preview shots in `park-astra/`. STOP before any edit to `index.html`, `shoot.mjs`, `shots/`, or
  making `index-v8.html` / `shots-v8/`; `shoot.mjs` is not run (the SHEET-7 swing lead is running it).
- **Phase 2 (a later lead, after SHEET-7 and SHEET-8 are committed):** the merge, the physics wall, the checks, the
  numbers, the shots. Its steps are fixed below so phase 1's harness rehearses exactly that merge.

Sheet fence, verbatim: "Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Astra runs with
`--sandbox workspace-write` and `--cwd` that folder. Read-only: `E:/dev/baseball-game-tin`, `E:/dev/tin-league`."
"Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
`anim/*.glb` to anything." Phase 1 adds: headless Chrome through the lead's own `park-shoot.mjs` (its own profile
folder, device-metrics emulation as `shoot.mjs` does, no window resized).

## What exists now (measured, phase 1 harness)
- `park-astra/base-index.html`: a frozen copy of `index.html` taken 2026-12-14T10:31Z, md5
  `87d0d60691691daa3b49ba8e3c27aa96` (= `index-v6.html`). The live `index.html` has since moved (the swing lead:
  `function park_of` is at line 1875 there, 1870 in the frozen copy); phase 2 re-counts every anchor on its base.
- `park-preview-build.mjs`: builds `park-home-preview.html` = frozen page + `homeEdits()` (the drawing half of the
  phase-2 patch) + `park-home.js` inlined + a preview-only hook (`window.parkPreview`), and
  `park-astra/base-preview.html` = frozen page + the hook only (the baseline). Every anchor must occur exactly once.
- `park-shoot.mjs` v2: its own headless Chrome (`$CHROME` honored; words starting `--` go to Chrome). One in-page helper
  set `window.parkLib` installed after each load. Per view: draw calls and triangles on both pages; the pixels the
  group changes; `patchSame` (the patched page with the group hidden gives the baseline page's pixel hash); whether a
  SOLID part (all but the mesh named `backstop-net`) changes the pixels at the plate or 1.5 m over it, and the mean
  color change there; the camera's clearance from every part (each part's own geometry box, per instance). It prints
  H1-H7 as `[PASS]`/`[FAIL]` lines and writes `park-astra/numbers.json` (`views`, `fit`, `levels`, `checks`),
  `park-astra/geometry.json`, `park-astra/<view>.png`.
- Run on the lead's stub (`park-home.js`: a `backstop` child group with a padding box and an OPAQUE net plane):
  27 views, 0 console errors, 30 s (`artifacts/SHEET-9/run-stub-3.txt`): H1, H2, H3, H5, patchSame (27 of 27), H6, H7
  PASS; H4 FAIL (`look-youth` `plate.meanChange` 78.1, the opaque net), as it must. `geometry.json` from the v2
  `geometry()` equals v1's (Python `==` on the two files: True). `CHROME=.proof-2/chrome-headless-shell-win64/
  chrome-headless-shell.exe node park-shoot.mjs A-youth --no-sandbox` ran with 0 errors (outside the sandbox).
- Measured fit inputs (`artifacts/SHEET-9/lead9_numbers.txt`), group frame (origin = backstop field face on the center
  line, z behind it): Youth foul-line stands' near end `|x| <= 12.95 + z`; Look-around default camera Youth
  (0, 18.76, 14.70), 13U (0, 25.02, 11.61), HS (0, 31.69, 19.70), MLB (0, 33.36, 21.73); the orbit's lowest point
  15.6-27.1 m behind the backstop at 5.7-10.2 m high; the turf ends 14.45 m (Youth) / 3.78 m (others) behind it.
- Baseline per view (`artifacts/SHEET-9/run-stub-3.txt`, base page, phone 390x844 DPR 2 unless desktop): A 49-50
  calls / 77,264-80,792 triangles; B 61-62 / 99,308-99,560; Look default 63-65 / 103,088-103,112; center field 47-49 /
  72,848-76,388.

## MUST-PLAN 1 - Astra's prompt
File: `astra-prompt-9-1.md` (round 1). It gets: the dimensions (all through `kit`), the page's helpers by line in the
frozen copy, today's stands (`shots/look-home.png`, `shots/look-center.png`, `refs/*.jpg`), and the preview harness
(`node park-shoot.mjs`, with the Chrome fallback for its sandbox). `kit = {THREE, steelwork, crowd, mesh, lampGlow,
lampFlare, paint, randomStream, STAND_STEP, BACKSTOP}`. It must deliver `park-home.js` = exactly one
`function parkHome(kit)` returning a `THREE.Group` in the group frame, holding a child group named `backstop` (padding,
posts, cable and the net, spanning exactly `x` in `[-halfWidth, halfWidth]`) with the net one see-through mesh named
`backstop-net`; the bowl rows from `STAND_STEP`; suites; a press box at the top centered behind home; night lamps and
lit windows; a closed back and underside; every part within `|x| <= halfWidth`; the INFERRED sizes in a header comment
and its final message; a final harness run with 0 console errors.
Acceptance numbers (stated before building; `park-shoot.mjs` prints each as `[PASS]`/`[FAIL]`, limits in its `LIMIT`):
| # | Check | Pass |
|---|---|---|
| H1 | footprint (`fit`, every part) | `minZ >= -0.005`, `maxAbsX <= halfWidth + 0.005` |
| H2 | backstop face (`fit`, child `backstop` only) | `abs(faceZ) <= 0.01`, `abs(width - 2*halfWidth) <= 0.01`, `faceCoverage >= 0.99` (the padding = its parts with field face at z = 0 within 1 cm and lowest point within 5 cm of the ground) |
| H3 | Look camera clear | `cameraClearance >= 2` m in `look-youth/13u/hs/mlb` |
| H4 | plate and batter seen | `plate.solid == 0`, `over15m.solid == 0`, `plate.meanChange <= 40` in every `look-*` |
| H5 | batting views; the patch changes nothing else | `pixels == 0` in `A-<level>` and `B-<level>` (8 views); `patchSame` in every view |
| H6 | perf | `added` <= 8 calls and <= 40,000 triangles in every view; <= 3 and <= 3,000 in every A and B view |
| H7 | console | 0 errors |
| H8 | look | the lead opens every PNG; look problems go back to Astra with the shot |
Every check shown able to fail (`artifacts/SHEET-9/probes/lead9_probes.mjs`: each probe is the stub with one
exact-text edit, run with `PARK_HOME=<probe>`; outputs `probe-<id>.txt`):
| Probe | Edit | Printed |
|---|---|---|
| h1 | a 1 m box at x = 13.5 | `[FAIL] H1 footprint: ... maxAbsX 14` |
| h2 | padding 5 cm back | `[FAIL] H2 backstop face: faceZ 0.05, ... faceCoverage 0` |
| h3 | a box at the Youth Look camera | `[FAIL] H3 Look camera clear: look-youth clearance 0` |
| h4 | the clean stub (opaque net) | `[FAIL] H4 plate seen: look-youth plate {"solid":0,"meanChange":78.1}` |
| h5 | a box 20 m on the field side | `[FAIL] H5 batting views: A-youth pixels 9999` |
| h6 | 20 separate small meshes on the net | `[FAIL] H6 perf: look-youth added 13 calls 146 tris` |
| same | `kit.lampGlow.opacity = .3` | `[FAIL] H5 patchSame: look-13u hidden-group hash differs from the baseline page` |
Rounds: at most 3 `agent_run.py` calls (`--cli codex --model gpt-6.2-astra --sandbox workspace-write --cwd <folder>
--out-dir run-9-<n>`), prompt files `astra-prompt-9-<n>.md`. Rounds 2-3 carry only the failed numbers and the shots
with what is wrong in them. A look problem still open after round 3 is reported, not fixed by the lead (sheet:
"Claude does not restyle Astra's pieces").

## MUST-PLAN 2 - the merge (phase 2)
The phase-2 drawing patch is `park-preview-build.mjs`'s `homeEdits()`, applied to the new base `index.html` by the same
anchors (re-counted on that base first; a count other than 1 stops the builder). The preview hook (`hookEdit`) is
never merged. The edits:
1. `LEVELS` rows gain `backstopFt` (Youth 25, 13U/HS/MLB 60) with the source comment: the one table.
2. tl-play: `const BACKSTOP` (half-width from `PARK_JSON`'s foul-wall edge of kind `TL_PARK.BACKSTOP`, `wallH =
   side_wall_h`, `netH = net_h`) just before `park_of`; `PlayCount.BACKSTOP` hands it to the drawing.
3. `STAND_STEP = Object.freeze({rise:.34, run:.81})` and `crowd(rand)` (the seated-row builder, moved verbatim out of
   `bleachers()`); `bleachers()` reads both. `lampGlow`/`lampFlare` moved out of the light towers to module level.
4. `park-home.js` pasted verbatim before the noise-tile block (after `bloom`), then `const home=parkHome({THREE,
   steelwork, crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP, BACKSTOP: TL.PlayCount.BACKSTOP});
   sky.add(home);` - built ONCE at load.
5. `selectLevel()` MOVES it: `home.position.z=L.backstopFt*FT;` (`sky` sits at the plate's back point, so z is the
   backstop distance). Nothing is rebuilt on a level change.
6. Batching: Astra's `steelwork(...).finish()` batches (one per area, culled by the frustum) and one `crowd` mesh.
The physics edits are MUST-PLAN 3. Phase 2 moves `park-shoot.mjs`'s views into a `shoot.mjs` `home` spec, with
`parkLib`'s body (`grab`, `hash`, `forEachPart`, `corners`, `boxesIn`, `clearance`) and `setView`, `homeEffect`,
`fit`, `levelsM` as that spec's in-page code (`geometry()` is a phase-1 fit tool and is not moved). The hook they
read is `shoot.mjs`'s own `window.proof` (built in its main block), never `parkPreview`: `const P = window.parkPreview`
becomes `const P = window.proof`, and `proof` gains each member those functions read that it lacks on phase 2's
base (grep its member list there; on the live file now: `home`, `PLATE_DEPTH`, `FT`, `overlay`, `selectLevel`;
`orbit` it has). No second hook is injected (T19: `parkPreview` occurs 0 times in `shoot.mjs`). The helper set is installed
after each page load, before any check runs. Its `grab()` (render, then `readPixels` of the drawing buffer) becomes
the one such block in `shoot.mjs`: every render-then-`readPixels` block on phase 2's base, found by
`grep -n readPixels shoot.mjs` there (on the live file now: `batterCheck()` and `rigHelpers()`'s `lit`), is replaced
by a call of it, and afterwards that grep prints exactly one line, inside `grab()` (T18). WHICH helpers move
(beyond `grab()` and what B1-B6 call) is open: Phase-2 MUST-PLAN P2-1. Phase 2 then deletes `park-shoot.mjs`, `park-preview-build.mjs`,
`park-home-preview.html` and `park-astra/base-*.html` (no second harness left behind). Shot names: `home-backstop-<level>`
(center field, phone), `home-stands` (center field, desktop, 13U), `home-press-box`, `home-night`, as the harness's
views of the same names; `look-<level>` stays as the Look-around evidence.

## MUST-PLAN 3 - the backstop in the physics park (phase 2)
(a) `const WALL_KIND = Object.freeze({SIDE: "side", BACKSTOP: "backstop", DUGOUT: "dugout"})` next to `ParkGeom`;
TL_PARK's three literals become `...WALL_KIND`; the Count's park spreads it too (`Ball._foul_wall` and `Ball._top` read
`park.BACKSTOP`/`park.SIDE`/`park.DUGOUT`).
(b) `ParkGeom.out_normal(wall, k)` and `ParkGeom.foul_crossing(wall, a, b)` take today's bodies of
`TL_PARK.out_normal` and `TL_PARK.foul_crossing` verbatim (with `park.out_normal(k)` -> `ParkGeom.out_normal(wall,
k)`). TL_PARK's two members become one-line calls of them with `foul_wall`; its `behind` stays and keeps calling
`park.out_normal`.
(c) `park_of(field)`: `const D = field.backstopFt / U.M_TO_FT;` and, before anything else, `if (!(D > 0)) throw new
Error("park_of: field.backstopFt must be a positive number of feet, got " + field.backstopFt);`. The wall:
`const wall = [new Vec2(BACKSTOP.halfWidth, D), new Vec2(-BACKSTOP.halfWidth, D)]` (TL's backstop edge 4->5 runs
+x to -x the same way). New members: `...WALL_KIND`, `NET_H: BACKSTOP.netH` (read by `Ball._top` for kind backstop),
`FOUL_WALL: wall` (replacing `[]`), `FOUL_WALL_KIND: [WALL_KIND.BACKSTOP]`, `out_normal(k)` and `foul_crossing(a, b)`
calling (b) with `wall` (replacing `foul_crossing() { return null; }`). No `behind`, no `DUGOUT_*`, no
`STANDS_AISLE_D`, no `SIDE_WALL_H`: `_boundary_dead` reads `behind` only for `OUT_LIP`, `_over_aisle` only for
`OUT_AISLE`, `_top` reads `SIDE_WALL_H` only for kind side and the `DUGOUT_*` only for kind dugout, and the Count's
one edge is kind backstop (`_foul_wall` gives `OUT_NET` for it). `simulate()`'s doc comment (frozen copy :4021,
`field = {baseFt, wallFt, fenceH, tlSpots}`) gains `backstopFt`.
(d) The strip behind the backstop: `const behind_backstop = (p) => Math.abs(p.x) < BACKSTOP.halfWidth && p.y > D;`
(open: its edges are on the field). `in_field(p)` = today's rule `&& !behind_backstop(p)`. `nearest_in_field(p)`: in
the field -> `p`; in the strip -> the nearer of the front point `(p.x, D)` and the side point
`(p.x >= 0 ? hw : -hw, p.y)`, the front point on a tie; otherwise today's fence/foul-line rule. `FieldClamp.feet` and
`FieldClamp.pull` call it unchanged, so no fielder is placed inside the strip.
(e) `Ball._foul_wall` is unchanged: a crossing below `NET_H` rebounds (`Surface.foul_wall_bounce`, the wall event at
`at + n*(Bat.BALL_R + Surface.BALL_CLEAR)`), above it `OUT_NET`, then `_boundary_dead` ends it (`out_of_play`) while it
is in the strip. Limit, stated: a ball over the net that drifts out past the strip's side is back in the field and
live (it is over open ground beside the stand until stage 2's side walls); B5 prints the count of such balls.
(f) Every `park_of` caller (grep `park_of(` over the folder's `.mjs`/`.js` and `index.html`, re-run on phase 2's base):
`PlayCount.simulate` (its `field`), which the page fills from `playField(level)` - now `{..., backstopFt:
level.backstopFt}`; the follow camera (frozen copy :5454, `playField()`); `shoot.mjs`'s follow spec, its
"wall hold" block (`:254` at HEAD), which gains `backstopFt:L.backstopFt` (its `L` is the page's `LEVELS['13u']`); `play-check.mjs` (its `LEVELS` at :429-434, passed
as `field` at :486 and :523), whose rows gain `backstopFt` read from `index.html`'s `LEVELS` literal by one regex keyed
by `label` (a level with no match throws), so the value keeps one home; play-check prints the four values it read
(T14). Its printed table is diffed before/after: none of its seven balls goes behind home, so the diff must be
empty.
Check `backstop` (a new `shoot.mjs` spec, phase 2), every level:
- **B1** (drawn = physics): the child `backstop` of `home` measured with `parkLib.boxesIn` in the plate frame:
  `faceZ` equals `L.backstopFt * FT` and `park.FOUL_WALL[0].y` (`park = park_of(playField(L))`) within 1 cm; `width`
  equals the length of `PARK_JSON.foul_wall`'s `backstop` edge (computed in the check from `PARK_JSON`, not from
  `BACKSTOP`) within 1 cm; `faceCoverage >= 0.99`.
- **B2** (a ball reaching it stops): `Ball.fly(Ball.start(pos, vel, Vec3.ZERO), Air.still(), null, park)` from the plate
  at 1 m high, 30 deg up, straight back (+z); the check steps the speed from 5 m/s by 0.25 m/s until the first `wall`
  event's height lies in the window `(BACKSTOP.wallH + Bat.BALL_R, BACKSTOP.netH - Bat.BALL_R)`, and PRINTS that height and the
  speed (precondition; no such speed under 40 m/s is a FAIL). Then: exactly one `wall` event, its z equal to
  `D - (Bat.BALL_R + Surface.BALL_CLEAR)` within 1e-6; the ball ends `stopped` with z < D.
- **B3** (over the net is out of play): the same launch at 60 deg, the speed stepped until the crossing height (the
  ball's y at z = D, interpolated linearly between the two path points either side of z = D; no event marks it) is
  above `BACKSTOP.netH + Bat.BALL_R`, printed: an `out_of_play` event with `out_mode` `"net"`, z > D,
  `abs(x) < halfWidth`.
- **B4** (the clamp, two candidates): at 13U, `nearest_in_field` of `(0, D+1)` is `(0, D)`; of `(12.0, D+5)` is
  `(12.192, D+5)`; of `(12.0, D+0.1)` is `(12.0, D)`; of the tie `(11.192, D+1)` is `(11.192, D)`;
  `in_field((12.192, D+5))` is true and `in_field((0, D+1))` false.
- **B5** (sweep, finding 2): every level, launches as B2 (1 m high, spin `Vec3.ZERO`) at speeds 10-40 m/s (step 5), angles 20-80 deg (step
  10), headings 140-220 deg from center field (step 10): the count of balls whose LAST event is not `out_of_play`
  and whose last position is inside the strip (`abs(x) < halfWidth`, z > D) must be 0; the count whose last event is
  not `out_of_play` with the last position beside the strip (z > D, `abs(x) >= halfWidth`) is printed (the limit
  in (e)).
- **B6** (the move in (b) is verbatim, T13; a one-time proof, not a lasting check): the script
  `artifacts/SHEET-9/probes/lead9_b6.mjs` runs `TL_PARK.foul_crossing(a, b)` over every step between two points of a
  13 x 13 lattice on [-80, 80]^2 m (no random numbers). Phase 2 runs it with `--page index-v8.html --record
  artifacts/SHEET-9/b6-before.json` before the physics edit, and with `--page index.html --compare` that file after:
  `[PASS] B6` needs 0 differing steps, at least 50 non-null on at least 5 edges. Measured on the frozen copy
  (`probes/lead9_b6.txt`): 28,392 steps, 8,939 non-null on all 9 edges, record-then-compare 0 differ; the M10 page
  (`t < best.t` -> `t > best.t` in TL_PARK's body) compared with that record: 66 differ, `[FAIL] B6`, exit 1
  (`probes/lead9_b6-m10.txt`).
Mutants (each must print a `[FAIL]` line from the check named): M1 Youth `backstopFt` 25 -> 60 in `playField` only
(B1: physics 18.288 vs drawn 7.62); M2 Count `foul_crossing` returns null (B2: no wall event); M3 `Ball._top` for
backstop returns `BACKSTOP.wallH` (B2: no speed puts a wall event in the window); M4 `home.position.z` + 0.05 (B1);
M5 `in_field` without the strip (B3: no `out_of_play`; B5: balls at rest in the strip); M6 `BACKSTOP.halfWidth` typed as 12.0 (B1: width 24.0 vs
PARK_JSON's 24.384); M7 the strip clamp always to the front point (B4 `(12.0, D+5)`); M8 always to the side point
(B4 `(0, D+1)`); M9 `park_of` without the throw (the wall-hold block without `backstopFt` then gives the NaN wall of
review 1's `rv9_nan.mjs`; the throw check: `park_of({baseFt:90, wallFt:300, fenceH:3})` must throw); M10
`ParkGeom.foul_crossing` keeping the LARGEST t (B6: 66 steps differ).

## MUST-PLAN 4 - performance budget
Today (measured above): 47-65 draw calls, 72,848-103,112 triangles per phone view. Bound, stated before building:
the group adds at most 8 draw calls and 40,000 triangles in any view, and at most 3 calls and 3,000 triangles in every
batting view A and B (all four levels). Phase 2 re-measures before/after on the merged page with the same
`renderer.info` read (the `shoot.mjs` `home` spec) and reports against this bound.

## MUST-PLAN 5 - every requirement shown by a check that can fail
| Requirement | Check | Can fail (shown or mutant) |
|---|---|---|
| backstop distance per level, one table | B1 | M1, M4 |
| drawn = physics line within 1 cm | B1 | M4, M6 |
| ball reaching it stops / drops | B2 | M2, M3 |
| over the net is out of play | B3 | M5 |
| no fielder or live ball inside the strip | B4, B5 | M7, M8, M5 |
| the shared `foul_crossing` keeps TL's behavior | B6 | M10 (shown: 66 steps differ, `[FAIL] B6`) |
| play-check reads the page's distances | T14: it prints the four values it read; a missing label throws | a label not found |
| every `park_of` caller passes the distance | B2-B4 run through `playField`; the throw check; play-check diff empty | M9 |
| A/B unchanged (call 6) | phase 2: pixel compare with `shots-v8/`; phase 1: H5 (pixels, patchSame) | probes h5, same |
| plate visible through netting | H4 | probe h4 (opaque net) |
| no orbit-default camera inside | H3 | probe h3 |
| footprint, face at z = 0 | H1, H2 | probes h1, h2 |
| perf bound | H6 + phase-2 before/after | probe h6 |
| rows use the page's step; no retyped backstop size | `node artifacts/SHEET-9/probes/lead9_static.mjs` (T10, T23): [PASS] twice on the stub; phase 2: `index.html` holds `const step=STAND_STEP.rise, run=STAND_STEP.run` once and `step=.34, run=.81` 0 times | `probes/lead9_static-mutant.txt`: a retyped `.81` or `12.192` is a [FAIL] |
| suites/press box INFERRED | header comment + report | - |
| existing suites: physics, follow, swing, strategy PASS, 0 console errors, `file://` | phase 2 `node shoot.mjs physics follow swing strategy ...` | - |

## Phase-2 MUST-PLAN (open; the phase-2 lead settles each in its own plan before its review)
- **P2-1 (plan review 4, blocking 1).** Name each phase-2 reader of every function moved from `park-shoot.mjs` into
  `shoot.mjs`; a function with no reader is not moved (`fit`, `homeEffect`, `setView`'s `P.home`/`P.overlay` guards,
  `patchSame`, which needs the deleted baseline page). B1's face, width and coverage come from ONE shared function
  taking its frame and its `halfWidth` source as arguments, not a second copy of `fit`'s span-merge (T22).
- **P2-2.** `lead9_b6.mjs`'s `largest()` copies `TL_PARK.foul_crossing`'s body with one operator flipped; with M10
  shown on a real mutant page, drop `largestTDiffers` or give it the page's function.
- **P2-3.** The `home` spec takes `shoot.mjs`'s own phone and desktop sizes (review 3 note).
- **P2-4.** H2's padding test `b.min.y <= LIMIT.onGround` counts a part sunk below the ground; bound it on both sides
  if H2's rule is carried into B1.
- **P2-5.** Re-grep on phase 2's base (after SHEET-7/8 commit) every count this plan cites from the live files:
  `proof`'s members, `readPixels` sites, `park_of(` callers.

## Lead calls (recorded in OVERNIGHT-CALLS.md, "Park behind home (SHEET-9), running order")
1. The preview page is GENERATED from a frozen page copy plus `park-home.js` (the sheet has Astra write
   `park-home-preview.html`): Astra's pieces are seen with the page's own helpers, stands and lights, and no helper is
   copied. Astra writes `park-home.js` only.
2. The stand is exactly as wide as the backstop (`|x| <= halfWidth`, H1), the same strip the physics takes out of play
   (MUST-PLAN 3 (d)). At Youth the foul-line stands sit 0.76 m off its sides; at 13U-MLB 13.2-15.6 m (stage 2's
   dugouts and side walls fill that gap).
3. Look around can be dragged INSIDE any real stand behind home at every level (lowest orbit point 15.6-27.1 m behind
   the backstop at 5.7-10.2 m high). Astra models a closed back and underside. Stopping the orbit is a Look-around
   control change outside this stage: a known limit, built by neither phase, queued for the owner.
4. The netting is drawn see-through: at Youth (25 ft) it stands between the Look-around default camera and the plate.

## Phase 1 steps
1. This plan, `claim_check.py`, `review_keep.py`, plan review by `reviewer`; fix and re-review on FAIL.
2. (done before review) the harness v2, its run on the stub, the probes above.
3. Astra round 1 (`astra-prompt-9-1.md`); the lead runs `node park-shoot.mjs`, reads the `[PASS]`/`[FAIL]` lines and
   `numbers.json`, opens every PNG.
4. Rounds 2-3 if any H fails or a look problem shows; prompts `astra-prompt-9-2.md`, `-3.md`.
5. Report: plan and review paths, rounds (prompt, `run-9-<n>/summary.json` tokens), the shots, phase-2 needs.
