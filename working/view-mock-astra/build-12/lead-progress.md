## Progress (handoff) - SHEET-12 lead 3, chain c20261215T01465727495a - STOPPED after B0 (2026-12-15 02:04Z)

**Done** (tracker, pasted 02:04Z)
- Lead chain c20261215T01465727495a: Done and verified: none. Done (claimed, unproven): none. Open: T1 (the lead task).
- B0 chain c20261215T015422990bc2: Done and verified: T1 SHEET-12 B0 (proof build-12/B0.done). Open: none.
**Done and verified** (by the lead)
- plan-12.md v2b sha 47dec40e (review 3 graded 836ca435; after PASS the lead applied 3 of its non-blocking items:
  K0 card-field error, whole-repo R6 grep spelled out (dry run: 172 files at HEAD), sheets cite v2b). test-plan.md
  v3.1 sha 7c3e7e74 (T7 card-field error, T17 11 -> 12). Not applied, backlog: r6-check `URL.pathname` ->
  `fileURLToPath`; a Failure row for `Pitcher.mph_for`; r6-check cannot see a leftover `cases.missIn` in S6.
- claim_check on 836ca435: `claims: C1 34 citations, 7 snippets, 1 skipped, 27 flags, 0 unparsed, 1 bare; C2 40
  names, 39 no definition; C3 87 paths, 48 missing`; all 27 FLAGs Tin paths, resolved at 148e8f15 (lead3-tin-cites.txt,
  unresolved 0).
