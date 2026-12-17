// A finished one-time script: it stands alone on purpose, with its own copies of build-page.mjs's rules. Never run it again.
// Version 53's index.html, once, into its source files: node build-54/cut.mjs [folder]   (folder: the copy to cut)
// Each row of PARTS is a file and the page's lines it gets. The rest of the page is page/page.html, with a marker for each
// part. Nothing is retyped: every line of the page goes to one file. Blank lines around a part stay in page.html.
// It writes nothing until every part is worked out, and page.html last. With a page.html there it stops: the files are the
// source now, and a second cut would undo their changes.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const V53 = "d900751fffbd34eb51ed0e0eb3e31e9caa0f1e14751caf74af5fb660b9e006bf";
// [file, first line, last line], or [file, line, "data"] for the text inside a one-line <script> element.
export const PARTS = [
	// The styles.
	["page/styles/base.css", 14, 55],
	["page/styles/header.css", 56, 98],
	["page/styles/scoreboard.css", 99, 132],
	["page/styles/field.css", 133, 175],
	["page/styles/feedback.css", 176, 226],
	["page/styles/action-button.css", 227, 264],
	["page/styles/players-strip.css", 265, 275],
	["page/styles/dialog.css", 276, 278],
	["page/styles/cards.css", 279, 342],
	["page/styles/later-touches.css", 343, 361],
	["page/styles/camera.css", 362, 389],
	["page/styles/slow-button.css", 390, 398],
	["page/styles/work-the-count.css", 399, 464],
	["page/styles/wide-screen.css", 465, 504],
	["page/styles/menu.css", 505, 532],
	["page/derby/derby.css", 533, 573],
	["leaderboard/board.css", 574, 604],
	["page/styles/menu-signs.css", 605, 630],
	// The rules blocks, classic scripts the node checks run by themselves.
	["page/blocks/tl-physics.js", 845, 2255],
	["page/blocks/tl-play.js", 2258, 5310],
	["page/blocks/tl-pitching.js", 5313, 6251],
	["page/blocks/staff.js", 6254, 6516],
	["page/derby/derby.js", 6519, 6581],
	["leaderboard/board.js", 6584, 6645],
	["leaderboard/rounds.js", 6648, 6690],
	["leaderboard/rivals.js", 6693, 6706],
	["leaderboard/screen.js", 6709, 6752],
	["page/blocks/lineup.js", 6755, 6875],
	// The main script.
	["page/main/imports.js", 6878, 6880],
	["page/main/settings.js", 6882, 6963],
	["page/main/version.js", 6965, 6968],
	["page/main/opening-choices.js", 6970, 6994],
	["page/main/renderer.js", 6995, 6999],
	["page/main/mesh-kit.js", 7000, 7030],
	["page/main/field-frame.js", 7032, 7038],
	["page/main/skyline.js", 7040, 7091],
	["page/main/steelwork.js", 7093, 7169],
	["page/main/wall-padding.js", 7170, 7202],
	["page/main/stands.js", 7204, 7333],
	["page/main/trees.js", 7335, 7363],
	["page/main/light-towers.js", 7365, 7411],
	["park-home.js", 7412, 7839],
	["page/main/stand-behind-home.js", 7840, 7844],
	["page/main/ground.js", 7846, 7962],
	["page/main/strike-zone.js", 7964, 7995],
	["page/main/player-lights.js", 7998, 8003],
	["page/main/figure-kit.js", 8004, 8070],
	["page/main/gloves-and-shoes.js", 8071, 8194],
	["page/main/uniform.js", 8195, 8253],
	["page/main/rig.js", 8255, 8341],
	["page/main/pitcher.js", 8342, 8411],
	["page/main/swing-clip.js", 8413, 8441],
	["page/main/bat.js", 8442, 8451],
	["page/main/arm-reach.js", 8452, 8479],
	["page/main/batter.js", 8480, 8626],
	["page/main/fielders-and-runners.js", 8628, 8685],
	["page/main/ball.js", 8686, 8701],
	["page/main/elements.js", 8702, 8714],
	["page/main/game-state.js", 8715, 8724],
	["page/main/helpers.js", 8726, 8741],
	["page/main/pitch-maker.js", 8743, 8791],
	["page/main/physics-adapter.js", 8792, 8826],
	["page/main/contact-words.js", 8827, 8842],
	["page/main/advance.js", 8844, 8856],
	["page/main/tap-time.js", 8858, 8862],
	["page/main/timing-words.js", 8864, 8867],
	["page/main/scoring.js", 8869, 8910],
	["page/main/play.js", 8912, 8925],
	["page/main/play-figures.js", 8926, 8992],
	["page/main/follow-camera.js", 8993, 9088],
	["page/main/play-words.js", 9089, 9131],
	["page/main/finish-pitch.js", 9132, 9177],
	["page/main/update-button.js", 9179, 9222],
	["page/main/panels.js", 9224, 9277],
	["page/main/drawing.js", 9279, 9306],
	["page/main/review-bat.js", 9308, 9469],
	["page/main/swing-marks.js", 9471, 9515],
	["page/main/overlay-kit.js", 9516, 9565],
	["page/main/hit-oval.js", 9566, 9612],
	["page/main/overlay.js", 9613, 9664],
	["page/main/taps.js", 9665, 9699],
	["page/main/pitch-clock.js", 9700, 9720],
	["page/main/new-game.js", 9721, 9734],
	["page/main/pitch-loop.js", 9735, 9833],
	["page/main/camera-controls.js", 9835, 9838],
	["page/main/swing-scales.js", 9839, 9857],
	["page/main/work-the-count.js", 9858, 10140],
	["page/main/lineup-at-the-plate.js", 10141, 10184],
	["page/main/player-cards.js", 10186, 10311],
	["page/derby/mode.js", 10312, 10525],
	["page/main/menu.js", 10526, 10618],
	["page/main/camera-fit.js", 10619, 10654],
	["page/main/render.js", 10655, 10679],
	["page/main/look-around.js", 10680, 10705],
	["page/main/camera-views.js", 10706, 10721],
	["page/main/level.js", 10722, 10748],
	["page/main/controls.js", 10749, 10776],
	["page/main/open-page.js", 10777, 10796],
	["page/data/pitching-alt.glb.b64", 10798, "data"],
	["page/data/cmu-swing.glb.b64", 10800, "data"],
];
// Sources that already exist in another folder, moved here: new path -> old path.
const MOVED = {
	"page/derby/derby.css": "build-51/derby.css",
	"page/derby/derby.js": "build-51/derby.js",
	"page/derby/mode.js": "build-51/mode.js",
};

