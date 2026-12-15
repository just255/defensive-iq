**FAIL**
review-record: 1
review-agent: aa7728f7a8552001a
review-description: [SHEET-11|plan-review|r2] review plan v2
review-agent-start: 2026-12-15T01:52:41.063Z
review-saved: 2026-12-15T02:00:52.590665Z
review-state: kept
review-input: plan 214ca92c68c56164b9b7a8015818509167b9e1275102d1b1f36cda0b460e4f2f kept/plan.md
review-input: sheet 9bcf52c4863680c8e29f1a129559238b1451a82f8be9b1317a0cd689bc8b4532 kept/sheet.md


Review 1's findings 1 to 4 are closed. Finding 5 is closed on paper, but the new T1 cannot run on correct code, so the owner's timing check (bb-1506) would fail on every run.

**State graded.** Kept plan 214ca92c… (the same bytes as the live `build-11/plan-11.md`) and kept sheet 9bcf52c4…. The code hashes match review 1: `index.html` de56f69e…, `shoot.mjs` 7f963d5b…, `contact-probe.mjs` 28cb788b…, `tl-blocks.mjs` 0402db54…. HEAD is 8877528 and `git diff --stat 8877528 HEAD` is empty. I hashed at 01:52Z and again at 01:58Z, with no change.

The worker sheets changed while I was reviewing. `sheet-B2.md` (v1: `loadScripts`, `pageValue`, `cellOf`) was replaced by `sheet-B2a.md` (160edd15…) and `sheet-B2b.md` (b1791822…), and `sheet-B1.md` went from 11585 to 11747 bytes (now 91e8ee46…). I read the current versions. I ran no node and no Chrome, and wrote nothing.

## Blocking findings

**1. T1 calls `rig.tap`, but the `check` spec never installs `window.rig`. On correct code, `testTapTiming` throws "rig is not defined" before its first check.** P1, owner's pick bb-1506.
- **What the plan adds:** plan §6 L273-275 adds only `await go(testPage+'?level=13u&seed=check-94')` and one `evaluate` of `testTapTiming`. §7c L363 has T1 tap with `rig.tap(x, y, stamp)`. `sheet-B1.md:93-97` writes exactly those two lines, and `:104` destructures `{tap}=rig`.
- **What `go` installs:**
  - `shoot.mjs:62-66`: on a `/proof/` page it runs only `KIT_INSTALL`.
  - `:1112-1123`: `KIT_INSTALL` is `pageKit`, and the only global it sets is `window.kit={stop,step,sim}`.
  - `window.rig` is set only by `rigHelpers` (`:1104`) through `RIG_INSTALL` (`:1108`). That runs at `:161` (swing), `:867` (swing-rig) and `:1548`, never in the `check` block (`:316-321`).
  - `index.html` has no element with `id="rig"` (count 0), so the name can't come from the page either.
- **Effect:**
  - The `check` spec stops with a ReferenceError on correct code.
  - §6 L279's "`check` prints one more result line ('Tap timing', 6 checks)" is false.
  - The mutant run cannot produce the kill line 'T1 judged on time', so the sheet's "a mutant that drops the 50 ms fails it" is not shown.
- **Rule broken:** "A check proves something only if it can fail, and only if correct code passes it". Also the sheet's Proof addition (sheet L77-79).
- **What I would accept:** T1's load installs the rig helpers (`RIG_INSTALL` after `go`, before the `evaluate`), or T1 uses a tap that exists on that load. Plan §6/§7c and sheet-B1 step 6 must both say so.

## Review-1 findings: status
1. **Closed.** The frozen pre11 copies work:
   - `contact-probe.mjs` has exactly one `readFileSync('shoot.mjs'` (:58) and one `readFileSync('index.html'` (:372), so both replacements can hit once.
   - `shoot.mjs` reads its page only through `PAGE_FILE` (:30).
   - Shots go to their own folders.
   - The H-v8 open item is proposed, and the C sheet waits for its id.
2. **Closed.** `CENTER_DEG` is gone from the hand count. `lead-handcount.py:236-242` now uses the page's thirds with the center edge counted as center.
   - The v1 and v2 `stats-expected.json` files have identical `cases` and `now`; the only change is the new param `foulLineDeg: 45`.
   - The nearest of the 23 fixture balls sits 6.8° from ±15.
   - The prototype run is sound: `lead-proto.rc` is 0 and `.err` is empty. It printed `left left center center center right right`.
3. **Closed in the plan and in `sheet-B2a.md` step 2** (`loadPage`, `pageConst`, and `pageNumber`/`loadTL` as wrappers).
4. **Closed for the tap readers.** See backlog line 10 for the grep hits it leaves unnamed.
5. **Partly closed.** T1 now has its own load, runs first, has a named kill line and reads the page's DOM text. It is blocked by finding 1 above.

The B1/B2 ordering is sound in the current sheets: B2a reads no `fieldOfBearing`, and B2b waits for `B1.done`. The plan text is out of date on this (backlog line 4).

## Non-blocking findings: 13

### FOR THE BACKLOG
1. **Defect, Major (P2; fix before B2a starts): §7b S1 cites the wrong file for its path builder.**
   - The plan says S1's pitch paths are built "the way `pitch-check.mjs` builds its paths". `pitch-check.mjs` builds none: a case-insensitive grep for "path" finds 0 hits.
   - The real builder is `physics-check.mjs:365` (`PitchPath.make(...)`) with `Contact.resolve` at `:409`.
   - `sheet-B2a.md:59-60` says "STOP if no such path builder exists", so B2a would stop there.
