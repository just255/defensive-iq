# SHEET 17 - the Count: a forgiving tap and timing on two sliders, and a bat that lines up with the hit (P1)

**Status:** DONE - committed 2026-12-15 as "The Count: a forgiving tap and timing, and the bat on the ball (SHEET-17)"

For: builder. Rev 2 (2026-12-15): sheet review 1's 11 findings applied (`artifacts/SHEET-17/sheet-review.md`). Test plan: `artifacts/SHEET-17/test-plan.md`.

**Owner:**
- bb-1544: "What if we used the tap as a scaled offset instead of being completely realistic. Nobody would play this game if it's that punishing" and "The slide should be scaled too."
- bb-1545: "If I tap and hit the ball, that bat should line up with what our scaled data shows".
- bb-1546: "I want the bat but I want the style to match. Can you have astra do that? The bat should be behind the ball. Should we show where the sweet spot is in a subtle way?"
- bb-1541: "No need to test it. I'll test it by playing." bb-1536: no hard-coded limits; the collision itself does not change.

## What it does
1. **Tap scale** (starts at 1/3). Aim = where the ball crosses + scale x (tap - where the ball crosses), BEFORE the existing clamp to the zone. The
   farthest ball that can be reached above, below or beside the zone stays the same. Inside that reach, off-center taps connect more often, on chase pitches too.
2. **Slide scale** (starts at 1/2). Multiplies how far timing slides the bat along its length (`HitOval.slide(dt)`), never `dt` itself.
3. Both scales travel with the swing into `Contact.resolve`, which throws, naming the missing one, as it already does for a swing without a zone.
   `swingAt` takes the two scales as an argument, so it reads no new page variable; every caller passes them.
4. Unchanged: the collision, exit speeds, the swing plane, the oval's size, spray from timing, and the "Aim x in" and "x ms early" readouts, which keep
   saying what the player really did. `timing_miss` uses the scaled aim.
5. **Two sliders** in the Camera panel, right under "Hit oval": "Tap miss" and "Timing slide", 0.10 to 1.00 in steps of 0.05, shown as a percent. Each scale lives
   in its own variable and the label reads from it; a slider writes to it only on input, so 1/3 stays exact and reads "33%". A change applies from the next
   swing; a swing already made is never re-judged.
6. The page reads `?tap=` and `?slide=` (0.1 to 1, kept exactly, e.g. 0.42) and writes a moved slider back to the address, keeping its other parameters. Missing:
   the starting value, no warning. Out of range or not a number: a `console.warn` naming it, and the starting value.
7. The Hit oval debug view needs no new drawing.
8. **The bat replaces the tap marker.** In the review, whenever `contact.contact` is true (in play, foul, foul tip), draw the batter's bat where the COLLISION had
   it: the ball's center is `u.x` x `Contact.BARREL_REACH` from the sweet spot toward the tip and `off_y` x (`Bat.BAT_R` + `Bat.BALL_R`) above the bat's line, turned by the
   judged tilt. Length and sweet spot come from `Bat.of_batter(batterFor(L))`. The drawn half-width is `Bat.BAT_R` from `BARREL_REACH` before the sweet spot to
   `BARREL_REACH` past it, so the bat touches the ball on every contact.
9. **Look: Astra's `drawBat`** (bb-1546), from `build-17/bat-final.js`, copied into the page unchanged: the art, colors and subtle sweet spot are done. The builder owns
   only `place(along, across)` and the sizes `{lengthIn, sweetToTipIn, barrelRadiusIn, fullFromIn}`, where `fullFromIn` is `-Contact.BARREL_REACH` in inches. TRAP: `Bat.sweet_spot()` is a SHARE of
   the length (index.html:1601), so `sweetToTipIn` = length x (1 - share): 7.8 in on MLB, 8.25 in on Youth. The target look is
   `build-17/bat-scene/over/bat-plain-under.png`; the page that drew it is `build-17/bat-scene/bat-over.html`, mode 'E' (a mock: take its placement, not its structure).
