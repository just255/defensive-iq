// node page-check.mjs [folder]: index.html and player/screen.html are exactly what their source files build, the page's markup file
// holds no code, player/player.mjs and player/screen.mjs are built from the files player/src has now, both pages load the same modules,
// and the page paints the player before he is seen.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { appendFileSync, cpSync, existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { ballFiles } from "./ball-art.mjs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { firstDifference, lineOf, MARKER, MARKUP, moduleAddress, modulesFrom, MODULES, PAGE, pageImports, pageModules, pagePieces, PAGES } from "./build-page.mjs";
import { BUILT, BUILT_SCREEN, firstLine, SCREEN } from "./player/sources-hash.mjs";
import { readText } from "./read-text.mjs";
import { anything, checker, loadPage, pageDecl, runWith } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const SOURCES = dirname(MARKUP), NOT_PARTS = [MARKUP, `${SOURCES}/README.md`];
const SHOWN = 100;   // characters of the code found, in a message
const LINKS = ["icon", "apple-touch-icon", "manifest"];   // the only files the page's head may name
const { row, failures } = checker();

// Whether the <link> `tag` names only files of LINKS: every word of its rel, which may hold several. As in a browser, the
// first rel counts, and an attribute that only ends in "rel" is another one.
function isHeadLink(tag) {
	const attributes = tag.replace(/^<[a-z]+/i, "").matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g);
	const rel = [...attributes].find(([, name]) => name.toLowerCase() === "rel");
	const words = (rel?.slice(2).find((value) => value !== undefined) ?? "").toLowerCase().split(/\s+/).filter(Boolean);
	return words.length > 0 && words.every((word) => LINKS.includes(word));
}

