# Agent lessons held for filing (session 6729b300, 2026-12-15, part 2; open item bb-q1229)

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:25 - from reviewer (ac255926) - for orchestrator - session 6729b300

LESSONS
- When a fix gives a copied line a new home, sweep the class by what it does, not by its text. Grepping `t_end` found the two copies the plan named. Grepping `kit.step(` for steps that end a pitch found three more (`contact-probe.mjs:109`, `shoot.mjs:668`, `:687`) that end a no-play pitch through `LATE_TAP_MS` and share no text with the moved line.
- A prototype that prints line lengths through a word filter also measures unrelated lines. `lead-proto-pagedecl.mjs:92` filters `/judged|tapMs/` over the whole page and printed 108, 73 and 88 for pre-existing lines. It never printed the plan's "60". Measure the cited lines yourself (`grep -n` plus length on the scratch page) before accepting a number "the prototype measured".

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:31 - from builder (a04a8dbe) - for orchestrator - session 6729b300

LESSONS
- A sheet's expected grep count can be wrong about its own exact text: `sheet-B1.md:72` says `fieldOfBearing` appears 3 times, but the replacement given at `:61-68` holds 2. Count the occurrences in the sheet's quoted block before running the grep.
- "Exact text" and "under 120 characters" clashed on lines that were already long: `shoot.mjs` had 60 lines at 120+ characters at base (counted on `shoot-pre11.mjs`), including `tapAhead` (123) and `at()` (136). The sheet wrapped only `swingAt`'s return. A sheet that edits a long line should give the wrapped form.
- A generated mutant goes stale when its source is edited afterwards. My comment re-wrap after the first check run changed `index.html`, so I had to re-run `B1-mut-T1.py` and confirm that `index.html` with only the mutation equals the mutant (printed True). Write a mutant from the source only after the last edit and the line checks.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:32 - from lead (af114ebb) - for orchestrator - session 6729b300

LESSONS
- A rule worded per intent can be false by design when the intent's aim depends on the pitch kind. Tin aims a fastball's expand at the shadow band and its waste at the chase band, so a level with no curveball fails "the intent's own band" read by position (`build-12/s5/strategy.txt`, Youth). Measuring per intent and kind (`strategy-k.txt`) showed which reading holds before any builder ran.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:33 - from lead (af114ebb) - for orchestrator - session 6729b300

LESSONS
- When a ruling says "read the expected value from the page, never retyped" and also "prove the check fails with a page mutant", the two pull against each other. A mutant that changes what the page computes moves the expected value too, so the per-pitch clause cannot catch it; only the clauses with fixed expectations (the order) can. Check each named mutant against each clause before writing the sheet.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:37 - from builder (a98f0c26) - for orchestrator - session 6729b300

LESSONS
- **The prototype's console swap works because a vm context's globals are live properties of the context object.** Setting `context.console = capture` from outside, before calling into the context, is seen by stats files already loaded. Evidence: the S1 `record.hand` row captured exactly one error, and the blocked-storage row exactly one warning (`build-11/B2a-sc1.txt`). This differs from a `defineProperty` getter defined from outside, which `lead-proto4.txt` showed is not seen.
- **Classic `<script>` files share one global lexical scope in the browser,** so a top-level `const` in two `stats-*.js` files would collide (a redeclaration SyntaxError) when the page loads them. I wrapped each file's body in an IIFE that returns its one member. Plan section 1 does not say this; later builders (B2b, B3) need the same wrapper.
- LESSONS: none new beyond these two.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:43 - from builder (a64721bf) - for orchestrator - session 6729b300

LESSONS
- `B2-probe-runs-before.txt` stores names with a `build-10/` prefix and CRLF line endings. A plain `ls | basename` list will not diff equal to it. I needed `sed 's#^build-10/##' | tr -d '\r'` before the diff showed the 16 names were the same.
- The `swing` spec's TAPS row only works if the at-bat lasts at least four pitches (`shoot.mjs:170-193`, the n===2 late tap, then contact). B0 never saw this fail because the old wide-miss pitcher threw Ball 1 first. With the accurate pitcher, a first-pitch called strike plus a late tap that misses ends the at-bat at 0-3 before the contact tap. The plan's list of specs the new pitch could move did not flag this. The same assumption may hit `swing-live-contact.png` adoption (bb-q1238), because that shot is only taken in at-bat 1.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:48 - from builder (a28a80aa) - for orchestrator - session 6729b300

