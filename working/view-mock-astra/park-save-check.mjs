// node park-save-check.mjs [folder]: own parks are kept on the phone, and nothing saved is lost: not by a text that cannot be read, by a full
// phone, by a newer version's parks, or on the way from the builder to the game. It asks park/parks.mjs, which both pages load.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { PAGE } from "./build-page.mjs";
import { readText } from "./read-text.mjs";
import { checker, loadPage, runWith } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const { row, failures } = checker();
const { PARKS, isOwn, makeShelf } = await import(pathToFileURL(join(FOLDER, "park/parks.mjs")).href);
// The keys as a phone has them, not as the module names them.
const LIST = "count-parks", PICK = "count-park", ASIDE = (number) => `count-parks-aside-${number}`;
// The module warns of each text it cannot read; the rows ask for that many times over.
let warned = 0;
console.warn = () => { warned++; };

// A phone that keeps `texts`. refuses(key, text, count): whether this write, the count-th, throws, as on a full phone. drops: the same, but in silence.
function phone(texts = {}, { refuses = () => false, drops = () => false } = {}) {
	const kept = new Map(Object.entries(texts));
	let count = 0;
	return {
		getItem: (key) => kept.get(key) ?? null,
		setItem(key, text) {
			count++;
			if (refuses(key, text, count)) throw new Error("the phone is full");
			if (!drops(key, text, count)) kept.set(key, String(text));
		},
		get texts() { return Object.fromEntries(kept); },
		get parks() { return JSON.parse(kept.get(LIST)).parks; },
	};
}
// A visit to a page on that phone: its shelf, and how often it had to say that nothing is kept.
function visit(storage) {
	const page = { said: 0 };
	return Object.assign(page, { shelf: makeShelf(storage, () => { page.said++; }) });
}
// An own park as the phone keeps it, written out by hand.
const saved = (number, more = {}) => ({ form: 1, id: `own.${number}`, name: `Park ${number}`, from: "Small park", around: "2S 6C 2S", wall: "rail 99", seats: "short 99", concourse: "", club: "cabin 1", upper: "", roof: "roof 3",
	left: "lawn 4, trees 3", right: "board 1, trees 6", lights: "masts", colors: { seats: "fern", walls: "green" }, changed: {}, fence: { center: 100, left: 80, right: 81, high: 2 }, ...more });
const list = (...parks) => JSON.stringify({ form: 1, next: 1, parks });
const ids = (parks) => parks.map(({ id }) => id).join(" ");
const small = PARKS.find(({ id }) => id === "small"), changed = (park, seats) => ({ ...park, colors: { ...park.colors, seats } });
// Runs named cases, each `() => what is wrong`, "" for nothing. One that throws says so, and the others are still run.
const tried = (body) => { try { return body(); } catch (error) { return error.message; } };
const cases = (name, all) => row(name, () => {
	const wrong = Object.entries(all).map(([what, body]) => [what, tried(body)]).filter(([, said]) => said);
	return [!wrong.length, wrong.map(([what, said]) => `${what}: ${said}`).join("; ") || `${Object.keys(all).length} cases`];
});
const unless = (ok, said) => (ok ? "" : JSON.stringify(said));

