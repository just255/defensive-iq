## 6. Effect on existing checks and shots (MUST-PLAN)
Audit (researcher, every tap site with file:line): `build-11/lead-audit-taps.md`. The rule B1 applies everywhere: a
scripted tap that stands for a CONTACT moment is sent `CONTACT_POSE_MS` earlier (read from `proof.CONTACT_POSE_MS`,
never typed), so every check keeps its meaning and its expected values; a check that times the drawn whip stays on the
raw tap. Edits (lines at 8877528):
- `shoot.mjs:487` playPitch `when=p.releaseAt+p.flightMs+(miss?-missEarlyMs:late?40:-21)` -> `... -CONTACT_POSE_MS`
  (one term covers miss, late, contact; `CONTACT_POSE_MS` added to the destructure at :454). Unedited, the `late` tap
  (+40) is refused and the `swing` spec throws "Tap missed flight".
- `shoot.mjs` rigLive `tapAhead` helper (:1188-1191): tap `CONTACT_POSE_MS` earlier (R16pre keeps its 115 ms-early
  contact); R3live / R7 / R16 time the whip from the tap the helper returns, so they stay on the raw tap.
- `testRules`: :623 aim row tap `-14-CONTACT_POSE_MS` (expects `tol(timingMs,-14)` as today); :627-628 late row tap
  `LATE_TAP_MS-CONTACT_POSE_MS-1` (expects `tol(timingMs,LATE_TAP_MS-1)` as today); NEW row "late gate edge": a tap at
  `LATE_TAP_MS-CONTACT_POSE_MS` is refused; :656 `at()` helper `q.flightMs+ms-proof.CONTACT_POSE_MS` (restores low,
  mid, high, side, late61, 52-ms rows and `contact13uMphDeg` [69.1,43.5] [80.9,9] [69.1,-25.5]); :681 slow clock tap
  `4*(flightMs+11-CONTACT_POSE_MS)` (expects `tol(timingMs,11)`); NEW row T1 (section 7).
- `ownerSwing` :712 and `hitCase` :742: `-proof.CONTACT_POSE_MS` (owner rows keep "8 ms early"; sweep/hit/follow keep
  their contact moments).
- `contact-probe.mjs:125` `elapsed = p.flightMs + offMs - proof.CONTACT_POSE_MS` (every row label stays the contact
  dt; LATE GATE +89/+91 keep their meaning; `follow` rows draw the ball at the raw tap, as now).
- Unchanged (audit "(a)/(d)"): the earliest-tap row :619, the old-gate refusal :620, touch-area :621, `test`, `look-test`,
  pure rig rows R3/R4/R8/R13/R15, strategy, home, the four node checks.
Expected count changes: none in the node checks (they read only the TL blocks: proven by the base and after runs
being equal). In Chrome, with the edits: `check` gains 2 rows (T1, late gate edge), `swing`/`swing-rig` the same
counts as SHEET-10; WITHOUT the edits, `swing` and `check` throw and contact-probe's LATE GATE +89 fails (audit 5).
Shots: the contact moments stay, but the drawn bat now arrives AT contact instead of 50 ms after it, so any shot
taken near contact moves (audit 3: swing-miss, swing-late, swing-live-contact, hit-*, follow-*). Before B1 edits,
`index.html` is copied to `index-pre11.html` (sha256 recorded); after "chrome ok" every shot spec runs on both pages
in one session (`PAGE=index-pre11.html` first) and `build-10/lead-pxdiff-dirs.py` compares the pairs. A shot that
differs only around the bat and ball is the timing change; any other difference, or a pre11 shot that differs from the
committed shot beyond SHEET-10's run-to-run noise (`build-10/B4-shots-run2-vs-run1.txt`; the swing shots were already
launch-noisy, `build-10/B4-shots-verdict.txt`), goes on the open list with its evidence.

## 7. Base runs and checks (MUST-PLAN: "how each section is shown by a check that can fail"; g-1511)
Base run on the unchanged code (2026-12-15, capped, `build-11/lead-node-suite.sh base2`, `build-11/base2.end`):
physics-check PHYSICS PASS 725/725 (CONTACT 94/94), play-check PLAY PASS 85, pitch-check PITCH PASS 10, backstop-check
BACKSTOP PASS 28; equal to SHEET-10's (`build-10/B5-physics.txt`, `B4-physics.txt`). The first base run
(`build-11/base.end`) failed all four: the worktree's checkout is CRLF (`core.autocrlf=true`; `git ls-files --eol`
`i/lf w/crlf`) and `tl-blocks.mjs`'s `<script id="...">\n` regex needs LF. Fixed in the working copy only
(`build-11/lead_lf.py`, 21 files, log `build-11/lead-lf.txt`; `git diff --stat` shows no content change). Open-list
item proposed: the loader should accept CRLF, or the worktree be made with `core.autocrlf=false`. Chrome base run of
every spec on the unchanged page (`index-pre11.html`) comes first after "chrome ok", before any Chrome proof; known
failures there are tied to open items (`follow` pop-up crash: bb-q1230; `home`'s 5 H-v8 rows as in
`build-10/B4-home.txt`); any other failure gets a new item before the proof runs.
Node, no Chrome: `stats-check.mjs`, run through `build-10/run-capped.ps1` like every node check, one at a time. It
loads the `tl-physics`, `tl-play`, `tl-pitching` blocks and the stats files into one vm context
(`tl-blocks.loadScripts`) and reads the page's values with `pageValue` (ON_TIME_MS, HARD_HIT_MPH, BALL_R / IN,
STRIKES_FOR_STRIKEOUT, PITCH_TYPES, BATTER) and `pageLevels`; row S0 FAILS when they differ from
`build-11/stats-expected.json`'s `params` (re-run `lead-handcount.py` then). Groups ([PASS]/[FAIL] lines, last line
`STATS: PASS n` or `STATS: FAIL ...`, exit 1 on any fail):
- S1 record: six hand-built page-shaped inputs (take with no tap; whiff; foul tip; foul straight back; in play ruled
  foul; fair in play) -> every field of section 2's table equals its source after `ROUND` (landing against the check's
  own `TL.Flight.predict` call); `record.of` with `pitch.type` missing throws naming it.