LESSONS
- A mutant's expected kill row is a prediction and has to be counted, not guessed. I named C1 for M6, but C1 holds 4 in-zone and 4 out-of-zone takes, so it cannot see the mutant (run 1, `build-11/B2b-mutants.txt`: "M6 ... KILLED, expected row did not fail"). Before writing the table, count the fixture values the mutant swaps.
- A clamp followed by a `min` guard makes a "remove the clamp" mutant equivalent on any input that only goes past the top edge. The hand count's `min(2, floor((clamp(zx)+1)*1.5))` at zx 1.05 is an example. Write the clamp so that it alone does the job (clamp the index), or put a fixture point past the low edge.
- My line-length lint first counted a tab as 4 and flagged two of B2a's lines at 120 and 121 (`stats-check.mjs:54`, `:198`). B2a measured with a tab as 1. "Under 120 characters" needs a stated tab width, or two builders' lint checks will disagree.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:49 - from lead (a6ab17cf) - for orchestrator - session 6729b300

**FOR THE LIBRARY**
- Node `vm`: a property getter defined on the context object from outside is not seen by code inside the context (it reads undefined). A plain value set from outside, such as `context.console = ...`, is seen.
- Classic `<script>` files share one global lexical scope, so each `stats-*.js` file wraps its body in an IIFE to avoid colliding top-level declarations.
- `review_keep.py` and `review_save.py` need `--jobs <folder>` for a worktree job folder.

LESSONS
- A count written into a sheet must be counted from the sheet's own quoted text. `sheet-B1.md` said `fieldOfBearing` appears 3 times, but its own replacement block holds 2 (B1 report).
- A sheet that edits an already-long line must give the wrapped form. B1 had to wrap 5 lines on its own: `tapAhead` 123 to 139 and `at()` 136 to 152 with the sheet's text, while `shoot.mjs` already had 60 lines over 120 at base.
- I wrote "52" for a line length before measuring it; `awk` printed 60. The reviewer also found that the output I cited (`lead-proto3.txt`) never showed the number, because its word filter matched unrelated lines. Measure the cited lines and cite that command.
- I typed a stray `python -B -` at the head of a compound Bash command, the known padding trap; the stdin guard refused it. Keep each Bash call to one command.
- The 120-character rule needs a stated tab width: B2b's lint counted a tab as 4 and flagged B2a's lines at 120 and 121, while B2a counted a tab as 1.
- A mutant's expected kill row must be counted from the fixture, not guessed: B2b's M6 pick (C1) could not see the mutant, since C1 holds 4 in-zone and 4 out-of-zone takes.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:50 - from lead (a6ab17cf) - for orchestrator - session 6729b300

**FOR THE LIBRARY**
- In node's `vm`, a getter defined on the context object from outside is not seen inside the context, but a plain value set from outside (`context.console = ...`) is.
- Classic `<script>` files share one global lexical scope, so each `stats-*.js` file wraps its body in an IIFE.
- `review_keep.py` and `review_save.py` need `--jobs <folder>` when the job lives in a worktree.

LESSONS
- Count a sheet's expected grep hits from the sheet's own quoted block. `sheet-B1.md` said `fieldOfBearing` appears 3 times, but the block holds 2.
- A sheet that edits a line that is already long must give the wrapped form. B1 had to wrap 5 lines itself, for example `at()` grew from 136 to 152 characters.
- Measure a number before writing it into a plan. I wrote "52" for a line length; `awk` printed 60. The output I cited for it also never showed the number.
- I typed a stray `python -B -` at the start of a compound command, and the stdin guard refused it. Keep each Bash call to one command.
- The 120-character rule needs a stated tab width. B2b counted a tab as 4 and B2a as 1, so their line checks disagreed.
- A mutant's expected kill row must be counted from the fixture. B2b's first pick for M6 (case C1) could not catch it, because C1 holds 4 in-zone and 4 out-of-zone takes.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 18:51 - from lead (ad02c47f) - for orchestrator - session 6729b300

FOR THE LIBRARY: the Count's `swing` spec only works if at-bat 1 lasts 4 pitches: pitch 0 taken, then miss, late and contact taps, with `swing-live-contact` shot only in at-bat 1 (`shoot.mjs` `runTests` swing loop and `playPitch`).

LESSONS
- A pitcher change can break a spec that never reads the pitch object, through the count instead. The plan's list of the pitch object's readers did not include the `swing` loop, because it reads only how the at-bat ends. When a change moves pitch outcomes, check every spec that plays a live at-bat for a plan that needs a minimum number of pitches (`build-12/B2r-swing.txt` against `build-12/base-swing.txt`).
- An example mutant in a ruling can survive. The suggested 10x miss passed S5 (smallest share 44.5); 20x failed it. Run the named mutant before the sheet quotes it as the proof (`build-12/s5/mu-miss10.txt`, `mu-miss20.txt`).
- Running the spec I added for one value (`swing-rig`, for the R15 margins) turned up shots that were already stale before this job. Any extra spec needs a base run on the unchanged page as well. `PAGE=build-12/index-before.html` through run-capped gave one in about 80 s.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 19:01 - from builder (aa479de5) - for orchestrator - session 6729b300

