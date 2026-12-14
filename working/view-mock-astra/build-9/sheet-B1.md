# Sheet B1 (SHEET-9 phase 2): merge the stand into index.html, the backstop into the physics park

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/`. Plan: `J/plan-9-p2.md` (MUST-PLAN 2 and 3 are the spec;
read them first). You are a `builder`. Progress log: `J/build-9/B1-progress.txt` (append a line, with `date -u`, after
every numbered step). Finish by writing `J/build-9/B1.done` LAST, after your report text is final.

## Rules
- Write ONLY: `J/index.html`, `J/tl-blocks.mjs`, `J/pitch-check.mjs`, `J/play-check.mjs` (those three only by step 8's
  copy), `J/shoot.mjs` (only the two places in step 7),
  `J/build-9/apply-draw.mjs`, `J/build-9/park-preview-build.mjs` (a copy, step 1), `J/build-9/B1-*`.
- NEVER run `shoot.mjs` (the lead runs it). Never run Chrome. Never commit, stage, `git checkout`, `git restore` or
  `git stash`. Never touch `anim/*.glb`, `park-home.js`, `park-preview-build.mjs` (the original), `index-v8.html`,
  `shots*/`. Never type `python -`. Keep LF line endings (every file you edit has 0 CR now).
- Do not change anything inside the pasted `function parkHome(kit) { ... }` (Astra's model; owner rule bb-1470).
- An anchor below that is not found exactly once, or a check that fails twice: STOP and report what you found.

## Steps
1. `cp J/park-preview-build.mjs J/build-9/park-preview-build.mjs`; append the line `export { homeEdits, apply };` to
   the COPY. Write `J/build-9/apply-draw.mjs`: it imports `{ homeEdits, apply }` from `./park-preview-build.mjs`, reads
   `J/index.html` and `J/park-home.js`, writes `apply(page, homeEdits(homeJs), 'p2')` back to `J/index.html`, and
   prints the md5 of the page before and after and the char counts. Note: the copy's `here` is `build-9/`, so its
   default `HOME_JS` path is wrong - pass `park-home.js`'s path explicitly by reading it in `apply-draw.mjs` (do not
   use `buildPreviews`). Run it once: `node J/build-9/apply-draw.mjs > J/build-9/B1-apply.txt`. Expected: before md5
   `87f67b61c855fd443533b1e038cf5d37`, 750,194 -> 773,634 chars, no throw (the lead's dry run applied all 17 edits).
2. Two edits to the pasted block (Edit tool, exact text):
   - `// ---- Behind home plate (SHEET-9): park-home.js by Astra, verbatim. ----` ->
     `// ---- Behind home plate (SHEET-9): Astra's park-home.js (round 1), verbatim; backstop-check's K8 keeps it equal. ----`
   - in the `const BACKSTOP = (function () {` block: `PARK_JSON.foul_wall_kind.indexOf(TL_PARK.BACKSTOP)` ->
     `PARK_JSON.foul_wall_kind.indexOf(WALL_KIND.BACKSTOP)`.
   Then check Astra's text is intact: the lines from `function parkHome(kit) {` to the first following line that is
   exactly `}` must equal `park-home.js` lines 4-428 byte for byte; print both md5s into `B1-progress.txt`.
3. (a) Just above `\tconst ParkGeom = {` (tl-play), add, tab-indented like its neighbours:
   ```
   	// The foul-wall edge kinds (park.json's `foul_wall_kind`): TL's park and the Count's spread them.
   	const WALL_KIND = Object.freeze({ SIDE: "side", BACKSTOP: "backstop", DUGOUT: "dugout" });
   ```
   In `TL_PARK`, the three lines `SIDE: "side",` `BACKSTOP: "backstop",` `DUGOUT: "dugout",` become one line
   `...WALL_KIND,`.