const BROKEN = "{ \"form\": 1, \"parks\": [ { \"id\": \"own.7\"", BAD = { ...saved(8), around: "a ring" };
cases("T8 T1 nothing saved is written over by what cannot be read, and new parks are saved again; with no other park picked, Big is", {
	"looking alone writes nothing": () => {
		const texts = { [LIST]: list(saved(1), BAD) }, store = phone(texts), { shelf } = visit(store);
		return unless(ids(shelf.all()) === "own.1" && JSON.stringify(store.texts) === JSON.stringify(texts), store.texts);
	},
	"one park of three": () => {
		const text = list(saved(1), BAD, saved(2)), store = phone({ [LIST]: text }), { shelf, said } = visit(store);
		shelf.keep(shelf.fresh(small));
		return unless(store.texts[ASIDE(1)] === text && ids(store.parks) === "own.9 own.1 own.2" && !said, store.texts);
	},
	...Object.fromEntries([["the whole text", BROKEN], ["a text that is no list", "null"], ["a list of a newer form, readable but for that number", JSON.stringify({ form: 2, next: 4, parks: [saved(3)] })]].map(([what, text]) => [what, () => {
		const store = phone({ [LIST]: text }), page = visit(store);
		page.shelf.keep(page.shelf.fresh(small));
		const again = visit(store).shelf.all();
		return unless(store.texts[ASIDE(1)] === text && again.length === 1 && !page.said, store.texts);
	}])),
	"a park of a newer form stays as it is, and is not shown": () => {
		const newer = { form: 2, id: "own.4", dome: true }, store = phone({ [LIST]: list(saved(1), newer) }), { shelf } = visit(store);
		const shown = ids(shelf.all());
		shelf.keep(changed(shelf.all()[0], "lake"));
		return unless(shown === "own.1" && JSON.stringify(store.parks[1]) === JSON.stringify(newer) && !store.texts[ASIDE(1)] && !shelf.pick("own.4"), store.texts);
	},
	"the picked park is deleted": () => {
		const store = phone({ [LIST]: list(saved(1), saved(2)), [PICK]: "own.1" }), { shelf } = visit(store), putBack = shelf.remove("own.1");
		const gone = ids(store.parks), pick = shelf.picked;
		putBack();
		return unless(gone === "own.2" && pick === "own.1" && store.texts[PICK] === "own.1" && ids(store.parks) === "own.1 own.2", store.texts);
	},
	"a park that is gone already": () => {
		const store = phone({ [LIST]: list(saved(1)) }), { shelf } = visit(store);
		shelf.remove("own.5")();
		return unless(ids(store.parks) === "own.1", store.texts);
	},
	"a phone that keeps nothing": () => {
		const page = visit(phone({}, { refuses: () => true })), first = page.shelf.fresh(small);
		page.shelf.keep(first);
		page.shelf.keep(page.shelf.fresh(small));
		return unless(ids(page.shelf.all()) === "own.2 own.1" && page.said === 1, [page.shelf.all(), page.said]);
	},
	"a phone that may not be read": () => {
		const page = visit({ getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
		page.shelf.keep(page.shelf.fresh(small));
		return unless(page.shelf.all().length === 1 && page.said === 1 && page.shelf.picked === "big" && !page.shelf.pick("small"), [page.shelf.picked, page.said]);
	},
	// "today" is what a phone holds that has no other park picked.
	"T1 nothing saved and a saved \"today\" give Big, and nothing is written": () => [{}, { [PICK]: "today" }].map((texts) => {
		const store = phone(texts), picked = visit(store).shelf.picked;
		return unless(picked === "big" && JSON.stringify(store.texts) === JSON.stringify(texts), [picked, store.texts]);
	}).join(""),
});

const { TL } = loadPage(["tl-physics", "tl-play"], join(FOLDER, PAGE)), { COUNT_PARK } = TL.PlayCount;
// The fence of the rules' own field.
const FIELD_FENCE = { center: COUNT_PARK.radius_at(0), left: COUNT_PARK.radius_at(-45), right: COUNT_PARK.radius_at(45), high: COUNT_PARK.FENCE_H };
const isFieldFence = (fence) => fence && Object.keys(FIELD_FENCE).every((name) => Math.abs(fence[name] - FIELD_FENCE[name]) < 1e-6);
cases("T15 every saved park has its form and its fence: the field's when it had none, its own when it had one", {
	"a new park": () => {
		const store = phone(), { shelf } = visit(store);
		shelf.keep(shelf.fresh(small));
		const { form, fence, from, ...rest } = store.parks[0];
		return unless(form === 1 && isFieldFence(fence) && from === "Small park" && !("line" in rest) && Object.keys(saved(1)).every((name) => name in store.parks[0]), store.parks);
	},
	"an old park without one": () => {
		const { fence: _, form: __, ...old } = saved(1), store = phone({ [LIST]: list(old) }), { shelf } = visit(store), [park] = shelf.all();
		const read = isFieldFence(park?.fence);
		shelf.keep(changed(park, "lake"));
		return unless(read && isFieldFence(store.parks[0].fence) && store.parks[0].form === 1 && store.parks[0].colors.seats === "lake", store.texts);
	},
	"a park with a fence of its own": () => {
		const store = phone({ [LIST]: list(saved(1)) }), { shelf } = visit(store);
		shelf.keep(changed(shelf.all()[0], "lake"));
		return unless(JSON.stringify(store.parks[0].fence) === JSON.stringify(saved(1).fence), store.parks);
	},
});

const nextOn = (texts) => visit(phone(texts)).shelf.fresh(small).id;
cases("T16 the number of a park is never used again", {
	"after the last one is deleted": () => {
		const store = phone(), { shelf } = visit(store);
		for (let i = 0; i < 3; i++) shelf.keep(shelf.fresh(small));
		shelf.remove("own.3");
		const next = visit(store).shelf.fresh(small).id;
		return unless(next === "own.4", next);
	},
	...Object.fromEntries(Object.entries({
		"in the list": [{ [LIST]: list(saved(5)) }, 6], "in a list that cannot be read": [{ [LIST]: BROKEN }, 8], "in the second text laid aside": [{ [ASIDE(1)]: list(saved(2)), [ASIDE(2)]: list(saved(30)) }, 31],
		"in the pick": [{ [LIST]: list(saved(5)), [PICK]: "own.12" }, 13], "in a park of a newer form": [{ [LIST]: list({ form: 2, id: "own.40" }) }, 41], "nowhere": [{}, 1],
	}).map(([where, [texts, number]]) => [where, () => unless(nextOn(texts) === `own.${number}`, nextOn(texts))])),
});

cases("U3 a second text that cannot be read does not write over the first", {
	"two texts": () => {
		const second = `${BROKEN} again`, store = phone({ [LIST]: BROKEN });
		visit(store).shelf.keep(visit(store).shelf.fresh(small));
		store.setItem(LIST, second);
		visit(store).shelf.keep(visit(store).shelf.fresh(small));
		return unless(store.texts[ASIDE(1)] === BROKEN && store.texts[ASIDE(2)] === second, store.texts);
	},
	"the same text twice": () => {
		const store = phone({ [LIST]: BROKEN, [ASIDE(1)]: BROKEN }), { shelf } = visit(store);
		shelf.keep(shelf.fresh(small));
		return unless(store.texts[ASIDE(1)] === BROKEN && !(ASIDE(2) in store.texts) && store.parks.length === 1, store.texts);
	},
});

const isAside = (key) => key.startsWith("count-parks-aside");
cases("U4 when laying aside fails the old text is still there, and the page goes on with what it has", Object.fromEntries(Object.entries({ "it throws": { refuses: isAside }, "it is dropped in silence": { drops: isAside } }).map(([how, fault]) => [how, () => {
	const text = list(saved(1), BAD), store = phone({ [LIST]: text }, fault), page = visit(store);
	page.shelf.keep(page.shelf.fresh(small));
	page.shelf.keep(changed(page.shelf.all()[0], "lake"));
	return unless(JSON.stringify(store.texts) === JSON.stringify({ [LIST]: text }) && ids(page.shelf.all()) === "own.9 own.1" && page.said === 1 && !page.shelf.pick("own.9", page.shelf.all()[0]), [store.texts, page.said]);
}])));

// ---- From the builder to the game ----
// The builder's own answer to a press on "Play here" and its way out to the game, out of its module, with stand-ins for the page around them.
const BUILDER = readText(join(FOLDER, "park/builder.mjs"));
function functionOf(name) {
	const from = BUILDER.indexOf(`function ${name}()`);
	if (from < 0) throw new Error(`park/builder.mjs has no function ${name}`);
	let depth = 0, end = BUILDER.indexOf("{", from);
	do depth += { "{": 1, "}": -1 }[BUILDER[end++]] ?? 0; while (depth && end < BUILDER.length);
	return BUILDER.slice(from, end);
}
const PLAY = ["keptBeside", "playHere", "toGame"].map(functionOf).join("\n"), SORRY = "This phone can't keep your park, so it can't be opened in the game.";
// The build may rename the builder's count of its steps (at, at2), so its name is read off the way back.
const STEPS = /tab\.go\(-\((\w+)\+1\)\)/.exec(BUILDER)?.[1];
const SHELF = /(\w+)\.isElsewhere\(parkNow\(\)\.id\)/.exec(BUILDER)?.[1];    // renamed as well (shelf, shelf3)
const GAME_PAGE = /GAME_PAGE\s*=\s*"([^"]+)"/.exec(BUILDER)?.[1];
// Changes a new park once for each of `steps`, then presses "Play here". steps: seats' colors; none: the ready-made park itself.
// The page is one step into the tab's history. way: whether the game opened it, and how far in it is. went: what it asked of the browser.
function press(store, steps, way = {}) {
	const { shelf } = visit(store), page = { went: [], said: null };
	let park = steps.length ? shelf.fresh(small) : small;
	if (!steps.length) shelf.opened(park);    // as the page does when its card is pressed
	for (const seats of steps) shelf.keep(park = changed(park, seats));
	const before = JSON.stringify(park);
	const { at = 1, ...rest } = way;
	const given = { [SHELF]: shelf, isOwn, parkNow: () => park, say: (text) => { page.said = text; }, GAME_PAGE, isFromGame: true, [STEPS]: at, isLeaving: false, ...rest,
		tab: { go: (steps) => { page.went.push(`back ${-steps}`); } }, location: { replace: (address) => { page.went.push(address); } } };
	runWith(`${PLAY}\nplayHere();`, given);
	return { ...page, isLeaving: given.isLeaving, isSame: JSON.stringify(park) === before };
}
// Opened from the game, the way there is back past the builder's step and the builder itself.
const goes = (store, steps, id) => { const page = press(store, steps); return unless(page.went.join() === "back 2" && page.said === null && store.texts[PICK] === id, [page, store.texts]); };
const stays = (store, steps, pick) => { const page = press(store, steps); return unless(!page.went.length && page.said === SORRY && page.isSame && store.texts[PICK] === pick, [page, store.texts]); };
// A phone that does not keep the park with the second change's color.
const isSecond = (key, text) => key === LIST && text.includes("\"seats\":\"clay\"");
cases("U9 \"Play here\" opens the game only when the phone has the pick and the park as it is on the screen", {
	"an own park": () => goes(phone({ [PICK]: "big" }), ["lake", "clay"], "own.1"),
	"a ready-made park needs only the pick": () => goes(phone({}, { refuses: (key) => key === LIST }), [], "small"),
	"opened by its address": () => {
		const onFirst = press(phone(), [], { isFromGame: false, at: 0 }), further = press(phone(), [], { isFromGame: false });
		return unless(onFirst.went.join() === "index.html" && further.went.join() === "back 1" && further.isLeaving, [onFirst, further]);
	},
	"a phone that keeps nothing": () => stays(phone({ [PICK]: "big" }, { refuses: () => true }), ["lake"], "big") || stays(phone({}, { refuses: () => true }), [], undefined),
	"the park is not kept, the pick could be": () => stays(phone({ [PICK]: "big" }, { refuses: (key) => key === LIST }), ["lake"], "big"),
	"the second change is not kept: the phone has an older form of the park": () => {
		const store = phone({ [PICK]: "big" }, { refuses: isSecond }), said = stays(store, ["lake", "clay"], "big");
		return said || unless(store.parks[0].colors.seats === "lake", store.parks);
	},
	"the second change is dropped in silence": () => stays(phone({ [PICK]: "big" }, { drops: isSecond }), ["lake", "clay"], "big"),
	"the pick is not kept, the park is": () => stays(phone({ [PICK]: "big" }, { refuses: (key) => key === PICK }), ["lake"], "big") || stays(phone({ [PICK]: "big" }, { drops: (key) => key === PICK }), ["lake"], "big"),
});

