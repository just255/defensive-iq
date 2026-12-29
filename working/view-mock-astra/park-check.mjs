// node park-check.mjs [folder]: the parks a player can pick stand where the game plays, only what is wanted of them is made, and no file the two
// pages load names a place outside this folder. It asks the modules in park/, as the pages load them, and the page's own fence.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { userInfo } from "node:os";
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { modulesFrom, PAGE, pageModules } from "./build-page.mjs";
import { readText } from "./read-text.mjs";
import { anything, checker, loadPage, withThree } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname, PARTS = "park", BUILDER = "park-builder.html";
const { row, failures } = checker();
const at = (...path) => pathToFileURL(join(FOLDER, ...path)).href;

withThree(FOLDER);
// The crowd's pictures are painted on canvases that nobody looks at here.
globalThis.document = { createElement: () => ({ getContext: () => anything }) };
const { PARKS, placeOf } = await import(at(PARTS, "parks.mjs")), { makeBuilder, makePark } = await import(at(PARTS, "park.mjs"));
const { TL } = loadPage(["tl-physics", "tl-play"], join(FOLDER, PAGE)), { COUNT_PARK } = TL.PlayCount;

const big = PARKS.find(({ id }) => id === "big");
const CASES = [...PARKS, { ...big, id: "big without its upper deck", upper: "", roof: "" },
	{ ...big, id: "nothing but the field", seats: "", concourse: "", club: "", upper: "", roof: "", left: "", right: "" }];
const IN_GAME = ["players", "ground", "trees"];   // what the game has of its own
const built = new Map(CASES.map((park) => [park.id, makeBuilder({ without: IN_GAME })(park)]));
// Every triangle of a park's object, the kit's stands too: [[x, y, z], ...]. walk: "traverse" for all of them, "traverseVisible" for those one sees. but: a mesh left out.
function trianglesIn(object, walk = "traverse", but = null) {
	const triangles = [];
	object.updateMatrixWorld(true);
	object[walk]((mesh) => {
		const { geometry, matrixWorld } = mesh;
		if (!geometry || mesh === but) return;
		const { position } = geometry.attributes, count = geometry.index?.count ?? position.count, point = object.position.clone();
		const corner = (i) => point.fromBufferAttribute(position, geometry.index ? geometry.index.getX(i) : i).applyMatrix4(matrixWorld).toArray();
		for (let i = 0; i < count; i += 3) triangles.push([corner(i), corner(i + 1), corner(i + 2)]);
	});
	return triangles;
}
// A park as the game draws it, shown; whoever asks for it disposes it.
function shown(description) {
	const park = makePark();
	park.show(description);
	return park;
}
const drawn = new Map(CASES.map((description) => {
	const park = shown(description), triangles = trianglesIn(park.object);
	park.dispose();
	return [description.id, triangles];
}));
// How far out the farthest of these points is, from the plate.
const farthest = (points) => points.reduce((most, [x, , z]) => Math.max(most, Math.hypot(x, z)), 0);

// ---- Where things stand. x to the right, z toward the backstop, in meters; bearings in degrees to the right of center, from the plate's back point ----
const BACK_POINT = [0, 0.4318], BASE = 27.432, LINE = 45, LIMIT = 0.05;   // the back point and the bases: page/main/ground.js
const DEG = Math.PI / 180, toward = (bearing) => [Math.sin(bearing * DEG), -Math.cos(bearing * DEG)];
const out = (bearing, far) => toward(bearing).map((way, i) => BACK_POINT[i] + way * far);
const bearingOf = ([x, z]) => Math.atan2(x, BACK_POINT[1] - z) / DEG, farOf = ([x, z]) => Math.hypot(x, z - BACK_POINT[1]);

