# SHEET 19 - the Count: the oval and the bat lean the way a real bat does (P1)

Rev 2 (2026-12-15): sheet review 1 (`artifacts/SHEET-19/sheet-review-1.md`, Codex) applied in full. Base: the commit that published SHEET-18. Built by Codex (owner bb-1564: "You can still use codex"). Line numbers are of that page and only show where things were found.

For: builder.

**Owner:**
- "Is the bat shown at the angle of was swing at? The oval should be at the same angle" (2026-12-15).
- bb-1556: "A. I'm not worried about the animation". A = the real lean for the oval, the review bat and the judged contact; the upswing angle keeps setting the launch. The hitter's animated bat is NOT touched.
- bb-1543: "The tilt comes from pitch location and the players swing tilt". SHEET-16 built that tilt from the upswing (attack) angle, which is the wrong one of the swing's two angles.
- bb-1536/1537: no hard-coded limits. bb-1541: "No need to test it. I'll test it by playing."

## What it does
1. **Two angles, two jobs.** The attack angle (`BattedBall.attack_for`, 9 deg at the middle) is the way the barrel MOVES: launch angle and spin amount, unchanged. The bat's lean (Tin's `BattedBall.vba_for`) is how far the barrel
   hangs below the hands: it turns the oval, the timing slide, the read of the ball, and the spin axis.
2. **The lean at a pitch** = -32.2 (`Launch.VBA_LEAGUE`, the league average, MLB 2019-2022) + adapt x (3.5 x `zone_y` + 1.5 x `x / Field.PLATE_HALF`). `zone_y` is the crossing's, from the swing's OWN zone, up positive; `x` is signed, inside negative for the page's right-handed
   batter; `adapt = lerp(0.4, 1.2, clamp(contact, 0, 1))`, 0.8 at contact 0.5, the one `attack_for` already works out. Middle -32.2, low inside -36.2, high outside -28.2.
   `HitOval.tilted` takes this signed lean as it is and `TILT_SIGN` goes (it has one reader); `read` already undoes the turn and `slid` applies it, so neither changes.
3. Tin's clamp (-42 to -23) is not ported: 2.8 deg per half zone never reaches it within the bat's reach, and bb-1536 wants no caps.
4. The spin axis uses the same lean as the oval, in place of the flat league average: `bat_tilt` = lean x `-Field.batter_side(bats)` (`Spin.tilt_by_bat` negates it inside; leave that). The attack angle stays in the launch and spin-rate laws.
5. The debug view's last line reads `Bat lean 32.2°, upswing 9.0°`: the lean without its sign, the upswing with a minus when negative, one decimal each, from the judged swing; before a tap, the middle of the zone's.
6. The review bat, every ring (the green "Sweet core" ring stays, bb-1561) and the dashed ring follow by themselves: they read the judged shape. No second copy of the angle.
7. **Result wording** (bb-1557: "caught on the fly" is not real terminology. "Lined out to (position)" or something like that is better). One table spells the nine codes out: P pitcher, C catcher, 1B first base, 2B second base, 3B third base, SS shortstop, LF left field, CF center field, RF right field.
   - Caught: `line_drive` and `ground_ball` read `Lined out to <position>`, `fly_ball` `Flied out to`, `popup` `Popped out to`.
   - Any uncaught out at first: `Grounded out to <position>`. The position is `play.fielder` (who fielded it); when that is empty, the last thrower to first. Unassisted: `Grounded out to <position>, unassisted`, from `play.fielder`.
   - No position known: `a fielder`. An out on an extra base keeps `Out: <out_how>`. `error` keeps `Play not decided`.
8. **Throws fly** (bb-1558: "Throwing needs to be updated. It just rolls along the ground right now"). Cause: `_place_ball` puts a held ball at the fielder's feet and lerps a throw along the ground.
   - A held or carried ball is at hand height `H` = 5.2 ft (`RELEASE_H_FT`, `E:/dev/baseball-game-tin/scripts/game/relay.gd:24`) x the level's player scale, in meters. A throw is at `H + Flight.G x T^2 x f x (1 - f) / 2`: T = `arrive_t - release_t`, f = the share of it flown, clamped 0 to 1. That is gravity alone for the time the game already gives
     the throw: no arc number, no cap (bb-1537).
   - **Where:** in `sample(t)` of `record` (tl-play section), from what `snapshot` stored about the holder and the throw. Only the ball's y is replaced, and only while the sample's own frame is held, carried or thrown. `Play` and its `ball_pos` do not change, so no ruling, pickup, bounce or time can. A free ball's sample keeps exactly today's value, also in
     the last one before a pickup (the lerp must not mix in a raised end).
   - **The scale:** one function `playerScale(level) = level.pitcherH / 1.84`, read by the fielders' mesh scaling and by `playField`, which hands it to `PlayCount.simulate` and on to `record`. A direct caller that gives none gets 1.
   - The ball's overlay marker uses the sampled height; the ground dot (shadow) stays on the ground under it.

