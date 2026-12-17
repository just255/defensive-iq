# The Count's page, one file per job

`index.html` is built from these files. Never edit it by hand: `page-check.mjs` fails, and publishing stops.

Build, from the folder above this one: `node build-page.mjs`. It writes `index.html` only when something changed.

## Where each job lives

`page.html` is the page's markup. A line `<!-- part: <path> -->` marks where a file goes, and those lines are the only list
of the parts, in the page's order. It holds no script or style code of its own.

| Folder | What is in it |
|---|---|
| `main/` | The page's main script. The files are joined in `page.html`'s order and share one scope, so a file can use what an earlier one declares. |
| `blocks/` | Rules the node checks run without a browser. The `tl-*` files are copied from Tin League: never edit inside them. |
| `derby/` | Home Run Derby: its rules (`derby.js`), its mode on the page (`mode.js`), its smoke and what starts and ends its fire (`fire.js`), the fire itself (`flame.js`), the embers it leaves (`cinders.js`), the soft points smoke and embers are made of (`cloud.js`), its styles. |
| `styles/` | The styles, in order: a later file wins over an earlier one. |
| `data/` | The two motion clips, as base64 text. |
| `../leaderboard/` | The leaderboard's rules, rounds, rivals, screens and styles. |
| `../park-home.js` | The stand behind home plate, Astra's file. |

In `main/`, by subject:

- What it loads and is set to: `imports`, `tuning`, `version`, `opening-choices`.
- The park: `renderer`, `mesh-kit`, `field-frame`, `skyline`, `steelwork`, `wall-padding`, `stands`, `trees`, `light-towers`, `stand-behind-home`, `ground`, `strike-zone`.
- The men and the ball: `player-lights`, `figure-kit`, `gloves-and-shoes`, `uniform`, `rig`, `pitcher`, `swing-clip`, `bat`, `arm-reach`, `batter`, `fielders-and-runners`, `ball`.
  `swing-clip` also holds the drawn bat's size and tilt, and how far the top arm may reach.
- The game: `elements`, `game-state`, `helpers`, `pitch-maker`, `physics-adapter`, `contact-words`, `advance`, `tap-time`, `timing-words`, `scoring`, `play`, `play-figures`, `play-words`, `finish-pitch`, `taps`, `pitch-clock`, `new-game`, `pitch-loop`, `swing-scales`, `level`.
- What is drawn over the field, and the panels: `panels`, `drawing`, `review-bat`, `swing-marks`, `overlay-kit`, `hit-oval`, `hold-ring` (the ring round the press), `overlay`, `update-button`.
- The cameras: `follow-camera`, `camera-controls`, `camera-fit`, `render`, `look-around`, `camera-views`.
- The modes and screens: `work-the-count`, `lineup-at-the-plate`, `player-cards`, `menu`, `settings` (the power ring, with `styles/settings.css`).
- Last: `controls` connects the buttons and keys, `open-page` starts it all.

## Adding a feature

1. Give it a file of its own: `main/<job>.js`, or a folder like `derby/` when it has rules, a screen and styles.
2. Add its marker line to `page.html`, after the files it uses.
3. Rules a node check should run without a browser go in a block of their own, as in `blocks/`: a `<script id="...">` in
   `page.html` with one marker in it. Add the block's id to `BLOCKS` in `../coverage.mjs`, or its functions are never counted.
4. `node build-page.mjs`, and look at it.
5. Write a happy-path test, in a `*-check.mjs` or a browser spec, and give the feature its row in `../NOTES-tests.md`.
6. Before publishing: `node version.mjs stamp`, which writes the number into `main/version.js` and builds. Then
   `node test-all.mjs <prefix>`: it runs every node check, and the browser specs your changes call for. Give a new file its
   row in `../spec-table.mjs`, or a change to it runs all 18.
7. Publish with a copy of `../new-publish.sh`. List every file you changed, added or removed in its `FILES`: it commits them
   with `index.html` and `version.json`, and stops when a source of the page or a build tool is changed but not listed.

`node shoot.mjs rivals` writes `../leaderboard/rivals.js`, so build after it.

A build or a stamp writes over an edit made straight in `index.html`, and prints the first line it replaced.
