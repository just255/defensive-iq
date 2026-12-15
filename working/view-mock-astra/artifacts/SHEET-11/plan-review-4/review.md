PASS
review-record: 1
review-agent: ac255926292b11123
review-description: [SHEET-11|plan-review|r4] review plan v4
review-agent-start: 2026-12-15T02:20:09.374Z
review-saved: 2026-12-15T02:26:04.352913Z
review-state: kept
review-input: plan 418846d6cea770510512e7afd7ab211292b81230501c48c105a19a757a201e71 kept/plan.md
review-input: sheet 1d1788386ee8409d8e530f917fd3c0064439ee798443b0735950b26f13385a83 kept/sheet.md


v4 closes both of review 3's blocking findings and its backlog lines 1-5. I found nothing new that blocks, and 7 non-blocking findings. I checked every v4 change against the code at 8877528, read the source and output of both new prototypes, and walked T1 through `handlePointer`, `startPitch`, `animatePitch`, `nextAtBat` and `finishPitch` to confirm it can pass and can fail.

**State graded** (hashed at 02:20:16Z and again at 02:25:02Z, no change):
- **Plan and sheets:** plan 418846d6…, sheet 1d178838…, sheet-B1 c3da4fad…, sheet-B2a 7c31b94f…, sheet-B2b 26605d24…. The live `build-11/` copies have the same bytes.
- **Code:** `index.html` de56f69e…, `shoot.mjs` 7f963d5b…, `tl-blocks.mjs` 0402db54…, `physics-check.mjs` 1d423be8…, `contact-probe.mjs` 28cb788b….
- **Git:** HEAD 8877528, `git diff --stat 8877528 HEAD` is empty, and the only untracked items are `artifacts/SHEET-11/` and `build-11/`.
- **What I did not do:** I ran no node and no Chrome, and wrote nothing.

## Review 3 findings: status
**Finding 1: closed.**
- **Pitch start:** sheet-B1 step 7 (`:126-129`) starts each pitch with `proof.nextAtBat(); const p=startMiddle(); kit.step(p.windupAt+1000*RELEASE+.01);`. That is the swing spec's own pair (`shoot.mjs:888-890`), with `nextAtBat` first as swing-rig does (`:1212-1216`). It forbids `action.click`/`Object.assign`, and the conditional is gone.
- **Why it works:** `startPitch` clears `game.swing` (`index.html:7074`), the path is thrown at the release frame (`:7092`), and `nextAtBat` resets the count (`:7143`). So pitch 2's `!game.swing` check is meaningful.
- **Review step:** it now has one home, `kit.finish()` in `pageKit`.
  - Its `*p.stretch` matches `animatePitch`'s `elapsed=(now-releaseAt)/stretch` (`:7097`).
  - At stretch 1 the number equals ownerSwing's `:715` line.
  - `finishPitch` sets `phase='review'` on every branch.
- **Copies kept:** `hitEnd` and contact-probe's end step stay as copies, with a reason and a P3 line.

**Finding 2: closed.**
- **The reads:** S1 reads the page's own `zoneOf`, `cellOf`, `plateTarget`, `inCallZone`, `toTL`, `fromTL`, `throwPitch`, `swingType`, `batterFor` and B1's `swingAt` through `pageDecl`. I checked each scope list against the function bodies (`index.html:6539-6618`) and every one is complete. The `level = L` default is avoided by passing the level explicitly.
- **The prototype:** `lead-proto-pagedecl.mjs:72-164` applies B1's exact text (I diffed the scratch page against `index.html`: only the three swingAt hunks differ). `lead-proto3.txt` (rc 0) puts all six inputs in their classes, and `tapMs = flightMs - 50` at dt 0.
- **Line lengths:** the plan's "70, 108, 70 and 60" is true. I measured scratch lines 6614, 6615, 6617 and 6618.

