# SHEET-9 phase 2, fix round 1 (builder B4) - answers final review 1

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (all paths below are relative to it).
Standard: `SHEET-9.md` (call 3: "a padded wall 4 ft high ... with netting above it to 24 ft (`net_h` 7.3152 m)";
call 4: the backstop is a physics wall), `plan-9-p2.md` v3 with its "v3 build notes", and the code standard.

## 1. What failed (blocking, E4): no row fails when the net's height is wrong
I (the orchestrator) re-read each site; grep for the text, line numbers may drift.
- `index.html:1658-1659` `PARK_JSON` holds `side_wall_h: 1.2192` and `net_h: 7.3152`.
- `index.html:1878-1885` `BACKSTOP` = `{halfWidth, wallH: PARK_JSON.side_wall_h, netH: PARK_JSON.net_h}`.
- Physics: `park_of`'s park has `NET_H: BACKSTOP.netH` (`index.html:~1914`).
- Drawing: Astra's `parkHome` (pasted from `park-home.js`, which reads `const {halfWidth, wallH, netH} = BACKSTOP;`
  at its line 6) draws the padded wall to `wallH` and the net posts/net to `netH`.
- `backstop-check.mjs` K2 (`:181-182`) only looks at flights that cross ABOVE `BACKSTOP.netH + BALL_R`, and K1's
  window (`:160`) also comes from the page's own `BACKSTOP`; the browser `backstopFace` (`shoot.mjs:1781`) measures
  face z, width and coverage, never a height.
- The reviewer's survivors: R8 `NET_H: BACKSTOP.netH + 1` (physics net 1 m above the drawn one; BACKSTOP PASS 24),
  R9 `netH: PARK_JSON.net_h * 1.5` (drawn and physics both 36 ft), R10 `wallH: PARK_JSON.side_wall_h * 2` (padding
  8 ft).

## 2. Requirements (the WHAT; the HOW is yours)
R1. A node row in `backstop-check.mjs` fails unless the physics park's `NET_H` (read from `park_of(...)` the way
    K0 reads `FOUL_WALL`) equals the sheet's net height, 24 ft = 7.3152 m, within 1e-9, at every level.
R2. A browser row (extend H-B1 or add a row beside it in the `home` spec) fails unless, at every level, the DRAWN
    backstop's net top and the DRAWN padded wall's top match the sheet: 24 ft (7.3152 m) and 4 ft (1.2192 m), each
    within the plan's `HOME_LIMIT.face`-style tolerance (name a tolerance in `HOME_LIMIT`, with a comment saying what
    it bounds and why that size). Measure them from the drawn parts the way `backstopFace` measures the face
    (bounding boxes in the plate frame), choosing the parts by what they are (padding = the parts that form the
    face and stand on the ground; net top = the highest part of the `backstop` group, or the `backstop-net` mesh plus
    the posts - say which and why). Do NOT read the heights back from `BACKSTOP`/`PARK_JSON` as the expected value.
R3. The sheet's two values (24 ft and 4 ft, written as feet with their source "SHEET-9 call 3") are typed ONCE, in one
    home both checks read. Today node and browser oracles are separate files; pick the home, say why.
R4. Prove each row can fail: R8 must fail R1; R9 must fail R1 and R2; R10 must fail R2. Run each in a mirror under
    `.proof-9/mut/<id>/` (node: `node backstop-check.mjs <copy>`; browser: `PAGE=.proof-9/mut/<id>/index.html node
    shoot.mjs home`), logs to `artifacts/SHEET-9/p2/B4-mut-<id>.txt`; each killed only by a `[FAIL]` on its row.

## 3. Fence
Write ONLY `backstop-check.mjs`, `shoot.mjs`, a new small oracle module if R3 needs one, `.proof-9/mut/`, and
`artifacts/SHEET-9/p2/B4-*` / `build-9/B4-*` files. Do NOT edit `index.html`, `park-home.js` (Astra's - owner rule
bb-1470), `tl-blocks.mjs`, `pitch-check.mjs`, `play-check.mjs`, `SHEET-9.md`, `plan-9-p2.md`, `OVERNIGHT-CALLS.md`,
`anim/*.glb`. Exact-text Edits only on existing files; index.html and shoot.mjs have very long lines - always
`cut -c1-200`, never print whole. Never commit or stage.

## 4. Runs (you run them; nobody else runs shoot.mjs now; one run at a time)
Headless only; never resize a browser window; never `chrome.exe --version`; never Python from stdin (write scripts
to files). Snapshot `shots/` before your first browser run and restore it after your LAST mutant run (the home spec
rewrites delivered A/B shots), then do the final runs.
Final runs, in this order: the mutants (section 2 R4), then `node backstop-check.mjs`, `node pitch-check.mjs`,
`node play-check.mjs`, `node physics-check.mjs`, then `node shoot.mjs home`, then the full `node shoot.mjs` into
`artifacts/SHEET-9/p2/B4-full.txt`. Must hold: PHYSICS 725/725, CONTACT 72/72, PLAY 85, PITCH 10, BACKSTOP 24 plus
your new row(s), strategy 40/0, every R-row and home row PASS, Follow PASS, 0 console errors.

## 5. Stops
Stop and write the question to `build-9/B4-progress.txt` if: a premise in section 1 is false on the tree; the drawn
heights measured on the unchanged page do NOT match 24 ft / 4 ft within a sensible tolerance (that would be a look
question for the owner, not a check to loosen); a requirement needs a fenced file; any baseline moves.

## 6. Report
Keep `build-9/B4-progress.txt` (a line per finished step, time from `date -u`); write `build-9/B4.done` LAST.
Report: the new rows (file:line) and the measured drawn heights per level; where the two literals live and every
reader; every run's totals; each mutant's [FAIL] line; `git status --short -- .`; md5 of each changed file; LESSONS.
