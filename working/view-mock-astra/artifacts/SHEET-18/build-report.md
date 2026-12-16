DONE
review-record: 1
review-agent: adde7bd575020f93c
review-description: [SHEET-18|build|r1] The Count green area and MLB default
review-agent-start: 2026-12-16T05:05:53.306Z
review-saved: 2026-12-16T05:28:36.088309Z
review-state: none


The green area is in, MLB is the default level, and every row passes. All 8 named wrong versions fail the row they should. One after run exited 1 on a temp-folder cleanup error and passed when repeated. No owner-visible choice was left open, and nothing was committed.

All paths below are under `E:/dev/defensive-iq/working/view-mock-astra/`.

## What changed
- **`index.html`**
  - `tapArea` is the new pure outline function. `lineDriveArea` asks `swingAt` and keeps its last answer until the pitch, tap time or scales change. `drawTapArea` draws the result.
  - `drawHitOval` draws the fill first, under everything, and writes the new corner line. The sweet core ring is gone.
  - `touchBounds` is the one home for the touch area's bounds, and `inTouchArea` reads it.
  - `swingAt`'s result keeps a copy of its scales. `selectLevel` keeps the whole middle fastball as `L.middle`.
  - The sliders redraw on the next frame when the view is on.
  - `START_LEVEL` is `"mlb"`, and the `selected` on High school is gone.
  - The ball's rim and release flash are skipped when the ball is behind the camera.
  - The two comments the change made false are fixed. `OVAL_COLORS.core` is renamed `lineDrive`, same green.
- **`overlay-marks.mjs`** (new): the moved recorder, which now also logs colors and text, plus `curvePoints`, `outlineEdge` and `outlineGap`.
- **`oval-proof.mjs`** (new): the `oval` spec, with today's row and pictures plus S1, S2, S3 and S5.
- **`forgive-proof.mjs`**: imports the moved parts and exports `moveScale`.
- **`shoot.mjs`**: keeps only the `oval` entry. `inPage` moved here from `forgive-proof.mjs` so both specs share it.
- **`physics-check.mjs`**: S4 and U1 added.
- **`NOTES-tests.md`**: one line for the `oval` spec.
- **`stats-check.mjs`**: not touched.

## Rows (`build-18/after-shoot-oval.txt`, `after-physics-check.txt`)
**S1: PASS.** No tap was judged otherwise on any swing:

| Swing | Inside | Outside | Skipped | Label |
|---|---|---|---|---|
| MLB middle, on time | 1295 | 31885 | 216 | 2.7 in |
| MLB high outside, 49 ms early | 1014 | 32227 | 155 | 2.7 in |
| MLB middle, 75 ms late | 989 | 32227 | 180 | 2.7 in |
| Youth low inside | 1773 | 31430 | 193 | 9.5 in |
| MLB at `?tap=1&slide=1` | 351 | 32808 | 237 | 0.9 in |

The other rows:
- **S2: PASS.** In review, moving both sliders to 90% leaves the same outline and label. While waiting, moving "Tap miss" from 33% to 100% redraws by itself, from 2.7 to 0.9 in.
- **S3: PASS.** No fill and no line in flight after a tap (5 swings) or in review of a take. At 100 ms late there is no fill and the text is "No tap gives a line drive here".
- **S4: PASS.** `timing_miss` is true. The precondition is printed: at scales 1 and 1 it is false.
- **S5: PASS.** No level and `?level=nope` both open at MLB; `?level=hs` opens at High school.
- **U1: PASS**, 2 of 2.

**Extra check, not on the sheet:** I ran `tapArea` against `swingAt` on 400 random pitches, tap times and scales. There were 0 wrong taps and 0 columns with two stretches. On the capped CPU it took 65 ms on average and 182 ms at worst. The slow case is an empty area, worked out once per swing.

## Wrong versions (each `oval` run exited 1)

| Wrong version | Row that failed |
|---|---|
| True size at every scale | S1 on the four 1/3, 1/2 swings (893 to 1557 wrong taps), and S2 waiting |
| Tap's time ignored | S1 high outside (249) and late (301), and S3 late |
| Zone clamp ignored | S1 high outside (23), Youth (1437), full scales (185) |
| Drawn around the bat's center | S1 on all five (345 to 974) |
| Live scales in review | S2 review: the label goes from 2.7 to 1.0 |
| No redraw on a slider move | S2 waiting: 0 fills, no line |
| Old default | S5 `""` and `?level=nope` open at High school |
| A level that always wins | S5 `?level=hs` opens at MLB |

S4 and U1 are P2, so I ran no wrong version for them.

## Before and after

