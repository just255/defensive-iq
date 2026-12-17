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
