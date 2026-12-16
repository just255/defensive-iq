PASS. No blocking findings. I read the diff and every path it touches, opened the three shots, re-ran four Node checks, and compared old and new `Contact.resolve` results. I did not launch Chrome, so the off state and the live phases are judged from code and your logs.
review-record: 1
review-agent: a2f31d77a65aeb64e
review-description: [2026-12-15-count-oval-view|work-review|r1] hit oval debug view
review-agent-start: 2026-12-16T01:35:03.488Z
review-saved: 2026-12-16T01:37:52.311306Z
review-state: none


Graded state: HEAD 4d62605 plus the uncommitted change. Hashes were the same at the start and before the verdict: `index.html` 671492bf…, `shoot.mjs` 3afb98d2….

**1. Off by default: met**
- `drawHitOval` returns before touching the canvas when the box is unchecked (index.html:7517). The only visible difference when off is the new row in the Camera panel.
- `?oval=1` sets the box, and changing the box redraws at once (7507).

**2. True size and place: met**
- In `oval-ready.png` the barrel measures about 299 px against a 17 in zone of about 383 px. That is 13.3 in, matching the label.
- The rings use `HitOval.of_hitter(AVERAGE)` and `TAPER_X`, the same values the game judges with. The page's z = 0 is the game's contact plane (`FRONT_Z`).
- In `oval-review.png` the dashed oval sits on the tap and the solid one is 4.42 in to the right. That is correct for 20 ms late.

**3. No gameplay change: met**
- I ran 1,925 swings through HEAD and the working copy. Ignoring the two new fields, 0 results differed.
- No reader copies, compares or serializes the whole `oval` object. `stats-record.js:88-91` and the check scripts read named fields only.

**Owner-facing bugs you asked about: none found**

| Case | Result |
|---|---|
| No swing | Review draws nothing; `swing?.` is safe, and every real swing carries `contact` |
| Foul tip | Has a contact read, so it draws normally |
| Play phase, camera L | Hidden |
| Level change | `nextAtBat` clears the swing and redraws at the new zone |
| Text on a phone | The count is outside the canvas. The labels clear the "Catcher's view" tag, and by its CSS the legend's "high" position clears them too |

**Checks I re-ran:** physics 725/725, play 85, pitch 9, stats 143, all rc 0. The `test` and `oval` logs show rc 0 and 0 console errors.

## FOR THE BACKLOG
Four non-blocking items:
1. **Idea, Major, P2: the view can show the ball inside the solid barrel on a swing the game calls a miss.**
   - The timing window (`Contact.foul_window`) is a second test that the view does not show.
   - It happened in 90 of my 1,925 grid swings, counting all three rings. Example: pitch 0.3 m inside, tap at mid-plate, 65 ms early. The oval covers the ball, but the result is a swinging strike with `timing_miss` false, so the page says "off target".
   - The oval is drawn correctly, so this does not break the request. Tell the owner, or he may read it as a bug.
2. **Defect, Minor, P3:** the comment at index.html:1495 lists the `oval` read's fields and omits `aimed` and `centre`.
3. **Defect, Minor, P3:** `size.rx*TL.HitOval.TAPER_X` is written twice in the new code (7512 and 7533).
4. **Idea, Minor, P3:** the view picks `of_hitter(AVERAGE)` itself (7518), as `resolve` does (1506). If batters ever differ, the view would silently draw the wrong size. Carrying the size on the read would prevent that after a tap.

## Coverage
- **Not run:** any live browser check, because Chrome was off limits. Camera B, and the windup and flight phases with the oval on, have no shot. I judged them by code only.
- **Evidence gap:** `build-oval/` holds only the `oval` and `test` logs. The physics, play and pitch results you listed are not there; my re-run covers them.
- **`oval` check strength:** it fails if `centre` is wrong. It does not test `aimed` or the drawn pixels; the shots cover those.
- **E1-E7:** not graded one by one. There is no job sheet, and I did not open the exit-criteria file.

## TEST PLAN
| Id | Level | Row | Result |
|---|---|---|---|
| T1 | P1 | Off: nothing drawn | pass (code) |
| T2 | P1 | Contact results equal HEAD; catches any changed outcome | pass (1,925 swings, 0 differ) |
| T3 | P1 | Drawn centre is the judged centre; catches drawing the aim as the judged oval | pass (`oval` log and shot) |
| T4 | P2 | No swing, foul tip, play, camera L, level change | pass (code) |
| T5 | P2 | Labels clear the count and legend at 390 px | pass (shots and CSS) |

## FOR TASK.MD
No `task.md` exists. Sources used: the diff, `index.html`, `shoot.mjs`, `stats-record.js`, `NOTES-tests.md`, `tl-blocks.mjs`, `build-oval/` and the three shots.

## LESSONS
- The prompt said `build-oval/*.txt` held the physics, play and pitch results. `ls` showed only `oval.*` and `test.*`. List the evidence folder before relying on its summary.
- A debug view of one test can look wrong when a second test decides the result. Here the oval said hit, but `foul_window` made it a miss in 90 of 1,925 swings. When reviewing a debug view, search for outcomes that contradict the picture.