**Backlog lines:**
1. Closed. S2's blocked-storage row in its own context. `lead-proto4.txt` captures the warning, and the row's assertion on the message ending fails the outside-getter version.
2. Closed (`sheet-B2a.md:57-58`).
3. Closed. All three sheets say v4.
4. Closed (plan `:440-443`).
5. Closed ('T1 pitch 2 crossing in the touch area').

Line 6 is recorded as a proposed report item.

## Other gates
- **Placement:** the new rows `kit.finish` (pageKit, the clock's home) and `rig.tap` stamp each name a file, its current jobs, why it is the home, and what it is generic over.
- **Failure behavior:** 2b covers every new piece. `kit.finish` throws a TypeError with no pitch, so it does not fail silently.
- **Base run:** node base2 is recorded. The Chrome base uses frozen copies, and each known failure has an open item or a proposed one.
- **Open choices:** the worker sheets leave none open on a P1 path.

## Non-blocking findings: 7

### FOR THE BACKLOG
1. **Defect, Minor (P3): `kit.finish`'s list of copies is incomplete.** The plan names `hitEnd` and `contact-probe.mjs:169-171`. It misses three more steps that end a pitch with no play: `contact-probe.mjs:109` (`p.releaseAt + (p.flightMs + LATE_TAP_MS) * p.stretch + 1`), `shoot.mjs:668` and `shoot.mjs:687`. Its own "200 ms past the plate" margin also differs from the page's pitch end (`flightMs+LATE_TAP_MS`, `index.html:7116`). These need a stated reason or a fold.
2. **Defect, Minor (P3): nothing checks `kit.finish`'s slow-clock term.** Its comment says "on the slow clock too", but `*p.stretch` is only ever run at stretch 1 (T1, ownerSwing).
3. **Defect, Minor (P2): the throw contracts of `pageDecl` and `loadPage` (plan 2b `:158-162`) have no row in stats-check.** Only the prototype ran them. Planned rows read values only.
4. **Defect, Minor (P2): S1's pitch speed is a fourth copy of the page's speed rule.** S1's `speed: level.mph * PITCH_TYPES[t].speedRatio` (plan `:367`) repeats `index.html:6572` (makePitch), `shoot.mjs:1036` (`rig.throwAt`) and `:736` (hitCase). The page has no function home for it.
5. **Defect, Minor (P2): S1's class assertion is only partly defined.** The plan gives the fields per row, but not the classifier for 'in play fair' (the landing bearing is unstated). A classifier written in the check could later duplicate B2b's `math.outcomeOf`.
6. **Defect, Minor: plan `:519-520` cites `lead-proto3.txt` for "70, 108, 70 and 60".** That output prints `[108,73,88,70,108,70]`, where the first three are unrelated page lines matching `/judged/` and the 60 is absent. The claim is true (I measured it), but the cited output does not show it.
7. **Idea, Minor: `SHEET-11.md` has no case table with case ids (pre-send checklist item 16).** The test-plan rows below therefore cite sheet lines.

## Coverage
**Checks run:**
- the v3-to-v4 diffs of the plan and the three sheets;
- `pageKit`, `rigHelpers` (`tap`, `startMiddle`, `throwAt`), testRules' tap, the `check` spec, ownerSwing and hitCase;
- the page's `handlePointer`, `startPitch`, `animatePitch`, `nextAtBat`, `finishPitch` and the timing bar;
- S1's page functions and constants;
- the `physics-check` citations;
- both prototypes (source and output) and the scratch-page diff;
- the claim_check flags;
- a sweep of the review-step class.

**Results:** all v4 changes passed.

**Not graded:** the [after mock sign-off] parts, B3 (no sheet yet), and `stats-expected.json` line by line.

### TEST PLAN (v3; row ids kept)
The sheet has no case ids, so `basis` cites `kept/sheet.md` lines.

| Row | Pri | Check | Basis | Status |
|---|---|---|---|---|
| T-1 | P1 | A tap `CONTACT_POSE_MS` early gives 0 ms, "0 ms" and the marker at 50%. Wrong version: `judged = elapsedMs` (`index-mutT1.html`) stops on 'T1 judged on time' | sheet:78-79 | Planned (7c), can fail. Not run: Chrome gate |
| T-2 | P1 | Late gate edge: refused at the gate's own expression, accepted at -1 ms. Wrong version: the gate left on the raw tap | sheet:64-65 | Planned. Not run |
| T-3 | P1 | The whip stays on the raw tap (R3live/R7/R16live). Wrong version: `poseBatter` reads `t_contact` | sheet:61-64 | Planned. Not run |
| T-4 | P2 | S1: record fields equal the page's values; M16, M17 | sheet:82-83 | Planned. Inputs proven by `lead-proto3.txt` |
| T-5 | P2 | S2 store fallbacks | sheet:41-42 | Planned |
| T-6 | P2 | S3-S10 against the hand count, M1-M15 | sheet:82-83 | Planned |
| T-7 | P2 | Pull/center/oppo by `fieldOfBearing`, ±15.0 counts as center | sheet:59 | Planned. Prototype field line passes |
| T-8 | P2 | Base and after runs on an unchanged harness | code-standard "Checks stay true" | Node base2 done. Chrome planned (7a) |
| T-9 | P1 | T1 runs with `RIG_INSTALL`. Wrong version: a ReferenceError | sheet:78 | Passes on paper |
| T-10 | P2 | S1's pitches and swings come from the page's own `throwPitch`/`swingAt`. Wrong version: a hand-built path or swing literal | sheet:59 | Passes on paper (reworded for v4) |
| T-11 | P2 | Spray bearing and feet from `TL.Field` | sheet:59 | Passes on paper |
| T-12 | P1 | T1 starts through `rig.startMiddle` and ends through `kit.finish`. Wrong version: a hand-written start or end step | code-standard | Passes on paper |
| T-13 | P2 | `store.main` falls back to in-memory storage, with `problem` and one warning | code-standard "No silent failure" | Planned (S2, `lead-proto4.txt`) |
| T-14 (new) | P3 | `kit.finish` reaches review at stretch 1 and at stretch 4 | unit, new function | Stretch 1 only (backlog 2) |
| T-15 (new) | P2 | `pageDecl`/`loadPage` throw on missing, duplicate, unended and failing declarations | unit, plan 2b | No row (backlog 3) |
| T-16 (new) | P2 | Each S1 input asserts its class first | plan 7b | Planned; the fair-row classifier is unstated (backlog 5) |

### FOR TASK.MD
- `shoot.mjs:577-590`, `:984-1003`, `:1029-1036`, `:1109-1122`, `:316-322`, `:668`, `:687`
- `index.html:6539-6618`, `:7041-7150`, `:6888-6899`
- `contact-probe.mjs:104-110`, `:166-171`
- `build-11/lead-proto3.txt`, `build-11/lead-proto4.txt`, `build-11/lead-proto-b1page.html`
- `artifacts/SHEET-11/plan-review-{1,2}/review.md` (rows T-1..T-11)

LESSONS
- When a fix gives a copied line a new home, sweep the class by what it does, not by its text. Grepping `t_end` found the two copies the plan named. Grepping `kit.step(` for steps that end a pitch found three more (`contact-probe.mjs:109`, `shoot.mjs:668`, `:687`) that end a no-play pitch through `LATE_TAP_MS` and share no text with the moved line.
- A prototype that prints line lengths through a word filter also measures unrelated lines. `lead-proto-pagedecl.mjs:92` filters `/judged|tapMs/` over the whole page and printed 108, 73 and 88 for pre-existing lines. It never printed the plan's "60". Measure the cited lines yourself (`grep -n` plus length on the scratch page) before accepting a number "the prototype measured".