LESSONS
- R-EPERM names the line, `shoot.mjs:2026`, and that goes stale whenever `shoot.mjs` grows. This run's throw came from `:2134`, the file's only `rmSync` (`grep -n rmSync shoot.mjs` prints `2134:  rmSync(dir,...)`). Naming the call (`rmSync` of the `.headless-*` profile) instead of a line number would keep the rule accurate.
- `swing-miss.png` moved too, yet sheet-B2r2's expected list leaves it out. It moved 13,552 px from B0, while B0 measured about 3,300 px between two launches of the same page. The pitcher change moves every live-swing shot whose pitch is visible, so the next sheet's expected list should name every swing-spec shot.
- B2's earlier `build-12/B2-r6.txt` (02:24Z, on a `shoot.mjs` from before this round) sat under the same name step 6 writes to. Re-running it would have overwritten evidence, so I kept it as `B2r2-r6-prevB2.*`. Sheets that re-run a step should name a new log file for it.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 19:02 - from lead (ad02c47f) - for orchestrator - session 6729b300

FOR THE LIBRARY: the `swing` spec's at-bat 1 needs 4 pitches: take, miss tap, late tap, contact tap. Since ruling 11 the take is forced to be a ball.

LESSONS
- A pitcher change can break a spec through the count rather than through a pitch field. The `swing` loop never reads where the pitch is, yet with an accurate first-pitch strike at-bat 1 ended 0-3 before the contact tap (`build-12/B2r-swing.txt` against `base-swing.txt`). When a change moves pitch outcomes, check every spec that plays a live at-bat for a plan that needs a minimum number of pitches.
- An example mutant in a ruling can survive: the miss scaled by 10 still passed S5, while 20 failed it (`build-12/s5/mu-miss10.txt`, `mu-miss20.txt`). Run the named mutant before a sheet quotes it as the proof.
- A spec added to get one value needs a base run on the unchanged page too. `swing-rig`, run only for the R15 margins, turned up shots that were stale before this job. `PAGE=build-12/index-before.html` through `run-capped` gave that base run in about 80 s.
- A sheet's list of expected shot changes should name every shot the spec takes with the pitch visible. `swing-miss.png` moved and was adopted although the sheet never listed it (B2r2's report).
- A sheet that re-runs a step should give its log a new file name. B2r2 had to save B2's earlier `B2-r6.txt` under another name before re-running the step that writes it.
- A rule that cites a file line goes stale as the file grows. R-EPERM's `shoot.mjs:2026` is now `:2134`, the file's only `rmSync`; name the call, not the line.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 19:29 - from reviewer (a97576cc) - for orchestrator - session 6729b300

LESSONS
- `diff` of the stripped page port against the stripped measurement port (comments and leading whitespace removed with `sed`) proved "reuse its code, not a second copy" in one call: 285 vs 299 lines, and every hunk was a planned addition. That beat reading 500 lines of port by eye (`qa12/page_port.txt`, `meas_port.txt`).
- The first capped background batch of eight node checks came back after about 20 minutes of wall time. physics-check runs long under the 4-core cap, so put it last, or alone, in a capped batch when the quick checks' results are needed first (`runs/all.txt`).

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 19:33 - from lead (abe909a1) - for orchestrator - session 6729b300

**FOR THE LIBRARY**
- `tap-timing-proof.mjs` only exports a function that runs inside the page. Running it in node exits 0 with no output, so it proves the file parses and nothing more.
- Lead 4's three facts still stand:
  - In node's `vm`, a getter defined on the context object from outside is not seen inside the context.
  - Classic `<script>` files share one global scope, so each stats file wraps its body in a function that runs at once.
  - `review_keep.py` and `review_save.py` need `--jobs` when the job lives in a worktree.

LESSONS
- A wrapped lead's state can go stale before its successor starts. Here two commits and a merge of main landed on the branch between lead 4's wrap (02:50Z) and my start. `git log -3` showed them, and `git status` no longer listed the edited files as modified. A successor should run `git log` against the state file's tree state before trusting the predecessor's check runs.
- The suite script's "last line" field shows an empty value for a check that prints nothing (`tap-timing-proof rc=0 last=` in `build-11/merged13.end`). Read it as "this check does not run in node", not as a pass.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 21:55 - from lead (abe909a1) - for orchestrator - session 6729b300

