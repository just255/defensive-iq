# SHEET-11 lead handoff 3 (from lead ada5d682, which WRAPPED; written by the orchestrator, 2026-12-14)

The successor tool refused ("STOPPED: no progress"), so the orchestrator started this lead by hand. The text below
is the wrapped lead's own handoff, unchanged. Paths are relative to
`E:/dev/defensive-iq-wt/sheet-11/working/view-mock-astra/`.

## Next
Fix plan v3's two blocking findings from plan review 3, then send plan v4 to review round 4. The verdict is
`artifacts/SHEET-11/plan-review-3/review.md`; v3 is kept as `build-11/plan-11.v3.md`.

### Finding 1 - T1's pitch start and step to review (`build-11/sheet-B1.md` step 7, plan section 7c)
- In `tap-timing-proof.mjs`, start each pitch the way the swing spec does at `shoot.mjs:889-890`:
  `proof.nextAtBat(); const p=rig.startMiddle(); kit.step(p.windupAt+1000*proof.RELEASE+.01);`
  (`rig.startMiddle` is defined at `shoot.mjs:1028-1032`). This replaces the hand-written `Object.assign` and the
  `action.click` lines.
- Pick the camera with `proof.selectCamera("B")`.
- Remove the "If `action.click()`..." conditional.
- Add `kit.finish()` to `pageKit` (`shoot.mjs` ~1112), body
  `step(p.releaseAt+1000*(play?play.t_end:p.flightMs/1000+.2)+1)`, reading the current pitch and play. T1 uses it,
  and `ownerSwing`'s identical line at :715 is folded into it. `hitCase`'s `.1` copy at :746 stays (its no-play
  branch stops 100 ms earlier and the hit shots may be taken there); add a FOR THE BACKLOG P3 line for it.
- Fix plan :393: the first check is now 'T1 crossing in the touch area'.
- Add a touch-area check on pitch 2.

### Finding 2 - S1's swing argument (plan 7b S1, `build-11/sheet-B2a.md` step 6)
- S1 gets its swings from the page's own `swingAt`, read with `pageDecl`, scope
  `{TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor}`, each also read with `pageDecl`:
  `swingType` with `{TL}`; `zoneOf` with `{PLATE_W}` where `PLATE_W` = `pageDecl("PLATE_W", {ZONE_WIDTH_IN, IN})`;
  `batterFor` with `{BATTER, IN, TL}`.
- Pass the level explicitly, from `LEVELS` via `pageDecl` with `{IN}`.
- Pitch paths: `TL.PitchPath.make('R', TL.PitchPath.kind_row(kind), mph, 1, target)`;
  `flightMs` = `1000*path.time_at_z(TL.Field.FRONT_Z)`, `crossing` = `path.crossing()`, cited to `index.html:6601`.
- `point` and `crossing` get a stated `distanceTo` test double (THREE comes from a CDN; node has no Vector3).
- S1 needs B1's `swingAt` (`tapMs`), so B2a waits for `build-11/B1.done` before its first stats-check run. Its
  `B2a-tl` suite run needs no wait.
- PROTOTYPE FIRST: extend `build-11/lead-proto-pagedecl.mjs` and run it capped. Grep
  `time_at_z|crossing()|PitchPath.make(|distanceTo` in `index.html` and `physics-check.mjs` to confirm the API
  names before writing them into the plan.

### Backlog lines from review 3
- A stats-check row that runs `store.main` in its own vm context with a `localStorage` getter that throws.
- `sheet-B2a.md:56` should list LEVELS via `pageDecl`, not `pageLevels`.
- The three sheets say "(v2)"; change them to the new plan version.
- `index.html:2123` retyping `bearing_of` is old debt: propose it for the backlog.

### Then
1. Copy the worker sheets into the next kept folder (review_keep.py keeps only plan + job sheet).
2. `python -B C:/Users/just_/.claude/tools/review_keep.py SHEET-11 plan-review 4 --plan build-11/plan-11.md --jobs E:/dev/defensive-iq-wt/sheet-11/working/view-mock-astra`
3. Run the claim_check.
4. Start reviewer round 4.
5. On PASS, seed tracker tasks and start B1 and B2a in parallel; B2b after B1 and B2a.
B4 waits for the owner's mock sign-off (bb-q1236). No Chrome until the orchestrator's "chrome ok". Refresh
`## Progress (handoff)` in `SHEET-11.md`.

## Dead ends
- Plan v1 FAIL (review 1): Chrome base on the already-edited harness; a retyped `CENTER_DEG`; two page readers;
  missing tap readers; a T1 kill that could be masked.
- Plan v2 FAIL (review 2): T1 used `window.rig`, which the `check` spec never installs (`go` installs only `kit`,
  `shoot.mjs:62-66`).
- Plan v3 FAIL (review 3): sheet-B1 ordered a hand copy of `rig.startMiddle` and of ownerSwing's step; S1 cited
  `physics-check.mjs`'s `resolveAt`, but that file has 0 exports, runs `loadTL` on import (`:31`), and its swing
  helpers are local (`:303-410`).
- `review_keep.py` without `--jobs` prints "no registered jobs folder holds SHEET-11.md"; with `--jobs` it works and
  warns the review is not counted.

## Verdicts so far
- Orchestrator: Q1 = A, Q3 = A, Q2 pending a mock (plan section 0).
- Plan review 1 FAIL `artifacts/SHEET-11/plan-review-1/review.md`; 2 FAIL `.../plan-review-2/review.md`;
  3 FAIL `.../plan-review-3/review.md`.

## State on disk (`build-11/`)
- `plan-11.md` is v3 (v1, v2, v3 copies kept). Worker sheets `sheet-B1.md`, `sheet-B2a.md`, `sheet-B2b.md`.
- Prototypes, run capped, rc 0: `lead-proto-pagedecl.mjs` (output `lead-proto2.txt`), `lead-proto-field.html`.
- `lead-handcount.py` patched to the page's center-inclusive thirds (`stats-expected.json` sha256 3734ee93...,
  v1 copies kept); spray results unchanged.
- No code edited yet.

## The wrapped lead's lesson (apply it)
Each fix round brought about as many new findings as it fixed, because every fix added a mechanism whose
surroundings were not grepped. Before sending any fix that names a helper or "the way X does it", grep that
source's exports and the helper library it loads for anything the sheet orders written by hand.
