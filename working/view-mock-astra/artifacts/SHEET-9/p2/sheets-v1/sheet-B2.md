# Sheet B2 (SHEET-9 phase 2): `backstop-check.mjs`, the backstop's physics checks, and their node mutants

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/`. Plan: `J/plan-9-p2.md`, section "The checks" ->
"`backstop-check.mjs [page]`" is the spec (rows K0-K7, their pass rules, the launch frame); MUST-PLAN 3 says what the
page does. Starts after B1 (index.html already merged; read `J/build-9/B1-progress.txt`). You are a `builder`.
Progress log: `J/build-9/B2-progress.txt` (a line with `date -u` per step). Write `J/build-9/B2.done` LAST.

## Rules
- Write ONLY: `J/backstop-check.mjs` (new), `J/.proof-9/mut/<id>/index.html` (mutant copies), `J/build-9/B2-*`.
- NEVER edit `J/index.html` (a mutant is a COPY of it with one exact-text edit; check the copy's md5 differs and the
  original's md5 is unchanged after each mutant). NEVER run `shoot.mjs` or Chrome. Never commit/stage/checkout/
  restore/stash. Never type `python -`. LF line endings.
- An expected result that does not happen: STOP and report the lines printed; never loosen a pass rule.

## The script
`node backstop-check.mjs [page]` - page defaults to the index.html beside it (as `pitch-check.mjs`'s `PAGE`). Header
comment in the style of `pitch-check.mjs`: what it checks, the run line, exit 0 on PASS, 1 on any FAIL.
- Imports `checker`, `loadTL`, `pageLevels` from `./tl-blocks.mjs`. `const TL = loadTL(["tl-physics", "tl-play"], PAGE)`;
  K6's reference `loadTL(["tl-physics", "tl-play"], new URL("index-v8.html", import.meta.url))`.
- Names from the page, never retyped: `TL.Ball`, `TL.Air` (or where `Air.still` lives - grep `still()` in the page),
  `TL.Vec2`, `TL.Vec3`, `TL.Bat.BALL_R`, `TL.Surface.BALL_CLEAR`, `TL.Ball.WALL`/`STOPPED`/`OUT_OF_PLAY`/`OUT_NET`,
  `TL.PlayCount.park_of`, `TL.PlayCount.BACKSTOP` (`wallH`, `netH` only), `TL.PlayCount.DATA.park` (PARK_JSON).
  `M_TO_FT`: the page's own (`U.M_TO_FT`; find how TL exposes it, e.g. `TL.U`; if it is not reachable from `TL`,
  STOP and report). `hw` = half the length of PARK_JSON's foul-wall edge whose `foul_wall_kind` is the backstop kind
  (computed from `DATA.park.foul_wall`, never from `BACKSTOP.halfWidth`). `fenceH` 3.0 (play-check's value).
- One function per row (`k1Wall(level)`, ...), one `flyFrom(park, speed, upDeg, headingDeg)` helper (start
  `(0, 1, 0)`, velocity `speed * (cos(up) sin(h), sin(up), -cos(up) cos(h))`, spin `Vec3.ZERO`) returning the states
  and the flattened event list (read how `Ball.fly` returns states and where each state's `events` are; collect them in
  order). K1/K2/K4 all call it.
- Rows exactly as the plan's K0-K7 table. Details the table leaves to you, now fixed:
  - K1 per level (4 rows `K1 wall <label>`): step speed 5, 5.25, ... while < 40; the first speed whose FIRST `wall`
    event has `pos.y` in the open window `(wallH + BALL_R, netH - BALL_R)`; detail prints speed, that height, the
    wall event's z, the last event's kind and z.
  - K2 per level (4 rows): the crossing height = y at z = D linearly interpolated between the last state with
    z <= D and the first with z > D (state `pos`); first speed (same steps) with that height > `netH + BALL_R`; pass:
    last event `out_of_play`, the last state's `out_mode === Ball.OUT_NET`, its z > D, `Math.abs(x) < hw`.
  - K3 (13U; one row per case, 6 rows), points from `hw` and `D` as the plan writes them.
  - K4 one row per level; detail: flights, wall events, net outs, resting-in-strip count, beside-strip count.
  - K5 one row. K6 one row (detail: steps, non-null, edges with a non-null, differing steps).
  - K7 two rows: `K7 parkHome holds no retyped size or step` (the plan's regex and the four numbers, on the text from
    `function parkHome(kit) {` to the first following line `}`; detail lists each hit with its line) and
    `K7 bleachers reads STAND_STEP` (the two counts).
- End: `console.log("BACKSTOP: " + (failures.length ? "FAIL " + failures.join(", ") : "PASS " + passed()))`;
  `process.exitCode = failures.length ? 1 : 0`. Any throw is a FAIL (exit 1), never a silent pass.

## Checks
- C1 `node J/backstop-check.mjs > J/build-9/B2-run.txt`: exit 0; every row `[PASS]`; last line `BACKSTOP: PASS <n>`.
  Read EVERY line of it: K1's detail prints the measured wall z beside `D - (BALL_R + BALL_CLEAR)` computed from the
  page's own values.
- C2 mutants. For each id below: copy `J/index.html` to `J/.proof-9/mut/<id>/index.html`, apply the ONE exact-text
  edit (the old text must occur exactly once - count it first), run `node J/backstop-check.mjs J/.proof-9/mut/<id>/index.html`,
  and append one line to `J/build-9/B2-mutants.txt`: `<id> KILLED on <row>` or `<id> SURVIVED`, the exit code, the copy's
  sha256, the other rows that failed, the first `[FAIL]` line. KILLED counts only a `[FAIL]` line of the named row.
  | Id | Edit (in the copy) | Must FAIL |
  |---|---|---|
  | M2 | the Count park's `return ParkGeom.foul_crossing(wall, a, b);` -> `return null;` | K1 |
  | M3 | `NET_H: BACKSTOP.netH,` -> `NET_H: BACKSTOP.wallH,` | K1 |
  | M5 | `&& !behind_backstop(p);` -> `;` | K2 and K4 |
  | M7 | `return p.sub(front).length_squared() <= p.sub(side).length_squared() ? front : side;` -> `return front;` | K3 |
  | M8 | the same line -> `return side;` | K3 |
  | M9 | the three-line `if (!(D > 0)) { throw ... }` block removed | K5 |
  | M10 | in `ParkGeom.foul_crossing`: `if (best === null \|\| t < best.t) {` -> `... t > best.t) {` (only the ParkGeom copy exists after B1; count it) | K6 |
  | M13 | `const {rise, run} = STAND_STEP;` -> `const {run} = STAND_STEP, rise = .34;` | K7 |
  | M14 | the Youth row's `backstopFt: 25, ` removed | K0 (pageLevels throws: exit 1 with the message; count that as KILLED on K0 only if the script prints `[FAIL] K0` - so K0 must catch the throw and print it) |
- C3 `node --check J/backstop-check.mjs`; `grep -n "12\.192\|1\.2192\|7\.3152\|24\.384\|3\.28" J/backstop-check.mjs`
  prints nothing (no retyped value).

## Report
Under 40 lines: C1's summary line and the K1/K2 speed and height per level, K4's counts, K6's numbers, each mutant's
line, the md5 of backstop-check.mjs and of index.html (unchanged by you). End with LESSONS.
