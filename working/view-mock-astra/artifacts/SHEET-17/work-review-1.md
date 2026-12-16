FAIL
review-record: 1
review-agent: a1cf5d89e0338c61c
review-description: [SHEET-17|work-review|r1] The Count: forgiving tap and the drawn bat
review-agent-start: 2026-12-16T03:43:06.879Z
review-saved: 2026-12-16T03:48:07.285367Z
review-state: none


The scaled tap, the scaled slide, the bat's placement and the art are all right at cameras A and B. Two things block: the new ball drawing throws an error in "Look around" after a hit, and the rule that fouls get a bat can break with nothing failing.

**State graded:** base and HEAD `dde0476`, uncommitted tree, 2026-12-15 19:43 to 19:47. `index.html` is `a25a9cfd…`, `physics-check.mjs` `7c18ea04…`, `stats-check.mjs` `4700750c…`, `shoot.mjs` `f914df77…`, `forgive-proof.mjs` `93378dab…`. These were unchanged at the end, and `shots/` is identical to my copy from the start. All my browser runs were on scratch copies.

## Blocking

**1. (P2 by impact, a regression) After any contact, turning or zooming in "Look around" throws an error, and the bat, ball, line and dot vanish.**
- **Where:** `index.html:7677-7678`. `drawSwing` passes `screenRadius(at,TL.Bat.BALL_R)` straight to `ellipse`. `screenRadius` (`:7699`) goes negative once the camera looks back toward home or has passed the plate, and canvas refuses a negative radius. `markBall` (`:7730`) guards the same value with `Math.max(…,0)`; the new call does not.
- **Rule broken:** sheet item 8, "In the review, whenever `contact.contact` is true … draw the batter's bat", and item 11, the dot "on every swing".
- **Steps:** make contact, tap "Look around", drag sideways with one finger.
- **Result when turning:** from about 75 degrees on, every redraw throws `IndexSizeError: Failed to execute 'ellipse' … The major-axis radius provided (-0.0611289) is negative`. That was 9 errors in one 280 px drag, and all the marks are gone.
- **Result when zooming:** moving the camera in to 40 m, with no turning, throws the same error.
- **Not there before:** the same drag on HEAD's page gives 0 errors and still shows the tap bar and marker.
- **Evidence:** `C:\Users\just_\AppData\Local\Temp\claude\s\312609936781\scratchpad\rv17\mA\p.txt`, `...\rv17\mA\z.err`, `...\rv17\mH\p.txt`, `...\rv17\mA\shots\rv-orbit-12.png`, `...\rv17\mH\shots\rv-orbit-12.png`.
- **What must be true:** no camera in "Look around" makes the review throw, and the marks still draw when the plate is in front of the camera.