10. **The bat covers the ball** (bb-1547, newer than bb-1546: "The ball is still behind the bat, the bat should cover the ball"; contact is on the pitcher's side of the bat). On contact the order is the
    ball at true size (`Bat.BALL_R`) at the crossing, today's pitch marker, the bat, then the tap line and dot. On a miss or a take the pitch marker draws as today.
11. A small blue dot marks the tap on every swing, hit or miss, with the existing line to the ball. On a miss no bat and no true-size ball. During flight only the
    dot shows, as the result is not known yet. The old pink bar goes; the legend's "Tap" key becomes that dot, and `--pink` goes if nothing else uses it.

## Measured (`artifacts/SHEET-17/scripts/a.txt`; the shipped `swingAt` with the scales applied in memory)
Owner's swing (0.75 in over, 1.55 in high, 49 ms early), middle-in pitch at 80.9 mph:
| Level | 1 and 1 | 1/3 and 1/2 |
|---|---|---|
| Youth | 52 mph, -20 deg | 59 mph, -2 deg |
| 13U | 56 mph, -20 deg | 81 mph, -2 deg |
| HS (page default) | 56 mph, -20 deg | 94 mph, -2 deg |
| MLB | 57 mph, -20 deg | 101 mph, -2 deg |

## Placement
The page is one self-contained file (`SHEET.md:60`: it must open from `file://`, where a module file is blocked), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Contact.resolve` / `HitOval` | Tin's contact rules | the two scales applied | the only place that knows tap, ball and timing together | any scale, any level |
| index.html `swingAt` | turns a tap into a TL swing | passes the two scales | the one caller in the page | every level |
| index.html, own pure function | new | reading one scale from the address | no DOM, so node tests it | both scales |
| index.html, own pure function | new | where the bat sits, from a contact read and a bat | no canvas, so node tests it | any level's bat, any contact |
| index.html `drawBat` | new | Astra's art | draws only, through `place` | any bat size |
| index.html `drawSweetSpot`, renamed | draws the tap marker | the dot; the bat's call | the one place the mark is drawn | hit, miss, flight |
| index.html Camera panel | debug controls | two sliders | beside "Hit oval" | both sliders share one handler |
| physics-check.mjs | contact rows | T1-T5, T7, T8, T11 | one home for contact rows; it imports `pageDecl` from `tl-blocks.mjs` to read the two pure functions | every level |
| stats-check.mjs | runs `swingAt` from node | T6; its six inputs pass 1 and 1 | the only node check that reaches `swingAt` | HS and MLB |
| forgive-proof.mjs | new | T9, T10, T12, run in the page | as `tap-timing-proof.mjs` already is | every level |
| shoot.mjs | browser runner | the `forgive` spec's entry | existing runner | - (one entry) |

## Must prove (each row fails on its named wrong version)
| id | P | Row | Wrong version |
|---|---|---|---|
| T1 | P1 | At 1 and 1 every existing contact row is unchanged | clamp before the scale; slide always halved |
| T2 | P1 | An off-middle ball, tapped off center both ways, is aimed at ball + 1/3 of the miss | scaled about the zone's middle; one axis only |
| T3 | P1 | A ball 5 in below the zone, tapped exactly, misses at 1/3 and at 1; a tap 3 in above that ball also misses at 1/3 (run it first) | clamp before the scale |
| T4 | P1 | 30 ms early and late at 1/2 slide half as far; spray and `dt_ms` unchanged | `dt` scaled; slide not scaled |
| T5 | P1 | A swing missing either scale throws, naming it | a default of 1 |
| T6 | P1 | The owner's swing through `swingAt` gives the Measured rows at HS and MLB, at both settings | scales not passed |
| T7 | P1 | The bat's outline meets the ball's circle: in play, foul, foul tip, and `off.x` past 1, at four levels | bat placed by unclamped `off.x`; by `read.centre` |
| T8 | P1 | Youth's bat measures 30 in and HS's 33 in, each with its own sweet spot | one fixed 34 in bat |
| T9 | P1 | `forgive`: points captured as they go to the canvas show the bat at T7's place, tilted, drawn after the ball and the pitch marker, so it covers them. Taps 2 in right and 1.5 in low on time; 7 in inside and 40 ms early | at the tap; at `read.centre`; untilted; ball over the bat |
| T10 | P1 | A miss and the flight draw the dot and no bat | bat on a miss |
| T11 | P2 | Address: missing (no warning), 2 and "abc" (warn, start value), 0.42 (kept) | - |
| T12 | P2 | Sliders read 33% and 50% on load; a move changes the address and the next swing, not the last | - |

## Specs with fixed swings
Run `check`, `follow`, `hit`, `swing`, `swing-rig` and `test` BEFORE the change and keep the logs. `check`, `follow` and `hit` then run at `?tap=1&slide=1`. `follow` and `hit` use a popup tap
4 in under the ball that already misses today, and `follow` crashes on it (`build-15/aftershoot-follow.err`): move that tap to one that gives a popup at 1 and 1. That is an input;
never retype an expected value to make a spec pass.

## Runs
Node checks (all six), then `shoot.mjs` specs `forgive`, `oval`, `test`, `check`, `follow`, `hit`, `swing`. Every run through `build-10/run-capped.ps1`, one Chrome at a time, each run its own log in
`build-17/`. `test` fails now and then on its real-time clock check, on the unchanged page too (P2, filed): up to 3 runs, keep them all. Never resize a real browser window.

## Fence
`index.html`, `physics-check.mjs`, `stats-check.mjs`, `forgive-proof.mjs`, `shoot.mjs`, `NOTES-tests.md` (the new spec's line), `build-17/` except `bat-art/`, `bat-scene/` and `bat-final.js`, `shots/forgive-*.png`. Comments the change
makes false are fixed with it (index.html:1505-1512, 7159-7161, 7486, 7542-7546). No commit, no push, no revert.

## Stop and report
A contact row that changes at 1 and 1; a reader of `read.aimed`, `read.centre` or `slide_m` in none of the lists below.

## Gathered
- Readers: index.html:1538-1539 (set), 7564, 7571 (debug view); shoot.mjs:265-266; contact-probe.mjs:167; physics-check.mjs:873, 965, 1004, 1071. `aimIn`: index.html 7167, 7450 and stats-record.js:82 (real tap).
- Callers of `swingAt`: index.html:7666, shoot.mjs:260 and 701, stats-check.mjs:182 (extracted at 140 with a closed list of names). Of `Contact.resolve`: index.html:7164, physics-check.mjs 447, 790, 796, 991, 1062.
- Inputs of the collision: `_head_on` uses `u_x * Contact.BARREL_REACH` (index.html:1604); the spin uses `off.y * (Bat.BAT_R + Bat.BALL_R)` (index.html:1298). `read.centre` is the forgiving oval's center, not the bat.
- `drawSweetSpot` is called in the review (7608) and the flight (7634). URL switch pattern: `query.get('oval')` (5437, 7549-7551).
- Fixed swings that change class at 1/3 and 1/2: `artifacts/SHEET-17/scripts/a.txt`, "fixed swings of the specs".
- Lessons that apply: give a row a non-default value of every input; keep every intermittent run's log.

## Calls (orchestrator's, vetoable; told to the owner)
No bat on a miss. Scale before clamp. Readouts stay real. Both scales are the same at every level. A tap on the ball now connects out to 89 ms off (52 ms today), and contact is close to 100% on strikes
(2,000 simulated HS swings with an ASSUMED 2.5 in and 25 ms error: 76% to 100% on a middle pitch, 56% to 86% 8 in outside). Stats records do not store the scales (P3, filed).

## Fix round 1 (after work review 1, `artifacts/SHEET-17/work-review-1.md`, FAIL)
1. **The review's marks never throw, in any camera** (finding 1). `screenRadius` measures along world x, so it goes negative once the camera turns or passes the plate. Fix it at its source: measure along the camera's own
   right axis, so the radius is positive for any point ahead of the camera. All three callers (7677, 7730, 7816) use it; `markBall`'s `Math.max(...,0)` goes if it is then dead. At cameras A and B the radius must not change
   (print it before and after).
2. **A mark whose points are not all ahead of the camera is not drawn** (`ahead`): ball, pitch marker, bat, line, dot, each judged by its own points. `project()` mirrors points behind the camera.
3. **One connecting swing in `forgive-proof.mjs`'s `SWINGS` becomes a foul** (finding 2), asserted to be a foul, and its picture is retaken. Keep the number of swings. The wrong version "bat only when `contact.kind` is
   `in_play`" must fail `forgive`.
4. No new test for 1 and 2. Confirm by hand in a scratch copy with the reviewer's steps: contact, "Look around", drag 280 px sideways, then zoom to 40 m: 0 console errors; the marks show whenever the plate is in front.
   Save one picture of a turned view with the bat showing as `build-17/look-around.png`.
Fence: `index.html`, `forgive-proof.mjs`, `shots/forgive-*.png`, `build-17/`, `NOTES-tests.md` if its line changes. Runs: `physics`, `stats`, `forgive`, `follow` (it draws `markBall`), plus a re-run of the earlier wrong
versions this reaches: `mutb-t7-centre`, `mutb-t9-*`, `mutb-t10-*`. Put back every other picture in `shots/`.
