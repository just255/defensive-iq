# Sheet B1 (SHEET-10): the oval goes into the page; physics-check's CONTACT rows follow; node mutants

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself, not a `J/` subfolder). Plan:
`J/plan-10.md` v2 - MUST-PLAN 1-4 are the spec; read MUST-PLAN 3 and 4 in full before step 3. Job sheet:
`J/SHEET-10.md`. You are a `builder`. Progress log: `J/build-10/B1-progress.txt` (append one line with `date -u` after
every numbered step). Write `J/build-10/B1.done` LAST, after your report text is final. Never end with a background
run of your own still going.

## Rules
- Write ONLY: `J/index.html`, `J/index-v9.html` (new), `J/shots-v9/` (new), `J/physics-check.mjs`,
  `J/build-10/B1-*`, `J/build-10/mutants/M1..M12/`.
- NO Chrome: never run `shoot.mjs` or `contact-probe.mjs`. Never commit, stage, `git checkout`, `git restore` or
  `git stash`. Never touch `anim/`, `tl-blocks.mjs`, `shoot.mjs`, `contact-probe.mjs`, `.proof-10/`. Never type
  `python -`. Keep LF line endings: `index.html` and `physics-check.mjs` hold 0 CR bytes now; check after each step that
  edits them (`python -B -c "import sys; print(open(sys.argv[1],'rb').read().count(b'\r'))" <file>` -> 0).
- An anchor not found exactly once, a precondition that fails, or a check that fails twice: STOP and report.

## Steps
1. `cp J/index.html J/index-v9.html`; `cp -r J/shots J/shots-v9`. Log the sha256 of both html files (both must be
   `0369019b87b66...`; if `index.html` is not, STOP).
2. `python -B J/.proof-10/lead10_patch.py J/index.html > J/build-10/B1-patch.txt` ("applied 10 edits"). Log the new
   sha256; it must be `20815e2c33357e35...` (the lead's mirror `.proof-10/mirror2/index.html`).
3. `J/physics-check.mjs`, CONTACT section only (plan MUST-PLAN 3 is the spec; every expected value is typed from the
   plan's sheet values, never read from TL):
   a. Imports: `import { argPage, loadTL } from "./tl-blocks.mjs";` and `const TL = loadTL(["tl-physics"], argPage());`.
   b. Delete `SHEET_DISC_IN`, `SHEET_DISC_SCALE_MIN`, `SHEET_DISC_SCALE_SPAN`, `sheetReach`, `PLANE_TOL`,
      `groupPlane`, `groupTiming`, and in `groupPower` the lines from `const error =` through the
      "... and does NOT miss with the normal swing" push (its first two rows stay). `batter()` loses `contact: 50`.
      Grep afterwards that no deleted name is read anywhere in the file.
   c. Add, after `SHEET_FOUL_BACK`, the sheet values with a comment citing SHEET-10 call 1 and Tin
      (hit_oval.gd:33,47,55,195,206,229; hitter.gd:94-95,101-102; contact.gd:75; batted_ball.gd:103):
      `SHEET_RX = 0.070 + (0.115 - 0.070) * 0.5 + 0.076`, `SHEET_RY = 0.58 * SHEET_RX`, `SHEET_TAPER_X = 1.75`,
      `SHEET_CORE_RX = 0.082215`, `SHEET_TIMING_FULL = 0.030`, `SHEET_TIMING_RADIUS = 0.1685`, `SHEET_SLIDE_CAP = 3.0`,
      `SHEET_EV_FLOOR = 55.0`, `SHEET_LATE_GATE_MS = 90.0` (only if a row uses it; else omit), and
      `SHEET_ZONE = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP }`. Two helpers: `sheetSlide(dt)` =
      clamp(dt / SHEET_TIMING_FULL, -SHEET_SLIDE_CAP, SHEET_SLIDE_CAP) * SHEET_TIMING_RADIUS, and `sheetTaper(ox, oy)` =
      Tin's formula (hit_oval.gd:150-157: 0 when hypot(ox, oy) <= 1, else clamp((hypot(ox / TAPER_X, oy) - 1 / TAPER_X)
      / (1 - 1 / TAPER_X), 0, 1)).
   d. `swingAt(p, type, b, dt, u)` becomes: `c = plate(p).p`; aim `new Vec2(c.x - u.x * SHEET_RX - sheetSlide(dt),
      c.y - u.y * SHEET_RY)`; returns `{ type, click_t: plate(p).t + dt - SHEET_SWING_S[type], aim, zone: SHEET_ZONE }`.
      Its comment: the aim that puts the ball at `u` in the slid oval (SHEET-10 MUST-PLAN 3).
   e. New `groupOval()` with rows O0-O13 exactly as the plan's MUST-PLAN 3 lists them (34 rows). Each row label starts
      with its id (`O2 TAPER_X: ...`). Rows on the x +/-0.20 m pitches print the precondition named there and FAIL when
      it does not hold. `.proof-10/lead10_rows2.txt` shows the values the patched page gives for O2, O3, O7, O8, O13
      (a cross-check, not the oracle).
   f. `CONTACT_GROUPS` loses plane and timing and gains `["oval", groupOval]` last. Update the comment above it.
