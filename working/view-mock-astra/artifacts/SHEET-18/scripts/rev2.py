p='SHEET-18.md'; t=open(p,encoding='utf-8',newline='').read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:60]); t=t.replace(a,b)
r("For: builder. Rev 1 (2026-12-15).","For: builder. Rev 2 (2026-12-15): sheet review 1's 6 findings and its small ones applied (`artifacts/SHEET-18/sheet-review.md`).")
r("tapped on time, at the sliders' current scales. Moving a slider or changing the level redraws it at once |","tapped on time, at the sliders' current scales. It is the fastball `selectLevel` already throws (`middle`, index.html:8123): keep that whole pitch per level change, never throw a second one. Moving a slider or changing the level redraws it at once |")
r("none: the result is not known yet (SHEET-17 item 11) |","none, and no line for it in the corner text: the result is not known yet (SHEET-17 item 11) |")
r("`Tap here for a line drive, 2.5 in tall` (the tallest column, one decimal), or `No tap gives a line drive here` when the area is empty.","`Tap here for a line drive, 2.7 in tall` (the tallest column, one decimal), or `No tap gives a line drive here` when the area is empty. The line stays when only the camera hides the area.")
a=t.index("MLB, inches from where"); b=t.index("In all 192 cases")
t=t[:a]+"""Inches from where the ball crosses, "up" positive. A pitch is (x, y) in half-zones, and NEGATIVE y is HIGH (`NOTES-tests.md:8`). Heights are from the reviewer's 0.02 in scan (`scripts/rv18_1/h.txt`, `y.txt`):
| Pitch | Scales | Tap | Across | Tallest column |
|---|---|---|---|---|
| MLB middle (0, 0) | 1/3, 1/2 | on time | the whole touch area | 2.74 (3.01 to 0.27 below, at the ball) |
| MLB middle | 1, 1/2 and 1, 1 | on time | the whole touch area | 0.90 |
| MLB middle | 1/3, 1/2 | 75 ms late | 17 left to 9.5 right | 2.74 |
| MLB high outside (0.9, -0.9) | 1/3, 1/2 | 49 ms early | 18 left to 9.35 right | 2.68 |
| Youth low inside (-0.9, 0.9) | 1/3, 1/2 | on time | 9.35 left to 13.65 right | 9.50: about 2.65 in right of the ball the bottom edge drops at once from 2.66 to 9.41 in below, the touch area's edge |
| (0, 1.3) and (0, -1.3), 3.6 in below and above the zone | 1/3, 1/2 | on time | none | none |
| any | any | 100 ms late | none | none |

"""+t[b:]
r("is fine, if S1 passes.","is fine, if S1 passes. TRAP: the sudden step above is real, so narrowing edges only up and down leaves a false slanted edge there. A slider drag fires many events: work the area out at most once per drawn frame.")
r("| index.html, own pure function | new | the area's outline","| index.html `selectLevel` | sets a level up, throws its middle fastball | keeps that pitch for the waiting area | it already throws it | every level |\n| index.html, own pure function | new | the area's outline")
a=t.index("| shoot.mjs `oval` spec |"); b=t.index("\n\n## Must prove")
t=t[:a]+"""| overlay-marks.mjs | new | `curvePoints`, `outlineGap` and the canvas recorder (`record`, today a local inside `swingMarks`), moved out of `forgive-proof.mjs`; the recorder also keeps each fill's color; the distance to an outline's edge, for a point inside too, which `outlineGap` now reads | two specs need to read what the overlay draws: one home | any overlay drawing |
| oval-proof.mjs | new | the `oval` spec: today's rows and pictures moved from `shoot.mjs`, plus S1 to S3 and S5 | one spec per file, as `forgive-proof.mjs` and `tap-timing-proof.mjs` are; `shoot.mjs` has 2,191 lines and stays the runner | every level |
| forgive-proof.mjs, physics-check.mjs, shoot.mjs | specs, rows, runner | import the moved parts; `shoot.mjs` keeps the spec's entry | existing callers | - |"""+t[b:]
r("a tap is inside the drawn area exactly when `swingAt` at that pitch, time and scales calls it a line drive. Taps within 0.1 in of the drawn edge are skipped, and the row prints how many were inside, outside and skipped. Swings: MLB middle on time; MLB low outside 49 ms early; MLB middle 75 ms late; Youth high inside on time; MLB middle at `?tap=1&slide=1`",
"a tap is inside the drawn area exactly when `swingAt` at that pitch, time and scales calls it a line drive. Taps within 0.1 in of the drawn edge are skipped; the row prints how many were inside, outside and skipped, and fails unless both inside and outside are above 0. Swings, by coordinates: MLB (0, 0) on time; MLB (0.9, -0.9) 49 ms early; MLB (0, 0) 75 ms late; Youth (-0.9, 0.9) on time; MLB (0, 0) on time at `?tap=1&slide=1`")
r("from 2.5 to 0.8 in (+-0.1) without another event","from 2.7 to 0.9 in (+-0.1) without another event")
r("| live scales in review; no redraw on a slider move |","| live scales in review; no redraw on a slider move |\n| U1 | P2 | `physics-check`: the outline function given a made-up yes/no judge with one sudden step returns that shape, and given an always-no judge returns nothing | - |")
r("no green fill; 100 ms late","no green fill and no line for it; 100 ms late")
r("Before the change: `node physics-check.mjs`, `node stats-check.mjs` and `shoot.mjs oval`, logs in `build-18/`. After: all six node checks, then specs `oval`, `test`, `forgive`, `hit`, `follow`, `swing`.","First copy `shots/` to `build-18/shots-before/`. Then run the SAME list before and after the change: all six node checks, then specs `oval`, `test`, `forgive`, `hit`, `follow`, `swing`.")
r("`index.html`, `physics-check.mjs`, `shoot.mjs`, `stats-check.mjs` only if","`index.html`, `physics-check.mjs`, `shoot.mjs`, `forgive-proof.mjs`, the new `overlay-marks.mjs` and `oval-proof.mjs`, `stats-check.mjs` only if")
r("`NOTES-tests.md` (the `oval` line)","`NOTES-tests.md` (add a line for the `oval` spec)")
r("Any other picture a run changes goes back.","Any other picture a run changes is copied back from `build-18/shots-before/`, never with a git command. Delete that copy at the end.")
open(p,'w',encoding='utf-8',newline='').write(t)
