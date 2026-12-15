# plan-11 v1 (lead, 2026-12-15; for plan review 1) - SHEET-11: the stats panel + tap timing

Sheet: `working/view-mock-astra/SHEET-11.md` incl. "Amendment, 2026-12-14" (overrides the older lines). Approved mock:
`working/stats-mock/stats-mock.html` (read-only). Worktree `E:/dev/defensive-iq-wt/sheet-11`, branch `sheet-11` at
8877528. All paths below are relative to `working/view-mock-astra/` unless they start with `working/`.

## 0. Orchestrator calls received (2026-12-15)
- Q1 = A: a ball's spray point is its flight's first landing, `TL.Flight.predict(state.contact_at, state.velocity,
  undefined, state.spin).landing` (fence and fielders ignored; `undefined` keeps predict's own max_seconds default).
  Only that point is stored.
- Q3 = A: the spray chart draws the fence of the level being played; every ball at its real distance in feet.
- Q2 (layout of improvements 1, 3, 4, 5: filter row, summary 3x3, fifth zone metric, By count card, in-panel reset
  confirm) is NOT settled: it goes to the owner as a mock. Every step that depends on it is marked
  **[after mock sign-off]** and no worker starts on it until the orchestrator relays the owner's verdict. The record,
  store, filters, math, text, the layout-independent section renderers and the tap-timing change do not depend on it.

## 1. Module layout (MUST-PLAN: "how the panel's code sits in the page"; amendment "Modular")
All new code is in CLASSIC scripts beside `index.html` (`<script src>`): the owner plays from file:// and the GitHub
Pages site, and Chrome refuses ES-module imports from file:// (origin null). Every file adds one member to ONE global
namespace `globalThis.CountStats` (created by whichever file loads first: `globalThis.CountStats ??= {}`) and touches
nothing else. No file copies a game constant: a value with a home in `TL` (a classic global) is read from `TL`; a value
whose home is the page's app module is handed over once at mount in `page` (section 1b).

| file | owns (one job) | public members |
|---|---|---|
| `stats-record.js` | builds the ONE record of a resolved pitch from the page's own values, and names what a stored record lacks | `CountStats.record.of(input)`, `.problemOf(r)` (null or the first missing field), `.ROUND` |
| `stats-store.js` | saves and loads records on the device (versioned JSON in `localStorage`) | `CountStats.store.make(storage, problemOf)` -> `{all(), add(r), clear(), saved}` |
| `stats-filter.js` | selects records: pitch type, level ("all" or a key), span (today / all time, the device's local day) | `CountStats.filter.select(records, {kind, level, span, now})` |
| `stats-math.js` | numbers from a list of records (pure): outcome class, zone cell, summary, decisions, by-count, zone metrics, histogram, habit with per-type leans, aim averages with per-type leans, spray split | `CountStats.math.*` |
| `stats-text.js` | words and number formats (%, in, ms early/late/on time, dash, signed inches, type plural) | `CountStats.text.*` |
| `stats-kit.js` | the charts' shared look: outcome colors and labels, heat ramps, timing colors, key rows (ported from the mock) | `CountStats.kit.*` |
| `stats-zones.js` | the hot-zone grid SVG for one metric | `CountStats.sections.zones(records, metric, page)` -> HTML |
| `stats-timing.js` | the timing histogram SVG and habit line | `CountStats.sections.timing(records, page)` -> HTML parts |
| `stats-spray.js` | the spray chart SVG, its key and split line | `CountStats.sections.spray(records, page, fenceFt)` |
| `stats-aim.js` | the aim miss map SVG and averages | `CountStats.sections.aim(records, page)` |
| `stats-log.js` | the pitch log rows | `CountStats.sections.log(records, page)` |
| `stats-summary.js` [after mock sign-off] | the summary cards (incl. swing decisions) | `CountStats.sections.summary(...)` |
| `stats-count.js` [after mock sign-off] | the By count card | `CountStats.sections.byCount(...)` |
| `stats-panel.js` [after mock sign-off] | the DOM shell: Stats button, panel, scrim, open/close, filter state and controls, metric buttons, reset confirm, calls each section, `mount(page)` | `CountStats.mount(page)` |
| `stats.css` [after mock sign-off] | the panel's styles, ported from the mock's `<style>` | - |

Section renderers return HTML strings (no `document`), so the node check can read their numbers; only
`stats-panel.js` touches the DOM.

### 1a. Hook lines added to `index.html` (exact; [after mock sign-off], builder B4)
1. In `<head>`, right after the importmap's `</script>`: `<link rel="stylesheet" href="stats.css">` and one
   `<script src="stats-<name>.js"></script>` per file in this order: record, store, filter, math, text, kit, zones,
   timing, spray, aim, log, summary, count, panel (14 lines).
2. In `finishPitch`, the destructure line `const { pitch, swing, play } = game;` becomes
   `const { pitch, swing, play, balls, strikes } = game;` (the count BEFORE the pitch resolves), and after the
   function's last line `updateUI();` (so a throw from the record cannot stop the result card) one line:
   `CountStats.store.main.add(CountStats.record.of({ at: Date.now(), level: $("level").value, pitch, swing, play, balls, strikes, text: game.result.text }));`
3. After the page's last `selectLevel();` call (module end): one `CountStats.mount({...})` call handing over the
   values whose home is the app module (section 1b), plus the header element.

### 1b. The page's values the panel reads (`page`, handed over at mount; nothing retyped)
`header` (the `<header>` element), `levels: LEVELS`, `pitchTypes: PITCH_TYPES`, `levelKey: () => $("level").value`,
`onTimeMs: ON_TIME_MS`, `hardHitMph: HARD_HIT_MPH`, `strikesForOut: STRIKES_FOR_STRIKEOUT`, `ballRIn: BALL_R / IN`,
`fenceFt: key => TL.Units.ft(TL.PlayCount.park_of(playField(LEVELS[key])).radius_at())`, `bats: BATTER.bats`.
The batter's side is never typed in: pull = bearing sign `TL.Field.batter_side(page.bats)` (-1 for "R": left field),
outside = aim x sign `-TL.Field.batter_side(page.bats)` (+x first base for "R"); the zone grid's "inside is on the
left" note follows the same sign.
Read straight from `TL`: `TL.Units.inches/ft`, `TL.Flight.predict`, `TL.Field.FOUL_LINE_DEG`, `TL.Field.PLATE_HALF`
(the aim map's plate bar), `TL.Contact.foul_window(0) * TL.Contact.MS_PER_S` (the histogram's widest no-contact edge,
replacing the mock's CONTACT_WINDOW_MS 60), `TL.Units.ft(...)` for the fence. Base path for the spray chart's infield
diamond: `page.levels[key].baseFt` (replaces the mock's 95 ft dirt arc: "not the mock's shapes").
"Two strikes" is `strikes === page.strikesForOut - 1`, the same expression the page's `foulBall` uses.
The mock's chart choices stay and get one home each in the new files: KEEP 40, BUCKET_MS 15, BUCKETS 13,
SCALE_BUCKETS, HABIT_MIN_SWINGS 4, CONSISTENT_SHARE 0.7, MIN_CELL_SAMPLE 3, AIM_RANGE_IN 8, CENTER_DEG 15,
DISTANCE_ARCS_FT, the metric ranges, colors and ramps (stats-math for the numbers' rules, stats-kit for the look).
The mock's sample-data code (mulberry32, gaussian, pickType, sprayDeg, carryFt, swingOutcome, makePitch, makeSession,
the made-up fence FENCE_LINE_FT/FENCE_CENTER_FT, INFIELD_FT, GROUNDER_DEG, CARRY_DRAG) is NOT ported.

## 2. The record (MUST-PLAN: where it is built, storage format with a version)
Built in ONE place, `CountStats.record.of(input)` in `stats-record.js`, called by the one hook line in `finishPitch`
(written when the pitch resolves: every take, with or without a tap, and every swing - orchestrator call 2). Input:
`{at, level, pitch, swing, play, balls, strikes, text}` - the page's own objects. Fields (each from the page value named):

| field | from | note |
|---|---|---|
| `t` | `at` (`Date.now()`) | ms since epoch; "today" is derived from it at read time (local calendar day, call 1) |
| `level` | `$("level").value` | `youth`/`13u`/`hs`/`mlb` |
| `kind` | `pitch.type.kind` | the panel names it from `page.pitchTypes` (game names: "Fastball") |
| `mph` | `pitch.speed` | |
| `balls`, `strikes` | `game.balls`, `game.strikes` before the result | the count the pitch was thrown in |
| `zx`, `zy` | `pitch.x`, `pitch.y` | the page's pitch frame: x plate half-widths (+ first base = catcher's right), y zone half-heights (+ low) |
| `inZone` | `pitch.inZone` | the page's call (any part of the ball over the zone) |
| `swing` | `null` for a take | else the object below |
| `swing.ms` | `swing.timingMs` | signed early/late ms at the JUDGED moment (tap + CONTACT_POSE_MS), amendment |
| `swing.aimIn` | `swing.aimIn` | |
| `swing.aimX`, `swing.aimY` | `TL.Units.inches(swing.point.x - pitch.crossing.x)`, `(... .y)` | catcher's view: +x outside for a right-hander, +y tap above the ball |
| `swing.kind`, `swing.contact`, `swing.timingMiss` | `contact.kind`, `.contact`, `.timing_miss` | |
| `swing.off`, `swing.taper`, `swing.sweet`, `swing.onBarrel` | `contact.oval.off` ([x, y]), `.taper`, `.sweet`, `.onBarrel` | the SHEET-10 read |
| `swing.exit`, `swing.launch`, `swing.spray` | `contact.exit_mph`, `.launch_deg`, `.spray_deg` | 0 on a miss, as the page has them |
| `swing.ruling` | `play?.ruling ?? null` | `"foul"` marks a ball in play ruled foul |
| `swing.landing` | `[ft x, ft z]` of `TL.Flight.predict(...).landing` for `contact.kind === "in_play"`, else `null` | TL frame, feet (call Q1 = A) |
| `text` | `game.result.text` | the result the player read ("Single to left field") |

Rounding (one table, `record.ROUND`): mph, ms, exit, launch, spray, landing to 0.1; aim to 0.01 in; zx, zy, off,
taper to 0.001. A record is about 330 bytes; `localStorage`'s ~5 MB holds about 15,000.

Storage (`stats-store.js`): key `count-stats`, value `{"version": 1, "records": [ ... ]}`, oldest first. One rule: the
store writes only over a value it read as its own (version 1, or no value), or on Reset. Each fallback is stated in
the code's comment AND leaves a trace in `store.problem` (a sentence; `null` when healthy) plus one
`console.warn("Count stats: " + problem)` (a warning, not an error: shoot.mjs counts only errors), and the panel
shows `store.problem` in its subtitle (B4):
- no value -> empty, healthy;
- `localStorage` access throws (blocked, private mode) -> an in-memory storage, `problem` "Stats are not saved on
  this device (storage blocked): <message>";
- unparsable JSON, a value without a `records` array, or a record for which the injected `problemOf` (main store:
  `record.problemOf`) names a missing field -> empty in memory, the
  stored value left untouched, `problem` "Saved stats could not be read and were left as they are; Reset clears them";
- `version` other than 1 -> the same, `problem` "Saved stats are version <n>; this page reads version 1";
- a write that throws (quota) -> the record stays in memory, `problem` "Stats are not saved on this device: <message>".
`clear` (Reset) writes `{"version": 1, "records": []}` and clears `problem`. `store.main` is the store over
`globalThis.localStorage`, made when the file loads.

Outcome classes (`math.outcomeOf`, the one rule): no swing -> `take`; `!swing.contact` -> `whiff`; contact with
`kind "swinging_strike"` (foul tip), `kind "foul"` (straight back) or `ruling "foul"` -> `foul`; else in play:
`exit >= page.hardHitMph` -> `hard`, otherwise `play`. Contact % = (foul + play + hard) / swings (the mock's rule).

### 2b. How each new piece fails (g-1511, "No silent failure")
- `record.of`: throws `Error("record.of: <field path> missing")` when a page value it reads is absent or not a finite
  number (e.g. `pitch.type.kind`, `swing.timingMs`, an `in_play` contact without `state.velocity`). The hook runs after
  `updateUI()`, so the throw shows as a page error (shoot.mjs counts it) and the player still sees the result.
- `store`: section 2's list; never throws on device storage, always leaves `problem` + one warning.
- `filter.select`: throws on an unknown `span` or a `level` that is neither `"all"` nor a key of `page.levels`.
- `math`, `text`, sections: pure; a record missing a field it reads throws (records only come from `record.of` or a
  store read that validated them). Empty lists are not errors: every rate over an empty sample is `null`, shown as the
  mock's dash, and the habit line's "Swing a few more times" stays.
- `mount(page)`: throws `Error("CountStats.mount: page.<key> missing")` for each section-1b key that is absent.
- The node check exits 1 on any `[FAIL]` or throw; its loader (`loadScripts`) throws naming the file it could not run.

## 3. Improvements: the math (layout-independent; numbers in `stats-math.js`)
1. Swing decisions: `zoneSwing` = swings at `inZone` / `inZone` pitches; `takenStrikes` = takes of `inZone` pitches
   (count, and share of `inZone` pitches); `chase` = swings at out-of-zone / out-of-zone pitches; `goodDecisions` =
   (swings at `inZone` + takes of out-of-zone) / pitches. Zone metric `swingPct` = swings / pitches in the cell.
2. Per-type habits (filter "All"): over the timing section's sample (the last KEEP swings), each pitch type with at
   least HABIT_MIN_SWINGS swings whose mean is at least `onTimeMs` off names its lean: "late on fastballs (+18 ms),
   early on changeups (-22 ms)" (types in `page.pitchTypes` order; plural = game name lower-cased + "s"). The aim map
   the same over all filtered swings: a type's mean up/down or in/out miss of at least the drawn ball's radius
   (`page.ballRIn`) names "above on curveballs (+2.1 in)" / "outside on fastballs (+1.6 in)".
3. Level filter: `select` takes `level` = a level key or `"all"`.
4. Today / All time: `select` takes `span` = `"today"` (records whose `t` falls on `now`'s local calendar day) or
   `"all"`. Reset = `store.clear()` (all records, every level and day).
5. By count: per group ahead (balls > strikes), even (balls == strikes), behind (strikes > balls), two strikes
   (`strikes === page.strikesForOut - 1`; overlaps the other three, as count splits do): contact %, whiff %, chase %
   and n (pitches).
Zone cell (`math.cellOf`, Statcast's 13 zones, catcher's view, mock's numbering): an `inZone` pitch is in 1-9 by its
`zx`, `zy` CLAMPED into the zone (so a called strike whose center sits just outside the edge lands in the edge cell -
cells 1-9 are exactly the called-strike region, which keeps zone swing % and chase % consistent with the grid); an
out-of-zone pitch is 11/12 (high: `zy < 0`) or 13/14 (low), +1 on the first-base side (`zx > 0`).
The timing section shows the player's average over its sample in its head note ("Last 40 swings · avg 12 ms late");
the habit line keeps the mock's rule.

## 4. Tap timing (amendment; MUST-PLAN "every reader of the tap time")
Change, in `index.html` only: `swingAt(pitch, point, elapsedMs)` judges contact at `elapsedMs + CONTACT_POSE_MS`:
`click_t = judged / 1000 - TL.Swing.swing_time(type)`, `timingMs = judged - pitch.flightMs`, and the returned swing
also carries `tapMs: elapsedMs` (the raw tap). The comment above it ("the tap IS the contact moment (bb-1454)") is
rewritten to the new rule (bb-1506).

Readers (grep `swingAt\|LATE_TAP_MS\|LOAD_LEAD_S\|CONTACT_POSE_MS\|timingMs\|t_contact\|flightMs` on 8877528):

| index.html line (text) | reader | after the change | why |
|---|---|---|---|
| 6613-6617 `function swingAt` | contact moment, `timingMs` | MOVES to tap + CONTACT_POSE_MS | the owner's rule |
| 6423 `hitter.pose(swingClipTime(td, game.swing ? RELEASE + game.swing.contact.t_contact : null))` | the clip's tap | STAYS raw: `RELEASE + game.swing.tapMs / 1000` | the whip starts at the tap and reaches the contact pose CONTACT_POSE_MS later; judged contact = when it arrives |
| 6839 `timingPhrase(swing.timingMs)` | miss text | follows (reads timingMs) | |
| 6895-6898 timing bar (`ui.timingError`, marker) | Early / On time / Late | follows | |
| 6991 `drawReview` `const end=...pitch.flightMs+swing.timingMs` | pitch trail end at contact | follows: the ball is drawn to the judged contact | |
| 7050 `handlePointer` `time>=pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS)*pitch.stretch` | late gate | MOVES: `(pitch.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)`: a tap counts while its judged moment is inside TL's take cutoff | LATE_TAP_MS is the cutoff on the contact moment (TL's bare FOUL window): every later judged swing misses anyway |
| 7050 `time<pitch.releaseAt` | earliest tap | STAYS raw | input opens at release; the clip's load (LOAD_LEAD_S) ends before release and the whip starts at the raw tap |
| 7104 `elapsed>=1000*play.t_contact` | play start | follows (t_contact is the judged moment) | the batted ball leaves when the bat arrives |
| 7116 `elapsed>=pitch.flightMs+LATE_TAP_MS && !play` | pitch end | STAYS | not a tap reader; every accepted swing is judged before it |
| 6256-6257 `LOAD_LEAD_S`, `LOAD_START`; 6268-6276 `swingClipTime` | the clip | STAY | the drawn swing is unchanged |

Checks that tap: see section 6 (audit in `build-11/lead-audit-taps.md`).

## 5. Placement (gates g-1508, g-1510)
index.html's app module (lines 4831-7320) already owns, counted: constants/levels, scene and park drawing, park-home,
fielders, the batter rig and swing clip, the pitcher delivery, the pitch (choice, path), the TL adapter (contact, play),
the play animation and follow camera, the overlay drawing, the scoreboard/UI, input, the pitch loop, level selection,
cameras/look mode - about 15 jobs. `shoot.mjs` owns the Chrome harness plus ~20 specs. `tl-blocks.mjs` owns one job:
the node checks' one reader of the page's sources and tables.

| responsibility | lands in (file, function) | that file already owns | why this home | what it is generic over (and what it fixes, with the reason) |
|---|---|---|---|---|
| judged contact moment (tap + CONTACT_POSE_MS), raw tap kept | index.html `swingAt` (edit) | ~15 jobs | the existing function that owns the contact moment; a rule change in place, no new responsibility (SHEET-14 splits the module) | every pitch, level, swing type and camera, as today; fixes nothing new (reads the page's one `CONTACT_POSE_MS`) |
| the whip reads the raw tap | index.html `poseBatter` (edit) | ~15 | existing reader, one expression | every swing; fixes nothing |
| late gate on the judged moment | index.html `handlePointer` (edit) | ~15 | existing gate expression | every pitch and the slow clock (`stretch`); fixes nothing |
| hand a resolved pitch to the record | index.html `finishPitch` (1 line + destructure) | ~15 | the amendment: hook lines only; the record is BUILT in stats-record.js | every result branch of `finishPitch` (take, whiff, foul tip, foul, in play) since it runs after all of them |
| load and mount the panel | index.html `<head>` tags + 1 `mount` call | ~15 | the amendment: hook lines only | fixes the sibling file names (`stats-*.js`, `stats.css`): the page and the GitHub Pages site serve that one folder |
| build one record | `stats-record.js` `record.of` | new | one job | any pitch kind, level, count and swing outcome the page produces; no level names, pitch kinds or counts typed in; fixes the record's field names (the stored format, versioned in the store) |
| persist records | `stats-store.js` | new | one job | any JSON-able records (their check is injected: `problemOf`) and any `Storage`-shaped object (localStorage, a fake in the check); knows no record field; fixes the key `count-stats` and version 1 (the stored format's identity) |
| select records | `stats-filter.js` | new | one job | any pitch kind and level key present in the records, `"all"`, and the device's time zone; no level or kind typed in |
| numbers from records | `stats-math.js` | new | one job (pure stats) | any record list; thresholds from `page` (`onTimeMs`, `hardHitMph`, `strikesForOut`, `ballRIn`) and TL; fixes the mock's approved chart rules (KEEP, BUCKET_MS, BUCKETS, HABIT_MIN_SWINGS, CONSISTENT_SHARE, MIN_CELL_SAMPLE, CENTER_DEG) once each: orchestrator call 3, "the mock's choices stand" |
| words and number formats | `stats-text.js` | new | one job | any number; pitch-type plurals from the game's names (`page.pitchTypes`), none typed in; fixes US English wording |
| chart look (colors, ramps, keys) | `stats-kit.js` | new | shared by 4 sections: one home | any outcome class from `math.outcomeOf`; pitch colors from `page.pitchTypes`; fixes the mock's approved chart colors (call 3) |
| each section's HTML | `stats-<zones/timing/spray/aim/log/summary/count>.js` | new, one each | one section per file | any filtered record list and any level (zone in zone units; fence from `page.fenceFt(key)`, base path from `page.levels`); fixes the mock's approved geometry (viewBox sizes) |
| DOM shell, open/close, filter state, wiring | `stats-panel.js` | new | one job | the levels in `page.levels` and kinds in `page.pitchTypes` (chips and level choices built from them); fixes the header placement from the approved mock |
| panel styles | `stats.css` | new | one job | any panel content; reads the page's CSS custom properties (`--ink`, `--amber`, ...) rather than retyping them |
| run the stats files and read page values in node | `tl-blocks.mjs` `loadScripts`, `pageValue` (new functions) | 1 job (the node checks' one reader of the page) | the same job; a second reader elsewhere would split it | any script file list and any `const NAME = <expr>` the page declares; fixes nothing to the stats files |
| node check of record/store/filter/math/sections | `stats-check.mjs` | new | one check file, like `pitch-check.mjs` | reads levels, pitch types and thresholds from the page (`pageValue`, `pageLevels`); the fixture is fixed on purpose (a known hand count) |
| proof server serves the sibling `stats-*` files | `shoot.mjs` server callback (edit) | harness + ~20 specs | the server lives there; a 1-condition change in place (it already serves the page) | any file name in the page's folder matching the allowed pattern; fixes the folder to the page's own |
| Chrome stats proof (seeded session, shots) [after mock sign-off] | `stats-proof.mjs` (new) + 1 dispatch line in `shoot.mjs runTests` | harness + ~20 specs | the spec's logic gets its own file; shoot.mjs gains only the dispatch line | any level and pitch the seeded session meets; fixes the seed (a replayable proof) |
| Chrome on-time tap row and changed tap expectations | `shoot.mjs` `testRules` (edit of the existing tap rows) | harness + ~20 specs | the rows that already check the tap's timing; a moved expectation, no new responsibility | every level the existing rows loop over; fixes nothing new |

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