**2. (P1, check strength; today's code is right) A foul or foul tip can lose its bat with every check passing.**
- **Rule at risk:** sheet item 8, "whenever `contact.contact` is true (in play, foul, foul tip)".
- **Wrong version:** I changed `if(contact.contact)` in `drawSwing` to `if(contact.kind==='in_play')`. `forgive` still gave rc 0, 24 of 24 PASS.
- **Why nothing fails:** T7 covers fouls by calling `batAt` directly, so it never reaches this line. All four connecting swings in `SWINGS` are balls in play.
- **Evidence:** `C:\Users\just_\AppData\Local\Temp\claude\s\312609936781\scratchpad\rv17\mB\inplay.txt`.
- **What must be true:** that wrong version fails `forgive`. Changing one existing swing to a foul is enough; no new row is needed.
- I looked at a real foul on the current page and the bat draws correctly, under the ball and touching it.

Neither finding is in the build report. `docs/backlog.md` does not exist in this repo, so I had no known-issues list to check them against.

## What I saw
- **`forgive-low`, `forgive-early` and both Youth shots:** the bat covers most of the ball, with a white sliver showing. It tilts down toward the tip, and the sweet spot is a soft pale glow. The wood, grip and trim match the game and the target picture. The line and dot sit on top.
- **`forgive-miss`:** marker, line and dot only, with no bat.
- **`forgive-sliders`:** 33% and 50%, right under "Hit oval".
- **My own extra views** (a foul, a high outside pitch, a low inside pitch on MLB): the bat meets the ball each time, and the tilt changes with the pitch.

## The `check` exit code claim: confirmed
- In all three `headcopy-check*` runs the printed rows are identical to `before-check.txt`, with `Console errors: 0`.
- The only error is `EPERM` from `rmSync` at `shoot.mjs:2182`, the cleanup line.
- Those runs' recorded hashes match HEAD's `index.html` and `shoot.mjs` with Windows line endings, so they really are HEAD.
- `final-check`, `final2-check` and `final3-check` fail the same way at line 2190. This change did not cause it.

## FOR THE BACKLOG (4, none blocking)
- Defect, Minor, P3: nothing fails if `timing_miss` uses the unscaled aim (sheet item 4). It only affects the miss wording ("way early" or "off target"). `physics` and `stats` both passed with it broken; I did not run the browser specs on it.
- Defect, Minor, P3: the older `hit`, `swing`, `follow` and `oval` pictures in `shots/` still show the page before this change. The builder put them back because of the fence. The new ones are in `build-17/shots-after/`, so you need to decide whether to swap them in.
- Defect, Minor, P3: `contact-probe.mjs` now measures at 1/3 and 1/2 unless its address sets `tap=1&slide=1`. It is outside the fence.
- Defect, Minor, P3: `shoot.mjs:2190` can turn an all-passing run into exit 1.

## Coverage

| Rows | Result | How |
|---|---|---|
| T1-T8, T11 | pass | I ran `physics` (725/725) and `stats` (147). Both outputs match the builder's final logs |
| T9, T10, T12 | pass | Builder's `final-forgive.txt`, whose hashes match this tree, plus the captures. My only run of the unmodified spec was on the wrong version in finding 2 |
| T13 (style) | pass | By eye |

- **Builder's wrong versions:** all 17 logs end rc 1, and the T6, T9 and T10 logs name the expected rows. The T1 exception is correct: at 1 and 1, clamping before or after the scale gives the same aim.
- **My wrong versions:** swapping the two scales and scaling the "Aim" readout both fail T6. The other two are finding 2 and the first backlog line.
- **`drawBat`:** matches `build-17/bat-final.js` line for line apart from `export`.
- **Not re-run by me:** `play`, `pitch`, `pitcher`, `backstop`, `hit`, `swing`, `swing-rig`, `oval`, `follow` and `test`. I read their exit codes: all 0, except the first `follow`, which had every row passing and the same cleanup error.

**Exit criteria:**
- E1 met.
- E2 met.
- E3 met.
- E4 not met (finding 2).
- E5 n/a, no mechanical pass was named.
- E6 not met (findings 1 and 2).
- E7 met.

No waiver asked.

Path probes: n/a - the change reads no file path from any input; the address values are numbers only.

## TEST PLAN
Rows T1-T13 are kept with the same ids. One change: T9's swings must include a foul, and its wrong version is "bat only on a ball in play". Finding 1 can be confirmed by hand in the fix round with the steps above, so it needs no new row.

## FOR TASK.MD
- `index.html` "Look around" code (`LOOK`, `orbit`, `selectCamera`, about 8033-8080)
- `build-10/run-capped.ps1`
- `build-17/bat-final.js`

## LESSONS
- **A mark sized from the world needs checking in every camera that can show it.** The sheet and the `forgive` spec only used cameras A and B, and `screenRadius` goes negative in "Look around". The guard already sat in `markBall`, and the extraction left it behind at one caller. Evidence: 9 `IndexSizeError`s in one drag in `rv17/mA/p.txt`, 0 on HEAD in `rv17/mH/p.txt`.
- **A node check of a pure placement function does not cover the `if` that decides whether to draw.** T7 covers fouls through `batAt`, and the in-play-only wrong version still passed `forgive` 24 of 24.
- **A scratch copy for `stats-check.mjs` needs `build-11/stats-expected.json` and `build-11/stats-fixture.json`.** Without them it exits 1 with no rows, which looks like a caught wrong version. Run the unchanged page in the copy first.