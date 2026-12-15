# sheet-B1 - SHEET-11 tap timing (builder)

Job: SHEET-11 (`working/view-mock-astra/SHEET-11.md`, its "Amendment, 2026-12-14" tap-timing lines) and plan
`build-11/plan-11.md` (v4) sections 1a.0, 4, 5, 6, 7a, 7c. Lead's audit of every scripted tap: `build-11/lead-audit-taps.md`.
Folder: `E:/dev/defensive-iq-wt/sheet-11/working/view-mock-astra/` (all paths below are relative to it).

## Rules
- Write ONLY the files in "Write list". Never touch `E:/dev/defensive-iq` (another lead builds there). No git command
  that changes anything (no commit, checkout, restore, stash, add). Never `python -` (stdin): write a script file in
  `build-11/` (prefix `B1_`) and run it with `python -B`. US English.
- Run NO node command at all (not even `node --check`) and NO Chrome. The lead runs the parse checks afterwards.
- Every edited file is LF: count `\r\n` bytes before and after each edit (must stay 0).
- Edit by exact text (the Edit tool), never by line number; the line numbers below are at base 8877528, for
  orientation only. Any quoted text that does not match, or any choice this sheet does not make: STOP and report.
- Another builder (B2) writes `stats-*.js`, `tl-blocks.mjs`, `stats-check.mjs` at the same time: never touch them.

## Write list
`index.html`, `shoot.mjs`, `contact-probe.mjs`, `tap-timing-proof.mjs` (new), `index-pre11.html`, `shoot-pre11.mjs`,
`contact-probe-pre11.mjs`, `index-mutT1.html` (new copies), `build-11/B1_*.py` (your scripts),
`build-11/B1-progress.txt`, `build-11/B1-diff.txt`, `build-11/B1.done` (last).

## Steps
0. `date -u` into `B1-progress.txt`. BEFORE any edit, one script `build-11/B1_freeze.py`: copy `index.html` ->
   `index-pre11.html`, `shoot.mjs` -> `shoot-pre11.mjs` byte for byte; `contact-probe.mjs` -> `contact-probe-pre11.mjs`
   with exactly two replacements, each asserted to hit exactly once: `readFileSync('shoot.mjs'` ->
   `readFileSync('shoot-pre11.mjs'` and `readFileSync('index.html'` -> `readFileSync('index-pre11.html'`. Log the
   sha256 of every source and copy in the progress file (the two byte copies must equal their sources).
1. `index.html` `swingAt`: judged contact = tap + `CONTACT_POSE_MS`.
   - Comment above it: replace "the tap IS the contact moment (bb-1454), so Tin League's click is set one swing time
     before the tap - contact.gd:55 adds it back -" with: contact is judged when the drawn bat arrives, the tap plus
     `CONTACT_POSE_MS` (the whip time; bb-1506), so Tin League's click is set one swing time before that moment
     (contact.gd:55 adds it back). Keep the aim sentence and the line width under 120.
   - Body: `const type = swingType(level), judged = elapsedMs + CONTACT_POSE_MS;`, `click_t: judged / 1000 -
     TL.Swing.swing_time(type)`, and the return statement as these two lines (one line would be 127 characters):
     ```
       return { point, tapMs: elapsedMs, timingMs: judged - pitch.flightMs,
         aimIn: point.distanceTo(pitch.crossing) / IN, contact };
     ```
     The old `tap` local goes (grep the function: nothing else reads it). The lead's prototype applied exactly this
     text (`build-11/lead-proto-pagedecl.mjs`, scratch page `build-11/lead-proto-b1page.html`).
2. `index.html` `poseBatter`: `RELEASE + game.swing.contact.t_contact` -> `RELEASE + game.swing.tapMs / 1000`.
3. `index.html` `handlePointer`: in the line `if(time<pitch.releaseAt || time>=pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS)*pitch.stretch) return;`
   change `(pitch.flightMs+LATE_TAP_MS)` to `(pitch.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)`. The pitch-end line
   `if(elapsed>=pitch.flightMs+LATE_TAP_MS && !play) finishPitch();` stays.
