# SHEET 20 - the Count: outfielders throw the ball in (P1, bb-q1286)

Rev 2 (2026-12-15): sheet review 1 (`artifacts/SHEET-20/sheet-review-1.md`, Codex) applied, except its finding 1 (see T1). Base: commit b12dedb (SHEET-19, live). Built by Codex (owner bb-1564: "You can still use codex"). Line numbers are only where things were found.

**HELD (2026-12-15, bb-1568):** "Outfielders throw to cutoffs. Not to bases. But to do that you'll have to look up DPBs player positioning logic." Rev 2 is built (uncommitted in the tree; `artifacts/SHEET-20/built-throw-to-bases.patch`), node and browser checks pass, its work review was stopped. Rev 3 sends the throw to the cutoff man.

For: builder.

**Owner** (phone, MLB, 2026-12-15):
- "This one was called a HR when it was a double" (99.5 mph, 30 deg, right field).
- "This was a double and the RF never threw it" (99.8 mph, 24 deg, right field).
- bb-1536/1537: "i honestly don't want any hard coded limits. I'd prefer real physics." bb-1541: "No need to test it. I'll test it by playing."
- bb-1501: "I don't want to diverge from what tin-league is building ... if we want new features/logic we should consider handing it off to tin-league and copying it". The rule is written as one pure function in `Choice`, so the baseball session can copy it into Tin's `choice.gd`; that hand-off is the orchestrator's.

## Cause
`Choice.pick` returns null when no throw beats the runner by `THROW_MARGIN_S` (0.2 s), and `Play._choose` (`E:/dev/defensive-iq/working/view-mock-astra/index.html:4005-4033`) then plans HOLD. An outfielder at the wall keeps the ball, so the batter takes base after base and scores: `ruling` "fielded", `scoring` "home_run".

## What it does
1. **When:** in `_choose`, `Choice.pick` is null AND the holder is an outfielder (`Defense.is_outfielder`). Everything else is unchanged: a play that can get an out is still made first, and an infielder, pitcher or catcher with no play still holds (without that test a Youth 30 / -2 / -44 grounder is thrown from cover
   to cover until the 30 s guard).
2. **Who:** the lead live runner. None: HOLD. He is going back to a base, or his reaction has not ended: HOLD.
3. **Where - one base ahead of him.** List the bases in order up to home: from the base he is running to, or, when he stands on a base, from his next one. A base with no cover, or covered by the holder, is left out. For each: his arrival there and the ball's (`Throw.delivery(...).t`, which already waits for the cover).
   - Running: his arrival at a base past his target is the time he reaches it without stopping (`Runners.arrival_t` gives that for any base ahead). Throw to the FIRST base where his arrival minus the ball's is at least `THROW_MARGIN_S`; when there is none, to the LAST base of the list.
   - Standing: the first base of the list, with no time test.
   - An empty list, or the chosen delivery is a carry (`delivery.carry`): HOLD, as today.
4. **The throw is an ordinary throw:** the same plan fields, exchange, release, flight, receiver and runner decisions as today's. `_choose` runs again at today's decision points, so a throw not yet released may change its base; a released one is kept to its reception. No new number anywhere.
5. `decision` records it like any throw: kind, base, the runner and his margin at that base (it can be under 0.2 s or negative).
6. The play's end, the ball's ruling, the primary fielder and `t_ball` do not change. The view needs nothing: SHEET-19's throw is drawn from the same record.

