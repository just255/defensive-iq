# Builder sheet B2r2 - SHEET-12: apply ruling 11 to the swing spec, then finish B2 (Chrome, CPU-capped)

Project: E:/dev/defensive-iq, folder J = E:/dev/defensive-iq/working/view-mock-astra. Your base sheet is
J/build-12/sheet-B2r.md: its rules, "You may write ONLY" list, steps 2-8, STOP and Report sections all bind you, with
the changes below. Rulings: J/build-12/orchestrator-rulings.md (7-11). Read J/build-10/CPU-CAP-RULE.md and R-EPERM in
J/build-10/sheet-B4-r2.md first. Progress file: J/build-12/B2r2-progress.txt; logs `build-12/B2r2-<spec>.*` (in place of
B2r's `B2r-*`; shot copies in `build-12/B2r2-shots/<spec>/`).

Why: B2r (J/build-12/B2r-progress.txt) stopped on `swing` `[FAIL] TAPS at-bat 1` - with the accurate pitcher at-bat 1
ended 0-3 before the contact tap. Ruling 11 = option A: hold the swing spec's taken first pitch out of the zone.

## Changes to sheet-B2r
- Write list gains: J/shoot.mjs, ONLY by running `python -B build-12/lead4_take_patch.py
  E:/dev/defensive-iq/working/view-mock-astra` from J (the lead's tested patch: `playPitch`'s take held out of the
  zone, with the ruling-11 comment). You edit no file by hand.
- Step 1: as sheet-B2r step 1 (same hashes; J/shoot.mjs must be `732b9af4e6508aec864e7b0036afe92fbd54cfb932c6fa8cb8622de61a148456`).
  Then run the patch; it prints `patched cb657d045f2ca4f4487e01395b665d72f395feafb3ee841db16a92dbe14df12c` (else
  STOP); check that sha256 of J/shoot.mjs yourself; then capped `-NodeArgs "--check shoot.mjs"` into
  `build-12/B2r2-check-shoot.*`, rc 0.
- Step 2: run all seven capped specs on the patched file, in sheet-B2r's order (`strategy`, `swing`, `check`, `look`,
  `owner`, `swing-rig`, `probe`). Expected, from the lead's runs on the same code:
  - `strategy`: 52 PASS 0 FAIL, console 0, the four S5 lines equal `build-12/s5/r2-strategy.txt`'s.
  - `swing`: 8 PASS 0 FAIL, console 0, both TAPS rows PASS, at-bat 1's first result `Ball 1`
    (`build-12/lead4-proto-swing.txt`).
  - `check`: rc 1 with only the R-EPERM cleanup error is accepted (B0 the same, `build-12/base-check.err`); console 0.
  - `look`, `owner`: console 0. `swing-rig`: 78 PASS 0 FAIL. `probe`: rc 0, both LATE GATE lines PASS.
- Step 5, shots: the six swing-rig shots (`swing-contact-a`, `swing-contact`, `swing-follow`, `swing-hold`,
  `swing-load`, `swing-stance`) are open-list item bb-q1239, outside this job: restore each from shots-before, never
  adopt, and list them in `B2-adopted.txt` as "restored, bb-q1239". `look-home` moved by max delta 5 in the lead's run:
  noise, restore. Every other moved shot is judged by sheet-B2's "Shots" rule against `build-12/base-shots/`.
- Step 7, R15: the four R15 lines of `B2r2-swing-rig.txt` beside S14's lines and `build-10/B4-swing-rig-v9.txt`'s.
- Step 8 unchanged: `build-12/B2.done` LAST.

## Report
As sheet-B2r, plus shoot.mjs's final sha256 and the two TAPS lines. Then LESSONS.