// ---- Two tabs ----
// Each visit is one of the builder's pages, all on the one phone. opened(): as the page does when a card is pressed.
const big = PARKS.find(({ id }) => id === "big");
const open = (shelf, id) => { const park = shelf.all().find((one) => one.id === id); shelf.opened(park); return park; };
const kept = (store) => store.parks.map(({ id, name, from, colors, upper }) => `${id} ${name}, ${from}, ${colors.seats}, deck "${upper}"`).join("; ");
cases("U23 two tabs that each start a new park: both are kept", {
	"each takes its number before either keeps anything": () => {
		const store = phone(), one = visit(store).shelf, two = visit(store).shelf, a = one.fresh(small), b = two.fresh(big);
		two.keep(changed(b, "fern"));
		one.keep(changed(a, "clay"));
		return unless(kept(store) === "own.1 Your park, Small park, clay, deck \"\"; own.2 Your park 2, Big park, fern, deck \"seats 8, party 1\"", kept(store));
	},
	"a number is taken whether or not a park is ever kept under it": () => {
		const store = phone(), first = visit(store).shelf.fresh(small).id, second = visit(store).shelf.fresh(small).id;
		return unless(first === "own.1" && second === "own.2", [first, second]);
	},
});
cases("U24 a park another tab has changed or deleted is not written over: this tab's is kept beside it, and goes on", {
	"the tab that made it changes it after another has": () => {
		const store = phone(), one = visit(store).shelf, two = visit(store).shelf, made = changed(one.fresh(small), "lake");
		one.keep(made);
		two.keep({ ...two.all()[0], upper: "seats 2" });
		const beside = one.keep(changed(made, "clay"));
		if (!beside) return `written over: ${kept(store)}`;
		const after = one.keep(changed(beside.park, "fern"));
		return unless(beside.how === "changed" && !after && kept(store) === "own.2 Your park 2, Small park, fern, deck \"\"; own.1 Your park, Small park, lake, deck \"seats 2\""
			&& one.pick("own.2", changed(beside.park, "fern")), [beside, after, kept(store)]);
	},
	"two tabs that opened it from the list": () => {
		const store = phone({ [LIST]: list(saved(1)) }), one = visit(store).shelf, two = visit(store).shelf, a = open(one, "own.1"), b = open(two, "own.1");
		two.keep({ ...b, upper: "seats 2" });
		const beside = one.keep(changed(a, "clay"));
		return unless(beside?.park.id === "own.2" && beside.how === "changed" && store.parks.length === 2 && store.parks[1].upper === "seats 2" && store.parks[1].colors.seats === "fern", [beside, kept(store)]);
	},
	"deleted in the other tab": () => {
		const store = phone({ [LIST]: list(saved(1)) }), one = visit(store).shelf, two = visit(store).shelf, a = open(one, "own.1");
		two.remove("own.1");
		const beside = one.keep(changed(a, "clay"));
		return unless(beside?.how === "deleted" && ids(store.parks) === "own.2" && store.parks[0].name === "Your park 2" && store.parks[0].colors.seats === "clay", [beside, kept(store)]);
	},
	"one tab alone: its changes, its undo, and a deletion taken back": () => {
		const store = phone(), { shelf } = visit(store), made = shelf.fresh(small), said = [];
		for (const seats of ["lake", "clay", "lake"]) said.push(shelf.keep(changed(made, seats)));
		shelf.remove(made.id)();
		said.push(shelf.keep(changed(open(shelf, made.id), "clay")));
		return unless(said.every((one) => !one) && ids(store.parks) === "own.1", [said, kept(store)]);
	},
});

