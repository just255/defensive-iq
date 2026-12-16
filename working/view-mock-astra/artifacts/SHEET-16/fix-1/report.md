DONE. SHEET-16 fix round 1 is built: both new rows catch their mutants, all six node checks pass, and one passing `test` log is kept.
review-record: 1
review-agent: a446f06822f94bc7c
review-description: [SHEET-16|fix|r1] two check rows and a kept test log
review-agent-start: 2026-12-16T01:49:51.229Z
review-saved: 2026-12-16T01:53:37.380415Z
review-state: none


**Changed:** only `E:/dev/defensive-iq/working/view-mock-astra/physics-check.mjs`, now sha256 `cb3da731…2131`. It has rows O19 and O20, the helpers `sheetSquareSpinRpm` and `lowInside`, and typed constants. `swingAimed` and `resolveOnBall` take an optional zone that defaults to the old one, and O18 now uses `lowInside`.

**New rows**

1. **`O19 tilt: in Youth's zone a ball high outside is swung at on a 3.4 deg plane`**
   - **Expected:** 3.4 deg, typed. The ball is at the zone's top (0.84 m) and the plate's outside edge, so 9 - 0.8 x (4 + 3) = 3.4.
   - **On mutant 1a:** `FAIL O19 tilt: in Youth's zone a ball high outside is swung at on a 3.4 deg plane: attack 5.80119229186379`. This agrees with the hand figure for TL's zone, about 5.80.
2. **`O20 tilt: square contact low inside spins off the pitch's plane, NOT the swing's own`**
   - **Expected:** -510.168 rpm (negative is topspin) on the 14.6 deg plane. The swing's own 9 deg would give -746.081.
   - **Derivation:** a closed form written in the check, not a call to `Spin.of_contact`: spin out = spin in + 0.40 x 5/7 x slip / ball radius. Slip is the pitch's fall, minus its spin's surface speed, minus the bat's rise on `sheetAttack`'s plane.
   - **Still from the port:** the pitch's speed, fall and incoming spin, and the exit speed from `modelExitMph`, as in the existing rows.
   - **On mutant 1b:** `FAIL O20 tilt: square contact low inside spins off the pitch's plane, NOT the swing's own: in_play, -746.0810959921705 rpm vs -510.168103967624, own plane -746.0807930538099`

physics-check prints `FAIL`, not `[FAIL]`. Each new row is the only line that fails on its mutant.

**Mutants:** 23 run, 22 killed, 1 survived, 0 bad anchors. The survivor is "contact not clamped in attack_for", the one the review says cannot matter while contact is always 0.5.

**Node checks** (final files, all exit code 0, logs `build-16/fix-1-<check>.txt`)

| Check | Result |
|---|---|
| physics | 725/725, contact 134/134 (was 132) |
| stats | 143 |
| play | 85 |
| pitch | 9 |
| pitcher | 22 |
| backstop | 28 |

**`shoot.mjs test`:** run 1 passed, exit code 0, through "Desktop swing" and "Console errors: 0". The log is `E:/dev/defensive-iq/working/view-mock-astra/build-16/fix-1-test-run1.txt`. I stopped there, so this says nothing new about the intermittent clock failure (P2).

**sha256 of index.html:** `be9ba77fb48e5038da56c42da9b3748802732d6ab40d3ae65799d14a789d3863` at start and end. `shoot.mjs` is also unchanged (`c8ee0265…6bf`).

**Self-check:** I compared my diff with the rest of the file for repeated code. That led to `lowInside` (the same pitch was built in O18 and O20) and the zone parameter on `resolveOnBall`. I then re-ran the mutants and all six checks on the final file.

**Not asked:** SHEET-16's Placement table still says "rows O15-O18"; it is now O15-O20. The sheet is outside my fence.

Tracker task T1 is closed, with the mutants file as proof.

Re-run kills: 23 re-run, 1 SURVIVED, E:/dev/defensive-iq/working/view-mock-astra/build-16/fix-1-mutants.txt

## LESSONS
- A contact row met square (offset 0) makes the bat-ball spin formula collapse to one line, so a check can hold an independent expected value instead of calling the port. The closed form and the port differed by about 0.0003 rpm on the 9 deg plane (-746.0807930538099 against -746.0810959921705, `build-16/fix-1-mutants.txt`).
- Review your own diff for copies before the evidence runs. I ran the mutants and all six checks, then found a repeated pitch expression and a wrong word in a comment ("backspin" for a ball with topspin), and had to run everything again because the file's hash had changed.