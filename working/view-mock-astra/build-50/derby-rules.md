# Home Run Derby (bb-1629, rules settled 2026-12-16; build after the five pitchers, bb-q1331)
- Under Swing Away, with the new sub-menu (the strategy group is called Inside Baseball, bb-1636).
- 10 outs: a swing that is not a homer is an out; taking a pitch is free. The score is feet of homers.
- Fire: about 10 homers in a row lights the ball (the owner: "not 3. maybe 10 in a row ... we'll see how common each is
  before we commit to it": count his streaks in play first, keep the number one constant); it stays lit until the streak ends. A lit ball leaves
  the bat faster, so it carries farther (the owner's idea, derby only; other modes keep real physics). It replaces the
  gold ball and the streak multipliers first proposed.
- Effects: flames and a trail, camera shake on contact, sparks and a flash over the wall, bigger with the streak.
- The end board: total feet, homers, longest, best streak; records saved on the phone.

## Built as v51 (2026-12-16, not published yet)
- How common streaks are, 150 simulated swings each, tap misses drawn at random around the best spot (about 1.5 in under the ball): a very sharp
  player (0.8 in, 8 ms) homers on 71% and ran 19 in a row, two streaks of 10; a good one (1.6 in, 16 ms) 48%, longest 6; a loose one
  (2.6 in, 26 ms) 26%, longest 3. So 10 in a row is a mark only a very good round reaches (`shoot.mjs derby` prints these).
- Calls made while building, for the owner's veto: a coach tosses about 68 mph down the middle; every swing is the power swing (with the
  normal one a centered ball died at 392 ft); the strongest hitter bats first, and any of the nine can be sent up from his card;
  the next pitch comes by itself after 1.5 s; a lit ball leaves 6% faster; `?streak=9` starts near the fire and sets no record.
- 2026-12-17: the camera watches the ball in the derby (it used to look at the grass under it, so a high homer left the frame), a homer flies on past
  the wall to the seats, the fire is bigger in flight, and sparks scatter as it clears the wall.

## Changed in v52 (2026-12-17, bb-1652)
- D1: every pitch is a four-seam fastball down the middle, spread evenly over a 1 in circle around the zone's center (`GROOVE_IN`), 60-75 mph.
  It used to be about 4 in off each way. How common streaks are now, 150 swings each, same tap misses as above (`shoot.mjs derby` prints these):
  a perfect tap (0 in, 0 ms) homers on 100% and ran 150 in a row; a sharp one (0.8 in, 8 ms) 81%, longest 50, the ball lit 5 times; a good one
  (1.6 in, 16 ms) 49%, longest 11, lit 2 times; a loose one (2.6 in, 26 ms) 25%, longest 3, never lit.
- D2: the climbing camera is for a homer only. A ball that is not a homer gets the plain follow, looking at the grass under the ball.
- D3: a round shows an out only to its first touch: the first 1/60 s where a fielder holds the ball or it stops falling (`Derby.firstTouch`). A ball off
  the wall goes on to the ground. "Out, fly ball, N feet" now says where it came down or was caught, which is what the player just saw.
- D4: when the round's card is up (`derbyMode.finished`) nothing of the last swing shows over or around it: no overlay, no strike zone, no ball,
  no legend or aim readout. The camera pill, the result panel and the record strip stay. The button says "Play again" (was "Swing again").

## Added in v53 (2026-12-17, bb-q1350): the leaderboard
- The card that ends a round says where it ranks, with the man ahead and the man behind, and its button opens the full board. The record under the field
  opens it too, between pitches. No pitch comes while it is open.
- It ranks by feet, then homers, then the longest homer. Men equal on all three share a place, and the next place skips.
- He has one row: his best round. His ten best finished rounds are kept on the phone (`count-derby-rounds`), apart from the records of version 51
  (`count-derby`); when that older record is higher, it is his row, with dashes for the homers and the longest, which are not known for that round.
- A `?streak=` round gets its place on the card and is never saved.
- The computer players' rounds are really played, ten each, in this page with its own pitches, bats and park (`node shoot.mjs rivals`); the best one counts.
  A man bats with his own power. His contact and timing ratings say only how far off he taps: the misses of a good player (1.6 in, 16 ms) times the game's
  own law for his rating over its value at 50. The taps are drawn from seed 1001 plus his place in `leaderboard/people.json`, so a run gives the same scores again.
- Nobody edits their scores. A rating is set before a run and never changed after seeing one.
