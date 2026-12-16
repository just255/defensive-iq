FAIL
review-record: 1
review-agent: a13936bb04c18c3bd
review-description: [SHEET-17|sheet-review|r1] forgiving tap, sliders, lined-up bat
review-agent-start: 2026-12-16T01:58:56.291Z
review-saved: 2026-12-16T02:04:43.952701Z
review-state: none


There are 11 blocking findings. The core idea holds: with your formula at 1 and 1, `physics-check.mjs` prints exactly what it prints today (725/725, diff empty). Every ball in play touches the bat. The "no Chrome" rule means everything browser-side below was read or simulated in node, not run in the page.

**State graded** (hashes unchanged at 18:02): SHEET-17 `3368f317`, index.html `be9ba77f`, physics-check `cb3da731`, shoot `c8ee0265`, stats-check `ff98d78c`. My scripts ran `build-16/bat-tmp.html`, which is index.html plus your scaling patch. They called the page's own `swingAt`.

## Your three questions

**1. Does the drawn bat always touch the ball?**
- **In play: yes**, for every bat shape I tried, at all four levels, neck included. `u.x` is clamped to 3.94 in, and the tip is 7.80 to 8.25 in past the sweet spot, so the ball never sits past the end.
- **Foul and foul tip: it depends on the bat's drawn thickness**, which the sheet never states (finding 3).

**2. Is chasing as hard as today?** No. The limit of reach is unchanged, but reaching it is much easier (finding 4).

**3. Which fixed swings change?**

| Where | At 1 and 1 | At 1/3 and 1/2 |
|---|---|---|
| `check`: 5 in above / below | miss / miss | in play / in play |
| `check`: 61 ms late | timing miss | in play |
| `check`: slow clock, 6 in off | miss | in play |
| `follow`, `hit`: popup tap (-4 in) | **miss already today** | in play, 31 deg |
| `follow`, `hit`: fly tap (-1.5 in) | 34 deg | 17 deg |
| `follow`, `hit`: grounder tap (+2 in) | -25 deg | -2 deg |
| `stats-check`: +4 / +3.75 / +3 in | whiff / foul tip / foul | all in play |
| `swing`: late tap, 40 ms | in play, spray 58 | same class |
| `swing`: miss, and `swing-rig` R16 | miss | miss |

- `oval`, `owner` and `sweep` change their numbers and pictures but assert no outcome.
- `test` asserts no contact outcome. The contact rules are in `check`.

## Blocking findings

**1. The bat's look contradicts a newer owner decision.**
- bb-1546 says: "I want the bat but I want the style to match. Can you have astra do that? The bat should be behind the ball. Should we show where the sweet spot is in a subtle way?"
- Item 8 instead tells the builder to copy mode 'E'. It also quotes bb-1545 without its id.
- *Proposed:* "Look: Astra draws it (bb-1546), behind the ball. The builder owns placement, length, sweet spot and tilt. Astra supplies the outline and colors within the thickness rule below. Sweet spot: a faintly lighter 5 in stretch (vetoable). `bat-lined-up.png` shows placement only."

**2. `stats-check.mjs` breaks and is outside the fence.**
- Line 140 evaluates the page's `swingAt` with a closed list of names, so any new page variable it reads throws.
- Three of its six fixtures also change class (table above).
- *Proposed:* add it to the Fence, the Placement table and Gathered. "`swingAt` takes the two scales as an argument. `stats-check.mjs` passes 1 and 1, and its expected classes stay."

**3. "So the bat always touches the ball on a hit" has no thickness rule, and foul tips are undecided.**
- Worst gap in inches, where a plus means the bat does not reach the ball:

| Bat shape | In play | Foul back | Foul tip |
|---|---|---|---|
| Mode E (fixed 34 in) | -0.64 | -0.10 | +0.03 |
| Page's 3D bat, scaled to Youth | -0.28 | +0.15 | +0.14 |
| `Bat.radius_at`, worst level | -0.45 | +0.07 | +0.16 |

