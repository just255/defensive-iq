PASS. There are no blocking findings. Rev 3 does what the sheet's top block asks and nothing more in the three files under review. The final runs are still incomplete (see "Logs").
review-record: 1
review-agent: ad6c357e638c27d33
review-description: [SHEET-18|work-review|r3] The Count MLB default level
review-agent-start: 2026-12-16T05:35:38.677Z
review-saved: 2026-12-16T05:37:23.377132Z
review-state: none


**State graded:** 21:36:52 PST. The hashes were the same at the start and the end.

| File | sha256 starts with |
|---|---|
| `index.html` | a7d40154 |
| `shoot.mjs` | 64463d3a |
| `physics-check.mjs` | 7cc91a93 |
| `SHEET-18.md` | 6f9cbab4 |

`ed74e13` to HEAD changes only `ledger.md`, `orchestrator.md` and `NOTES-tests.md`.

## The five checks
1. **Line-drive area gone: yes.**
   - The diff against the live commit is 8, 7 and 20 changed lines (`index.html`, `shoot.mjs`, `physics-check.mjs`). None of them belongs to the area.
   - No other tracked `.mjs` is modified, and `overlay-marks.mjs` and `oval-proof.mjs` are not in J's top folder.
   - The block from `OVAL_COLORS` through the end of `drawHitOval` matches `ed74e13` exactly, line endings aside.
   - I opened `shots/oval-ready.png` and `shots/oval-review.png`. Both show the green "Sweet core" ring and its label, the yellow and orange rings, and no shaded area.
2. **Default level: correct.**
   - The `rev3-shoot-oval` log shows no level and `?level=nope` opening at `mlb,MLB`, and `?level=hs` at `hs,HS`.
   - `START_LEVEL` is the only home of the value, and the `selected` attribute is gone.
   - I found nothing that relies on High school being the default. Besides the new S5 rows, the only spec loads with no level are the two "T12 load" rows (`forgive-proof.mjs`). They read only slider labels and the address, and both show PASS in the new log.
   - My search of the repo's HTML, JS, JSON and README files found no link that opens the page without a level.
3. **`ahead(baseball.position)` guard: right.**
   - It wraps only the rim and the release flash. The 3D ball is untouched.
   - The ball is hidden at the mitt, about 0.61 m behind the plate plane. The preset cameras sit 1.10 to 1.34 m behind it.
   - By hand calculation, at the preset tilts the ball would have to be about 2 m or more above the camera to count as behind it. A normal pitch therefore loses nothing.
   - Only extreme Height and Tilt settings, or a ball behind the "Look around" camera, trigger the guard. There the old marks were mirrored and false.
4. **Nothing that decides a hit changed.**
   - No line of the judge, `swingAt`, the scales or the touch area is in the diff.
   - The `stats-check` log is identical to the base log. The `physics-check` log differs only by S4's precondition line and the counts (183 to 184).
   - I ran the pitch, pitcher, play and backstop node checks myself. All returned 0 with base output, apart from one timing line in play.
5. **S4 can fail, and its precondition is asserted.** I ran two wrong versions from scratch copies:
   - `timing_miss` read from the unscaled tap: only S4 fails (183/184).
   - `timing_miss` always true: the precondition prints `false` and S4 fails, along with O10 and O14A.

## Logs
- **Finished with rc 0:** `rev3-physics-check` (725/725, contact 184/184), `rev3-stats-check` (147), `rev3-shoot-oval` and `rev3-shoot-test` (0 console errors). All `.err` files present are empty.
- **`rev3-shoot-forgive`:** the text log is complete, with no FAIL and 0 console errors, but it had no `.rc` yet.
- **Not there yet:** `hit`, `follow`, `swing`, and the pitch, pitcher, play and backstop checks. My PASS does not cover the three missing Chrome specs. Confirm they and `forgive` return 0 before committing.

## FOR THE BACKLOG (3, none blocking)
- Defect, Minor, P3: the draft `SHEET-19.md` (lines 3 and 42) still names `oval-proof.mjs`, which no longer exists. Fix it before that sheet is reviewed.
- Idea, Minor, P3: S4's precondition checks only that `timing_miss` is false at full scale. A swing that made contact would also give false. Also checking `contact === false` would make it say exactly "off the oval".
- Idea, Minor, P3: the hidden-ball guard has no test row. The sheet asks for none, and bb-1541 wants few tests.

## Coverage
- **Rows:** S4 run and passed. S5 passed, read from the orchestrator's log. S1 to S3 and U1 were dropped by the owner.
- **Exit criteria:** I did not open `exit-criteria.md`, because of the call budget, so E1-E7 are not graded one by one.
- **Name search:** its output was cut off in my view. Check 1 rests on the diff, the git status and the file listing instead.
- **Budget:** I used 21 calls against your limit of 20.

Path probes: n/a - the change adds no file path input

## TEST PLAN
Unchanged: S4 and S5 as in the sheet.

## FOR TASK.MD
Nothing to add. I did not open `task.md`.

LESSONS
- none new