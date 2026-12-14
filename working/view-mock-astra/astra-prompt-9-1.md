# Astra, round 1 of at most 3: the park behind home plate (SHEET-9, stage 1)

You built this page's look (`index.html`: the steelwork, the seated-spectator atlas, the foul-line and outfield
stands, the light towers). Now model what stands BEHIND HOME PLATE, in the same style, as one function in its own
file. You do the models and the look; the lead does the code merge, the physics and the checks.

Working folder: `E:/dev/defensive-iq/working/view-mock-astra/` (your cwd).

## Write ONLY these
- `park-home.js` (replace the lead's stub that is there now, whole).
- `park-astra/views.json` (optional: extra preview cameras, format in `park-shoot.mjs`'s header).
- Files the preview run writes itself: `park-home-preview.html`, `park-astra/base-preview.html`, `park-astra/*.png`,
  `park-astra/numbers.json`, `park-astra/geometry.json`, and its own temporary `.headless-park-*` folder.

Never edit `index.html`, `shoot.mjs`, `park-shoot.mjs`, `park-preview-build.mjs`, `park-astra/base-index.html` or
anything else; another agent is editing `index.html` right now. Never run `shoot.mjs`. Never touch a visible browser
window; `park-shoot.mjs` runs its own private headless Chrome.

## What you get
- **The page's helpers**, read them in `park-astra/base-index.html` (a frozen copy of `index.html`):
  `steelwork(parent, shade)` and its `bay`/`box`/`beam`/`finish` (lines 4290-4326), the `spectators` atlas
  (4355-4378), `bleachers()` and how the foul-line tiers use it (4379-4468), the light towers and the `bloom` flare
  texture (4499-4542), `mesh` (4206), `paint` (4218), `randomStream` (4215). The page is unlit: shading is baked into
  vertex colors (`MeshBasicMaterial`), crowds are the atlas on quads, lamps are bright boxes plus one `bloom` plane each.
- **Helpers moved out for you to share** (in the generated `park-home-preview.html`; search the text): `function
  crowd(rand)` (the seated-row builder `bleachers()` now calls: `rows = crowd(rand)`, then `rows.row(local, x1, x2, y,
  d)` per row and one `rows.finish(parent)` for all of them), and `const lampGlow` / `const lampFlare` (the flare
  material and plane the light towers use).
- **Today's park**: `shots/look-home.png` (Look around from behind home) and `shots/look-center.png` (from center
  field looking at home: today behind home is EMPTY, dark background, which is what you fill). Optional style
  references: `refs/*.jpg` (see `refs/sources.md`).
- **The preview harness**: `node park-shoot.mjs` (about 30 s). It builds `park-home-preview.html` = the frozen page
  + `park-home.js` inlined exactly as the merge will paste it + the placement per level, then shoots every preview view
  into `park-astra/<view>.png` (3D canvas only), writes `park-astra/numbers.json`, and prints one `[PASS]` or `[FAIL]`
  line per check below. `node park-shoot.mjs home look` shoots only views whose names start with those words.
  If it prints "Chrome failed to start" in your sandbox, run it as
  `CHROME=.proof-2/chrome-headless-shell-win64/chrome-headless-shell.exe node park-shoot.mjs --no-sandbox`
  (words starting with `--` go to Chrome). OPEN THE PNGs AND LOOK AT THEM; judge the look yourself.
  Views (levels `youth`, `13u`, `hs`, `mlb`): `home-backstop-<level>` center field looking at home (phone),
  `look-<level>` the page's own Look around default, `lookcf-*` / `lookfirst-*` Look around turned, `looklow-*` Look
  around dragged to its lowest angle, `A-<level>` and `B-<level>` the batting views, and desktop-size `home-stands`
  (13U) and `home-stands-youth`, `home-press-box`, `home-night`, `backstop-13u`, `side-13u`.

## The contract for `park-home.js`
- Exactly one top-level declaration: `function parkHome(kit) { ... }`. No `import`/`export`, no other top-level
  statement, no globals, no `fetch`, no external file: the merge pastes the file verbatim into the page's module
  script, and the page must keep working from `file://` as one self-contained file.
- `kit` = `{THREE, steelwork, crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP, BACKSTOP}`; use
  nothing else from the page, and change nothing in `kit`'s shared objects (`lampGlow`, `lampFlare`: use them as
  they are; make your own material if you need another). `STAND_STEP = {rise: .34, run: .81}` (the page's stand row
  step, the values `bleachers()` uses); `BACKSTOP = {halfWidth: 12.192, wallH: 1.2192, netH: 7.3152}` metres (Tin
  League's park data). Read every one of these from `kit`; never type them again (no `.34`, `.81`, `12.192`, ... in
  your file).
