FAIL
review-record: 1
review-agent: ab9ab30f9f5dca7a8
review-description: [SHEET-11|plan-review|r1] review plan v1
review-agent-start: 2026-12-15T01:37:36.632Z
review-saved: 2026-12-15T01:45:51.034966Z
review-state: kept
review-input: plan 610bf89bd954895d56b0cdef472d694b79307bbb6a0e1bbbf2b4a4d4036370bb kept/plan.md
review-input: sheet e00db7dea640d735407da527863505e9bf011666cb1538a5d4ebfd656a4295ab kept/sheet.md


I graded the kept copies, not the live files. Plan sha256 610bf89b…370bb, sheet e00db7de…295ab, index.html de56f69e…, shoot.mjs 7f963d5b…, contact-probe.mjs 28cb788b…, tl-blocks.mjs 0402db54…. The hashes were the same at 01:37Z and 01:45Z, and HEAD is still 8877528 (`git diff --stat 8877528 HEAD` is empty). I ran no node and no Chrome, and wrote nothing.

## Blocking findings

**1. The Chrome base run and the shot pairs would not compare against the base (gate 4; MUST-PLAN "how a changed shot is told apart from noise").** P1.
- **The pre-change page would run the edited harness.** Plan §7 L247-250 and §6 L233-238 run every spec on `index-pre11.html` "first", after B1 has already edited `shoot.mjs` (§8 L292-294). `PAGE` swaps only the page (`shoot.mjs:30`). The old page also exports `CONTACT_POSE_MS` (`shoot.mjs:1987`). So every edited tap lands 50 ms early on the old page. Example: the aim row tapped at `flightMs-14-CONTACT_POSE_MS` (§6, `shoot.mjs:623`) gets timingMs -64 against `tol(timingMs,-14)`, and `check` throws (`check` throws on the first failure, `shoot.mjs:579`). The swing shots on the old page are then taken at a different contact moment. The rule "a pre11 shot that differs from the committed shot beyond noise goes on the open list" would flag the base itself.
- **contact-probe cannot run on the old page at all.** It always serves `index.html` (`contact-probe.mjs:372`).
- **Both runs write to the same folder.** `shot()` always writes to `shots/` (`shoot.mjs:73`), and the plan does not say where the old page's shots are kept before the second run overwrites them.
- **One known failure has no open item.** "home's 5 H-v8 rows as in build-10/B4-home.txt" points at a log, not an open-list item id. A search for `q1230` and `H-v8` in the worktree's `.md` files finds none outside plans and progress files.
- **What I would accept:**
  - the old page runs with unedited copies of `shoot.mjs` and `contact-probe.mjs` taken before B1, or the plan states another way to run the unchanged harness;
  - each page's shots go to their own folder;
  - the H-v8 failures carry an open-item id.

**2. `CENTER_DEG = 15` retypes a value that has a home, and its edge disagrees with the page (gate 5).** P2, but this is a code-standard rule hit.
- **The value already has a home.** The page splits the fair fan into thirds in `fieldOf`: `const third = TL.Field.FOUL_LINE_DEG / 3; return bearing < -third ? "left" : bearing > third ? "right" : "center";` (`index.html:6798-6803`). That split writes the result text ("Single to left field"), which the record stores as `text`.
- **The plan types the number again.** It fixes `CENTER_DEG 15` as a mock choice (§1b L68-70, §5 L196), while §1b already reads `TL.Field.FOUL_LINE_DEG`.
- **The edge is the opposite of the page's.** The hand count makes the center exclusive (`abs(bearing(r)) < CENTER_DEG`, `build-11/lead-handcount.py:236`), and mutant M15 enshrines that. The page counts 15.0 as center.
- Call 3 does not list this split among the mock choices that stand.
- **What I would accept:** the split derived from `TL.Field.FOUL_LINE_DEG / 3` with the page's edge (or the page's rule handed over at mount), or a stated reason why the panel's split may disagree with the result text.

**3. `pageValue` and `loadScripts` duplicate existing readers, and how `pageValue` evaluates is left to the builder (gate 5; plan-review item (b); g-1511 failure behavior).**
- **Two readers of one kind of line.** `tl-blocks.mjs:66-74` already has `pageNumber` for `const NAME = <number>;`. The plan adds `pageValue` for "any `const NAME = <expr>`" (§5 L202) and says nothing about `pageNumber`.
- **A second loader.** `loadScripts` loads the TL blocks plus the stats files (§7 L252-253), which is `loadTL`'s job (`tl-blocks.mjs:18-29`) widened.
- **The values the plan wants do not fit that pattern:**
  - `BALL_R` is the third declarator on `index.html:4850` (`const PLATE_W = …, PLATE_DEPTH = 17 * IN, BALL_R = 1.45 * IN;`) and needs `IN` from `:4849`;
  - `STRIKES_FOR_STRIKEOUT = TL.Count.STRIKES_FOR_OUT` (`:4843`) needs TL;
  - `PITCH_TYPES` runs over several lines (`:4880-4884`);
  - `BATTER` is an object (`:4890`).
