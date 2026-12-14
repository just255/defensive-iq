# SHEET-8 fix round 1 (builder B3) - answers final review 1

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (all paths below are relative to it).
The verdict you answer: `artifacts/SHEET-8/work-review-1/review.md` if saved, else the text in section 1 below.
Plan: `plan-8.md` v4 (sha256 feec55ca4c1a8497...). Job sheet: `SHEET-8.md`. Read both, and the code standard you preload.

## 1. What failed (the reviewer's blocking finding, E3: "logic duplicated instead of shared")
The same test rule is written twice, once in node `pitch-check.mjs` and once in `shoot.mjs`'s `strategy` spec.
I (the orchestrator) re-read each site on the graded tree; line numbers are as of index.html abc63599 /
shoot.mjs 1288d5e1 / pitch-check.mjs 558906d0 - grep for the text, the numbers may drift.

- **(a) Which SITUATION column a history picks** (the last two pitches both fastballs -> column 1):
  `pitch-check.mjs:136-138` (`const ff = n >= 2 && C.FASTBALL_KINDS.includes(...)`, `C.SITUATION[name][ff ? 1 : 0]`)
  and `shoot.mjs:1454-1457` (`function situationAfter(count,kinds)`). shoot.mjs's copy runs in NODE (it builds the
  cells passed to the page as JSON), so both callers can import one function.
- **(b) How an AIM_RING row is read** ("along" = max |ring|, else the y ring): `pitch-check.mjs:173` and
  `shoot.mjs:1556` (inside `strategyRun`, which runs IN THE PAGE; it receives `cases` as JSON).
- **(c) The aim-ring tolerance typed twice:** `pitch-check.mjs:18` `const AIM_TOL = 1e-9;` and the page's S4 using
  the swing rig's generic `EXACT=1e-9` (`shoot.mjs:942`, read at :1534 `const {EXACT}=rig`). Do NOT change the
  rig's EXACT or its other readers; S4 and P3 must read one named aim tolerance from one home.
- **(d) A row tally written twice:** `pitch-check.mjs:48-60` (`function tally()` with `t.expect`, `t.detail`,
  `t.ok`) and `shoot.mjs:1536-1538` (`tally`, `expect`, `said`, in the page). Different shapes today.

## 2. Requirements (the WHAT; the HOW is yours)
R1. Each of (a), (b), (c), (d) has exactly ONE definition, and both checks use it. Nothing is retyped.
R2. Expected values stay in `strategy-cases.mjs` (its header calls it their one home). A rule FUNCTION may live
    there or in a new small module; your choice, say which and why in the report. `strategy-cases.mjs` is generated
    by `.proof-8/lead_make_cases.py`: anything you add to the generated part must also be added to the generator, so
    that running a scratch copy of the generator still reproduces the file byte for byte (hash it and report). Text
    below the `---- TL_CASES ----` marker is hand-appended and is not generated.
R3. A function the page needs must reach it without a copy: the file already injects whole functions into the page
    by source (`KIT_INSTALL='('+pageKit.toString()+')()'`, shoot.mjs:1073; `strategyEdges.toString()` at :1508).
    A function injected this way must be self-contained (no closure over module variables).
R4. **Swing check strength (reviewer backlog 1, P2, included):** since SHEET-8 the `swing` spec skips a tap when
    `proof.inTouchArea(aim)` is false (shoot.mjs:452-455), and nothing counts that a miss (number 1), a late tap
    (number 2) and a contact (later numbers) actually ran. Make the spec FAIL unless each of those three ran at
    least once wherever it ran before SHEET-8 (compare with `index-v7.html`-era behavior via `git show HEAD:working/view-mock-astra/shoot.mjs`).
    How it gets in-reach pitches (forcing the pitch as `hitCase` does, or another way) is yours; a hunted seed is
    the weakest option - if you use one, say so.
R5. **Aim-cell table (reviewer backlog 2, P2, included):** nothing pins the aim cells or the cell draw. Add the
    Count's kinds' aim cells as a literal oracle in `strategy-cases.mjs`, each value cited to Tin League
    `scripts/game/pitch.gd` at HEAD (read with `git -C E:/dev/baseball-game-tin show HEAD:scripts/game/pitch.gd`;
    the reviewer cites lines 37-106 and 309-348), and a node row in `pitch-check.mjs` that compares the ported
    `TL.Pitch.KINDS` aim cells with it. Prove it kills the reviewer's mutants G7 (one changeup cell x 0.70 -> 0.10)
    and G8 (four-seam loses two cells), and G1 (`aims[rng.randi() * 0]`, i.e. always the first cell) if a node row
    can reach it; if G1 cannot be reached in node, say so and leave it.

## 3. Fence
Write ONLY: `pitch-check.mjs`, `shoot.mjs`, `strategy-cases.mjs`, `.proof-8/lead_make_cases.py` (only if R2 needs
it), one new module if you choose one, and `build-8/B3-*` files. Do NOT edit `index.html`, `tl-blocks.mjs`,
`physics-check.mjs`, `play-check.mjs`, `plan-8.md`, `SHEET-8.md`, `OVERNIGHT-CALLS.md`, park files (park-*,
plan-9.md, artifacts/SHEET-9/, park-astra/, astra-prompt-9-1.md) or `anim/*.glb`. Exact-text Edits only on
existing files; shoot.mjs and index.html have very long lines - always `cut -c1-200`, never print whole.
Never commit. Never touch `E:/dev/baseball-game-tin` except `git show HEAD:`.

## 4. Runs (you run them; no one else runs shoot.mjs now; one run at a time)
Headless only, never resize a browser window, never `chrome.exe --version`, never Python from stdin.
- `node pitch-check.mjs`, `node physics-check.mjs`, `node play-check.mjs`
- `node shoot.mjs physics`, `node shoot.mjs strategy`, `node shoot.mjs swing`, `node shoot.mjs check`,
  `node shoot.mjs swing-rig`
Must hold: PHYSICS 725/725, CONTACT 72/72, PLAY 85, PITCH all PASS (one more row than 9 for R5), strategy 40/40,
swing-rig 78 PASS / 0 FAIL, swing and check PASS, 0 console errors.
Mutants, each in a scratch mirror (never in J itself), each must FAIL on its row: G7, G8 (node), one mutant per
rule (a)-(b) edited in the shared home that both checks catch, and one that disables the miss tap in `swing` (R4).

## 5. Stops
Stop and report (write the question to `build-8/B3-progress.txt`) if: a premise in section 1 is false on the tree;
a requirement can only be met by editing a fenced file; the generator cannot reproduce the file; any baseline moves.

## 6. Report
Keep `build-8/B3-progress.txt` (a line per finished step, time from `date -u`). Write `build-8/B3.done` LAST.
Report: where each shared rule now lives (file:line) and every caller; the generator hash check; every run's
totals; every mutant line; `git status --short -- .`; sha256 of each changed file; LESSONS.