## Measured
Source: `E:/dev/baseball-game-tin/scripts/game/batted_ball.gd:1032-1040, 1083-1095`; `E:/dev/baseball-game-tin/docs/library/at-bat/swing-shape-and-the-hole.md:22-23`.
How much a tap 1 in to the side moves the bat off the ball, across the bat (sine of the angle): middle 0.16 in today, 0.53 in after. Both before the Tap miss slider.

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `BattedBall` | Tin's batted_ball.gd | `vba_for` and its two constants; the adaptation it shares with `attack_for` worked out once | same file in Tin | any lean, location, contact rating |
| index.html `HitOval.tilted` | turns the oval | takes the signed lean as it is, negative = barrel low; `TILT_SIGN` goes | one home for the turn | any lean |
| index.html `Contact.resolve`, `in_play_state` | judges a swing | works the lean out once; the oval and the spin axis read it; the result carries it | one place both angles are known | every pitch, zone, batter side |
| index.html `drawHitOval` | the debug view | reads the judged lean; the corner line | reads the judge, keeps no copy | every phase |
| index.html `record`, `snapshot`, `sample` (tl-play) | turn a simulated play into samples to draw | the held height and the throw's height | the one place the drawn ball is read; `Play` stays the ported game | every throw, carry and level |
| index.html `playField` and one `playerScale(level)` | the level's park for the play | the player scale | the page's one hand-over of level facts to the play | every level |
| index.html `playText`, `CATCH_NAMES` (:7373-7391) | words a play | the new words and the one table of position names | the one place a play is worded | every position and ball type |
| physics-check.mjs, forgive-proof.mjs, play-check.mjs, shoot.mjs | checks | expected lean typed from item 2, never read from TL | existing rows | - |

## Must prove
| id | P | Row | Wrong version |
|---|---|---|---|
| L1 | P1 | `physics-check` O15: at the middle and four corners the launch stays 9.0, 14.6, 9.8, 8.2, 3.4 deg on square contact, and the oval's lean is -32.2, -36.2, -33.8, -30.6, -28.2 | the attack angle still turns the oval; the lean launches the ball |
| L2 | P1 | O18: 20 ms late on a low inside ball slides the oval 0.090649 m out and 0.066345 m down | the attack angle; the barrel's end high |
| L3 | P2 | O19: in Youth's zone a ball high outside leans -28.2 | TL's zone |
| L4 | P2 | O20: the spin vector equals an independent turn of the untilted one by the signed lean, for R and L batters (Codex: +9.05 / -9.05 deg on its low-inside case, +8.05 / -8.05 before); the spin rate is checked on its own | the flat value; the sign not mirrored for L |
| L5 | P2 | O16: at contact 0 and 1 the lean low inside is -34.2 and -38.2 | a fixed adaptation |
| L6 | P1 | `forgive` T9 and `oval`: the bat and ring points actually drawn on the canvas lie on a line at the typed lean, and the corner line's drawn text is item 5's. Never compare the judged shape with itself (the `oval` spec in `shoot.mjs` does today) | the old label; the rings drawn at the attack angle |
| W1 | P2 | `playText` for every ball type caught, every position code, both groundouts, an unknown position, an extra-base out and an error gives item 7's strings. At 390 CSS px wide the longest is drawn in full, on one line or wrapped between words, over nothing else | `ground_ball` left on the old words |
| F1 | P1 | `play-check`: `argPage()` is wired into both of its page reads. PL-63's launch through `PlayCount.simulate` on Youth and 13U: the sampled ball is at hand height (1.292087 / 1.404068 m) at release, at arrival and while held or carried; halfway it is 1.027536 / 1.663432 m above that; at a quarter, 3/4 of the halfway rise. The sample just before the pickup is the free ball's own, unraised. Events, times, x and z equal the before-run's for the same launch | the ball on the ground; the arc from a typed share of the distance; the height put in `ball_pos` |
| F2 | P2 | `hit` takes a picture of a 13U throw at its halfway point, the ball above its visible ground dot | - |
Fixtures that a steeper bat moves: `stats-check` S1 may change (use 4.6, 4.4 and 3.6 in for whiff, tip and foul back; check them, they are Codex's numbers); `shoot.mjs`'s seven-inch taper tap goes ALONG the bat; bat-relative aims are rebuilt from the typed lean. Every other row that a steeper bat changes is re-derived from the typed values and listed in the report with its old and new number.

## Runs
- **The builder runs only the node checks**, plain `node <file>` one at a time, before and after, logs in `build-19/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). Never start Chrome, `shoot.mjs` or a server: the orchestrator runs the browser specs (`oval`, `test`, `forgive`, `hit`, `follow`, `swing`, `check`) after the build, and their failures come back as one fix round.
- Each P1 row's wrong version is run on a scratch copy of the page in `build-19/` (the node checks take a page path: `argPage` in `tl-blocks.mjs`) and its failing line goes in the report. Rows that need a browser (L6, F2, W1's width) are written, and marked NOT RUN; the orchestrator runs their wrong versions too.

## Fence
`index.html`, `physics-check.mjs`, `play-check.mjs`, `forgive-proof.mjs`, `shoot.mjs`, `stats-check.mjs` (S1 and T6 fixtures), `contact-probe.mjs` only if a name it reads moves, one line in `NOTES-tests.md`, and `build-19/`. No git command that writes. No file outside this folder is changed. `cmu-swing`, `BAT_TILT_DEG`, the hitter's pose and `SHEET-19.md` do not change. Keep each file's line endings (LF). US spelling.

## Stop and report
An exit speed, launch angle, spray or timing window that changes on square contact (the flight does change: the spin axis is new); a play's outs, safe calls or times that change FOR THE SAME LAUNCH STATE; any choice this sheet leaves open.

## Report
Return: what changed per file, each row with its numbers, each wrong version with the row it failed, every re-derived number (old, new, why), and what was not run.
