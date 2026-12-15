PASS

SHEET-15 work review (final QA), 2026-12-15T08:27-08:31Z. Read-only; no Chrome, no node run (the lead's recorded outputs read instead).

State graded (sha256 prefix, same at start and before verdict): SHEET-15.md e1686b26, plan.md ccf30abd, REPORT.md edcd116e,
index.html b8b378cb, physics-check.mjs aa415fb3, shoot.mjs 5a1c1c26, stats-check.mjs ff98d78c, shots follow-fly edbfb613,
follow-return 8cf311b7, swing-late 593ce90c, swing-live-contact 4972e780. git diff --stat HEAD on view-mock-astra: 9 files
(the 4 code files, 4 shots, the session backlog-unfiled record), 223+/20-.

## Blocking findings
None.

## What was checked
- Port vs tin-look HEAD 148e8f15 (git show, read-only): timing_spray (batted_ball.gd:230-233), location_spray (:287-288),
  bat_angle (:256-280), FOUL_LINE_DEG :37, MAX_SPRAY_DEG :38, SPRAY_TIMING_SHAPE :225, SPRAY_PER_PLATE_HALF :253,
  PLATE_HALF :254, WINDOW_CONTACT contact.gd:74, window_for contact.gd:109-110, SwingTypes NORMAL speed 1.00. Line for line:
  max(0.001, window) guard, sign(u)*45*|u|^shape, add then clamp +-75. Seconds in, s->ms nowhere in the rule; resolve now
  passes dt (s). Field.PLATE_HALF = 8.5 in = 0.2159 m, Field.FOUL_LINE_DEG 45, HitOval.NORMAL_SPEED 1.00: none retyped.
- Hands: dt = t_contact - at.t (negative early). R: mirror +1, tin frame as is. L: -bat_angle(dt, -x): early -> positive
  (right field, L pull), inside (+x) -> positive. Signs and clamp both hands correct.
- R1 old constants gone from index.html (grep 0); remaining readers are records, index-v5..v9, stats-mock layout mocks
  (listed P3). R2 WINDOW_CONTACT comment says spray width only; foul_window value identical via window_for; probe per-row
  counts identical to base, oracle 0 disagreements. R3 check spec stdout identical to base. R4 no knob added. R5 nothing
  in tin written by this review.
- Placement table vs built: BattedBall after Contact in tl-physics and in TL; WINDOW_CONTACT beside WINDOW_FOUL;
  Contact.window_for; _spray mirror; groupBatAngle after groupSpray with CONTACT_GROUPS entry; shoot.mjs late pitch,
  log field, proof.BATTER; stats-check S1 input 5; sweep15.mjs in build-15. All as planned.
- Ported Tin rows compared with cases.gd :301-336, :479-522 and swinging.gd :215-289: same inputs, bounds, tolerances.
- Mutants M1-M6: each mutant page differs from the built index.html by exactly its one line (diff run); each rc 1 with its
  own row in FAIL lines (mut-M*.txt). Extra mutants reasoned on the rows: SHAPE 2.0 -> timing slope row; WINDOW_CONTACT
  0.052 -> width row and fair-window 50.5 ms rows; x not mirrored -> L sign rows. Max(0.001) guard is equivalent (stated).
- Counts: physics 725/725, contact 94 -> 122 (only diff lines: bat_angle 28/28 and the total); play 85, pitch 9, pitcher 22,
  backstop 28, stats 143, all rc 0, every .err empty. Sweep: mid-plate fair -50.00..+50.00 ms both hands, foul at +-55.
- Shots opened (pairs in build-15/shot-pairs): follow-fly view turned a few degrees toward center (mound and fielders shift
  left), follow-return trail moved slightly, swing-late pitch now at the outside edge, foul 53 ms late, swing-live-contact
  trail now to the first-base side, Groundout 2B to 1B 9 ms early (spray +13.6 = -8.1 timing + ~21.7 location). All four
  match the report. shots/ equals shots-after for the 4; swing-miss equals snapshot and HEAD; no other shot modified.
- Every report file:line printed with awk: all match.
- Path probes: n/a - the change has no input path joined to a root

## Non-blocking: 4

FOR THE BACKLOG
- Defect, Minor: build-15/sweep15.mjs sets its exit code from the 5 ms grid only; the 0.01 ms fair range is printed, not
  asserted, so a width between 50 and 55 ms would still print SWEEP: PASS (plan section 6 says exit 1 unless fair to
  exactly +-50). The suite row (physics-check fair window 50 / 50.5 ms, both hands) does assert it. Record script only.
- Idea, Minor: the right-handed-frame mirror -Field.batter_side(...) is now written at index.html:1573, :1581, :1591 and
  shoot.mjs:481 (lead already filed the index.html part as P3).
- Defect, Minor: the tl-physics header index.html:395 says every constant below is from E:/dev/tin-league; HitOval
  (SHEET-10) and now BattedBall are from baseball-game-tin. BattedBall carries its own source header.
- Idea, Minor: the 50 ms edge sits exactly on the line (u = 1.0 exactly); a real mid-plate ball carries ~1e-4 deg of
  location term, so the measured edge on the page is a hair under 50 ms on one side. No effect on play.

## Exit criteria
E1 met (sweep and the fair-window rows pass). E2 met. E3 met (no FAIL-list item; old constants and body deleted).
E4 met (one mutant per term plus hand and units, each fails its own row). E5 met (no mechanical-pass file named; mutants
read). E6 met. E7 met (28 bat_angle rows exist and pass).
