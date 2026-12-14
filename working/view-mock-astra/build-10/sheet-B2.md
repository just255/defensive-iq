# Sheet B2 (SHEET-10): shoot.mjs `check` rows follow the oval; browser mutants M13a, M13b, M14

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself). Plan: `J/plan-10.md` v2, section
"The `check` spec" (rows C1-C5) and MUST-PLAN 4 (M13a, M13b, M14). Starts after B1 (its `J/build-10/B1.done` exists).
You are a `builder`. Progress log `J/build-10/B2-progress.txt` (a line with `date -u` after each step); write
`J/build-10/B2.done` LAST. You are the ONLY agent running Chrome in J while you run. Never end with a background run
of your own still going; start each `node shoot.mjs` run with `run_in_background` and wait for it in waits of at most
170 s.

## Rules
- Write ONLY: `J/shoot.mjs` (inside `function testRules()`, plus the one comment line in the `check` spec named in
  step 2), `J/physics-check.mjs` (step 0 only), `J/build-10/B2-*`, `J/build-10/mutants/M13a/`,
  `M13b/`, `M14/`.
- Headless only (shoot.mjs launches it so); never touch a visible Chrome window or resize anything; never run
  `chrome.exe --version`. Never commit, stage, `git checkout`, `git restore` or `git stash`. Never touch `anim/`,
  `index.html`, `physics-check.mjs`, `.proof-10/`. Never type `python -`. Keep LF endings in shoot.mjs (count CR bytes
  before and after; both must match).
- `node shoot.mjs check` writes no shots, but snapshot `J/shots/` hashes before and after each run anyway
  (`B2-shots-before.txt`, `-after.txt`); any change: STOP and report.
- An anchor not found exactly once, a check that fails twice: STOP and report.

