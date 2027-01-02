# The Count's page, one file per job

`index.html` is built from these files. Never edit it by hand: `page-check.mjs` fails, and publishing stops.

Build, from the folder above this one: `node build-page.mjs`. It writes `index.html` only when something changed.

## Where each job lives

`page.html` is the page's markup. A line `<!-- part: <path> -->` marks where a file goes, and those lines are the only list
of the parts, in the page's order. It holds no script or style code of its own. The build puts the page's version in the address
of every module it loads (`../geom/`, `../player/`), at `<!-- modules -->` in the import map: never type one there.

| Folder | What is in it |
|---|---|
| `main/` | The page's main script. The files are joined in `page.html`'s order and share one scope, so a file can use what an earlier one declares. |
| `blocks/` | Rules the node checks run without a browser. `swing-at-bats` turns the finished pitches in a daily game into replay entries, batter lines and spray dots. The plays from above are `play-timeline` (a result as a play: where everybody and the ball are, and when), `play-moment` (what it says at a moment), `motion` (how a man gets about), `play-hands` (which hand a man uses, and so whether he is drawn mirrored), `play-acts`, `play-tell` and `play-poses` (what each man does, and his joints), `play-places` (where he stands on the picture), `play-follow` (which part of the park is in view) and `play-labels` with `play-names` (whose name shows, and what it is). The `tl-*` files are ported from Tin League: never edit inside them. `tl-play` also has rules of the Count's own (the cutoff throws, the backup jobs, the runners' early reads and the rest listed at its top), so a new copy from Tin League would erase them. `game-words` puts Work the Count's full game into words, and `game-save` keeps it on the phone, where another tab may have saved since: it reads before it writes. `shared-save` does the same for the hitters' numbers and the derby's record, rounds and claimed rows: this page's change is made on what the phone has now. |
| `derby/` | Home Run Derby rules (`derby.js`), mode (`mode.js`), the hitter's card with its sliders and the nine names (`hitter-card.js`), the sheet it is on before a round and after Step out (`step-out.js`), result words (`words.js`), smoke and ignition (`fire.js`), flame (`flame.js`), trail of glows (`tail.js`), soft smoke points (`cloud.js`), and styles. |
| `styles/` | The styles, in order: a later file wins over an earlier one. |
| `data/` | The two motion clips, as base64 text. |
| `art/` | The markup holds the game’s logo (`logo.svg` inside `<g id="logo">`) and the blank player portrait (`blank-face.webp.b64` in a WebP data URL). |
| `../leaderboard/` | The leaderboard's rules, rounds, rivals, screens and styles. |
| `../player/` | The player's figures, `player.mjs`, and his screen, `screen.html` with its module `screen.mjs`. All three are built, from `../player/src/`: never edit them. |

In `main/`, by subject:

