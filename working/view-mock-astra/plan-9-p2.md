# Plan 9, phase 2 - the merge of the park behind home (SHEET-9), v3

v3 (lead 2) answers plan review 6 (`artifacts/SHEET-9/plan-review-6/review.md`, FAIL, 1 blocking): the default page
of the node checks has one home, `tl-blocks.mjs`' `DEFAULT_PAGE`, with `argPage()` (`process.argv[2] ??
DEFAULT_PAGE`) for the checks that take a page (pitch-check, backstop-check); the B1 files' md5s are renewed. Notes
taken: B1's two long comment lines rewrapped (lengths measured with the base's indent), the `CAP_DEPTH` anchor made
unique, K5's input derived from a `pageLevels` row, one `parkHomeText` cut shared by K7 and K8, the md5 dropped from
the pasted block's header (K8 is what keeps it equal), OVERNIGHT-CALLS no longer cites the sheet for the deletion.

v2 (lead 2, 2026-12-14) answers plan review 5 (`artifacts/SHEET-9/plan-review-5/review.md`, FAIL, 4 blocking):
(1) `pageLevels` is the ONE reader of the LEVELS text and `pitch-check.mjs`'s `countZones` is rewritten onto it (P2-5
gains the row; dry run below); (2) `home` runs FIRST in the default spec list, so H-v8 runs where the reference was
taken; (3) backstop-check launches through the page's `TL.Launch.launch_velocity` (mph); (4) `pageLevels` returns no
`tlSpots`. Notes taken: backstop-check joins the `physics` spec (B3), browser mutants run before the final suite, exact
`simulate()` comment anchor, T22 by `grep -c "covered +="`, no `kit.stop()`, `home-look-<lv>`, `TL.Units.M_TO_FT`,
`pageNumber(page, "FENCE_H")`. Changed against review 5's note on L2: `park-home.js` is KEPT (see change 6).

Lead chain c20261214T1459331d78ef. Base: commit 86c57f2 (SHEET-8), `index.html` md5 `87f67b61c855fd443533b1e038cf5d37`.
Sheet `SHEET-9.md` md5 `d781d792c86a703cdad1d68b12889d51`. Phase 1 record: `plan-9.md` v5 (md5 `7e9203fb...`), its
reviews in `artifacts/SHEET-9/plan-review-1..4/`, Astra's `park-home.js` md5 `f72f699e5848fde850a8da04355defbf`
(round 1, accepted; H1-H7 PASS in `artifacts/SHEET-9/astra-r1/lead-run.txt`). This plan settles plan-9's MUST-PLAN 2-5
and P2-1..P2-5 for phase 2 on the real base; where it differs from plan-9 v5, the "Changes from plan-9 v5" list says
so and why. Progress: `artifacts/SHEET-9/lead-progress.md`. Evidence folder: `artifacts/SHEET-9/p2/`.

Sheet fence, verbatim: "Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`." "Headless Chrome only
(`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add `anim/*.glb` to
anything." Owner rule bb-1470: "only let astra handle the modeling and look. Claude can do the coding work": the merge
pastes `park-home.js` verbatim; no edit to its modeling or look. Only the lead runs `shoot.mjs`, one run at a time.

## Done before this plan (step 0)
- 15:02Z `index.html` copied to `index-v8.html` (md5 equal) and `shots/` (36 files) to `shots-v8/`.
- A full `node shoot.mjs` on the unchanged base -> `artifacts/SHEET-9/p2/base-run.txt`: rc 0, 251 s, 0 console
  errors, PHYSICS 725/725, CONTACT 72/72, PLAY 85, PITCH 10 (the baseline log).
- **Found: HEAD's `shots/` is not the base page's output for A/B.** Afterwards 18 of 36 PNGs differed from the HEAD
  copy; for the A/B five (`lead9p2_pxdiff.py`, `artifacts/SHEET-9/p2/base-rerun-vs-v8.txt`): A-13u 3 px (max delta
  1), B-13u 0, A-mlb 113,530, B-mlb 297,424, A-youth 113,122. `git log` shows A-mlb/A-youth/B-mlb last committed with
  SHEET-7 (4aef979): SHEET-8 changed the page and did not re-shoot them. Two standalone runs of `node shoot.mjs A-13u
  B-13u A-mlb B-mlb A-youth` on the base (`p2/det/r1`, `r2`) are pixel-identical to each other (0 px in all five), and
  to the full run's files except A-13u's 3 px (run order). So at 15:09Z `shots-v8/` was re-made as a copy of the base
  page's own output (`shots/` after those runs: the five A/B from the standalone run, the rest from the full run).
  Call 6's comparison is against that. (Logged in OVERNIGHT-CALLS, phase-2 section.)
- `node play-check.mjs` on the base -> `artifacts/SHEET-9/p2/play-check-before.txt` (118 lines, `PLAY: PASS 85`).
- The drawing patch dry run: `park-preview-build.mjs`'s `homeEdits()` applied in memory to the base `index.html` by
  its own `apply()` (each anchor must occur exactly once, else it throws): 17 of 17 edits applied, 750,194 -> 773,634
  chars (scratch probe `lead9p2_patch_probe.mjs`; the output is not written into the folder).

## P2-5: the re-grep on this base (each count by command, on 86c57f2)
| What | Command | Result on the base |
|---|---|---|
| `proof`'s members | read shoot.mjs:1709 | has THREE, TL, renderer, scene, camera, LEVELS, orbit, selectCamera, `get L()`; LACKS `home`, `playField`, `selectLevel`, `FT`, `PLATE_DEPTH` (the five the `home` spec reads; `overlay` is not read in phase 2) |
| render-then-read blocks | `grep -n readPixels shoot.mjs` | ONE line, :928, inside `installPix()`'s `lit` (SHEET-7 already shares it: `batterCheck` :784 and `rigHelpers` :1016 call `pix.lit`). plan-9's "`grab()` replaces two blocks" is void on this base. |
| `park_of(` callers | `grep -n "park_of\|PlayCount.simulate\|playField(" *.mjs *.js index.html` | index.html: `simulate` :4028 (its `field`), the follow camera :6152 (`playField()`); shoot.mjs :291 (follow spec's wall-hold block); play-check.mjs through `simulate` :447 and :483 (`LEVELS` :390-395). `Defense.place(…, playField(level))` :6103 reads no backstop. |
| `park_of` / `TL_PARK` lines | `grep -n` | `const ParkGeom` :1673, `const TL_PARK` :1738 (`SIDE/BACKSTOP/DUGOUT` literals :1769-1771, `out_normal` :1810, `foul_crossing` :1830-1850), Count `park_of` :1873-1940 (`FOUL_WALL: []` :1898, `foul_crossing()` :1935), `PlayCount` :4100, `playField` :6077, `selectLevel` :6650 |
| readers of the foul-wall members | `grep -n "park\.\(FOUL_WALL\|behind\|...\)"` | `out_normal` :1815, :1837, :2019 (`Surface.foul_wall_bounce`); `FOUL_WALL_KIND` :2321, :2381; `DUGOUT`/`under_roof` :2323; `SIDE_WALL_H` :2340 (kind side only); `behind`/`DUGOUT_LIP_D` :2365 (OUT_LIP only); `STANDS_AISLE_D` :2379 (OUT_AISLE only). Same as plan-9 (c). |
| comments that say the Count has no foul wall | `grep -n "no foul wall"` | index.html :1549 and :1870; both are rewritten (B1) |
| script blocks | `grep -n '<script id='` | `tl-physics` :392-1530, `tl-play` :1531-4116 (`ParkGeom`, `TL_PARK`, `park_of`, `PlayCount` all in tl-play), `tl-pitching` :4117 |
| line endings | `grep -c $'\r'` (count, not a measurement of CRLF) and the bytes | index.html, shoot.mjs, play-check.mjs, park-home.js: 0 CR. Every new or edited file keeps LF. |
| readers of the LEVELS TEXT (v2; review 5 finding 1) | `grep -n "LEVELS" *.mjs` and `grep -ln '{ label:' *.mjs` | text readers: `pitch-check.mjs` `countZones` :65-75 (regex :70 needs `{ label:` right after the brace, so `homeEdits`' row edit, which puts `backstopFt` first, breaks it: `PITCH: FAIL P3 P4` on review 5's merge); the harness `park-preview-build.mjs`/`park-shoot.mjs` (deleted at L2). `strategy-cases.mjs`' `{ label:` hits are its own case rows, not LEVELS. `shoot.mjs` reads `proof.LEVELS` live in the page (:245, :290, :562-577, :703-708, :1223-1232), not the text. After B1: one text reader, `tl-blocks.mjs` `pageLevels`, called by pitch-check, play-check, backstop-check. |
| `field` comment in `simulate()` | `grep -n 'field\` = {baseFt' index.html` | :4024, the text is `` // `field` = {baseFt, wallFt, fenceH, tlSpots}: `tlSpots` true keeps ... `` (with backticks) |
| T22's grep | `grep -c "covered +=" shoot.mjs` | 0 on the base (`span\|covered` has 12 unrelated hits, so it is not used) |
| the launch formula | `grep -n "launch_velocity(mph" index.html` | `Launch.launch_velocity(mph, launch_deg, spray_deg)` :1282-1287, exported as `TL.Launch`; spray 180 points straight back (+z); `Units.M_TO_FT` :499, exported as `TL.Units` (:1524; TL has no `U`) |

## Changes from plan-9 v5 (and why)
1. **No `grab()`; `pix` gains `frame()`.** The base already has one render-and-read block (`installPix`'s `lit`). The
   `home` spec needs a full-scene render with the pixels and `renderer.info.render` calls/triangles, so `lit`'s
   render-and-read lines become `pix.frame()` (render `scene` with `camera`, read the drawing buffer, return
   `{px, w, h, calls, triangles}`), and `lit` calls it. Afterwards `grep -n readPixels shoot.mjs` prints one line,
   inside `frame()` (T18 on this base).
2. **The physics checks are a node script, `backstop-check.mjs [page]`**, as SHEET-8's `pitch-check.mjs [page]` is:
   it loads the page's `tl-physics` + `tl-play` blocks through `tl-blocks.mjs`'s `loadTL`, so a mutant is a copy of
   the page passed as the argument, and builders can run it (only the lead runs `shoot.mjs`). `shoot.mjs`'s `physics`
   spec runs it after `pitch-check.mjs` (B3 item 6 adds it to that spec's script list, `shoot.mjs:193`). Only B1 (drawn = physics) and the pixel/perf rows need the browser: they are
   the `shoot.mjs` `home` spec.
3. **B6 is a lasting row (K6) against the kept page `index-v8.html`** (loaded by the same `loadTL`), not a record
   file: `artifacts/SHEET-9/probes/lead9_b6.mjs` is not run in phase 2 and its `largest()` copy has no reader (P2-2).
4. **The page's LEVELS for the node checks: ONE reader in `tl-blocks.mjs`**, `pageLevels(page)`, keyed by row key,
   returning `{label, baseFt, wallFt, backstopFt, zone: [bottom, top]}` per row (each field has a reader: `zone`
   pitch-check, `backstopFt` play-check and backstop-check, `label`/`baseFt`/`wallFt` backstop-check; no `tlSpots`).
   It throws on a row lacking a field or on fewer than four rows. Its readers: `pitch-check.mjs`'s `countZones`
   (rewritten onto it: its own regex goes; a throw becomes P3/P4's `[FAIL]` detail), `play-check.mjs` (its rows'
   `backstopFt`, matched by label) and `backstop-check.mjs` (all its levels). Beside it, `pageNumber(page, name)` reads
   one top-level `const <name> = <number>;` line (backstop-check's `fenceH` = the page's `FENCE_H`, 3.0).
   `tl-blocks.mjs` is already "the one place the ports' sources are read". The three files' finished text is the lead's
   dry run (`build-9/B1-files/`, below), handed to B1 as files.
5. **`shoot.mjs` serves `process.env.PAGE || 'index.html'`** (the file the server and the plain specs load, and R14's
   text), so a browser mutant is a copy of the page elsewhere and `index.html` is never edited for a mutant.
6. **`park-home.js` STAYS (v2; v1 deleted it).** It is Astra's deliverable (team rule: never delete what the team did
   not create) and the file Astra's later look rounds write. So it is the SOURCE and `index.html` holds a verbatim
   copy that a check keeps in step: K8 fails when the page's `parkHome` function differs by one byte from
   `park-home.js` lines 4-428 (from `function parkHome(kit) {` to the first following line `}`), so the two cannot
   drift silently. Logged in OVERNIGHT-CALLS (phase-2 section). Astra's prompt (`astra-prompt-9-1.md`) and
   `park-astra/`'s shots, `numbers.json`, `geometry.json`, `views.json` stay as the phase-1 record.
7. **H3 (camera clearance), H4 (plate seen), `patchSame`, `fit`, `homeEffect`, `geometry` are not moved** (P2-1: no
   phase-2 reader; the sheet's Proof asks none of them, and phase 1 showed them on this same model).

## P2-1 to P2-4, settled
- **P2-1.** What moves from `park-shoot.mjs` into `shoot.mjs`, each with its phase-2 reader:
  | Moved | Reader in shoot.mjs |
  |---|---|
  | the view list (`views()`: A/B/Look per level, `home-backstop-<level>`, `home-stands`, `home-press-box`, `home-night`, with `fromCenterField`/`CF_BACK` and the placed cameras' numbers) as `HOME_VIEWS` | the `home` spec's loop |
  | `setView`'s level + preset + placed-camera body, as `homeView(spec)` | the `home` spec (perf, pixels, shots) |
  | `forEachPart`, `corners`, `boxesIn` (inside one page function `backstopFace`) | the `home` spec's B1 row |
  | `grab()` -> `pix.frame()` (change 1) | `pix.lit`, `homeView` |
  | `LIMIT`'s perf numbers and `face`/`onGround`/`coverage` as `HOME_LIMIT` | the `home` spec's rows |
  Not moved (no reader): `homeEffect`, `fit`, `geometry`, `clearance`, `hash`, `checks`'s H1-H4/patchSame,
  `setView`'s `P.home`/`P.overlay` guards, `views.json` extras, `lookcf/lookfirst/looklow/backstop/side` views.
  B1's face, width and coverage come from ONE function, `backstopFace(halfWidth)`, the only span-merge left once
  `park-shoot.mjs` is deleted (T22).
- **P2-2.** Settled by change 3.
- **P2-3.** `shoot.mjs` gets `const PHONE=[390,844,2], DESKTOP=[1280,900,1];` next to `changeSize`; the main loop's
  `changeSize(...(desktop?[1280,900,1]:[390,844,2]))` and the `home` spec read them. (The other literal sizes in
  `shoot.mjs` - 390x844 in swing-rig, the batter list - are SHEET-7's and stay; listed for the backlog.)
- **P2-4.** B1's padding test bounds the ground on both sides: `Math.abs(b.min.y) <= HOME_LIMIT.onGround`.

## Steps and who does them
| Step | Who | Files written | Runs |
|---|---|---|---|
| 0 | lead | index-v8.html, shots-v8/, artifacts/SHEET-9/p2/* | done (above) |
| B1 | builder, `build-9/sheet-B1.md` | index.html, tl-blocks.mjs, pitch-check.mjs, play-check.mjs (the last three copied from the lead's dry-run files in `build-9/B1-files/` after a base-md5 check), shoot.mjs (follow block :289-291 and the `proof` string only) | node physics-check / play-check / pitch-check, greps |
| B2 | builder, `build-9/sheet-B2.md`, after B1 | backstop-check.mjs (new), `.proof-9/mut/<id>/index.html`, build-9/B2-* | node backstop-check.mjs on the page and on 9 node mutants |
| B3 | builder, `build-9/sheet-B3.md`, after B1, beside B2 | shoot.mjs | `node --check shoot.mjs` only (it never runs shoot.mjs) |
| L1 | lead | - | `node shoot.mjs home`; then the browser mutants with `PAGE=` (M1, M4, M6, M11, M12); then, LAST, the full suite (so the delivered `shots/` are the merged page's, never a mutant's); fixes to B3's code by Edit or a fix sheet |
| L2 | lead | deletes the harness; OVERNIGHT-CALLS; report | opens every new shot |
B2 and B3 write different files; B1 ends before either starts. No builder runs `shoot.mjs`. The sheets
(`build-9/sheet-B1.md`, `sheet-B2.md`, `sheet-B3.md`) carry the exact edits and are part of this review.
If the full suite after the merge moves a baseline count, the lead runs the same suite on a copy of the merged page
with the wall switched off (`FOUL_WALL: []`, `foul_crossing` null, `in_field` without the strip) to show the wall is
the cause, and lists each moved line; a move not explained that way is a STOP for the orchestrator.

## MUST-PLAN 2 - the merge (drawing)
The drawing half is `park-preview-build.mjs`'s `homeEdits()` exactly as reviewed in phase 1, applied ONCE to
`index.html` by B1 through a one-time script `build-9/apply-draw.mjs` (it appends `export { homeEdits, apply }` to a
copy of `park-preview-build.mjs` in `build-9/`, imports it, applies `homeEdits(park-home.js)` to `index.html` and
writes it; deleted with the harness at L2; its log keeps the before/after md5s). The 17 edits:
1. each `LEVELS` row gains `backstopFt` (Youth 25, 13U/HS/MLB 60) with the source comment - the one table;
2. tl-play: `const BACKSTOP` (halfWidth from `PARK_JSON.foul_wall`'s backstop edge, `wallH = side_wall_h`,
   `netH = net_h`) just before `park_of`; `PlayCount.BACKSTOP` hands it to the drawing;
3. `STAND_STEP` and `crowd(rand)` (moved verbatim out of `bleachers()`), which `bleachers()` now calls;
   `lampGlow`/`lampFlare` moved out of the light towers to module level;
4. `park-home.js` pasted verbatim before the noise-tile block, then `const home=parkHome({...}); sky.add(home);`
   (built once at load);
5. `selectLevel()` moves it: `home.position.z=L.backstopFt*FT;` (sky sits at the plate's back point, `sky.position.z=
   PLATE_DEPTH`, so the group's z is the backstop distance); nothing is rebuilt on a level change;
6. batching is Astra's: three `steelwork(...).finish()` batches, one `crowd` mesh, the net, the pane atlas.
After the apply, B1 makes two text edits to the pasted block: the header line `// ---- Behind home plate (SHEET-9):
park-home.js by Astra, verbatim. ----` names the source and its check (`Astra's park-home.js (round 1), verbatim;
backstop-check's K8 keeps it equal`; no md5 typed), and the BACKSTOP block reads `WALL_KIND.BACKSTOP` instead of `TL_PARK.BACKSTOP` (MUST-PLAN 3 (a)). The
`parkHome` function's text is not touched (K7 below and the md5 check: the text from `function parkHome(kit) {` to its
closing `}` line equals `park-home.js` lines 4-428 byte for byte - B1 prints both md5s; K8 keeps it so).

## MUST-PLAN 3 - the backstop in the physics park (B1; bodies verbatim where stated)
(a) `const WALL_KIND = Object.freeze({ SIDE: "side", BACKSTOP: "backstop", DUGOUT: "dugout" });` just above
`const ParkGeom = {` (tl-play). TL_PARK's three literals (:1769-1771) become `...WALL_KIND,`. The Count's park spreads
it too.
(b) `ParkGeom.out_normal(wall, k)` = TL_PARK's `out_normal` body with `foul_wall` -> `wall`; `ParkGeom.foul_crossing(wall,
a, b)` = TL_PARK's `foul_crossing` body verbatim with `foul_wall` -> `wall` and `park.out_normal(k)` ->
`ParkGeom.out_normal(wall, k)`. TL_PARK's two members become one-line calls with `foul_wall`; its `behind` keeps calling
`park.out_normal`. The comments (park.gd citations) move with the bodies.
(c) `park_of(field)` (inside tl-play, where `U` is the block's own alias of `Units`): first `const D =
field.backstopFt / U.M_TO_FT;` then `if (!(D > 0)) throw new Error("park_of:
field.backstopFt must be a positive number of feet, got " + field.backstopFt);`, then `const wall = [new
Vec2(BACKSTOP.halfWidth, D), new Vec2(-BACKSTOP.halfWidth, D)];` (TL's backstop edge 4->5 runs +x to -x the same way;
its inward normal is (0, -1), toward home). New members: `...WALL_KIND`, `NET_H: BACKSTOP.netH`, `FOUL_WALL: wall`
(replacing `[]`), `FOUL_WALL_KIND: [WALL_KIND.BACKSTOP]`, `out_normal(k) { return ParkGeom.out_normal(wall, k); }`,
`foul_crossing(a, b) { return ParkGeom.foul_crossing(wall, a, b); }` (replacing `foul_crossing() { return null; }`).
No `behind`, `DUGOUT_*`, `STANDS_AISLE_D`, `SIDE_WALL_H`, `under_roof` (readers listed in P2-5: none reached for kind
backstop). `simulate()`'s doc comment (:4024) gains `backstopFt`; the comments at :1549 and :1870 say "one foul-wall
edge, the backstop, `backstopFt` behind the plate's back point" instead of "no foul wall".
(d) `const behind_backstop = (p) => Math.abs(p.x) < BACKSTOP.halfWidth && p.y > D;` (open: its edges are field).
`in_field(p)` = today's rule `&& !behind_backstop(p)`. `nearest_in_field(p)`: in the field -> `p`; in the strip -> the
nearer of the front point `new Vec2(p.x, D)` and the side point `new Vec2(p.x >= 0 ? BACKSTOP.halfWidth :
-BACKSTOP.halfWidth, p.y)`, the front point on a tie (`<=` on squared distances); otherwise today's fence/foul-line
rule unchanged. `FieldClamp.feet`/`pull` call it unchanged.
(e) `Ball._foul_wall`, `_top`, `_boundary_dead` unchanged: a crossing below `NET_H` rebounds
(`Surface.foul_wall_bounce`, the wall event at `D - (Bat.BALL_R + Surface.BALL_CLEAR)`); above it `OUT_NET`, and
`_boundary_dead` ends the ball `out_of_play` while it is in the strip. Limits, stated: a ball over the net that drifts
out past the strip's side is back in the field and live; a ball that enters the strip from its side (only a curving
ball can: a straight path from home outside the strip at z = D stays outside it) is live in the strip and a fielder is
clamped to the strip's edge. Both end with stage 2's side walls; K4 prints the first count.
(f) Callers: `playField(level)` returns `{..., backstopFt: level.backstopFt}` (the page's simulate and the follow
camera); `shoot.mjs`'s wall-hold block (:291) passes `backstopFt:L.backstopFt`; `play-check.mjs`'s rows gain
`backstopFt` from `pageLevels()` by label, and it prints the four values it read. Its table must not move: the diff of
`play-check.mjs`'s output before/after, without the `sample():` timing line, is empty (none of its seven balls goes
behind home).

## The checks
### `backstop-check.mjs [page]` (B2; node; `[PASS]`/`[FAIL]` per row through `tl-blocks.mjs`'s `checker`; exit 1 on any FAIL)
Fields: the page's `LEVELS` through `pageLevels(page)` -> each row's `{label, baseFt, wallFt, backstopFt}`, with
`fenceH = pageNumber(page, "FENCE_H")` (3.0); `park = park_of({baseFt, wallFt, fenceH, backstopFt})`;
`D = park.FOUL_WALL[0].y` (K0 checks it against `backstopFt / TL.Units.M_TO_FT`); `hw` = half the length of
`PARK_JSON.foul_wall`'s backstop edge computed in the check from `PlayCount.DATA.park` (never `BACKSTOP`). Launches:
`Ball.fly(Ball.start(new Vec3(0, 1, 0), TL.Launch.launch_velocity(mph, up, spray), Vec3.ZERO), TL.Air.still(), null,
park)`, the page's own launch formula (spray in deg from center field, 180 straight back). Speeds in mph.
| Row | What | Pass |
|---|---|---|
| K0 | every level read from the page (`pageLevels`, a throw caught and printed as this row's FAIL), printed with D | four rows, each `backstopFt` > 0, and `abs(D - backstopFt / TL.Units.M_TO_FT) <= 1e-9` |
| K1 (B2) | per level, 30 deg up, spray 180: mph from 10 by 0.5 up to 90 until the first `wall` event's height is in `(wallH + BALL_R, netH - BALL_R)`; prints the mph and height (none up to 90 is a FAIL) | exactly one `wall` event; its z = `D - (BALL_R + BALL_CLEAR)` within 1e-6; the last event `stopped` with z < D |
| K2 (B3) | per level, 60 deg up, spray 180: mph stepped as K1 until the crossing height (y at z = D, linear between the last state with z <= D and the first with z > D) > `netH + BALL_R`; printed | last event `out_of_play`, the last state's `out_mode` `Ball.OUT_NET`, its z > D, abs(x) < hw |
| K3 (B4) | 13U `nearest_in_field`: `(0, D+1)` -> `(0, D)`; `(hw-.192, D+5)` -> `(hw, D+5)`; `(hw-.192, D+.1)` -> `(hw-.192, D)`; tie `(hw-.5, D+.5)` -> `(hw-.5, D)`; `in_field((hw, D+5))` true, `in_field((0, D+1))` false | each within 1e-9 |
| K4 (B5) | every level: 20-90 mph step 10, angles 20-80 step 10, sprays 140-220 step 10 (504 flights a level) | count of balls whose LAST event is not `out_of_play` and that rest in the strip = 0; precondition: at least one `wall` event and one net `out_of_play` in the sweep; printed: the count past the strip's side ((e)'s limit) |
Dry run (lead 2, `lead9p2b_k_mph.mjs` on the predecessor's scratch merge `lead9p2_index_proto.html`, same physics
edits as B1): Youth D 7.6200, K1 22 mph (wall y 1.295, z exactly D-(R+clear), 1 wall event, stopped at z 6.228),
K2 30 mph (crossing y 7.459, out_of_play, net, z 7.63); 13U/HS/MLB D 18.2880, K1 34.5 mph (y 1.482, stopped z 16.27),
K2 38.5 mph (y 7.535, net, z 18.31); K4: Youth 504 flights, 232 with a wall event, 237 net outs, 0 at rest in the
strip, 0 beside it; 13U/HS/MLB 90 wall, 201 net, 0 in the strip, 76 beside. K0's D error 0.
| K5 | `park_of` of the 13U field without its `backstopFt` (the `pageLevels` row `{label, baseFt, wallFt, backstopFt, zone}` minus `backstopFt`; nothing typed) | throws, message holds `backstopFt` |
| K6 (B6) | `TL_PARK.foul_crossing(a, b)` over every ordered pair of distinct points of a 13 x 13 lattice on [-80, 80]^2 (28,392 steps), the page against `index-v8.html` (same `loadTL`) | 0 steps differ (edge and t exactly); precondition >= 50 non-null on >= 5 edges |
| K7 (T10, T23) | the page's text: the `parkHome` function (from `function parkHome(kit) {` to the first line `}`) | holds none of `12.192`, `1.2192`, `7.3152`, `24.384`, and no number matching `(^|[^0-9])0?\.(34|81)([^0-9]|$)`; the page holds `const step=STAND_STEP.rise, run=STAND_STEP.run` exactly once and `step=.34, run=.81` 0 times |
| K8 (v2, change 6) | the page's `parkHome` function against `park-home.js`'s (both cut by ONE helper `parkHomeText`, shared with K7: `function parkHome(kit) {` to the first following line `}`; `park-home.js` beside the script) | byte-equal; detail prints both md5s and line counts, and the first differing line on a FAIL |
K3's points are written from `hw` and `D`: `hw - .5` and `D + .5` are exact in binary (12.192 and 18.288 lie in [8, 32),
where adding or taking .5 is exact), so the tie is a real tie. `(hw - .192, D + 5)`: front 5 vs side .192 -> side;
`(hw - .192, D + .1)`: front .1 vs side .192 -> front.

### `shoot.mjs` `home` spec (B3; the lead runs it; `[PASS]`/`[FAIL]` rows through `printRows`, throws at the end if any failed)
Views (`HOME_VIEWS`, moved from `park-shoot.mjs` `views()`, plate frame, `w.bz = backstopFt*FT`, `w.wall = wallFt*FT`):
`A-<lv>`, `B-<lv>`, `home-look-<lv>` for the four levels, phone; `home-backstop-<lv>` phone fov 34 from center field
(`[0, 9, -.78 w.wall]` -> `[0, 7, w.bz + 12]`); `home-stands` 13U desktop fov 30 (`[0, 9, -.78 w.wall]` -> `[0, 8, w.bz
+ 12]`); `home-press-box` 13U desktop fov 34 (`[10, 14, -14]` -> `[0, 14, w.bz + 22]`); `home-night` MLB desktop fov 40
(`[-30, 3, -45]` -> `[0, 12, w.bz + 14]`).
| Row | What | Pass |
|---|---|---|
| H-B1 (B1) | per level: `backstopFace(hw)` on `home`'s child `backstop` in the plate frame: faceZ (least z of its parts), width (x extent), faceCoverage (share of `[-hw, hw]` covered by parts with `abs(min.z - faceZ) <= .01` and `abs(min.y) <= .05`); `hw` from `PARK_JSON`'s backstop edge (`TL.PlayCount.DATA.park`) | `abs(faceZ - L.backstopFt*FT) <= .01`, `abs(faceZ - park_of(playField(L)).FOUL_WALL[0].y) <= .01`, `abs(width - 2 hw) <= .01`, faceCoverage >= .99 |
| H-perf | every view: one render with `home.visible=false` and one with it shown, `pix.frame()`'s calls/triangles; prints before -> after | added <= 8 calls and <= 40,000 triangles; in A/B views <= 3 and <= 3,000 |
| H-AB | every A/B view (8): pixels that differ between the hidden and the shown render | 0 |
| H-v8 | FIRST in the spec, before any other view: the five plain A/B shots (`A-13u B-13u A-mlb B-mlb A-youth`, the order the standalone reference run used), each taken with the plain specs' own code (`presetShot(name)`, extracted from the main loop: `changeSize(...PHONE)`, a fresh `go(url)`, `shot(name)`), compared with `shots-v8/<name>.png` | 0 differing pixels (both PNGs drawn to one canvas in the page as data URLs, `getImageData`, RGB compared); a FAIL prints the count and the box |
Shots (`shot(name)` right after `homeView` set the view; no render loop runs while the page is idle, because
`selectCamera` sets the camera synchronously, index.html:6632-6649): `home-backstop-<lv>` (4), `home-stands`,
`home-press-box`, `home-night`, `home-look-<lv>` (4, the Look-around default view).
**Where `home` runs (v2, review 5 finding 2).** The default spec list gains `home` FIRST, before `physics`. So in the
full suite H-v8 is the first browser work in a fresh Chrome, as in the run that made the reference (`shots-v8`'s five
A/B shots are the standalone `node shoot.mjs A-13u B-13u A-mlb B-mlb A-youth` output, `p2/det/r1`, where A-13u was the
first shot of a fresh Chrome; `r2` repeated it at 0 px). Measured on the base: as the third spec of the full run A-13u
came out 3 px off (max delta 1), as the first 0. The H-v8 that counts is the one in L1's full suite and in `node
shoot.mjs home`, both with `home` first. The plain specs `A-13u` ... later in the same full run still write their own
shots (the delivered `shots/` files), and those are not graded against `shots-v8`.

## MUST-PLAN 4 - performance
Base (phase 1, `artifacts/SHEET-9/run-stub-3.txt`, phone): A 49-50 calls / 77,264-80,792 triangles; B 61-62 /
99,308-99,560; Look 63-65 / 103,088-103,112; center field 47-49 / 72,848-76,388. Phase 1 measured Astra's stand adding
at most 8 calls and 10,112 triangles, 0 in A/B. Bound (unchanged, stated before building): at most 8 calls and 40,000
triangles in any view, at most 3 and 3,000 in every A and B view. "Before" is the same page with `home.visible=false`
(phase 1's `patchSame` showed the hidden group gives the base page's pixels in 27 of 27 views); H-perf prints both.

## MUST-PLAN 5 - every requirement, its check, the mutant that fails it
| Requirement | Check | Mutant (expected `[FAIL]` row) |
|---|---|---|
| distance per level from one table; drawn = physics within 1 cm | H-B1 | M1, M4, M6 |
| a ball reaching it stops | K1 | M2, M3 |
| over the net is out of play | K2 | M5 |
| no fielder or live ball in the strip | K3, K4 | M7, M8, M5 |
| every `park_of` caller passes the distance | K5; play-check diff empty; the follow spec passes | M9 |
| TL's park unchanged by the move into `ParkGeom` | K6; physics-check's 725 | M10 |
| play-check reads the page's distances | K0 + play-check prints them | M14 |
| rows use the page's step; no retyped backstop size | K7 | M13 |
| the page's stand is Astra's `park-home.js`, byte for byte (change 6) | K8 | M13 |
| pitch-check still reads the zones after the row edit (review 5 finding 1) | pitch-check P3/P4 (`PITCH: PASS 10`) | M14 (P3, P4 FAIL with pageLevels' message; dry run: `[FAIL] P3 ... pageLevels found [pageLevels: LEVELS row youth has no backstopFt]`) |
| A/B unchanged (call 6) | H-v8, H-AB | M11 |
| perf bound | H-perf | M12 |
| existing suites unchanged | full `node shoot.mjs`: physics 725/725, CONTACT 72/72, PLAY 85, PITCH 10, strategy 40/0, swing-rig 78/0, check/swing/follow/owner/hit/test/B-13u PASS, 0 console errors | - |
| `file://` works | the plain specs load `index.html` by `file://` (main loop) | - |
Mutants (each a copy of the page with one exact-text edit; node ones by B2 with `node backstop-check.mjs <copy>`,
browser ones by the lead with `PAGE=<copy> node shoot.mjs home`; KILLED only by a `[FAIL]` line of the named row):
| Id | Edit | Expected |
|---|---|---|
| M1 | `playField`: `backstopFt: level.backstopFt` -> `backstopFt: level === LEVELS.youth ? 60 : level.backstopFt` | H-B1 youth (physics 18.288 vs drawn 7.62) |
| M2 | Count `foul_crossing(a, b) { return ParkGeom.foul_crossing(wall, a, b); }` -> `{ return null; }` | K1 (no wall event up to 90 mph; dry run: K1 null at every level, K4 0 wall events) |
| M3 | Count `NET_H: BACKSTOP.netH` -> `NET_H: BACKSTOP.wallH` | K1 (no speed puts a wall event in the window; dry run: K1 null at every level) |
| M4 | `home.position.z=L.backstopFt*FT;` -> `home.position.z=L.backstopFt*FT+.05;` | H-B1 every level |
| M5 | `in_field` without `&& !behind_backstop(p)` | K2, K4 (dry run: K2 ends `stopped` at z 17.21 / 26.29; K4 95 (Youth) and 77 balls at rest in the strip) |
| M6 | BACKSTOP `halfWidth: Math.hypot(...) / 2.0` -> `halfWidth: 12.0` | H-B1 width (24.0 vs 24.384) |
| M7 | the strip rule always returns the front point | K3 `(hw-.192, D+5)` |
| M8 | the strip rule always returns the side point | K3 `(0, D+1)` |
| M9 | `park_of` without the throw | K5 |
| M10 | `ParkGeom.foul_crossing`: `t < best.t` -> `t > best.t` | K6 |
| M11 | `home.position.z=L.backstopFt*FT;` -> `home.position.z=-L.backstopFt*FT;` | H-AB and H-v8 (and H-B1) |
| M12 | after `sky.add(home);`: `for(let i=0;i<20;i++) mesh(home,new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),0,5,10+i);` | H-perf (added > 8 calls) |
| M13 | in `parkHome`: `const {rise, run} = STAND_STEP;` -> `const {run} = STAND_STEP, rise = .34;` | K7 and K8 |
| M14 | the Youth `LEVELS` row without `backstopFt: 25, ` | K0 (it catches `pageLevels`' throw and prints `[FAIL] K0` with the message); B2 also runs `node pitch-check.mjs <copy>` on it: P3 and P4 `[FAIL]` |
(M12's `mesh(parent, geo, mat, x, y, z)` signature is checked by B3/B2 against the page before the run; M13 is a mutant
of the merged block only, never of Astra's file.)

## L2 - what is deleted, what stays
Deleted (full paths, after the full suite passes): `park-shoot.mjs`, `park-preview-build.mjs`,
`park-home-preview.html`, `park-astra/base-index.html`, `park-astra/base-preview.html`, `build-9/apply-draw.mjs` and
its `build-9/park-preview-build.mjs` copy (`ls -d .headless*` prints nothing at 15:35Z, so no folder of that kind). Kept: `park-home.js`
(change 6, K8's source), `park-astra/*.png`, `park-astra/*.json`, `park-astra/stub-shots/`, `astra-prompt-9-1.md`,
`run-9-1/`, every `artifacts/SHEET-9/` record. `index-v8.html`, `shots-v8/` stay (the sheet's copies). The deletion of
`park-home-preview.html` (Astra's phase-1 preview page, which the harness built) is reported as a call the orchestrator
may reverse.

## Test plan (rows; T-ids from plan-review-4's TEST PLAN where they carry)
T1/T2 = H-B1; T3 = K1; T4 = K2; T5 = K5 + play-check diff; T6/T16 = K3; T7 = H-v8 + H-AB; T9 = H-perf; T10/T23 = K7;
T11 = K4; T13 = K6; T14 = K0 + play-check's printed values; T15 = the full suite; T17 = the shots opened by the lead;
T18 = `grep -n readPixels shoot.mjs` one line inside `frame()`; T19 = `grep -c parkPreview shoot.mjs` 0 and `proof`
gains the five members; T22 = `grep -c "covered +=" shoot.mjs` = 1 (0 on the base), that line inside `backstopFace`;
T24 = one launch formula and no dead field: `grep -c "Math.sin\|Math.cos" backstop-check.mjs` = 0 and `grep -c tlSpots
tl-blocks.mjs` = 0; T25 = K8; T26 = pitch-check P3/P4 on the merge (`PITCH: PASS 10`) and on M14 (FAIL).
T8 (H3/H4), T12 (H1/H2), T20, T21 are phase-1 rows, passed there and not carried (change 7).

## v3 build notes (L1/L2, what the build changed against the text above)
1. **H-v8's pass rule.** The reviewed rule was "0 differing pixels". L1's first `node shoot.mjs home`
   (`artifacts/SHEET-9/p2/L1-home-1.txt`) gave A-13u 2 px, A-mlb 1 px, A-youth 3 px, and the next launch gave 0 px.
   Lead 2 added a retake inside the run (`HOME_LIMIT.v8Takes`, up to 3 takes, pass on one 0 px take). Lead 3
   found that this does not help. In mutant M4's run (`L1-mut-M4.txt`), all 3 takes gave the same 2/1/3 px with the
   same boxes as run 1, so the state belongs to the Chrome launch, not to the take. Those pixels are 1 off in ONE
   channel, on the outfield fence's COUNT sign (`p2/v8-probe/crops/`, PNGs in `p2/v8-probe/merged-M4/`). The base
   page's own full run had the same class: `p2/base-rerun-vs-v8.txt` shows A-13u 3 px, max delta 1, a box that
   includes x 727 y 586, one of the variant pixels. Four fresh launches of H-v8 on `index-v8.html`
   (`build-9/L1-v8-probe.sh`, `p2/v8-probe/base-run1..4.txt`) were 0 px, while 2 of 4 launches of the merged page
   were not. So the merged page meets the rounding more often, but the pixels are the base's fence, not the stand:
   H-AB is 0 px in the same launches. The new rule: `v8Takes` and the retake loop are deleted. `pixelDiff` also
   returns `maxDelta`, and H-v8 passes at most `HOME_LIMIT.v8Pixels` (8) px with `maxDelta <= HOME_LIMIT.v8Delta`
   (1). Each row prints its px, max delta and box. The stand is still held to 0 px by H-AB. M11 still fails H-v8 by
   566k-705k px (delta up to 225). Logged in OVERNIGHT-CALLS, phase-2 section.
2. **`row()` folded into `tl-blocks.mjs` `checker()`.** B2's `backstop-check.mjs` had its own copy of pitch-check's
   `row()`. The lead moved it into `checker()` (`tl-blocks.mjs`), which both checks now call (`const { row, passed,
   failures } = checker();`). The pre-fold copies are in `artifacts/SHEET-9/p2/pre-rowfold/`. After the fold: PITCH 10,
   BACKSTOP 24, PLAY 85, PHYSICS 725/725, CONTACT 72/72, and all 11 node mutant/row pairs still `[FAIL]`.
3. **`backstopFace(hw)` in "The checks" and P2-1 is stale text.** The code is `backstopFace(limit)` (`HOME_LIMIT`,
   for `face` and `onGround`), and it computes `hw` itself from `PARK_JSON`'s backstop edge, as H-B1's row says.
