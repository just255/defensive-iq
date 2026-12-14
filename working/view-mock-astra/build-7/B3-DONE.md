# B3 DONE - SHEET-7 mutants (sheet-B3 v6), 2026-12-14

DONE. 22 of 22 mutants run, 22 KILLED, 0 SURVIVED (M13b not run: M13 was killed).

## M0 control (`.proof-7/mut/M0/`, the same copies, no edit): PASS
- `swing-rig`: 78 [PASS], 0 [FAIL], `Console errors: 0`, exit 0, 49.9 s (`M0/swing-rig.log`)
- `B-13u`: `Console errors: 0`, exit 0 (`M0/B-13u.log`)
- `node b2_pitcher.mjs .`: `[PASS] R19 4 of 4`, exit 0 (`M0/pitcher.log`)

## Mutants
Script `.proof-7/mut/b3_mutants.py` (sha256 3c7a206f...; dry pass first: 23 of 23 old texts found exactly once).
Each mirror `.proof-7/mut/<id>/` holds `edit.diff`, `run.log` and `run.log.meta.json` (command, times, exit code);
all rows in `.proof-7/mut/b3_results.json`, one line each in `build-7/B3-progress.md`. Batch 03:50:46 to 04:27:11
local time (progress file). A mutant run that fails a row throws at the end, so it prints no `Console errors:` line.

| id | edit (index.html) | expected | killed | every [FAIL] id printed (count) |
|---|---|---|---|---|
| M1 | `LOAD_LEAD_S = -.1` | R1 | yes | R1, R1live |
| M2 | `loaded`: `clamp((t - LOAD_START) * 2, ...)` | R2 | yes | R2 |
| M3 | `WHIP_S = SWING_CONTACT - SWING_LOAD` | R3 | yes | R3 |
| M4 | `SWING_CONTACT + 2*(after - WHIP_S)` | R4 | yes | R4 |
| M5 | `loaded = t => Math.max(t - LOAD_START, 0)` (no upper clamp) | R5 | yes | R1, R5, R8, R1live, R5live, R7, R13 x5 |
| M6a | `poseBatter(0)` dropped from `nextAtBat` | R6 | yes | R6 (the nextAtBat row: "pose call clip t none"; startPitch row PASS) |
| M6b | `loaded` returns SWING_LOAD when `t < LOAD_START` | R6 | yes | R2, R8, R6 x2 (nextAtBat and startPitch rows, both clip t 0.675) |
| M7 | `poseBatter(RELEASE + (now - pitch.releaseAt)/1000)` for `poseBatter(clipTime)` | R7 | yes | R7 |
| M8a | whip `from = 0` | R8 | yes | R8 |
| M8b | whip `from = SWING_LOAD` | R8 | yes | R8 |
| M9a | `BAT_TILT_DEG = 0` | R9 | yes | R9 x4, R10 x4 |
| M9b | in `place`, the slide line replaced by v6's `body.position.set(L===LEVELS.mlb \|\| L===LEVELS.hs ? -.906 : -.83,0,-.045)` | R9 | yes | R9 x4 |
| M10 | `BAT_TILT_DEG = 40` | R10 | yes | R10 x4, R13 x8 |
| M11 | bat `body.attach(bat)` after `body.add(r.rig)` at the contact frame (keeps its contact-frame transform on the body) | R11 | yes | R11 x4, R12 x4, R13 x8 |
| M12a | `driveTopArm();` removed from `pose` | R12 | yes | R12 x4, R12r x4, R13 x2 |
| M12b | only `if (topHand.released) return;` deleted | R12r | yes | R12r x4 |
| M12c | `pole = ...normalize().negate()` | R12p | yes | R12p x4 |
| M13 | `hitter.body.position.x += .35;` after `hitter.place(...)` in `selectLevel` | R13 | yes | R9 x4, R13 x8 (gated ball px hidden worst 12402-14114) |
| M13b | not run (M13 killed; sheet step 3) | R13 | - | - |
| M14 | in `place`, `r.pose(92 / SWING_HZ)` for `r.pose(SWING_CONTACT)` | R14 | yes | R14 |
| M16 | `game.swing && game.swing.contact.kind === 'in_play' ? ...` in `poseBatter` | R16 | yes | R16 |
| M19 | `wear('Head',head).position.set(0,4.4,2.3)` | R19 | yes | R19 ("2 of 4 hashes equal; differ at clip t 0, 1.0") |
| M20 | `loadRig` reads `cmu-swing` with `fetch('anim/cmu-swing.glb')` | loaded / errors | yes: `loaded` never true | none (no row lines; `Scene did not load at file:///...M20/index.html?cam=B&level=13u`; the page logged Chrome's CORS block of the `file://` fetch) |

M20's mirror also holds a copy of `anim/cmu-swing.glb`, so the clip file exists and only the `file://` fetch can fail it.

## Hashes re-checked after the batch
- `index.html` ee79fe68ac168bda8e4864059b7680ccfb9d9be1334188f0163d01de63a8ca0c (= B2-DONE)
- `shoot.mjs` f6979ffd5b6a3c703c89ed8a433048ccbf22dc76f73550ac3d49b07c982f1de3 (= B2-DONE)