// These faces, cut level at `high`: pieces of line [[x, z], [x, z]].
function cutAt(faces, high) {
	return faces.flatMap((points) => {
		const ends = points.flatMap(([x, y, z], i) => {
			const [x1, y1, z1] = points[(i + 1) % points.length], t = (high - y) / (y1 - y);
			return (y < high) !== (y1 < high) ? [[x + (x1 - x) * t, z + (z1 - z) * t]] : [];
		});
		return ends.length === 2 ? [ends] : [];
	});
}
// How far it is from `from` to the first of `lines` that way; Infinity when there is none.
function reach(from, [dx, dz], lines) {
	let least = Infinity;
	for (const [[x0, z0], [x1, z1]] of lines) {
		const [ex, ez, px, pz] = [x1 - x0, z1 - z0, x0 - from[0], z0 - from[1]], turn = dx * ez - dz * ex;
		if (Math.abs(turn) < 1e-9) continue;
		const far = (px * ez - pz * ex) / turn, along = (px * dz - pz * dx) / turn;
		if (far > 1e-6 && along > -1e-3 && along < 1 + 1e-3) least = Math.min(least, far);
	}
	return least;
}
const fenceOf = (id) => built.get(id).solids.filter(({ cell }) => cell === "fence").flatMap(({ s }) => s.faces).map(({ points }) => points);
for (const { id } of CASES) row(`T2 ${id}: the fence's pads are where the game's fence is, at every degree from pole to pole`, () => {
	const lines = cutAt(fenceOf(id), 1.5);
	let worst = { off: 0 };
	for (let b = -LINE; b <= LINE; b++) {
		const off = Math.abs(reach(BACK_POINT, toward(b), lines) - COUNT_PARK.radius_at(b));
		if (!(off <= worst.off)) worst = { off, b };
	}
	return [lines.length > 0 && worst.off <= LIMIT, `at most ${worst.off.toFixed(4)} m off, at ${worst.b} degrees; ${lines.length} pieces`];
});
for (const { id } of CASES) row(`T2 ${id}: the poles stand at the foul lines, and plate, lines and bases lie free inside unbroken walls`, () => {
	const wrong = [], tops = fenceOf(id).flat().filter(([, y]) => y > 13.5);
	for (const side of [-1, 1]) {
		const own = tops.filter(([x]) => Math.sign(x) === side), middle = [0, 2].map((k) => own.reduce((sum, point) => sum + point[k], 0) / own.length);
		const aside = bearingOf(middle) - side * LINE, behind = farOf(middle) - COUNT_PARK.radius_at(side * LINE);
		if (!(Math.abs(aside) < 0.15 && behind > 0.2 && behind < 0.6)) wrong.push(`the pole at ${side * LINE}: ${aside.toFixed(2)} degrees aside, ${behind.toFixed(2)} m behind the fence`);
	}
	const walls = cutAt(drawn.get(id), 0.5);
	for (const b of [-LINE, LINE]) {
		const far = reach(BACK_POINT, toward(b), walls), wanted = COUNT_PARK.radius_at(b);
		if (!(Math.abs(far - wanted) < LIMIT)) wrong.push(`something stands on the line at ${b}: ${far.toFixed(2)} m out, the fence is at ${wanted.toFixed(2)}`);
	}
	const spots = { plate: BACK_POINT, first: out(LINE, BASE), second: out(0, BASE * Math.SQRT2), third: out(-LINE, BASE) };
	for (const [name, spot] of Object.entries(spots)) {
		const ways = Array.from({ length: 360 }, (_, b) => reach(spot, toward(b), walls)), [near, far] = [Math.min(...ways), Math.max(...ways)];
		if (!(near > 10 && far < 150)) wrong.push(`${name}: the walls are ${near.toFixed(1)} to ${far.toFixed(1)} m away`);
	}
	return [!wrong.length, wrong.join("; ")];
});

// ---- The seats behind the fence ----
// The game's fence as points, a tenth of a degree apart.
const fenceLine = Array.from({ length: 10 * 2 * LINE + 1 }, (_, i) => i / 10 - LINE).map((b) => out(b, COUNT_PARK.radius_at(b)));
const behind = (spot) => Math.min(...fenceLine.map(([x, z]) => Math.hypot(x - spot[0], z - spot[1]))) * Math.sign(farOf(spot) - COUNT_PARK.radius_at(bearingOf(spot)));
row("U1 on each side the seats' front line is 0.4 to 1.5 m behind the fence, and the seats are drawn there", () => {
	const { cells } = built.get("big"), spots = drawn.get("big").flat().filter(([, , z]) => z < -40).map(([x, , z]) => [x, z]), told = [], wrong = [];
	for (const side of ["left", "right"]) {
		const own = Object.values(cells).filter(({ area }) => area === side), gaps = own.flatMap(({ place, seams }) => [seams.left, place, seams.right]).map(({ x, z }) => behind([x, z]));
		const seams = own.filter(({ seats }) => seats === "seats").flatMap(({ seams }) => [seams.left, seams.right]);
		const aside = Math.max(...seams.map(({ x, z }) => spots.reduce((least, [px, pz]) => Math.min(least, Math.hypot(px - x, pz - z)), Infinity)));
		const text = `${side}: ${Math.min(...gaps).toFixed(2)} to ${Math.max(...gaps).toFixed(2)} m, drawn ${aside.toFixed(3)} m beside it`;
		told.push(text);
		if (!(Math.min(...gaps) >= 0.4 && Math.max(...gaps) <= 1.5 && aside < 0.02)) wrong.push(text);
	}
	return [!wrong.length, told.join("; ")];
});