// ---- A park with a word the builder does not know ----
// The ready-made park's words, written out by hand.
cases("U25 a park with a word the builder does not know is read with its ready-made park's there, and its text stays until it is changed", {
	"a club, the seats' color and the walls'": () => {
		const bad = saved(1, { from: "Big park", club: "spa 99", colors: { seats: "pink", walls: "pink" } }), store = phone({ [LIST]: list(bad, saved(2)) }), { shelf } = visit(store), [park, other] = shelf.all();
		const read = park.club === "press 2, suites 3, club 3" && park.colors.seats === "lake" && park.colors.walls === "blue" && park.upper === "";
		shelf.keep(changed(other, "lake"));
		const stayed = JSON.stringify(store.parks[1]) === JSON.stringify(bad);
		shelf.keep(changed(park, "clay"));
		return unless(read && stayed && store.parks[0].club === "press 2, suites 3, club 3" && store.parks[0].colors.seats === "clay", [park, stayed, store.parks]);
	},
	"a run, one place, the outfield and the lights": () => {
		const bad = saved(1, { from: "Big park", upper: "dome 3", left: "pool 7", lights: "lasers", changed: { "home.10.club": "spa", "right.2.seats": "pool" } }), { shelf } = visit(phone({ [LIST]: list(bad) })), [park] = shelf.all();
		return unless(park?.upper === "seats 8, party 1" && park.left === "seats 99" && park.lights === "towers" && park.changed["home.10.club"] === "press" && park.changed["right.2.seats"] === "seats"
			&& park.club === "cabin 1", park);
	},
});
row("each text that could not be read or kept was told in the console", () => [warned > 0, `${warned} warnings`]);
process.exitCode = failures.length ? 1 : 0;
