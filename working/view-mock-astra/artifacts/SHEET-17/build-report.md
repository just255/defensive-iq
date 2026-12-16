DONE
review-record: 1
review-agent: a3474e00a9e091783
review-description: agent wrap successor of a229dc91d2b73433a
review-agent-start: 2026-12-16T02:17:01.133Z
review-saved: 2026-12-16T03:42:57.114056Z
review-state: none


SHEET-17 is built. Every T row passes, and each P1 row was shown failing on its named wrong version, with one exception under T1. Nothing was committed or pushed. All paths are in `E:/dev/defensive-iq/working/view-mock-astra` unless given in full.

**What is now true**
- A tap's miss counts 1/3 and the timing's slide counts 1/2. The tap is scaled before the clamp to the zone. "Aim" and "ms early" still show what the player really did.
- Two sliders, "Tap miss" and "Timing slide", sit under "Hit oval". They read and write `?tap=` and `?slide=`, and a change applies from the next swing.
- On contact, the batter's bat is drawn where the collision had it, over the ball (bb-1547). On a miss, a take or in flight there is no bat. A small blue dot marks the tap.
- `drawBat` matches `build-17/bat-final.js` line for line, apart from `export`.

**T rows**

Wrong-version logs are `build-17/runs/mut-<name>.txt` for node and `mutb-<name>.txt` for the browser.

| Row | Result | Wrong version and how it failed |
|---|---|---|
| T1 | pass, all 134 older contact rows | `t1-slide-halved`: 7 rows fail (O4, O13, O18). "Clamp before the scale" cannot fail here, see below |
| T2 | pass | `t2-zone-middle`, `t2-one-axis`: both T2 rows fail in each |
| T3 | pass | `t3-clamp-first`: both 1/3 rows become `in_play` |
| T4 | pass | `t4-dt-scaled`: spray 13.5 instead of 27.0 deg. `t4-slide-full`: slides 0.1685 m, not 0.08425 |
| T5 | pass | `t5-default-1`: "no throw", both scales |
| T6 | pass: HS 56 and 94 mph, MLB 57 and 101 mph | `t6-not-passed`: 56 and 57 mph where 94 and 101 are expected |
| T7 | pass at four levels | `t7-unclamped`: 8 rows fail, bat 5 cm off. `t7-centre`: 28 rows fail |
| T8 | pass: Youth 30.000 in, HS 33.000 in | `t8-fixed-34`: all four levels fail |
| T9 | pass, bat ends 0.0000 px off | `t9-at-tap`, `t7-centre`, `t9-untilted`: place fails on 4 of 4 swings. `t9-ball-over`: order fails on 4 of 4 |
| T10 | pass | `t10-bat-on-miss`: the miss row fails. `t10-bat-in-flight`: all 5 flight rows fail |
| T11, T12 | pass (P2) | none named |

**T1's exception:** at scales 1 and 1, clamping before or after the scale gives the same aim, so that version cannot fail T1. T3 catches it.

**Final runs on the finished files** (`build-17/runs/final-<name>.txt`)

| Run | rc | Final line |
|---|---|---|
| `physics` | 0 | `PHYSICS: PASS 725/725` (contact 183/183, 49 new rows) |
| `stats` | 0 | `STATS: PASS 147` |
| `play` | 0 | `PLAY: PASS 85` |
| `pitch` | 0 | `PITCH: PASS 9` |
| `pitcher` | 0 | `PITCHER: PASS 22` |
| `backstop` | 0 | `BACKSTOP: PASS 28` |
| `forgive`, `oval`, `hit`, `swing`, `swing-rig`, `test1` | 0 | `Console errors: 0` |
| `follow` | 1, then 0 in `final3-follow` | `Follow: PASS`, `Console errors: 0` |
| `check` | 1 in all three runs | `Console errors: 0`; output identical to the BEFORE log |

- **`check` still exits 1, and this change is not the cause.** Every row passes. The exit code comes from `shoot.mjs` failing to delete Chrome's profile folder (EPERM). Unchanged HEAD in a scratch copy fails the same way, 3 of 3 (`headcopy-check1` to `3`). `shoot.mjs:2190` needs its own fix, which I left alone.
- **BEFORE runs** (`before-*`): all six node checks, `check`, `hit`, `swing` and `test` gave rc 0. `follow` gave rc 1 from the known popup crash. `swing-rig` gave rc 1 from the same cleanup error.

**Specs and popup tap**
- `check`, `follow` and `hit` moved to `?tap=1&slide=1`.
- The popup tap is now 2.5 in under the ball, not 4. At 5 ms early it gives 62 mph, 52.9 deg, "Popout to CF". `follow` no longer crashes.

**Captures**
- New: `shots/forgive-low.png`, `forgive-early.png`, `forgive-youth-low.png`, `forgive-youth-early.png`, `forgive-miss.png`, `forgive-sliders.png`. I looked at four of the final set; the bat covers the ball and the style matches.
- The specs also rewrote 18 older shots outside the fence. I put the originals back and saved the new ones in `build-17/shots-after/`. So the older `hit`, `swing`, `follow` and `oval` shots in `shots/` still show the page before this change.

**Diff:** 5 tracked files, +504 / -77.
- `index.html`: scales, sliders, bat, dot.
- `physics-check.mjs`: T2-T5, T7, T8, T11.
- `stats-check.mjs`: T6.
- `shoot.mjs`: the `forgive` entry and the three moved specs.
- `NOTES-tests.md`: the new spec's line.
- New: `forgive-proof.mjs`, `build-17/run.sh`, `build-17/make-mutants.py`.

**Self-review:** I searched for repeated numbers and leftover names. The barrel reach, bat and ball radii and 30 ms slide were typed in two check files; they now live once, in `forgive-proof.mjs`. No `drawSweetSpot`, `--pink` or old pink color remains. I did this before the wrong-version and final runs.

**Noticed, not asked for**
- On contact the bat mostly or fully hides the pitch marker, while the legend still says "Plate crossing". That follows from bb-1547.
- "Timing slide" wraps to two lines in the panel at phone width.
- `contact-probe.mjs` is outside the fence, and will now measure at 1/3 and 1/2 unless its address sets `tap=1&slide=1`.

I closed tracker task T1 with `final-forgive.txt` as its proof.

## LESSONS
- **A named wrong version can equal the right one at the row's own inputs.** T1 runs at 1 and 1 and names "clamp before the scale", but `ball + 1 x (clamp(tap) - ball)` equals `clamp(ball + 1 x (tap - ball))`. Work each wrong version through at the row's inputs when writing the sheet.
- **`shoot.mjs check` can exit 1 with every row passing.** `final-check.err`, `final2-check.err` and `final3-check.err` all show `EPERM, Permission denied: ...\.headless-*` from `rmSync` at `shoot.mjs:2190`. Unchanged HEAD did the same 3 of 3 (`headcopy-check*.err`), though `before-check` exited 0. Read the rows as well as the rc, and compare with a HEAD copy before blaming the change.
- **The browser specs rewrite older pictures in `shots/`.** `follow`, `hit`, `swing` and `oval` changed 18 files outside this sheet's fence. One of them, `oval-switch.png`, is untracked, so `git diff` did not list it; comparing with a saved copy of the folder did. Save `shots/` before the first run and compare files, not git status.