const folder = process.argv[2] ?? join(import.meta.dirname, "..");
const MARKUP = "page/page.html";
if (existsSync(join(folder, MARKUP))) throw new Error(`${MARKUP} is there: the page is cut already`);
const read = (file) => readFileSync(join(folder, file), "utf8").replace(/\r\n/g, "\n");
const page = read("index.html"), lines = page.split("\n");
const sha = createHash("sha256").update(page).digest("hex");
if (sha !== V53) throw new Error(`index.html is not version 53: sha256 ${sha}`);

const marker = (file) => `<!-- part: ${file} -->`;
const markup = [], writes = [];
let at = 0;   // lines of the page already placed
for (const [file, first, last] of PARTS) {
	if (first <= at) throw new Error(`${file} starts at line ${first}, inside the part before it`);
	markup.push(...lines.slice(at, first - 1));
	let text;
	if (last === "data") {
		const [, open, data, close] = lines[first - 1].match(/^(<script [^>]*>)([^<]+)(<\/script>)$/);
		text = data;
		markup.push(`${open}${marker(file)}${close}`);
		at = first;
	} else {
		const part = lines.slice(first - 1, last);
		if (!part[0].trim()) throw new Error(`${file} starts with a blank line`);
		while (!part.at(-1).trim()) part.pop();
		text = part.join("\n");
		markup.push(marker(file));
		at = first - 1 + part.length;
	}
	let old = "";
	try {
		old = read(MOVED[file] ?? file).trimEnd();
	} catch (e) {
		if (e.code !== "ENOENT") throw e;   // a new file
	}
	if (!text.includes(old)) throw new Error(`${MOVED[file] ?? file} is not what the page holds`);
	if (text === old && !MOVED[file]) continue;   // the file is already the part
	writes.push([file, `${text}\n`]);
}
markup.push(...lines.slice(at));
writes.push([MARKUP, markup.join("\n")]);
for (const [file, text] of writes) {
	mkdirSync(dirname(join(folder, file)), { recursive: true });
	writeFileSync(join(folder, file), text);
}
console.log(`${PARTS.length} parts, ${MARKUP} ${markup.length} lines`);
