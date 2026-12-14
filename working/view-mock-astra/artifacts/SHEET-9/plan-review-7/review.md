PASS
review-record: 1
review-agent: a38e99848bf4f84bc
review-description: [plan-9-p2|plan-review|r7] narrow re-review of v3 fixes
review-agent-start: 2026-12-14T15:43:10.820Z
review-saved: 2026-12-14T15:47:12.338817Z
review-state: kept
review-input: plan bab10f61c70fcf9d75a84e51bc5978c227f8a5e876f98dfe200e99fef3419625 kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


Round 6's blocking finding is settled. Five of the six notes are fixed, and the sixth is rightly left as backlog. The v3 edits added no blocking defect. They did add one false sentence, in the explanation attached to K5's input. Its code works and still catches M9, so it goes to the backlog below.

**State graded** (at the start and again at 15:45Z, unchanged): plan-9-p2.md 1cf494c4, sheet-B1 ec2bba91, sheet-B2 bc7ca769, sheet-B3 1e482270. B1-files: tl-blocks 673eabfe, pitch-check 53eed14e, play-check ed0fe956. index.html 87f67b61, park-home.js f72f699e, HEAD 86c57f2. The live files in build-9 have the same hashes as the kept copies.

## (1) Round 6's blocking finding: settled
- **One home for the default page.** `tl-blocks.mjs` now holds `DEFAULT_PAGE` (:8) and `argPage()` (:11-13). `loadTL` (:18) and `pageLevels` (:34) default to `DEFAULT_PAGE`, and `pitch-check.mjs:14` is `const PAGE = argPage();`.
- **B2 no longer asks for a copy.** `sheet-B2.md:16-20` dictates `argPage()` and forbids a `new URL("index.html", ...)` of its own.
- **No copy left among the node checks.** A grep over J/*.mjs, the B1-files and the kept sheets finds no other `new URL("index.html"` or `argv[2]` there. One remains in `shoot.mjs:1702`, which is older, outside the node checks, and not something round 6 flagged.
- **Re-run on a scratch copy** (`rv7_/m`, the lead's merge plus the kept B1-files):
  - pitch-check prints `PITCH: PASS 10` (rc 0).
  - On `m14.html` it prints `FAIL P3 P4` (rc 1), and the same through a path from another folder (`../m14_alias.html`), so `argPage` resolves relative paths.
  - play-check prints `PLAY: PASS 85` and "backstopFt read from the page: Youth 25, 13U 60, HS 60, MLB 60".
- **B1's md5s are renewed.** The ones at `sheet-B1.md:159-160` match the files.

## (2) The 6 notes
- **Two long comment lines: fixed.** With the leading spaces stripped and each tab counted as 1, the rewrapped lines measure 107 (:84) and 111 (:98).
- **`CAP_DEPTH` anchor: fixed.** The pair `FENCE_H: field.fenceH,` + `CAP_DEPTH: Park.CAP_DEPTH,` occurs once, at base `index.html:1883-1884` and merge `:1906-1907`. The other `CAP_DEPTH` line (base :1759) follows `FENCE_H: Park.FENCE_H,`, so it cannot match.
- **K5 typed `fenceH: 3`: fixed in the code, with one false sentence** (backlog below). `const { backstopFt, ...rest } = pageLevels(page)["13u"]; park_of(rest)` throws "park_of: field.backstopFt must be a positive number of feet, got undefined" on the merge. On an M9 copy (the guard removed, `rv7_/m/m9.html`) it does not throw, so K5 still catches M9.
- **One `parkHomeText` cut: fixed** (`sheet-B2.md:56-60`, plan's K8 row). It is shared by K7 and K8 and throws if either end line is missing.
- **md5 in the header: fixed.** `sheet-B1.md:27` no longer types it. The new header line is 119 characters at column 0, the same column as the merge's `:5162`, so it is within 120.
- **OVERNIGHT-CALLS citation: changed, but I could not check it.** `OVERNIGHT-CALLS.md:157` now reads "as the phase-2 task asked". That task is the orchestrator's prompt to the lead, which is in no file I can read, and plan :287-288 itself calls the preview page's deletion "a call the orchestrator may reverse". The orchestrator can confirm this one.
- **No path for a later look round: rightly left.** OVERNIGHT-CALLS:157-158 now says it outright: "a later Astra round needs a small paste step again (backlog)".

## (3) New defects from v3
None blocking. Two notes below.

## Non-blocking: 2
FOR THE BACKLOG
- **Defect, Minor (P2). K5's explanation is false about `pageLevels` rows.**
  - Where: `sheet-B2.md:52` says "The plan's `{baseFt: 90, wallFt: 300, fenceH: 3}` is that same field; nothing is typed", and the plan's K5 row (plan :206) makes the same claim.
  - What the code holds: on the merge the 13U row is `{"label":"13U","baseFt":90,"wallFt":300,"backstopFt":60,"zone":[0.4,0.91]}`. There is no `fenceH` (it comes from `FENCE_H = 3.0`, index.html:4765), and the row carries `label` and `zone`.
  - Why it is not blocking: the code B2 dictates is exact, K5 passes on the merge, and it still catches M9. Round 6 also rated this K5-input matter P2.
  - The risk: a builder who prints `rest` sees a contradiction and may STOP.
- **Defect, Minor (P3). B1's length claim may be stale.** `sheet-B1.md:145-146` still says the longest new lines are "115, 116 and 113". Step 2's new header line is 119, so the claim is false if step 2 counts among "the lines you edited". The `awk 'length > 120'` check itself still passes.

## Coverage
- **Run:**
  - the round 6 to round 7 diffs of every kept file;
  - the default-page sweep;
  - pitch-check on the merge, on m14 and through a relative path;
  - play-check;
  - the K5 probe on the merge and on M9;
  - the line lengths and the anchor counts.
- **Not re-graded (as instructed):** everything round 6 passed.
- **Not run (as instructed):** shoot.mjs and Chrome.

## TEST PLAN (v7, same ids; only the rows touched)
| id | P | check | wrong version | status |
|---|---|---|---|---|
| T5 | P1 | K5 (input taken from `pageLevels`) + play-check diff | M9 | pass on the merge; M9 caught (re-run) |
| T24 | P2 | one launch formula, no dead field, one default page | a second copy | pass (finding 1 settled) |
| T26 | P1 | pitch-check on the merge / on M14 | M14 | PASS 10 / FAIL P3 P4 (re-run with `argPage`) |

FOR TASK.MD
- `OVERNIGHT-CALLS.md:147-161` (the phase-2 section, revised)

My scratch files are in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7_/`: `pc.txt`, `pc14.txt`, `play.txt`, `m/rv7_k5.mjs`, `m/rv7_k5b.mjs` and `m/m9.html`.

LESSONS
- When a fix replaces a typed literal with a value taken from the code and adds "it is that same value", print the value it takes. `pageLevels(page)["13u"]` turned out to be `{label, baseFt, wallFt, backstopFt, zone}` with no `fenceH`, so the sheet's "nothing is typed, same field" was false (`node rv7_k5b.mjs`). The check still worked only because `park_of` tests `backstopFt` first (index.html:1891-1894).
- The lead's mirror needs its sibling modules: copying only the three B1-files plus the html failed with `ERR_MODULE_NOT_FOUND ... input-tally.mjs`. Copy `input-tally.mjs`, `strategy-cases.mjs` and `physics-check.mjs` along with them.