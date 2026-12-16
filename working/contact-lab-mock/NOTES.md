# Contact lab mock - what it is and what it measured (2026-12-15)

Owner's ask: bb-1528 (lab for players too; the pick on the ball sets the offset only, attack angle has its own control).
Open: bb-q1247 (how it feels). Published privately as the artifact "Contact lab" (slug c309184f-a0ad-4d98-b0ac-dbc0fef81258).
Build: `python build.py` (lab.src.html + the Count page's own tl-physics block, LEVELS, PITCH_TYPES, FENCE_H).
Not reviewed; a mock. The live Count is unchanged.

## Why contact is hard in the game today (MEASURED from index.html's constants)
- Timing slides the oval 6.63 in per 30 ms. Vertical tap error that still makes contact: 3.8 in at 0 ms, 3.4 at 25 ms,
  1.2 at 50 ms. So SHEET-15's +-50 ms fair window sets direction, but near its ends most swings miss.
- With the 9 deg swing, 10-30 deg of launch is a tap 0.06 to 1.26 in under the ball.

## Proposed rules (Rules tab; 0 = today's game)
1. Swing fits the pitch: Tin League `attack_for` (baseball-game-tin batted_ball.gd:1117), +-3.2 deg high/low, +-2.4 in/out.
   MLB is high 7 / mid 9 / low 16 (baseball-game docs/library/baseball/swing-kinematics.md:74), so Tin's low end is mild.
2. Timing moves the bat up or down: meeting point shift x (tan attack - tan pitch descent). Nathan's example (attack 12,
   4 in of timing error, about 0.4 in) gives 0.47 in here. Default strength 25%.
   Timing room (fair by launch direction, 10-35 deg) at 9 deg: 24 ms at full strength, 78 ms at 25%. At 25%: 5 deg 100,
   12 deg 54, 16 deg 32, 25 deg 18 ms.
3. Swing path changes exit speed: cos(centerline - attack) in place of cos(centerline). Tin has `plane_match` (:393).
4. Pulling adds exit speed: squared-up balls in the air 101.5 mph pulled / 99.0 straight / 94.2 opposite
   (blogs.fangraphs.com, Andrews, 2024-06-12; read through a page summary, lower confidence). Tin League has +3 / -4.5 mph
   keyed to pitch LOCATION (EV_INSIDE_BONUS, EV_OUTSIDE_COST), not ported to the Count.
5. Timing no longer slides the oval.
Fence: Tin League's shape scaled to the level's center field (bb-1496), where the Count still draws a 400 ft circle.

Same 28 deg fly ball, MLB: pulled 30 ms early 108 mph, 402 ft, home run; center 106 mph, 389 ft, caught short;
opposite 30 ms late 101 mph, 352 ft. Before rule 4: 106 mph everywhere, 390 / 389 / 375 ft.

## Found in the game's own code (for the tin-league vs tin-look audit, bb-q1244 and bb-q1248)
- Launch takes attack x1.0; tin-look takes x0.6 (batted_ball.gd:431-447).
- 28 deg off an MLB four-seam leaves with 687 rpm of backspin (2,189 off a no-spin pitch); spin.gd:46-61 expects
  2,000-3,000.
- A deep fly 45 ms early or late starts fair (40 deg) and hooks foul before it lands, so the +-50 ms window is narrower
  for long balls. The lab's timing strip judges by starting direction and does not show this.

