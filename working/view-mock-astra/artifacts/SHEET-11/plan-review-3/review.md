**FAIL**
review-record: 1
review-agent: a7483a531fa56eaae
review-description: [SHEET-11|plan-review|r3] review plan v3
review-agent-start: 2026-12-15T02:04:19.052Z
review-saved: 2026-12-15T02:09:39.833366Z
review-state: kept
review-input: plan 12349e7246e14f8b6d63df004ce271282d239781c2469d0836a8d19107d2bb6b kept/plan.md
review-input: sheet 9bcf52c4863680c8e29f1a129559238b1451a82f8be9b1317a0cd689bc8b4532 kept/sheet.md


Plan v3 closes review 2's blocking finding: `RIG_INSTALL` after T1's `go` follows the same pattern as the strategy spec. It also closes most of review 2's backlog items. But two of the v3 changes give a worker sheet an order it can't follow without copying existing code.

**State graded:** the kept plan (12349e72…), sheet (9bcf52c4…), sheet-B1 (405160d0…), sheet-B2a (405dc6a9…) and sheet-B2b (1c736ffb…). The live `build-11/` copies have the same bytes. Code hashes are unchanged from reviews 1-2: `index.html` de56f69e…, `shoot.mjs` 7f963d5b…, `tl-blocks.mjs` 0402db54…, `physics-check.mjs` 1d423be8…. HEAD is 8877528, `git diff --stat 8877528 HEAD` is empty, and the only untracked items are `artifacts/SHEET-11/` and `build-11/`. I hashed again at 02:08:46Z and nothing had changed. I ran no node and no Chrome, and wrote nothing.

## Blocking findings

**1. sheet-B1 step 7 tells the builder to write T1's pitch start by hand. The rig helper that v3 now installs already does exactly that. The step also misquotes the block it points to.** (P1, owner bb-1506)
- **What the sheet orders:** `sheet-B1.md:106-109` says to start each pitch with `action.click()`, then `Object.assign(p,{type:proof.PITCH_TYPES[0],speed:proof.LEVELS['13u'].mph,x:0,y:0,inZone:true})`, then `kit.step(p.windupAt+1000*RELEASE+.01)`, "exactly as testRules' 'real 13U fastball' block does". It adds "The same three lines start the second pitch".
- **The helper that already does it:** `shoot.mjs:1028-1032` defines `rig.startMiddle`: "A pitch from startPitch, made the level's fastball down the middle before its release", which is `Object.assign(game.pitch,{type:PITCH_TYPES[0],speed:proof.L.mph,x:0,y:0,inZone:true})`. `:1104` exports it on `window.rig`. `:890` already calls the same start-and-release pair: `rig.startMiddle();kit.step(proof.game.pitch.windupAt+1000*proof.RELEASE+.01)`.
- **The block the sheet names doesn't match its quote:** testRules' block (`shoot.mjs:652-654`) is `action.click();action.click();` and then `Object.assign(q,{type:proof.PITCH_TYPES[0],speed:LEVELS['13u'].mph,x:0,y:0})`. It has no `inZone` and two clicks, not one.
- **A second copy in the same step:** the review step `kit.step(p.releaseAt+1000*(game.play?game.play.t_end:p.flightMs/1000+.2)+1)` ("ownerSwing's line", `sheet-B1.md:114`) would be a third copy. The rule already sits at `shoot.mjs:715` and `:746`, and those two already differ (`.2` against `.1`).
- **Open choice:** `sheet-B1.md:124-126` leaves the builder to decide how to move to the next pitch.
- **Plan text to change:** plan `:380-381`, "(as testRules' 'real 13U fastball' block does)".
- **Rules broken:** code-standard, "a second implementation of something the repo already has". Prompt gate: "must not order a copy of existing code". It is also a choice left to the builder.
- **What I would accept:**
  - T1 starts each pitch with `rig.startMiddle()` and the release step, as at `:890`.
  - The sheet says whether `proof.nextAtBat()` comes before pitch 2, as swing-rig does at `:1212-1216`.
  - The step to review either gets one shared home, or the sheet states why it stays a copy and adds a backlog line.
  - The `action.click` conditional is removed.
  - Plan §7c is updated to match.

**2. S1's path-and-resolve order can't be followed without copying physics-check's local swing helpers. The swing that S1 passes to `Contact.resolve` is never defined.** (Review-2 backlog line 1, P2, but a disproved claim: blocking under (a) and the worker-sheet gate. B2a starts as soon as this plan passes.)
- **What the plan and sheet say:** plan `:349-351` and `sheet-B2a.md:58-60` say "its `resolveAt` is the resolve call … call the TL API, do not copy them".
- **What the code shows:**
  - `physics-check.mjs` has 0 `^export` lines, and it runs its checks when imported (`loadTL` at `:31`).
  - `resolveAt` (`:408-410`) is `Contact.resolve(p, swingAt(p, type, dt, u), b)`. That `swingAt` is local (`:403-406`) and calls `swingAimed` (`:397-398`): `{ type, click_t: plate(p).t + dt - SHEET_SWING_S[type], aim, zone: SHEET_ZONE }`.
  - Those helpers are local too: `plate` `:391`, `sheetSlide` `:377`, `SHEET_SWING_S` `:303`, `SHEET_RX` `:318`, `SHEET_ZONE` `:329`.
  - The page builds the same swing shape a second way (`index.html:6615-6616`).
