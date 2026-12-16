# SHEET 19 - the Count: the oval and the bat lean the way a real bat does (P1)

**NOT READY: sheet review 1 (Codex) FAILED it; apply `artifacts/SHEET-19/sheet-review-1.md` first.** Rev 1 (2026-12-15). Base: the commit that published SHEET-18. Built by Codex (owner bb-1564: "You can still use codex"). Line numbers are of that page and only show where things were found.

For: builder.

**Owner:**
- "Is the bat shown at the angle of was swing at? The oval should be at the same angle" (2026-12-15).
- bb-1556: "A. I'm not worried about the animation". A = the real lean for the oval, the review bat and the judged contact; the upswing angle keeps setting the launch. The hitter's animated bat is NOT touched.
- bb-1543: "The tilt comes from pitch location and the players swing tilt". SHEET-16 built that tilt from the upswing (attack) angle, which is the wrong one of the swing's two angles.
- bb-1536/1537: no hard-coded limits. bb-1541: "No need to test it. I'll test it by playing."

## What it does
1. **Two angles, two jobs.** The attack angle (`BattedBall.attack_for`, 9 deg at the middle) is the way the barrel MOVES: launch angle and spin amount, unchanged. The bat's lean (Tin's `BattedBall.vba_for`) is how far the barrel
   hangs below the hands: it turns the oval, the timing slide, the read of the ball, and the spin axis.
2. **The lean at a pitch** = -32.2 (`Launch.VBA_LEAGUE`, the league average, MLB 2019-2022) + 0.8 x (3.5 x height in half zones, up positive + 1.5 x distance outside in half plates); 0.8 is the hitter's adaptation at contact 0.5, the one
   `attack_for` already works out. Middle -32.2, low inside -36.2, high outside -28.2. The height uses the swing's OWN zone and the crossing, as `attack_for` does.
3. Tin's clamp (-42 to -23) is not ported: 2.8 deg per half zone never reaches it within the bat's reach, and bb-1536 wants no caps.
4. The spin axis uses the same lean as the oval, in place of the flat league average: one lean per swing.
5. The debug view's last line reads `Bat lean 32.2°, upswing 9.0°`, from the judged swing; while waiting, the middle of the zone's.
6. The review bat, every ring (the green "Sweet core" ring stays, bb-1561) and the dashed ring follow by themselves: they read the judged shape. No second copy of the angle.
7. **Result wording** (bb-1557: "caught on the fly" is not real terminology. "Lined out to (position)" or something like that is better). Positions come from `play.fielder`, the short name the page has today. A caught ball reads `Lined out to shortstop`, `Flied out to center field`, `Popped out to second base`; a ball launched
   under 10 deg and caught in the air is `Lined out to` too. Groundouts match: `Grounded out to shortstop`, and `Grounded out to first base, unassisted`. Positions are spelled out, from one table. Today's words: `CATCH_NAMES` and `playText` in index.html; no spec reads them (grep, 2026-12-15).