4. `node J/physics-check.mjs > J/build-10/B1-physics.txt`; it must print `contact oval: 34/34 passed`,
   `CONTACT: 92/92 passed`, `PHYSICS: PASS 725/725`. Then, from J, `node play-check.mjs > build-10/B1-play.txt`
   (`PLAY: PASS 85`), `node pitch-check.mjs > build-10/B1-pitch.txt` (`PITCH: PASS 10`),
   `node backstop-check.mjs > build-10/B1-backstop.txt` (`BACKSTOP: PASS 28`).
5. Mutants: for each row below, `mkdir J/build-10/mutants/<id>`, copy the patched `J/index.html` there as
   `index.html`, make the ONE exact-text change (old text must occur once), then
   `node J/physics-check.mjs J/build-10/mutants/<id>/index.html > J/build-10/B1-mut-<id>.txt`. KILLED only by a `FAIL`
   line whose label starts with the named row id; a run that aborts or a FAIL on another row only is NOT a kill -
   report it. Write `J/build-10/B1-mutants.txt`: one line per mutant: id, killed yes/no, the killing line.
   | id | old text (patched page) | new text | killed by |
   |---|---|---|---|
   | M1 | `ASPECT: 0.58,` | `ASPECT: 1.0,` | O1 |
   | M2 | `TAPER_X: 1.75,` | `TAPER_X: 1.0,` | O2 |
   | M3 | `return clampf(delta_s / HitOval.TIMING_FULL, -HitOval.SLIDE_CAP, HitOval.SLIDE_CAP) * HitOval.TIMING_RADIUS;` | `return 0.0;` | O4 |
   | M4 | `if (Math.abs(dt) > Contact.foul_window(at.p.x) \|\| !read.hit) {` | `if (!read.hit) {` | O5 |
   | M5 | `const k = 1.0 - Contact.WINDOW_NARROW * clampf(Math.abs(x) / Field.PLATE_HALF, 0.0, 1.0);` | `const k = 1.0;` | O5 |
   | M6 | `return new Vec2(clampf(at.x, -Field.PLATE_HALF, Field.PLATE_HALF), clampf(at.y, zone.bottom, zone.top));` | `return at;` | O6 |
   | M7 | `return mph > Contact.EV_FLOOR_MPH ? lerpf(mph, Contact.EV_FLOOR_MPH, taper) : mph;` | `return mph;` | O7a |
   | M8 | (same as M7) | `return lerpf(mph, Contact.EV_FLOOR_MPH, taper);` | O7b |
   | M9 | (same as M3) | `return -clampf(delta_s / HitOval.TIMING_FULL, -HitOval.SLIDE_CAP, HitOval.SLIDE_CAP) * HitOval.TIMING_RADIUS;` | O4 |
   | M10 | `const u = new Vec2(clampf(read.off.x, -1.0, 1.0), read.off.y);` | `const u = new Vec2(read.off.x, read.off.y);` | O8 |
   | M11 | `out.timing_miss = HitOval.read(oval, aimed, ball).hit;` | `out.timing_miss = false;` | O4 |
   | M12 | `SLIDE_CAP: 3.0,` | `SLIDE_CAP: 1e9,` | O13 |
   (In M4 the `\|\|` is `||`; the table escapes it.) After the batch, check `J/index.html` still has sha256 `20815e2c...`.
6. One-home grep, from J: `grep -n "TIMING_WINDOW\|meet_offset\|disc_\|DISC_SCALE" index.html physics-check.mjs
   play-check.mjs pitch-check.mjs backstop-check.mjs tl-blocks.mjs > build-10/B1-greps.txt` - it must be empty. Also
   list the `contact-probe.mjs` hits (B2 rewrites them; expected: its `meet_offset` and `TIMING_WINDOW` lines).
7. Report: sha256 of every file you wrote, the step 4 counts, the mutant table, the grep result, `git status --short`
   for J's changed files. Then write `J/build-10/B1.done`.

End your report with LESSONS (its own heading line).
