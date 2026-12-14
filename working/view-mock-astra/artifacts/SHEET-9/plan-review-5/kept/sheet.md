# SHEET 9 - the Count: park stage 1, behind home plate (P1)

Owner, 2026-12-14: the park in three stages; stage 1 is what sits behind home - backstop, netting, seats, press box,
suites. bb-1470: *"A, but only let astra handle the modeling and look. Claude can do the coding work"*. Astra =
OpenAI Codex `gpt-6.2-astra` run through `python ~/.claude/tools/agent_run.py --cli codex --model gpt-6.2-astra`
(the owner asked for Astra by name for this work; he reported the Codex 5-hour limit reset on 2026-12-14). Base: the
commit that lands SHEET-8 (pitcher strategy). Before editing, copy `index.html` to `index-v8.html` and `shots/` to
`shots-v8/`.

## Who does what (bb-1470)
- **Astra builds the MODELS AND LOOK**: the geometry, materials, colors and lighting response of every piece behind
  home, as code in the page's own style (the page was Astra's to begin with: `steelwork` `bay`/`box`/`beam`, the
  seated-spectator atlas, `bleachers()` at index.html ~4380-4440, batched with `seats.finish()`). Astra writes into a
  separate file `park-home.js` plus a preview page `park-home-preview.html` in this folder, and never edits
  `index.html`, `shoot.mjs` or the physics.
- **Claude (the lead and its builders) does the CODING**: Astra's task prompt with the fixed dimensions below, running
  Astra, placing the pieces per level, merging `park-home.js` into `index.html` (the page stays one self-contained
  file that works from `file://`), the physics wall, performance, checks and shots. Look problems go back to Astra
  with the shot; Claude does not restyle Astra's pieces.

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Astra runs with `--sandbox workspace-write` and
  `--cwd` that folder. Read-only: `E:/dev/baseball-game-tin`, `E:/dev/tin-league`.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
  `anim/*.glb` to anything.

## Calls made by the orchestrator (vetoable by the owner; build them as written)
1. **One stadium design behind home at every level**, as the outfield stands already are; only the backstop
   distance changes with the level (and the stands behind it move with it).
2. **Backstop distance** from the plate's back point (research `E:/dev/defensive-iq/docs/research/park-behind-home.md`):
   Youth 25 ft (Little League's drawing, READ; the Count's 50/70 Youth field is LL Intermediate, whose drawing gives
   no backstop distance); 13U, High school and MLB 60 ft (OBR 2.01 recommends 60 ft or more, READ; NFHS's diagram
   60 ft, INFERRED reading). One table, one home.
3. **Backstop and netting**: a padded wall 4 ft high (Tin League's `side_wall_h` 1.2192 m, `PARK_JSON`) with netting
   above it to 24 ft (`net_h` 7.3152 m; Little League's typical backstop netting is 24 ft high, READ), 80 ft wide
   (Tin League's backstop segment, x = +-12.192 m; LL's typical netting width, READ), straight across behind home.
   Reuse the `PARK_JSON` values; never retype them.
4. **The backstop is a physics wall.** The Count's park has no foul wall today (`park_of`, index.html ~1547-1549 and
   ~1870). Add the backstop segment, kind `backstop`, through the already-ported foul-wall code (`Ball._foul_wall`,
   `Ball.OUT_NET`, index.html ~2219-2343), so a ball that reaches it stops or drops as Tin League's does. No other
   foul wall in this stage (dugouts and side walls are stage 2).
5. **Behind the backstop**: a lower seating bowl rising from just behind the wall, a suite level above it, and the
   press box at the top directly behind home (where MLB parks put it, e.g. Progressive Field Level 4, READ). Rows use
   the page's own stand step (rise 0.34 m, run 0.81 m in `bleachers()`), from one shared value. Suite and press-box
   heights have no published source (research open question 5): Astra sizes them, and the report labels them
   INFERRED.
6. Views A and B look out from behind the plate, so nothing new may show in them: the existing A/B shots stay
   pixel-identical except where a piece truly enters the frame, and each such pixel is explained.

## MUST-PLAN (the lead decides, states each in the plan and the report)
- Astra's prompt: what it gets (dimensions, the page's helpers, a screenshot of today's stands, the preview harness),
  what it must deliver, and how many look rounds (at most 3).
- How `park-home.js` merges into `index.html` (functions, batching, the level change rebuild or move).
- How the backstop enters the physics park per level, and the checks that a ball reaches it and stops.
- The performance budget: today's draw calls and triangles on the phone emulation (390x844), the added amounts, and
  the bound stated before building.
- How each requirement is shown by a check that can fail, including mutants.

## Proof
- `node shoot.mjs physics` all PASS (the counts SHEET-8 reports), `follow`, swing and `strategy` still PASS, 0
  console errors, `file://` works.
- A new backstop check: at every level the drawn backstop and the physics wall are the same line (distance to the
  plate's back point equals the table's within 1 cm); a foul pop thrown at it stops at it.
- Views A and B: pixel comparison with `shots-v8/` as in call 6.
- Draw calls and triangles before/after, against the stated bound.
- Shots, from Look around and a camera placed in center field looking at home: `home-backstop-<level>.png` for all
  four levels, `home-stands.png`, `home-press-box.png`, `home-night.png` (the lights on the structure). Open every
  shot and say what it shows. Astra's preview shots go in `park-astra/`.
- Report: MUST-PLAN answers, Astra's rounds (prompt files, its output paths, tokens from `agent_run.py`'s
  summary.json), the INFERRED sizes, the numbers above, anything not asked about.
