# SHEET 20 - the Count: outfielders throw to the cutoff man (P1, bb-q1286)

Rev 4 (2026-12-16; rev 3 is `artifacts/SHEET-20/sheet-rev3.md`, its review `artifacts/SHEET-20/rev4/codex-review/review.txt`, applied here). Rev 2 threw to a base and was held; it is kept as `artifacts/SHEET-20/sheet-rev2.md`, and its code is in the tree uncommitted (also `artifacts/SHEET-20/built-throw-to-bases.patch`). Base: commit b12dedb (SHEET-19, live); `build-21/base.html` is that commit's `index.html`. Built by Codex (owner bb-1564: "You can still use codex").

For: builder.

**Owner:**
- bb-1568: "Outfielders throw to cutoffs. Not to bases. But to do that you'll have to look up DPBs player positioning logic."
- "This one was called a HR when it was a double" and "This was a double and the RF never threw it" (MLB, 99.5 to 99.8 mph to right field).
- bb-1536/1537: "i honestly don't want any hard coded limits. I'd prefer real physics." bb-1541: "No need to test it. I'll test it by playing."
- bb-1501: "I don't want to diverge from what tin-league is building ... we should consider handing it off to tin-league and copying it". The rules go in the same modules Tin has, so the baseball session can copy them.

## Cause
`Choice.pick` returns null when no throw beats the runner by `THROW_MARGIN_S` (0.2 s), and `Play._choose` then plans HOLD. An outfielder at the wall keeps the ball, so the batter takes base after base and scores: `ruling` "fielded", `scoring` "home_run".

## Where the rule comes from (read)
DPB's older game, `E:/dev/baseball-game-tin`: `E:/dev/baseball-game-tin/docs/library/baseball/bases-and-backups.md:74` (2B and SS: "one covers second, the other goes out as the cut-off for a throw to second"), and `E:/dev/baseball-game-tin/scripts/game/responsibility.gd:113` (the cutoff stands on the line from the fielder to the base, 0.38 of the way in). The sim the Count is ported from, `E:/dev/tin-league/sim/play/`, has no cutoff man. The bases are always empty here, so first and third need nobody else: the free middle infielder is the cutoff man for every base.

