# Sheet B3 (SHEET-9 phase 2): the `home` spec in shoot.mjs (drawn = physics, perf, A/B pixels, the park shots)

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/`. Plan: `J/plan-9-p2.md` - "Changes from plan-9 v5" 1, 5;
P2-1, P2-3, P2-4; "The checks" -> "`shoot.mjs` `home` spec" (rows H-B1, H-perf, H-AB, H-v8, the views, the shots) is
the spec. Starts after B1 (which added `home,playField,selectLevel,FT,PLATE_DEPTH` to `proof` and `backstopFt` to the
follow block). Runs beside B2 (B2 writes only `backstop-check.mjs` and mutant copies). You are a `builder`. Progress
log `J/build-9/B3-progress.txt` (a line with `date -u` per step); write `J/build-9/B3.done` LAST.

Source to move from: `J/park-shoot.mjs` (the phase-1 harness, deleted later by the lead): `views()` :50-80,
`fromCenterField`/`CF_BACK` :43-46, `forEachPart`/`corners`/`boxesIn` :134-157, `setView` :194-223, `fit`'s span merge
:276-279 (the model for `backstopFace`, rewritten per P2-4), `LIMIT` :30-39. Move means: the code lands in shoot.mjs
once; nothing in shoot.mjs imports or reads park-shoot.mjs.

## Rules
- Write ONLY `J/shoot.mjs` and `J/build-9/B3-*`. NEVER run `shoot.mjs` (or Chrome): the lead runs it. Your checks
  are `node --check J/shoot.mjs` and the greps below. Never commit/stage/checkout/restore/stash; never type `python -`;
  LF endings; lines <= 120 chars in what you add (`awk 'length > 120'` on your new lines prints nothing).
- Don't change any existing spec's behavior. The edits outside the new spec are exactly items 1-4 and 6 below.

## Edits
1. **Sizes (P2-3).** After `async function changeSize(...) {...}` add
   `// The two emulated screens every spec uses: a phone (CSS px, DPR 2) and the desktop.` and
   `const PHONE=[390,844,2], DESKTOP=[1280,900,1];`. The main loop's `await changeSize(...(desktop?[1280,900,1]:[390,844,2]));`
   reads them (it moves into `presetShot`, item 3).
2. **The page file (change 5).** `const PAGE_FILE=process.env.PAGE||'index.html';` near the top (after `keptV7`) with a
   one-line comment ("the page every spec loads: index.html, or a mutant copy for the checks' own tests"). Use it in:
   `const page = new URL('index.html',import.meta.url).href;` -> `const page = pathToFileURL(resolve(PAGE_FILE)).href;`
   (add `pathToFileURL` to the `node:url` import; `resolve` is already imported; the script `chdir`s to its own folder
   first, so `index.html` resolves beside it and an absolute `E:/...` path stays itself); the server's
   `readFileSync('index.html','utf8')`; R14's `readFileSync('index.html','utf8')`. `grep -c "'index.html'" J/shoot.mjs`
   afterwards = 1 (the default) plus `keptV7`'s `index-v7.html` which is a different string.
