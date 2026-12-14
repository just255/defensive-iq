# Calls made for the owner overnight, 2026-12-14 (bb-1472: "Go with your recs if anything comes up that needs me")

Each is vetoable in one line. Grouped by job.

## Ball-follow camera (SHEET-6)
- Waived `follow-wall.png` and a live wall-rebound play: no tap reaches a wall (47 taps over 4 levels, deepest
  103 m vs the High school wall's 115.8 m). The fence hold is proven by a direct test and a mutant instead.
- Waived the "settled" pose for fly balls and popups: they are caught while the camera is still easing in (2-4 m
  behind, Tin League's own 6/s easing). The grounder settles at 22.5 deg / 21.0 m.
- Found: no home runs are possible today (longest carry 378 ft vs MLB's 400 ft). Queued as bb-q1187 to ask you.

## Swing (SHEET-7)
- Contact pose on screen at most 50 ms after the tap (bb-1466 said "sped up" with no number).
- The bat must meet the ball (within 10 cm) only for a middle-of-the-zone tap; the other 8 cells are measured and
  reported, and Tin League's arm IK is not ported unless the middle needs it.
- The CMU mocap credit goes in CREDITS.md and a code comment, not on screen.
- **Where the batter stands (the lead stopped on this):** from today's spot, the captured swing's bat misses a
  middle pitch by 0.50-0.65 m. I picked moving him to the capture's own spot (about 0.25 m closer to the plate,
  0.5 m deeper), as Tin League did, with the bat tilted further down in his hands (kept within 15 deg of the
  league's -32.2 deg). Not picked: bending the swing with arm IK (untested), or keeping today's spot with a swing
  that misses the ball. If he then blocks the ball or the zone in view A, the job stops for you rather than moving
  camera A.
- Narrowed that view-A rule to the time before the tap (when you judge the pitch); the 33 ms whip after the tap
  crosses the zone in any swing, so it is measured and reported, not gated.
- The bat tilt is 25 deg in his hands, giving -42 deg at contact and a middle-pitch miss of 3-5 cm; the tilt that
  would hit the middle exactly (-48.9 deg) is steeper than the allowed band.

- **The top hand on the bat (the job stopped on this a second time):** with the captured grip, his top hand comes
  off the bat by 7-9 cm at contact. I picked Tin League's arm IK on the top arm only, which puts that hand on the
  bat and lets go only when the arm cannot reach (Tin League records you: "the player should absolutely be holding
  the bat"). Not picked: accept the drifting hand, or draw the glove on the bat with a gap at the wrist.
- His trousers become the pitcher's style (with an oxblood stripe) because he now wears the uniform on the rig; the
  shots will show it.

## Park stage 1, behind home (SHEET-9)
- One stadium design behind home at every level (the outfield stands are already the same at every level).
- Backstop 25 ft from the plate at Youth, 60 ft at 13U, High school and MLB (published recommendations).
- A 4 ft padded wall with netting to 24 ft, 80 ft wide, using Tin League's park numbers.
- The backstop becomes a real wall in the physics (today the Count has none).
- A seating bowl, suites and the press box behind home; suite and press-box heights are Astra's, unsourced.

## Tin League ballpark look (tin-look, tl-1474)
- Raised bases in the style of Astra's home plate (Q5 a); a static right-handed foot shadow, main.gd untouched
  (Q6 b); the new light poles on the line 25 deg off each foul line, just behind the stands, heads about 33 m
  (Q7 B). The sheet said "about 232 ft" for those poles; the right figure for 25 deg is 257.1 ft (corrected).
- The baseline tests in that worktree are not clean (7 exhibition failures) because of another session's
  uncommitted files there; recorded, not touched.

## Pitcher strategy (SHEET-8)
- Pitch roles from Tin League's practice table: fastball main, curveball out pitch, changeup change of pace.
- The pitcher is Balanced, normal feel, fastball as his best pitch; bases empty, first time through.
- Misses drawn from Tin League's miss oval: MLB 10.9 in mean, the other levels 12.3 in (college, uncalibrated).
- The plan is not shown on screen yet.
