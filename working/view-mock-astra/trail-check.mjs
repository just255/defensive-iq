// node trail-check.mjs [folder]: the dashed lines over the field (page/main/overlay-kit.js, `trail`): only what shows of one is stroked, and its dashes
// stay where the whole line would have them. It runs the page's own file with stand-ins for the camera and the canvas. The places and offsets that must
// come out are worked out by hand. folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { readText } from "./read-text.mjs";
import { checker, pageDecl, runWith } from "./tl-blocks.mjs";

const MAIN = join(process.argv[2] ?? import.meta.dirname, "page/main");
const { row, failures } = checker();
const WIDTH = 400, HEIGHT = 800, EDGE = 8;   // px: the canvas, and how far past it a line may go
const DASHES = [5, 3];   // px: they repeat every 8
const NEAR = 1e-6;   // px
const COLOR = "#fff", LINE = 2;

// What the page's trail() strokes for a line through `places`, [x, y] on the canvas in px: each stroke's points and dash offset, and the offset left at the end.
function strokesOf(places) {
	const strokes = [];
	let points = [];
	const ctx = {
		lineDashOffset: 0, getLineDash: () => DASHES,
		beginPath() { points = []; }, moveTo(...place) { points.push(place); }, lineTo(...place) { points.push(place); },
		stroke() { strokes.push({ points, offset: this.lineDashOffset, color: this.strokeStyle, width: this.lineWidth }); },
	};
	const given = { Math, Infinity, $: () => ({ getContext: () => ctx }), camera: {}, viewWidth: WIDTH, viewHeight: HEIGHT, mix: pageDecl(join(MAIN, "mesh-kit.js"), "mix"), shape: pageDecl(join(MAIN, "drawing.js"), "shape") };
	const { trail } = runWith(`${readText(join(MAIN, "overlay-kit.js"))}\nreturn { trail };`, given);
	// Points ahead of the camera that it shows at those places.
	trail(places.map(([x, y]) => ({ clone: () => ({ project: () => ({ x: 2 * x / WIDTH - 1, y: 1 - 2 * y / HEIGHT }), applyMatrix4: () => ({ z: -1 }) }) })), COLOR, LINE);
	return { strokes, left: ctx.lineDashOffset };
}
const same = (a, b) => a.length === b.length && a.every((value, i) => Math.abs(value - b[i]) <= NEAR);
// One row: each of `lines`, [places, the strokes that must come out as { points, offset }], is stroked so and leaves no dash offset.
function strokes(name, lines) {
	row(name, () => {
		const wrong = lines.flatMap(([places, wanted]) => {
			const { strokes: seen, left } = strokesOf(places);
			const right = seen.length === wanted.length && left === 0 && seen.every(({ points, offset, color, width }, i) => same(points.flat(), wanted[i].points.flat()) && same([offset], [wanted[i].offset]) && color === COLOR && width === LINE);
			return right ? [] : [`${JSON.stringify(places)} gives ${JSON.stringify(seen)} and leaves the offset ${left}`];
		});
		return [!wrong.length, wrong.join("; ")];
	});
}

const FAR = 4e6;   // px
const FAR_LINES = [
	[[[100, 100], [100 + FAR, 100 + FAR / 2]], [{ points: [[100, 100], [408, 254]], offset: 0 }]],
	[[[200 - FAR, 300], [200, 300], [200, 300 + FAR]], [{ points: [[-8, 300], [200, 300], [200, 808]], offset: 0 }]],   // 3,999,792 px gone before it, 499,974 times the dashes
];
row("T1 a line to a point millions of pixels away is stroked no farther than the canvas and its edge", () => {
	const points = FAR_LINES.flatMap(([places]) => strokesOf(places).strokes.flatMap((stroke) => stroke.points));
	const out = points.filter(([x, y]) => !(x >= -EDGE - NEAR && x <= WIDTH + EDGE + NEAR && y >= -EDGE - NEAR && y <= HEIGHT + EDGE + NEAR));
	return [points.length > 0 && !out.length, `${points.length} points, ${out.length} outside${out.length ? `: ${JSON.stringify(out)}` : ""}`];
});
strokes("T1 and it is stroked all the way to that edge", FAR_LINES);

const INSIDE = [[10, 20], [110, 20], [110, 300], [50, 260]];
strokes("T2 a line wholly on the canvas is stroked once, through the same points, from the start of its dashes", [[INSIDE, [{ points: INSIDE, offset: 0 }]]]);

strokes("T3 a line that leaves and comes back is stroked in two parts, the dashes of each where the whole line has them", [
	// 397 px to the first point outside, 100 px along the side, 92 px back to the edge: 589 px, 5 past the last whole 8.
	[[[103, 100], [500, 100], [500, 200], [300, 200]], [{ points: [[103, 100], [408, 100]], offset: 0 }, { points: [[408, 200], [300, 200]], offset: 5 }]],
	// It starts 13 px short of the edge.
	[[[-21, 50], [100, 50]], [{ points: [[-8, 50], [100, 50]], offset: 5 }]],
]);

strokes("T4 a line wholly outside strokes nothing", [
	[[[450, 10], [450, 700]], []],
	[[[-100, 50], [50, -100]], []],   // it passes a corner of the canvas, across both of its sides
]);
process.exitCode = failures.length ? 1 : 0;
