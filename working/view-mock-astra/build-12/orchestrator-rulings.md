# SHEET-12 - orchestrator rulings after plan review 1 (2026-12-14; vetoable by the owner, taken under bb-1472)

1. **Finding (3), the frozen measurement artifact: Branch A.** `artifacts/pitcher-measure/` is a RECORD, not live
   code. Apply R6's removal: delete PitchMiss.offset and its helpers, LEVELS.command, pitch-check P6's offset half,
   P7 and missShape, LEAGUE_MISS_IN, LEVEL_LEAGUE and MISS_TOL. The artifact's `parity` mode keeps running; its `all`
   mode stops - write one line in the artifact folder's README (or a new NOTE.md there) saying so, naming the commit
   that removed the offset, and that its saved numbers stay as the record. Reason: the owner rejected the random miss
   itself (bb-1500: "the random miss is what I have an issue with"), and Branch B keeps a second copy of the port alive.
2. **F3, the LI slice: confirmed** - one row, inning 1, top half, outs 0, bases 0, run diff 0 (SHEET-12 R3). The
   Count throws every pitch at outs 0 with the bases empty (index.html:6659, :6822, :7143).
3. **New gate, all projects (owner g-1508):** the plan carries a `## Placement` table, and the plan review fails a plan
   without it (`~/.claude/skills/team-lead/SKILL.md` step 2; reviewer rule in
   `~/.claude/skills/team-reviewer/references/sheet-and-plan.md`, "The placement gate"). Tin port lines go in their
   matching `tl-*` block beside the object of the Tin file they port; anything new in the app module (index.html :4831
   on) needs a row saying why no new file fits.
4. **After plan review 2 (one blocking finding, fixed and proven by r6-check.mjs): run plan review 3.** Finish the
   four listed steps (r6-check Placement row, claim_check, review_keep round 3, progress refresh), then request plan
   review 3 yourself. On PASS, run B0 then the builders.
5. **"A base run of every check" (g-1511)** = every check this job runs in its Proof plus every check the change can
   affect (the four node suites and the shoot specs the plan re-runs). Not all 22 shoot specs. B0 runs capped, one
   Chrome at a time.
6. NOTE.md may name "the commit that adds this note"; the orchestrator fills the hash after committing.
7. **After B0's STOP (2026-12-15, ~02:05Z): option (a).** The two stale swing shots (`shots/swing-live-contact.png`,
   `shots/swing-late.png`) are open-list item bb-q1238. Start B1 now. B2 judges every shot against B0's
   `build-12/base-shots/`. At the end B2 adopts its own captures into `shots/` for swing-live-contact and swing-late,
   and for any other shot where the only difference from B0 is the pitcher change; each adoption recorded with its
   before/after result text; that closes bb-q1238. The lead's ruling stands: look-first, look-third and the three
   strategy-* shots that differ on the unchanged page are render noise.
8. **After B2's STOP on S5 (2026-12-15): option (A), rewrite S5 for the new pitcher.** S5's 3-point step only held
   with the retired wide miss (base 5.57 at HS, `build-12/base-strategy.txt:27`); the ported 80/80 pitcher lands
   1.68 in from aim on average, so each intent stays in its own band (`build-12/B2-strategy.txt:27`). New S5: for each
   intent, its own band is the band it lands in most often, AND the heart-band share still falls and the waste-band
   share still does not fall across heart > edge > expand > waste (the order half that still holds). Measure the
   values on the current page first; the check must be able to FAIL (show one mutant or a hand-broken plan that fails
   it). Keep S5's heart/attack half unchanged. Put S5 on B2's write list in a resume sheet, re-run `strategy`, then
   finish B2's remaining steps. Record in the plan which old S5 value retired and why (g-1511: no stale check left).
9. **Ruling 8 clarified (2026-12-15): reading 2.** "Its own band" = the band the page's aim switch targets for that
   intent AND pitch kind (Tin aims a fastball's expand at shadow and its waste at chase), not the band at the same
   position in the order. Measured: 0 mismatches at all four levels, smallest aimed-band share 87.0% (Youth expand
   changeups, `build-12/s5/strategy-k.txt`); the positional reading fails at Youth by design (no curveball,
   `build-12/s5/strategy.txt`). The aimed band is read from the page's aim switch, never retyped. Keep the strict
   heart fall, the non-falling waste share, and the heart/attack half. Prove it can fail with MU-s5-edge.
10. **S5 mutants (2026-12-15): both are required.** MU-s5-edge proves the order clauses can fail. Because the
    own-band clause reads its expectation from the page's aim, it needs its own mutant that leaves the aim alone and
    widens the landing (for example a page copy whose `makePitch` scales the miss by 10); it must print `[FAIL] S5`
    on the own-band clause. Record each mutant's failing clause in the resume sheet's results.
11. **swing spec TAPS at-bat 1 (2026-12-15): option (A).** The spec's at-bat 1 plan needs 4 pitches; force its taken
    first pitch out of the zone, the same way it already forces tapped pitches into it (`playPitch`, tested patch
    `build-12/lead4_take_proto.py`, proof `build-12/lead4-proto-swing.txt`: 8 PASS, 0 FAIL). `shoot.mjs` swing goes on
    B2r2's write list; say in the patch comment why the take is forced (at-bat 1 must last 4 pitches). Then finish
    sheet-B2r steps 3-8 and B2.done. The stale committed swing-rig shots are open-list item bb-q1239 (not this job).