8. **Throws fly** (bb-1558: "Throwing needs to be updated. It just rolls along the ground right now"). Cause: `_place_ball` in `Play` lerps the ball from the fielder's feet to the bag on the ground, and puts a held ball at his feet. Now a held ball is at hand height, 5.2 ft
   above the ground (the original game's `RELEASE_H_FT`, `E:/dev/baseball-game-tin/scripts/game/relay.gd:24`), and a throw goes hand to hand with height `5.2 ft + g T^2 f (1 - f) / 2`: T = the throw's own flight time (`arrive_t - release_t`), f = the share of it flown.
   That is gravity alone for the time the game already gives the throw, so no arc number and no cap is typed (bb-1537). When the throw leaves, when it arrives, and every out or safe call stay as they are. A carry stays in the hand.
   The drawn fielders are scaled by level (`player.scale.setScalar(L.pitcherH/1.84)`), so the hand height takes the same scale: the 5.2 ft is for a 1.84 m player.

## Measured
Source: `E:/dev/baseball-game-tin/scripts/game/batted_ball.gd:1032-1040, 1083-1095`; `E:/dev/baseball-game-tin/docs/library/at-bat/swing-shape-and-the-hole.md:22-23`.
How much a tap 1 in to the side moves the bat off the ball, across the bat (sine of the angle): middle 0.16 in today, 0.53 in after. Both before the Tap miss slider.

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `BattedBall` | Tin's batted_ball.gd | `vba_for` and its two constants; the adaptation it shares with `attack_for` worked out once | same file in Tin | any lean, location, contact rating |
| index.html `HitOval.tilted` | turns the oval | takes the lean as it is, negative = barrel low; `TILT_SIGN` goes if nothing else reads it | one home for the turn | any lean |
| index.html `Contact.resolve`, `in_play_state` | judges a swing | works the lean out once; the oval and the spin axis read it; the result carries it | one place both angles are known | every pitch, zone, batter side |
| index.html `drawHitOval` | the debug view | reads the judged lean; the corner line | reads the judge, keeps no copy | every phase |
| index.html `Play._place_ball` (:4051) | puts the ball where the play has it | the held height and the throw's height | the one place a held or thrown ball is placed | every throw, carry and level |
| index.html `playText`, `CATCH_NAMES` (:7373-7391) | words a play | the new words and the one table of position names | the one place a play is worded | every position and ball type |
| physics-check.mjs, forgive-proof.mjs, play-check.mjs, shoot.mjs | checks | expected lean typed from item 2, never read from TL | existing rows | - |

## Must prove
| id | P | Row | Wrong version |
|---|---|---|---|
| L1 | P1 | `physics-check` O15: at the middle and four corners the launch stays 9.0, 14.6, 9.8, 8.2, 3.4 deg on square contact, and the oval's lean is -32.2, -36.2, -33.8, -30.6, -28.2 | the attack angle still turns the oval; the lean launches the ball |
| L2 | P1 | O18: 20 ms late on a low inside ball slides the oval 0.090649 m out and 0.066345 m down | the attack angle; the barrel's end high |
| L3 | P2 | O19: in Youth's zone a ball high outside leans -28.2 | TL's zone |
| L4 | P2 | O20: the spin axis reads the pitch's lean, not the flat -32.2 | the flat value |
| L5 | P2 | O16: at contact 0 and 1 the lean low inside is -34.2 and -38.2 | a fixed adaptation |
| L6 | P1 | `forgive` T9 and `oval` rows pass with the bat and rings drawn at the typed lean, and the corner line shows both angles | the old label |
| W1 | P2 | `playText` for each ball type caught, and both groundouts, gives item 7's words; the longest one fits the result line at 390 px wide | `ground_ball` left on the old words |
| F1 | P1 | `play-check`: halfway through a 0.743 s throw the ball is 0.68 m above the hands' height; at release and arrival it is at hand height; a held ball is at hand height; the play's outs, safe calls and times equal the before-run's | the ball on the ground; the arc from a typed share of the distance |
| F2 | P2 | a picture of a shortstop's throw to first in mid-flight, the ball above its shadow | - |
Every other row that a steeper bat changes is re-derived from the typed values and listed in the report with its old and new number.

## Runs
- **The builder runs only the node checks**, plain `node <file>` one at a time, before and after, logs in `build-19/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). Never start Chrome, `shoot.mjs` or a server: the orchestrator runs the browser specs (`oval`, `test`, `forgive`, `hit`, `follow`, `swing`) after the build, and their failures come back as one fix round.
- Each P1 row's wrong version is run on a scratch copy of the page in `build-19/` (the node checks take a page path: `argPage` in `tl-blocks.mjs`) and its failing line goes in the report. Rows that need a browser (L6, F2, W1's width) are written, and marked NOT RUN.

## Fence
`index.html`, `physics-check.mjs`, `play-check.mjs`, `forgive-proof.mjs`, `shoot.mjs`, `stats-check.mjs` only if a field it reads moves, `contact-probe.mjs` only if a name it reads moves, one line in `NOTES-tests.md`, and `build-19/`. No git command that writes. No file outside this folder is changed. `cmu-swing`, `BAT_TILT_DEG`, the hitter's pose and `SHEET-19.md` do not change. Keep each file's line endings (LF). US spelling.

## Stop and report
An exit speed, spray or timing window that changes on square contact; a play's outs, safe calls or times that change; any choice this sheet leaves open.

## Report
Return: what changed per file, each row with its numbers, each wrong version with the row it failed, every re-derived number (old, new, why), and what was not run.