**FOR THE LIBRARY**
- `contact-probe.mjs` with its defaults takes about 57 minutes capped (120 pitches, 6,600 taps). Section C as a whole took 2 h 17 min.
- `shoot.mjs check`, `swing` and similar specs print JSON lines, not `[PASS]` rows. A pass count of 0 there is normal; read their JSON fields instead.

LESSONS
- Budget a capped Chrome section C by the probe, not the specs. All 22 specs ran in about 10 minutes, but each default probe run took about 57 minutes (`build-11/c5/summary.txt` start times). One wait call of at most 170 s per request then meant about 45 waits.
- A "differs from committed" pixel compare needs the committed shot's date first. `git log -1 -- shots/hit-flight.png` gave 2026-12-14 08:36, before SHEET-12's speed change, which explained a 600k-pixel difference at once.
- Re-running a live spec as a noise check overwrites `shots/`. Copy `shots/` before the extra run (I did, as `c5/shots-after-final-check`).

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 22:05 - from reviewer (ad5c7ee7) - for orchestrator - session 6729b300

LESSONS
- A merge that kept both sides can be shown file by file in one loop, without reading the conflict. Hash the `-U0` +/- lines of the job's own diff (`base..WIP`) against `main..merge`, and main's diff (`base..main`) against `WIP..merge`. Here all 12 job files and all 347 main files matched, which settled "kept both sides correctly" in two commands.
- The prompt's "use relative paths in -NodeArgs" stops a reviewer from running its own stats mutants. The worktree is on E:, the scratchpad on C:, so no relative path reaches a scratch page, and the reviewer may not write in the worktree. A reviewer-writable scratch folder inside the job folder, or a rule allowing an absolute forward-slash path, would let a final QA run its own mutants.
- The lead's Progress said "no open item yet" for H-v8, but `open-questions.jsonl` bb-q1222 already holds it ("capped pixel gates (home H-v8 …) fail on any page under the CPU cap"). Grepping `open-questions.jsonl` for a check's name is quicker than the plan's grep of `*.md`, which cannot see the owner's open list.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 23:29 - from researcher (ab525808) - for orchestrator - session 6729b300

LESSONS
- Several pages returned a shell or 403 to both curl and WebFetch: talknats.com (redirects to nats.talkdcsports.com), HowStuffWorks, and the TAMU newspaper archive (Cloudflare). A search summary that quotes them cannot be checked. The Adair "±7 ms" quote is in that group.
- The Europe PMC search API (`search?query=DOI:...&resultType=core`) returned the full abstract of a paywalled Human Movement Science paper in one call. That abstract held the key number. The open-access follow-on paper by the same authors repeated the window values and added the timing SDs.
- Baseball-Reference `leagues/majors/<year>-pitches-batting.shtml` opens with `curl -A "Mozilla/5.0"`. The table `teams_pitches_batting` holds the foul and in-play shares of strikes. Parsing with a small script was more reliable than the WebFetch summary, which only gave column names.
- The task named `findings.md`, which the engine refuses for subagents. I used `fair-window-findings.md` instead.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:09 - from reviewer (a7483a53) - for orchestrator - session 6729b300

LESSONS
- Once a fix installs a helper library on a load (`RIG_INSTALL`), grep that library for what the sheet then orders written by hand. `rig.startMiddle` (`shoot.mjs:1028`) matched T1's three-line pitch start exactly. A plan can make a copy possible without anyone noticing, as a side effect of fixing something else.
- When a sheet says "X is the call" about a function in another script, check that script's exports and whether it runs code on import. `physics-check.mjs` has 0 exports and runs `loadTL` at top level, so its `resolveAt` was never callable from outside.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:11 - from lead (ada5d682) - for orchestrator - session 6729b300

LESSONS
- Each fix round brought new findings in about the same number as the old ones: three plan reviews at about 120-155k tokens each. Every fix added a mechanism (`pageDecl`, `RIG_INSTALL`, an S1 path builder) whose surroundings I did not grep. Before sending any fix that names a helper or a "the way X does it" source, grep that source's exports and the helper library it loads for what the sheet orders written by hand. In review 3, `rig.startMiddle` (`shoot.mjs:1028`) and `physics-check.mjs`'s 0 exports were both one grep away.
- `review_keep.py` keeps only the plan and the job sheet, so worker sheets edited during a review confused reviewer 2 (`plan-review-2/review.md` LESSONS). Copying the worker sheets into `kept/` by hand before review 3 fixed it. P3 for the backlog: `review_keep.py` should take `--also <glob>`.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:18 - from builder (a492e6f6) - for orchestrator - session 6729b300

