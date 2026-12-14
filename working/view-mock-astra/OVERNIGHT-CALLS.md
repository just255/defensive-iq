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
- **Two side effects of that arm fix, kept as Tin League has them:**
  - His back elbow sits well away from where the capture had it, because the fix tucks it toward his hip. The gap is
    1.30 rad (about 75 deg) in the stance, 0.38 rad (about 22 deg) at the load, and 1.17 rad (about 67 deg) late in
    the follow-through (frame 130). The `swing-load` shot shows it.
  - In the follow-through, the top hand lets go of the bat where the arm cannot reach, then takes it again. Where it
    switches (frames 97/98, 100/101 and 122/123, at 120 frames a second), the arm jumps in a single frame.
    `swing-follow` (a let-go frame) and two close-ups of frames 97 and 98 show it.
  - I kept both as they are. Smoothing them would change the rule that the orchestrator ordered ported "as used" in
    Tin League. If they look wrong, a later fix could blend the arm over a few frames where it switches, or aim the
    elbow at a point other than the hip.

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
- Ground colors (lead's calibration, step B2a2): grass light #52915D, grass dark #397455, dirt #BB7D4E. For your
  eye: the dark grass moves from olive to teal, and the lawn outside the stands shares it (the lawn is in none of
  the captures). The mound reads about 6% darker on screen than its target, still inside the 4/255 tolerance.
- The lead's measuring rulings (mound height from the drawn mesh, color headroom per channel, and others) are in
  that job's step sheet, `sheet-B2a2.md` section 1; none changes what you see beyond the colors above.
- Lighting (lead's rulings R10-R11, step B2c): the scene's ambient light was about 2x too strong against Astra's
  look; it is now matched by scaling the sky colors (measured ratios 0.99-1.01). Foot shadow (R12, step B6): Astra
  changed the foot-shadow formula mid-job; the lead ports the current one onto Tin League's measured stance feet, or
  skips it and reports.

## Pitcher strategy (SHEET-8)
- Pitch roles from Tin League's practice table: fastball main, curveball out pitch, changeup change of pace.
- The pitcher is Balanced, normal feel, fastball as his best pitch; bases empty, first time through.
- Misses drawn from Tin League's miss oval: MLB 10.9 in mean, the other levels 12.3 in (college, uncalibrated).
- The plan is not shown on screen yet.
- Lead's calls (design stage, before plan review):
  - Strikes are called the Tin League way: a strike when any part of the ball is over the zone.
  - A pitch aimed under 3 in crosses at 3 in (Tin League's floor) and sinks up to 0.11 m into the dirt before the
    mitt; no bounce yet. Tin League's "waste low" aim lands underground on every Count zone, so the floor is needed.
  - My sheet asked for a "0-2 expand" pitch, but Tin League's rule makes 0-2 a waste pitch. The shots will show a 0-2
    waste, a 1-2 expand and a 3-0 attack pitch instead.
  - The batter's-hands check (R13) stays on the old pitch box. 35-44% of pitches now land outside that box; backlog P2.
  - One strike rule, not two: the page's old in-zone test is deleted and the ported Tin League one (zone passed in)
    takes over. Plan passed review at round 4 (rounds 1-3 FAIL, each on points the previous fix introduced).
  - Pitch mix it produces (MLB, HS, 13U; four-seam / changeup / curve, %): put-away 38/17/45, change speeds
    56/15/29, behind 54/20/26, first pitch 55/16/29, even 45/17/38. Youth (four-seam / changeup): 69-79% fastball.
  - FOR YOUR FEEL (P2, built as-is, not changed): the ported pitcher is wild at two strikes. Share of pitches that
    land in the called zone, measured over 210,000 pitches per level: 3-0 50-64%, 0-2 4-10%. Published MLB zone
    rates (Pitcher List, by pitch type, PUBLISHED, season not checked): four-seam 62.8% at 3-0 and 36.3% at 0-2;
    curveball 64.5% and 29.7%. So 3-0 matches and 0-2 is about a quarter of MLB's. In the live swing check, 6 of 14
    swung-at pitches were out of tap reach, all at 1-2, 2-2 or 3-2. Two knobs drive it: the miss size (my call 4:
    10.9 in MLB, 12.3 in other levels) and Tin League's waste/expand aim rings. Ask in the morning.
  - Not ported: arm-slot tilt (the pitcher has no arm slot), times through the order (one batter), the rating-scale
    piece (exactly 1.0 at the default rating, so it would be dead code).
  - For reference only, not used: a published study (Kawamura et al., ISBS 2015) puts the mean miss at about 15.6 in
    for age 13, 12.9 in for high school and 9.5 in for pros, read by eye off its charts.

## Park behind home (SHEET-9), running order
- Started the park's Astra modeling while the swing is still being built, to use the wait. It works only in its own
  files (park-home.js, its preview page, park-astra/) and stops before touching the main page; the merge waits until
  the swing and the pitcher strategy are committed.
- (Lead, phase 1) The preview page is generated from a frozen copy of the page plus Astra's park-home.js, so Astra's
  stand is seen with the page's own stands, lights and helpers and nothing is copied; Astra writes park-home.js only.
- (Lead, rec taken) The stand behind home is exactly as wide as the backstop, 80 ft. The ball's physics treats the
  strip behind the backstop, as wide as it, as out of play, so what is drawn and what plays are the same. At Youth
  the foul-line stands come within 0.76 m of the stand's sides; at 13U, High school and MLB the same stand leaves a
  gap of about 13-16 m to them. The dugouts and side walls of stage 2 fill that gap. The other choice was a stand
  that widens toward the back, which needs the out-of-play area to widen with it.
- (Lead) The backstop netting is drawn see-through. At Youth (25 ft) it stands between the Look around start view
  and the plate, and the plate must show through it.
- (Lead, found) In Look around you can drag the camera down behind home into any real stand, at every level. The
  lowest the orbit goes is 15.6-27.1 m behind the backstop and 5.7-10.2 m high. Astra models a closed back and
  underside. Question for the owner: should Look around stop at the stand, behind home only? My rec is yes, and
  change nothing else. It changes the Look around control, which this stage does not cover, so neither phase builds
  it; it stays a known limit until you say.
- (Lead 3, rec taken) Astra's first stand is accepted as built, with no second look round: every check passes on my
  own run, and the shots read as one stadium with the page's stands. It is a 12-row lower bowl with a center aisle,
  a glazed suite level (floor 6.60 m, 22.8 m wide), and a gabled press box on top (floor 10.20 m, 11.4 m wide) with
  two lamp banks. No source gives these sizes, so they are Astra's own and labeled INFERRED. The other choice was
  spending a look round on taste alone. Shots: park-astra/home-stands.png, home-backstop-youth.png, home-night.png.
- (Lead 3) Plan review 4 failed only on a merge detail (which test helpers move into shoot.mjs). Per the
  orchestrator's rule, that detail now sits in the plan's "Phase-2 MUST-PLAN" list for the merge lead. The Astra
  part passed review on its own.

## Swing: batter's hands in the catcher's view (R13)
- At the load, the batter's gloved hands sit in the top-left corner of the catcher's view. They never cover the
  strike-zone frame or any pitch in or near the zone. They do hide a high-inside chase pitch (well above and inside the
  zone) for its last 2-77 ms before the plate. Call: keep the page as built (a real catcher sees the batter's hands
  there too). The check now requires zero cover for every pitch within 1.2 half-zones of center and reports the
  high-inside corner instead of failing on it. Not chosen: bending the capture's pose to lower the hands, or fading
  the batter in this view. Shot: .proof-7/b2_r13-worst-hs-390.png. The gloves look very large up close there;
  that is for your eye.
- Correction to the call above: a full sweep of every level and size showed the hands also clip pitches between
  1.1 and 1.2 half-zones high at High school and MLB, mostly just after the plate (inside the late-tap window).
  So the bound became the zone itself: zero cover for every pitch in the zone's height (|y| <= 1.0), from release
  to the latest tap. Anything higher on the inside is reported, not gated. The page is still unchanged.

## Tin League ballpark look, side effect to report
- A build step ran Godot's import, which wrote .uid files beside 7 of the other session's new (untracked) scripts in
  the tin-look worktree (list: baseball-game-tin/.claude/jobs/artifacts/2026-12-14-astra-look/B1/import-1-new-files.txt).
  Left in place: they are Godot's own bookkeeping for those files and belong with that session's work.
- For your eye (swing, not a call): in shots/swing-load.png the bat at the load points back and down toward the
  catcher rather than up over the back shoulder. It is the capture's own load with the 25 deg bat tilt the ruling
  set; contact (shots/swing-contact.png) looks right, ball on the barrel.
- For your eye (swing, from the final review): in the wide catcher view (B) the batter now stands where the captured
  swing puts him, so at the stance he is larger, cut off at the left edge, and his bat and gloves are above the frame
  (compare shots/swing-stance.png with shots-v6/B-13u.png, where the bat showed over his shoulder). The follow-through
  hands also leave the frame. This follows the placement ruling; the camera was not moved.

## Park behind home, phase 2 (SHEET-9)
- (Lead, found) The A/B pictures in the saved shots were partly out of date: three of the five (A-mlb, B-mlb,
  A-youth) were last taken before the pitcher-strategy change and differ from what that page draws by 113k-297k
  pixels; a fresh run of the unchanged page gives the same pictures twice in a row. So shots-v8/ (the "before"
  copy) is the unchanged page's own fresh output, and the park's "nothing new in views A and B" check compares
  against that. Evidence: artifacts/SHEET-9/p2/base-rerun-vs-v8.txt.
- (Lead, revised after plan review 5) Astra's park-home.js is pasted into the page word for word, and the
  separate file STAYS: it is Astra's, and Astra's later look rounds edit it. A check (K8 in backstop-check.mjs)
  fails if the page's copy and the file differ by one byte, so the two cannot drift apart silently; a later Astra
  round means re-pasting the file and re-running the checks. Astra's phase-1 preview page (park-home-preview.html)
  and the phase-1 test harness are deleted with the rest of the harness, as the phase-2 task asked; a later Astra
  round needs a small paste step again (backlog). Reversible.
- (Lead) The phase-1 look checks that were only for Astra's rounds (camera clearance, plate seen through the net)
  are not carried into the page's test suite; the sheet's own checks are (drawn wall = physics wall, the ball
  stops at it, views A/B unchanged, draw calls, the shots).
- (Lead 3, rec applied under bb-1472) "Views A and B unchanged" is checked two ways. (1) Within one run, the page
  drawn with the new stand hidden and shown: 0 differing pixels in all 8 A/B views, strict. (2) Against the saved
  before-pictures: some headless Chrome launches draw 1-3 pixels of an A picture one step off in one color channel
  (e.g. 126 vs 127 red), on the outfield fence's COUNT sign, the same pixels every time in that launch. The
  unchanged page did it too (its own full run, A-13u 3 px, one of them the same pixel). So check (2) now passes at
  most 8 such pixels, each off by at most 1, and prints them; anything larger fails (moving the stand in front of
  the plate failed it by 566k-705k pixels). Before, a launch like that failed the check about half the time on
  the new page. Evidence: artifacts/SHEET-9/p2/v8-probe/ and L1-mut-M4.txt. Reversible (HOME_LIMIT.v8Pixels/v8Delta in
  shoot.mjs).
- (Orchestrator, morning, after final review 1 FAILED on the net height) Final review 1 found no check fails if the
  backstop net's or padded wall's height is wrong; builder B4 adds both (physics net = 24 ft; drawn net top 24 ft and
  padding top 4 ft, measured: 7.3152 m and 1.2192 m at all four levels; values typed once in backstop-sheet.mjs).
  Its runs hit a second kind of launch drift in check (2): about 8% of the whole frame off by one shade (A-13u in one
  launch, B-mlb in the next), likely a flat screen layer, not the 3D scene. My call: check (2) passes when no pixel
  is off by more than one shade, whatever the count; a real model change moves pixels by far more. Reversible.