- Plan review 3 PASS, reviewer ad1c3b24a94aaa872, 32 tool uses (artifacts/SHEET-12/plan-review-3/review.md).
- B0, builder af321e75a66ff9775, 76 tool uses, started 2026-12-15 01:54Z (date -u 01:54:39 just after launch; the
  first worker): every check passes on the unchanged page (B0.done: physics 725/725, play 85/85, pitch 10/10,
  backstop 28/28, parity 13/13, strategy 40/40, swing 8/8, check (R-EPERM rc 1), look 4, owner 8, probe LATE GATE 2/2
  + oracle 47 taps 0 disagree). The lead compared shots/swing-live-contact.png with
  build-12/base-shots/swing-live-contact.png: a different play ("Caught on the fly by P" 80.6/6 against "Groundout, SS
  to 1B" 77.3/9). The lead also read b0_mask_strategy-0-2-waste.png: only logo-stitch and single-pixel noise.
- B0 put the records back (sha in B0.done); index.html is still de56f69e.
- Test plan v3.1: T0 run (all checks pass, 2 stale references, the STOP below); every other row not run.
**Tree state at write time** (02:04Z)
- No tracked file is modified in J (`git status --short` shows only untracked files). New untracked: plan-12.md,
  build-12/*, artifacts/SHEET-12/. sheet-B2.md has a new "probe's oracle count" section (sha d827b153), added after
  B0's lesson.
**Next** (02:06Z: ruling 7 = option (a), build-12/orchestrator-rulings.md; sheet-B2 gained the Shots section; B1 builder a492e6f696f6ac23e started 02:05Z, chain c20261215T020530eb9c16 - wait for B1.done, check it, then B2)
- Orchestrator ruling on the B0 STOP: shots/swing-live-contact.png and shots/swing-late.png are stale references.
  They were committed from the pre-SHEET-10 page, and build-10/B4-shots-verdict.txt called them launch noise. Today's
  page makes a different play in 3 of 3 capped launches. The options the lead sees:
  (a) tie them to a new open-list item and start B1 now (B1 runs node only and never touches shots); B2 then judges
  those two against B0's base-shots instead of the committed references.
  (b) replace both references with B0's base-shots captures before B1. No sheet writes to shots/ at that step.
  After the ruling: start B1 (sheet-B1, with a prompt like B0's and its own tracker chain), check B1.done, then B2.
- A lead ruling already taken, under B2 step 6's rule: look-first, look-third and the three strategy-* shots that
  differ on the unchanged page are render noise (B0 masks). B2 compares them against base-shots.
**Verdicts received**
- Plan reviews 1 and 2 FAIL, 3 PASS: artifacts/SHEET-12/plan-review-{1,2,3}/review.md. Rulings 1-6:
  build-12/orchestrator-rulings.md.
**Dead ends**
- review_keep/review_save need `--jobs E:/dev/defensive-iq/working/view-mock-astra` (the "not counted" warning is
  expected).
- `sha256sum index.html` run from E:/dev/defensive-iq reads a DIFFERENT file; hash J/index.html by absolute path.
- claim_check cannot clear Tin FLAGs (they are git objects): resolve them with build-12/lead3-tin-cites.py.
- Git Bash rewrites an absolute C:/ path inside run-capped.ps1's `-NodeArgs "..."`: use relative paths or
  `MSYS_NO_PATHCONV=1` (reviewer 3).

**Update 2026-12-15 02:20Z (lead 3): B1 checked**
- B1 builder a492e6f696f6ac23e, 113 tool uses: DONE (B1.done; tracker closed). Lead re-ran capped: pitcher-check
  `PITCHER: PASS 22`, r6-check b1 `R6: PASS`, pitch-check `PITCH: PASS 9` (build-12/lead3-v-*.txt). Mutants 11/11
  killed (B1-mutants.txt; MU-press sits on computer_clicks' meter_arm_for line, the only one - accepted).
- Lead edits after B1 (code-standard review): index.html `PITCHER_CARD.control` derived from PITCH_TYPES' kinds with
  `PITCHER_CONTROL = 80` (the kinds were retyped); pitch-check.mjs header "P0-P9" -> "P0-P6, P8, P9 (P7 retired by
  SHEET-12)". New sha: index.html ba018e53 (B1.done's was e82b32e0), pitch-check.mjs c97a4377. pitch-check re-run PASS 9.
- Next: B2 (sheet-B2) with index.html ba018e53.

**Update 2026-12-15 02:27Z (lead 3): B2 STOPPED - NEEDS A DECISION**
- B2 builder a1b29e3b940c10a4e (63 tool uses; chain c20261215T021958f21a9a, T1 open, no B2.done). Built S6, S12-S14,
  strategy-cases edits (shoot.mjs 7a5c015b, strategy-cases.mjs e63a21b8); S6/S12/S13/S14 PASS (exact tallies), r6 b2
  PASS. The capped `strategy` run: 48 PASS, 4 FAIL = S5 (SHEET-8's band-order row) at all four levels; rc 1.
- Lead verified: build-12/B2-strategy.txt:27 `heart band % 95.6 > 2.8 > 0.3 > 0.0, waste band % 0.0 < 0.0 < 3.0 <
  61.0; smallest step 0.00 (BAND_STEP_MIN 3)` against base-strategy.txt:27 `31.7 > 15.4 > 7.1 > 1.6 ... smallest step
  5.57`. Cause: the throw now lands ~1.68 in from its aim (S6 mean) where the retired miss was 10.9-12.3 in, so the
  bands hold their own intent's pitches; S5's 3-point step (strategy-cases.mjs BAND_STEP_MIN, set from the old miss)
  cannot hold. The sameAims half passes (95.6 vs 95.1).
- Records restored by B2 (shots/ = shots-before; strategy-table 9584fb7e; probe-results-oval untouched).
- Not run yet: swing, check, look, owner, probe, the shot judging/adoption (ruling 7), whole-repo R6 report, R15.
- Next: orchestrator ruling on S5, then a B2 resume sheet (its write list gains S5 / BAND_STEP_MIN per the ruling),
  re-run strategy, then the rest of B2 from step 4.

**Update 2026-12-15 02:32Z (lead 3): ruling 8 measured - NEEDS A DECISION (two readings of "its own band")**
- Lead prototype of the new S5 = the real patch: build-12/s5/lead3_s5_patch.py, APPLIED (shoot.mjs a5546179, copy
  build-12/s5/shoot.s5-r1.mjs; strategy-cases.mjs 7e37dea8, BAND_STEP_MIN retired with its reason). Pre-patch copies:
  build-12/s5/shoot.pre-s5.mjs (7a5c015b = B2's), strategy-cases.pre-s5.mjs (e63a21b8).
- Reading 1 (intent i of BAND_ORDER <-> band i of BAND_MIDDLES): capped strategy run build-12/s5/strategy.txt: 13U, HS,
  MLB PASS; Youth FAIL - expand 0.9/65.8/31.3/2.0 (most in shadow), waste 0.0/4.2/62.9/32.9 (most in chase). Cause by
  Tin's design: a fastball's EXPAND aims at the SHADOW band and its WASTE at CHASE (index.html PitchingPlans aim switch,
  `family(kind_name) === FASTBALL ? SHADOW : CHASE`, +1 for WASTE; AIM_RING), and Youth throws no curveball.
- Reading 2 (per intent AND kind: the band its AIM_RING row aims at): print-only probe build-12/s5/lead3_probe_r2.py
  (reverted, hash a5546179 checked), run build-12/s5/strategy-k.txt: 0 MISMATCH in 46 (intent, kind) pairs at all
  four levels; smallest own-band share 87.0% (youth expand changeup). Falls/does-not-fall and sameAims hold at all
  levels in both runs.
- Records restored after both runs (shots/ = shots-before; strategy-table 9584fb7e). Run outputs kept in build-12/s5/.
- Mutant page ready, not run: build-12/mutants/MU-s5-edge/index.html (EDGE aims at CHASE), run with
  `PAGE=build-12/mutants/MU-s5-edge/index.html` through run-capped.
- Next: the orchestrator's reading; then adjust the patch (reading 2 needs per-kind tallies), run the mutant, write
  build-12/sheet-B2r.md (resume: S5 on its write list, then B2 steps 4-7) and start it.

**Update 2026-12-15 02:41Z (lead 4, chain c20261215T01465727495a): S5 reading 2 applied and proven; B2r starting**
- Patch build-12/s5/lead4_s5_r2_patch.py applied: shoot.mjs a5546179 -> 732b9af4 (pre copy build-12/s5/shoot.pre-r2.mjs).
  Adds `pitchPlace` (one home for landing/aim/bands; replaces strategyShot's inline `bands` copy), byAimed tallies, new
  S5 row. strategy-cases.mjs comment fixed for reading 2 -> 2e216a69. `--check` rc 0 on both (build-12/s5/r2-check*.txt).
- Lead capped strategy run build-12/s5/r2-strategy.txt: 52 PASS 0 FAIL, Console errors 0; S5 smallest aimed-band
  share 87.0/88.5/90.4/91.1; all other rows and shot info identical to B2-strategy.txt. Records restored (shots/ =
  shots-before, strategy-table 9584fb7e).
- Mutants (ruling 10): MU-s5-edge FAILS S5 x4 on heart fall + waste hold (s5/mu-edge.txt); MU-s5-miss10 PASSES S5
  (smallest share 44.5, s5/mu-miss10.txt); MU-s5-miss20 FAILS S5 x4 on the own-band clause only (s5/mu-miss20.txt).
- Recorded in plan-12.md ("Rulings 7-10 applied during the build", new Placement row `pitchPlace`); test-plan v3.2 T22.
- Next: builder B2r (build-12/sheet-B2r.md, tracker chain c20261215T0240359bbf1e, proof build-12/B2.done); then check
  B2.done, close B2's old chain c20261215T021958f21a9a with the same proof, work review per the plan, report.

**Update 2026-12-15 02:50Z (lead 4): B2r STOPPED on `swing` TAPS - NEEDS A DECISION**
- B2r builder a64721bfe509eebda (24 tool uses; chain c20261215T0240359bbf1e, T1 open, no B2.done). Step 1 hashes OK;
  `strategy` 52 PASS 0 FAIL, console 0, S5 lines = s5/r2-strategy.txt, S6/S12-S14 = B2-strategy.txt (B2r-strategy.txt).
  `swing` 6 PASS 1 FAIL (B0 8/0): `[FAIL] TAPS at-bat 1: taps that ran {"miss":1,"late":1,"contact":0}` (B2r-swing.txt).
  Cause (lead read both logs): the new pitcher's first pitch of at-bat 1 is a called strike (B0: out of zone, Ball 1),
  the miss tap whiffs (0-2), the late tap whiffs (`Strikeout swinging - late`, B0: foul at 1-1), so the at-bat ends
  before pitch 4's contact tap; `swing-live-contact.png` is never shot (it is taken only in at-bat 1). The spec's tap
  plan (shoot.mjs `runTests` swing loop and `playPitch`: pitch 0 taken, 1 miss, 2 late, 3+ contact) assumes the
  at-bat lasts 4 pitches. A reader of the pitch the sheet does not settle -> SHEET-12 stop rule.
- Lead ran B2's remaining specs (build-12/lead4_rest.sh, capped, one at a time; records restored, shots = shots-before):
  check rc 1 R-EPERM only, console 0 (= B0); look console 0 (log = B0; look-home differs from B0's capture max delta 5
  = noise, restored); owner console 0 (only playSeconds differ); swing-rig 78 PASS 0 FAIL (rows = the base page's
  except wall-clock timings; build-12/lead4-base-swing-rig.txt on index-before.html de56f69e); probe rc 0, LATE GATE
  2/2 PASS, oracle 100 swung taps 0 disagree (lead4-probe-oracle.txt; tap log moved into build-12). R15 margins
  youth 1.132, 13u 0.989, hs 1.149, mlb 1.231 s (same on the base page).
- Pre-existing, not SHEET-12: swing-rig's six committed shots differ from the UNCHANGED page's own capture (hundreds of
  pixels over delta 32, build-12/lead4-swing-rig-vs-committed.txt); the new page = the base page there (max delta 5).
- Option A prototyped (build-12/lead4_take_proto.py; copy kept as build-12/lead4-shoot-proto.mjs.txt, the J copy
  deleted): the take (pitch 0) held 2 zone half-widths outside the zone, a ball, as the tapped pitches are held in it.
  Capped `swing`: 8 PASS 0 FAIL, console 0, rc 0; at-bat 1 = Ball 1, whiff, foul, `Groundout, SS to 1B` (B0's
  swing-live-contact result text); captures in build-12/lead4-shots/proto-swing/ (lead4-proto-swing.txt).
- Next: the orchestrator's ruling on the swing spec. Then a B2r2 sheet: shoot.mjs `swing` (playPitch) on the write
  list if option A, re-run swing, then sheet-B2r steps 3-8 (the remaining runs are already green in lead4-*.txt but
  B2.done needs the builder's own run per the sheet).

**Update 02:52Z (lead 4): ruling 11 = option A; B2r2 starting**
- Patch build-12/lead4_take_patch.py (732b9af4 -> cb657d04, dry-run in scratch; differs from the tested prototype only in the comment). Sheet build-12/sheet-B2r2.md. Next: wait for B2.done, check it, close the B2/B2r/B2r2 chains with it, report DONE.

**Update 03:02Z (lead 4): DONE**
- B2r2 builder aa479de545f784c8e (84 tool uses): B2.done 03:01:18Z. Lead checked: shoot.mjs cb657d04; B2r2 strategy 52/0, swing 8/0 (both TAPS PASS), check/look/owner console 0, swing-rig 78/0 (rc 1 R-EPERM), probe LATE GATE 2/2, oracle 100 taps 0 disagree; R6 PASS; records 6107394c/9584fb7e; 6 shots adopted (B2-adopted.txt, bb-q1238 closed), swing-live-contact.png viewed (Groundout, SS to 1B, 1-2). Test plan statuses written (v3.2). Tracker: B2, B2r, B2r2 chains closed on B2.done.
- Next: orchestrator work review / commit. Nothing running.
