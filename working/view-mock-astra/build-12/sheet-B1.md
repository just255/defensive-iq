# Builder sheet B1 - SHEET-12: port Tin's computer pitcher's throw into the page (node only, NO Chrome)

Project: E:/dev/defensive-iq, folder J = E:/dev/defensive-iq/working/view-mock-astra. Plan: J/plan-12.md v2b (the plan
is the spec; its sections Placement, MUST-PLAN 1-4, "R6 removal check" and "Builders > B1" are your orders; this sheet
adds the rules and the done line). Sheet: J/SHEET-12.md. Test rows: J/build-12/test-plan.md (report each row id you
write: T1-T8, T13, T16, T17 (B1 half), T18, T19, T20). Also follow the plan's "Failure behavior" table: every new
piece raises or records exactly as it says (the error texts are part of the spec).

## You may write ONLY
- J/index.html: the tl-physics `Builtins` export line; the `tl-pitching` block; `LEVELS`' four `command:` fields and
  the `command` comment line; the new module constants beside `PITCH_TYPES`; `pitchLeverage` and `makePitch` with
  its comment. Nothing else in the page.
- J/pitch-check.mjs: the deletions the plan's B1 step 5 lists, nothing else.
- New J/leverage-slice.mjs, J/pitcher-check.mjs, J/artifacts/pitcher-measure/NOTE.md.
- J/build-12/ (records, mutant copies under J/build-12/mutants/).
Never touch shoot.mjs, strategy-cases.mjs, shots/, tl-blocks.mjs, any other file under artifacts/ (B2 or nobody owns
them). Never commit or stage. Never run Chrome or any shoot.mjs/contact-probe.mjs command. Never type `python -`.
Tin League (E:/dev/baseball-game-tin) is read-only through `git -C E:/dev/baseball-game-tin show 148e8f15:<path>` and
`git rev-parse 148e8f15:<path>`: never check out, stage, edit or revert anything there.

## How
- Copy the port code from J/artifacts/pitcher-measure/tin-pitcher-measure.mjs (cited lines in the plan's MUST-PLAN 1
  table) into the block, adapted to the block's style (tabs, `TL0` names: `clampf`/`deg_to_rad`/`TAU` from
  `TL0.Builtins`, `PitchMiss`, `Bat`, `Units`, `Regulation` already in scope), each member with its Tin file:line.
  Do not re-port from Tin by hand where the measurement has the code. New members (`mph_loss`, `MPH_EASE`,
  `reach_mph`, `over`, `mph`, `Leverage`, `Pitcher.mph_for`, the split session functions): port from Tin's
  file at 148e8f15, line for line, cited. Never retype `2.0 * Math.PI`: use `TAU`.
- The pitcher-check rows: move the measurement's `parityRows` row bodies (:459-665) onto `TL.*` (the page's port),
  plus the rows the plan adds. Expected values stay literals from Tin's tests or the named lead probe, never computed
  by the code under test.
- Progress: append a line with `date -u` to J/build-12/B1-progress.txt at each step, and a `Next:` line before any
  run longer than a minute. Never end with a background run of your own still going. Write J/build-12/B1.done LAST,
  one line: `B1 done <date -u>: pitcher-check PASS <n>, mutants <killed>/<total>, node checks <before> -> <after>`.

## STOP (report, do not pick)
- index.html's sha256 at step 1 is not de56f69e0b3db25e231874b52de3249dab7381a99ebb46e8d58821ea9e5aacb4.
- A Tin row fails on the page's port, or a Tin function behaves differently from the measurement's port.
- A mutant pattern matches 0 or 2+ times, or a mutant survives.
- J/build-12/B0.done is missing.
- physics/play/backstop-check's PASS count differs from B0's base run (J/build-12/base-<name>.txt); pitch-check's
  differs from the base minus one (P7), or any remaining pitch-check row fails.
- `tin-pitcher-measure.mjs parity` does not print 13 passed.
- Anything the plan leaves open.

## Report
Each step's result, the four checks' last lines before/after, pitcher-check's last line, the mutant table, the R6
grep's output, `git status --short` of J, the sha256 of index.html after, tool uses, then LESSONS.
