# Builder sheet B3 - SHEET-7, the mutants (v6: M13 on the narrowed R13 gate, M13b; v5 kept as `.proof-7/sheet-B3-v5.md`)

Run every mutant of `E:/dev/defensive-iq/working/view-mock-astra/plan-7.md`'s case table (M1-M20 with M6a/b,
M8a/b, M9a/b, M12a-c) against B2's checks, each in its own mirror folder. Read `build-7/B1-DONE.md` and
`build-7/B2-DONE.md` first. No open choices: if a mutant's text does not occur exactly once, STOP and report it.

## Fence
- Write ONLY under `.proof-7/mut/` and `build-7/B3-*` in `E:/dev/defensive-iq/working/view-mock-astra/`. Never edit
  `index.html`, `shoot.mjs`, `index-v6.html` or `.proof-7/b2_*` (copy them). Never commit.
- Check the sha256 of `index.html` and `shoot.mjs` against `B2-DONE.md` before you start and again at the end.
- One mutant run at a time; you are the only agent launching. Each run with `run_in_background`, waited on in calls
  of at most 170 s; never end with a run of your own going.

## How
1. `.proof-7/mut/b3_mutants.py`: a table `{id: (file, old_text, new_text, spec, expected_fail_id)}` written from the
   plan's rows (the exact JS text is read from B1's `index.html`; write `old_text` long enough to occur once). For
   each id: make `.proof-7/mut/<id>/` with copies of `index.html` and `shoot.mjs` (and for M0 and M19 also `index-v6.html`
   and `b2_pitcher.mjs`), `shots/` inside it, apply the one edit (assert `count(old) == 1`), and save the diff of the
   mutated file against the original as `.proof-7/mut/<id>/edit.diff`.
2. Run the row's spec in that folder (`node shoot.mjs swing-rig`; M20 `node shoot.mjs B-13u`; M19 `node b2_pitcher.mjs .`;
   M16 also `swing-rig`), the log to `.proof-7/mut/<id>/run.log`. M19 runs, inside its mirror,
   `node b2_pitcher.mjs .` (it prints `[PASS] R19` / `[FAIL] R19` itself).
   Before any mutant: a control mirror `.proof-7/mut/M0/` with the same copies and NO edit runs `swing-rig`,
   `B-13u` and `node b2_pitcher.mjs .`; it must print no `[FAIL]`, `Console errors: 0` and R19 4 of 4. If M0 fails, STOP
   and report (the mirror, not the mutant, is broken).
3. Killed = the log holds `[FAIL] <expected_fail_id>` (for M20, the plan's one exception: `loaded` never true, or
   `Console errors:` above 0 - name which). Any other outcome is SURVIVED. Record every `[FAIL]` id each run printed.
   M12b is exactly the plan row: delete ONLY `driveTopArm`'s `if released return` line (the one after
   `topHand = {frac, released: ...}`); `topHand.released` is still recorded. Expected `[FAIL] R12r`. M14 types
   `92 / SWING_HZ` (with spaces) in `place` in place of `SWING_CONTACT`; expected `[FAIL] R14`.
   M13 runs against R13's NARROWED gate (sheet-B2 v6: gated |y| <= R13_GATE_Y; the corner is only reported): killed
   only by `[FAIL] R13`, never by an `R13corner` line. If M13 survives, add and run M13b (the coordinator's order:
   a mutant that puts the hands over the zone): in `place`, after the line
   `body.position.add(ball.clone().sub(batLine().sweet).setY(0));` insert `body.position.x += .6;` - expected
   `[FAIL] R13`; report M13 as SURVIVED and M13b's result.
4. `build-7/B3-DONE.md` LAST: M0's result first, then the table id, edit (one line), expected id, killed yes/no, all `[FAIL]` ids; then the
   two hashes re-checked. A survivor is reported, not fixed. End your report with LESSONS.
