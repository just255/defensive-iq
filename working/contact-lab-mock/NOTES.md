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
