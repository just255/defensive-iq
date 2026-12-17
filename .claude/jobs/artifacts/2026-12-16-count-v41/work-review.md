**PASS on the committed build (6ccda93).** My earlier FAIL was on the tree as it stood at 17:05. Both P2s have been fixed since then. I found no P1 and no bug in the page's physics or run counting. This replaces my earlier report.
review-record: 1
review-agent: a963f671d11300972
review-description: [2026-12-16-count-v41|work-review|r1] quick review of v41
review-agent-start: 2026-12-17T00:52:35.931Z
review-saved: 2026-12-17T01:13:55.015425Z
review-state: none


I re-checked at 17:13, with `index.html` at sha256 0f57e7eb and `shoot.mjs` at 96b9f513. I did not start a browser.

## P2, both fixed

1. **Late tap in the live at-bat (`shoot.mjs:682-689`, `:711`).** At 40 ms late on the outside edge, v41 turned a sure foul into a ball in play. That ended at-bat 1 early, and the contact tap never ran. The tap is now 48 ms late. In my simulation the ball was foul at 44, 45 and 46 ms. I confirmed the edit by reading it and have not seen a browser run.
2. **`real-check.mjs` did not hold several new values.** It now has 21 rows instead of 14. I put each of these back one at a time, and each now fails exactly one row (all six passed before):
   - `SPRAY_PER_PLATE_HALF` 22
   - `LAUNCH_PER_PHI` 1.1
   - normal attack 9
   - power attack 13
   - `REACT_OF_MEAN` 0.6464
   - `REACT_IF_MEAN` 0.35

## P3, still open

- **`.claude/jobs/review-later.md`, v41 item 2:** as I read it earlier, it says v40 fails `real-check`. On the 14-row version, v40 failed only the carry and direction rows and passed all five results rows. Those rows do not show that v41's results are closer to MLB than v40's.
- **`play-check.mjs:230, 274`:** this row cannot catch a page change, because `tinLeagueSettings` sets `REACT_IF_MEAN` to the same 0.35 it compares with. `real-check` now holds the page's value, so the harm is small.
- **`index.html:8097`:** the landing ring uses zero spin, by the owner's ruling, and now starts further from the real landing spot. It closes in during flight. Worth a look on the phone.

| Hit at contact | Build | Lands | Ring |
|---|---|---|---|
| Ball met square | v40 | 170 ft | 208 ft |
| Ball met square | v41 | 308 ft | 250 ft |
| Bat slightly under it | v40 | 317 ft | 316 ft |
| Bat slightly under it | v41 | 416 ft | 352 ft |

- **`index.html:1798-1799`:** found by reading; older than v41 and dormant. Upswing and lean use an unmirrored `ball.x`, so a left-handed batter's inside pitch counts as outside. The new `tilt_spray` inherits that. `BATTER` is fixed right-handed, so it does not show today.

Two earlier P3s are settled. The timing comment at `index.html:6008-6009` is corrected. The `build-41` scripts are committed, and the 22.5 MB CSV is not.

## Checked and sound

The only differences in the page since these checks are the version-independent comment at `index.html:6008-6009`.

- **Signs:** on middle pitches, right- and left-handed results mirror for spray, landing bearing and backspin.
- **Bad numbers:** 22,050 swings gave no NaN, and in-play launch stayed between -54 and 79 deg. Speed 0 and near-0 with heavy spin stay finite.
- **Pitches:** fastball and changeup flights are unchanged. The curveball moves under 0.1 in.
- **Runs:** walks, plays and home runs count correctly by reading, and third-out runs are already excluded. A simulated grand slam returned 4. There is no walk-off logic. Work the Count is kept out.
- **Retyped values:** the drawn bat, upswing label, result text and Work the Count comment all match the new values. This page has no spray chart.
- **Tin League settings:** `physics-check` and `play-check` do apply them before comparing.
- **Layout:** the five boxes fit at 390 px in `shots/batter-390.png`.

## Coverage

- **Passed on the current tree:** real 21, physics 725, play 164, pitch 9, stats 158.
- **Not run:** browser specs, the 412 x 694 look and foul-ball share. I did not re-derive the fits from the CSV.

## LESSONS
- A settings-reset helper can make an existing row compare a value with itself. `tinLeagueSettings` writes `REACT_IF_MEAN = 0.35` (`tl-blocks.mjs:153`), and `play-check.mjs:274` then checks it against 0.35. After adding such a helper, grep the checks for each value it sets.
- "The old build fails this check" does not show that each row can fail. v40 failed 6 of the 14 rows, none of them a results row, while six single-value mutants passed all 14.
- The graded files changed and were committed during this review. A background mutant run caught it when its last line read "FAIL 3 of 21" instead of "of 14". Re-hash just before reporting, and again if a late result arrives.
- Running three checks on each of 12 page copies in sequence outlasted the 170 s call. Running only the relevant check per mutant, in parallel, finished in one call.