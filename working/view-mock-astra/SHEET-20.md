# SHEET 20 - the Count: outfielders throw to the cutoff man (P1, bb-q1286)

Rev 3 (2026-12-16). Rev 2 threw to a base and was held; it is kept as `artifacts/SHEET-20/sheet-rev2.md`, and its code is in the tree uncommitted (also `artifacts/SHEET-20/built-throw-to-bases.patch`). Base: commit b12dedb (SHEET-19, live); `build-21/base.html` is that commit's `index.html`. Built by Codex (owner bb-1564: "You can still use codex").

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
2. **The base he lines up with,** decided once, at contact, with the covers. For each base ahead of the batter, first to home: the time he would reach it without stopping (`Runners.arrival_t`), and the direct throw's time from the primary's predicted hold (`_predicted_hold`, `Throw.delivery`). It is the first base where his time minus the throw's is at least `THROW_MARGIN_S`; none: home.
3. **Where he goes.** The point 0.38 of the way from the primary's run target to that base. He leaves his spot after his own reaction at his own speed, like a cover, and stops there.
4. **When the ball goes to him.** In `_choose`: `Choice.pick` is null, the holder is the primary, there is a cutoff man, and the batter is still live. **A throw that gets an out is still made straight to the base first** (the orchestrator's call: a real outfielder throws through the cutoff man, who lets it go). An infielder, pitcher or catcher with no play still holds. So does the cutoff man.
5. **The throw.** Release by `Throw.release_t` and flight by `Throw.flight_s`, as today. He is thrown to where he will be when the ball gets there: the first step after the release at which the ball's arrival at his position at that step is not later than the step. `held_t` is that step's time.
6. **At the cutoff man.** He holds like any receiver (the 0.45 s pivot exchange; he is on a base only when that point is on one), and `_choose` runs as today: he throws a runner out if he can, else holds, and the play ends when the batter stands on a base. The batter's own decisions already read the next holder's record, so after the release he runs against the cutoff man's arm.
7. A choice made again before the release makes the plan again. A released throw is kept.
8. **The record.** The plan and `play.throw` carry `to`, the ground point thrown to, for both kinds of throw; everything that needs the end of a throw reads it (no second `Field.base_pos(...)` of the same throw). To the cutoff man `to_base` is -1 and `decision` is kind "throw", base -1, who "", margin 0. `fielders[k].role` is `Play.CUTOFF` ("cutoff").
9. No change to the ruling, the primary or `t_ball`. The page's drawing needs nothing: it reads `ball_pos` and the fielders' positions.

## Measured (prototype `artifacts/SHEET-20/rev3/cutoff.py`, output page `build-21/cut.html`)
`artifacts/SHEET-20/rev3/sweep.txt` (`hr-probe6.mjs`), `artifacts/SHEET-20/rev3/plays-base.txt` and `plays-cut.txt` (`find20.mjs`), `artifacts/SHEET-20/rev3/geo.txt`, `artifacts/SHEET-20/rev3/rows.txt`.
| | live page | cutoff man |
|---|---|---|
| A swing like the owner's, MLB: inside-the-park home runs / triples / doubles | 22.0 / 5.3 / 67.0% | 0 / 0 / 94.3% |
| 1,124 random MLB balls: inside-the-park HR, 3B, 2B, 1B, out | 2.2, 0.1, 7.4, 25.8, 64.5% | 0, 1.3, 8.5, 25.7, 64.5% |
| HS | 0.1, 0.1, 2.7, 28.4, 68.8% | 0, 0, 2.9, 28.4, 68.8% |
| Average play, MLB | 4.1 s | 4.1 s |
307 outfield hits in a grid over four levels: every one is thrown in to the cutoff man, 26 to 149 ft (median 57 ft).

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Covers` | Tin's covers.gd: who covers each base, and when | who the cutoff man is; his spot from a point and a base; the 0.38 with its source | the same question: who goes where | any outfielder, base, level |
| index.html `Choice` | Tin's choice.gd: the defense's decision, pure | the base to line up with: a pure function of {base, the runner's arrival, the delivery}; one margin test shared with `pick` | it is the same comparison | any runner, level |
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
| T7 | P1 | Every `LEVELS` ball and every ball of `plays-cut.txt`'s grid ends before `Play.LIMIT_STEPS` with no throw in the air | - |
| T8 | P1 | Where: MLB 99.5 / 24 / 32: the throw's `to` is 232.7 ft from home (to 0.5 ft), it is 2B's own position at `held_t` (to 0.01 m), and 112.1 ft from where he stood at contact (to 0.5 ft) | he does not run; he is thrown to at his spot's end point |
| T9 | P1 | An out still goes straight to the base: Youth 85 / 12 / -32 with runner_error 0.8: LF's first throw is to base 2, "thrown out at second" | every outfield throw goes to the cutoff man |
`F1`'s two fingerprints hash `play.throws`: leave the new `to` out of what is hashed, and the saved hashes stay.

## Runs
- The builder runs only the node checks, plain `node <file>` one at a time, before and after, logs in `build-21/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). "Before" is `node <file> build-21/base.html` where the check takes a page. Never Chrome, `shoot.mjs` or a server (in the sandbox `pitcher-check` has two failures from a permission error: list them, do not chase them): the orchestrator runs the browser specs `hit`, `follow`, `test` and `check`.
- Each P1 row's wrong version runs on a scratch copy of the page in `build-21/`, its failing line in the report.
- Then the sweep on the finished page: in `build-19/`, `node hr-probe6.mjs ../index.html`, beside the table above; and `node geo.mjs ../index.html` in `build-21/`. Both equal the prototype's (`artifacts/SHEET-20/rev3/sweep.txt`, `artifacts/SHEET-20/rev3/geo.txt`).

## Fence
`index.html`, `play-check.mjs`, one line in `NOTES-tests.md`, and `build-21/`. No git command that writes, no file outside this folder, no Python from standard input. Keep each file's line endings. `SHEET-20.md` does not change.

Not in this job: the other men's backups (DPB has them: the pitcher, the catcher and the other outfielders), runners on base, the outfield wall's shape (bb-q1285), animated fielders (bb-q1283).

## Stop and report
An out in the `LEVELS` table or Tin's own cases that changes; any inside-the-park home run left in the sweep; any choice this sheet leaves open.

## Report
What changed per file, each row with its numbers, each wrong version with the row it failed, the sweep beside the prototype's, and what was not run.
