FAIL
review-record: 1
review-agent: a84954edc992efdcc
review-description: [plan-9-p2|plan-review|r5] review phase-2 plan
review-agent-start: 2026-12-14T15:13:00.666Z
review-saved: 2026-12-14T15:23:29.154872Z
review-state: kept
review-input: plan 54845726dce597bf0f15a580d5f2f0b161fcb869b8992fb48490cd4b61a8ea06 kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


**Verdict.** I built B1's merge in a scratch copy from the sheet's exact edits and ran the node rows and mutants on it. Four blocking findings. The worst is that B1 step 1 breaks `pitch-check.mjs`, so B1's own check C3 fails.

**State graded** (07:13 and again 07:21 PST, 2026-12-14; unchanged throughout)
- plan-9-p2.md a3d39aff, SHEET-9.md d781d792, sheet-B1/B2/B3 f5a8442e / 6ca8cdcf / b645a0a1.
- index.html 87f67b61, park-home.js f72f699e, park-preview-build.mjs 44b596ac, park-shoot.mjs 0c0a2efe.
- Graded at the second hash only: shoot.mjs d3d56c9f, pitch-check.mjs e3ab3521, play-check.mjs 48c2bf1e, tl-blocks.mjs 22d643ce. Scratch copies of all four were taken at the start.
- HEAD is 86c57f2. `git status` shows only shots/ PNGs, OVERNIGHT-CALLS.md and untracked phase files; nothing in the graded set changed.

## Blocking (4)

**1. P1. B1 step 1 (`homeEdits`) breaks pitch-check's reader of the LEVELS table. The plan's re-grep (P2-5) and change 4 miss this reader.** Rules: (a), a claim a command disproves; the code standard's "a second implementation of something the repo already has".
- `pitch-check.mjs:70` reads the rows with `/^\s*"?(\w+)"?:\s*\{ label: "[^"]+",.*zone: .../gm`. That pattern needs `{ label:` straight after the brace.
- `homeEdits` puts `backstopFt: N,` first in each row (`park-preview-build.mjs:38`), so the rows become `  youth: { backstopFt: 25, label: "Youth", ...`.
- Run on my scratch merge, `node pitch-check.mjs <merged>` prints `[FAIL] P3 ... the LEVELS regex found []`, `[FAIL] P4 ...`, `PITCH: FAIL P3 P4`, rc 1. On the base copy it prints `PITCH: PASS 10`, rc 0.
- B1's C3 (`PITCH: PASS 10`) would therefore fail and stop the builder, and the suite's `physics` spec runs pitch-check (`shoot.mjs:193`).
- Change 4 says `pageLevels` is "one reader". `countZones` is already a second reader of the same text.
- The cause: phase 1's dry run was on a frozen copy from before SHEET-8, which is when `pitch-check.mjs` arrived.
- **What must be true:** the plan lists every reader of the LEVELS text. After the merge PITCH still passes 10. One shared reader serves pitch-check, play-check and backstop-check.

**2. P1. H-v8 demands exactly 0 differing pixels, but the plan's own data shows A-13u changes with its position in the run. In the full suite, `home` runs last.** Rules: (c), a check must pass correct code; checks.md, "a check fails correct code when it demands exact equality".
- `plan.md:19-25` and `artifacts/SHEET-9/p2/base-rerun-vs-v8.txt:1`: in the full base run, A-13u differed from HEAD by 3 px (`max delta 1`).
- The two standalone runs `det/r1` and `det/r2`, `shots-v8/A-13u.png` and HEAD's copy all have md5 e59264a3. So the standalone run (A-13u first) and the full run (A-13u third) give different pixels.
- B3 step 5 puts `home` at the end of the default list, so in L1's full suite H-v8 runs at about position 22. No run has shown 0 px there.
- Under `plan.md:98-100`, an H-v8 failure the wall does not explain is a STOP for you.
- **What must be true:** the run H-v8 is graded in takes its shots at the same run position as the reference, or the plan states which run's H-v8 counts and why correct code passes it there.

