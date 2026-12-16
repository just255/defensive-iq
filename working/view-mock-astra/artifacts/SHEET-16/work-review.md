FAIL. The port is right, but two wrong versions of it pass every check, and no passing `shoot.mjs test` log was kept for the changed page. I found no wrong contact result in the page. The fixes are check rows and a saved log, not page code.
review-record: 1
review-agent: a1219b86480fb12c9
review-description: [SHEET-16|work-review|r1] hit oval tilt
review-agent-start: 2026-12-16T01:45:27.147Z
review-saved: 2026-12-16T01:49:33.745413Z
review-state: none


**Graded state** (same hashes at start and end, 17:45 to 17:48 PST):
- index.html `be9ba77f…3863`
- physics-check.mjs `724f4ad1…eb44`
- shoot.mjs `c8ee0265…6bf`
- SHEET-16.md `f49f6784…9cf`

HEAD moved from 3fa711a to 5cfe021 during the review. That commit touched only two notes files in `artifacts/`.

## Blocking

**1. Two wrong versions of P1 rules survive every node check (E4: "every decided rule has a row that fails when the rule is broken").** I ran both mutants through `physics-check`, `stats-check` and `play-check`, and all three still passed. The other node checks never call `Contact.resolve`.

- **a. The height term ignores the swing's own zone** (index.html:1528; sheet item 1, "4 deg per half zone of height").
  - Mutant: `HitOval.zone_y(ball.y, {bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP})`.
  - Every test swing carries exactly that zone (physics-check.mjs:336), so no row can tell them apart. The page passes each level's zone (index.html:7165), and Youth's is 0.38 to 0.84 m.
  - Youth, high and outside: the plane goes from 3.86 to 6.21 deg and the carry from 296.0 to 311.3 ft.
  - What must be true: a row with a zone other than TL's fails on this mutant.
- **b. The spin uses the swing's own 9 deg** (index.html:1567; sheet item 3, "The same angle launches the ball, as in Tin League").
  - Tin League feeds the same attack angle into its launch state (`batted_ball.gd:615`).
  - Mutant: `in_play_state(..., Swing.attack_deg(type), dt, bats)`. O15 reads only `attack_deg` and `launch_deg`, never the launch state.
  - MLB, low and inside: backspin goes from 462 to 261 rpm and the carry from 372.3 to 364.0 ft. High and outside: 476 to 669 rpm, and 336.6 to 344.2 ft.
  - What must be true: a row off the zone's middle fails on this mutant.

**2. No passing `shoot.mjs test` log exists for the changed page (work checklist: evidence that the checks really ran and pass; the sheet names `test` and `build-16/`).**
- Both kept logs of the changed page (`test.txt`, `test-run2.txt`) stop at `realClock`. The only runs there that reach "Desktop swing" and "Console errors: 0" are HEAD's (`head-test2`, `head-test3`).
- The 1 pass in 4 was not saved, so the desktop half is unproven on this page.
- What must be true: one passing log of the final page is kept. The intermittent failure itself is already filed as P2.

Falsified: both mutants reproduce on the graded hash, neither is in the filed backlog notes, and no later commit fixes them.

## Your five questions

1. **The port matches a649fb49.**
   - These all match the source: tilt sign -1, ball read with `rotated(-tilt)`, slide along the tilted bat, steeper low and inside, adaptation 0.40 to 1.20 on both terms, and aim clamped before the slide and never after.
   - The sheet's reason for leaving out Tin's outer clamp holds. By my estimate, balls within reach stay between about -7 and 24 deg, against Tin's -14.4 to 32.4.
   - The other readers (`stats-record.js`, `stats-check.mjs`, `contact-probe.mjs`, the debug view, the marker) take the judged read. None recomputes a level oval.
2. **Mutants: 23 run, 20 killed, 3 survived.**
   - **Killed, the ones you named:** tilt sign, horizontal slide, height sign, side sign, adapt fixed at 1, launch at 9 deg, clamp after the slide.
   - **Killed, others:**
     - Slide and read: slide turned the wrong way, read not turned, read turned the wrong way, `rotated` transposed.
     - Location and adaptation: adapt on height only, location read at the tap, `zone_y` off center, 4 to 5, 3 to 2, hitter's contact ignored.
     - Oval and misses: aim not clamped, oval at its own tilt, `timing_miss` on a level oval.
   - **Survived:** 1a, 1b, and the contact clamp inside `attack_for`. The last cannot matter today because contact is always 0.5.
3. **The expected values are independent.** The angles, shares and O18's distances are typed, and the geometry is written separately. The test zone is read from TL, as it was before, which is why 1a survives.
4. **A left-handed batter cannot reach the page.** `BATTER` is the constant `bats: "R"` (index.html:5426), `batterFor` only copies it, and nothing writes it. Only physics-check passes "L".
5. **Code standard: no blocking item.** No "tilt 0" wording is left in index.html or NOTES-tests.md, and `ovalRings` is fully removed.