4. `index.html` comments: the two lines above `const LATE_TAP_MS =` ("Taps count until the bare FOUL window after the
   ball reaches the plate, Tin game's own take cutoff (at_bat.gd:2137, SHEET-10): every later swing misses anyway.")
   become: the judged contact (the tap plus CONTACT_POSE_MS, `swingAt`) counts until the bare FOUL window after the
   ball reaches the plate, Tin game's own take cutoff (at_bat.gd:2137, SHEET-10), so a tap counts until LATE_TAP_MS -
   CONTACT_POSE_MS: every later swing misses anyway. In `handlePointer`, "the animation then plays it from the tap's
   moment." -> "the animation then plays it from the judged contact (the tap plus CONTACT_POSE_MS)."
5. `index.html` `fieldOf` (plan 1a.0): replace
   ```
   function fieldOf(play) {
     const bearing = TL.Field.bearing_of(play.sample(play.t_ball).ball);
     const third = TL.Field.FOUL_LINE_DEG / 3;
     return bearing < -third ? "left" : bearing > third ? "right" : "center";
   }
   ```
   with
   ```
   const fieldOfBearing = (bearing) => {
     const third = TL.Field.FOUL_LINE_DEG / 3;
     return bearing < -third ? "left" : bearing > third ? "right" : "center";
   };
   // The field the play decided the ball went to (the result text's field).
   function fieldOf(play) {
     return fieldOfBearing(TL.Field.bearing_of(play.sample(play.t_ball).ball));
   }
   ```
   The existing two-line comment above `fieldOf` ("The field a ball went to, ... either side of 0.") stays where it is,
   now above `fieldOfBearing`, with "The field a ball went to" changed to "The field a bearing (deg) falls in" and
   "(its edges included)" appended after "either side of 0". Grep: `fieldOfBearing` appears 3 times, `third` only
   inside it.
6. `shoot.mjs` (plan section 6; every shift reads `CONTACT_POSE_MS` from `proof`, never typed):
   - `playPitch`: `const {game,screen,SWING_CONTACT}=proof` gains `CONTACT_POSE_MS`; the `when=` line ends
     `...+(miss?-missEarlyMs:late?40:-21)-CONTACT_POSE_MS;`.
   - `rigLive` `tapAhead`: `p.stretch*(p.flightMs-early)` -> `p.stretch*(p.flightMs-early-CONTACT_POSE_MS)`; add
     `CONTACT_POSE_MS` to rigLive's `const {game,nextAtBat,screen,SWING_LOAD,SWING_CONTACT,WHIP_S}=proof`; the comment
     "A tap on the pitch's plate crossing `early` ms of pitch clock before it gets there; returns the tap's time."
     becomes "A tap whose judged contact (the tap plus CONTACT_POSE_MS) is `early` ms of pitch clock before the
     pitch's plate crossing; returns the tap's time."
   - swing-rig pure rows: `['latest',RELEASE+(L.fastballMs+LATE_TAP_MS)/1000]` ->
     `['latest',RELEASE+(L.fastballMs+LATE_TAP_MS-CONTACT_POSE_MS)/1000]` (that function's destructure already has
     `CONTACT_POSE_MS`); R15 `end=RELEASE+(q.flightMs+LATE_TAP_MS)/1000+WHIP_S` ->
     `end=RELEASE+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)/1000+WHIP_S`, adding `CONTACT_POSE_MS` to the destructure
     that ends `LATE_TAP_MS,TOP_HAND_MAX_REACH}=proof;`.
   - `testRules`: add `CONTACT_POSE_MS` to `const {game,makePitch,LEVELS,...,LATE_TAP_MS,plateTarget}=proof;`; aim row
     `tap(pos.x,pos.y,p.releaseAt+p.flightMs-14);` -> `...p.flightMs-14-CONTACT_POSE_MS);`; late row
     `tap(pos.x,pos.y,p.releaseAt+p.flightMs+LATE_TAP_MS-1);` -> `...+LATE_TAP_MS-CONTACT_POSE_MS-1);`; `at()`
     `proof.swingAt(q,pt,q.flightMs+ms)` -> `proof.swingAt(q,pt,q.flightMs+ms-CONTACT_POSE_MS)`; slow clock
     `tap(pos.x,pos.y,p.releaseAt+4*(p.flightMs+11));` -> `...4*(p.flightMs+11-CONTACT_POSE_MS));`. The checks stay.
   - `pageKit` (plan 5, row "step the pitch clock to the review"): after the `sim` arrow, add
     ```
       // The pitch clock past the current pitch's end: its play's end, or 200 ms past the plate with no play.
       const finish=()=>{
         const p=proof.game.pitch, play=proof.game.play;
         step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)*p.stretch+1);
       };
     ```
     and `window.kit={stop,step,sim};` -> `window.kit={stop,step,sim,finish};`. Extend the comment above `pageKit`
     ("...and `sim` plays the next pitch ... the page's own result.") with one sentence: "`finish` steps the clock
     past the current pitch's end (the play's end, or 200 ms past the plate), on the slow clock too."
   - `ownerSwing`: the line `kit.step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)+1);` -> `kit.finish();`
     (the line above it, `const c=game.swing.contact, play=game.play;`, stays: the rows read `play`). Do NOT change
     `hitCase`'s `proof.hitEnd` line (`+.1`) or `contact-probe.mjs`'s `const end = game.play ? ...` step: the plan
     keeps them as copies (P3 backlog).
   - `ownerSwing`: `{value:p.releaseAt+p.flightMs-8}` -> `{value:p.releaseAt+p.flightMs-8-proof.CONTACT_POSE_MS}`;
     `hitCase`: `{value:p.releaseAt+p.flightMs+ms}` -> `{value:p.releaseAt+p.flightMs+ms-proof.CONTACT_POSE_MS}`.
   - `rigHelpers` `tap`: `const tap=(x,y)=>{` -> `const tap=(x,y,stamp)=>{`; after the `new PointerEvent(...)` line add
     `if(stamp!==undefined) Object.defineProperty(e,'timeStamp',{value:stamp});`; its comment gains "at page time
     `stamp` when given (else now)".
   - `check` spec: before the existing `await go(testPage+'?level=13u&seed=check-94');`, add
     `await go(testPage+'?level=13u&seed=check-94');`, `await evaluate(RIG_INSTALL);` (`go` installs only
     `window.kit`; T1 uses `window.rig.tap` - the strategy spec loads `RIG_INSTALL` the same way after its `go`) and
     `console.log('Tap timing',JSON.stringify(await evaluate('('+testTapTiming.toString()+')()')));` with a one-line
     comment (T1 on its own load, first, so testRules' seeded pitches and tally are untouched). Import:
     `import { testTapTiming } from './tap-timing-proof.mjs';` beside the other local imports.
   - Do NOT edit: the earliest-tap row `tap(pos.x,pos.y,p.releaseAt-1)`, the old-gate refusal
     `tap(pos.x,pos.y,p.releaseAt+p.flightMs+LATE_TAP_MS)`, `tap(1,1,...)`, `kit.step(...LATE_TAP_MS...)` lines, the
     proof hook line, testRules' own local `tap`.
7. `tap-timing-proof.mjs` (new): header comment (what it proves: SHEET-11 T1 + the late gate edge; plan 7c); exports
   one function `testTapTiming()` that runs IN THE PAGE (stringified like testRules: no imports, no closures; uses
   `proof`, `rig`, `kit`, `document` only). Body, in this order, each check `if(!v) throw Error(msg)`:
   - `const {game,screen,LATE_TAP_MS,CONTACT_POSE_MS,RELEASE}=proof, {tap,startMiddle}=rig;`
     `proof.selectCamera('B');`
   - Each pitch starts with exactly these three statements (the swing spec's pair at `shoot.mjs` 'swing-load', plus
     `nextAtBat` first as swing-rig does before each `startMiddle`): `proof.nextAtBat();`, `const p=startMiddle();`
     (for pitch 2: `const q=startMiddle();`), `kit.step(p.windupAt+1000*RELEASE+.01);` (`q.windupAt` for pitch 2).
     Write no pitch start of your own (no `action.click()`, no `Object.assign` of the pitch).
   - Pitch 1: check `proof.inTouchArea(p.crossing)` 'T1 crossing in the touch area';
     `let pos=screen(p.crossing);` `tap(pos.x,pos.y,p.releaseAt+(p.flightMs-CONTACT_POSE_MS)*p.stretch);`
     check `game.swing&&Math.abs(game.swing.timingMs)<1e-4` 'T1 judged on time';
     check `Math.abs(game.swing.tapMs-(p.flightMs-CONTACT_POSE_MS))<1e-4` 'T1 raw tap kept'.
   - `kit.finish();` (step 6's new member); check `game.phase==='review'` 'T1 review'; check
     `document.getElementById('timing-error').textContent==='0 ms'&&
     Math.abs(parseFloat(document.getElementById('timing-marker').style.left)-50)<1e-3` 'T1 bar'.
   - Pitch 2 (`q`, started with the same three statements): check `proof.inTouchArea(q.crossing)` 'T1 pitch 2
     crossing in the touch area'; `pos=screen(q.crossing);` the two taps use the late gate's own expression (same
     order of operations as `handlePointer`, so float rounding cannot move a tap across it):
     `tap(pos.x,pos.y,q.releaseAt+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS)*q.stretch);` check `!game.swing` 'late
     gate edge refused'; `tap(pos.x,pos.y,q.releaseAt+(q.flightMs+LATE_TAP_MS-CONTACT_POSE_MS-1)*q.stretch);` check
     `game.swing&&Math.abs(game.swing.timingMs-(LATE_TAP_MS-1))<1e-4` 'late gate edge accepted'.
   - Return `{t1:'ok',lateEdge:'ok',timingMs:game.swing.timingMs}`. 8 checks in all.
8. `contact-probe.mjs` `prepareTap`: add `CONTACT_POSE_MS` to its `const { game, RELEASE, LATE_TAP_MS, ... } = proof`
   destructure; `const elapsed = p.flightMs + offMs;` -> `const elapsed = p.flightMs + offMs - CONTACT_POSE_MS;`; the
   function's header comment gains one line: the row's `offMs` is the judged contact's offset, so the tap goes
   CONTACT_POSE_MS before it (SHEET-11).
9. `build-11/B1-mut-T1.py` (the plan's name; add it to your write list): writes
   `index-mutT1.html` = `index.html` with `judged = elapsedMs + CONTACT_POSE_MS` replaced by `judged = elapsedMs`
   (asserted exactly one hit, else exit 1); prints both sha256. Run it once (Python only).
10. Checks (no node): `git diff --stat` and `git diff -U0 index.html shoot.mjs contact-probe.mjs` into
    `build-11/B1-diff.txt` (note: 21 files show as M from a line-ending-only conversion; their diff is empty);
    `\r\n` count 0 in each edited and new file; every new or changed line under 120 characters (a script, over the
    `+` lines of the diff and the whole new file); grep `index.html` for `contact.t_contact`, `tapMs`,
    `CONTACT_POSE_MS`, `fieldOfBearing` and save the hits in the progress file.
11. Write `build-11/B1.done` with `date -u` and the sha256 of each written file. Report.

## Done prints
`B1.done` exists; the report lists each edit with its before/after text, the freeze hashes, the CRLF counts and line
lengths, anything unexpected, and LESSONS at the end.