- Mode E is one fixed 34 in shape with its tip 8.5 in past the sweet spot. The level bats are 30, 33 and 34 in.
- A foul tip has `contact: true` but kind `swinging_strike`. It is neither "in play or foul" nor clearly "a miss".
- *Proposed:* "Half-width is `Bat.BAT_R` from `BARREL_REACH` before the sweet spot to `BARREL_REACH` past it. Knob and tip come from `Bat.of_batter(batterFor(L))`. The bat is drawn when `contact.contact` is true, foul tips included."

**4. "Chasing a ball off the plate is no easier than today" is false.**
- I ran 2,000 HS swings per pitch, assuming a tap error of 2.5 in each way and 25 ms of timing error (my assumption, not measured play).

| Pitch | Contact today | Contact at 1/3 and 1/2 |
|---|---|---|
| Middle | 76% | 100% |
| 3 in below | 68% | 98% |
| 4 in off outside | 73% | 98% |
| 8 in off outside | 56% | 86% |
| 8 in off inside | 45% | 71% |
| 5 in below | 1% | 0% |

- A tap on the ball now connects out to 89 ms off. Today it stops at 52 ms.
- *Proposed for item 1:* "The farthest ball that can be reached above, below or beside the zone stays the same. Inside that reach, off-center taps connect more often, on chase pitches too."
- Put the 52 to 89 ms change and near-100% contact in Calls, so the owner sees them before playing.

**5. The Measured row is MLB only, so the P1 row built on it fails at the default level.**
- Through `swingAt`, the owner's swing on an 80.9 mph pitch gives:

| Level | Today | At 1/3 and 1/2 |
|---|---|---|
| Youth | 52 mph | 59 mph |
| 13U | 56 mph | 81 mph |
| HS (page default) | 56 mph | 94 mph |
| MLB | 57 mph | 101 mph |

- Launch is -20 then -2 deg at every level.
- *Proposed:* label the table "MLB bat, 80.9 mph pitch". State the level, pitch speed and ball position in the P1 row, and name `stats-check.mjs` as its home. `physics-check.mjs` cannot reach `swingAt`.

**6. The STOP condition fires at once.**
- Unnamed readers already exist: shoot.mjs:265-266, contact-probe.mjs:167, and physics-check.mjs:873, 965, 1004 and 1071.
- *Proposed:* list them under Gathered, and stop only on "a reader in none of these".

**7. `follow` is already broken, so the 1-and-1 rule cannot rescue it.**
- Its popup tap misses today. `build-15/aftershoot-follow.err` shows the crash: "Cannot read properties of undefined (reading 'x')". `hit` has the same dead popup.
- The sheet forbids retyping expected values and gives no other way out.
- *Proposed:* "`check`, `follow` and `hit` run at `?tap=1&slide=1`. `follow` and `hit` fail on the popup before this change: move that tap to one that gives a popup at 1 and 1 (an input, not an expected value), and log the base failure."

**8. The slider cannot hold 1/3.**
- By the HTML rules for range inputs, min 0.10 with step 0.05 turns 1/3 into 0.35. `?tap=0.42` would also snap.
- *Proposed:* "The scale lives in its own variable, and the label reads from it. The slider writes to it only on input. The address keeps the exact value. A missing parameter uses the start value with no warning."

**9. Several P1 rows can pass on their named wrong version.**
- **`forgive` spec:** an on-time tap on the ball puts the tap, `read.centre` and the bat in one place. Use taps 2 in right and 1.5 in low, plus 7 in inside at 40 ms early, which reaches the neck (`off.x` 1.014).
- **Aim row:** "scaled about the zone's middle" passes if the ball is in the middle. Require an off-middle ball.
- **"DRAWN bat":** say that the spec captures the points sent to the canvas, not a value the page returns.
- **No row for bat length.** Add one: "Youth's bat measures 30 in, HS 33 in." Wrong version: one fixed 34 in bat.
- **The 1-and-1 row names no wrong version.** Use "clamp before the scale, or slide always halved".