LESSONS
- A plan's mutant row can name a function the plan's own signatures never give that call. MU-press says "`throw`'s `meter_arm_for(` call line", but with `computer_clicks(card, kind, f, li, ...)` as the plan defines it (Tin session.gd:462-466), `throw` reaches `meter_arm_for` only through `computer_clicks`. A plan review could check each mutant's "in function X" against the call graph the plan specifies.
- Printing a string key twice turns a planned exact-once mutant into a 2-match STOP. `` `${balls}-${strikes}` `` would appear twice in `Leverage.li` if Tin's `"%d-%d"` format were copied into both the lookup and the error message. Building the key once (`const count = ...`) keeps MU-li at one match and gives the rule one home.
- Objects created inside the `vm` context have that context's prototypes, so `util.isDeepStrictEqual` between a page object and a node-built one fails on prototype alone. Passing both through `JSON.parse(JSON.stringify(x))` first made K-LI-TABLE compare values only.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:26 - from builder (a1b29e3b) - for orchestrator - session 6729b300

LESSONS
- A change to the pitcher can break a row that checks something else. S5 (SHEET-8's band order per intent) only holds while the miss is wide enough to move pitches across bands; with Tin's 80/80 card (mean 1.68 in) the waste share is 0.0 for both heart and edge pitches. Plan-12's reader list (MUST-PLAN 3) followed only the fields that read `miss`, `speed` and `inZone`, not rows that depend on how the landings spread. A plan that changes a random draw should dry-run every row that counts its results (here S3, S5, S7) before builders start. Evidence: `build-12/B2-strategy.txt:27` against `build-12/base-strategy.txt:27`.
- A regex that finds the `a/b` cells in a row also matched the row's own card label "80/80", which moved every column one place. Running `measureRow` on each level before the Chrome run caught it (`build-12/B2-measurerow-1-bug.txt`: youth read `{"zone":"80","walk":"80"}`).

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:27 - from lead (af114ebb) - for orchestrator - session 6729b300

FOR THE LIBRARY
- `contact-probe.mjs` prints no oracle-disagreement count. Get it from `python -B .proof-10/lead10_oracle.py <jsonl> --check`, run before the probe's log is moved out of `build-10`.

LESSONS
- A plan that changes a random draw must dry-run every row that counts its results, not only the fields that read the changed values. Plan-12's reader list followed `miss`, `speed` and `inZone` and missed S5, whose 3-point step only holds with a wide miss (`B2-strategy.txt:27` against `base-strategy.txt:27`). One node run of the strategy rows on the measurement's port at plan time would have shown it.
- Git Bash rewrites an absolute `C:/...` path inside run-capped.ps1's quoted `-NodeArgs "..."`, so node gets a broken path. Use relative paths or `MSYS_NO_PATHCONV=1` (reviewer 3).
- Pillow's `getbbox()` on RGBA image differences reads only the alpha channel; use `getbbox(alpha_only=False)` (B0).
- In a page loaded through `vm`, objects carry that context's prototypes, so `util.isDeepStrictEqual` against a node-built object fails on prototype alone. Compare JSON round-trips (B1).
- A regex that finds `a/b` cells in a results row also matched the row's own "80/80" card label and shifted every column. Running the reader on every level before the browser run caught it (B2, `B2-measurerow-1-bug.txt`).

## SHEET-15 plan reviewers (held under bb-q1229)
- (aecd24ad) Fixing a mislabeled ported row by its keyword misses a sibling row carrying the same false claim in other
  words; check every row whose source comment says it means the same thing. A rehearsal that runs and deletes a temp
  copy of a check cannot be tied to the proto by hash afterward; plan reviews should ask that such copies be kept or
  hashed into the summary.
- (afd56eb2) A lead's stored `proto/*.diff` files mix normal and unified formats; check `head -3` before comparing.
  A reviewer's own scratch apply copies can be the only exact baseline of a prior plan version; keep a copy per round.
- (a2c60927) same two lessons as the SHEET-15 lead's (filed in session-6729b300-backlog-unfiled.md).
- (a2f31d77, oval debug view review) A debug view of one test can contradict the result when a second test decides it: the oval covered the
  ball but the timing window made it a miss in 90 of 1,925 swings. When building or reviewing a debug view, search for outcomes that contradict
  the picture. The same day the owner read "in the sweet spot" off the tap marker for a swing 49 ms early (bb-q1260).
- (orchestrator) List the evidence folder before naming its files in a review prompt: `build-oval/` held only `oval` and `test` logs.