**The `test` failures do not come from this change, judging from the code.**
- **Clock check:** it runs an untouched pitch, so there is no swing, and `drawHitOval` returns on its first line because the switch is off. `test.err` missed the release limit (442 ms late, limit 300), the same limit HEAD missed in `head-test1` (310 ms). `test-run2.err` missed the flight limit (307 ms, limit 260).
- **"Phone touch":** it needs either no swing or a phase other than review. The change touches neither the tap gate nor the phase logic. The likely cause is a touch time-stamped before `releaseAt`, which the page ignores. That is inferred, since the log was not kept.

**Shots:** in `oval-ready.png` the oval waits at mid-zone with its right end low, labeled 9.0 deg. In `oval-review.png` the solid oval has slid right and down along the tilt from the dashed one, labeled 7.5 deg. The marker turns the same way and does not break.

## FOR THE BACKLOG (3)
- Defect, Minor: contact-probe.mjs:46 predicts "foul tip (dy -0.962)" for a ball 3.7 in below the zone. The tilted oval now reads about -0.935, a foul back, at all four levels. The other dy/dx figures in that table are also the level oval's.
- Idea, Minor: `shoot.mjs oval` says "The drawn oval is not the judged one", but it compares the read with `o.shape`, never the drawn ring. A wrong turn in `ovalRing` would pass.
- Defect, Minor: SHEET-10.md:48 still says "swing-plane tilt 0" with no pointer to SHEET-16.

## Coverage
- **Re-run by me on the graded files, all pass:** physics 725/725 (contact 132/132), stats 143, play 85, pitch 9, backstop 28, pitcher 22. This matters because the saved node logs (17:40) are older than index.html (17:41).
- **Not run:** anything in Chrome, as instructed. `shoot.mjs check` and `follow` use fixed swings and the sheet does not list them. I replayed `check`'s 13U contact rows in node and they still hold.
- **Exit criteria:** E1 not met (finding 2). E2 not met for `test`, same reason. E3 met. E4 not met (finding 1). E5 not applicable, no mechanical pass was named. E6 not met. E7 met for the rows the sheet lists.
- Path probes: n/a - the change adds no path input

## TEST PLAN
| Id | Level | Check | Wrong version it must catch | Result |
|---|---|---|---|---|
| T1 P1 | unit | plane at middle and corners (O15) | either location sign, 4 or 3 changed | pass |
| T2 P1 | unit | plane by contact (O16) | adapt fixed | pass |
| T3 P1 | unit | barrel's end low (O17) | tilt sign, read not turned | pass |
| T4 P1 | unit | slide along the bat (O18) | horizontal slide | pass |
| T5 P1 | unit | launch at the plane (O15) | launch at 9 deg | pass |
| T6 P1 | unit | plane uses the swing's own zone | TL's fixed zone | **missing (1a)** |
| T7 P1 | unit | spin uses the pitch's plane | spin at 9 deg | **missing (1b)** |
| T8 P2 | browser | `shoot.mjs oval` | n/a | pass (log) |
| T9 P2 | browser | `shoot.mjs test` | n/a | **no passing log (2)** |

## FOR TASK.MD
There is no task.md. Sources used beyond the sheet:
- `batted_ball.gd:606-615`, `oval_gate.gd`, `batted_inputs.gd:73` (all at a649fb49)
- `artifacts/session-6729b300-backlog-unfiled.md`

My scratch mutants and scripts are in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv16/` (`mut.mjs`, `m1.json`, `eff.mjs`, `carry.mjs`, `cells.mjs`).

## LESSONS
- A check whose fixture uses the engine's default value cannot see code that ignores the caller's value. All swings in physics-check carry `SHEET_ZONE = {Field.ZONE_BOTTOM, Field.ZONE_TOP}` (physics-check.mjs:336), so "zone_y on the fixed zone" survived while Youth's plane moved 2.35 deg. Give at least one row a non-default value of each input.
- When one value feeds two outputs, mutate each use separately. `attack` feeds `launch_deg` (index.html:1557) and the spin (index.html:1567). The first mutant was killed by 5 fail lines and the second survived.
- Compare log times with the graded file's time. The node logs in `build-16/` are from 17:40 and index.html is from 17:41, so they had to be re-run.
- Save every run of an intermittent check under its own name. The one passing `test` run and the "Phone touch" failure were both lost, and they were the two logs this review needed.
- `pitch-check.mjs` also needs `input-tally.mjs` beside it in a scratch copy (`ERR_MODULE_NOT_FOUND`); copying `*-check.mjs` and `tl-blocks.mjs` is not enough.