## Steps
0. (node only, before any Chrome run) `J/physics-check.mjs` (sha256 must be `4a29bc7e...` first): `swingAt(p, type, b,
   dt, u)` no longer reads `b` (B1 kept the plan's signature). Drop the parameter: `function swingAt(p, type, dt, u)`
   and every call site (`grep -n "swingAt(" J/physics-check.mjs`; `resolveAt` keeps its own `b`, which it passes to
   `Contact.resolve`). Then `node J/physics-check.mjs > J/build-10/B2-physics.txt`: `CONTACT: 92/92 passed`,
   `PHYSICS: PASS 725/725`. Add `J/physics-check.mjs` to your write list for this step only.
1. Before any edit: `node shoot.mjs check > build-10/B2-check-base-patched.txt 2>&1` on the B1 page (expected to throw
   at one of the rows below; record which - it is the before state).
2. Edit `testRules` (exact text; each anchor occurs once - grep first):
   - C1: after the line `const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchAt,CATCH_DEPTH,LATE_TAP_MS}=proof;`
     and the `check`/`tol` lines, add `check(LATE_TAP_MS===90,'Late gate 90 ms');` with a comment: 90 = Tin's
     WINDOW_FOUL (contact.gd:75), the bare FOUL window (SHEET-10). Place it after `const tol=...` so `check` exists.
   - C4: `const contact=(kind,hit=false,dt_ms=-12)=>({point:null,timingMs:dt_ms,aimIn:0,contact:{kind,contact:hit,dt_ms}});`
     -> two lines: `const contact=(kind,hit=false,dt_ms=-12,timing_miss=false)=>` and, indented two more spaces,
     `({point:null,timingMs:dt_ms,aimIn:0,contact:{kind,contact:hit,dt_ms,timing_miss}});`
     and `kit.sim(false,contact('swinging_strike'));kit.sim(false,contact('swinging_strike',false,-90));` ->
     `kit.sim(false,contact('swinging_strike'));`, then a new line
     `check(game.result.text==='Swinging strike — off target','Miss reason off target');`, then
     `kit.sim(false,contact('swinging_strike',false,-40,true));`. The next line, the 'Miss reason' check, becomes
     `check(game.result.text==='Swinging strike — early','Miss reason');` (-40 ms: "early", ON_TIME_MS 8 and
     WAY_OFF_MS 65 in index.html; a timing miss well inside the 90 ms gate, so a reason rule cut at any |dt| between
     12 and 90 ms fails it - plan review 2 backlog 2).
     Update the comment above `contact` to say a miss's reason reads `timing_miss` (SHEET-10 call 8 Q4).
   - C2: replace the line `check(at(0,7).kind==='swinging_strike'&&!at(0,7).contact,'Off the disc misses');` by three:
     `check(at(5,0).kind==='swinging_strike'&&!at(5,0).contact,'Off the oval misses (5 in above)');`
     `check(at(-5,0).kind==='swinging_strike'&&!at(-5,0).contact,'Off the oval misses (5 in below)');`
     `const side=at(0,7);`
     `check(side.contact&&side.oval.taper>0&&side.exit_mph<mid.exit_mph,'7 in to the side: the taper connects, slower');`
   - C3: `check(at(0,0,61).kind==='swinging_strike'&&!at(0,0,61).contact,'61 ms late misses');` ->
     two lines: `const late61=at(0,0,61);` and
     `check(late61.kind==='swinging_strike'&&!late61.contact&&late61.timing_miss===true,'61 ms late misses (the slide)');`
     and add `check(at(0,0,52).contact,'52 ms late on the ball connects');`.
   - C5: `// 7 in wide: a miss, so the pitch flies on to the mitt.` and the next line
     `const wide=p.crossing.clone();wide.x+=(wide.x<0?1:-1)*7*.0254;` ->
     `// 6 in toward the zone's middle height: off the oval whatever the timing, so the pitch flies on to the mitt.`
     `const mid13=(LEVELS['13u'].zone[0]+LEVELS['13u'].zone[1])/2;`
     `const wide=p.crossing.clone();wide.y+=(wide.y<mid13?1:-1)*6*.0254;`
     and in the 'Slow clock' check `Math.abs(game.swing.aimIn-7)<.001` -> `Math.abs(game.swing.aimIn-6)<.001`.
     (The name is `mid13`, never `mid`: `mid=at(0)` is already declared in testRules and C2 reads it.) The seed's
     comment says today's 7 in tap toward the middle lands in the drawn zone, so pitch 17 crosses within 15.5 in of
     the centre and inside the zone's height; the 6 in vertical tap stays in the touch area. If 'Slow clock' throws a
     TypeError (no swing), the tap was ignored: STOP and report the crossing.
     Also the comment in the `check` spec (`// testRules taps 2 in to +x of pitches 1-4 ... and 7 in toward the middle of
     pitch 17 (slow).`) -> `... and 6 in vertically toward the zone's middle on pitch 17 (slow).`
   Each new or changed line <= 120 characters (`awk '{print length}'` on them; the file has older long lines - leave
   those).
3. `node shoot.mjs check > build-10/B2-check.txt 2>&1`: must print `Rules & geometry` with no throw, and 0 console /
   page errors. If 'Slow clock' throws, print the pitch-17 crossing and the tap point (no fix: STOP and report).
4. Browser mutants: for each id, `mkdir build-10/mutants/<id>`, copy the patched `J/index.html` there as `index.html`,
   one exact-text change, run `PAGE=build-10/mutants/<id>/index.html node shoot.mjs check >
   build-10/B2-mut-<id>.txt 2>&1`. KILLED only by the named throw text in the output:
   | id | old text | new text | killed by |
   |---|---|---|---|
   | M13a | `const LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL;` | `const LATE_TAP_MS = 60;` | `Late gate 90 ms` |
   | M13b | `(pitch.flightMs+LATE_TAP_MS)*pitch.stretch` | `(pitch.flightMs+60)*pitch.stretch` | `late tap` (e.g. `youthA late tap`) |
   | M14 | `const reason = c.timing_miss ? timingPhrase` | `const reason = Math.abs(c.dt_ms) > LATE_TAP_MS ? timingPhrase` | `Miss reason` (NOT `Miss reason off target`; -40 ms with `timing_miss` reads "off target" under M14) |
   Write `build-10/B2-mutants.txt`: id, killed yes/no, the throw line. Check `J/index.html` still has sha256
   `20815e2c...` after the batch.
5. Report: shoot.mjs sha256 before/after, the step 1 and step 3 outputs' last lines, the mutant table, CR counts.
   Then write `J/build-10/B2.done`.

End your report with LESSONS (its own heading line).
