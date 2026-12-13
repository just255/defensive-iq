# Job sheet: interactive demo of a daily "baseball IQ" batting game

You are building ONE self-contained file: `E:/dev/defensive-iq/working/daily-iq-demo/index.html`
(HTML + CSS + JS inline, no external libraries, no network requests, no build step). Write nothing outside
`E:/dev/defensive-iq/working/daily-iq-demo/`. Do not run git. Use US English everywhere (color, center, behavior).

## What it is

A playable demo the owner will open in Chrome on a desktop and on an Android phone. It shows how a daily baseball
IQ game plays when the player is the BATTER. It is inspired by the *structure* of a daily football read game (a
small fixed set of plays a day, the same for everyone, a points grade split into parts, odds for every option, a
replay that explains the right answer). **Do not copy that game's look, name, logo, colors or wording** - give this
its own look: a night ballpark / scoreboard feel (deep navy and field green, warm scoreboard amber accents, clean
sans-serif). Title on screen: **"Count"** with the subtitle "the daily at-bat IQ game".

The game teaches DECISIONS, not reflexes. The player is 13 years old; copy must be plain and short.

## The day's structure

- Header: game title, "Demo day · No. 1", today's date, and a small player card for the user's created player:
  nickname "R. Rook", position "RF", number 7 (hardcoded for the demo).
- A day = **3 at-bats** (label: "the real game would have 5"). Each at-bat is played **pitch by pitch** until it ends
  (walk, strikeout, ball in play, hit by pitch is NOT needed).
- Everything is driven by a **seeded random number generator** (seed = the date string, e.g. `2026-12-13`), so the
  same day gives the same pitches to everyone. A small "Replay today" button restarts with the same seed.
- The 3 at-bats are three different scripted SITUATIONS (fixed start state, then the seeded pitcher takes over):
  1. 1st inning, nobody on, 0 outs, 0-0, score 0-0. (Lesson: get a good pitch to hit; be aggressive early in counts.)
  2. 4th inning, runner on 3rd, 1 out, 0-0, down 2-1. (Lesson: a fly ball or a ground ball to the right side scores
     him - "lift" swing; don't chase a low pitch with 2 strikes.)
  3. 6th inning (last inning), runners on 1st and 2nd, 2 outs, count starts 0-0, tied 3-3. (Lesson: with 2 strikes,
     protect; take close balls when ahead in the count.)

## One pitch, in three beats

**Beat 1 - Read (before the pitch).**
- A scoreboard strip: inning, score, outs (lights), runners (a small diamond with lit bases), balls and strikes
  (lights).
- A **scouting card** for this pitcher: his pitch mix FOR THE CURRENT COUNT as bars with percentages, from a table
  by count (fastball / changeup / curveball). Example shape: 0-0 FB 65 CH 20 CB 15; 2-0 and 3-1 FB 80+;
  0-2 and 1-2 more breaking balls. Also one line of his location habit ("Works away with the fastball").
- The player picks a **plan** with two rows of chips (one required pick each, defaults preselected):
  - **Sit on:** Fastball / Off-speed / Anything
  - **Look:** Inner half / Outer half / Whole zone
  - A third row, **Goal**, appears only when the situation calls for it: "Lift it" (runner on 3rd, < 2 outs),
    "Protect" (2 strikes). These are optional toggles.
- A big "Pitch" button (Space on a keyboard) starts the pitch.

**Beat 2 - The pitch (live).**
- A **catcher's-eye view** canvas: the pitcher's release point at the top center, the ball travels toward the viewer
  and grows, and the strike zone is drawn as a box with a 3x3 grid. Flight time about **0.45 to 0.6 seconds**
  depending on pitch type (fastball fastest). Breaking balls visibly curve late; changeups look like a fastball and
  arrive later.
- The player taps **Swing** (or presses Space) during the flight, or does nothing to **take** the pitch.
- On a swing, the action **pauses** and the player picks the swing type (keys 1-4): **Normal / Protect / Lift /
  Bunt**. Then it resolves. The timing is the moment they tapped Swing, measured against the ideal contact moment.
- The seeded pitcher chooses pitch type from the count table and a target location with a seeded miss (some pitches
  are clearly balls, some on the edges, some over the middle).

**Beat 3 - Result.**
- Ball / called strike / swinging strike / foul / ball in play. In play gives one of: out (ground ball, fly ball,
  line drive), sac fly, productive ground out (runner moves or scores), single, double, home run.
- The odds of each outcome come from a simple model: chance of contact and quality of contact go up when the pitch
  is in the zone, in the half the player looked at, the pitch type they sat on, with good timing and a fitting swing
  type; Protect trades power for contact; Lift raises fly balls; Bunt is mostly a sacrifice. Keep the model in one
  clearly marked block of constants at the top of the script so it is easy to tune.
- A short feedback line after each pitch ("Good take - that curve dropped below the zone").
- Runners advance correctly on walks and hits (keep it simple but never wrong: a walk forces only forced runners).

## After each at-bat: the grade card (out of 200)

| Part | Points | Rewards |
|---|---|---|
| Plan | 60 | the right plan for the situation and count, averaged over the at-bat's pitches |
| Swing decision | 60 | swinging at strikes, taking balls |
| Swing type | 30 | the swing type that fits the plan and count |
| Timing | 20 | how close the swing was to the ideal moment |
| Result | 30 | a productive result; a smart out still gets partial credit |

Show it as five bars with numbers, a one-line verdict ("Smart at-bat", "You chased"), and three expandable sections:
- **Why?** - a coach's short breakdown of the at-bat, pitch by pitch.
- **Every choice on the big pitch** - for the at-bat's deciding pitch, a small table of each option (take, normal,
  protect, lift, bunt) with the chance of getting on base, of the run scoring when there is a runner in scoring
  position, and of making an out, from the same model.
- **Pitch chart** - the strike zone with every pitch of the at-bat plotted and numbered, colored by type, with the
  player's "Look" half shaded.

## End of the day

- Total points out of 600, and a day result named after a hit: **Home run** (540+), **Double** (420+),
  **Single** (300+), else **Strikeout**. Coins earned (= total / 10) and a streak counter, both kept in
  `localStorage`.
- A **"Compare at RF"** panel: a mock leaderboard of 8 made-up nicknames with scores, the user's row highlighted,
  and a note "Demo data".
- A visible footer note: **"Demo. Odds come from a placeholder model, not real data."**

## Constraints

- Mobile-first: everything must fit and be tappable at **390 x 844** (phone portrait) and look good at
  **1280 x 900** desktop. Buttons at least 44 px tall. No horizontal scrolling.
- Keyboard on desktop: Space = Pitch / Swing / Next, 1-4 = swing type.
- No console errors. Use `requestAnimationFrame` for the pitch animation.
- Keep the code organized: one section for the seeded RNG, one for the situation data and count tables, one for the
  outcome model, one for game state, one for rendering, one for input. No duplicated logic.

## Before you finish, check

1. Open the file mentally from top to bottom: every function you call exists; no undefined ids.
2. Play through all three at-bats by tracing the code paths: a walk, a strikeout, a ball in play and a sac fly all
   end the at-bat correctly and update runners, outs and score.
3. The grade totals can reach 200 per at-bat and never go below 0 or above 200.

## Report

Reply with: the file path, its size, a 5-10 line summary of what you built, any spec item you could not do (and
why), and anything in this sheet that was ambiguous and how you resolved it.