- **Its failure is not stated.** §2b gives `pageValue` no failure behavior.
- The placement row counts tl-blocks as one job, but its own header names three: the page reader, the seeded uniform, and the tally (`tl-blocks.mjs:1-2`).
- **What I would accept:** one page reader (`pageNumber` folded into or replaced by the new one) and one loader (`loadTL` extended), with the plan stating how expressions, multi-declarator lines and multi-line values are evaluated, and what each throws.

**4. The tap-reader table is incomplete, and two comments would become false with no planned edit (MUST-PLAN addition "every reader of the tap time"; code-standard "Nothing left behind").**
- **Missing readers.** The plan's own grep also hits these lines, and the §4 table leaves them out:
  - `index.html:6686-6690` (`simulatePlay` builds the play at `contact.t_contact`);
  - `:6752` (`beginFollow`'s `t: play.t_contact`);
  - `:7062` (the caller that passes the raw `elapsed`).
- **Stale comments.** After the change these become false, and only the comment above `swingAt` is planned for a rewrite (L159-160):
  - `:4885-4886`: "Taps count until the bare FOUL window after the ball reaches the plate". After the change, taps count until LATE_TAP_MS − CONTACT_POSE_MS.
  - `:7063`: "the animation then plays it from the tap's moment". It will play from the judged moment.
- **What I would accept:** a table row for each grep hit, with what it does after the change, and both comments in B1's edits.

**5. The T1 mutant can be killed by a different row, and one T1 clause cannot fail (sheet "Proof additions": "a mutant that drops the 50 ms fails it").** P1, because this is the owner's timing pick (bb-1506).
- **Another row can fail first.** `testRules` throws on its first failing check (`shoot.mjs:579`). With the mutant (`swingAt` without `+ CONTACT_POSE_MS`), the edited aim row (`:623`, expecting −14, getting −64) or the late row fails before T1 runs. The plan neither says where T1 sits nor requires T1's own message as the kill line (§7 L281-284).
- **One clause is constant.** `timingPhrase(0)` "on time" does not read the swing, and `timingPhrase` is not exported on `proof` (`grep -c timingPhrase` on `shoot.mjs:1987` = 0).
- **What I would accept:** T1 runs before the other tap rows, or as its own group; the recorded kill line is T1's message; the phrase clause reads `game.swing.timingMs`, or a DOM text the page writes.

## Non-blocking findings: 11

### FOR THE BACKLOG
- **Defect, Major (settle before B2/B4): the record hook would break the `check` spec.** `kit.sim` calls `finishPitch` with fake swings `{point:null, contact:{kind,contact,dt_ms,timing_miss}}` (`shoot.mjs:635-636`, `1112-1121`). With hook 1a.2 and §2b's throw, `record.of` throws inside `check`. §6's "check gains 2 rows" is then wrong. Either the fakes become complete page-shaped swings, or the contract changes, stated before B2 fixes `record.of`.
- **Defect, Major (state in the B2/B3 sheets): load order.** The stats tags go in `<head>` (1a.1), which loads before the TL blocks (`index.html:304-308` against `:392`). A stats file that reads `TL` at load would crash in the browser. The node loader runs TL first, so it would not catch this. Forbid TL reads at load, or load node in the page's order.
- **Defect, Minor: a record throw also stops the 3D scene.** A throw from the hook inside `animatePitch` (`index.html:7116`, `:7125`) skips `render()` and the next frame request (`:7136-7137`), so the scene freezes. §2b says only that "the player still sees the result".
- **Idea, Minor: pin the panel's on-time and hard-hit words to the page.** `stats-text` and the habit lean reapply the page's `Math.abs(ms) < ON_TIME_MS` rule (`timingPhrase`, `index.html:6653`). Call 3 allows reusing the value; add a row that checks both agree at ±7.99, ±8 and 0, and the same for hard-hit at 94.9 and 95.
- **Defect, Minor: `filter.select` has no levels argument.** Its signature `select(records,{kind,level,span,now})` takes no `page.levels`, yet §2b throws on a level "not a key of page.levels". It is also unstated what an unknown `kind` does.
- **Defect, Minor: S1's inputs are hand-built.** A wrong field path in `record.of` would be copied into a hand-built fixture. Build `contact` from a real `TL.Contact.resolve` call in node. M16 dies only if S1's input sets `tapMs = timingMs + flightMs − CONTACT_POSE_MS`. M17 ("balls from after") lives in the hook, not in `record.of`.
- **Defect, Minor: two rows still name the old latest tap.** The 'latest' tap at `shoot.mjs:1135-1136` and R15 at `:1356` still model `flightMs+LATE_TAP_MS`, which is no longer reachable. They still pass, but their premise is stale.
- **Defect, Minor: node runs conflict.** B1's uncapped `node --check` contradicts "B2 is the only node runner" and the orchestrator's capped-only rule. And because B1 and B2 run in parallel, B2's after-run does not cover B1's edits to `index.html`.
- **Idea, Minor: name clash.** `CountStats.math.cellOf` shares its name with the page's `cellOf` (`index.html:6544`), which does something different.
- **Defect, Minor: new pages left in the tree.** Nothing says how `index-pre11.html` and `index-mutT1.html` are kept out of the merge.
- **Defect, Minor: slow-clock factor unstated.** The `tapAhead` edit should say the 50 ms is multiplied by `stretch` (R7 runs on the Slow x4 clock).

## Coverage
- **Checked and passed:**
  - Gate 1 (placement) and gate 2 (generic column): every row is present with a stated reason, apart from finding 3.
  - Gate 3 (failure behavior): stated for each piece except `pageValue`.
  - Gate 4: the node base is verified (`build-11/base2.end`: rc 0 ×4, 725/725 with CONTACT 94/94, 85, 10, 28). Chrome is finding 1.
  - Gate 5: every §1b page value exists, checked by grep at `index.html` lines 4843-4896, 649, 636, 1548, 1995 and 6680; findings 2 and 3 are the exceptions.
  - Section 6's edits against `shoot.mjs` and `contact-probe.mjs`: the cited lines are correct.
  - Mutants M1-M15 are plausible; M7 dies because the fixture has records from the day before within 24 h (`lead-handcount.py` rows at 21:00-23:59).
  - B1 and B2 work on disjoint files; B3 follows B2.
- **Not graded:** the [after mock sign-off] parts, except where noted above.
- **Not reached:** reading `stats-expected.json` against the oracle line by line.

### TEST PLAN (v2, from the plan)
- T-1 (P1): the judged moment. A tap at flight − CONTACT_POSE_MS gives timingMs 0, "0 ms" and the marker at 50 %. Wrong version: no `+50` (mutant `index-mutT1.html`), and T1's own line must fail.
- T-2 (P1): the late gate. A tap at LATE_TAP_MS − CONTACT_POSE_MS − 1 is accepted with timingMs = LATE_TAP_MS − 1; one at LATE_TAP_MS − CONTACT_POSE_MS is refused. Wrong version: the gate left on the raw tap.
- T-3 (P1): the whip stays on the raw tap (R3live, R7, R16live). Wrong version: `poseBatter` reads `t_contact` (R7 is about 200 ms off).
- T-4 (P2): S1, record fields equal the page's values (`contact` from a real resolve). Wrong version: M16, M17, a wrong field path.
- T-5 (P2): S2, store fallbacks. Each sets `problem`, warns once, and leaves the stored bytes as they were. Wrong version: M9.
- T-6 (P2): S3-S10 against the hand count. Wrong versions: M1-M15.
- T-7 (P2): the pull/center/oppo split matches `fieldOf` at bearings ±15.0 (finding 2).
- T-8 (P2): base and after runs of the node checks and Chrome suites, using an unchanged harness for the base (finding 1).

### FOR TASK.MD
`build-11/lead-audit-taps.md`, `build-11/lead-handcount.py`, `tl-blocks.mjs`, `build-10/CPU-CAP-RULE.md`, `E:/dev/defensive-iq/working/stats-mock/stats-mock.html` (lines 318-348, 483, 549), and `index.html` `fieldOf` at 6798-6803.

LESSONS
- An "after" page run with a harness already edited for the new page is not a base. The edited taps read `proof.CONTACT_POSE_MS`, which the old page exports too, so the old page receives the new taps. Evidence: `shoot.mjs:30` (`PAGE` swaps only the page) and `:1987` (`CONTACT_POSE_MS` exported); plan §6 and §8 order. When a plan pairs pages, check which harness version each run uses.
- A "mock choice" constant can equal a page rule under another name. `CENTER_DEG 15` is `TL.Field.FOUL_LINE_DEG / 3` in `fieldOf` (`index.html:6801`), with the opposite edge. Grepping the mock's constants by meaning (the field thirds), not only by name, found it.