# SHEET-7 lead progress (lead 2 of chain c20261214T0934230c5118)

- 2026-12-14T09:59Z plan-7.md v1 written (design from lead 1's state file + the AMENDED view-A rule); claim_check 0
  flags; kept copies `artifacts/SHEET-7/plan-review-1/kept/`; plan review 1 sent to `reviewer` (r1).
- ~10:09Z review 1 FAIL, saved `artifacts/SHEET-7/plan-review-1/review.md` (6 blocking, 13 notes).
- Probe 3 (bat through both hands): middle 7.9-13.9 cm, bat -76.6 deg -> fails; `.proof-7/lead8_probe3-1.txt`.
- 10:12Z plan-7.md v2 (findings 1-4, 6 and most notes answered; finding 5 = OPEN QUESTION in the plan).
  `build-7/sheet-B1.md` draft updated for `contact.t_contact`; not yet for v2's other notes or the answer.
- STOPPED: NEEDS A DECISION on the OPEN QUESTION (top hand vs no IK).
- Workers so far: reviewer r1, agent a6fb3f1276c5d3d86, 46 tool uses, 151,622 tokens.

## Lead 3 (chain c20261214T102752155b67)
- 10:2xZ probe 4 run 3 (`.proof-7/lead9_p4fix3.py`, output `.proof-7/lead8_probe4-3.txt`): M12b 0.186-1.007 rad on 23 released frames.
- Probe 4 run 4 (`lead9_p4fix4.py`, `-4.txt`): R12r 0 violations (released vs clip <= 7.7e-4 rad, driven off-axis <= 1.2e-7 m); R12p min 0.031 m^2, M12c max -0.031.
- plan-7.md v4 (v3 kept `.proof-7/plan-7-v3.md`), sheet-B1 v4 (v3 kept `.proof-7/sheet-B1-v3.md`), B2/B3 v4.
- OVERNIGHT-CALLS.md: RULING 2's two side effects logged.
- 10:35Z review_keep round 3: kept plan 196e18df..., sheet-B1 4c85a528..., B2 b4929e9d..., B3 1b02cac1...
- 10:45Z plan review 3 FAIL (1 blocking: dead `time` getter; 6 notes), saved `artifacts/SHEET-7/plan-review-3/review.md`. Reviewer aa82c1a0438d2f874, 50 tool uses, 173,570 tokens.
- plan-7.md v5 (v4 kept `.proof-7/plan-7-v4.md`; sheets v4 kept `.proof-7/sheet-B*-v4.md`): getter deleted, SWING_HZ, R12u, M0 control, b2_pitcher path rule, frame 152 note, stop list cleaned, base e8bbdda.
- 10:53Z plan review 4 PASS, saved `artifacts/SHEET-7/plan-review-4/review.md` (reviewer aaf4a87a216ead06b, 31 tool uses, 122,571 tokens). Tracker T2 closed.
- Post-PASS fixes from review 4's backlog (`.proof-7/lead9_postpass.py`): R19 wrapper folded into `b2_pitcher.mjs <folder>`, R12u a-c only, R12i `t`, B1 title v5, contact frame derived, M0 in B3-DONE. test-plan.md v4/v5 at `artifacts/SHEET-7/test-plan.md`.
- 10:54Z B1 builder started (first builder of this lead), chain c20261214T10540636dec1, agent ae398cc72fbdcfff2.

## Lead 4 (chain c20261214T102752155b67, successor of a94de788e75d6e709)
- 11:02Z B1 diff reviewed against code-standard: one fold made by the lead (`worldToLocalTurn`, 3 sites; see B1-DONE
  "Lead fold"); physics + b1_probe re-run PASS on the folded page, sha256 ee79fe68...; T3 closed.
- 11:02Z B2 builder started, chain c20261214T110248e7ec12, agent afb8704521b12a395.
- 11:21Z B2 WRAPPED (agent afb8704521b12a395, 69 tool uses, 259,832 tokens): shoot.mjs written (sha256 0aa92fbb...),
  one trial `swing-rig` (`build-7/b2_swing-rig-try1.txt`): every row PASS except R13 (8 of 8 level/size cases:
  ball px hidden 4861-6242, zone-frame px 0). Not done: the two counted swing-rig runs, shot descriptions, B2-DONE.
- 11:22-11:25Z lead runs: R13 finer inside-high grid (`.proof-7/lead10_r13grid.mjs`, summary
  `build-7/lead10_r13sum.txt`): NO in-zone pitch is hidden at 13U-412, Youth-412, MLB-390; only high-and-inside chase
  pitches (y <= -1.2, mostly <= -1.4; x <= -0.8), by the gloved hands at the load, 2-77 ms before the plate.
  R19 `build-7/lead10_r19.txt` PASS 4 of 4; `physics follow batter B-13u` `build-7/lead10_suites.txt` 725/725, 72/72,
  PLAY 85, Follow PASS, Console 0; `swing` `build-7/lead10_swing.txt` R16live PASS x3, Console 0, exit 0.
- 11:26Z STOPPED (SHEET-7 RULING: "If it fails, do NOT move camera A ... stop and report with shots"). NEEDS A
  DECISION on R13. Lead rec: option A (gate R13 on every pitch with |y| < 1.2 incl. the whole zone; report the
  high-inside chase corner). Shot defects to fix when B2 resumes: `b2_snap-97/98.png` crops show only the sleeve
  (aim the crop at the right hand), `swing-follow` has the hands out of frame.
- Next (after the ruling): amend plan-7 R13 row + sheet-B2 (copy both first), start a B2 successor builder on the
  existing shoot.mjs (fix the R13 gate per the ruling and the two shot crops, run swing-rig twice, describe shots,
  write B2-DONE), close T4; then B3 from sheet-B3 (check M13 still fails the narrowed gate), close T5.
- 11:33Z coordinator ruled R13 option A (gate |y| < 1.2, release to the tap). Lead probes before amending:
  `build-7/lead10_r13edge-*.txt` (all 8 cases, y -1.19/-1.15/-1.1; summary `build-7/lead10_r13edge-sum.txt`) and HS
  grids `build-7/lead10_r13grid-hs-390.txt`/`-412.txt` (HS was missing from the first grid). RESULT: the ruled gate
  FAILS at HS and MLB: pitches at y -1.1 to -1.19 are hidden after the plate (+5.5 to +60 ms, up to 4,560 px at
  HS-412), and HS x -1.36, y -1.19/-1.2 is hidden 24-88 px (1-2 %) BEFORE the plate (from -27.9 ms). y -1.0 (the
  zone's top edge) hides 0 px in every case measured. Lead's first report ("all hidden pitches have y <= -1.2") was
  wrong: drawn from 13U/Youth/MLB only.
- STOPPED again for the bound. Drafts ready, NOT applied/sent: `.proof-7/lead10_r13plan.py <bound>` (plan v6 R13 row;
  dry-run OK on a scratch copy), `build-7/sheet-B2.md` v6 (DRAFT line at top; R13_GATE_Y = 1; v5 kept
  `.proof-7/sheet-B2-v5.md`), `build-7/sheet-B3.md` v6 (M13 on the narrowed gate + M13b; v5 kept). Plan v5 kept
  `.proof-7/plan-7-v5.md`.
- Next (after the bound is ruled): `python -B .proof-7/lead10_r13plan.py <bound>`; set R13_GATE_Y in sheet-B2 to the
  bound (if it is not 1, also its gated y list) and delete the DRAFT line; seed a tracker chain (proof
  build-7/B2-DONE.md) and start the B2 successor builder `[SHEET-7|build|r2]`; check its delivery; close T4; run B3
  from sheet-B3 v6; close T5; report with the shots.
- 11:34Z coordinator ruled the bound |y| <= 1.0 (release to plate + 60 ms, all 8 cases). Applied: plan-7.md v6
  (`lead10_r13plan.py 1`, sha256 e37ced07...), sheet-B2 v6 DRAFT line removed (b465f298...), sheet-B3 v6 (b8678976...).
- 11:34Z B2 successor builder started: chain c20261214T1134024f1378, agent aa307eb328e5828fd, tag [SHEET-7|build|r2].
- Next: when it reports, check B2-DONE.md (rows, shots, crop directions) and the shoot.mjs diff against
  .proof-7/b2_shoot-v5.mjs; close T4 (chain c20261214T102752155b67, key 905b98ef, proof build-7/B2-DONE.md); seed
  and run B3 from sheet-B3 v6 ([SHEET-7|build|r1]); close T5 with build-7/B3-DONE.md; report with the shots.
- 11:48Z B2 successor DONE (78 PASS x2, suites, R19, crops dir (1,.3,0), shots checked by lead: snap-97, follow-hands, r13-corner). shoot.mjs f6979ffd...; T4 closed.
- 11:48Z B3 builder started: chain c20261214T11480305dc20, agent a486560c75135a46f. B2 successor tokens: aa307eb328e5828fd, 87 tool uses, 140,917. Next: check B3-DONE (M0, table, hashes), close T5 (key 905b98ef, proof build-7/B3-DONE.md), report with shots.
- 12:28Z B3 DONE: M0 PASS, 22 of 22 killed (M13 killed by R13 x8, gated px 12402-14114; M13b not needed), hashes unchanged. T5 closed. Job built; reporting for the final review.
