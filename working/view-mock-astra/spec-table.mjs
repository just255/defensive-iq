// Which browser specs a changed file reaches: the list of the specs, the one table, and the two questions test-record.mjs asks
// it. A new source or test file gets its row here; until it has one, a change to it runs every spec.

// The browser specs: `node shoot.mjs <spec>`, one Chrome at a time. The one list of them.
export const BROWSER_SPECS = ["derby", "leaderboard", "cards", "slow", "strategy", "check", "test", "batter", "hit", "follow", "swing",
	"look", "look-test", "forgive", "oval", "fuzz", "game", "swing-daily", "field-spot", "full-game", "plays-from-above", "drawn-batter", "news", "park"];

// The shared loop, state and renderer reach every mode. `check` covers menu entry, `slow` plays Work the Count at every level,
// `game` exercises all five pitchers and whole derbies, and `swing-daily` starts and resumes counted games.
const EVERY_MODE = "check slow game swing-daily";
// The markup is every screen's, and so are the drawings it holds.
const EVERY_SCREEN = `${EVERY_MODE} derby cards leaderboard field-spot news`;

// The folder, the files in it that share a row ("" is the whole folder, for every file in it with no row of its own), and the
// specs that test what those files do, not every spec that loads them.
const ROWS = [
	["geom/", "", BROWSER_SPECS.join(" ")],
	// What every mode runs through.
	["page/main/", "imports.js tuning.js renderer.js mesh-kit.js elements.js game-state.js helpers.js advance.js pitch-loop.js render.js", EVERY_MODE],
	["page/main/", "open-page.js", `${EVERY_MODE} drawn-batter news`],   // he is dressed and painted as it opens; news: who gets the splash
	["page/main/", "opening-choices.js", `${EVERY_MODE} oval`],   // oval: the level the page opens at
	["page/main/", "pitch-clock.js taps.js", `${EVERY_MODE} test derby`],   // test: the real clock and real touches
	["page/main/", "best-moment.js", `${EVERY_MODE} test derby hit forgive leaderboard`],   // leaderboard: the rivals' taps count from it
	["page/main/", "swing-aim.js", `${EVERY_MODE} test derby hit follow`],   // hit and follow: what their fixed taps count of a miss
	["page/main/", "pitch-maker.js", `${EVERY_MODE} strategy`],
	["page/main/", "bat-turn.js", `${EVERY_MODE} hit forgive derby oval leaderboard`],   // where every ball in play comes down; leaderboard: the rivals' scores
	["page/main/", "physics-adapter.js", `${EVERY_MODE} hit forgive derby oval`],   // derby: a pitch seen faster than it is thrown; oval: the reach and the sweet spot
	["page/main/", "plate-reach.js", `${EVERY_MODE} hit forgive derby oval`],   // the reach off the plate: what the judges ask, as the adapter's
	["page/main/", "play.js", `${EVERY_MODE} hit follow`],
	["page/main/", "finish-pitch.js new-game.js", `${EVERY_MODE} cards`],
	["page/", "page.html", EVERY_SCREEN],   // every screen's markup
	["page/art/", "", EVERY_SCREEN],   // the logo, on the menu, the header, the splash and the cards

	// The park.
	["page/main/", "light-towers.js ground.js night-sky.js", "look"],
	["page/main/", "field-frame.js steelwork.js", "look"],
	["page/main/", "strike-zone.js", "test derby"],

	["page/main/", "park-choice.js park-scene.js park-loading.js skins-ahead.js city-tries.js", "park plays-from-above"],   // plays-from-above: its picture is of the park he picked
	["page/main/", "park-board.js", "park full-game"],
	["page/main/", "park-setting.js open-builder.js park-crowd.js speed-test.js frame-steps.js", "park"],
	["page/main/", "park-cameras.js", "park look follow"],
	["page/styles/", "park-setting.css park-loading.css", "park check"],
	["park/", "", "park plays-from-above"],
	["", "park-builder.html", "park"],
	["", "park-spec.mjs", "park plays-from-above"],   // plays-from-above serves its copies of the page by this file

	// The men and the ball.
	["page/main/", "player-lights.js figure-kit.js gloves-and-shoes.js uniform.js swing-clip.js arm-reach.js", "batter swing"],
	["page/main/", "batter.js", "batter swing drawn-batter"],
	["page/main/", "rig.js", "batter swing check"],
	["page/main/", "pitcher.js", "check derby"],
	["", "ball-art.mjs", EVERY_SCREEN],
	["page/blocks/", "ball-seam.js", "check hit game forgive slow derby plays-from-above swing-daily full-game"],
	["page/main/", "ball.js", "check hit game forgive slow"],   // game: the glowing stitches
	["page/main/", "fielders-and-runners.js play-figures.js", "hit game drawn-batter"],
	["page/main/", "player-figures.js", `${EVERY_MODE} batter swing hit drawn-batter`],   // it puts the next file's figures on the field as the page opens
	["page/main/", "save-change.js saved-player.js", `${EVERY_MODE} drawn-batter`],   // the page asks saved-player.js who he is as it opens
	["player/", "player.mjs", `${EVERY_MODE} batter swing hit drawn-batter`],   // the page loads it before anything, and he bats and runs in every mode
	["page/data/", "cmu-swing.glb.b64", "batter swing"],
	["page/data/", "pitching-alt.glb.b64", "check derby"],

	// The rules' words and numbers.
	["page/main/", "contact-words.js play-words.js", "check derby game"],
	["page/main/", "tap-time.js", "check test"],
	["page/main/", "timing-words.js", "check"],
	["page/main/", "scoring.js", EVERY_MODE],
	["page/main/", "swing-scales.js", "forgive cards"],
	["page/main/", "level.js", "test batter slow game drawn-batter"],   // placeField() gives him his place and size
	["page/blocks/", "tl-physics.js", `${EVERY_MODE} hit follow swing forgive oval`],
	["page/blocks/", "tl-play.js", "hit follow game"],
	["page/blocks/", "tl-pitching.js", "strategy fuzz game"],
	["page/blocks/", "staff.js", "strategy fuzz cards game swing-daily"],
	["page/blocks/", "swing-plan.js swing-at-bats.js swing-day.js", "game swing-daily"],
	["page/blocks/", "swing-save.js", "game swing-daily news"],
	["page/blocks/", "lineup.js", "cards game"],
	["page/blocks/", "shared-save.js", "cards game derby leaderboard"],   // the hitters' numbers, the derby's record and rounds
	["page/blocks/", "hold.js", "slow game derby"],   // slow: Work the Count chooses from its swings
	["page/blocks/", "ring-size.js", "check game"],
	["page/blocks/", "frame-times.js", "park"],
	["page/blocks/", "game-rules.js game-endings.js game-days.js game-script.js game-save.js game-words.js result-points.js", "slow cards game full-game"],
	["page/blocks/", "play-timeline.js play-moment.js motion.js play-acts.js play-tell.js play-poses.js play-places.js play-follow.js play-labels.js play-names.js play-hands.js", "full-game plays-from-above swing-daily"],

	// What is drawn over the field, and the panels.
	["page/main/", "panels.js", `${EVERY_MODE} cards field-spot news`],   // news: when the update button shows
	["page/main/", "result-card.js", "field-spot check derby game"],
	["page/main/", "homer-sign.js", "field-spot check derby game swing-daily slow full-game"],
	["page/main/", "drawing.js review-bat.js review-contact.js", "forgive oval"],
	["page/main/", "swing-marks.js", "forgive oval check"],   // check: where an Automatic tap's dot and line are
	["page/main/", "overlay-kit.js overlay.js", "forgive oval derby game field-spot check"],
	["page/main/", "review-tags.js", "field-spot check"],   // check: the tag's words after an Automatic tap
	["page/main/", "tag-placement.js", "field-spot"],
	["page/main/", "hit-oval.js", "oval"],
	["page/main/", "hold-ring.js", "check game derby"],
	["page/main/", "update-button.js version.js", "check news"],
	["page/main/", "releases.js seen-version.js block-digits.js splash-board.js splash.js whats-new.js", "news"],

	// The cameras.
	["page/main/", "follow-camera.js", "follow derby game"],
	["page/main/", "camera-controls.js camera-fit.js camera-views.js", "test look-test game"],
	["page/main/", "look-around.js", "look look-test"],

	// The modes and screens.
	["page/main/", "swing-daily.js", "game swing-daily"],
	["page/main/", "swing-replay.js", "swing-daily"],
	["page/main/", "swing-screen.js", "check game swing-daily"],
	["page/main/", "work-the-count.js", "slow fuzz check"],
	["page/main/", "full-game.js full-game-screen.js", "slow cards game full-game"],
	["page/main/", "game-so-far.js play-told.js play-cards.js play-corners.js plays-from-above.js", "full-game plays-from-above"],
	["page/main/", "day-board.js day-portrait.js", "full-game"],
	["page/main/", "scorebug.js result-sign.js corner-cards.js park-from-above.js play-view.js play-clock.js play-runner.js", "full-game plays-from-above swing-daily"],
	["page/main/", "play-men.js play-figure.js play-marks.js", "full-game plays-from-above swing-daily"],
	["page/main/", "lineup-at-the-plate.js", "cards game derby"],
	["page/main/", "player-cards.js card-face.js", "cards derby leaderboard field-spot swing-daily"],   // derby: his strip opens the hitter's sheet, whose card has the same front
	["page/main/", "menu.js", "check derby drawn-batter news swing-daily"],
	["page/main/", "player-plate.js player-screen.js player-host.js look-saver.js", "check"],   // the plate is in the menu; no browser spec opens the screen yet
	["page/main/", "settings.js", "check game derby news"],
	["page/main/", "hitting-choice.js hitting-setting.js", "check game derby slow oval"],
	["page/main/", "kept-choice.js", "check game derby slow oval"],   // Hitting, Aim and Controls are each kept by it
	["page/main/", "aim-choice.js aim-setting.js", "check game derby slow"],   // slow: Work the Count has no Aim row
	["page/main/", "device-store.js", "cards game derby check"],
	["page/main/", "batting-options.js", "game derby slow check"],   // check: the pill's labels fit
	["page/main/", "controls.js", "test check game"],
	["page/derby/", "", "derby game"],
	["page/derby/", "cloud.js tail.js flame.js fire.js", "derby game"],
	["page/derby/", "words.js", "derby check"],   // check: every result fits one line of the card
	["page/derby/", "mode.js", "derby leaderboard game news"],   // news: the next pitch waits for the message; it opens the board and draws his place on the last card
	["page/derby/", "hitter-card.js hitter-card.css step-out.js step-out.css", "derby game leaderboard"],   // leaderboard: the final's buttons
	["leaderboard/", "", "leaderboard"],

	// The styles: the specs that measure what they lay out.
	["page/styles/", "colors.css base.css", "check cards derby leaderboard"],
	["page/styles/", "header.css action-button.css", "check news"],
	["page/styles/", "feedback.css", "check cards game derby follow leaderboard field-spot"],
	["page/styles/", "review-tags.css", "field-spot"],
	["page/styles/", "scoreboard.css players-strip.css", "cards derby field-spot"],
	["page/styles/", "field.css", "test derby field-spot"],
	["page/styles/", "dialog.css", "cards leaderboard"],
	["page/styles/", "cards.css", "cards derby"],   // derby: its hitter's card has the same front
	["page/styles/", "later-touches.css", "test"],
	["page/styles/", "camera.css slow-button.css", "test game field-spot"],
	["page/styles/", "work-the-count.css full-game.css", "slow cards game full-game"],
	["page/styles/", "day-board.css", "full-game"],
	["page/styles/", "play-screen.css", "full-game plays-from-above swing-daily"],
	["page/styles/", "plays-from-above.css", "full-game plays-from-above"],
	["page/styles/", "wide-screen.css", "test leaderboard news"],
	["page/styles/", "menu.css menu-signs.css my-player.css", "check derby swing-daily"],
	["page/styles/", "swing-daily.css", "check game swing-daily"],
	["page/styles/", "homer-sign.css", "field-spot check derby game swing-daily slow full-game"],
	["page/styles/", "settings.css", "check"],
	["page/styles/", "news.css", "news"],

	// What the page loads beside itself, and the older addresses that still open it.
	["cards/", "", "cards"],
	["icons/", "", "check"],
	["", "app.webmanifest slow.html menu-6.html menu-7.html", "check"],

	// The tests. shoot.mjs holds many specs, and the build tools can change any line of the page.
	["", "shoot.mjs drawing-chip.mjs build-page.mjs read-text.mjs", BROWSER_SPECS.join(" ")],
	["", "hitting-spec.mjs aim-spec.mjs", "check"],
	["", "game-spec.mjs", "game check swing-daily"],   // check: the Hitting and Aim rows use its page functions
	["", "derby-rows.mjs", "derby drawn-batter game check slow oval"],   // the others take its homer taps, page functions and the sweet spot's share
	["", "derby-hitter-spec.mjs", "derby"],
	["", "page-call.mjs", "game swing-daily derby drawn-batter check forgive oval hit full-game plays-from-above"],   // the specs whose files run their page functions through it
	["", "flame-pics.mjs", "derby"],
	["", "forgive-proof.mjs", "forgive oval hit check"],
	["", "field-spot-spec.mjs", "field-spot check"],   // check: the Hitting and Aim rows use its pill check
	["", "full-game-spec.mjs", "full-game plays-from-above"],   // plays-from-above starts from its saved games
	["", "ring-finger.mjs", "check full-game"],   // the finger on the power ring's slider, for the rows that measure the ring
	["", "plays-from-above-spec.mjs full-game-walk.mjs", "plays-from-above"],   // the walk gives it the scripted homers
	["", "plays-from-above-drive.mjs", "plays-from-above swing-daily"],
	["", "plays-from-above-live.mjs plays-from-above-plays.mjs play-stake.mjs", "plays-from-above"],   // the spec's own files
	["", "tl-blocks.mjs", "full-game plays-from-above"],   // the specs build their games with the page's blocks, which this loads
	["", "drawn-batter-spec.mjs", "drawn-batter"],
	["", "news-spec.mjs", "news check"],   // check: every spec's pages take the key of the version seen from it
	["", "results-spec.mjs", "drawn-batter news park plays-from-above"],   // they run their page functions through this file's runInPage, or read their options by it
	["", "tap-timing-proof.mjs", "check"],
	["", "strategy-cases.mjs input-tally.mjs index-v7.html", "strategy"],
	["leaderboard/", "rivals.mjs", "derby"],   // the derby spec's random taps; the rivals it makes are in rivals.js
];