4. (b) Add two members at the END of `ParkGeom` (after `nearest_on`), bodies taken VERBATIM from TL_PARK's
   `out_normal` and `foul_crossing` (their comments too), with exactly these renames: `foul_wall` -> `wall`, and in
   `foul_crossing` `park.out_normal(k)` -> `ParkGeom.out_normal(wall, k)`:
   - `out_normal(wall, k)` - "Foul-wall edge k's normal out of the field (park.gd:274-276)."
   - `foul_crossing(wall, a, b)` - "The foul-wall edge step a->b crosses OUTWARD, {edge, t}, or null (park.gd:319-340)."
   Replace TL_PARK's two members by:
   ```
   			// Foul-wall edge k's normal out of the field (ParkGeom.out_normal).
   			out_normal(k) {
   				return ParkGeom.out_normal(foul_wall, k);
   			},
   ```
   and
   ```
   			// The foul-wall edge step a->b crosses OUTWARD, {edge, t}, or null (ParkGeom.foul_crossing).
   			foul_crossing(a, b) {
   				return ParkGeom.foul_crossing(foul_wall, a, b);
   			},
   ```
   TL_PARK's `behind` is unchanged (it still calls `park.out_normal(k)`).
5. (c)-(d) `park_of(field)`:
   - Its first line `const R = field.wallFt / U.M_TO_FT;` becomes these five lines:
     ```
     		const D = field.backstopFt / U.M_TO_FT;
     		if (!(D > 0)) {
     			throw new Error("park_of: field.backstopFt must be a positive number of feet, got " + field.backstopFt);
     		}
     		const R = field.wallFt / U.M_TO_FT;
     ```
     (keep `const s = field.baseFt / TL_BASE_FT;` and the rest after `R`.)
   - After `const in_fan = ...;` add:
     ```
     		// The backstop: one foul-wall edge, kind backstop, D behind the plate's back point (+x to -x, as TL's edge 4->5),
     		// and the strip behind it, as wide as it, which is out of the field (the stand behind home stands there).
     		const wall = [new Vec2(BACKSTOP.halfWidth, D), new Vec2(-BACKSTOP.halfWidth, D)];
     		const behind_backstop = (p) => Math.abs(p.x) < BACKSTOP.halfWidth && p.y > D;
     ```
   - In the `park` object: `CAP_DEPTH: Park.CAP_DEPTH,` occurs twice in the page (TL_PARK's and this one); use the two
     lines `FENCE_H: field.fenceH,` + `CAP_DEPTH: Park.CAP_DEPTH,` (that pair occurs once) as the anchor, and after
     them add `...WALL_KIND,` and `NET_H: BACKSTOP.netH,`;
     `FOUL_WALL: [],` -> `FOUL_WALL: wall,` followed by `FOUL_WALL_KIND: [WALL_KIND.BACKSTOP],`.
   - `in_field(p)`: `return !(in_fan(g) && Field.ground_distance(g) > R);` ->
     `return !(in_fan(g) && Field.ground_distance(g) > R) && !behind_backstop(p);` and its one comment line becomes
     these two (three tabs each, as the line they replace):
     ```
     			// The field of play: everything but beyond the fence (which stands only between the foul lines) and the
     			// strip behind the backstop.
     ```
   - `nearest_in_field(p)`: after the `if (park.in_field(p)) { return p; }` block insert:
     ```
     				// In the strip: the nearer of its front (the backstop line) and its side, the front on a tie.
     				if (behind_backstop(p)) {
     					const front = new Vec2(p.x, D);
     					const side = new Vec2(p.x >= 0.0 ? BACKSTOP.halfWidth : -BACKSTOP.halfWidth, p.y);
     					return p.sub(front).length_squared() <= p.sub(side).length_squared() ? front : side;
     				}
     ```
     and its one comment line becomes these two (three tabs each):
     ```
     			// `p` on the field; else the strip's nearer edge; else the nearer of the fence (radially) and the foul line
     			// past the fence's end.
     ```
   - `foul_crossing() { return null; },` (three lines) ->
     ```
     			out_normal(k) {
     				return ParkGeom.out_normal(wall, k);
     			},
     			foul_crossing(a, b) {
     				return ParkGeom.foul_crossing(wall, a, b);
     			},
     ```
   - Comments, three exact-text replacements (each old text occurs once; tabs as in the file):
     (i) the park_of header's last three lines
     ```
     	// high; no foul wall, no poles. Its surfaces: TL's infield polygons scaled by baseFt / TL's 90, TL's 15 ft warning
     	// track inside the fence, grass everywhere else (TL's fallback, surface.gd:228-236). `CAP_DEPTH` is TL's (only
     	// `Launch.clears_fence` reads it; the play never does). ----
     ```
     become
     ```
     	// high; one foul-wall edge, the backstop (`backstopFt` behind the plate's back point, PARK_JSON's 80 ft wide, its
     	// net's height), no poles. Its surfaces: TL's infield polygons scaled by baseFt / TL's 90, TL's 15 ft warning
     	// track inside the fence, grass everywhere else (TL's fallback, surface.gd:228-236). `CAP_DEPTH` is TL's (only
     	// `Launch.clears_fence` reads it; the play never does). ----
     ```
     (ii) the two lines (no indent)
     ```
     //   `wallFt` between the foul lines, `fenceH` high, no foul wall, no poles, TL's infield surfaces scaled by
     //   baseFt / TL's 90 ft and TL's 15 ft warning track inside the Count's fence (sub-sheet 5b, "The level's field").
     ```
     become
     ```
     //   `wallFt` between the foul lines, `fenceH` high, one foul-wall edge (the backstop, `backstopFt` back), no poles,
     //   TL's infield surfaces scaled by baseFt / TL's 90 ft and TL's 15 ft warning track inside the Count's fence
     //   (sub-sheet 5b, "The level's field").
     ```
     (iii) `simulate()`'s comment, the two lines
     ```
     	// `field` = {baseFt, wallFt, fenceH, tlSpots}: `tlSpots` true keeps TL's fielder spots (MLB). `rng` () => [0,1);
     	// `reactions` (nine, position order) and `runner_error` (s) are TL's test seams.
     ```
     become
     ```
     	// `field` = {baseFt, wallFt, fenceH, tlSpots, backstopFt}: `tlSpots` true keeps TL's fielder spots (MLB). `rng`
     	// () => [0,1); `reactions` (nine, position order) and `runner_error` (s) are TL's test seams.
     ```
     Afterwards `awk 'length > 120'` over the lines you edited prints nothing (the lead measured 119 (step 2's header), 115, 116 and 113 for
     the longest new lines, a tab counted as 1).
6. `playField(level = L)`: `return { baseFt: level.baseFt, wallFt: level.wallFt, fenceH: FENCE_H, tlSpots: level ===
   LEVELS.mlb };` -> add `, backstopFt: level.backstopFt` before ` }`.
7. `shoot.mjs`, exactly two edits:
   - the follow spec's wall-hold block: `TL.PlayCount.park_of({baseFt:L.baseFt,wallFt:L.wallFt,fenceH:3,tlSpots:false})`
     -> `TL.PlayCount.park_of({baseFt:L.baseFt,wallFt:L.wallFt,fenceH:3,tlSpots:false,backstopFt:L.backstopFt})`.
   - the `window.proof={THREE,TL,...` string: insert `home,playField,selectLevel,FT,PLATE_DEPTH,` right after
     `window.proof={THREE,TL,`.
8. **The node checks' LEVELS reader: three finished files from the lead's dry run** (plan change 4; review 5 finding
   1). They are in `J/build-9/B1-files/`. First check that each target is still the base file:
   `md5sum J/tl-blocks.mjs J/pitch-check.mjs J/play-check.mjs` must print `22d643ce479aee6a871868e6cd1ee3b9`,
   `e3ab3521ba5d805c5d8e937ff0a4559d`, `48c2bf1e6aa6f88a7ff8dfb98c037bf9` (a different md5: STOP). Then copy
   `J/build-9/B1-files/{tl-blocks,pitch-check,play-check}.mjs` over them and check the copies' md5s:
   `673eabfe83d863bb1f6a5624a2edac82` (tl-blocks), `53eed14e534fad23cc2912e820a2a8bf` (pitch-check),
   `ed0fe956192e8f29fe12164b3c16206d` (play-check). What they hold (read them; do not change them):
   - `tl-blocks.mjs`: `DEFAULT_PAGE` (the one home of "the index.html beside the checks", the default of `loadTL` and
     `pageLevels`) and `argPage()` (`process.argv[2] ?? DEFAULT_PAGE`, the page a check was given);
     `pageLevels(page)` - the ONE reader of the page's `const LEVELS = {` text, keyed by row key,
     `{label, baseFt, wallFt, backstopFt, zone: [bottom, top]}` from each row's first line (two leading spaces), a
     throw on a missing field or fewer than four rows; `pageNumber(page, name)` - one `const <name> = <number>;` line.
   - `pitch-check.mjs`: `const PAGE = argPage();`; `countZones` reads the zones through `pageLevels(PAGE)` (its own regex and the
     `readFileSync` import are gone); a throw becomes the P3/P4 detail `pageLevels found [<message>]`.
   - `play-check.mjs`: its rows gain `backstopFt` from `pageLevels()` matched by label, and it prints
     `backstopFt read from the page: Youth 25, 13U 60, HS 60, MLB 60` before the level table.

## Checks (each output saved under `J/build-9/`)
- C1 `node J/physics-check.mjs > B1-physics.txt`: exit 0; prints `PHYSICS: PASS 725/725` and `CONTACT: 72/72 passed`.
- C2 `node J/play-check.mjs > B1-play.txt`: exit 0, `PLAY: PASS 85`, the new line reads
  `backstopFt read from the page: Youth 25, 13U 60, HS 60, MLB 60`;
  `diff <(grep -v "^sample():\|^backstopFt read" J/artifacts/SHEET-9/p2/play-check-before.txt) <(grep -v "^sample():\|^backstopFt read" B1-play.txt)` prints nothing.
- C3 `node J/pitch-check.mjs > B1-pitch.txt`: exit 0, `PITCH: PASS 10` (it reads the merged rows through `pageLevels`).
- C4 a node one-off in `J/build-9/B1-c4.mjs` with `loadTL(["tl-physics","tl-play"])`: for the four `pageLevels()` rows,
  `TL.PlayCount.park_of({...row, fenceH: 3})` gives `FOUL_WALL[0].y` = `backstopFt / TL.Units.M_TO_FT` within 1e-12, and
  `park_of({baseFt: 90, wallFt: 300, fenceH: 3})` throws. Print the four D values.
- C5 greps (print each command's output into `B1-greps.txt`): `grep -c 'SIDE: "side"' J/index.html` = 1 (WALL_KIND
  only); `grep -c "\.\.\.WALL_KIND" J/index.html` = 2; `grep -c "foul_crossing() {" J/index.html` = 0;
  `grep -c "no foul wall" J/index.html` = 0; `grep -c "TL_PARK.BACKSTOP" J/index.html` = 0;
  `grep -n "home,playField,selectLevel,FT,PLATE_DEPTH" J/shoot.mjs` = 1 line; `grep -c readPixels J/shoot.mjs` = 1;
  `grep -c tlSpots J/tl-blocks.mjs` = 0; `grep -c 'label: "' J/pitch-check.mjs` = 0 (its own LEVELS regex is gone).
- C6 `node --check` on `J/shoot.mjs`, `J/play-check.mjs`, `J/pitch-check.mjs`, `J/tl-blocks.mjs`: exit 0.

## Report
Under 40 lines: each step done, C1-C6 with the lines they printed, the md5 of index.html / tl-blocks.mjs /
pitch-check.mjs / play-check.mjs / shoot.mjs at the end, anything that did not match this sheet. End with LESSONS.
