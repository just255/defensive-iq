PASS
review-record: 1
review-agent: a03847e4be63190a2
review-description: [SHEET-17|work-review|r2] The Count: Look around fix and the foul's bat
review-agent-start: 2026-12-16T04:29:20.143Z
review-saved: 2026-12-16T04:41:08.743515Z
review-state: none


Both findings are closed and the fix broke nothing I could find. The report's claim about the in-flight ball rim is not strictly true, but that gap is older than this job and needs extreme debug settings, so it goes to the backlog.

**State graded:** uncommitted tree at HEAD `56436b6`, 2026-12-15, 20:29 to 20:41. HEAD moved from `dde0476` during the job, but only `artifacts/` files were committed.
- **Hashes:** `index.html` is `f5381bb4…`, `forgive-proof.mjs` `bb4c948b…`, `physics-check.mjs` `7c18ea04…`, `stats-check.mjs` `4700750c…`, `shoot.mjs` `f914df77…`, `SHEET-17.md` `7c9948e6…`.
- **Tree left as found:** all of these, and every file in `shots/`, were the same at the end. All my runs were on scratch copies.

## 1. "Look around" after contact: closed
I used real touch drags and the mouse wheel on an HS hit, a Youth foul and an early MLB hit.
- **Drag:** 280 px each way threw nothing. The ball, marker, bat, line and dot showed at every step I read.
- **Zoom:** wheeling in from the start view to about 16 to 29 m threw nothing. The marks showed until the plate passed behind the camera, then all of them stopped.
- **Wider sweep:** I tried 11,336 camera positions inside the orbit's limits, including views exactly edge-on to the plate. None threw, and the draw order was never wrong.
- **One mismatch:** at a single position the bat was skipped while its near end was only 2 mm in front of the camera. That comes from the bat's bounding box and is harmless.

## 2. "Bat only when `in_play`": closed
- On my copy, that wrong version fails `forgive` with rc 1. T9 place, touch and order all fail on `forgive-youth-low`.
- The unmodified page passes 24 of 24 with no console errors.

## 3. The fix broke nothing
- **Ball size at A and B:** the old and new formulas gave identical sizes at every millisecond of one fastball, at all four levels and both cameras (14,628 readings).
- **The three callers of `screenRadius`:** the review ball and `markBall` check `ahead` first, so removing the `Math.max` is right. The in-flight rim is covered in section 4.
- **Draw order:** ball, marker, bat, line, dot. In the new foul picture the bat sits just under the ball and touches it, with the line and dot on top.
- **Miss, take and flight:** still no bat. The T10 rows pass, and the builder's two T10 wrong versions fail on their own rows.
- **Pictures:** `forgive-low` and `forgive-sliders` have no visible change since review 1. `forgive-miss` and `forgive-youth-early` differ only in the "Hits" count, because the swing before them is now a foul.

## 4. The unguarded in-flight rim: the claim is too strong
- **What holds:** "Look around" is disabled in flight; I clicked it and nothing happened. At the normal A and B settings the ball stays at least 0.5 m in front of the camera.
- **What the report missed:** the Camera panel's Height and Tilt sliders still work during a pitch. With Height at 0.35 and Tilt at -32, a few of the page's own high pitches end about 1 cm behind camera A: 4 of 3,000 on Youth and 2 of 3,000 on MLB. With balls placed even higher by hand, the same `ellipse` error appeared.
- **How likely:** a frame would also have to land in roughly the last half millisecond before the catch.
- **If it happened:** the pitch would probably freeze, because `render()` at `index.html:7948` would throw before the next frame is requested. I read that from the code and did not reproduce it with a real pitch.
- **Why it does not block:** the committed page has the same formula with no guard, and fix item 1 covers only the review's marks.

## FOR THE BACKLOG (1 new, not blocking)
- Defect, Minor, P3: the in-flight ball rim (`index.html:7831-7832`) has no `ahead` check. With the Height and Tilt sliders near their lowest, a rare high pitch could throw and stop the pitch.

Review 1's four backlog lines stand.

## Coverage

| Rows | Result | How |
|---|---|---|
| T1-T8, T11 | pass | My runs: `physics` 725/725, `stats` 147 |
| T9, T10, T12 | pass | My `forgive` run, plus finding 2's wrong version |
| T13 (style) | not re-run | Passed in review 1; the bat art is unchanged |
| Finding 1 by hand | pass | Section 1 |

- **Not re-run by me:** `follow` (builder's log: rc 0, `Follow: PASS`, hashes match this tree) and the builder's other six wrong versions. Their logs all end rc 1.
- **One run of mine was cut short:** my first probe stopped after the HS case when Chrome's graphics process restarted during my heavy sweep. The HS results were already logged. I re-ran the other two cases with 3D drawing switched off for the sweep only, and they finished with no console errors.
- **Exit criteria:** E1, E2, E4, E6 and E7 met. E3 is not graded in this round. E5 n/a, no mechanical pass was named. No waiver asked.

Path probes: n/a - the fix reads no file path from any input.

Evidence is in `C:\Users\just_\AppData\Local\Temp\claude\s\312609936781\scratchpad\wr2`:
- `probe\run1\out.txt` (HS) and `probe\out.txt` (Youth, MLB, ball sizes)
- `base\w-forgive.txt`
- `mut\w-forgive.txt`
- `rim\w-high.txt`

## TEST PLAN
Rows T1-T13 are unchanged. T9 now includes a foul, as review 1 asked.

## FOR TASK.MD
- `build-17/look-around.mjs` and `build-17/look-around.sh`
- `index.html` `animatePitch` (about 7892-7950) and the Camera panel sliders (352-354)

## LESSONS
- **"Players can't get there" has to cover every control that moves the camera, not only the one that caused the bug.** The report ruled out "Look around" but not the Height and Tilt sliders, which stay enabled in flight. Evidence: `rim\w-high.txt`, `"behind":4` of 3,000 on Youth at camera A.
- **Switch off 3D drawing for a large camera sweep.** With it on, about 3,900 redraws in one call were followed by a Chrome graphics restart and a stuck run. Replacing `renderer.render` with `camera.updateMatrixWorld()` still tests the overlay, and two sweeps then finished within one run of under three minutes.
- **`timeout 170` around `run-capped.ps1` kills the watcher but can leave a Chrome process behind.** Run it in the background and wait for the `.rc` file instead.