**3. P2. B2's `flyFrom` writes out the page's launch formula a second time.** Rule: the code standard's "Shared logic lives in one place" (a second implementation of something the repo has).
- `sheet-B2.md:26-27` prescribes velocity `speed * (cos(up) sin(h), sin(up), -cos(up) cos(h))`.
- `index.html:1282-1287`, `Launch.launch_velocity(mph, launch_deg, spray_deg)`, returns `(sin(sa) v cos(la), v sin(la), -cos(sa) v cos(la))`. That is the same formula, in mph, and it is exported as `TL.Launch`.
- **What must be true:** backstop-check builds its launch velocity through the page's `Launch.launch_velocity`.

**4. P2. `pageLevels`' `tlSpots` has no reader and repeats a page rule.** Rule: the code standard's FAIL items "dead code" and "logic duplicated".
- `sheet-B1.md:123` (`tlSpots = (key === "mlb")`) and `plan.md:159` return it.
- Nothing in the plan reads it. play-check takes only `backstopFt`. backstop-check passes rows to `park_of`, which never reads `tlSpots` (only `simulate` at `:4029` and `Defense.place` at `:2518` do).
- It repeats `index.html:6078` (`tlSpots: level === LEVELS.mlb`).
- **What must be true:** `pageLevels` returns only fields something reads.

## Answers to the five questions
1. **Phase-2 items and MUST-PLAN 2-5.**
   - P2-1 to P2-4 are settled.
   - P2-2 holds on a real run: my prototype of K6 gave 28,392 steps, 8,939 non-null on 9 edges, 0 differ; M10 gave 66.
   - Every line the P2-5 table cites prints what it says (checked with awk). The re-grep missed pitch-check (finding 1).
   - MUST-PLAN 2: the apply works (750,194 to 773,634 characters), and the `parkHome` block matches park-home.js lines 4-428 byte for byte (both md5 377745f9).
   - MUST-PLAN 3: on my merge, K1-K5 pass at every level, and the play-check diff is empty (`PLAY: PASS 85`).
2. **Can each check fail; does each mutant fail its named row?** On the prototype, M2, M3 (K1 finds no speed), M5 (K2 ends `stopped`; K4 finds 94 and 73 balls at rest in the strip), M7, M8 (K3), M9 (K5), M10 (K6) and M13 (K7) each fail exactly the row the plan names. M14 throws in `pageLevels`, which K0 must catch as B2 says. M1, M4, M6, M11 and M12 I traced by reading: `sky` is not scaled, `mesh(parent, geo, mat, ...xyz)` matches M12's call, and M12's boxes sit inside the center-field views' frustum.
3. **Do B1's edits compile against the real text?** Every B1 anchor occurs exactly once, except the `simulate()` comment (see the backlog). Step 8's regex on the merged rows gives Youth 25, 13U 60, HS 60, MLB 60. The 11-space continuation lines do not match. C5's counts come out as stated on the merge.
4. **Code-standard problems the plan creates:** findings 1 (second reader), 3 and 4.
5. **Changes from plan-9 v5:** change 4 is false (finding 1). Change 2 is not carried by any builder sheet (backlog). Change 6 is a question for you (backlog). Changes 1, 3, 5 and 7 are fine.