## Measured
Prototype `artifacts/SHEET-20/scripts/throwin2.py` (variant "ahead", on the SHEET-19 page). Sweep: `ahead-sweep.txt`, replayed with `build-19/hr-probe6.mjs`; play by play: `plays-before.txt`, `plays-after.txt`, replayed with `build-19/find20.mjs`. The "live page" figures are from the page before SHEET-19 (`build-19/live.html`).
| | today | one base ahead |
|---|---|---|
| A swing like the owner's, MLB: inside-the-park home runs / doubles | 22.0% / 67.0% (page before SHEET-19 55.7% / 39.7%) | 0% / 94.3% |
| 1,124 random MLB balls: inside-the-park HR, 3B, 2B, 1B, out | 2.2, 0.1, 7.4, 25.8, 64.5% | 0, 1.8, 8.0, 25.7, 64.5% |
| HS | 0.1, 0.1, 2.7, 28.4, 68.8% | 0, 0, 2.9, 28.3, 68.8% |
| Average play, MLB | 4.1 s | 4.5 s |
Always throwing to the base he is running to was tried and dropped: it gave 3.1% triples in MLB and turned singles into doubles (HS doubles 6.3%).
All 94 `play-check` rows and the other node checks pass on the prototype. A batter credited with a hit and then put out on a later base came up 0 times in 11,342 balls on either page (`hr-tail7.js`).

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Choice` | Tin's choice.gd: the defense's decision, pure | one pure function: takes the list of {base, the runner's arrival, the ball's delivery} and whether he is standing, returns the chosen entry and its margin, or null; one margin test shared with `pick` | it is the same decision, and Tin's file can take it as it is | any runner, base, level |
| index.html `Runners` | Tin's runners.gd: where a runner is and when he arrives | his bases ahead with his arrival at each, beside `candidates`, reusing `arrival_t` and `time_to_next` | the arrival rules live there | a runner standing or running |
| index.html `Play._choose` | joins the decision to the play | item 1's condition; the throw plan is built in ONE place for both kinds of throw | the plan is made there today | both throws |
| play-check.mjs | checks the play layer | the rows below | existing file for these rows | - |

## Must prove (all in `play-check.mjs`; level plays use its own MLB / HS / Youth fields, mean reactions, runner_error 0, `kitLaunch(mph, deg, spray)`)
| id | P | Row | Wrong version |
|---|---|---|---|
| T1 | P1 | MLB 99.5 / 24 / 32: a double, RF holds, throws, 3B has it at the end. HS 99.5 / 24 / 32: the same. MLB 99.5 / 30 / 32: a triple, RF throws to C. All three are inside-the-park home runs today. (Review finding 1 wanted the last one forced to a double. Not done: 32 deg is not known to be the owner's ball, 94% of swings like the owner's are doubles and none a triple, and on that ball the batter beats a throw to third.) | the rule removed |
| T2 | P1 | The real selector, deliveries at time 0: first base too late and second in time gives the second; both in time gives the first; a margin of exactly 0.2 s counts and one just under does not; none in time gives the last; standing gives the first with no test; an empty list gives null | `>` for `>=`; none in time gives the first |
| T3 | P1 | Standing runner: Youth 60 / 30 / -40: he stands on first when LF chooses, LF throws to 2B, a single | a standing runner is skipped |
| T4 | P1 | An infielder still holds: Youth 30 / -2 / -44: 3B holds, a single, no throw, the same as before | the outfielder test removed (the play never ends) |
| T5 | P2 | For the `LEVELS` table's 28 balls: the same rulings, out events, out words and primary fielder as a table saved from the base page | - |
| T6 | P2 | `decision` read right after RF chooses in T1's first play: by RF, throw, base 3, the batter, margin 0.8687 s (to 0.001) | the early return that skips it (the prototype does) |
| T7 | P1 | Every `LEVELS` ball and every ball of `plays-after.txt`'s grid ends before `Play.LIMIT_STEPS` with no throw in the air | - |

## Runs
- The builder runs only the node checks, plain `node <file>` one at a time, before and after, logs in `build-20/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). Never Chrome, `shoot.mjs` or a server (in the sandbox `pitcher-check` has two failures from a permission error: list them, do not chase them): the orchestrator runs the browser specs `hit`, `follow`, `test` and `check`.
- Each P1 row's wrong version runs on a scratch copy of the page in `build-20/`, its failing line in the report.
- Then the sweep again on the finished page, beside the table above: `build-19/hr-probe6.mjs` run in `build-19/` with `../index.html`.

## Fence
`index.html`, `play-check.mjs`, one line in `NOTES-tests.md`, and `build-20/`. No git command that writes, no file outside this folder, no Python from standard input. Keep each file's line endings. `SHEET-20.md` does not change.

Not in this job: cutoff men on long throws, the outfield wall's shape (bb-q1285), animated fielders (bb-q1283).

## Stop and report
An out in the `LEVELS` table or Tin's own cases that changes; any inside-the-park home run left in the sweep, or a hit that also reads as an out (report the launch); any choice this sheet leaves open.

## Report
What changed per file, each row with its numbers, each wrong version with the row it failed, the sweep table, and what was not run.