2. **Defect, Major (P2; settle before B2b): the landing's bearing and distance have no named home.**
   - Plan §1b/§3 and `sheet-B2b.md` step 2 say only "`page.fieldOf`(bearing of its landing)".
   - They do not name `TL.Field.bearing_of` (`index.html:673-675`) or `TL.Field.ground_distance` (`:669-671`), so a builder may retype `atan2(x, -z)`.
3. **Defect, Major (P2; settle before B3): no way to build `page.fenceFt` in node.**
   - §1b's `fenceFt` calls the page's `playField` (`index.html:6680`). That is a function declaration, which `pageConst` cannot read, and it is on `window.proof` only in Chrome.
   - Nothing says how B3's spray render rows get a fence in node without rebuilding `playField`.
4. **Defect, Minor: plan §8 no longer matches the sheets.**
   - §8 still describes one B2 that waits for `B1.done`.
   - §7b L348-349 and §8 L385-386 also contradict each other on who re-runs the hand count. `sheet-B2b.md` step 1 now re-runs it and checks the hash.
   - Update §8 to name B2a and B2b.
5. **Defect, Minor: §2 contradicts its own load rule.**
   - §2 L132-133 says "`store.main` … made when the file loads", but that needs `record.problemOf`, which §1 L25-27 forbids reading at load.
   - `sheet-B2a.md` step 4 settles it with a lazy getter; the plan should say the same.
6. **Defect, Minor (P1 row, low odds): the "late gate edge refused" tap time is added up in a different order than the gate.**
   - T1's tap time is `q.releaseAt+q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS`. The edited gate computes `releaseAt+(flightMs+LATE_TAP_MS-CONTACT_POSE_MS)*stretch`.
   - In doubles, the tap time lands one step below the gate in 296 of 100,000 random draws (my `python -c` run). The tap would then be accepted and the row would fail on correct code.
   - Fix: build the tap time with the gate's own expression.
7. **Idea, Minor: T1 assumes its pitches cross inside the touch area.**
   - T1 taps each pitch at its own crossing but never checks that the crossing is inside the touch area.
   - The seed comment at `shoot.mjs:317-319` covers testRules' own pitches, not T1's. A wild pitch would be refused, and the failure would read as 'T1 judged on time'.
   - `proof.inTouchArea` is already exported (`shoot.mjs:1987`); assert it first with its own message.
8. **Idea, Minor: 'T1 bar' compares exact text.** It checks `style.left==='50%'`, but `timingMs` is only within 1e-4 of 0 by T1's own tolerance. Confirm on the run, or compare the number with a tolerance.
9. **Idea, Minor: name clash.** `page.fieldOf` takes a bearing, while the page's `fieldOf(play)` (`index.html:6799`) takes a play.
10. **Defect, Minor: §4 says "every hit" of its grep but drops some.** The table omits hits 6601, 7112, 7281 and 7313-7315 without saying why. They read the pitch flight, not the tap, and the plan should say so.
11. **Idea, Minor: two stamped taps.** testRules' local stamped `tap` (`shoot.mjs:589-595`) and the widened `rig.tap(x,y,stamp)` now do the same job. This is old debt, made closer by the change.
12. **Idea, Minor: `pageConst` reads less than its Placement row claims.**
    - Its bracket counter also counts brackets inside strings and comments (`lead-proto-pageconst.mjs:17-20`), so "any name declared once at line start" is wider than what it can actually read. The comment should state that limit.
    - `pageLevels` is left as a second reader of a `const`.
13. **Idea, Minor: the node check warns on every run.** In node, `store.main` falls back to in-memory storage (there is no `localStorage` in the vm context) and warns on first use in every stats-check run. Either give `loadPage` a fake Storage, or have the check state that it expects this warning.

## Coverage
- **Run:**
  - re-read every cited line in `shoot.mjs` (454 … 1356) and `contact-probe.mjs` (118, 125);
  - the tap-reader table against the grep;
  - the prototype's evidence;
  - the v1/v2 hand-count diff;
  - the console-error counting (`shoot.mjs:1972-1973`: only errors count, so §2's warn holds);
  - every caller of `loadTL` and `pageNumber` (4 live checks);
  - the three current worker sheets.
- **Results:** 7 checks passed; T1 failed (finding 1); S1's citation failed (backlog line 1).
- **Not graded:** the [after mock sign-off] parts. B3 has no sheet yet; see backlog line 3.

### TEST PLAN (v2; rows from review 1 kept)
- T-1 to T-8: as in review 1.
- T-9 (P1): T1 runs to its 6 checks on correct code in `check`. Wrong version: rig helpers not installed (a ReferenceError instead of 'Tap timing').
- T-10 (P2): S1 builds its paths with `physics-check`'s builder. Wrong version: hand-built paths.
- T-11 (P2): the spray bearing and feet come from `TL.Field.bearing_of` / `ground_distance`. Wrong version: a retyped `atan2`.

### FOR TASK.MD
- `shoot.mjs:62-66`, `:1104-1123` (`go`, `KIT_INSTALL`, `RIG_INSTALL`)
- `physics-check.mjs:365`, `:409`
- `index.html:669-675`, `:6680`
- `build-11/sheet-B1.md`, `build-11/sheet-B2a.md`, `build-11/sheet-B2b.md`, `build-11/lead-proto-field.html`

LESSONS
- The worker sheets changed during the review, and `review_keep.py` keeps only the plan and the sheet. `sheet-B2.md` disappeared (a `grep` of it returned "No such file"), and `sheet-B2a.md` / `sheet-B2b.md` appeared at 17:54 local time, after the kept plan. A finding written against the B2 sheet I read first would have been stale. The keeper should also copy `build-11/sheet-*.md`.
- A function that runs in the page uses window globals that only some specs install. Checking each global a stringified test reads (`rig`, `kit`, `proof`) against what that spec's load installs (`go` installs only `kit`, `shoot.mjs:65`) found the T1 crash without running Chrome.