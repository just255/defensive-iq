DONE
review-record: 1
review-agent: a3474e00a9e091783
review-description: agent wrap successor of a229dc91d2b73433a
review-agent-start: 2026-12-16T02:17:01.133Z
review-saved: 2026-12-16T04:29:10.946665Z
review-state: none


Fix round 1 for SHEET-17 is built. "Look around" no longer throws after a contact, and a foul that loses its bat now fails `forgive`. Nothing was committed, and no git command changed anything. Paths are in `E:/dev/defensive-iq/working/view-mock-astra` unless given in full.

**What changed**
- **`index.html`:**
  - `screenRadius` measures along the camera's own right axis. The leftover `Math.max(…,0)` in `markBall` is gone.
  - The ball, pitch marker, bat, line and dot are each drawn only when their own points are ahead of the camera.
  - The bat's drawing moved into its own function, `drawSwungBat`.
- **`forgive-proof.mjs`:**
  - `forgive-youth-low` is now a foul: tap 2 in right and 9.3 in low, on time.
  - Each swing now names the contact it must make, so the foul is asserted. There are still five swings.
- **`build-17/`:** `make-mutants.py` has the new wrong version and matches the new page text. `look-around.mjs` and `look-around.sh` are the by-hand check.

**STOP conditions: neither applies**
- **Ball size at A and B:** unchanged. I compared 32 readings before and after (four levels, both cameras, three flight moments plus the review). 31 are identical and one differs by 4e-14 px. Logs: `build-17/runs/fix1c-look-before.txt` and `fix1c-look-after.txt`.
- **The three callers:** all are right. The in-flight ball rim has no guard and would throw if the ball were behind the camera, but players can't get there. "Look around" is disabled during windup and flight, and no pitch can start from it.

**By-hand check** (HS contact, "Look around", 280 px drag, then zoom to 40 m)

| | Before | After |
|---|---|---|
| Redraws that threw | 16 | 0 |
| Console errors | 10 | 0 |
| Bat drawn during the drag | stops at about 75 degrees | 15 of 15 steps |

- When zooming, the bat goes at 46 m, where part of it is already behind the camera. From 45 m in, the plate is behind the camera and none of the swing's marks draw.
- `build-17/look-around.png` is the turned view with the bat showing, and `look-around-zoom.png` enlarges it. It is turned only 6 degrees, and the bat is small because the fixed-size marker and dot cover most of it.
- From center field (`look-around-center-field.png`) the marks draw, but the marker hides the bat completely.

**Runs** (`build-17/runs/fix1final-<name>.txt`; the recorded hashes match the finished files)

| Run | rc | Result |
|---|---|---|
| `physics` | 0 | `PHYSICS: PASS 725/725` |
| `stats` | 0 | `STATS: PASS 147` |
| `forgive` | 0 | every row passes, `Console errors: 0` |
| `follow` | 0 | `Follow: PASS`, `Console errors: 0` |

**Wrong versions** (`build-17/runs/fix1mut-<name>.txt`)
- `t9-in-play-only` (bat only when `contact.kind` is `in_play`): all three T9 rows fail on the foul.
- `t7-centre`, `t9-at-tap`, `t9-untilted`, `t9-ball-over`, `t10-bat-on-miss` and `t10-bat-in-flight` still fail on their own rows.

Re-run kills: 7 re-run, 0 SURVIVED, E:/dev/defensive-iq/working/view-mock-astra/build-17/fix1-kills.txt

**Pictures:** `shots/forgive-*.png` were retaken. In the foul shot, the bat sits under the ball and touches it, with "Foul straight back" on the card. `follow` rewrote three older pictures; I put the originals back and kept the new ones in `build-17/shots-after-fix1/`.

**One rule slip:** for a few minutes two of my own headless Chrome runs overlapped, because I started one before an older run had finished. I later stopped the older run by its process ID, after confirming it was mine. Its log, `fix1b-look-after`, ends rc -1 and is not used as evidence. The final runs and the wrong-version runs each ran alone.

## LESSONS
- **A check that drives the camera directly can reach views no player can.** My first flight sweep reported 105 throws. "Look around" is disabled during a pitch (`index.html:7433`, `7198`), so its button click did nothing and the sweep used an orbit target of 0. Print the state a check runs in, and confirm the player can reach it, before reporting a defect.
- **Comparing two empty lists prints "same".** My first before/after radius comparison said `RADII SAME` with 0 readings on both sides, because the old page's run had stopped early. Count the readings first; the real comparison had 32 on each side.
- **A wait loop that times out falls through to the next command.** Mine gave up after 60 s and started a second Chrome run while the first was still going. Make the next step depend on the finished marker, not on the loop ending.
- **Fixed-size marks hide true-size ones from far away.** In `look-around-center-field.png` the 6.5 px marker covers the whole bat at 59 m. A sheet that asks for a picture of a small object should name a camera where it is visible.