## Non-blocking: 11
FOR THE BACKLOG
- **Defect, Major.** Change 2 says the `physics` spec runs `backstop-check.mjs`, but no builder sheet adds it to `shoot.mjs:193`, and B3 forbids edits outside its items 1-4.
- **Defect, Major.** Browser mutants run with `PAGE=` write `shots/A-13u.png` and the rest, plus every `home-*` shot, into `shots/`. L1 runs the mutants last, so the delivered shots can be mutant output.
- **Defect, Minor (P3).** B1 step 5's comment anchor `field = {baseFt, wallFt, fenceH, tlSpots}` is not in the page. The real text at `:4024` has backticks around `field`, so the builder will stop on it.
- **Defect, Minor (P3).** The new `park_of` header comment line would be over 120 characters; the sheet leaves the rewrap to the builder.
- **Defect, Minor (P3).** T22 (and B3's C3) greps `span\|covered`, which already has 12 hits on the base (`shoot.mjs:238`, `:1379`). As a grep it cannot fail; only reading it can.
- **Defect, Minor (P3).** `plan.md:190` says shots come "after `kit.stop()`", but B3 never installs `pageKit`.
- **Defect, Minor (P3).** `plan.md:180` names the views `look-<lv>`; B3 and `plan.md:191` name them `home-look-<lv>`.
- **Defect, Minor (P3).** B2 says `TL.U`. TL has no `U`; the value is at `TL.Units.M_TO_FT` (`index.html:1524`).
- **Idea, Minor.** backstop-check types `fenceH` 3.0 ("play-check's value"); the page's home for it is `FENCE_H`. play-check keeps its typed `baseFt`/`wallFt` beside `pageLevels`. Both are older debt.
- **Idea, Minor (question for you).** L2 deletes `park-home.js` and `park-home-preview.html`. They are untracked, and they are Astra's deliverables. The sheet sends look problems back to Astra, who writes only `park-home.js`.
- **Idea, Minor.** The half-width formula exists three times (`BACKSTOP`, backstop-check, `backstopFace`). This is deliberate, so the checks measure against a second source, but it is worth recording.

## Coverage
- **Run on the scratch merge:** B1 steps 1-6 and 8, K0-K7, the play-check diff, pitch-check (merge and base), and 9 node mutants. All rows passed on correct code except pitch-check.
- **Not run:** `shoot.mjs` and Chrome, as instructed. The H-* rows were traced by reading only.

## TEST PLAN (v5)
| id | P | check | wrong version it catches | status |
|---|---|---|---|---|
| T1/T2 | P1 | H-B1 face = table = physics within 1 cm, width, coverage | M1, M4, M6 | traced |
| T3 | P1 | K1 one wall event, z = D-(R+clear), ends `stopped` before D | M2, M3 | prototype pass; mutants fail it |
| T4 | P1 | K2 over the net ends `out_of_play` with mode `net` | M5 | prototype pass; mutant fails it |
| T5 | P1 | K5 throw; play-check diff empty | M9 | pass; mutant fails it |
| T6/T16 | P1 | K3 clamp, two candidates and an exact tie | M7, M8 | pass; mutants fail it |
| T7 | P1 | H-v8 + H-AB (call 6) | M11 | **finding 2** |
| T9 | P2 | H-perf bound | M12 | traced |
| T10/T23 | P2 | K7 | M13 | pass; mutant fails it |
| T11 | P1 | K4 sweep, nothing at rest in the strip | M5 | pass (13U-MLB 70 balls beside the strip) |
| T13 | P2 | K6 against index-v8 | M10 | pass; 66 steps differ under M10 |
| T14 | P2 | K0 + play-check prints the values | M14 | the regex works |
| T15 | P1 | full suite incl. PITCH 10 | homeEdits row edit | **finding 1** |
| T18/T19 | P3 | readPixels once; parkPreview 0 | - | plan |
| T22 | P3 | one span merge | - | grep cannot fail (backlog) |
| T24 | P2 | one launch formula / no dead `tlSpots` | findings 3, 4 | new |

FOR TASK.MD
- `pitch-check.mjs:65-75` (`countZones`)
- `index.html:1282-1287` (`Launch.launch_velocity`)
- `artifacts/SHEET-9/p2/det/` (the standalone run's shots)

Scratch scripts and outputs are in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv5/`: `rv5_apply1-3.mjs`, `rv5_k.mjs`, `rv5_k36.mjs`, `rv5_mut.mjs`, `rv5_levels.mjs`, `rv5_pitch_merged.txt`, `merged.html`.

LESSONS
- A text patch that phase 1 checked against an older frozen page can break readers that a later sheet added to the real base. Grep the edited text's shape (`\{ label:`) over every `*.mjs`, not only the callers of the function being changed. Evidence: `pitch-check.mjs:70` fails on the merge with `PITCH: FAIL P3 P4`, and the P2-5 re-grep table lists only `park_of`, `proof` and `readPixels`.
- Building the merge from the builder sheet's exact strings in scratch cost about 6 calls. It settled the anchor counts, the mutant kills and the pitch-check break together, which reading could not have done.
- `node -B` is not a Node flag (that is Python's no-bytecode switch). It exited rc 9 with no output and looked like a check failure until rerun.