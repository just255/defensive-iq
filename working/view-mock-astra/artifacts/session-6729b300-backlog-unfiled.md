# Backlog lines from SHEET-11 / SHEET-12 agent reports, held for filing (session 6729b300, 2026-12-15; bb-q1229)

Each line came from an agent report; priority as the agent gave it. File each into the Count's backlog or the open list.

## SHEET-12 (pitcher port, committed 76c6ecf)
- P3 r6-check's default folder should use `fileURLToPath`.
- P3 add a Failure-behavior row for `Pitcher.mph_for`.
- P3 r6-check cannot see a leftover `cases.missIn` in S6.
- P2 correct `build-10/B4-shots-verdict.txt`, which called the two stale swing shots noise.
- P3 R15 should read the slowest speed a pitch can now be thrown at, not the level's rated speed.
- P3 the CPU-cap rule (R-EPERM) cites `shoot.mjs:2026`; name the call (`rmSync` of the profile folder) instead.
- P3 swing-rig sometimes exits 1 on EPERM when removing its Chrome profile folder.
- P3 (final review) pitcher-check cannot catch a wrong ceiling argument in `throw` (index.html ~5248); add a scripted
  gauss above 2.5 row.
- P3 (final review) untested port paths: `Leverage.li`'s diff clamp, `Stamina.miss_scale`, `throw` passing f to
  `mph_for` (the Count fixes f = 0, diff = 0).
- Minor (final review) tl-pitching header still lists `randfn`; the forced-take comment in shoot.mjs says at-bat 1 but
  applies to both at-bats; shoot.mjs:480 `-2:2` and :1731 `p.effort>1` are literals for named values.

## SHEET-11 part 1 (tap timing + stats logic, committed a305c77)
- P2 S1-era speed copies: `shoot.mjs` ~751 and ~1053 still build pitches at the rated speed (`mph * speedRatio`).
- P3 copies of `kit.finish` remain: `hitEnd`, `contact-probe.mjs` ~109 and ~169-171, `shoot.mjs` ~668 and ~687; nothing
  checks `kit.finish` on the slow clock (T-14 at stretch 4).
- P3 `"Count stats: "` and `"in_play"` typed in two stats files each; store reports "version undefined" for a saved
  value with neither version nor records.
- P2 (old debt) `index.html` retypes `bearing_of` (~2123).
- P3 testRules' stamped tap could use `rig.tap`'s stamp argument.
- P2 `tl-blocks.mjs` should accept CRLF, or worktrees made with `core.autocrlf=false` (bb-q1237).
- P2 home's 5 H-v8 failures: covered by bb-q1222.
- Idea: SHEET-11 has no case table with case ids.
- (final review) Major idea: run mutants for T-2 (late gate on raw tap) and T-3 (whip on judged moment) in Chrome.
- (final review) P2 no row pins `fieldOfBearing`'s +-15.0 edge; P2 S0 lacks duplicate/unended `pageDecl` cases;
  `SHEET-11.md` Progress lines 138-140 stale; `fieldOfBearing` comment; `tl-blocks.mjs` header misses pitcher-check;
  Statcast corner numbers 11/13 and `ZERO_IN` duplicated in stats-math/text; `stats-text.js` helpers unpinned until
  B3; `loadPage` resolves `files` without containment; plan section 6 predicted hit-* shots would move, they did not.
- P3 `review_keep.py` should take `--also <glob>` (worker sheets); review tools need `--jobs` in a worktree.
