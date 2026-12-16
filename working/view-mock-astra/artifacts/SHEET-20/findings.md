# Outfielders never throw the ball in (bb-q1286), 2026-12-15

Owner: "This one was called a HR when it was a double" (MLB, 99.5 mph, 30 deg, right field); "This was a double and the RF never threw it".

- **Cause (read and replayed):** `Choice.pick` gives null when no throw beats the runner by `THROW_MARGIN_S` (0.2 s), and `Play._choose` then plans HOLD. The outfielder stands with the ball at the wall, each base is
  again "too far to throw in time" from there, and the runner goes on to score. The scorer calls it `home_run`, bases 4, with `ruling` "fielded". Tin League's rule, not a port slip: `E:/dev/tin-league/sim/play/choice.gd:19` ("no throws to try in M1").
- **Replay:** `hr-tail4.js`: 226 of 400 like swings scored as home runs, CF holding the ball from 5.9 s to 13.9 s.
- **Prototype:** `throwin.py` writes a scratch page: an outfielder with no play throws to the base ahead of the runner (the one he runs to, or the next when he stands on one), if it has a cover.
- **Sweep** (`throw-in-sweep.txt`, `hr-tail5.js`; build one with `cat hr-head.txt hr-tail5.js`, run in build-19/ with a page path). Owner's swing: live 55.7% inside-the-park home runs and 39.7% doubles; SHEET-19 22.0% and 67.0%; prototype 0% and 94.3%.
  1,200 random swings a level: inside-the-park home runs 2.2% (MLB) and 0.1% (HS) fall to 0. Outs do not change. MLB triples 0.1% to 3.1%, play 4.1 to 4.7 s long. To settle in the sheet: whether triples at 3.1% of balls in play are too many, cutoffs on long throws (`baseball-game-tin scripts/game/relay.gd` has them).
- Home runs over the wall: none in 148,500 swept swings a page version (longest MLB 398 ft, wall 400 ft on every bearing): bb-q1285.
