# SHEET-11 orchestrator rulings

1. **2026-12-15, after lead a6ab17cf wrapped with B1, B2a and B2b done: B3 waits for the mock sign-off too.**
   B3's files (`stats-zones.js`, `stats-timing.js`, `stats-spray.js`, `stats-aim.js`, `stats-log.js`, `stats-kit.js`)
   render the panel's sections, whose look is the mock the owner has not signed off yet (bb-q1236). Building them
   first risks a rebuild (global rule: mock first, sign-off before building UI). Order from here:
   a. Wait for the orchestrator's "chrome ok" (SHEET-12 holds the only Chrome).
   b. Run plan section 7a's base and after runs, T1 with `index-mutT1.html`, and the shot pairs (all capped).
   c. Report DONE for the shippable part: B1 (tap timing, bb-1506) plus B2a/B2b (logic files with no hook in
      `index.html`). The orchestrator runs the final review of that part, merges it into main and pushes, so the
      owner gets the tap-timing fix without waiting for the panel.
   d. B3, then B4, after the owner signs off the mock (bb-q1236), on top of main.
2. **2026-12-15: main merged in, and "chrome ok".** The orchestrator committed the B1/B2 work as WIP checkpoint
   2bf4904 on branch sheet-11 and merged main (SHEET-12, 76c6ecf: Tin's rated pitcher, `PITCHER_CARD`, pitch speed
   now follows the effort click, the swing spec's forced first-pitch ball) as e8cf732. One conflict, a comment block
   before `LATE_TAP_MS` in index.html: SHEET-12's pitcher constants kept and B1's comment kept. Merged with
   core.autocrlf=false; the edited files are LF. SHEET-12 no longer holds Chrome, so the Chrome steps may run now,
   one Chrome at a time, capped.
   a. The base changed. Re-freeze the `*-pre11` copies from main's 76c6ecf (`git show 76c6ecf:<path>`), not from
      the old base, before any Chrome comparison, and say so in the plan's section 7a.
   b. Re-run the full node suite plus stats-check and tap-timing-proof on the merged tree. Check every SHEET-11
      reader of the pitch against SHEET-12's change: S1's `level.mph * speedRatio` copy (your P2 backlog line) is
      now wrong where a pitch's speed follows the effort; fix it to read the page's own pitch speed if S1 depends on
      it, else record why it does not.
   c. Then section C (7a base and after, T1 with its mutant rebuilt on the merged page, the shot pairs), then report
      DONE for the shippable part per ruling 1.