// ---- Leaving parts out ----
row("U2 what is left out is not there, and all else is", () => {
	const wrong = [], told = [], key = ({ level, cell, s }) => `${level} ${cell} ${s.faces.length} ${s.faces[0]?.points[0].map((v) => v.toFixed(3))}`;
	for (const park of PARKS) {
		const whole = makeBuilder()(park), left = makeBuilder({ without: IN_GAME })(park), names = new Set(whole.solids.map(({ cell }) => cell));
		for (const cell of IN_GAME) if (!names.has(cell)) wrong.push(`${park.id}: no cell is named ${cell}`);
		for (const { cell } of left.solids) if (IN_GAME.includes(cell)) wrong.push(`${park.id}: ${cell} is still there`);
		// The ground at a gate has the name of the gate's place, and goes with the ground.
		const kept = new Set(left.solids.map(key)), gone = whole.solids.filter((one) => !IN_GAME.includes(one.cell) && !kept.has(key(one)));
		for (const { level, cell } of gone) if (level !== "field" || !whole.cells[cell]?.way.gate) wrong.push(`${park.id}: ${level} ${cell} went too`);
		if (left.stands.length !== whole.stands.length) wrong.push(`${park.id}: ${left.stands.length} stands of ${whole.stands.length}`);
		told.push(`${park.id}: ${left.solids.length} of ${whole.solids.length} parts, ${gone.length} of the ground at its gates`);
	}
	return [!wrong.length, [...wrong, ...told].join("; ")];
});

// The ground reaches 6 m farther out than anything of the park, the trees over 100 m. A park in a city has the land of its block, which is made whatever is left out.
row("T3 the game draws the builder's ground and trees only for a park that stands in a city", () => {
	const wrong = [], told = [];
	for (const description of CASES) {
		const { id } = description, place = placeOf(id), park = place ? makeBuilder({ without: IN_GAME })({ ...description, place }) : built.get(id);
		if (Boolean(place) !== park.solids.some(({ cell }) => cell === "ground") || Boolean(place) !== park.solids.some(({ cell }) => cell === "trees")) wrong.push(`${id}: its land is ${place ? "not " : ""}there`);
		const own = farthest(park.solids.flatMap(({ s }) => s.faces.flatMap(({ points }) => points))), seen = farthest(drawn.get(id).flat()), text = `${id}: drawn to ${seen.toFixed(1)} m out, its own parts to ${own.toFixed(1)}`;
		told.push(text);
		if (!(own > 0 && Math.abs(seen - own) < 1)) wrong.push(text);
	}
	return [!wrong.length, (wrong.length ? wrong : told).join("; ")];
});

// What a park shows and lights: the triangles one sees, the farthest of them, its haze (told apart, by what it is made of) and the light map.
const hazeOf = (park) => park.object.children.find(({ material }) => material?.name === "haze");
function lookOf(park) {
	const haze = hazeOf(park), seen = trianglesIn(park.object, "traverseVisible", haze);
	const bytes = ({ buffer, byteOffset, byteLength }) => Buffer.from(buffer, byteOffset, byteLength);
	const ofHaze = Object.fromEntries(["position", "corner", "hue"].map((name) => [`haze's ${name}`, bytes(haze.geometry.attributes[name].array)]));
	return { "count of triangles": seen.length, "farthest triangle": farthest(seen.flat()), ...ofHaze, "light map": bytes(park.groundLight.lightMap.value.image.data) };
}
const differing = (one, other) => Object.keys(one).filter((key) => (Buffer.isBuffer(one[key]) ? !one[key].equals(other[key]) : one[key] !== other[key]));
row("T5 from above, a park in a city is the one without its city: its land comes off in one piece", () => {
	const wrong = [], told = [];
	for (const description of PARKS) {
		const { id } = description, park = shown(description), bare = shown({ ...description, id: `${id} without its city` });
		const before = lookOf(park), without = lookOf(bare);
		park.showLand(false);
		const off = lookOf(park);
		park.showLand();
		// the picture from above hides the haze too, before it takes the land off
		hazeOf(park).visible = false;
		for (const isOn of [false, true]) {
			park.showLand(isOn);
			if (hazeOf(park).visible) wrong.push(`${id}: a haze that was hidden is seen again with its land ${isOn ? "back" : "off"}`);
		}
		const back = lookOf(park), land = before["count of triangles"] - off["count of triangles"];
		park.dispose();
		bare.dispose();
		if (placeOf(id) ? !(land > 0) : land !== 0) wrong.push(`${id}: ${land} triangles of land`);
		for (const key of differing(off, without)) wrong.push(`${id} with its land off: its ${key} is not that of the park without its city`);
		for (const key of differing(back, before)) wrong.push(`${id} with its land back: its ${key} is not as before`);
		// a haze is two triangles of six corners, three numbers each
		const lamps = (look) => look["haze's position"].length / (6 * 3 * Float32Array.BYTES_PER_ELEMENT);
		told.push(`${id}: ${land} triangles of land, ${lamps(before) - lamps(off)} of ${lamps(before)} hazes round its lamps`);
	}
	return [!wrong.length, (wrong.length ? wrong : told).join("; ")];
});