- **What is left open:** neither text says which `type`, `click_t`, `aim`, `zone` and batter S1 passes. B2a has to either stop or copy one of the two.
- **What I would accept:** the plan and B2a name the swing argument and the batter S1 passes, with each field's source (page value or TL). They either name a home S1 can call, or state why S1 builds the four-field object itself, with a comment that cites the other two places it is built.

## Review-2 findings: status
- **Finding 1: closed.** The strategy spec loads the rig the same way (`shoot.mjs:1546-1548`), and `RIG_INSTALL` includes `PIX_INSTALL` (`:1108`).
- **Backlog lines:**
  - **Closed:** 2, 3 (prototype rc 0; the fence equals each level's `wallFt`; `bearing_of`/`ground_distance` print -26.5651 and 335.4102), 4, 6 (T1's late-gate taps use the same expression as the gate after B1 step 3; `index.html:7050` matches the sheet's quote), 7 (pitch 1 only), 8, 9, 10, 12.
  - **Partly closed:** 1 (the right file is now named, but see finding 2).
  - **Recorded as P3 backlog:** 11.
  - **Closed, but it opens backlog line 1 below:** 13.

## Non-blocking findings: 6

### FOR THE BACKLOG
1. **Defect, Major (P2; fix in B2a): the in-memory fallback in `store.main` is no longer checked anywhere.** The "access throws" rule (plan `:128`) lives in `store.main` (`sheet-B2a.md:50-52`). v3 says "the node check never touches `store.main`" (plan `:138-139`), so neither that fallback nor the lazy getter is run. Fix: add a stats-check row in its own vm context with a `localStorage` getter that throws.
2. **Defect, Minor: `sheet-B2a.md:56` still lists `pageLevels` for stats-check.** Plan v3's 7b and the Placement row read LEVELS through `pageDecl` with `{IN}`. The sheet should say which reader supplies the level table, so stats-check doesn't end up with two readers of one table.
3. **Defect, Minor: all three worker sheets still say the plan is "(v2)"** (`sheet-B1.md:4`, `sheet-B2a.md:3`, `sheet-B2b.md:3`). It is now v3.
4. **Defect, Minor: plan `:393` is out of date.** It says 'T1 judged on time' is "the first check of the spec's first group". The first check is now 'T1 crossing in the touch area'. The kill line itself is still right.
5. **Idea, Minor: pitch 2 in T1 gets no touch-area check of its own.** 'late gate edge refused' could pass for the wrong reason. The 'accepted' row would then fail, but it would name the wrong cause.
6. **Idea, Minor: `index.html:2123` retypes `bearing_of`** (`rad_to_deg(Math.atan2(at.x, -at.z))`). This is old debt, outside this job.

## Coverage
Checks run, all at base 8877528:
- the plan v2-to-v3 diff;
- `go`, `RIG_INSTALL` and its callers;
- the rig helpers;
- `handlePointer` and `pointerTime`;
- the timing-bar DOM text;
- `playField`, `park_of`, `radius_at` and the Field helpers;
- the prototype's source, rc and output;
- physics-check's swing helpers;
- the three worker sheets.

Results: 9 v3 changes passed; 2 failed (findings 1 and 2). I did not re-grade the [after mock sign-off] parts or B3, which has no sheet.

### TEST PLAN (v2; earlier rows kept)
- T-1 to T-11: as in reviews 1 and 2. T-9 now passes on paper; T-10 fails (finding 2).
- T-12 (P1): T1 starts its pitches through `rig.startMiddle`. Wrong version: a hand-written `Object.assign` start.
- T-13 (P2): `store.main` falls back to in-memory storage when `localStorage` access throws, sets `problem` and warns once. Wrong version: an untested getter.

### FOR TASK.MD
- `shoot.mjs:890`, `:1028-1032`, `:1546-1548`, `:715`, `:746`
- `physics-check.mjs:303-410`
- `index.html:6645-6649`, `:6892-6899`, `:2022`

LESSONS
- Once a fix installs a helper library on a load (`RIG_INSTALL`), grep that library for what the sheet then orders written by hand. `rig.startMiddle` (`shoot.mjs:1028`) matched T1's three-line pitch start exactly. A plan can make a copy possible without anyone noticing, as a side effect of fixing something else.
- When a sheet says "X is the call" about a function in another script, check that script's exports and whether it runs code on import. `physics-check.mjs` has 0 exports and runs `loadTL` at top level, so its `resolveAt` was never callable from outside.