- Return one `THREE.Group`. Its frame: origin = the backstop's FIELD FACE on the center line, on the ground;
  `+x` toward first base (the page's `+x`); `+y` up; `+z` AWAY from the field (behind home). The page adds it to the
  park and sets `group.position.z` to the level's backstop distance (Youth 7.62 m, the other levels 18.288 m), so the
  same group is used at every level; only its distance changes.
  Steelwork note: `bay(Math.PI, 0)` puts the local bay frame at your origin facing the field, so `box(x, y, z, ...)`
  lands at group `(-x, y, -z)` (bay frame `+Z` is toward the diamond).
- The group holds a child `THREE.Group` named `'backstop'` with the backstop and nothing else: the padding, its posts,
  the top cable and the net. The checks measure the backstop from that child.

## What to model (one stadium design for every level)
1. **The backstop** (in the child `backstop`): a padded wall `BACKSTOP.wallH` high with netting above it to
   `BACKSTOP.netH`, `2 * halfWidth` wide, straight across. The padding's field face is EXACTLY the plane `z = 0`
   (within 1 cm) across the whole width, and the child spans exactly `x` in `[-halfWidth, halfWidth]` (posts inside
   that, not past it); the netting hangs in `0 <= z <= 0.30`. The netting is ONE mesh named `'backstop-net'` and must
   be SEE-THROUGH (a fine mesh pattern with alpha): in the Youth Look-around default view the plate is seen through it.
2. **A lower seating bowl** rising from just behind the wall. Every row's rise and depth is `STAND_STEP.rise` and
   `STAND_STEP.run`. Seated crowds through `kit.crowd`, as on the page's stands (one `crowd(...)` with its own
   `randomStream`, one `finish` per area).
3. **A suite level** above the bowl, and **the press box at the top, centered directly behind home** (where MLB parks
   put it). You choose the suite and press-box heights and sizes; no published source exists. State them.
4. **Night**: the page is a night game. Put lights on the structure (lamps in the page's light-tower style with
   `lampGlow`/`lampFlare` flares) and lit windows in the suites and press box.
5. **A finished back and underside**: Look around can be dragged behind and below the stand (`looklow-*`, and from
   far behind at the orbit's maximum distance), so no open void or missing face may show from any side.

## Fit (all checked by numbers; `park-astra/geometry.json` holds the measured inputs)
- **H1 Footprint**: every part within `|x| <= BACKSTOP.halfWidth` (the stand is exactly as wide as the backstop:
  the physics takes that strip behind the backstop out of play, so what is drawn and what plays agree) and nothing on
  the field side of `z = 0` (posts, cables and pads included: the ball's wall is that plane).
- **H2 Backstop face**: in the child `backstop`, the least z is 0 within 1 cm, its width is `2 * halfWidth` within
  1 cm, and the padding's field face covers at least 99% of the width (the padding is the parts of `backstop` whose
  field face is at z = 0 within 1 cm and whose lowest point is within 5 cm of the ground).
- **H3 The Look-around default camera** must stay clear: `cameraClearance >= 2` m in every `look-<level>` row. The
  camera in the group frame: Youth (0, 18.76, 14.70), 13U (0, 25.02, 11.61), HS (0, 31.69, 19.70),
  MLB (0, 33.36, 21.73). At Youth the camera floats above where the bowl would be: keep the structure under it.
- **H4 The plate and the batter stay visible** in every `look-<level>`: `plate.solid` and `over15m.solid` are 0 (no
  solid part in front of them) and `plate.meanChange <= 40` (the netting reads as see-through).
- **H5 Nothing in the batting views**: `pixels` is 0 in every `A-<level>` and `B-<level>`; and `patchSame` holds in
  every view (with your group hidden, the page draws exactly what it draws today).
- **H6 Performance** (phone, 390x844): the page today draws 47-65 calls and 73k-103k triangles per view. Added by your
  group (`added`): at most **8 draw calls and 40,000 triangles in any view**, and at most **3 calls and 3,000
  triangles in every `A-*` and `B-*` view** (split batches so the batting camera culls everything but the backstop:
  one `finish()` per area, as the foul-line tiers do). Instance with `steelwork`; one crowd mesh per area.
- **H7** 0 console errors.

## Deliver
1. `park-home.js` meeting the contract, with a short header comment: what it builds, and the suite and press-box
   floor heights, sizes and the number of rows, each labeled INFERRED (no source).
2. A final full `node park-shoot.mjs` run with every check `[PASS]` and 0 console errors, every PNG in `park-astra/`
   looked at; and `node artifacts/SHEET-9/probes/lead9_static.mjs` printing `[PASS]` twice (no retyped stand step
   or backstop size in `park-home.js`).
3. Your final message: the INFERRED sizes; the `[PASS]`/`[FAIL]` lines; for every view the `added` calls and
   triangles; anything that does not meet a number above, said plainly; what each shot shows.
This is round 1. The lead will look at the shots and may send look problems back with the shot (at most 3 rounds).