## Does the lab match real physics? (2026-12-15, owner asked) NO for launch angle and backspin; yes for the rest below
Sources opened: Nathan "Optimizing the Swing" (Tables 1-2) and "Part Deux" (baseball.physics.illinois.edu, PDFs read with
pdftotext); "Going Deep on Goin' Deep" (Hardball Times 2016); "Why Does a Fly Ball Carry Better to Centerfield".
Independent model: `collision-check.py` (oblique rigid collision with friction, written from mechanics, no game code; 3
numbers fitted to Nathan's 5 cases: q 0.20, tangential restitution 0.3, bat roll inertia 3.2e-4). Output: collision-check.txt.

| Swing (70 mph bat) | Nathan launch | Independent | Count / lab | tin-look |
|---|---|---|---|---|
| fastball, attack 18.8, 1.09 in under | 29.6 | 29.8 | 44.4 | 35.8 |
| curveball, 17.8, 1.03 | 30.3 | 30.2 | 41.9 | 33.5 |
| home-run optimum, 24, 1.05 | 29-30 | 29.6 | 48.6 | 37.8 |
| line-drive optimum, 10, 0.50 | 12 | 10.1 | 21.5 | 14.0 |

Backspin: fastball Nathan 2,421, independent 2,405, Count 1,448; curveball 2,285 / 2,282 / 4,097.
Held-out cases (attack 0; figures from tin-look's batted_ball.gd notes, not re-opened): 0.5 in 98 mph 8 deg -> 99.8, 8.0;
1.0 in 96 mph 22 deg -> 94.7, 23.1. Misses: tee exit speed 82.6 vs 88.4 (one fixed q; the ball is livelier at low speed).
Cause: launch = attack x1.0 + 1.1 x centerline angle. Attack must count far less.

Good: carry 103 mph/27 deg/2,000 rpm 395 ft (Statcast 101-105 mph, 25-30 deg averages 401); 4.8 ft per mph (about 5);
no spin 342 ft (336), 3,000 rpm 402 (403; model summary). With Nathan's own exit numbers 392 ft vs 408, 4% short.
Timing rule at full strength: attack 24, 4 in late gives 1.40 in (Nathan 1.4). Exit speed within about 2-5 mph (98.2 vs
100.6, 95.9 vs 100.4, 105.2 vs 100).
Weak: 1,500 rpm of sidespin costs 5 ft, Nathan 12. Bat weight changes without slowing the swing, so heavier always wins.
Not verified: off-center barrel losses; pull exit speeds (from a page summary).

## Real physics in the lab (2026-12-15, bb-q1250) - mock only, the live Count is unchanged
Switch: "Real physics" (default) or "Game today". Real physics replaces launch, exit speed and backspin with `collide` /
`strike` in lab.src.html; the hit test, spray, flight and pull rule are as before. Parameters: GRIP 0.3 and ROLL 3.2e-4 from
collision-check.py; the bat's own efficiency and effective mass (Bat.efficiency, Bat.effective_mass); the game's friction
limit (Spin.MU 0.55, which none of Nathan's cases reach); liveliness falls 0.00125 per mph of closing speed around 117 mph
(fit-cor.py: Nathan's cases sit within 0.005 of that line; FITTED, not a published curve).

The page's own code against Nathan (check-lab.js, 70 mph bat, exit mph / launch deg / backspin rpm):

| Swing | Nathan | Lab |
|---|---|---|
| fastball | 100.6 / 29.6 / 2,421 | 100.2 / 29.4 / 2,309 |
| curveball | 100.4 / 30.3 / 2,285 | 100.3 / 29.9 / 2,210 |
| home-run optimum | 101 / 29-30 | 100.7 / 29.3 |
| line-drive optimum | 100 / 12 | 100.6 / 9.9 |
| tee | 88.4 / 33.3 / 1,212 | 88.6 / 32.9 / 1,136 |
| level swing, 0.5 in and 1.0 in (held out; tin-look's notes) | 98 / 8 and 96 / 22 | 99.4 / 7.8 and 94.4 / 22.8 |

Weight now slows the swing (Bat.omega, relative to the level's own bat; "Heavier bats swing slower" on Rules). 24 oz swings
73.6 mph and leaves at 95.0; 32 oz 70.0 and 98.3; 40 oz 67.0 and 100.0. Heavier still gains, but little.
Timing room at the 9 deg swing, 1 in under: 76 ms at 25% strength (5 deg 100, 12 deg 42, 16 deg 24); 20 ms at full. So 25% stays.
Same 28 deg fly ball: pulled 99.7 mph, 393 ft, home run; center 97.5, 378; opposite 93.2, 350.

Still not verified: spin on flat swings (28 deg off the 9 deg swing leaves with 3,479 rpm) and topped balls (6,071 rpm);
losses off the sweet spot; pull exit speeds. Still weak: sidespin costs less carry than Nathan's.

## Tin League's rules, and physics with no ceiling (2026-12-15, bb-1535, bb-q1251) - supersedes the section above where they differ
Owner: "Yes, as tin league. Why 106 mph cap? I don't like caps. The physics should determine this. We did a whole lot of
research on the original baseball game." That research: baseball-game docs/PLAN-hitting-geometry.md section 3 retires
EV_AVERAGE_MAX, EV_POWER_SPREAD, EV_INSIDE_BONUS and EV_OUTSIDE_COST for `q*v_pitch + (1+q)*v_bat`; section 5 retires
launch_for. docs/library/at-bat/batted-ball-model.md, owner 2026-08-28: "there shouldn't be a floor or ceiling." Tin never made
that move on its live path, so 106 stayed (chosen 2026-08-29 for home-run rates, batted_ball.gd:103-111).

Three sets, one button each:
- **Physics** (default): Tin League's swing rules (attack_for, tilted oval, slide along the bat, spray, vba_miss), then the
  collision decides exit speed, launch and spin. No exit-speed ceiling or floor, no launch limit; a launch past 90 deg is a foul back.
- **Tin League**: tin-look HEAD 148e8f15 as it plays (exit_mph, launch_for, average hitter). Constants read from its code by build.py.
- **Count**: the Count today.
The timing-moves-the-bat-up-or-down rule (this lab's proposal) is now off by default: Tin has no such rule.

Along the barrel: measured data (Nathan, Smith, Russell, "Studies of the Torpedo Bat", ISEA 2026, read from the PDF; Figures 4
and 6 read by eye). Liveliness 0.513 at 100 mph, best 6.2 in from the tip, less 0.0091 per square inch either side. With the bat's
measured swing weight this reproduces Figure 6's exit speeds within 0.8 mph from 3 to 9 in (fit-barrel.py). Beyond that range it is
extrapolated. Before this, a ball 4.5 in off the sweet spot lost only 5-7 mph, which was wrong. The same lab number at 100 mph
also meets the liveliness Nathan's swing cases need (within 0.006; tee 0.015), two separate sources agreeing. fit-cor.py is superseded.

| 1.1 in under, 9 deg swing, MLB fastball | Physics | Tin League | Count |
|---|---|---|---|
| sweet spot | 97.1 mph, 28.0 deg, 376 ft | 105.8, 30.2, 406 | 98.0, 34.9, 372 |
| 3 in toward the end | 85.6 | 90.0 | 95.6 |
| 4.5 in toward the end | 72.1 | 70.1 | 76.3 |
| 15 ms early / late | 92.9 / 91.1 | 95.4 / 95.4 | 97.0 / 96.7 |
| 30 ms early / late | 79.5 / 76.6 | 76.4 / 76.4 | 82.5 / 81.9 |

Best exit speed by bat speed: 60 mph 89.7, 70 100.3, 80 110.7, 90 121.0 (Statcast's hardest ever is 122.9, per batted_ball.gd).
Nathan's swings through the page's code: 99.9/29.4, 99.7/30.0, 100.3/29.3, 100.3/9.9, tee 87.7/32.9 (check-lab.js).
Open: an average hitter's middle fly ball is 30 ft shorter than Tin's, so home-run rate needs a look before this goes to a game.

## The top end, and no hard limits (2026-12-15, bb-1536, bb-q1253) - supersedes the exit speeds above
Owner: "i honestly don't want any hard coded limits. I'd prefer real physics ... the max ever recorded is ~123", and "it's like
6ft for every 1mph". The lab was about 6 mph low at the top: DROP (liveliness lost per mph of closing speed) came from Nathan's
swing cases, which assume a collision efficiency near 0.20. MLB's published maximums (mlb.com glossary, Squared-Up Rate) need 0.23.
DROP is now 0.00041 (was 0.00111), a least-squares FIT to the three maximums; 0.513 at 100 mph is unchanged.

| Swing / pitch (release) mph | MLB maximum | Lab |
|---|---|---|
| 75.6 / 98.8 | 113.4 | 113.4 |
| 78.6 / 98.4 | 117.4 | 116.8 |
| 67 / 77.2 | 98.7 | 99.8 |

Best exit speed on a 95 mph pitch: 60 94.7, 70 106.3, 75 112.1, 80 117.9, 84 122.5, 90 129.4. So 122.9, the hardest ever, takes
about an 84 mph swing (held out of the fit, but no source opened for that swing's real bat speed).
Distance, 1.1 in under: 60 mph 343 ft, 70 399, 80 453, 85 478: 5.4 ft and 1.13 mph of exit speed per mph of bat speed (owner's
figure: about 6 ft). An average hitter's middle fly ball is 399 ft against Tin League's 406 (was 376).
Cost of the fit: Nathan's swings now read high on exit speed (104.7 / 103.0 / 105.2 / 105.3 against 100-101; tee 86.5 against
88.4). Launch still agrees (29.1 / 29.7 / 29.0 / 10.0 / 32.9 against 29.6 / 30.3 / 29-30 / 12 / 33.3). The two sources disagree
about efficiency; MLB's is measured on the field, so the lab follows it. Barrel curve: within 0.8 mph of the study from 4 to 9 in
off the tip, 2.2 high at 3 in (fit-barrel.py, pitch speed assumed).

Limits removed from Physics only (Tin League and Count keep theirs, because that is how they play): bat-tilt range, widest spray
75 deg, timing-slide cap, foul-tip cutoff (a thin touch now goes back past the catcher by itself: launch beyond 90 deg either way),
the pull rule's stop at 30 deg (now one smooth curve through the same three points), slider ends (bat 20 to 120 mph).
Kept: friction, the end of the bat, liveliness not below zero, rulebook sizes; and the 90 ms swing-and-miss window, which is a game rule.
Still not verified: spin on flat swings and topped balls, pull exit speeds.

## What the human body allows (2026-12-15, bb-1537) - read through search summaries, open the pages before building on them
Bat speed, mph: 11-12 years 40-52, 13-14 46-62, high school varsity 60-70, college 65-75, MLB 66-78 (Blast Motion,
blastmotion.com/blog/what-is-bat-speed-in-baseball). The lab starts at 46 / 54 / 65 / 70. MLB average 71.5 in 2024; Stanton 80.6, the
only average over 80 (mlb.com, every team's leader in average bat speed); one of his home runs came on an 85.1 mph swing (mlb.com,
bat speed leaders for 2024). Not found: the fastest single swing ever. Other youth charts differ by 5 to 10 mph.
