// ---- The releases ----
// Every version's build number, date, title and lines, newest first: the one list the splash and What's New both read, words only. A line is
// [New | Changed | Fixed, the words]. The splash says those same words, four lines at most. An entry with more lines, or longer ones, gives the
// splash its own in `splash`. A new version gets its entry here, or news-check.mjs fails. Versions before the last one here have no notes, and What's New says so.
const RELEASES = [
  { build: 76, date: '2026-12-28', title: 'Watch every play',
    lines: [
      ['New', 'The plays between your at-bats have small animated players. They pitch, swing, run, catch and throw in real time'],
      ['New', 'Fielders show their positions. Whoever has the ball, the runners and the batter show their names'],
      ['Changed', 'Plays take about as long as real ones. You can still skip a play, or skip to your at-bat'],
    ] },
  { build: 75, date: '2026-12-28', title: 'The parks, rebuilt',
    lines: [
      ['New', 'All four parks are rebuilt with far more detail. The new ones have dugouts, streets and parking lots'],
      ['New', 'Umpires and base coaches in Exhibition and the full game, and players in the dugouts of the new parks'],
      ['New', 'Real grass and dirt, and moodier light at night'],
      ['Changed', 'Create a park builds with all the new pieces. Your saved parks open with them'],
    ] },
  { build: 74, date: '2026-12-28', title: 'Three new parks',
    lines: [
      ['New', 'Three new parks to play in. Pick one in Settings'],
      ['New', 'Create a park: choose stands, roofs, lights and colors, then play in it'],
      ['New', 'The scoreboard in the new parks shows the real score of your full game'],
      ['Changed', 'Work the Count says if a pitch was in your square, or how far off its edge'],
    ] },
  { build: 73, date: '2026-12-27', title: 'Beyond the zone',
    lines: [
      ['New', 'Work the Count has squares around the strike zone. Guess a pitch off the plate and you can still hit it'],
      ['New', 'Pick more squares to cover more of the plate. Hits get softer and Location pays less'],
      ['New', 'Your player’s card is on Pick a day. Tap it to see his stats'],
      ['Changed', 'Work the Count always uses New hitting. If you played it on Standard, it is harder now. Swing Away and Derby keep your choice'],
    ] },
  { build: 72, date: '2026-12-26', title: 'Smooth after contact',
    lines: [
      ['Fixed', 'The picture no longer freezes for a moment while the camera follows your hit'],
    ] },
  { build: 71, date: '2026-12-26', title: 'The view from above',
    lines: [
      ['New', 'Watch the game between your at-bats. Each play is shown on a picture of the park from above'],
      ['New', 'Press the picture to skip a play. “Skip to my at-bat” is still there'],
      ['New', 'Press the list of plays to see the whole game so far'],
      ['Fixed', 'Held sideways, you no longer have to scroll to “Step into the box” in a full game'],
    ] },
  { build: 70, date: '2026-12-26', title: 'In the clutch',
    lines: [
      ['New', 'All seven days are on one board. Pick a day, see how it went, and play it again'],
      ['New', 'Clutch points, on top of your day score. A hit that ties the game or puts you ahead earns them, and the later the better'],
      ['Fixed', 'Two open tabs no longer erase each other’s results'],
    ] },
  { build: 69, date: '2026-12-26', title: 'Nine innings',
    lines: [
      ['New', 'Play a full nine-inning game in Work the Count, with seven days to pick from'],
      ['New', 'You bat ninth for the Herons and see the rest of the game go by'],
      ['New', 'At the end you get a day score and see how each at-bat changed the game'],
      ['New', '“Leave game” is in Settings now. A full game is kept, and you can go on later'],
    ] },
  { build: 68, date: '2026-12-26', title: 'No two swings alike',
    lines: [
      ['Changed', 'With Hitting set to “New (testing)”, swings the game aims for you no longer all come out alike'],
      ['Changed', 'The better your contact rating and your timing, the more alike your hits come off the bat'],
    ] },
  { build: 67, date: '2026-12-26', title: 'Out of reach',
    lines: [
      ['Changed', 'You can’t reach every pitch now. More than 2 inches off the strike zone, contact gets weaker'],
      ['Changed', 'More than 6 inches off, it’s always a miss: “Swinging strike — out of reach”'],
      ['Changed', 'If you show the hitting ovals, the outer one ends where your reach ends'],
    ] },
  { build: 66, date: '2026-12-25', title: 'News on the scoreboard',
    lines: [
      ['New', 'After each update, a scoreboard shows you what changed'],
      ['New', 'See past updates in What’s New, on the main menu and in Settings'],
      ['Changed', 'Updates won’t interrupt your game. Tap Update when it’s over'],
      ['Fixed', 'With Hitting set to Standard, the bat in the replay now lines up with where the ball goes'],
    ] },
  { build: 65, date: '2026-12-24', title: 'Timing decides',
    splash: ['Your timing and the pitch’s spot decide where the ball goes', 'Aim is automatic now. To aim yourself, set Aim to “Where I tap” in Settings', 'Pick your Home Run Derby hitter and change his ratings', 'Pause a derby round with Step out', 'A new batter and new runners'],
    lines: [
      ['New', 'Pick your derby hitter and change his contact, timing and power'],
      ['New', 'Pause a derby round with Step out. Your round waits'],
      ['New', 'Results, player cards and the swing menu now show on the field'],
      ['New', 'A new batter and new runners'],
      ['Changed', 'Your timing and the pitch’s spot decide where the ball goes'],
      ['Changed', 'Aim is automatic now. To aim yourself, set Aim to “Where I tap” in Settings'],
    ] },
  { build: 64, date: '2026-12-18', title: 'No ring around the ball', lines: [['Fixed', 'The ring around the burning ball is gone']] },
  { build: 63, date: '2026-12-18', title: 'The first fire is back', lines: [['Changed', 'The derby’s burning ball looks as it did in 0.56.0']] },
  { build: 62, date: '2026-12-18', title: 'A steady fireball', lines: [['Fixed', 'The middle of the fireball holds steady']] },
  { build: 61, date: '2026-12-17', title: 'Softer flames', lines: [['Changed', 'The burning derby ball has its soft glow again'], ['Changed', 'Work the Count: no square picked means you call a ball']] },
  { build: 60, date: '2026-12-17', title: 'Power slider', lines: [['New', 'Change a hitter’s power on his card']] },
  { build: 59, date: '2026-12-17', title: 'Tap, or hold and release', lines: [['New', 'Pick Tap or Hold and release in Settings'], ['New', 'A hold is aimed for you'], ['New', 'A label names each swing']] },
  { build: 58, date: '2026-12-17', title: 'Hold for power', lines: [['New', 'Hold longer for more power'], ['New', 'A Settings sheet'], ['Changed', 'The derby’s smoke is a lighter gray']] },
  { build: 57, date: '2026-12-17', title: 'Fire and smoke redrawn', lines: [['Changed', 'Thicker, darker smoke in the derby'], ['Fixed', 'Your own score shows once on the leaderboard']] },
  { build: 56, date: '2026-12-17', title: 'Smoke before fire', lines: [['New', 'After four homers in a row, the pitch smokes'], ['Changed', 'Derby pitches come in at game speed']] },
  { build: 55, date: '2026-12-17', title: 'Fire at the bat', lines: [['Changed', 'Your fifth homer in a row lights the ball at the bat']] },
  { build: 54, date: '2026-12-17', title: 'Real scores', lines: [['New', 'Real players’ scores are on the derby leaderboard, in gold']] },
  { build: 53, date: '2026-12-17', title: 'The derby leaderboard', lines: [['New', 'A leaderboard for Home Run Derby'], ['New', 'Eleven computer players to beat'], ['New', 'Your ten best rounds stay on this device']] },
  { build: 52, date: '2026-12-17', title: 'Four derby fixes', lines: [['Changed', 'Every derby pitch is down the middle'], ['Changed', 'An out ends when the ball lands or is caught'], ['Fixed', 'Nothing shows behind the card that ends a round']] },
  { build: 51, date: '2026-12-17', title: 'Home Run Derby', lines: [['New', 'Home Run Derby, from Swing Away'], ['Fixed', 'The sweeper no longer stops the game']] },
  { build: 50, date: '2026-12-16', title: 'Five pitchers', lines: [['New', 'Five pitchers, each with his own pitches and plan']] },
  { build: 49, date: '2026-12-16', title: 'Nine hitters and their cards', lines: [['New', 'Nine hitters with baseball cards'], ['New', 'Your stats are saved']] },
];
// What the splash says of one of them.
const splashWords = ({ splash, lines }) => splash ?? lines.map(([, words]) => words);
