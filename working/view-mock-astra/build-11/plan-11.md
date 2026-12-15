# plan-11 v4 (lead, 2026-12-15; for plan review 4) - SHEET-11: the stats panel + tap timing

Sheet: `working/view-mock-astra/SHEET-11.md` incl. "Amendment, 2026-12-14" (overrides the older lines). Approved mock:
`working/stats-mock/stats-mock.html` (read-only). Worktree `E:/dev/defensive-iq-wt/sheet-11`, branch `sheet-11` at
8877528. All paths below are relative to `working/view-mock-astra/` unless they start with `working/`.
v1 (sha256 610bf89b...) is kept as `build-11/plan-11.v1.md`; its review is `artifacts/SHEET-11/plan-review-1/review.md`.
Section 9 maps each review-1 finding to its answer. v2 and v3 are kept as `build-11/plan-11.v2.md` and
`plan-11.v3.md`; sections 10 and 11 answer reviews 2 and 3 (`artifacts/SHEET-11/plan-review-{2,3}/review.md`).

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
Load rule: the stats tags sit right after the page's last TL block (1a.1), so `TL` exists when they load; still, no
stats file reads `TL`, `page` or another stats file's members at load time, only inside its functions (the node loader
runs the files in the page's order: TL blocks, then the stats files).

