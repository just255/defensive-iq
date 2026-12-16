# Outfielders never throw the ball in (bb-q1286), 2026-12-15

Owner: "This one was called a HR when it was a double" (MLB, 99.5 mph, 30 deg, right field); "This was a double and the RF never threw it".

- **Cause (read and replayed):** `Choice.pick` gives null when no throw beats the runner by `THROW_MARGIN_S` (0.2 s), and `Play._choose` then plans HOLD. The outfielder stands with the ball at the wall, each base is
  again "too far to throw in time" from there, and the runner goes on to score. The scorer calls it `home_run`, bases 4, with `ruling` "fielded". Tin League's rule, not a port slip: `E:/dev/tin-league/sim/play/choice.gd:19` ("no throws to try in M1").
- **Replay:** `hr-tail4.js`: 226 of 400 like swings scored as home runs, CF holding the ball from 5.9 s to 13.9 s.
- **Prototype:** `throwin.py` writes a scratch page: an outfielder with no play throws to the base ahead of the runner (the one he runs to, or the next when he stands on one), if it has a cover.
- **Sweep** (`throw-in-sweep.txt`, `hr-tail5.js`; build one with `cat hr-head.txt hr-tail5.js`, run in build-19/ with a page path). Owner's swing: live 55.7% inside-the-park home runs and 39.7% doubles; SHEET-19 22.0% and 67.0%; prototype 0% and 94.3%.
  1,200 random swings a level: inside-the-park home runs 2.2% (MLB) and 0.1% (HS) fall to 0. Outs do not change. MLB triples 0.1% to 3.1%, play 4.1 to 4.7 s long. To settle in the sheet: whether triples at 3.1% of balls in play are too many, cutoffs on long throws (`baseball-game-tin scripts/game/relay.gd` has them).
- Home runs over the wall: none in 148,500 swept swings a page version (longest MLB 398 ft, wall 400 ft on every bearing): bb-q1285.

## Cutoffs (bb-1568), for rev 3: where DPB keeps the rule (read 2026-12-15, not yet traced)
- The older game, `E:/dev/baseball-game-tin`: `scripts/game/responsibility.gd` (`assign(primary, spot, target_base, ...)` gives each man field / cover / backup / cutoff / hold; `spot_for` gives where that job stands), `scripts/game/relay.gd` (`plan`: legs through the cutoff man, chosen by `_cutoff_between`: an infielder 20-90% of the way
  along the throw, nearest its line, never the man covering the base), used in `scripts/game/play.gd:649-666` and `:1687`. Who cuts off what: `docs/library/baseball/bases-and-backups.md:66-77` (1B cuts throws home from right, 3B from left, one of 2B / SS covers second and the other goes out as the cutoff).
- The newer sim, `E:/dev/tin-league/sim/play/`, has NO relay man: `throw.gd:57` clamps long throws in his place and `docs/backlog.md:125` says so. The Count's play code is a port of this one, so its `Covers` gives only who covers each base.
- Still useful from rev 2: the base to line up with is one base ahead of the runner; false home runs fell to 0 and outs did not change (`scripts/ahead-sweep.txt`).
- To settle from the code: the cutoff man's run to his spot and whether he is there in time, what he does with the ball (throws on when there is an out, else holds and the play ends), and whether `Throw.k_of`'s clamp past 270 ft then counts the relay twice.