3. **`presetShot(spec,page)`** - the loop head keeps `const desktop = spec.startsWith('desktop');` and
   `await changeSize(...(desktop?DESKTOP:PHONE));` (every branch needs the size first, as today). The line
   `const [cam,level,ball] = spec.replace('desktop-','').split('-');` and the loop's tail (`const url = ...`, `await
   go(url);`, the `camera` toggle line, `await shot(spec);`) move VERBATIM into `async function presetShot(spec,page)`
   with a one-line comment ("a plain preset shot: camera A or B, level, ball, from the spec's name"); the loop's tail
   becomes `await presetShot(spec,page);`. `presetShot` does not set the size (its caller does).
4. **`pix.frame()` (change 1).** In `installPix`, the lines from `renderer.render(scene,camera);` through
   `gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);` inside `lit` move into
   `const frame=()=>{ renderer.render(scene,camera); const gl=..., w=..., h=..., px=...; const {calls,triangles}=renderer.info.render; gl.readPixels(...); return {px,w,h,calls,triangles}; };`
   defined before `lit`; `lit` calls `const {px,w,h}=frame();` where those lines were. `window.pix={lit,frame};`.
   Update the comment above `installPix` ("for batterCheck, rig and the home spec"). Afterwards `grep -n readPixels
   J/shoot.mjs` prints exactly one line, inside `frame`.
5. **The `home` spec.** `'home'` joins the `runTests` list and the START of the default `specs` list, before
   `'physics'` (plan v2: H-v8 must be the first browser work of a fresh Chrome, as in the reference run; review 5
   finding 2), and the usage line 1; `runTests` gets `if(spec==='home') { await homeSpec(page,testPage); return; }`. New code in one block after the
   strategy section, under a header comment `// ==== home: the park behind home plate (SHEET-9) ====`:
   - `const HOME_LIMIT=Object.freeze({face:.01, onGround:.05, coverage:.99, calls:8, triangles:40000, batCalls:3,
     batTriangles:3000});` with park-shoot's comments for each.
   - `const CF_BACK=.78, fromCenterField=...` and `function homeViews(levelKeys)` = park-shoot `views()` reduced to:
     A/B/look per level (names `A-<lv>`, `B-<lv>`, `home-look-<lv>`; preset A, B, L), `home-backstop-<lv>`,
     `home-stands` (13u), `home-press-box` (13u), `home-night` (mlb), with park-shoot's numbers, sizes `PHONE`/`DESKTOP`.
     (Not `home-stands-youth`, the `lookcf/lookfirst/looklow`, `backstop-13u`, `side-13u`, `views.json`.)
   - In-page `homeView(spec)` = park-shoot `setView` with `window.parkPreview` -> `proof`, without the `P.home` /
     `P.overlay` lines, rendering through `pix.frame()`; it returns `{calls, triangles}` of that render and leaves the
     view set. (The level: `#level` select's value + `proof.selectLevel()`, as setView does.)
   - In-page `homeNumbers(isBatting)`: with the view set, `proof.home.visible=false; const a=pix.frame();
     proof.home.visible=true; const b=pix.frame();` -> `{before:{calls,triangles}, after:{calls,triangles},
     pixels: isBatting ? <count of px whose R, G or B differ between a.px and b.px> : null}`.
   - In-page `backstopFace()` (the ONE span merge, T22: its `covered += ...` line is the only one in shoot.mjs): `forEachPart`, `corners`, `boxesIn` as local functions (from
     park-shoot, verbatim bodies); frame = world -> plate frame (`new THREE.Matrix4().makeTranslation(0,0,-proof.PLATE_DEPTH)`);
     `hw` = half the length of the backstop edge of `proof.TL.PlayCount.DATA.park.foul_wall` (the index where
     `foul_wall_kind` equals `proof.TL.PlayCount.TL_PARK.BACKSTOP`, the kind string); boxes of `proof.home.getObjectByName('backstop')`; returns
     `{faceZ, width, faceCoverage, tableZ: L.backstopFt*FT, physicsZ: park_of(playField(L)).FOUL_WALL[0].y, hw}` for
     the CURRENT level (`proof.L`), padding = boxes with `Math.abs(b.min.z - faceZ) <= limit.face && Math.abs(b.min.y)
     <= limit.onGround` (P2-4; the limit object passed in).
   - In node, `pngDiff(a,b)`: `Buffer.equals` -> 0; else both PNGs as data URLs into one page function that draws each
     to a canvas and counts RGB-differing px and their box.
   - `async function homeSpec(page,testPage)`, rows through `printRows(rows,failed)`, throws `'home failed: '+ids` at
     the end if any failed (as `swingRig` does):
     1. H-v8 FIRST: for `['A-13u','B-13u','A-mlb','B-mlb','A-youth']` in that order: `await changeSize(...PHONE)`,
        `await presetShot(name,page)`,
        then `pngDiff(readFileSync('shots/'+name+'.png'), readFileSync('shots-v8/'+name+'.png'))`; row `H-v8 <name>`
        passes on 0 px; detail `pixels N box ...`. These five are the spec's first browser work (no `go`, no
        evaluate before them inside `homeSpec`).
     2. `changeSize(...PHONE)`, `go(testPage+'?level=13u')`, `evaluate(PIX_INSTALL)`; levels = keys of `proof.LEVELS`.
     3. H-B1: for each level, set it, `backstopFace(HOME_LIMIT)`; row `H-B1 <lv>` per the plan's pass rule; detail
        prints every number.
     4. For each view of `homeViews(levels)`, grouped by size (change size + `go` + `PIX_INSTALL` when the size
        changes): `homeView`, `homeNumbers(isBatting)`; print one line per view (`<name> calls a -> b tris a -> b
        pixels n`); collect. Then the shots: for every view whose name starts with `home-`, `homeView` again and
        `await shot(name)` right after it (shoot.mjs's own `shot`, file `shots/<name>.png`; no render loop runs
        while the page is idle, so nothing moves the view between the two).
     5. Rows: `H-perf` one row over all views (pass if every view's added calls/triangles are within its bound; detail
        lists the worst view and each offender), `H-AB` one row over the 8 A/B views (all 0 px; detail per offender).
   Write the in-page functions as top-level functions passed with `'('+fn.toString()+')(...)'` like the rest of
   shoot.mjs (`homeView` and `homeNumbers` are called many times: install them once per page load as
   `window.homeKit={view,numbers,face}` through one `HOME_INSTALL` string, after `PIX_INSTALL`).

6. **The `physics` spec runs `backstop-check.mjs`** (plan change 2): its script list
   `['physics-check.mjs','play-check.mjs','pitch-check.mjs']` -> `[... ,'pitch-check.mjs','backstop-check.mjs']`.
   Its output filter already passes `BACKSTOP: PASS n` and every `[PASS]`/`[FAIL]` line.

## Checks
- C1 `node --check J/shoot.mjs` exit 0.
- C2 `grep -n readPixels J/shoot.mjs` = 1 line (inside `frame`); `grep -c parkPreview J/shoot.mjs` = 0;
  `grep -c "park-shoot\|park-preview" J/shoot.mjs` = 0; `grep -n "390,844,2\]\|1280,900,1\]" J/shoot.mjs` = the
  `PHONE`/`DESKTOP` line plus the lines that were there before that are not the main loop's (list them).
- C3 `grep -c "covered +=" J/shoot.mjs` = 1 (0 on the base), and `grep -n "covered +=" J/shoot.mjs` is inside
  `backstopFace`; `grep -n "backstop-check.mjs" J/shoot.mjs` = 1 line (the physics list); the default `specs` list
  starts `['home','physics',`.
- C4 your new lines: none over 120 chars; no `12.192`, `24.384`, `.3048`, `7.62`, `18.288` typed.
- C5 a dry read: list every `proof.<name>` your in-page code reads and show each is in the `window.proof={...}`
  string (or say which is missing).

## Report
Under 40 lines: what each edit did (with the choice you made in 2 and 3), C1-C5 outputs, shoot.mjs's md5. The lead runs
`node shoot.mjs home` next and will send fixes. End with LESSONS.