- What it loads and is set to: `imports`, `tuning`, `version` (the build number, and how people read it), `releases` (every version's notes), `opening-choices`.
- The park: `renderer`, `mesh-kit`, `field-frame`, `steelwork` and `light-towers` (the boxes and the lamp glow of the splash's scoreboard), `ground`, `night-sky`, `strike-zone`.
- The men and the ball: `player-lights`, `figure-kit`, `gloves-and-shoes`, `uniform`, `rig`, `pitcher`, `swing-clip`, `arm-reach`, `batter`, `fielders-and-runners`, `save-change`, `saved-player`, `player-figures`, `ball`.
  `swing-clip` also holds the size and tilt of the hidden skeleton's bat, and how far the top arm may reach.
  `player-figures` dresses the man at the plate and on the bases as his save says, in the figures `../player/` builds.
  `saved-player` holds the player and saves every change of him, `save-change` makes the new save; the rules of his name and number are in `../player/src/player-name.mjs`.
- The game: `elements`, `game-state`, `helpers`, `pitch-maker`, `device-store` (what the phone keeps), `kept-choice` (a choice from a list, kept there), `hitting-choice` (which hitting is in force, Standard or New), `aim-choice` (who aims a tap, the page or he), `best-moment` (when a swing at a pitch is best, and how far off it a tap is), `bat-turn` (how far a swing turns, so that its ball comes down where the timing and the pitch's place send it), `plate-reach` (how far off the plate a swing reaches: how weak a ball off it is hit, and where the New bat stops), `physics-adapter` (the page's side of the contact physics, with the reach of a tap and the sweet spot in it), `contact-words`, `advance`, `tap-time`, `timing-words`, `scoring`, `play`, `play-figures`, `play-words`, `finish-pitch`, `swing-aim` (where a swing is aimed, how far off the page's own aim is by his timing, and how much of a miss counts, in every mode), `taps`, `pitch-clock`, `new-game`, `pitch-loop`, `swing-scales`, `level`.
- What is drawn over the field, and the panels: `panels`, `result-card`, `homer-sign` (the call and distance at the wall, with `styles/homer-sign.css`), `drawing`, `review-bat` (wood and finish), `review-contact` (projected collision), `swing-marks`, `overlay-kit`, `review-tags` and `tag-placement`, `hit-oval` (the debug view of a swing: New's reach and sweet spot, or Standard's oval, cut where his reach off the plate ends), `hold-ring`, `overlay`, `update-button`.
- The cameras: `follow-camera`, `camera-controls`, `camera-fit`, `render`, `look-around`, `camera-views`.
- The park he picks: `park-choice` (the pick and his own parks, as the phone keeps them), `city-tries` (how often the page ended while the city round the park was being made: after two such endings in a row the phone keeps the park under the night sky until a new version), `park-scene` (loads it, for 10 seconds at most, and puts it on, only between pitches; until the first one stands every pitch waits; the splash holds it back), `skins-ahead` (paints, while the menu is open over a park, what other parks need and it does not), `park-loading` (the cover over the field until a park stands, what can be done when it cannot be had, and the line when another stays on), `park-board` (what its scoreboard says: the score over the count in a full game, else its name alone), `park-crowd` (its people live only while a ball is in play, and cheer a hit), `park-cameras` (how high Look around and the ball follow must be over it; while none stands, their own numbers), `park-setting` (the Park row in Settings, with the way to the builder), `open-builder` (the way to `park-builder.html`), `speed-test` (how fast this phone draws the three ready parks: a loop of its own that saves nothing, begun by `?speed=1` in the address; its sums and its text are `blocks/frame-times`, and `frame-steps` holds how long each step of one of its frames took). The parks themselves are built files, in `../park/`.
- Swing Away uses `swing-daily` for the counted game, `swing-screen` for the picker, preview and full game, and `swing-replay` for Watch it back, with `styles/swing-daily.css`. The replay and `plays-from-above` share `play-runner` to prepare, draw and advance each step on the same view and clock.
- The modes and screens: `work-the-count`, `full-game` (the full game being played; it alone saves it, by `blocks/game-save`), `full-game-screen` (its screens: the score over the count, the tag over the field while he picks, and the final screen, with `styles/full-game.css`), `plays-from-above` (the game going by between his at-bats, step by step, with `styles/plays-from-above.css`; `play-clock` is its clock, `play-cards` its cards, words and buttons, `game-so-far` its lists, `play-told` what a screen reader hears, and `park-from-above`, `play-view`, `play-figure` (the small men), `play-marks` (bags, ball, ways, names and tags) and `play-men` (the men of the sides card, and the two teams' colors) draw the picture, and an open `play-view` takes the park anew whenever another one comes on, without its upper deck or roof where that hides the play), `day-board` (the full game's days in the menu: a tab a day, the picked day with its pitcher, score and button, and the question before an unfinished day is lost, with `styles/day-board.css`), `lineup-at-the-plate`, `batting-options` (which swing and which hit he goes for), `player-cards`, `card-face` (a card's photo, number and name, shared with the derby's hitter), `menu` (its signs and pages, and the one step in the tab's history that a menu control takes), `player-screen` (My player in the menu: it opens the player's screen, `../player/screen.html`, in a frame over the menu, and takes its steps in the tab's history, so the phone's Back closes a box and then the screen; Done dresses the batter as he was saved, with `styles/my-player.css`), `player-host` (what the page gives that screen: his look, name and number, and the answer to a change), `player-plate` (the plate in the menu's corner: his name, number and face from the Pick a day picture, a blank face until it arrives), `look-saver` (saves his look while the screen is open), `settings` (Controls, the power ring and the sheet's step back, which "Leave game" waits for, with `styles/settings.css`), `hitting-setting` (the sheet's Hitting row), `aim-setting` (its Aim row).
- After an update: `seen-version` (who sees the splash, and the list of saved game data it goes by), `splash` and `splash-board` (the screen, and the scoreboard that stands alone on the field behind it under the night sky), `block-digits` (the number in the logo's letters), `whats-new` (the list of versions and its folds), `update-button` (a newer version waits: the button, its message and the bar after a derby round). Their looks are in `styles/news.css` and `styles/header.css`.
- Last: `controls` connects the buttons and keys, `open-page` starts it all.

## Adding a feature

1. Give it a file of its own: `main/<job>.js`, or a folder like `derby/` when it has rules, a screen and styles.
2. Add its marker line to `page.html`, after the files it uses.
3. Rules a node check should run without a browser go in a block of their own, as in `blocks/`: a `<script id="...">` in
   `page.html` with one marker in it. Add the block's id to `BLOCKS` in `../coverage.mjs`, or its functions are never counted.
4. `node build-page.mjs`, and look at it.
5. Write a happy-path test, in a `*-check.mjs` or a browser spec, and give the feature its row in `../NOTES-tests.md`.
6. Before publishing: give the new version its entry, first in `main/releases.js` (`news-check.mjs` fails without it), then `node version.mjs stamp`, which writes the number into `main/version.js` and builds. Then
   `node test-all.mjs <prefix>`: it runs every node check, and the browser specs your changes call for. Give a new file its
   row in `../spec-table.mjs`, or a change to it runs every browser spec.
7. Publish with a copy of `../new-publish.sh`. List every file you changed, added or removed in its `FILES`: it commits them
   with `index.html` and `version.json`, and stops when a source of the page or a build tool is changed but not listed.

`node shoot.mjs rivals` writes `../leaderboard/rivals.js`, so build after it.

A build or a stamp writes over an edit made straight in `index.html`, and prints the first line it replaced.
