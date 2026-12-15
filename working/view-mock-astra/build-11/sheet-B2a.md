# sheet-B2a - SHEET-11 stats core, part 1: the page reader, record, store, filter + stats-check S0-S3 (builder)

Job: SHEET-11 (`working/view-mock-astra/SHEET-11.md`) and plan `build-11/plan-11.md` (v4): sections 1, 1b, 2, 2b, 3
(item 3-4: filter), 5 (rows for these files), 7b. The plan is this sheet's spec: every field, rule, failure message and
fallback is written there; follow it word for word and STOP on anything it does not settle.
Approved mock (read-only): `working/stats-mock/stats-mock.html` in this worktree.
Folder: `E:/dev/defensive-iq-wt/sheet-11/working/view-mock-astra/` (paths below relative to it).

## Rules
- Write ONLY the files in "Write list". Never touch `E:/dev/defensive-iq`. No git command that changes anything.
  Never `python -` (stdin): write a script file in `build-11/` (prefix `B2a_`), run it with `python -B`. US English.
  LF line endings; lines under 120 characters in new code.
- Another builder (B1) edits `index.html`, `shoot.mjs`, `contact-probe.mjs` at the same time: never touch them.
- NO Chrome. Every node run goes through the CPU cap, one at a time, started with `run_in_background` and waited on
  in wait calls of at most 170 s:
  - the suite: `bash build-11/lead-node-suite.sh <tag> stats-check` (the four node checks, then `stats-check.mjs`;
    read `build-11/<tag>.end` and each `build-11/<tag>-<check>.txt/.err/.watch.txt`);
  - one check: `rm -f build-11/<x>.rc` then `powershell -NoProfile -ExecutionPolicy Bypass -File
    build-10/run-capped.ps1 -Log build-11/<x>.txt -Err build-11/<x>.err -Rc build-11/<x>.rc -NodeArgs "stats-check.mjs"
    > build-11/<x>.watch.txt 2>&1`, then read the rc, txt, err and the watch file's first and last lines.
- Classic scripts only in `stats-*.js` (no `import`/`export`): each file starts `globalThis.CountStats ??= {};` and
  adds ONE member; no file reads `TL`, `page` or another stats file's members at load time (only inside functions).
  No game constant typed in (values come from `page`, plan 1b, or `TL`).
- Never end your turn with a background run of your own going; write `build-11/B2a.done` last.