| Check | Before | After |
|---|---|---|
| physics-check | 725/725, contact 183/183 | 725/725, contact 186/186 (the 3 new rows) |
| pitch / pitcher / play / stats / backstop | 9 / 22 / 85 / 147 / 28 | same |
| `oval` | passed | 18 rows passed; today's numbers unchanged |
| `test` | passed first try | passed first try |
| `forgive` | 24 rows passed | 24 rows passed |
| `hit` | passed | passed, log identical |
| `follow` | passed | exited 1, then passed; both logs identical to the base |
| `swing` | 8 rows passed | 8 rows passed |

- **The `follow` failure:** all its checks had passed. It then failed deleting its own Chrome temp folder (`EPERM ... .headless-FIIdJa`). The repeat is `after2-shoot-follow`, and I removed the leftover folder.
- **`swing` taps in real time,** so its contact numbers move a little between runs. For example, one tap landed 10 ms early before and 21 ms early after, so the exit speed was 80.9 then 80.6 mph. No contact, stats or exit number changed in the fixed-tap runs.

## Pictures (all opened, in `shots/`)
- `oval-ready.png`: High school, waiting. A tilted green band runs across the whole view, under the two rings.
- `oval-switch.png`: the same, with the Camera panel open.
- `oval-review.png`: High school, late tap below the ball. The dot is in the band, with the bat and the dashed ring over it.
- `oval-none.png`: 100 ms late. No green, and the "No tap" line.
- `oval-mlb-middle.png`: the dot is inside; a hard-hit line drive single.
- `oval-mlb-high-outside.png`: the dot is above the band; a groundout at -5 deg. The band's left end is cut off at a slant.
- `oval-mlb-late.png`: the band ends right of center, and the dot is inside.
- `oval-youth-low-inside.png`: the band drops straight down to the bottom of the view, and the dot is in that part.
- `oval-mlb-full-scales.png`: a thin 0.9 in band with flat ends; the dot is inside.
- `oval-waiting-full.png`: MLB, waiting, "Tap miss" at 100%. The same thin band.

Only `oval-`, `hit-`, `follow-`, `swing-` and `forgive-` pictures changed, so nothing had to be copied back.

## What the sheet got wrong, and what the owner may notice
- **S3's 100 ms late swing cannot be made by tapping.** The page refuses any tap judged 90 ms late or more. The check puts that swing into the review directly, as the old `oval` row did.
- **A foul can come from inside the green.** The 75 ms late tap reads "Foul ball" and "Line drive" together, because the judge calls it in play and the spray makes it foul. This follows item 1 as written.
- **Low pitches can show a tall area**, such as "9.5 in tall" on the Youth pitch. The sheet review already raised this as a line for the owner.

## Left in `build-18/` (6.8 MB)
- Logs: `base-*`, `first-*`, `mut-*`, `after-*`, `after2-*` and `sweep-*`.
- Wrong-version pages: `mut-s1-true-size.html`, `mut-s1-time-ignored.html`, `mut-s1-no-clamp.html`, `mut-s1-bat-center.html`, `mut-s2-live-scales.html`, `mut-s2-no-redraw.html`, `mut-s5-old-default.html` and `mut-s5-always-wins.html`.
- Scripts: `runs.sh`, `mutants.py`, `mutants.sh`, `patch.py`, `kit.mjs` and `area-sweep.mjs`.
- Hash lists: `shots-before.sha` and `after-files.sha`. The `shots-before/` copy is deleted.

**Code-standard check on my diff:** I searched for the line-drive test, `flightMs-CONTACT_POSE_MS`, the touch margin, `START_LEVEL`, "Sweet core", `OVAL_COLORS.core` and the `'('+fn+')('` call. Each has one home or is gone. `shoot.mjs` still has older hand-written page calls that could use `inPage`; I left those alone.

I closed tracker task T1 with `after-shoot-oval.txt` as its proof.

## LESSONS
- A passing spec can still exit 1 on cleanup. `after-shoot-follow` printed "Console errors: 0" and a log identical to the base, then `rmSync` at `shoot.mjs:2173` threw `EPERM` on `.headless-FIIdJa`. Read the `.err` file before calling it a failure, and remove the leftover folder.
- The page cannot take a tap judged at or past `LATE_TAP_MS` (90 ms), because `handlePointer` returns early. A row that needs a later swing must set `game.swing` itself. SHEET-18's S3 did not say so.
- A check that something redraws by itself must not use the overlay recorder's `record()`, which calls `proof.render()` and would hide a missing redraw. `listen()` in `overlay-marks.mjs` only watches; with it the no-redraw wrong version failed with 0 fills.
- The "drawn around the bat's center" wrong version looks correct when the tap is exactly on the ball and on time, since the two centers are then the same point. S1's taps are all off the ball for that reason.
- The `swing` spec's contact numbers are not comparable between runs: the same pitch was tapped 10 ms early in one run and 21 ms early in the next (`base-` and `after-shoot-swing.txt`, at-bat 1, pitch 4). Use `hit`, `follow` and `forgive` to show that contact did not change.