// The code in the markup: anything inside a script or a style element but the markers and the one import map, a file the page
// would load beside itself, and code in an attribute.
function codeIn(markup) {
	let importMaps = 0;
	const found = [], say = (at, what) => found.push(`${MARKUP} line ${lineOf(markup, at)}: ${what}`);
	for (const { index, 1: tag, 2: attributes, 3: body } of markup.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)(?:<\/\1\s*>|$)/gi)) {
		const own = body.replace(MARKER, "").replace(MODULES, "").trim();
		if (/\b(?:src|href)\s*=/i.test(attributes)) say(index, `<${tag}${attributes}> loads a file`);
		if (/\btype\s*=\s*["']?importmap\b/i.test(attributes)) {
			JSON.parse(own);
			if (++importMaps > 1) say(index, `<${tag}${attributes}> is a second import map`);
		} else if (own) say(index, `<${tag}${attributes}> holds ${JSON.stringify(own.slice(0, SHOWN))}`);
	}
	// Whole tags: a ">" inside quotes does not end one.
	for (const { index, 0: tag, 1: name } of markup.matchAll(/<([a-z][a-z0-9-]*)(?:"[^"]*"|'[^']*'|[^"'>])*>/gi)) {
		const names = tag.replace(/"[^"]*"|'[^']*'/g, '""'), start = JSON.stringify(tag.slice(0, SHOWN));
		if (/[\s"'/](?:on[a-z]+|style|srcdoc)\s*=/i.test(names) || /\bjavascript:/i.test(tag)) say(index, `code in an attribute: ${start}`);
		if (/^(?:iframe|object|embed)$/i.test(name) || (/^link$/i.test(name) && !isHeadLink(tag))) say(index, `${start} loads a file`);
	}
	return found;
}

for (const one of PAGES) row(`${one.page} is what its files build`, () => {
	const page = readText(join(FOLDER, one.page)), pieces = pagePieces(FOLDER, one), difference = firstDifference(page, pieces, one);
	const stale = firstDifference(page.replace("</title>", " </title>"), pieces, one);   // a wrong version: one space more in the built page
	return [!difference && stale, difference ? `${difference}. Code goes in the files, then: node build-page.mjs` : stale ? "" : "NOT CAUGHT: a stale page"];
});
row(`player/${BUILT} is built from the files player/src has now`, () => {
	const player = join(FOLDER, "player"), [first] = readText(join(player, BUILT)).split("\n", 1), fresh = first === firstLine(player);
	return [fresh, !fresh && "player/src has changed since the build: npm ci in player/ if it was never done, then: node player/build.mjs"];
});
row(`player/${BUILT_SCREEN} is built from the files player/src/${SCREEN} has now`, () => {
	const player = join(FOLDER, "player"), [first] = readText(join(player, BUILT_SCREEN)).split("\n", 1), fresh = first === firstLine(player, BUILT_SCREEN);
	const copy = mkdtempSync(join(tmpdir(), "count-screen-")), folder = join("src", SCREEN);
	try {
		cpSync(join(player, folder), join(copy, folder), { recursive: true });
		appendFileSync(join(copy, folder, "main.mjs"), "\n");   // a wrong version: a file changed since the build
		const caught = first !== firstLine(copy, BUILT_SCREEN);
		return [fresh && caught, !fresh ? `player/src/${SCREEN} has changed since the build: node player/build.mjs, then: node build-page.mjs` : caught ? "" : "NOT CAUGHT: a stale module"];
	} finally {
		rmSync(copy, { recursive: true });
	}
});
row("the markup file holds no script or style code", () => {
	const found = codeIn(readText(join(FOLDER, MARKUP)));
	return [!found.length, found.join("; ")];
});
row("each cast sign defines every id it uses inside its own SVG", () => {
	const markup = readText(join(FOLDER, MARKUP)), missing = [];
	const signs = [...markup.matchAll(/<svg\b[^>]*\sclass=["']cast-sign["'][^>]*>[\s\S]*?<\/svg>/g)];
	for (const { index, 0: sign } of signs) {
		const ids = new Set([...sign.matchAll(/\sid=["']([^"']+)["']/g)].map(([, id]) => id));
		for (const [, id] of sign.matchAll(/(?:url\(#|\bhref=["']#)([^)"']+)/g)) {
			if (!ids.has(id)) missing.push(`${MARKUP} line ${lineOf(markup, index)}: missing #${id}`);
		}
	}
	return [signs.length > 0 && !missing.length, missing.length ? missing.join("; ") : `${signs.length} signs`];
});
row(`every file in ${SOURCES}/ is a part of the page`, () => {
	const parts = new Set([...NOT_PARTS, ...pagePieces(FOLDER).map(({ file }) => file)]);
	const files = readdirSync(join(FOLDER, SOURCES), { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
		.map((f) => relative(FOLDER, join(f.parentPath, f.name)).replaceAll("\\", "/"));
	const unused = files.filter((file) => !parts.has(file));
	return [!unused.length, unused.length ? `no marker in ${MARKUP} names ${unused.join(", ")}` : `${files.length} files`];
});
row("every module the page loads is there, the ones inside modules too", () => {
	const files = pageModules(FOLDER), missed = ["geom/batting.mjs", "geom/swing-geom.mjs", `player/${BUILT}`].filter((file) => !files.includes(file));
	return [!missed.length, missed.length ? `not found from the page's imports: ${missed.join(", ")}` : files.join(", ")];
});
const builtPage = join(FOLDER, PAGE);
// ---- The modules' addresses: a new page must never run with an old module the phone kept.
const importMap = (page = builtPage) => JSON.parse(readText(page).match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const servedVersion = () => JSON.parse(readText(join(FOLDER, "version.json"))).version;
// Whether the import map of `page` gives `modules`, the ones that page loads, and nothing else here, the version of version.json.
function hasVersions(page, modules) {
	const map = importMap(page), version = servedVersion(), wanted = modules.map((file) => `./${file}`);
	const own = Object.keys(map).filter((key) => !/^https?:/.test(map[key]));
	const wrong = [...new Set([...wanted, ...own])].filter((key) => !wanted.includes(key) || map[key] !== `${key}?v=${version}`);
	return [wanted.length > 0 && !wrong.length, wrong.length ? `not ?v=${version}: ${wrong.map((key) => `${key} -> ${map[key]}`).join(", ")}` : `${wanted.length} modules, v${version}`];
}
row("the import map gives every module the page loads, and nothing else here, the version of version.json", () => hasVersions(builtPage, pageModules(FOLDER)));
row("U5 the builder's page gives every module it loads the version of version.json, and loads each piece in park/", () => {
	const file = "park-builder.html", page = join(FOLDER, file), modules = [...new Set(modulesFrom(FOLDER, [{ file, text: readText(page) }]).map((one) => one.file))];
	// The game's own are not the builder's; what they share with it is. A helper it starts beside the page is no import: the page's text names it.
	const helpers = [...readText(builtPage).matchAll(/new Worker\(`\.\/park\/([\w.-]+)/g)].map(([, name]) => name), missing = helpers.filter((name) => !existsSync(join(FOLDER, "park", name)));
	const unused = readdirSync(join(FOLDER, "park")).filter((name) => !["parks.mjs", "park.mjs", "light.mjs", "people.mjs", "city.mjs", ...helpers].includes(name) && !/^city-.*\.(bin|webp)$/.test(name) && !modules.includes(`park/${name}`)), [ok, told] = hasVersions(page, modules);
	return [ok && !unused.length && !missing.length, [told, missing.length && `not there: ${missing.join(", ")}`, unused.length && `not loaded: ${unused.join(", ")}`, (!ok || unused.length || missing.length) && "after a change or a new version: node to-game.mjs in the builder's folder"].filter(Boolean).join("; ")];
});
// Where a browser goes for `specifier`, imported by the script at `by` in the page at `page`: the HTML standard's "resolve a module
// specifier". The specifier is made a whole address first, from the importer's own; the map's keys and addresses start from the page.
function resolved(specifier, by, page, map) {
	const whole = (text, base) => /^(?:\.{0,2}\/|[a-z][a-z0-9+.-]*:)/i.test(text) ? new URL(text, base).href : text;
	const asked = whole(specifier, by), keys = Object.keys(map).sort((a, b) => (whole(a, page) < whole(b, page) ? 1 : -1));   // the longest that fits comes first
	for (const key of keys) {
		const from = whole(key, page), to = new URL(map[key], page).href;
		if (from === asked) return to;
		if (from.endsWith("/") && asked.startsWith(from)) return new URL(asked.slice(from.length), to).href;
	}
	return asked;
}
row("each import, inside modules too, goes to the address with the version, wherever the page is opened", () => {
	const map = importMap(), version = servedVersion(), imports = pageImports(FOLDER), modules = pageModules(FOLDER), wrong = [];
	for (const page of ["https://site.example/repo/working/game/index.html?v=1&level=hs", "https://copy.example/", "http://127.0.0.1:8000/proof/?mode=derby"]) {
		const wanted = (file) => new URL(`${file}?v=${version}`, page).href;
		for (const { by, address, file } of imports) {
			const to = resolved(address, modules.includes(by) ? wanted(by) : page, page, map);
			if (to !== wanted(file)) wrong.push(`${by} asks for ${address} and gets ${to}`);
		}
	}
	return [imports.length > 0 && !wrong.length, wrong.join("; ") || `${imports.length} imports from 3 addresses`];
});
// Two addresses for one module would load it twice, or leave the player's screen with an old one the phone kept.
row(`both pages get player/${BUILT} at one address with the version, and three at one address`, () => {
	const site = "https://site.example/repo/working/game/", file = `player/${BUILT}`, wanted = `${site}${file}?v=${servedVersion()}`;
	// What a page gets with `map` for its import of the player and for "three".
	const got = (one, map) => {
		const page = new URL(one.page, site).href, { by, address } = pageImports(FOLDER, one).find((found) => found.file === file);
		return [resolved(address, pageModules(FOLDER, one).includes(by) ? new URL(by, site).href : page, page, map), resolved("three", page, page, map)];
	};
	const [game, screen] = PAGES, [player, three] = got(game, importMap(join(FOLDER, game.page))), map = importMap(join(FOLDER, screen.page));
	const wrong = (own) => got(screen, own).filter((address, i) => address !== [wanted, three][i]).join(", ");
	const cases = { "another version": { ...map, [moduleAddress(file, screen)]: `${moduleAddress(file, screen)}?v=0` }, "another three": { ...map, three: `${map.three}?` } };
	const missed = Object.keys(cases).filter((name) => !wrong(cases[name])), found = wrong(map);
	return [player === wanted && /^https:/.test(three) && !found && !missed.length, [player !== wanted && `${game.page} gets ${player}`, found && `${screen.page} gets ${found}`, missed.length && `NOT CAUGHT: ${missed.join("; ")}`].filter(Boolean).join(" | ") || `${player}, ${three}`];
});
const HARD_HIT_MPH = pageDecl(builtPage, 'HARD_HIT_MPH');
const BARREL_EDGES = pageDecl(builtPage, 'BARREL_EDGES');
const barrel = pageDecl(builtPage, 'barrel', { BARREL_EDGES, mix: (a, b, f) => a + (b - a) * f });
const checkedNumbers = pageDecl(builtPage, 'resultNumbers', { barrel,
	RESULT_COLORS: pageDecl(builtPage, 'RESULT_COLORS'),
	RESULT_LIMITS: pageDecl(builtPage, 'RESULT_LIMITS', { HARD_HIT_MPH }) });
for (const [raw, text, color] of [
	[59.94, '59.9', '#ff7a66'], [59.96, '60.0', '#f5f5eb'], [60, '60.0', '#f5f5eb'],
	[94.94, '94.9', '#f5f5eb'], [94.96, '95.0', '#9edcb7'], [95, '95.0', '#9edcb7']
]) {
	row(`exit speed ${raw} is colored as ${text} mph`, () => {
		const n = checkedNumbers({ exit_mph: raw, launch_deg: 12 });
		return [n.speed === text && n.speedColor === color, JSON.stringify(n)];
	});
}
for (const [raw, text, color] of [
	[-.6, -1, '#ff7a66'], [-.4, 0, '#f5f5eb'], [0, 0, '#f5f5eb'], [7.49, 7, '#f5f5eb'],
	[7.5, 8, '#9edcb7'], [8, 8, '#9edcb7'], [32, 32, '#9edcb7'], [32.49, 32, '#9edcb7'],
	[32.5, 33, '#f5f5eb'], [50, 50, '#f5f5eb'], [50.49, 50, '#f5f5eb'], [50.5, 51, '#ff7a66']
]) {
	row(`launch angle ${raw} is colored as ${text}°`, () => {
		const n = checkedNumbers({ exit_mph: 97, launch_deg: raw });
		return [n.angle === text && n.angleColor === color, JSON.stringify(n)];
	});
}
row('the exit speed uses the real barrel decision', () => [
	checkedNumbers({ exit_mph: 98, launch_deg: 26 }).barrel &&
	!checkedNumbers({ exit_mph: 97.96, launch_deg: 26 }).barrel &&
	!checkedNumbers({ exit_mph: 98, launch_deg: 25.9 }).barrel
]);
row('the card paints both colors, barrel weight, and the unrounded launch line', () => {
	const nodes = new Map(), $ = id => {
		if (!nodes.has(id)) nodes.set(id, { style: {}, toggles: {}, attributes: {},
			classList: { toggle(key, val) { $(id).toggles[key] = val; } },
			setAttribute(key, val) { this.attributes[key] = val; } });
		return nodes.get(id);
	};
	const paintLaunchLine = pageDecl(builtPage, 'paintLaunchLine', { $, PI: Math.PI, sin: Math.sin, cos: Math.cos });
	const paint = pageDecl(builtPage, 'paintNumbers', { $, resultNumbers: checkedNumbers, paintLaunchLine });
	const contact = { contact: true, exit_mph: 98, launch_deg: 29.4 };
	paint(contact);
	const [fromX, fromY, toX, toY] = $('launch-line').attributes.d.match(/[\d.]+/g).map(Number);
	const angle = Math.atan2(fromY - toY, toX - fromX) * 180 / Math.PI;
	const good = !$('result-numbers').hidden && $('exit-speed').textContent === '98.0 mph'
		&& $('exit-speed').style.color === '#9edcb7' && $('exit-speed').toggles.barrel
		&& $('launch').style.color === '#9edcb7' && $('launch-angle').textContent === '29°'
		&& Math.abs(angle - 29.4) < 1e-10;
	paint({ contact: false });
	return [good && $('result-numbers').hidden, `line angle ${angle}°`];
});
const placement = loadPage([], builtPage, ['page/main/tag-placement.js']);
placement.mix = (a, b, f) => a + (b - a) * f;
placement.clamp = pageDecl(builtPage, 'clamp');
row('both tags fit around a 25 px baseball with the pitch mark underneath it', () => {
	const { placeReviewTags } = placement;
	const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
	const covers = (a, { x, y, r }) => Math.hypot(Math.max(a.left - x, x - a.right, 0), Math.max(a.top - y, y - a.bottom, 0)) < r;
	const plate = { x: 240, y: 286, r: 25 }, tap = { x: 274, y: 298, r: 4 }, ball = { x: 241, y: 282, r: 25 };
	const card = { left: 8, top: 48, right: 326, bottom: 102 };
	const field = { width: 334, height: 440, balls: [ball], circles: [ball, plate, tap], blocks: [card], soft: [], hidesBat: () => 0 };
	const tags = [plate, tap].map(mark => ({ mark, width: 93, height: 21 }));
	const picks = placeReviewTags(tags, field);
	return [picks.length === 2 && !overlaps(picks[0].box, picks[1].box) && picks.every(({ box }) =>
		!overlaps(box, card) && field.circles.every(c => !covers(box, c))), JSON.stringify(picks.map(({ box }) => box))];
});
row('two off-field marks still get tags with a blocked edge and no completely clear placement', () => {
	const { placeReviewTags, nearestFieldEdge } = placement;
	const width = 160, height = 90, marks = [{ x: 45, y: -45, r: 25 }, { x: 130, y: -15, r: 4 }];
	const tags = marks.map(mark => ({ mark, edge: nearestFieldEdge(mark, width, height), width: 100, height: 24 }));
	const picks = placeReviewTags(tags, { width, height, balls: [], circles: marks,
		blocks: [{ left: 0, top: 0, right: width, bottom: height }], soft: [], hidesBat: () => 0 });
	return [picks.length === 2 && picks.every(({ line, box }) => line.from.y === 5 && box.left >= 0 && box.right <= width
		&& box.top >= 0 && box.bottom <= height), JSON.stringify(picks.map(({ box }) => box))];
});

// ---- The player: when the page paints him, and his size on the bases.
const mainPart = (name) => readText(join(FOLDER, SOURCES, "main", name));
// The calls of `names` that `text` makes, in their order, with the menu open or not.
function callsOf(text, open, names) {
	const calls = [], note = (name) => [name, () => { calls.push(name); return anything; }];
	runWith(text, { ...Object.fromEntries(names.map(note)), menu: { open }, game: { counted: false }, history: { state: null }, query: new URLSearchParams() });
	return calls.join(", ");
}
row("he is painted before the page shows him, and behind the menu the page does not wait for it", () => {
	const opening = mainPart("open-page.js"), showMenu = String(pageDecl(builtPage, "showMenu"));
	const seen = {
		"opened on a game": callsOf(opening, false, ["dressPlayer", "finishPaint", "newGame", "resize"]),
		"opened on the menu": callsOf(opening, true, ["dressPlayer", "finishPaint", "newGame", "showMenu"]),
		"from the menu to a game": callsOf(`${showMenu}\nshowMenu(false);`, true, ["finishPaint", "nextAtBat", "resize"]),
		"back to the menu": callsOf(`${showMenu}\nshowMenu(true);`, false, ["finishPaint", "nextAtBat", "resize"]),
	};
	const wanted = {
		"opened on a game": "dressPlayer, finishPaint, newGame, resize", "opened on the menu": "dressPlayer, showMenu",
		"from the menu to a game": "finishPaint, nextAtBat, resize", "back to the menu": "nextAtBat, resize",
	};
	const wrong = Object.keys(wanted).filter((when) => seen[when] !== wanted[when]);
	return [!wrong.length, wrong.map((when) => `${when}: ${seen[when]}, not ${wanted[when]}`).join("; ")];
});
row("the batter on the bases keeps his own size, and the small players get the fielders'", () => {
	const SMALL = 1.05, men = (count) => Array.from({ length: count }, () => { const man = { size: 1, scale: { setScalar(size) { man.size = size; } } }; return man; });
	const fielders = men(7), runners = men(4), sizes = (list) => list.map(({ size }) => size).join(" ");
	runWith(`${pageDecl(builtPage, "placeField")}\nplaceField();`, { fielders, runners, FIELDER_SCALE: SMALL });
	const saw = `fielders ${sizes(fielders)}, runners ${sizes(runners)}`;
	return [saw === `fielders ${Array(7).fill(SMALL).join(" ")}, runners 1 ${Array(3).fill(SMALL).join(" ")}`, saw];
});
// ---- The timing bar and the review's order of drawing ----
row("N6 the timing bar: its green sits at the pitch's best moment and the mark at that plus his miss, so a swing on time is in the green at every place", () => {
	const wrong = [], paintTiming = String(pageDecl(builtPage, "paintTiming")), given = { Math, mode: "live", clamp: pageDecl(builtPage, "clamp"), TIMING_BAR_RANGE_MS: pageDecl(builtPage, "TIMING_BAR_RANGE_MS") };
	// The green runs from 47 to 53% of the bar, moved by --best; the bar is 300 ms wide.
	const isGreen = /#86c8a1 calc\(47% \+ var\(--best, 0%\)\) calc\(53% \+ var\(--best, 0%\)\)/.test(readText(join(FOLDER, SOURCES, "styles/feedback.css")));
	for (const bestMs of [-14.89, -12.26, 0, 12.26, 14.89]) for (const [timingMs, words] of [[0, "0 ms"], [-30, "30 ms early"], [30, "30 ms late"]]) {
		const elements = {}, $ = (id) => elements[id] ??= { style: { setProperty(name, value) { this[name] = value; } } };
		runWith(`${paintTiming}\npaintTiming(swing);`, { ...given, $, swing: { timingMs, bestMs } });
		const mark = parseFloat($("timing-marker").style.left), best = parseFloat($("timing-track").style["--best"]), said = $("timing-error").textContent;
		const inGreen = mark >= 47 + best && mark <= 53 + best;
		if (Math.abs(best - bestMs / 3) > 1e-9 || Math.abs(mark - 50 - (bestMs + timingMs) / 3) > 1e-9 || said !== words || inGreen !== (timingMs === 0)) wrong.push(`best ${bestMs}, ${timingMs} ms off: the green moved ${best}%, the mark at ${mark}%, "${said}"`);
	}
	return [isGreen && !wrong.length, `${isGreen ? "" : "the green does not follow --best; "}15 swings, ${wrong.length} wrong${wrong.length ? `; ${wrong[0]}` : ""}`];
});
row("N12 the review draws the plate mark after the ball and the bat in Work the Count, and at contact under the bat elsewhere", () => {
	const drawReview = String(pageDecl(builtPage, "drawReview")), DRAWN = { markBall: "ball", drawPitchMark: "mark", drawReviewContact: "bat" };
	const order = (mode, contact) => {
		const calls = [], notes = Object.fromEntries(Object.entries(DRAWN).map(([name, what]) => [name, () => { calls.push(what); }]));
		runWith(`${drawReview}\ndrawReview(pitch, swing, play);`, { ...notes, mode, swing: { contact: { contact } }, play: contact });
		return `${mode}, ${contact ? "contact" : "a miss"}: ${calls.join(", ")}`;
	};
	const seen = [order("slow", true), order("slow", false), order("live", true), order("live", false), order("derby", true)].join("; ");
	return [seen === "slow, contact: ball, bat, mark; slow, a miss: bat, mark; live, contact: ball, mark, bat; live, a miss: bat, mark; derby, contact: ball, mark, bat", seen];
});
// Record the crossing separately from the bat and ball at impact.
function crossingPaint(kind, scale) {
	const crossing = { x: 110, y: 73 }, pitch = { crossing, type: { color: "#abcdef" }, flightMs: 400 };
	const swing = kind === "take" ? null : { point: { x: 30, y: 55 }, contact: { kind, contact: kind !== "miss", t_contact: .3 } };
	const play = kind === "in_play" ? {} : null, marks = [], ballFace = {};
	const BALL_R = pageDecl(builtPage, "BALL_R", { IN: pageDecl(builtPage, "IN"), ZONE_WIDTH_IN: 17 });
	const ctx = { save() {}, restore() {}, setLineDash() {}, drawImage(image, x, y, w, h) {
		marks.push({ ball: image === ballFace, x: x + w / 2, y: y + h / 2, rx: w / 2, ry: h / 2 });
	} };
	const parts = ["reviewMark", "reviewBallMark", "drawReviewBall", "drawPitchMark", "drawReview"];
	const code = parts.map(name => String(pageDecl(builtPage, name))).join("\n");
	runWith(code + "\ndrawReview(pitch, swing, play);", {
		pitch, swing, play, game: { play }, ctx, ballFace, BALL_R, mode: "live", baseball: { visible: false }, Number, Math,
		ahead: () => true, screen: p => p, screenRadius: (p, r) => p === crossing ? r * scale : NaN,
		trail: () => marks.push("path"),
		ellipse: (g, x, y, rx, ry, fill, stroke) => marks.push({ x, y, rx, ry, fill, stroke })
	});
	return { marks, crossing, radius: BALL_R * scale, color: pitch.type.color };
}
row("the crossing has the ball's projected radius at both camera scales", () => {
	const views = [320, 845].map(scale => crossingPaint("take", scale));
	return [views.every(({ marks, crossing, radius }) => {
		const m = marks.at(-1);
		return m.x === crossing.x && m.y === crossing.y && m.rx === radius && m.ry === radius;
	}), JSON.stringify(views)];
});
row("the ball covers the path on takes and misses, a translucent pitch circle marks contact including fouls", () => {
	const cases = ["take", "miss", "foul", "swinging_strike", "in_play"];
	const wrong = cases.filter(kind => {
		const { marks, color, radius } = crossingPaint(kind, 540);
		if (kind === "take" || kind === "miss") return marks.length !== 2 || marks[0] !== "path" || !marks[1].ball;
		const circles = marks.filter(m => m !== "path");
		return circles.length !== 2 || circles[0].fill !== color + "8c" || circles[1].stroke !== color
			|| circles.some(m => m.rx !== radius || m.ry !== radius);
	});
	return [!wrong.length, (wrong.length ? wrong : cases).join(", ")];
});
row("ball-art.mjs matches the logo, icon and signs, with unique clip IDs on the page", () => {
	const stale = ballFiles(FOLDER).filter(({ source, output }) => source !== output).map(({ file }) => file);
	const ids = Array.from(readText(builtPage).matchAll(/<clipPath\b[^>]*\bid="([^"]+)"/g), m => m[1]);
	return [!stale.length && ids.length === new Set(ids).size && ids.filter(id => id.endsWith("-ball-round")).length === 6,
		JSON.stringify({ stale, ids })];
});

process.exitCode = failures.length ? 1 : 0;