## Write list
`tl-blocks.mjs`, `stats-record.js`, `stats-store.js`, `stats-filter.js`, `stats-check.mjs` (new),
`build-11/stats-mutants.py` (new), `build-11/B2a_*.py`, `build-11/B2a-progress.txt`, `build-11/B2a-*` logs,
`build-11/B2a.done`. Read-only: `build-11/lead-handcount.py`, `build-11/stats-fixture.json`,
`build-11/stats-expected.json`, `build-11/lead-proto-pagedecl.mjs` (the lead's prototype of `pageDecl` and of
S1's page reads), `build-11/lead-proto-blocked.mjs` (the blocked-storage prototype).

## Steps
1. `date -u` into the progress file. Base: `build-11/base2.end` (PHYSICS 725/725, PLAY 85, PITCH 10, BACKSTOP 28).
2. `tl-blocks.mjs` (plan 5 rows "run TL blocks plus sibling scripts" and "read any top-level const"; 2b):
   - `loadPage(ids, page = DEFAULT_PAGE, files = [])`: today's `loadTL` body (one context, the blocks in `ids`
     order), then each file of `files` (a path relative to the page's folder) read and run in the same context with
     `{ filename: <file name> }`; returns the context. Throws naming the block id or the file it could not find, read
     or run. `loadTL(ids, page)` becomes `return loadPage(ids, page).TL;` with its comment kept.
   - `pageDecl(page, name, scope = {})`: the prototype's function (`build-11/lead-proto-pagedecl.mjs`), with its
     three throws (no line / more than one line; no end of statement; evaluation error with the line number).
     `pageNumber(page, name)` becomes `pageDecl(page, name)` plus a check that the value is a finite number (throw
     naming the page, the name and the value otherwise); its comment updated.
   - The header comment names `stats-check.mjs` among the readers.
   - Run the suite `bash build-11/lead-node-suite.sh B2a-tl` (no extra check): the four must equal base2 exactly
     (backstop-check reads `pageNumber`).
3. `stats-record.js` (plan 2, 2b): `record.of(input)`, `record.problemOf(r)`, `record.hand(input, store)`,
   `record.ROUND`. `swing.landing` uses `TL.Flight.predict(state.contact_at, state.velocity, undefined, state.spin)`.
4. `stats-store.js` (plan 2 "Storage", 2b): `store.make(storage, problemOf)` -> `{all(), add(r), clear(),
   report(problem), problem}` with every fallback, message and warning exactly as the plan writes them;
   `store.main = store.make(<globalThis.localStorage, or the in-memory storage when access throws>, ...)`. Since no
   file may read another's members at load, `store.main` is made lazily on first use (a getter), and it reads
   `CountStats.record.problemOf` then.
5. `stats-filter.js` (plan 2b, 3 items 3-4): `filter.select(records, {kind, level, span, now}, page)`.
6. `stats-check.mjs` S0-S3 (plan 7b), using `checker()`, `loadPage` (blocks `tl-physics`, `tl-play`, `tl-pitching`,
   then the stats files in the page's order: record, store, filter, math, text, ... - only the ones that exist; keep
   the list in ONE constant the later builders extend) and `pageDecl`. Every page value, the LEVELS table included,
   is read with `pageDecl` (LEVELS with `{IN}`); stats-check does not use `pageLevels`. Last line `STATS: PASS n` or
   `STATS: FAIL <names>`; exit 1 on any fail. S0 reads every `params` value of `build-11/stats-expected.json` from the
   page or TL (`foulLineDeg` = `TL.Field.FOUL_LINE_DEG`, `strikesForOut` = `TL.Count.STRIKES_FOR_OUT`).
   - S1 exactly as plan 7b "S1 record" writes it: the page's own `throwPitch` and `swingAt` read with `pageDecl` and
     the scopes listed there (the `TL` passed in is the loadPage context's `TL`), the one stand-in `v` as written
     there, the level `LEVELS["13u"]` passed explicitly, and the six inputs with their (dt, dx, dy) and classes as
     listed. Each input row first checks its class ('S1 input <name> is <class>'), then the record's fields.
     The class is read off the page's swing, never off a stats file: take = no swing; whiff = `contact.kind`
     "swinging_strike" and `contact.contact` false; foul tip = "swinging_strike" and true; foul straight back =
     "foul"; in play ruled foul / fair = "in_play" with `Math.abs(TL.Field.bearing_of(landing))` above / at or
     below `TL.Field.FOUL_LINE_DEG`, `landing` the same `TL.Flight.predict(...).landing` the record row compares
     (the prototype's `cls`, `build-11/lead-proto-pagedecl.mjs`). Build
     no swing object and no pitch path yourself (no `TL.PitchPath.make`, no `TL.Contact.resolve`, no
     `{type, click_t, aim, zone}` literal): the page's functions build them. A comment above S1 cites
     `index.html`'s `throwPitch` and `swingAt` as the builders. S1's `record.hand` row captures `console.error` by
     swapping the context's `console` for a capture object and restoring it.
   - S0 also pins the readers' throw contracts (plan 2b; review 4 backlog 3): `pageDecl(PAGE, "NO_SUCH_NAME")`
     throws a message naming `NO_SUCH_NAME`; `pageDecl(PAGE, "LATE_TAP_MS")` with no scope throws a message holding
     `LATE_TAP_MS` and `TL is not defined` (no line number in the expected text: B1 edits the lines above it);
     `loadPage(["no-such-block"], PAGE)` throws naming `no-such-block`; `loadPage(["tl-physics"], PAGE,
     ["no-such-file.js"])` throws naming `no-such-file.js`. Each row fails if the call returns.
   - S2 includes plan 7b's blocked-storage row (T-13), in a second `loadPage` context, with the getter defined
     INSIDE the context (`vm.runInContext`) exactly as plan 7b writes it (a getter defined on the context object
     from outside is not seen: `build-11/lead-proto-blocked.mjs`, `build-11/lead-proto4.txt`).
   - WAIT before the first run of `stats-check.mjs` (alone or in the suite) until `build-11/B1.done` exists: S1
     reads `swingAt` from `index.html` as B1 leaves it (`tapMs`, judged contact). Poll it in wait calls of at most
     170 s; meanwhile write steps 3-7's code. If `B1.done` is not there after 30 minutes of waiting, STOP and report.
7. `build-11/stats-mutants.py`: a table of mutants (id, stats file, exact old text, new text, the row expected to
   kill it); for each, copy the stats file to a scratch folder `build-11/mut-<id>/` with all other stats files and
   the page, apply the one replacement (assert exactly one hit), run `stats-check.mjs` on the scratch copy
   (stats-check takes the page path as `argPage()`, and loads the stats files beside THAT page) through the cap, and
   record killed only by a `[FAIL]` line (the row name). This part's mutants: M7, M8, M9, M16, M17 (plan 7b). The
   real files are never edited by the script (check their sha256 before and after). Log `build-11/B2a-mutants.txt`.
8. Final: `bash build-11/lead-node-suite.sh B2a-after stats-check`: the four equal base2; `STATS: PASS n`.
9. `B2a.done` with `date -u`, each written file's sha256 and the counts. Report with counts and LESSONS.