## What it does
1. **Who.** When the primary fielder is an outfielder, the middle infielder who does not cover second (`Covers.assign` names the one who does) is the cutoff man. Any other primary: no cutoff man, and everything is as on the base commit.
2. **The base he lines up with,** decided once, at contact, with the covers. For each base ahead of the batter, first to home: the time he would reach it without stopping (`Runners.arrival_t`), and when a throw straight from the primary would be caught there: from his predicted hold (`_predicted_hold`, a dive's recovery included), never his own run to the base, and not before the base's cover is there (no cover: never). It is the first base where the batter's time minus the throw's is at least `THROW_MARGIN_S`; none: home.
3. **Where he goes.** The point 0.38 of the way from the primary's run target to that base. He leaves his spot after his own reaction at his own speed, like a cover, and stops there.
4. **When the ball goes to him.** Every throw by an outfielder who is the primary goes to the cutoff man, never to a base (bb-1568), even when a throw to a base would get an out; with no play he throws in too, also when the batter already stands on a base. The one thing that comes first is today's: when `Choice.pick` gives him his own run to a base, he makes it. No live runner: he holds. An infielder, pitcher or catcher decides as today. So does the cutoff man once he has the ball.
5. **The throw.** Release by `Throw.release_t` and flight by `Throw.flight_s`, as today. He is thrown to where he will be when the ball gets there: the first step after the release at which the ball's arrival at his position at that step is not later than the step. `held_t` is that step's time. If no such step comes before `Play.LIMIT_STEPS` (a pickup about 22 s after contact), there is no throw: he holds.
6. **At the cutoff man.** He holds like any receiver (the 0.45 s pivot exchange; he is on a base only when that point is on one), and `_choose` runs as today: he throws a runner out if he can (a relay), else holds, and the play ends when the batter stands on a base. The batter's own decisions already read the next holder's record, so after the release he runs against the cutoff man's arm.
7. A choice made again before the release makes the plan again. A released throw is kept.
8. **The record.** The plan and `play.throw` carry `to`, the ground point thrown to, for both kinds of throw; everything that needs the end of a throw reads it (no second `Field.base_pos(...)` of the same throw). To the cutoff man `to_base` is -1 and `decision` is kind "throw", base -1, who "", margin 0. `fielders[k].role` is `Play.CUTOFF` ("cutoff"). The -1 never reaches a base lookup (`Field.base_pos`, `BASE_NAMES`, the cover maps).
9. No change to the ruling, the primary or `t_ball`. The page's drawing needs nothing: it reads `ball_pos` and the fielders' positions.

## Measured (prototype `artifacts/SHEET-20/rev4/cutoff.py`, which edits rev 3's; output page `build-21/cut4.html`)
`artifacts/SHEET-20/rev4/sweep.txt` (`hr-probe6.mjs`), `geo.txt` and `rows.txt` (`rows4.mjs`, the live page and the prototype) beside it; `artifacts/SHEET-20/rev3/plays-base.txt` and `plays-cut.txt` (`find20.mjs`).
| | live page | cutoff man |
|---|---|---|
| A swing like the owner's, MLB: inside-the-park home runs / triples / doubles | 22.0 / 5.3 / 67.0% | 0 / 0 / 94.3% |
| 1,124 random MLB balls: inside-the-park HR, 3B, 2B, 1B, out | 2.2, 0.1, 7.4, 25.8, 64.5% | 0, 1.3, 8.5, 25.7, 64.5% |
| HS | 0.1, 0.1, 2.7, 28.4, 68.8% | 0, 0, 2.9, 28.4, 68.8% |
| Average play, MLB | 4.1 s | 4.1 s |
307 outfield hits in a grid over four levels: every one is thrown in to the cutoff man, 26 to 149 ft (median 57 ft). 3,000 random balls over the four levels with random reactions and runner errors: 490 outfield throws, all to the cutoff man, no play unfinished; rev 3 had sent 2 of them straight to a base.

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Covers` | Tin's covers.gd: who covers each base, and when | who the cutoff man is; his spot from a point and a base; the 0.38 with its source | the same question: who goes where | any outfielder, base, level |
| index.html `Choice` | Tin's choice.gd: the defense's decision, pure | the base to line up with: a pure function of {base, the runner's arrival, the throw's}; one margin test shared with `pick` | it is the same comparison | any runner, level |
| index.html `Runners` | Tin's runners.gd: where a runner is and when he arrives | the bases ahead with his arrival at each, reusing `arrival_t` | the arrival rules live there | a runner under way |
| index.html `Throw` | Tin's throw.gd: release, flight, delivery | the throw to a moving man (item 5), given his position as a function of time | it is a throw's timing | any receiver |
| index.html `Play` | joins the parts | assigning him, moving him, item 4's condition, `to` | that is this class's job | both kinds of throw |
| play-check.mjs | checks the play layer | the rows below | existing file for these rows | - |
Rev 2's code goes: start `index.html` again from `build-21/base.html`, and replace rev 2's rows in `play-check.mjs` (keep T5's saved table, T4 and T7). The prototype shows the behavior; write it properly, do not paste it (it sets `i` and `t` by hand at contact, and puts the throw's timing in `Play`).

## Must prove (all in `play-check.mjs`; level plays use its own fields, mean reactions, runner_error 0 unless given, `kitLaunch(mph, deg, spray)`)
| id | P | Row | Wrong version |
|---|---|---|---|
| T1 | P1 | MLB 99.5 / 24 / 32 and HS 99.5 / 24 / 32: a double; RF holds, throws once with `to_base` -1, 2B has it at the end. MLB 99.5 / 30 / 32: a triple, the same throw. All three are inside-the-park home runs on the base page | the rule removed |
| T2 | P1 | The line-up function, deliveries at time 0: first base too late and second in time gives the second; both in time gives the first; a margin of exactly 0.2 s counts and one just under does not; none in time gives the last | `>` for `>=`; none in time gives the first |
| T3 | P1 | Youth 60 / 30 / -40: the batter stands on first when LF chooses, LF throws to SS, a single | a standing runner means HOLD |
| T4 | P1 | An infielder still holds: Youth 30 / -2 / -44: 3B holds, a single, no throw | a cutoff man for every primary |
| T5 | P2 | The `LEVELS` table's 28 balls: the same rulings, out events, out words and primary fielder as the table saved from the base page | - |
| T6 | P1 | Who: MLB 92 / 12 / -20 LF to SS; 100 / 12 / -5 CF to SS; 100 / 12 / 5 CF to 2B | always 2B |
| T7 | P1 | Every `LEVELS` ball and every ball of `plays-cut.txt`'s grid ends before `Play.LIMIT_STEPS` with the ball held or dead, never with a throw in the air | the play ends at the release |
| T8 | P1 | Where: MLB 99.5 / 24 / 32: the throw's `to` is 232.7 ft from home and 112.1 ft from where 2B stood at contact (each to 0.5 ft), and 2B's own position at `held_t` (to 0.01 m). The same ball with only 2B's reaction changed: 3 s, caught on the run 97.7 ft from his spot, 220.2 ft from home; 15 s, caught at his spot (0 ft). In all three the ball's arrival there is not later than `held_t`, and at the step before it is | he does not run; he is thrown to at his spot's end point |
| T9 | P1 | Never straight to a base: Youth 85 / 12 / -32 with runner_error 0.8: LF's one throw goes to SS, a double, no out. A relay still gets an out: MLB 99.5 / 24 / 32 with runner_error 0.8: RF to 2B to third, scoring "double", `out_how` "thrown out at third", one tag out at base 3 | `pick`'s base first, as rev 3 |
| T10 | P1 | The late pickup: MLB 99.5 / 24 / 32, RF's reaction 22 s, everyone else 60 s, runner_error -40: no error, RF holds, a single, the play over before `Play.LIMIT_STEPS` | the function throws when it finds no step |
| T11 | P2 | The record on T1's MLB ball, read at contact, just after the release and at the end: role "cutoff" typed in the check, on 2B only, and on nobody when the primary is an infielder (T4); `decision` as item 8; the sampled ball on the line from `from` to `to`; holder RF, none, 2B. The stats record and the page's result words for it say a double to right field | - |
`F1`'s two fingerprints hash `play.throws`: leave only the new `to` out of what is hashed, and the saved hashes stay.

## Runs
- The builder runs only the node checks, plain `node <file>` one at a time, before and after, logs in `build-21/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). First copy `build-21/base.html` over `index.html`; "before" is then the plain runs from this folder (a page in `build-21/` has no stats files beside it, so `stats-check` cannot read it). Never Chrome, `shoot.mjs` or a server (in the sandbox `pitcher-check` has two failures from a permission error: list them, do not chase them): the orchestrator runs the browser specs `hit`, `follow`, `test` and `check`.
- Each P1 row's wrong version runs on a scratch copy of the page in `build-21/`, its failing line in the report.
- Then the sweep on the finished page: in `build-19/`, `node hr-probe6.mjs ../index.html`, beside the table above; and `node geo.mjs ../index.html` in `build-21/`. And `node rows4.mjs ../index.html` in `build-21/`. All three equal the prototype's (`artifacts/SHEET-20/rev4/`).

## Fence
`index.html`, `play-check.mjs`, one line in `NOTES-tests.md`, and `build-21/`. No git command that writes, no file outside this folder, no Python from standard input. Keep each file's line endings. `SHEET-20.md` does not change.

Not in this job: the other men's backups (DPB has them: the pitcher, the catcher and the other outfielders), runners on base, the outfield wall's shape (bb-q1285), tighter timing (bb-q1289), words for a batter put out after his hit ("Double to right field" says nothing of the out), animated fielders (bb-q1283).

## Stop and report
An out in the `LEVELS` table or Tin's own cases that changes; any inside-the-park home run left in the sweep; any choice this sheet leaves open.

## Report
What changed per file, each row with its numbers, each wrong version with the row it failed, the sweep beside the prototype's, and what was not run.