**10. "The drawn ball" is not defined.**
- The review draws only a fixed 6.5 px marker. Mode E adds a true-size white ball that the sheet never mentions.
- *Proposed:* "On contact, draw the ball at true size (`Bat.BALL_R`) over the bat, with the existing pitch marker on top."

**11. The Placement table misses the gate.**
- `index.html` already does many jobs, and no row says why a new file does not fit. Two "Generic over" cells hold only "-" with no reason.
- *Proposed reason:* "The page is one self-contained file (SHEET.md:60)." Put the address reading and the bat outline each in its own pure function, so node can test them.
- Put the `forgive` spec in its own `forgive-proof.mjs`, as `tap-timing-proof.mjs` already is, and add it to the Fence.

## FOR THE BACKLOG
Four non-blocking findings, all Minor:
- **Defect:** citations are off by one. The `Contact.resolve` call is index.html:7164, and `aimIn` is 7167.
- **Defect:** these comments go stale: index.html:1505-1512, 7159-7161, 7486 and 7542-7546.
- **Defect:** `--pink` has no user left once the legend key changes.
- **Idea:** `contact-probe.mjs` will measure at the new defaults unless its address says 1 and 1.

## TEST PLAN (v1)

| id | Checks | Level | P | Wrong version |
|---|---|---|---|---|
| T1 | 1 and 1 leaves every contact row unchanged | unit | P1 | slide always halved |
| T2 | Aim on an off-middle ball, both axes | unit | P1 | about zone middle; one axis |
| T3 | 5 in below, exact tap, misses | unit | P1 | clamp before scale |
| T4 | 30 ms early and late: half slide, same spray and `dt_ms` | unit | P1 | `dt` scaled |
| T5 | Each missing scale throws, naming it | unit | P1 | default of 1 |
| T6 | Owner's swing through `swingAt`, at HS and MLB | unit (`stats-check`) | P1 | scales not passed |
| T7 | Bat outline touches the ball: in play, foul, foul tip, neck, four levels | unit | P1 | `radius_at` taper; `off.x` unclamped |
| T8 | Bat length and sweet spot per level | unit | P1 | fixed 34 in |
| T9 | Captured canvas: bat placed and tilted, ball over it | browser (needs canvas) | P1 | at tap; at `read.centre`; untilted |
| T10 | Miss and flight draw the dot only | browser (needs canvas) | P1 | bat on a miss |
| T11 | Address: missing, 2, text, 0.42 | unit | P2 | - |
| T12 | Sliders show 33% and 50%; a move affects only the next swing | browser (needs page) | P2 | - |
| T13 | Style matches the game | by eye | P2 | - |

**Coverage:** nothing is built, so no row has been run against a build. I ran T1's comparison and the geometry and outcomes behind T3, T6 and T7 on the scratch patch.

## FOR TASK.MD
- Decisions bb-1544, bb-1545 and bb-1546 (`decision-log.md`:1568-1570)
- `stats-check.mjs`:120-220
- `tap-timing-proof.mjs`
- `build-15/aftershoot-follow.err`
- `SHEET.md`:60
- My scripts and output: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/sr17/kit.mjs`, and `a.mjs`, `b.mjs`, `a.txt` and `b.txt` in the same folder

## LESSONS
- **A page function's readers include node checks that extract it by name.** The sheet listed one page caller of `Contact.resolve`, but `stats-check.mjs`:140 evaluates `swingAt` itself with a fixed scope. Grep `pageDecl(PAGE, "<name>"` before changing a page function.
- **Check the decision log for rows newer than the sheet's quotes.** bb-1546 changed who draws the bat, and the sheet stopped at bb-1545.
- **A measured table needs its level and bat.** `build-16/tap-scale.mjs` used the MLB bat, so its 101 mph is 94 mph at the page's default level.
- **`follow` has crashed at least since build-15** (`build-15/aftershoot-follow.err`:5), and a later sheet still listed it as a working spec.