- S2 store: fake Storage round trip; the version field; each section-2 fallback sets its `problem`, warns once, and
  leaves the stored value byte-equal; a throwing `setItem` keeps the record; `clear` resets `problem`.
- S3 filter: type; level key vs `"all"`; today vs all time across local-day edges (records built from local `Date`
  parts, so time-zone free); an unknown span throws.
- S4-S9: the lead's fixture `build-11/stats-fixture.json` (24 records: 3 levels + youth, 3 types, today and the day
  before, every outcome, the clamped edge strike, a 7.5 ms bucket tie, the 8.0 ms on-time edge, a 95.0 mph hard-hit
  edge) against `build-11/stats-expected.json` from `build-11/lead-handcount.py` (plain loops over section 2-3's
  rules, written and dry-run by the lead at plan time; five filter cases C1-C5, C5 empty). S4 summary + decisions,
  S5 the 13 cells and each of 5 metrics with gray under 3, S6 histogram bars + best outcome + habit head + per-type
  leans ("late on fastballs (+15 ms), early on changeups (-24 ms)" in C1) + the average, S7 aim averages + per-type
  leans ("outside on changeups (+1.7 in)" in C1), S8 spray fair/foul/not-shown, pull/center/oppo, each ball's feet and
  bearing, S9 by count, S10 log order; plus each section renderer's HTML carries its numbers (one regex per number).
  Dry run of the hand count (2026-12-15): C1 24 pitches / 16 swings, C2 12/8, C3 11/8 ("consistently late: 15 ms"),
  C4 16/11, C5 0/0.
- Mutants (`build-11/stats-mutants.py`, scratch copies of one stats file each, killed only by a `[FAIL]` line): M1
  outcomeOf foul tip -> whiff, M2 hard-hit `>` for `>=`, M3 cellOf without the clamp, M4 high/low split sign, M5 chase
  over all pitches, M6 taken strikes counts balls, M7 today = last 24 h, M8 level "all" ignored, M9 store writes over a
  foreign version, M10 histogram `Math.floor` for `Math.round`, M11 habit lean ignores onTimeMs, M12 aim lean threshold
  `>` 0, M13 two strikes as `strikes >= 1`, M14 outside sign flipped, M15 spray split `<=` CENTER_DEG for center, M16
  record `ms` from the raw tap (`swing.tapMs - pitch.flightMs`), M17 record without the count (balls from after).
Chrome (after "chrome ok", every run through `build-10/run-capped.ps1`):
- T1 (proof addition): on the proof page, 13U fastball, tap `CONTACT_POSE_MS` before the plate crossing ->
  `game.swing.timingMs` within `tol` of 0, and at review `ui.timingError` "0 ms", the marker at 50 %, and
  `timingPhrase(0)` "on time"; plus the late-gate edge rows. Mutant `build-11/B1-mut-T1.py` (writes
  `index-mutT1.html`: `swingAt` without `+ CONTACT_POSE_MS`) must FAIL T1 by a `[FAIL]`/check line.
- T2 [after mock sign-off] seeded session of N scripted pitches (takes, no-tap takes, swings of known timing and aim):
  each stored record equals the page's own objects captured at `finishPitch`; each section's DOM numbers equal a hand
  count from the captured values; shots at 390x844 of each section, the level filter, Today vs All time, the empty
  state after Reset.
- Every existing suite: PASS with 0 console errors beside SHEET-10's counts (audit section 4), except the open items.

## 8. Builders and order
- B1 tap timing (now): copy `index.html` -> `index-pre11.html` first (sha256 logged); edit `index.html` (`swingAt`
  + `tapMs`, `poseBatter`, `handlePointer` late gate, the swingAt comment); edit `shoot.mjs` and `contact-probe.mjs`
  per section 6 + rows T1 and late-gate edge; write `build-11/B1-mut-T1.py`. Runs NO node and NO Chrome (its edits are
  outside what the node checks read; parse-checks with `node --check` on the .mjs files only).
- B2 core (now, in parallel with B1: disjoint files): `stats-record.js`, `stats-store.js`, `stats-filter.js`,
  `stats-math.js`, `stats-text.js`, `tl-blocks.mjs` (+`loadScripts`, `pageValue`), `stats-check.mjs` S0-S10 math rows,
  `build-11/stats-mutants.py` M1-M17; then the four node checks (capped) equal to the base. B2 is the only node runner.
- B3 sections (after B2): `stats-kit.js`, `stats-zones.js`, `stats-timing.js`, `stats-spray.js`, `stats-aim.js`,
  `stats-log.js` + their render rows in `stats-check.mjs`.
- B4 [after mock sign-off]: `stats-summary.js`, `stats-count.js`, `stats-panel.js`, `stats.css`, the index.html hooks
  (1a), the shoot.mjs server change, `stats-proof.mjs` + dispatch line.
- C [after "chrome ok"]: Chrome base run on `index-pre11.html`, then every suite on `index.html`, T1 + its mutant,
  T2, the shot pairs; all capped.