| file | owns (one job) | public members |
|---|---|---|
| `stats-record.js` | builds the ONE record of a resolved pitch from the page's own values, names what a stored record lacks, and hands a pitch over to a store | `CountStats.record.of(input)`, `.problemOf(r)` (null or the first missing field), `.hand(input, store)`, `.ROUND` |
| `stats-store.js` | saves and loads records on the device (versioned JSON in `localStorage`) | `CountStats.store.make(storage, problemOf)` -> `{all(), add(r), clear(), report(problem), problem}`; `CountStats.store.main` |
| `stats-filter.js` | selects records: pitch type, level ("all" or a key), span (today / all time, the device's local day) | `CountStats.filter.select(records, {kind, level, span, now}, page)` |
| `stats-math.js` | numbers from a list of records (pure): outcome class, zone cell, summary, decisions, by-count, zone metrics, histogram, habit with per-type leans, aim averages with per-type leans, spray split | `CountStats.math.*` (zone cell: `math.zoneCellOf`) |
| `stats-text.js` | words and number formats (%, in, ms early/late/on time, dash, signed inches, type plural) | `CountStats.text.*` |
| `stats-kit.js` | the charts' shared look: outcome colors and labels, heat ramps, timing colors, key rows (ported from the mock) | `CountStats.kit.*` |
| `stats-zones.js` | the hot-zone grid SVG for one metric | `CountStats.sections.zones(records, metric, page)` -> HTML |
| `stats-timing.js` | the timing histogram SVG and habit line | `CountStats.sections.timing(records, page)` -> HTML parts |
| `stats-spray.js` | the spray chart SVG, its key and split line | `CountStats.sections.spray(records, page, levelKey)` |
| `stats-aim.js` | the aim miss map SVG and averages | `CountStats.sections.aim(records, page)` |
| `stats-log.js` | the pitch log rows | `CountStats.sections.log(records, page)` |
| `stats-summary.js` [after mock sign-off] | the summary cards (incl. swing decisions) | `CountStats.sections.summary(...)` |
| `stats-count.js` [after mock sign-off] | the By count card | `CountStats.sections.byCount(...)` |
| `stats-panel.js` [after mock sign-off] | the DOM shell: Stats button, panel, scrim, open/close, filter state and controls, metric buttons, reset confirm, calls each section, `mount(page)` | `CountStats.mount(page)` |
| `stats.css` [after mock sign-off] | the panel's styles, ported from the mock's `<style>` | - |

Section renderers return HTML strings (no `document`), so the node check can read their numbers; only
`stats-panel.js` touches the DOM.

### 1a. Hook lines added to `index.html` ([after mock sign-off], builder B4; except 1a.0, builder B1)
0. (B1, now) The field-third rule gets a value home the panel can be handed: `fieldOf(play)`'s body splits into
   `const fieldOfBearing = (bearing) => { const third = TL.Field.FOUL_LINE_DEG / 3; return bearing < -third ? "left"
   : bearing > third ? "right" : "center"; };` (top level, right above `fieldOf`, the same comment moved onto it) and
   `fieldOf(play)` returning `fieldOfBearing(TL.Field.bearing_of(play.sample(play.t_ball).ball))`. Same rule, same
   edge (15.0 is center), one home; `pageDecl` reads it in node (prototype below).
1. Right after the page's last TL block's `</script>` (`<script id="tl-pitching">`): `<link rel="stylesheet"
   href="stats.css">` and one `<script src="stats-<name>.js"></script>` per file in this order: record, store, filter,
   math, text, kit, zones, timing, spray, aim, log, summary, count, panel (15 lines).
2. In `finishPitch`, the destructure line `const { pitch, swing, play } = game;` becomes
   `const { pitch, swing, play, balls, strikes } = game;` (the count BEFORE the pitch resolves), and after the
   function's last line `updateUI();` one line:
   `CountStats.record.hand({ at: Date.now(), level: $("level").value, pitch, swing, play, balls, strikes, text: game.result.text }, CountStats.store.main);`
3. After the page's last `selectLevel();` call (module end): one `CountStats.mount({...})` call handing over the
   values whose home is the app module (section 1b), plus the header element.

### 1b. The page's values the panel reads (`page`, handed over at mount; nothing retyped)
`header` (the `<header>` element), `levels: LEVELS`, `pitchTypes: PITCH_TYPES`, `levelKey: () => $("level").value`,
`onTimeMs: ON_TIME_MS`, `hardHitMph: HARD_HIT_MPH`, `ballRIn: BALL_R / IN`, `fieldOfBearing` (the function),
`playField` (the function), `bats: BATTER.bats`. The fence of level `key` is
`TL.PlayCount.park_of(page.playField(page.levels[key]))` - the park the play is judged in - drawn at each bearing `b`
of the fan as `TL.Units.ft(park.radius_at(b))` (a circle of `wallFt` today; any park shape the same way). A landing
`[x, z]` (feet) has bearing `TL.Field.bearing_of({x, z})` and distance `TL.Field.ground_distance({x, z})` (feet in,
feet out); no formula retyped.
Read straight from `TL` (its home), not from the page: `TL.Count.STRIKES_FOR_OUT` (the page's `STRIKES_FOR_STRIKEOUT`
is an alias of it, `index.html:4843`), `TL.Units.inches/ft`, `TL.Flight.predict`, `TL.Field.FOUL_LINE_DEG`,
`TL.Field.PLATE_HALF` (the aim map's plate bar), `TL.Field.batter_side`, `TL.Contact.foul_window(0) *
TL.Contact.MS_PER_S` (the histogram's widest no-contact edge, replacing the mock's CONTACT_WINDOW_MS 60).
The batter's side is never typed in: outside = aim x sign `-TL.Field.batter_side(page.bats)` (+x first base for "R");
the pull field's NAME is `page.fieldOfBearing(TL.Field.batter_side(page.bats) * TL.Field.FOUL_LINE_DEG)` (the field of the
pull-side foul line: "left" for "R"), the oppo field the other of "left"/"right"; the zone grid's "inside is on the
left" note follows the outside sign. Base path for the spray chart's infield diamond: `page.levels[key].baseFt`
(replaces the mock's 95 ft dirt arc). "Two strikes" is `strikes === TL.Count.STRIKES_FOR_OUT - 1`, the expression the
page's `foulBall` uses.
The mock's chart choices stay and get one home each in the new files: KEEP 40, BUCKET_MS 15, BUCKETS 13,
SCALE_BUCKETS, HABIT_MIN_SWINGS 4, CONSISTENT_SHARE 0.7, MIN_CELL_SAMPLE 3, AIM_RANGE_IN 8, DISTANCE_ARCS_FT, the
metric ranges, colors and ramps (stats-math for the numbers' rules, stats-kit for the look). The mock's CENTER_DEG 15
is NOT ported: the pull/center/oppo split is `page.fieldOfBearing` (the page's own thirds, `TL.Field.FOUL_LINE_DEG / 3`, center
edges included), applied to each fair ball's landing bearing (Q1 = A), so a ball the result text calls "center" at the
same bearing is center in the split too.
The mock's sample-data code (mulberry32, gaussian, pickType, sprayDeg, carryFt, swingOutcome, makePitch, makeSession,
the made-up fence FENCE_LINE_FT/FENCE_CENTER_FT, INFIELD_FT, GROUNDER_DEG, CARRY_DRAG) is NOT ported.

## 2. The record (MUST-PLAN: where it is built, storage format with a version)
Built in ONE place, `CountStats.record.of(input)` in `stats-record.js`, reached only through `record.hand`, which the
one hook line in `finishPitch` calls (written when the pitch resolves: every take, with or without a tap, and every
swing - orchestrator call 2). Input: `{at, level, pitch, swing, play, balls, strikes, text}` - the page's own objects.
Fields (each from the page value named):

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
  `record.problemOf`) names a missing field -> empty in memory, the stored value left untouched, `problem` "Saved
  stats could not be read and were left as they are; Reset clears them";
- `version` other than 1 -> the same, `problem` "Saved stats are version <n>; this page reads version 1";
- a write that throws (quota) -> the record stays in memory, `problem` "Stats are not saved on this device: <message>".
`clear` (Reset) writes `{"version": 1, "records": []}` and clears `problem`. `store.report(problem)` sets `problem`
(used by `record.hand`). `store.main` is the store over `globalThis.localStorage`, made LAZILY by a getter on first
use (it needs `CountStats.record.problemOf`, and no file reads another's members at load - section 1's load rule).
Only one node row touches `store.main`: S2's blocked-storage row, in a context of its own whose `localStorage` getter
throws and whose `console.warn` is captured (section 7b), so a node run prints no storage warning. Every other row
tests `store.make` over a fake Storage, and S1's `record.hand` rows pass a store explicitly.

### 2b. How each new piece fails (g-1511, "No silent failure")
- `record.of`: throws `Error("record.of: <field path> missing")` when a page value it reads is absent or not a finite
  number (e.g. `pitch.type.kind`, `swing.timingMs`, an `in_play` contact without `state.velocity`).
- `record.hand(input, store)`: calls `record.of`, then `store.add`. Fallback (stated in its comment): when `record.of`
  throws, the pitch is not recorded, `console.error("Count stats: pitch not recorded: " + message)` (an ERROR, so every
  Chrome check's error count catches it) and `store.report("A pitch could not be recorded: " + message)` (the panel
  shows it). It does not rethrow: the hook runs inside `animatePitch`'s frame, and a throw there would skip `render()`
  and the next frame request and freeze the scene (`index.html` `animatePitch`, review-1 backlog item).
- `store`: section 2's list; never throws on device storage, always leaves `problem` + one warning.
- `filter.select(records, opts, page)`: throws on an unknown `span` (not `"today"`/`"all"`), a `level` that is neither
  `"all"` nor a key of `page.levels`, or a `kind` that is neither `"all"` nor a `kind` of `page.pitchTypes`.
- `math`, `text`, sections: pure; a record missing a field it reads throws (records only come from `record.of` or a
  store read that validated them). Empty lists are not errors: every rate over an empty sample is `null`, shown as the
  mock's dash, and the habit line's "Swing a few more times" stays.
- `mount(page)`: throws `Error("CountStats.mount: page.<key> missing")` for each section-1b key that is absent.
- `tl-blocks.pageDecl`: throws naming the page and the name when no line or more than one line declares it, when the
  declaration has no end, or when evaluating it throws (the message carries the line number and the error). Its
  limit, stated in its comment: the bracket count also counts brackets inside strings and comments, so a declaration
  with an unbalanced bracket in a string cannot be read - it throws, it never misreads.
  `loadPage`: throws naming the block id or the file it could not find, read or run.
- The node check exits 1 on any `[FAIL]` or throw.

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
   (`strikes === TL.Count.STRIKES_FOR_OUT - 1`; overlaps the other three, as count splits do): contact %, whiff %,
   chase % and n (pitches).
Zone cell (`math.zoneCellOf`, Statcast's 13 zones, catcher's view, mock's numbering): an `inZone` pitch is in 1-9 by
its `zx`, `zy` CLAMPED into the zone (so a called strike whose center sits just outside the edge lands in the edge cell -
cells 1-9 are exactly the called-strike region, which keeps zone swing % and chase % consistent with the grid); an
out-of-zone pitch is 11/12 (high: `zy < 0`) or 13/14 (low), +1 on the first-base side (`zx > 0`).
Spray split: each fair in-play ball (`kind "in_play"`, `ruling` not `"foul"`) is pull / center / oppo by
`page.fieldOfBearing(TL.Field.bearing_of({x, z}))` of its landing against the pull field's name (section 1b).
The on-time and hard-hit words use the page's values with the page's comparisons (`Math.abs(ms) < onTimeMs` as in
`timingPhrase`; `exit >= hardHitMph` as the page's hard-hit label): S6/S4 rows pin the edges (on time at 7.99 and 0,
not at 8.0 and -8.0; hard at 95.0, not at 94.9), and T2 [after mock sign-off] compares the panel's word with the
page's `timingPhrase` text on the same swings.
The timing section shows the player's average over its sample in its head note ("Last 40 swings · avg 12 ms late");
the habit line keeps the mock's rule.

## 4. Tap timing (amendment; MUST-PLAN "every reader of the tap time")
Change, in `index.html` only: `swingAt(pitch, point, elapsedMs)` judges contact at `elapsedMs + CONTACT_POSE_MS`:
`click_t = judged / 1000 - TL.Swing.swing_time(type)`, `timingMs = judged - pitch.flightMs`, and the returned swing
also carries `tapMs: elapsedMs` (the raw tap). The comment above it ("the tap IS the contact moment (bb-1454)") is
rewritten to the new rule (bb-1506).

Readers: every hit of `grep -n "swingAt\|LATE_TAP_MS\|LOAD_LEAD_S\|CONTACT_POSE_MS\|timingMs\|t_contact\|flightMs"`
in the app module (lines 4831-7320 at 8877528; hits inside the TL blocks are Tin League's own contact/play clock and
are not tap readers). Lines at 8877528. Hits that read only the pitch's flight time, not the tap, are left out of
the table and unchanged: 6601 (`flightMs` set from the path), 7112 (`pitch.progress=elapsed/pitch.flightMs`), 7281
(`L.fastballMs=middle.flightMs`), 7313-7315 (a pose at fraction `f` of the flight).

| index.html line (text) | reader | after the change | why |
|---|---|---|---|
| 4885-4886 comment "Taps count until the bare FOUL window after the ball reaches the plate" | the late gate's comment | REWRITTEN: the judged contact counts until that window, so the raw tap counts until LATE_TAP_MS - CONTACT_POSE_MS | the comment must state the new gate |
| 4887 `const LATE_TAP_MS = ...` | the cutoff on the contact moment | STAYS (value 90) | it is TL's bare FOUL window on the judged moment |
| 6256-6260 `LOAD_LEAD_S`, `LOAD_START`, `CONTACT_POSE_MS`, `WHIP_S`; 6268-6276 `swingClipTime` | the clip | STAY | the drawn swing is unchanged |
| 6423 `hitter.pose(swingClipTime(td, game.swing ? RELEASE + game.swing.contact.t_contact : null))` | the clip's tap | STAYS raw: `RELEASE + game.swing.tapMs / 1000` | the whip starts at the tap and reaches the contact pose CONTACT_POSE_MS later; judged contact = when it arrives |
| 6610-6612 comment above `swingAt` | the rule's comment | REWRITTEN (bb-1506) | |
| 6613-6617 `function swingAt` | contact moment, `timingMs` | MOVES to tap + CONTACT_POSE_MS, adds `tapMs` | the owner's rule |
| 6686-6690 `simulatePlay`: `t_contact: contact.t_contact`, `play.t_contact = ...`, the frame loop from `play.t_contact` | the batted ball's start | follows (t_contact is the judged moment) | the ball leaves the bat when the bat arrives |
| 6752 `beginFollow` `t: play.t_contact` | the follow camera's start | follows | same moment as the ball's start |
| 6839 `timingPhrase(swing.timingMs)` | miss text | follows (reads timingMs) | |
| 6895-6898 timing bar (`ui.timingError`, marker) | Early / On time / Late | follows | |
| 6991 `drawReview` `const end=...pitch.flightMs+swing.timingMs` | pitch trail end at contact | follows: the ball is drawn to the judged contact | |
| 7050 `handlePointer` `time>=pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS)*pitch.stretch` | late gate | MOVES: `(pitch.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)`: a tap counts while its judged moment is inside TL's take cutoff | LATE_TAP_MS is the cutoff on the contact moment (TL's bare FOUL window): every later judged swing misses anyway |
| 7050 `time<pitch.releaseAt` | earliest tap | STAYS raw | input opens at release; the clip's load (LOAD_LEAD_S) ends before release and the whip starts at the raw tap |
| 7062 `game.swing=swingAt(pitch,point,elapsed)` | hands the raw tap to `swingAt` | STAYS (raw `elapsed`; `swingAt` adds CONTACT_POSE_MS) | one place adds the whip time |
| 7063 comment "the animation then plays it from the tap's moment" | comment | REWRITTEN: "from the judged contact (the tap plus CONTACT_POSE_MS)" | it would be false |
| 7104 `elapsed>=1000*play.t_contact` | play start | follows | the batted ball leaves when the bat arrives |
| 7116 `elapsed>=pitch.flightMs+LATE_TAP_MS && !play` | pitch end | STAYS | not a tap reader; every accepted swing is judged before it |

Checks that tap: section 6 (audit in `build-11/lead-audit-taps.md`).

## 5. Placement (gates g-1508, g-1510)
index.html's app module (lines 4831-7320) already owns, counted: constants/levels, scene and park drawing, park-home,
fielders, the batter rig and swing clip, the pitcher delivery, the pitch (choice, path), the TL adapter (contact, play),
the play animation and follow camera, the overlay drawing, the scoreboard/UI, input, the pitch loop, level selection,
cameras/look mode - about 15 jobs. `shoot.mjs` owns the Chrome harness plus ~20 specs. `tl-blocks.mjs` owns three
jobs (its header): the node checks' one reader of the page (TL blocks, LEVELS, page constants), the seeded uniform, the
[PASS]/[FAIL] tally.

| responsibility | lands in (file, function) | that file already owns | why this home | what it is generic over (and what it fixes, with the reason) |
|---|---|---|---|---|
| judged contact moment (tap + CONTACT_POSE_MS), raw tap kept | index.html `swingAt` (edit) | ~15 jobs | the existing function that owns the contact moment; a rule change in place, no new responsibility (SHEET-14 splits the module) | every pitch, level, swing type and camera, as today; fixes nothing new (reads the page's one `CONTACT_POSE_MS`) |
| the whip reads the raw tap | index.html `poseBatter` (edit) | ~15 | existing reader, one expression | every swing; fixes nothing |
| late gate on the judged moment | index.html `handlePointer` (edit) | ~15 | existing gate expression | every pitch and the slow clock (`stretch`); fixes nothing |
| the field third of a bearing, as a value the panel can be handed | index.html `fieldOfBearing` (split out of `fieldOf`, same rule) | ~15 | the rule already lives there (the result text); splitting it keeps one home for both readers | any bearing, any FOUL_LINE_DEG; fixes nothing new |
| hand a resolved pitch to the record | index.html `finishPitch` (1 line + destructure) | ~15 | the amendment: hook lines only; the record is BUILT in stats-record.js | every result branch of `finishPitch` (take, whiff, foul tip, foul, in play) since it runs after all of them |
| load and mount the panel | index.html tags after the TL blocks + 1 `mount` call | ~15 | the amendment: hook lines only | fixes the sibling file names (`stats-*.js`, `stats.css`): the page and the GitHub Pages site serve that one folder |
| build one record; hand it to a store with a traced fallback | `stats-record.js` `record.of`, `record.hand` | new | one job (the record of a pitch); `hand` is its only entry from the page | any pitch kind, level, count and swing outcome the page produces; no level names, pitch kinds or counts typed in; fixes the record's field names (the stored format, versioned in the store) |
| persist records | `stats-store.js` | new | one job | any JSON-able records (their check is injected: `problemOf`) and any `Storage`-shaped object (localStorage, a fake in the check); knows no record field; fixes the key `count-stats` and version 1 (the stored format's identity) |
| select records | `stats-filter.js` | new | one job | any pitch kind of `page.pitchTypes`, any level key of `page.levels`, `"all"`, and the device's time zone; no level or kind typed in |
| numbers from records | `stats-math.js` | new | one job (pure stats) | any record list; thresholds from `page` (`onTimeMs`, `hardHitMph`, `ballRIn`, `fieldOfBearing`) and TL (`bearing_of`, `ground_distance`, `STRIKES_FOR_OUT`, `batter_side`, `FOUL_LINE_DEG`); fixes the mock's approved chart rules (KEEP, BUCKET_MS, BUCKETS, HABIT_MIN_SWINGS, CONSISTENT_SHARE, MIN_CELL_SAMPLE) once each: orchestrator call 3, "the mock's choices stand" |
| words and number formats | `stats-text.js` | new | one job | any number; pitch-type plurals from the game's names (`page.pitchTypes`), none typed in; fixes US English wording |
| chart look (colors, ramps, keys) | `stats-kit.js` | new | shared by 4 sections: one home | any outcome class from `math.outcomeOf`; pitch colors from `page.pitchTypes`; fixes the mock's approved chart colors (call 3) |
| each section's HTML | `stats-<zones/timing/spray/aim/log/summary/count>.js` | new, one each | one section per file | any filtered record list and any level (zone in zone units; fence from `TL.PlayCount.park_of(page.playField(page.levels[key]))`, base path from `page.levels`); fixes the mock's approved geometry (viewBox sizes) |
| DOM shell, open/close, filter state, wiring | `stats-panel.js` [after mock sign-off] | new | one job | the levels in `page.levels` and kinds in `page.pitchTypes` (chips and level choices built from them); fixes the header placement from the approved mock |
| panel styles | `stats.css` [after mock sign-off] | new | one job | any panel content; reads the page's CSS custom properties (`--ink`, `--amber`, ...) rather than retyping them |
| run TL blocks plus sibling scripts in one vm context | `tl-blocks.mjs` `loadPage(ids, page, files)` (new); `loadTL` becomes `loadPage(ids, page).TL` | 3 jobs (page reader, uniform, tally) | the page-reader job widened in place: one loader, `loadTL` kept for its 4 callers as a one-line wrapper | any block ids and any sibling file list, in the order given (the check passes the page's order) |
| read any top-level declaration of the page | `tl-blocks.mjs` `pageDecl(page, name, scope)` (new); `pageNumber` becomes `pageDecl` + a finite-number check | 3 jobs | the page-reader job; one reader for every `const` shape (single line, later declarator, multi-line array/object/arrow function) and `function NAME(` declarations | any name declared once at line start as `const ... NAME = <expr>;` or `function NAME(`; the caller passes what the declaration reads (`{TL}`, `{IN, ZONE_WIDTH_IN}`, `{FENCE_H, LEVELS}`); fixes nothing. `pageLevels` stays a separate text reader: it reads the LEVELS table row by row so it can name a malformed row, which pitch-check's rows rely on; it evaluates nothing |
| node check of record/store/filter/math/sections | `stats-check.mjs` | new | one check file, like `pitch-check.mjs` | reads levels, pitch types, thresholds, `fieldOfBearing` and `playField` from the page (`pageDecl`), and S1's pitches and swings through the page's own `throwPitch` and `swingAt` (section 7b); the one stand-in it defines is `v` (the page's THREE.Vector3 maker; THREE is a CDN module node lacks), built on `TL.Vec3` and its `distance_to`; the fixture and S1's six inputs are fixed on purpose (a known hand count, one input per outcome class) |
| T1 judged-timing proof (tap CONTACT_POSE_MS early = 0 ms, on time; late gate edge) | `tap-timing-proof.mjs` (new; exports the page function `testTapTiming`) + 3 lines in `shoot.mjs`'s `check` spec (load, `RIG_INSTALL`, run) | harness + ~20 specs | the check's logic gets its own file; shoot.mjs gains only the load-and-run lines; each pitch starts through the rig's `startMiddle` and ends through `kit.finish` (no start or end written again) | any level (`?level=` of the run; the run uses 13u; `startMiddle` reads the level's `mph`) and any pitch (it taps the page's own crossing and flight time); fixes nothing |
| step the pitch clock to the review | `shoot.mjs` `pageKit` `finish()` (new member of `window.kit`, beside `step`) | harness | `kit` is the one home of the page's pitch clock (`stop`, `step`, `sim`); `ownerSwing`'s own line (`kit.step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)+1)`) moves into it and ownerSwing calls `kit.finish()` | the current pitch and play of any level, and the slow clock (`*p.stretch`; at stretch 1 the product is the same number, so ownerSwing's step is unchanged); fixes ownerSwing's 200 ms no-play margin. Stays a copy, with reason: `hitCase`'s `proof.hitEnd` (100 ms margin; its review is where the hit shots end) and `contact-probe.mjs`'s end step (no-play end at the page's own `LATE_TAP_MS` pitch end) - folding them moves those runs' end frame; FOR THE BACKLOG P3 |
| a stamped field tap for page functions | `shoot.mjs` `rigHelpers` `tap(x,y,stamp)` (optional `stamp`, default the event's own time) | harness | the shared tap helper already lives there; T1 uses it instead of a third inline PointerEvent | any field point and any time; fixes nothing |
| moved scripted taps (contact moments sent CONTACT_POSE_MS earlier) | `shoot.mjs` `playPitch`, `rigLive.tapAhead`, `testRules`, `ownerSwing`, `hitCase`, swing-rig 'latest' tap and R15; `contact-probe.mjs` `prepareTap` | harness | the rows that already script those taps; moved values, no new responsibility | every level and camera the rows loop over; fixes nothing (reads `CONTACT_POSE_MS` from `proof`) |
| proof server serves the sibling `stats-*` files [after mock sign-off] | `shoot.mjs` server callback (edit) | harness + ~20 specs | the server lives there; a 1-condition change in place | any file name in the page's folder matching the allowed pattern; fixes the folder to the page's own |
| Chrome stats proof (seeded session, shots) [after mock sign-off] | `stats-proof.mjs` (new) + 1 dispatch line in `shoot.mjs runTests` | harness + ~20 specs | the spec's logic gets its own file | any level and pitch the seeded session meets; fixes the seed (a replayable proof) |

## 6. Effect on existing checks and shots (MUST-PLAN)
Audit (researcher, every tap site with file:line): `build-11/lead-audit-taps.md`. The rule B1 applies everywhere: a
scripted tap that stands for a CONTACT moment is sent `CONTACT_POSE_MS` earlier (read from `proof`, never typed), so
every check keeps its meaning and its expected values; a check that times the drawn whip stays on the raw tap. On the
slow clock the shift sits inside the `stretch` product (pitch-clock ms). Edits (lines at 8877528):
- `shoot.mjs:487` playPitch `when=p.releaseAt+p.flightMs+(miss?-missEarlyMs:late?40:-21)` -> `... -CONTACT_POSE_MS`
  (one term covers miss, late, contact; `CONTACT_POSE_MS` added to the destructure at :454). Unedited, the `late` tap
  (+40) is refused and the `swing` spec throws "Tap missed flight".
- `shoot.mjs` rigLive `tapAhead` (:1188-1191): `p.stretch*(p.flightMs-early)` -> `p.stretch*(p.flightMs-early-
  CONTACT_POSE_MS)` (R16pre keeps its 115 ms-early contact; R7 runs on Slow x4, so the 50 ms is pitch-clock ms);
  R3live / R7 / R16 time the whip from the tap the helper returns (the raw tap actually sent), so they stay raw.
- `shoot.mjs:1135-1136` swing-rig 'latest' tap `(L.fastballMs+LATE_TAP_MS)/1000` and `:1356` R15
  `(q.flightMs+LATE_TAP_MS)/1000` -> `(...+LATE_TAP_MS-CONTACT_POSE_MS)/1000` (the latest tap the gate now accepts;
  `CONTACT_POSE_MS` added to the destructure at :1260; :1127 already has it).
- `testRules`: :623 aim row tap `-14-CONTACT_POSE_MS` (expects `tol(timingMs,-14)` as today); :627-628 late row tap
  `LATE_TAP_MS-CONTACT_POSE_MS-1` (expects `tol(timingMs,LATE_TAP_MS-1)` as today); :656 `at()` helper
  `q.flightMs+ms-CONTACT_POSE_MS` (restores low, mid, high, side, late61, 52-ms rows and `contact13uMphDeg` [69.1,43.5]
  [80.9,9] [69.1,-25.5]); :681 slow clock tap `4*(flightMs+11-CONTACT_POSE_MS)` (expects `tol(timingMs,11)`);
  `CONTACT_POSE_MS` added to the destructure at :578.
- `ownerSwing` :712 and `hitCase` :742: `-proof.CONTACT_POSE_MS` (owner rows keep "8 ms early"; sweep/hit/follow keep
  their contact moments). `ownerSwing`'s review step :715 becomes `kit.finish();` (Placement row "step the pitch
  clock to the review").
- `contact-probe.mjs:125` `elapsed = p.flightMs + offMs - CONTACT_POSE_MS` (from the destructure at :118; every row
  label stays the contact dt; LATE GATE +89/+91 keep their meaning; `follow` rows aim at the ball where it is drawn at
  the raw tap, which is when the player's finger lands).
- NEW, the `check` spec: before testRules' own load, `await go(testPage+'?level=13u&seed=check-94')`,
  `await evaluate(RIG_INSTALL)` (`go` installs only `window.kit`; `window.rig`, whose `tap` T1 uses, comes from
  `RIG_INSTALL`, as the strategy spec loads it after its `go`), and one line printing `'Tap timing'` with
  `testTapTiming` (imported from `tap-timing-proof.mjs`, run by `evaluate` like testRules), then testRules runs on its
  own fresh load as today (its seeded pitch sequence and tally untouched; its own local stamped `tap` stays - old
  debt, FOR THE BACKLOG P3).
- Unchanged (audit "(a)/(d)"): the earliest-tap row :619, the old-gate refusal :620 (refused before and after),
  touch-area :621, `test`, `look-test`, pure rig rows R3/R4/R8/R13/R15's other taps, strategy, home, the four node checks.
Expected count changes: none in the node checks (they read only the TL blocks and LEVELS: proven by the base and after
runs being equal). In Chrome, with the edits: `check` prints one more result line ('Tap timing', 8 checks), `swing` /
`swing-rig` the same counts as SHEET-10; WITHOUT the edits, `swing` and `check` throw and contact-probe's LATE GATE
+89 fails (audit 5). The record hook (B4) makes `kit.sim`'s fake swings (`shoot.mjs` `pageKit.sim`, fed by testRules)
reach `record.hand`; B4 completes those fakes to page shape (built with `proof.swingAt`), else each would print
"Count stats: pitch not recorded" as a console error - [after mock sign-off], stated now so the contract is fixed.
Shots: the contact moments stay, but the drawn bat now arrives AT contact instead of 50 ms after it, so any shot
taken near contact moves (audit 3: swing-miss, swing-late, swing-live-contact, hit-*, follow-*). How a changed shot is
told apart from noise - section 7a.

## 7. Base runs and checks (MUST-PLAN: "how each section is shown by a check that can fail"; g-1511)
Node base run on the unchanged code (2026-12-15, capped, `build-11/lead-node-suite.sh base2`, `build-11/base2.end`):
physics-check PHYSICS PASS 725/725 (CONTACT 94/94), play-check PLAY PASS 85, pitch-check PITCH PASS 10, backstop-check
BACKSTOP PASS 28; equal to SHEET-10's (`build-10/B5-physics.txt`, `B4-physics.txt`). The first base run
(`build-11/base.end`) failed all four: the worktree's checkout is CRLF (`core.autocrlf=true`; `git ls-files --eol`
`i/lf w/crlf`) and `tl-blocks.mjs`'s `<script id="...">\n` regex needs LF. Fixed in the working copy only
(`build-11/lead_lf.py`, 21 files, log `build-11/lead-lf.txt`; `git diff --stat` shows no content change). Open-list
item proposed (report, FOR THE BACKLOG): the loader should accept CRLF, or the worktree be made with
`core.autocrlf=false`.

### 7a. Chrome base and the shot pairs (after "chrome ok")
- The unchanged harness and page are frozen by B1 step 0, BEFORE any edit: `index-pre11.html` (copy of `index.html`),
  `shoot-pre11.mjs` (copy of `shoot.mjs`), `contact-probe-pre11.mjs` (copy of `contact-probe.mjs` with exactly two
  replacements, each asserted to hit once: `readFileSync('shoot.mjs'` -> `readFileSync('shoot-pre11.mjs'` and
  `readFileSync('index.html'` -> `readFileSync('index-pre11.html'`); sha256 of each source and copy logged. They are
  scratch: never staged, deleted by the lead (full absolute paths) after the comparison, and listed in the report.
- **Re-frozen 2026-12-15 (orchestrator ruling 2a, `build-11/orchestrator-rulings.md`):** main (SHEET-12, `76c6ecf`)
  was merged into sheet-11 as `e8cf732`, so the base is main, not the old base B1 froze. `build-11/lead5_refreeze.py
  76c6ecf` rewrote the three copies from `git show 76c6ecf:<path>`, with the same two contact-probe swaps (each hit
  once); every sha256 is in `build-11/lead5-refreeze.txt`. `contact-probe-pre11.mjs` is byte-equal to its old copy
  (main did not change `contact-probe.mjs`). `index-mutT1.html` is rebuilt from the merged `index.html` by
  `build-11/B1-mut-T1.py`.
- Order, one capped run at a time: (0) copy `shots/` to `build-11/shots-committed/`; (1) base: `PAGE=index-pre11.html
  node shoot-pre11.mjs <spec>` for every spec, and `node contact-probe-pre11.mjs`, then copy `shots/` to
  `build-11/shots-pre11/`; (2) after: every spec with `shoot.mjs` on `index.html` and `contact-probe.mjs`, then copy
  `shots/` to `build-11/shots-after/`. `shots/` ends holding the after shots (the new references).
- Base failures known and tied to open items: `follow`'s pop-up crash, bb-q1230 (as SHEET-12's plan does); `home`'s
  5 H-v8 rows (`build-10/B4-home.txt`; SHEET-10 lead-progress: "home H-v8 FAILs reproduced identically on base page"):
  no open item exists (grep of `*.md` for `H-v8` finds only plans and progress logs), so the report proposes one
  (FOR THE BACKLOG, P2) and the C sheet waits for its id from the orchestrator. Any other base failure gets an item
  before the proof runs.
- Comparison with `build-10/lead-pxdiff-dirs.py`: after vs pre11 (same session: the timing change); pre11 vs committed
  (the noise floor: SHEET-10's run-to-run noise `build-10/B4-shots-run2-vs-run1.txt`; the swing shots were already
  launch-noisy, `build-10/B4-shots-verdict.txt`). A shot that differs after-vs-pre11 only in the box around the bat
  and ball is the timing change; any other difference, or a pre11 shot beyond the noise floor against committed, goes
  on the open list with its evidence.

### 7b. Node checks (no Chrome)
`stats-check.mjs`, run through `build-10/run-capped.ps1` like every node check, one at a time. It loads the
`tl-physics`, `tl-play`, `tl-pitching` blocks and the stats files into one vm context (`tl-blocks.loadPage`, page
order) and reads the page's values with `pageDecl`: ON_TIME_MS, HARD_HIT_MPH, `BALL_R` with `{IN, ZONE_WIDTH_IN}`,
PITCH_TYPES, BATTER, CONTACT_POSE_MS, LEVELS with `{IN}`, `fieldOfBearing` with `{TL}`, `playField` with
`{FENCE_H, LEVELS}`. Prototype (lead, plan time, capped): `build-11/lead-proto-pagedecl.mjs`
(`build-11/lead-proto2.txt`, rc 0) printed ON_TIME_MS 8, HARD_HIT_MPH 95, CONTACT_POSE_MS 50, ballRIn 1.45,
PITCH_TYPES `[["four-seam","Fastball"],["changeup","Changeup"],["curveball","Curveball"]]`, BATTER
`{"bats":"R","power":50}`, LEVELS wallFt `{youth 225, 13u 300, hs 380, mlb 400}`, the fence
`TL.Units.ft(TL.PlayCount.park_of(playField(LEVELS[k])).radius_at(b))` at b = 0, 20, 45 equal to each level's wallFt,
`TL.Field.bearing_of({x: -150, z: -300})` -26.5651 and `ground_distance` 335.4102; it threw for a missing name and
for `LATE_TAP_MS` without `{TL}`, read a `function` declaration, and read the planned `fieldOfBearing` arrow
(`build-11/lead-proto-field.html`) as `left left center center center right right` at -45, -15.0001, -15, 0, 15,
15.0001, 45. (v2's `lead-proto-pageconst.mjs` / `lead-proto.txt` are the narrower first prototype.)
Row S0 FAILS when the page values differ from `build-11/stats-expected.json`'s `params` (re-run `lead-handcount.py`
then). Groups ([PASS]/[FAIL] lines, last line `STATS: PASS n` or `STATS: FAIL ...`, exit 1 on any fail):
- S1 record: six page-shaped inputs built by the PAGE's own functions, each read with `pageDecl` (v4, review 3
  finding 2). `physics-check.mjs` is not a home S1 can call: it has 0 exports, runs `loadTL` on import (`:31`), and
  its `swingAt`/`swingAimed`/`plate` (`:391-406`) build swings from the sheet's numbers (`SHEET_SWING_S`,
  `SHEET_ZONE`), not the page's. The record receives the page's swing, so S1 makes it the page's way:
  - reads (name: scope): `ZONE_WIDTH_IN`; `PLATE_W`, `PLATE_DEPTH`: `{ZONE_WIDTH_IN, IN}`; `CATCH_DEPTH`: `{IN}`;
    `CONTACT_POSE_MS`; `PITCH_TYPES`; `BATTER`; `LEVELS`: `{IN}`; `zoneOf`: `{PLATE_W}`; `cellOf`; `plateTarget`:
    `{TL, cellOf, zoneOf}`; `inCallZone`: `{TL, plateTarget, zoneOf}`; `toTL`: `{TL, PLATE_DEPTH}`; `fromTL`:
    `{v, PLATE_DEPTH}`; `throwPitch`: `{TL, plateTarget, toTL, fromTL, CATCH_DEPTH, PLATE_DEPTH}`; `swingType`:
    `{TL}`; `batterFor`: `{BATTER, IN, TL}`; `swingAt`: `{TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor}`.
    `TL` is the loadPage context's own `TL` (so `swingType`'s `TL.Swing.TYPES[key] ??=` lands where `Contact.resolve`
    reads it). The level is passed explicitly to `throwPitch`, `inCallZone` and `swingAt` (their `level = L` default
    is never evaluated): `LEVELS["13u"]`.
  - the one stand-in: `v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return
    this.distance_to(o); } })` - the page's `v` makes a THREE.Vector3 (CDN, absent in node); `fromTL`, `toTL`,
    `throwPitch` and `swingAt` read only `x`, `y`, `z` and `distanceTo`, and its distance is TL's own `distance_to`.
  - a pitch: `{type: PITCH_TYPES[t], speed: level.mph * PITCH_TYPES[t].speedRatio, x, y}` (makePitch's fields),
    `inZone = inCallZone(pitch, level)`, then `throwPitch(pitch, fromTL(TL.Field.release_point(TL.Field.RIGHT)),
    level)` (TL's own release point for the page's right-handed pitcher; the page throws from the animated hand).
  - a swing: `swingAt(pitch, v(crossing.x + dx * IN, crossing.y + dy * IN, crossing.z), pitch.flightMs + dt -
    CONTACT_POSE_MS, level)` - a tap whose judged contact is `dt` ms late, `dx`, `dy` inches off the crossing.
    It reads `swingAt` from `index.html` as B1 leaves it (`tapMs`, judged contact), so B2a's first stats-check run
    waits for `build-11/B1.done` (section 8).
  - the six inputs (13U; prototype `build-11/lead-proto-pagedecl.mjs` on a scratch page holding B1's exact `swingAt`
    edit, capped, rc 0, `build-11/lead-proto3.txt`): take = changeup at (1.6, -0.4), no swing (`inZone` false,
    flightMs 665.131); on the fastball at (0, 0) (`inZone` true, flightMs 583.405): whiff `dt 0, dx 0, dy 4`
    (swinging_strike, contact false), foul tip `0, 0, 3.75` (swinging_strike, contact true), foul straight back
    `0, 0, 3` (foul), in play ruled foul `-30, 0, 0` (in_play, spray -48, landing bearing past `FOUL_LINE_DEG`), fair
    in play `12, 1, 0` (in_play, timingMs 12, aimIn 1). Each row first asserts its class (so a changed physics
    constant fails as "S1 input <name> is not <class>", not as a field mismatch). `play` is a stated stub
    `{ruling: TL.Play.FOUL}` / `{ruling: TL.Play.FAIR}` for the two in-play inputs, `null` otherwise: `record.of`
    reads only `play.ruling`, and the page's play comes from `simulatePlay`, which needs the scene's fielders.
    `balls`, `strikes`, `text` and `at` are fixture values stated in the row (`record.of` copies them).
  -> every field of section 2's table equals its source after `ROUND` (landing against the check's own
  `TL.Flight.predict` call; `swing.ms` equals `timingMs`, which differs from the raw-tap value `tapMs - flightMs` by
  `CONTACT_POSE_MS`, so M16 is killed); `record.of` with `pitch.type` missing throws naming it; `record.hand` with
  that input records nothing, sets the store's `problem` and calls `console.error` once (captured by swapping the
  context's `console` for a capture object and restoring it, as the prototype `build-11/lead-proto-blocked.mjs` does
  for `warn`).
- S2 store: fake Storage round trip; the version field; each section-2 fallback sets its `problem`, warns once, and
  leaves the stored value byte-equal; a throwing `setItem` keeps the record; `clear` resets `problem`. Blocked
  storage (T-13, review 3 backlog line 1): a SECOND `loadPage` context (same blocks and files), in which the row runs
  `Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked by the
  check") } })` INSIDE the context (`vm.runInContext`), and swaps the context's `console` for one whose `warn` is
  captured; then `CountStats.store.main.problem` starts with "Stats are not saved on this device (storage blocked):"
  and ends with "blocked by the check", exactly one warning was captured, `store.main` is the same object on a second
  read, and `add` then `all` returns the record (in memory). Prototype `build-11/lead-proto-blocked.mjs` (capped,
  rc 0, `build-11/lead-proto4.txt`): a getter defined on the context OBJECT from outside is NOT seen (the first run
  read `localStorage` as undefined); defined from inside, it throws as wanted and the swapped `warn` is captured.
- S3 filter: type (and an unknown kind throws); level key vs `"all"` (and an unknown level throws); today vs all time
  across local-day edges (records built from local `Date` parts, so time-zone free); an unknown span throws.
- S4-S10: the lead's fixture `build-11/stats-fixture.json` (24 records: 3 levels + youth, 3 types, today and the day
  before, every outcome, the clamped edge strike, a 7.5 ms bucket tie, the 8.0 ms on-time edge, a 95.0 mph hard-hit
  edge) against `build-11/stats-expected.json` from `build-11/lead-handcount.py` (plain loops over section 2-3's
  rules, written and dry-run by the lead at plan time; five filter cases C1-C5, C5 empty). S4 summary + decisions
  (+ the hard-hit edge 94.9/95.0), S5 the 13 cells and each of 5 metrics with gray under 3, S6 histogram bars + best
  outcome + habit head + per-type leans ("late on fastballs (+15 ms), early on changeups (-24 ms)" in C1) + the average
  + the on-time edges, S7 aim averages + per-type leans ("outside on changeups (+1.7 in)" in C1), S8 spray
  fair/foul/not-shown, pull/center/oppo (by `fieldOfBearing`; the hand count was re-run with the page's
  center-inclusive edge at plan time, `stats-expected.json` sha256 3734ee93...), each ball's feet and bearing (by
  `TL.Field.ground_distance` / `bearing_of`), S9 by count, S10 log order; plus each section
  renderer's HTML carries its numbers (one regex per number, B3). Dry run of the hand count (2026-12-15): C1 24
  pitches / 16 swings, C2 12/8, C3 11/8 ("consistently late: 15 ms"), C4 16/11, C5 0/0.