// Path, or folder with its last slash -> its specs.
const TABLE = new Map();
for (const [folder, files, specs] of ROWS) for (const name of files.split(" ")) {
	const path = folder + name, reached = specs.split(" "), unknown = reached.filter((spec) => !BROWSER_SPECS.includes(spec));
	if (TABLE.has(path)) throw new Error(`${path} has two rows`);
	if (unknown.length) throw new Error(`the row of ${path} names ${unknown.join(", ")}, which is no browser spec`);
	TABLE.set(path, reached);
}
export const TABLE_PATHS = [...TABLE.keys()];

// Code, data and drawings: what can reach the page with no row. Anything else (notes, pictures) is watched only by a row.
const CAN_REACH = /\.(?:m?js|css|html|json|b64|svg)$/;
// What cannot, though it looks as if it could. A row for the path itself wins over this.
const CANNOT_REACH = [
	/^\./, /^(?:build|run|shots)(?:-[^/]*)?\//, /^(?:artifacts|refs|park-astra|anim)\//,   // scratch, old builds, pictures, the clips' sources
	/-check\.mjs$/, /^(?:test-all|test-record|spec-table|run-checks|coverage|stand-in-page|wrong-versions|swing-by-hand|version|contact-probe|which-chip|drawing-chip-test)\.mjs$/,   // the node checks run every time
	/^(?:results|cost)-spec\.mjs$/,   // `shoot.mjs results` and `cost` are run by hand, against another copy of the page
	/^(?:backstop-sheet|leverage-slice)\.mjs$/, /^stats-\w+\.js$/, /^real-2025\.json$/,   // only node checks read these
	/^full-game-cases\.json$/,   // only node checks read these
	/^index(?:-v\d+)?\.html$/,   // built from the files above, which page-check.mjs holds it to; and the old pages
	/^player\/(?!player\.mjs$)./,   // player.mjs has its row. screen.html and screen.mjs, the player's screen, are held to their sources by page-check.mjs, and no browser spec opens them yet. The rest reaches the page only through these three; and node_modules/
	/^version\.json$/, /^leaderboard\/people\.json$/,   // the stamp's; what `shoot.mjs rivals` makes rivals.js from
];

const folderRow = (path) => TABLE.get(path.slice(0, path.lastIndexOf("/") + 1));

// Whether a change to `path` can be seen by a browser spec. For a folder (its path with the last slash), whether a file in it can.
export function isWatched(path) {
	if (TABLE.has(path)) return true;
	if (CANNOT_REACH.some((pattern) => pattern.test(path))) return false;
	return path.endsWith("/") || CAN_REACH.test(path) || (folderRow(path) !== undefined && !path.endsWith(".md"));
}

// The specs a change to `path` calls for: its own row's, or its folder's, or null when it has neither, which means every one.
export const specsOf = (path) => TABLE.get(path) ?? folderRow(path) ?? null;
