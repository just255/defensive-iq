# B2 progress (SHEET-7, sheet-B2 v5)

- 2026-12-14: start. index.html sha256 ee79fe68ac168bda8e4864059b7680ccfb9d9be1334188f0163d01de63a8ca0c (matches the
  lead fold in B1-DONE). shoot.mjs at start 8b54bf22e0eec8f1591e576e63714826f52b10bb4958db503ed8ce8ebae4a70b (HEAD),
  copy in the session scratchpad `b2/b2_shoot-head.mjs`.
- Read: sheet-B2 v5, plan-7 v5, B1-DONE, shoot.mjs, the page's swing code (index.html 5092-5267), lead8_probe4_fn,
  lead7_probe2, b1_probe, lead9_greps.
- Next: write shoot.mjs (proof exposure, swing-rig, R16live, batterCheck) and .proof-7/b2_pitcher.mjs.
- Code written (shoot.mjs swing-rig, R16live, batterCheck; .proof-7/b2_pitcher.mjs). node --check OK.
- Next: trial run `node shoot.mjs swing-rig` -> build-7/b2_swing-rig-try1.txt (debug run, not a counted run).
- try1 (build-7/b2_swing-rig-try1.txt): every row PASS except R13 (all 8 level/size cases, ball px hidden 4861-6242, zone 0). Investigating with .proof-7/b2_r13probe.mjs.
- Next: node .proof-7/b2_r13probe.mjs hs 390 844 -> build-7/b2_r13probe-hs-390.txt
- probe hs 390x844 (build-7/b2_r13probe-hs-390.txt): only the inside-high corner (x -1.36, y -1.67), all 3 types, from 45 ms before the plate; hands at the load in view A top-left hide the ball (shots .proof-7/b2_r13-worst-hs-390.png, b2_r13-mask-hs-390.png). R13 is a STOP (sheet: do not move camera A).
- Next: node .proof-7/b2_r13probe.mjs youth 412 915 -> build-7/b2_r13probe-youth-412.txt, then STOP report.

# B2 successor (sheet-B2 v6), 2026-12-14
- start: index.html ee79fe68... OK; shoot.mjs 0aa92fbb... OK, copied to .proof-7/b2_shoot-v5.mjs.
- Next: edit shoot.mjs (R13 gated/corner sets, R13corner row and shot, close hand crops).
- shoot.mjs edited (v6 changes), node --check OK. Next: node shoot.mjs swing-rig -> build-7/b2_swing-rig-v6-1.txt
- run 1 (b2_swing-rig-v6-1.txt): exit 0, every row PASS; crops dir (1,.3,0) everywhere. Next: look at shots, then run 2.
- mutant (crops never find a dir, to print every direction's sight): node shoot.mjs swing-rig -> build-7/b2_swing-rig-mutant-sight.txt; restore after (hash efa65b85...)
- mutant run: crops print 'right hidden' from (-1,.3,0) on tophand/snap, [FAIL] crops x3, exit 1. shoot.mjs restored. Next: run 2 -> build-7/b2_swing-rig-v6-2.txt
- run 2 (b2_swing-rig-v6-2.txt): exit 0, 78 PASS 0 FAIL; rows equal to run 1 but R3live/R7/R16 live texts. Next: look at shots, then swing, physics follow batter B-13u, b2_pitcher.
- shots of run 2 looked at. Next: node shoot.mjs swing -> build-7/b2_swing-v6-1.txt
- swing run (b2_swing-v6-1.txt) exit 0. Next: node shoot.mjs physics follow batter B-13u -> build-7/b2_physics-v6-1.txt
- physics follow batter B-13u (b2_physics-v6-1.txt): exit 0, CONTACT 72/72, PHYSICS PASS 725/725, PLAY PASS 85, Follow PASS, Console errors 0. Next: node .proof-7/b2_pitcher.mjs .. -> build-7/b2_pitcher-v6-1.txt
- comment fix (metres -> meters) after the runs; rerunning all on the final file. Next: swing-rig x2 -> b2_swing-rig-v6-3/-4.txt, swing -> b2_swing-v6-2.txt, physics follow batter B-13u -> b2_physics-v6-2.txt (one chain, b2_final.done)
- final runs (v6-3, v6-4, swing v6-2, physics v6-2) all pass on f6979ffd. Next: write B2-DONE.md