- Mutants (`build-11/stats-mutants.py`, scratch copies of one stats file each, killed only by a `[FAIL]` line): M1
  outcomeOf foul tip -> whiff, M2 hard-hit `>` for `>=`, M3 zoneCellOf without the clamp, M4 high/low split sign, M5
  chase over all pitches, M6 taken strikes counts balls, M7 today = last 24 h, M8 level "all" ignored, M9 store writes
  over a foreign version, M10 histogram `Math.floor` for `Math.round`, M11 habit lean ignores onTimeMs, M12 aim lean
  threshold `>` 0, M13 two strikes as `strikes >= 1`, M14 outside sign flipped, M15 spray split ignores the batter's
  side (pull name fixed to "right"), M16 record `ms` from the raw tap (`swing.tapMs - pitch.flightMs`), M17
  `record.hand` rethrows instead of reporting. (v1's M17 "balls from after" lives in the hook, not in a stats file: it
  moves to T2 [after mock sign-off], where a record's count is compared with the count shown before the pitch.)
### 7c. Chrome (after "chrome ok", every run through `build-10/run-capped.ps1`)
- T1 (proof addition) in `tap-timing-proof.mjs` `testTapTiming`, run FIRST in the `check` spec on its own load
  (`?level=13u&seed=check-94`, then `RIG_INSTALL`). Camera B through `proof.selectCamera("B")`. Each pitch starts the
  way the swing spec starts its own (`shoot.mjs:888-890`): `proof.nextAtBat(); const p = rig.startMiddle();
  kit.step(p.windupAt + 1000 * RELEASE + .01);` - `rig.startMiddle` (`shoot.mjs:1028-1032`) is startPitch plus the
  level's fastball down the middle; `nextAtBat` first (as swing-rig does before each `startMiddle`, `:1212-1216`),
  so pitch 2 starts from a fresh count whatever pitch 1's result was. Pitch 1 -> check 'T1 crossing in the touch
  area' `proof.inTouchArea(p.crossing)` (so a refused tap cannot read as a timing failure); tapped at its crossing at
  `p.releaseAt + (p.flightMs - CONTACT_POSE_MS) * p.stretch` (`rig.tap(x, y, stamp)`) -> check 'T1 judged on time'
  `|timingMs| < 1e-4`, check 'T1 raw tap kept' `tapMs` within 1e-4 of `flightMs - CONTACT_POSE_MS`; `kit.finish()`
  -> check 'T1 review' `game.phase === 'review'`, check 'T1 bar' `#timing-error` text `0 ms` (the page rounds the
  ms) and `parseFloat(#timing-marker style.left)` within 1e-3 of 50 (the page's own DOM). Pitch 2 (`q`, started the
  same way) -> check 'T1 pitch 2 crossing in the touch area' `proof.inTouchArea(q.crossing)` (review 3 backlog line
  5: 'late gate edge refused' cannot pass for a refused touch); a tap at the gate's own expression
  `q.releaseAt + (q.flightMs + LATE_TAP_MS - CONTACT_POSE_MS) * q.stretch` -> 'late gate edge refused'
  `!game.swing`; then one at `q.releaseAt + (q.flightMs + LATE_TAP_MS - CONTACT_POSE_MS - 1) * q.stretch` -> 'late
  gate edge accepted' `timingMs` within 1e-4 of `LATE_TAP_MS - 1`. 8 checks; each throws its own message on
  failure, so the first failing line names the row.
  Mutant `build-11/B1-mut-T1.py` writes `index-mutT1.html` (`swingAt` with `judged = elapsedMs`): `PAGE=index-mutT1.html
  node shoot.mjs check` must stop on the message 'T1 judged on time' - the first check that can fail under the mutant
  (the one before it, 'T1 crossing in the touch area', reads only the pitch, which the mutant does not touch: its
  timingMs is -50); the recorded kill line is that message.
- T2 [after mock sign-off] seeded session of N scripted pitches (takes, no-tap takes, swings of known timing and aim):
  each stored record equals the page's own objects captured at `finishPitch`; its count equals the count shown before
  the pitch; each section's DOM numbers equal a hand count from the captured values; the panel's on-time word equals
  the page's `timingPhrase` text on the same swings; shots at 390x844 of each section, the level filter, Today vs All
  time, the empty state after Reset.
- Every existing suite: PASS with 0 console errors beside SHEET-10's counts (audit section 4), except the open items.

## 8. Builders and order
- B1 tap timing (now; `build-11/sheet-B1.md`): step 0 freezes the base harness and page (section 7a) BEFORE any
  edit; then edits `index.html` (`swingAt` + `tapMs` + its comment, `poseBatter`, `handlePointer` late gate, the
  4885-4886 and 7063 comments, `fieldOfBearing` split out of `fieldOf`), `shoot.mjs` (section 6 + `rig.tap` stamp +
  `kit.finish` + the `check` spec's 3 lines), `contact-probe.mjs`, new `tap-timing-proof.mjs`; writes `build-11/B1-mut-T1.py` and
  runs it (Python only). B1 runs NO node at all.
- B2a (now, in parallel with B1: disjoint files; `build-11/sheet-B2a.md`): `tl-blocks.mjs` (`loadPage`, `pageDecl`;
  `loadTL` and `pageNumber` as wrappers), `stats-record.js`, `stats-store.js`, `stats-filter.js`, `stats-check.mjs`
  S0-S3, `build-11/stats-mutants.py` with M7, M8, M9, M16, M17; then the four node checks + stats-check (capped) -
  the four equal to base2. Its `B2a-tl` suite run reads nothing B1 adds and needs no wait; its first stats-check run
  waits for `build-11/B1.done` (S1 reads B1's `swingAt`, section 7b). B2a is the only node runner while it runs.
- B2b (after `B2a.done` AND `B1.done`: S8 reads the page's `fieldOfBearing`; `build-11/sheet-B2b.md`):
  `stats-math.js`, `stats-text.js`, `stats-check.mjs` S4-S10, mutants M1-M6, M10-M15, all 17 run; the four node
  checks + stats-check equal/PASS. It checks the hand count's output hash; it does not change the hand count.
- After B1, B2a and B2b: the lead runs `node --check` on `shoot.mjs`, `contact-probe.mjs`, `tap-timing-proof.mjs`
  (capped, `-NodeArgs "--check <file>"`) and the full node suite once more on the combined tree
  (`lead-node-suite.sh after12 stats-check`).
- B3 sections (after B2b): `stats-kit.js`, `stats-zones.js`, `stats-timing.js`, `stats-spray.js`, `stats-aim.js`,
  `stats-log.js` + their render rows in `stats-check.mjs`, and S10 (log order: its home is `stats-log.js`; lead
  ruling 2026-12-15 02:49Z after B2b found no B2b file decides the order) (the spray rows build the fence from `pageDecl`'s
  `playField` and LEVELS, section 7b).
- B4 [after mock sign-off]: `stats-summary.js`, `stats-count.js`, `stats-panel.js`, `stats.css`, the index.html hooks
  (1a.1-1a.3), `kit.sim`'s page-shaped fakes, the shoot.mjs server change, `stats-proof.mjs` + dispatch line.
- C [after "chrome ok"]: section 7a's base and after runs, T1 + its mutant, T2, the shot pairs; all capped.

## 9. Review 1 findings and their answers
1. Chrome base on an edited harness -> 7a: frozen `shoot-pre11.mjs` / `contact-probe-pre11.mjs` / `index-pre11.html`
   from B1 step 0, per-run shot folders, H-v8 open item proposed and awaited.
2. CENTER_DEG 15 -> dropped; `fieldOfBearing` split out of the page's `fieldOf` and handed over (1a.0, 1b, 3).
3. pageValue/loadScripts -> one reader `pageDecl` (pageNumber its wrapper) and one loader `loadPage` (loadTL its
   wrapper), evaluation and failures stated (5, 2b), prototype run (7b).
4. Missing readers and stale comments -> table rows 4885-4886, 6686-6690, 6752, 7062, 7063 (section 4); both comments
   in B1.
5. T1 kill and the constant clause -> T1 in its own first group on its own load; kill line is 'T1 judged on time';
   the phrase clause replaced by the page's DOM text (7c).
Backlog items from review 1, answered here: kit.sim fakes (6, B4); load order (1, 1a.1); scene freeze (`record.hand`,
2b); on-time / hard-hit edges (3, S4/S6, T2); `select`'s `page` argument and unknown kind (2b, S3); S1 from real
`resolve` + `tapMs` (7b); M17 moved to T2 (7b); stale 'latest' and R15 (6); node runs (8: B1 runs no node; the lead's
combined run); name clash (`zoneCellOf`); scratch pages (7a); slow-clock factor (6).

## 10. Review 2 findings and their answers
1. T1 needs `window.rig` -> the `check` spec runs `RIG_INSTALL` after T1's `go` (6, 7c, sheet-B1 step 6).
Backlog items: S1's path builder is `physics-check.mjs`'s `PitchPath.make` / `Contact.resolve` (7b; v4 replaces it with the page's own `throwPitch` and `swingAt`, 11); landing bearing
and feet from `TL.Field.bearing_of` / `ground_distance` (1b, 3, S8); the fence in node: `pageDecl` also reads
`function` declarations, the panel is handed `playField` (not a fence closure) and builds the park with
`TL.PlayCount.park_of` (1b, 5, 7b; prototype `lead-proto-pagedecl.mjs`); section 8 names B2a/B2b and who runs the
hand count; `store.main` lazy (2); T1's late-gate taps use the gate's own expression (7c); T1 asserts the touch area
first (7c); 'T1 bar' compares the marker with a tolerance (7c); `page.fieldOf` renamed `page.fieldOfBearing` (1b,
3); the flight-only grep hits named (4); testRules' local stamped tap left as old debt, P3 backlog (6); `pageDecl`'s
string/comment bracket limit stated and why `pageLevels` stays a text reader (2b, 5); the node check never touches
`store.main`, so no warning (2; v4: one row now does, in its own context, with the warning captured - 11).

## 11. Review 3 findings and their answers (v4)
1. T1 wrote its pitch start and review step by hand -> 7c: each pitch starts `proof.nextAtBat(); const p =
   rig.startMiddle(); kit.step(p.windupAt + 1000 * RELEASE + .01);` (the swing spec's own pair, `shoot.mjs:888-890`),
   camera through `proof.selectCamera("B")`, the `action.click` conditional is gone; the review step is the new
   `kit.finish()` (Placement row "step the pitch clock to the review"), which `ownerSwing` now calls instead of its own
   line; `hitCase`'s and contact-probe's end steps stay copies with their reason and a P3 backlog line. The kill-line
   text is corrected: the first check is 'T1 crossing in the touch area', and 'T1 judged on time' is the first that
   can fail under the mutant.
2. S1's swing argument was never defined -> 7b: S1's pitches and swings come from the page's own `throwPitch` and
   `swingAt` (read with `pageDecl`, every scope named), with one stated stand-in (`v`), the level passed explicitly,
   and six inputs fixed by a run prototype (`build-11/lead-proto3.txt`) that also proves each lands in its class on
   B1's `swingAt`. No four-field swing object is built in the check. B2a's first stats-check run waits for
   `B1.done`.
Backlog lines: 1 (store.main fallback untested) -> S2's blocked-storage row, prototype `lead-proto-blocked.mjs` (7b,
2); 2 (`sheet-B2a.md` listed `pageLevels`) -> the sheet reads LEVELS with `pageDecl` only; 3 (sheets said v2) -> all
three say v4; 4 (plan :393 stale) -> 7c rewritten; 5 (pitch 2 touch area) -> 'T1 pitch 2 crossing in the touch area'
(7c); 6 (`index.html:2123` retypes `bearing_of`) -> old debt, proposed in the report FOR THE BACKLOG.
Found while answering: B1's new `swingAt` return line is 127 characters against the 120 limit, so sheet-B1 step 1
gives it as two lines (the prototype applied that exact text; measured on its scratch page `build-11/lead-proto-b1page.html` lines
6614, 6615, 6617, 6618 with `awk '{print length}'`: 70, 108, 70 and 60 characters - not shown by
`lead-proto3.txt`, whose `b1 lines` filter also caught unrelated lines; review 4 finding 6).
Post-PASS clarifications (review 4 non-blocking findings 3 and 5, sheet-B2a step 6 only): S0 pins the
`pageDecl`/`loadPage` throw contracts; S1's class assertion is read off the page's swing (kind, contact, landing
bearing against `FOUL_LINE_DEG`).
