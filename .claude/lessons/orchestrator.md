# Orchestrator lessons - the Count (read before writing a sheet)

- **Name a pitch by its coordinates and print where it crosses.** Negative y is HIGH (`working/view-mock-astra/NOTES-tests.md:8`), and SHEET-18 rev 1 still had high and low swapped in its table and in row S1, so its worst
  case (Youth low inside, (-0.9, 0.9)) was named "high inside" (sheet review 1, finding 1; `artifacts/SHEET-18/scripts/rv18_1/y.txt`).
- **Take label and tolerance numbers from a fine scan.** A height read first hit to last hit on a grid is up to two steps short: SHEET-18's 0.25 in grid gave 2.5 in where a 0.02 in scan gives 2.74, so its +-0.1 row would have
  failed correct code (finding 2; `rv18_1/h.txt`).
- **Before a row reuses a helper from another spec file, check that it is exported, what it returns on BOTH sides, and that its file is in the Fence.** `outlineGap` returns 0 for every inside point, and `forgive-proof.mjs`'s
  canvas recorder was a local function (finding 3).
- **Give every check in the after list a run in the before list** (finding 5), and say how a changed picture goes back without git (finding 6).
- **A row cannot ask for a tap the page refuses.** `handlePointer` returns early at or past `LATE_TAP_MS` (90 ms), so SHEET-18's 100 ms late row had to set `game.swing` itself (`artifacts/SHEET-18/build-report.md`, "What the sheet got wrong").
- **A "redraws by itself" row uses `listen()` from `overlay-marks.mjs`, never `record()`**, which renders and so hides a missing redraw (same report, LESSONS).
- **Pick swings whose tap is off the ball when a wrong version moves the center:** on the ball and on time, the ball's and the bat's centers are the same point and the wrong version looks right (same report, LESSONS).
- **Prove "contact did not change" with `hit`, `follow` and `forgive`, not `swing`**, which taps in real time (10 ms early in one run, 21 in the next). A spec that printed "Console errors: 0" and then exited 1 with `EPERM` on its `.headless-*`
  folder failed only its cleanup: read the `.err`, repeat the run, remove the folder (same report).
- **The bat has two angles.** The attack angle (about 9 deg) is the way the barrel moves and sets the launch; the bat's lean (`vba_for`, about -32 deg) is how it is held and turns the oval. SHEET-16 read the owner's "swing tilt" (bb-1543) as the first and got the
  oval wrong until bb-1556. When the owner names an angle, say in plain words which of the two is meant.
- **Ask before adding anything to a view the owner did not ask for.** SHEET-18's shaded line-drive area was my idea; I "told" the owner, took no reply as a yes, and spent most of 751,186 tokens on it. It was cut (bb-1560: "It's confusing and doesn't tell me anything").
- **When "remove that" could mean two things on the screen, name both before removing.** bb-1560's "that line" was the shaded band only; I also removed the green ring and had to put it back (bb-1561).
- **`listen`, `record` and `outlineEdge` are not in the live tree:** `overlay-marks.mjs` and `oval-proof.mjs` are in `working/view-mock-astra/artifacts/SHEET-18/removed-green-area/`; the live recorder is the local one in `forgive-proof.mjs`.
- **Stopping a `build-*/runs.sh` run leaves its node and Chrome alive.** Run `working/view-mock-astra/build-18/stop-run.ps1` (it names the spec in its node filter) before the next run.
- **"It can't happen" from a sweep is only as true as the field it counted.** Asked how to hit a home run, I counted `ruling === "home_run"` (over the wall) in 148,500 swings, got 0 and told the owner "you can't"; minutes later the owner had one: `scoring` "home_run" is also
  an inside-the-park one. Count `scoring` / `bases`, the thing the player reads on the screen (`artifacts/SHEET-20/findings.md`).
- **Codex has a short-term limit too.** The SHEET-19 build (8,559,970 in / 39,699 out) used it up and its work review had to wait about 50 minutes (reset 23:02). `agent_run.py --max-wait-minutes 90` waits by itself.
- **Before writing a fielding rule, read DPB's positioning chapter and code, not only the sim file the Count was ported from.** SHEET-20 sent outfield throws to a base and put cutoffs under "not in this job"; the owner: "Outfielders throw to cutoffs. Not to bases" (bb-1568). The rule was already written in `E:/dev/baseball-game-tin/docs/library/baseball/bases-and-backups.md:66-77`
  and `scripts/game/responsibility.gd`. I had opened `relay.gd` and left it for later without asking. Cost: one build (3.0M Codex tokens in).
- **The drawn park bends with one function.** Everything past the infield is built round a 100 m circle (`padding`, `terraces`, `lights`), so one radial bend at load reshapes it (`artifacts/SHEET-21/scripts/wallproto2.py`, pictures `cmp-mlb.png`). Place a light tower whole; bent part by part, the corner lamps shear off their frames.
- **A copy of `shoot.mjs` in a `build-*/` folder runs from that folder:** it changes to its own folder first, so give `PAGE` and output paths relative to it.
- **Read `run.jsonl` a minute after starting Codex, before telling the owner it is working.** The SHEET-20 rev 3 review hit Codex's usage limit on its first request (2026-12-15 23:41, limit resets 04:04); `agent_run.py` waits silently, and I told the
  owner "Codex is reviewing the plan now" 13 minutes later. A `turn.failed` line in `<out-dir>/run.jsonl` is the sign.
- **Do not add an exception to the owner's own words and count silence as a yes.** bb-1568 said "Not to bases"; SHEET-20 rev 3 still let an outfielder throw to a base for an out ("my call, no veto"). The Codex review failed it; following the words exactly changed 2 of 490 throws (`working/view-mock-astra/artifacts/SHEET-20/rev4/rows.txt`).
- **When a shape or rule in a sheet changes, re-run its typed test balls.** MLB 99.5 / 30 / 32 cleared the pointed wall and is a double off the rounded one (`artifacts/SHEET-21/scripts/clear.mjs`).