// ---- Stored cities ----
const { fromBlock } = await import(at(PARTS, "city.mjs")), isStored = (file) => /^city-.*\.bin$/.test(file);
const headOf = (file) => fromBlock(new Uint8Array(gunzipSync(readFileSync(join(FOLDER, PARTS, file)))).buffer).head;
// The page refuses a city that was made for another shape of its park, and the old skyline stays.
row("T4 each park that stands in a city has its stored one, made for the park as the list gives it, and no other is there", () => {
	const wanted = PARKS.filter(({ id }) => placeOf(id)), files = readdirSync(join(FOLDER, PARTS)).filter(isStored), fileOf = ({ id }) => `city-${id}.bin`;
	const wrong = [...wanted.filter((park) => !files.includes(fileOf(park))).map((park) => `${fileOf(park)} is missing`), ...files.filter((file) => !wanted.some((park) => fileOf(park) === file)).map((file) => `${file} is no park's`),
		...wanted.filter((park) => files.includes(fileOf(park)) && headOf(fileOf(park)).park !== JSON.stringify(park)).map((park) => `${fileOf(park)} was made for another shape of the park`)];
	return [wanted.length > 0 && !wrong.length, wrong.length ? `${wrong.join("; ")}; node to-game.mjs in the builder's folder` : files.join(", ")];
});

// ---- A park asked for again ----
// park-scene.js gives a park that did not come a new address. Only what that address names is asked for anew: a file it loads keeps its own.
row("U26 park/park.mjs loads no other file of the folder, so that asked for anew it is all asked for anew", () => {
	const loads = modulesFrom(FOLDER, [{ file: PAGE, text: `import "./${PARTS}/park.mjs";` }]).map(({ file }) => file);
	return [loads.join() === `${PARTS}/park.mjs`, loads.join(", ")];
});

// ---- Clean files ----
// The game's own comments name the folder its physics came from, as they do in the live game: a drive's path fails only in the builder's files.
row("T12 no file the two pages load names a user of this computer or a place outside this folder, nor the builder's any path of it", () => {
	const own = readdirSync(join(FOLDER, PARTS)).map((file) => `${PARTS}/${file}`), files = [...new Set([PAGE, BUILDER, "app.webmanifest", "version.json", ...pageModules(FOLDER), ...own])];
	const user = new RegExp(`(?<!\\w)${userInfo().username.replace(/[^\w]/g, "\\$&")}(?!\\w)`, "i");
	const wrong = files.flatMap((file) => {
		// Of a stored city its head: the rest is numbers.
		const text = isStored(posix.basename(file)) ? JSON.stringify(headOf(posix.basename(file))) : readText(join(FOLDER, file)), found = [...(file === BUILDER || own.includes(file) ? [/(?<![\w$])[A-Z]:[\\/]+\w[^"'`\n]{0,60}/] : []), /[\\/](?:Users|home)[\\/]\w+/, /\bfile:\/\/[^"'`\s]*/, user].map((pattern) => pattern.exec(text)?.[0]).filter(Boolean);
		// An import starts from the module's own folder, every other address from the page's.
		const away = [...text.matchAll(/(\b(?:from|import)\s*\(?\s*)?["'`(=](\.{1,2}\/[^"'`)?#\s>]*)/g)].filter(([, load, address]) => posix.join(load ? posix.dirname(file) : ".", address).startsWith("..")).map(([, , address]) => address);
		const rooted = [...text.matchAll(/\b(?:src|href)=["']?(\/[^"'\s>]*)/g)].map(([, address]) => address);
		return [...found, ...away, ...rooted].map((what) => `${file}: ${what}`);
	});
	return [!wrong.length, wrong.join("; ") || `${files.length} files`];
});
process.exitCode = failures.length ? 1 : 0;
