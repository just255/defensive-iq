# sheet-B2b - SHEET-11 stats core, part 2: math, text + stats-check S4-S10 + their mutants (builder)

Job: SHEET-11 and plan `build-11/plan-11.md` (v2): sections 1b, 2 (outcome classes), 3, 5 (rows for these files), 7b.
Starts after `build-11/B2a.done` AND `build-11/B1.done` exist (S8 reads the page's `fieldOfBearing`, which B1 adds).
Read `build-11/B2a-progress.txt` and B2a's report first. Same Rules section as `build-11/sheet-B2a.md` (read it; prefix
your scripts `B2b_`; never touch `index.html`, `shoot.mjs`, `contact-probe.mjs`, `tap-timing-proof.mjs`).
Folder: `E:/dev/defensive-iq-wt/sheet-11/working/view-mock-astra/`.

## Write list
`stats-math.js`, `stats-text.js` (new), `stats-check.mjs` (add S4-S10 and the two files to its one file-list
constant), `build-11/stats-mutants.py` (add rows), `build-11/B2b_*.py`, `build-11/B2b-progress.txt`, `build-11/B2b-*`
logs, `build-11/B2b.done`.

## Steps
1. `date -u` into the progress file. Run `python -B build-11/lead-handcount.py` once and check that
   `build-11/stats-expected.json`'s sha256 is `3734ee93a07b578b42ce173e4ce881245f96be325a8d1c33e1e414cf081fd561`
   (the lead's; STOP if not).
2. `stats-math.js` (plan 2 outcome classes, 3, 1b): `outcomeOf`, `zoneCellOf`, summary, decisions, by count, the five
   zone metrics with gray under MIN_CELL_SAMPLE, histogram (BUCKET_MS, BUCKETS, `Math.round` buckets as the mock),
   habit head + per-type leans, aim averages + per-type leans, spray split by `page.fieldOfBearing` of `TL.Field.bearing_of` of each landing (feet by `TL.Field.ground_distance`) and the pull field's
   name (plan 1b), the average ms. Port the mock's code for each (its `<script>` in `working/stats-mock/stats-mock.html`);
   do not port its sample-data code (plan 1b list). Each chart rule constant defined once here.
3. `stats-text.js`: the formats the mock uses (%, in, ms early/late/on time, dash, signed inches, type plural from
   `page.pitchTypes`).
4. `stats-check.mjs` S4-S10 (plan 7b) against `build-11/stats-expected.json` cases C1-C5, the fixture from
   `build-11/stats-fixture.json`, `now` from the expected file; plus the on-time edges (7.99 and 0 on time; 8.0 and
   -8.0 not) and hard-hit edges (95.0 hard, 94.9 not). `page` for the math is built from the page's values (the same
   reads S0 makes; `fieldOfBearing` = `pageDecl(PAGE, "fieldOfBearing", {TL})`).
5. Mutants M1-M6, M10-M15 (plan 7b) added to `build-11/stats-mutants.py`'s table; run all M1-M17 once; every one
   killed by a named `[FAIL]` row. A survivor: one look at why (equivalent? weak row?), fix the row if the plan's
   rule is plainly untested, else STOP and report it.
6. Final: `bash build-11/lead-node-suite.sh B2b-after stats-check`: the four equal base2; `STATS: PASS n`.
7. `B2b.done` with `date -u`, each written file's sha256, the counts and the mutant table. Report with LESSONS.
