// node leaderboard-check.mjs [page]: the leaderboard's rules, the player's saved derby rounds, the rivals' played scores, and the real
// people's typed ones.
import { readFileSync } from "node:fs";
import { argPage, loadPage } from "./tl-blocks.mjs";

const { Leaderboard, DerbyRounds, Rivals, Friends, Lineup } = loadPage(["shared-save", "lineup", "leaderboard-board", "leaderboard-rounds", "leaderboard-rivals", "leaderboard-friends"], argPage());
const people = JSON.parse(readFileSync(new URL("leaderboard/people.json", import.meta.url), "utf8"));
let failed = 0;
function row(name, ok, seen = "") {
	failed += ok ? 0 : 1;
	console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : `: ${JSON.stringify(seen)}`}`);
}
// What `run` returns, and what it warned about.
function warned(run) {
	const warn = console.warn, warnings = [];
	console.warn = (text) => { warnings.push(text); };
	try { return { made: run(), warnings }; } finally { console.warn = warn; }
}
const man = (id, feet, homers = 10, longest = 400, kind = "computer") => ({ id, name: `Man ${id}`, kind, feet, homers, longest, best: 2 });
const ids = (rows) => rows.map((r) => r.id).join();
const places = (rows) => rows.map((r) => r.place).join();

// Rank. The better man comes second each time, so an order left alone fails.
const feet = Leaderboard.rank([man("a", 4000), man("b", 4001)]);
row("more feet rank first", ids(feet) === "b,a" && places(feet) === "1,2", feet);
const homers = Leaderboard.rank([man("a", 4000, 9), man("b", 4000, 10)]);
row("the same feet: more homers rank first", ids(homers) === "b,a" && places(homers) === "1,2", homers);
const longest = Leaderboard.rank([man("a", 4000, 10, 440), man("b", 4000, 10, 441)]);
row("the same feet and homers: the longest homer ranks first", ids(longest) === "b,a" && places(longest) === "1,2", longest);
const tied = Leaderboard.rank([man("d", 3000), man("b", 4000), man("c", 4000), man("a", 5000)]);
row("equal men share a place, keep their order, and the next place skips", ids(tied) === "a,b,c,d" && places(tied) === "1,2,2,4", tied);
const unknown = Leaderboard.rank([man("a", 4000, null, null), man("b", 4000, 1, null), man("c", 4000, 0, 0)]);
row("a number not known counts as 0", ids(unknown) === "b,a,c" && places(unknown) === "1,2,2" && unknown[1].homers === null, unknown);
const given = [man("a", 1), man("b", 2)];
Leaderboard.rank(given);
row("ranking leaves the rows it was given alone", ids(given) === "a,b" && !("place" in given[0]), given);

// The neighbors.
const five = Leaderboard.rank([man("a", 5), man("b", 4), man("c", 3), man("d", 2), man("e", 1)]);
row("the first man's neighbors are the top three", ids(Leaderboard.around(five, "a")) === "a,b,c", Leaderboard.around(five, "a"));
row("a man in the middle is in the middle", ids(Leaderboard.around(five, "c")) === "b,c,d", Leaderboard.around(five, "c"));
row("the last man's neighbors are the bottom three", ids(Leaderboard.around(five, "e")) === "c,d,e", Leaderboard.around(five, "e"));
row("a board of two shows both", ids(Leaderboard.around(five.slice(0, 2), "b")) === "a,b", Leaderboard.around(five.slice(0, 2), "b"));
let refused = "";
try { Leaderboard.around(five, "nobody"); } catch (error) { refused = error.message; }
row("asking for a man who is not on the board says so", refused.includes("nobody"), refused);
const ordinals = [1, 2, 3, 4, 10, 11, 12, 13, 21, 22, 23, 101, 111].map(Leaderboard.ordinal).join(" ");
row("ordinals", ordinals === "1st 2nd 3rd 4th 10th 11th 12th 13th 21st 22nd 23rd 101st 111th", ordinals);

// The sources.
const computers = { name: "computers", rows: () => [man("a", 5000), man("c", 3000)] }, friends = { name: "friends", rows: () => [man("pal", 4000, 9, 420, "friend")] };
const both = Leaderboard.rank(Leaderboard.collect([computers, friends]));
row("a friend from a second source ranks between the computers", ids(both) === "a,pal,c" && both[1].kind === "friend", both);
const down = warned(() => Leaderboard.collect([computers, { name: "online", rows() { throw Error("no network"); } }, friends]));
row("a source that fails is warned about by name and the others show", ids(down.made) === "a,c,pal" && down.warnings.length === 1 && /online.*no network/.test(down.warnings[0]), down);
const bad = warned(() => Leaderboard.collect([{ name: "online", rows: () => [{ ...man("x", 1), name: "" }, { ...man("y", 1), feet: NaN }, { ...man("z", 1), feet: "900" }, null, man("ok", 1)] }]));
row("a row with no name or no finite feet is dropped with a warning", ids(bad.made) === "ok" && bad.warnings.length === 4, bad);

// His saved rounds. `count-derby` is version 51's own book, which holds one best of each number.
const OLD_KEY = "count-derby", KEY = "count-derby-rounds";
// A phone holding the texts `start`, by key: `texts` are the ones saved in turn, and `full` makes saving fail.
const shelf = (start = {}) => {
	const kept = new Map(Object.entries(start));
	return { kept, texts: [], full: false, getItem: (k) => kept.get(k) ?? null, setItem(k, v) {
		if (this.full) throw Error("full");
		kept.set(k, v);
		this.texts.push(v);
	} };
};
const round = (total, best = 2) => ({ outs: 10, feet: total, homers: 5, longest: 430, streak: 0, best, streaks: [2] });
const phone = shelf({ [OLD_KEY]: "version 51's book" }), mine = DerbyRounds.book(phone);
row("he has no row before any round", mine.mine(0).length === 0, mine.mine(0));
for (const total of [500, 1200, 300, 900, 100, 1100, 700, 200, 1000, 400, 800, 600]) mine.add(round(total), "Dante Rivers", "2026-12-17");
const TOP_TEN = "1200,1100,1000,900,800,700,600,500,400,300", kept = (book) => book.rounds.map((r) => r.feet).join();
row("the best 10 of 12 rounds are kept, the worst two gone", kept(mine) === TOP_TEN, mine.rounds);
const again = DerbyRounds.book(phone);
row("a refresh keeps them", kept(again) === TOP_TEN, again.rounds);
row("a round is saved as its four numbers, who and when", phone.kept.get(KEY).startsWith('{"version":1,"rounds":[{"feet":1200,"homers":5,"longest":430,"best":2,"by":"Dante Rivers","date":"2026-12-17"},'), phone.kept.get(KEY));
row("version 51's own book is never written", phone.kept.get(OLD_KEY) === "version 51's book" && [...phone.kept.keys()].sort().join() === `${OLD_KEY},${KEY}`, [...phone.kept]);
const [lower] = again.mine(1199), [same] = again.mine(1200), [higher] = again.mine(19231);
row("an older record below his best round changes nothing", lower.feet === 1200 && lower.homers === 5 && lower.by === "Dante Rivers" && lower.id === "you" && lower.kind === "you" && lower.name === "You", lower);
row("an older record equal to his best round keeps the round's numbers", same.homers === 5, same);
row("an older record above his best round shows its feet and nothing else", higher.feet === 19231 && [higher.homers, higher.longest, higher.best].every((n) => n === null) && higher.id === "you" && !higher.by, higher);
const onlyOld = DerbyRounds.book(shelf()).mine(19231);
row("an older record alone gives him a row", onlyOld.length === 1 && onlyOld[0].feet === 19231 && onlyOld[0].homers === null, onlyOld);
for (const [what, text] of [["nonsense", "{nonsense"], ["an older version", '{"version":0,"rounds":[]}'], ["no version", '{"rounds":[]}'], ["a round with no feet", '{"version":1,"rounds":[{"homers":1,"longest":400,"best":1}]}']]) {
	const spoiled = shelf({ [KEY]: text }), opened = warned(() => DerbyRounds.book(spoiled));
	row(`a store holding ${what} warns and starts empty`, opened.warnings.length === 1 && opened.made.rounds.length === 0, opened);
	opened.made.add(round(800), "Ray Okafor", "2026-12-17");
	row(`after ${what}, the next round saves`, kept(DerbyRounds.book(spoiled)) === "800", [...spoiled.kept]);
}
const full = warned(() => {
	const book = DerbyRounds.book({ getItem: () => null, setItem() { throw Error("full"); } });
	book.add(round(800), "Ray Okafor", "2026-12-17");
	return book;
});
row("a full store warns and the round lasts until the page closes", full.warnings.length === 1 && full.warnings[0].includes("full") && full.made.mine(0)[0].feet === 800, full);

// The typed rows that are his own: of a round saved on this phone.
const OWN_KEY = "count-derby-own-rows", BY = "Dante Rivers";
const typedRow = { id: "example", name: "Example Player", kind: "friend", feet: 500, homers: 5, longest: 430, best: null, by: BY };
const friend = { ...typedRow, id: "pal", name: "Example Friend", feet: 900 };
// A phone with one saved round of `total` feet, opened on the typed rows as the derby does it.
const player = (total, by = BY, store = shelf()) => {
	const book = DerbyRounds.book(store);
	book.add(round(total), by, "2026-12-17");
	book.claim([typedRow, friend]);
	return { book, store };
};
const his = player(500), shows = (book, rows = [typedRow, friend]) => ids(book.others(rows));
row("the typed row of a round saved here is left out, and a friend's stays", shows(his.book) === "pal", his.book.others([typedRow, friend]));
const closed = Leaderboard.rank(Leaderboard.collect([computers, { name: "typed", rows: () => his.book.others([typedRow, friend]) }, { name: "his", rows: () => his.book.mine(0) }]));
row("he is on the board once, and the places close up", ids(closed) === "a,c,pal,you" && places(closed) === "1,2,3,4", closed);
for (let i = 1; i <= DerbyRounds.KEEP; i++) his.book.add(round(500 + i), BY, "2026-12-18");
const later = DerbyRounds.book(his.store);
row("it stays his after better rounds push the round out, a refresh and a new typed score", !later.rounds.some((r) => r.feet === 500) && shows(later, [{ ...typedRow, feet: 7000 }, friend]) === "pal", [later.rounds, [...his.store.kept]]);
row("another phone's rounds leave both typed rows", shows(player(501).book) === "example,pal");
row("the same feet with another hitter leave it too", shows(player(500, "Ray Okafor").book) === "example,pal");
const spoiledOwn = warned(() => DerbyRounds.book(shelf({ [OWN_KEY]: "{nonsense" })));
row("a spoiled list of his rows warns and the typed rows stay", spoiledOwn.warnings.length === 1 && shows(spoiledOwn.made) === "example,pal", spoiledOwn);
const fullOwn = warned(() => player(500, BY, { getItem: () => null, setItem() { throw Error("full"); } }).book);
row("a full store warns, and his row is left out until the page closes", fullOwn.warnings.length === 2 && /ownRows.*full/.test(fullOwn.warnings[1]) && shows(fullOwn.made) === "pal", fullOwn);

// Two tabs open on one phone: each reads the lists at its own load.
const DAY = "2026-12-26", third = { ...typedRow, id: "third", feet: 300 };
const listOf = (...totals) => JSON.stringify({ version: 1, rounds: totals.map((total) => ({ feet: total, homers: 5, longest: 430, best: 2, by: BY, date: DAY })) });
const rowsOf = (...ownRows) => JSON.stringify({ version: 1, ownRows });
const plays = (book, ...totals) => totals.forEach((total) => book.add(round(total), BY, DAY));
const holds = (name, seen, want) => row(name, JSON.stringify(seen) === JSON.stringify(want), { seen, want });
const tabs = (start) => { const store = shelf(start); return { store, a: DerbyRounds.book(store), b: DerbyRounds.book(store) }; };
{
	const { store, a, b } = tabs();
	plays(b, 900, 500);
	plays(a, 700);
	holds("two tabs: both keep their rounds, in order, and his row is the best of them", [store.kept.get(KEY), a.mine(0)[0].feet], [listOf(900, 700, 500), 900]);
	plays(b, 700);
	holds("the same numbers from two tabs are two rounds", store.kept.get(KEY), listOf(900, 700, 700, 500));
}
{
	const { store, a, b } = tabs();
	plays(b, 1000, 950, 850, 750, 650, 450, 350, 250, 150, 50);
	plays(a, 550);
	holds("ten rounds from one tab and a better one from the other: the worst of all goes", store.kept.get(KEY), listOf(1000, 950, 850, 750, 650, 550, 450, 350, 250, 150));
}
{
	const { store, a, b } = tabs({ [KEY]: listOf(900, 500) });
	b.claim([friend]);
	a.claim([typedRow]);
	holds("two tabs: both keep the typed rows they found to be his", [store.kept.get(OWN_KEY), shows(a)], [rowsOf("pal", "example"), ""]);
}
{
	const { store, a, b } = tabs({ [KEY]: listOf(900, 500, 300) });
	const { warnings } = warned(() => {
		store.full = true;
		plays(a, 400, 200);
		a.claim([typedRow]);
		store.full = false;
	});
	plays(b, 1000);
	b.claim([friend]);
	plays(a, 100);
	a.claim([third]);
	const room = [store.kept.get(KEY), store.kept.get(OWN_KEY)];
	plays(a, 50);
	holds("a full phone, then room again: what waited joins the newest lists, once", [warnings.length, ...room, store.kept.get(KEY)],
		[3, listOf(1000, 900, 500, 400, 300, 200, 100), rowsOf("pal", "example", "third"), listOf(1000, 900, 500, 400, 300, 200, 100, 50)]);
}
{
	const { store, a } = tabs({ [KEY]: listOf(900, 500), [OWN_KEY]: rowsOf("old") });
	store.kept.clear();
	plays(a, 700);
	a.claim([typedRow]);
	holds("lists cleared while the page is open: the page's own are written", [store.kept.get(KEY), store.kept.get(OWN_KEY)], [listOf(900, 700, 500), rowsOf("old", "example")]);
}
// A list with a higher version number is a newer page's.
const NEWER = { [KEY]: '{"version":2,"rounds":[]}', [OWN_KEY]: '{"version":2,"ownRows":[]}' }, spoil = (store, texts) => Object.entries(texts).forEach(([key, text]) => store.kept.set(key, text));
for (const [when, start, held, after] of [["there at the start", NEWER, "800,500", [800, 600, 500, 400]], ["arriving while the page is open", { [KEY]: listOf(900) }, "900,800,500", [800, 600, 500, 400]]]) {
	const store = shelf(start);
	let left, holding, his, book;
	const { warnings } = warned(() => {
		book = DerbyRounds.book(store);
		spoil(store, NEWER);
		plays(book, 800, 500);
		book.claim([typedRow]);
		left = [store.kept.get(KEY), store.kept.get(OWN_KEY)];
		holding = kept(book);
		his = shows(book);
	});
	spoil(store, { [KEY]: listOf(600), [OWN_KEY]: rowsOf("pal") });
	plays(book, 400);
	book.claim([{ ...third, feet: 400 }]);
	holds(`a newer page's lists ${when} are left alone and said once each, and what waited joins them once they can be read`, [left, warnings.length, holding, his, store.kept.get(KEY), store.kept.get(OWN_KEY)],
		[[NEWER[KEY], NEWER[OWN_KEY]], 2, held, "pal", listOf(...after), rowsOf("pal", "example", "third")]);
}
for (const [what, ofRounds, ofRows] of [["nonsense", "{oops", "{oops"], ["lists of an older version", '{"version":0,"rounds":[]}', '{"version":0,"ownRows":[]}']]) {
	const { store, a } = tabs({ [KEY]: listOf(900, 500), [OWN_KEY]: rowsOf("old") });
	spoil(store, { [KEY]: ofRounds, [OWN_KEY]: ofRows });
	const { warnings } = warned(() => { plays(a, 700); a.claim([typedRow]); });
	holds(`${what} arriving while the page is open: what the page holds is written over it`, [warnings.length, store.kept.get(KEY), store.kept.get(OWN_KEY)], [2, listOf(900, 700, 500), rowsOf("old", "example")]);
}
{
	const store = shelf(), book = DerbyRounds.book(store);
	plays(book, 500, 900);
	book.claim([typedRow]);
	book.claim([typedRow]);
	plays(book, 700);
	book.claim([typedRow, friend]);
	holds("one tab writes at each round and at each new row, and at nothing else", store.texts, [listOf(500), listOf(900, 500), rowsOf("example"), listOf(900, 700, 500), rowsOf("example", "pal")]);
}

// The rivals' scores, as played (leaderboard/rivals.mjs).
const rivals = Rivals?.rows ?? [], whole = (n) => Number.isInteger(n) && n >= 0;
row("11 rivals, each the best of 10 rounds", rivals.length === 11 && Rivals.ROUNDS === 10, Rivals);
const typed = ({ id, no, name, from, power, contact, timing }) => JSON.stringify({ id, no, name, from, power, contact, timing });
row("they are the men of people.json, with the ratings typed there", rivals.map(typed).join() === people.map(typed).join(), rivals.map(typed));
row("every one of them is marked a computer", rivals.length > 0 && rivals.every((r) => r.kind === "computer"), rivals.map((r) => r.kind));
row("none has the id or the name of one of the nine hitters", !rivals.some((r) => Lineup.PLAYERS.some((p) => p.id === r.id || p.name === r.name)), ids(rivals));
row("their ratings are whole, 0 to 99", rivals.every((r) => [r.power, r.contact, r.timing].every((n) => whole(n) && n <= 99)), rivals.map(typed));
row("their scores are whole", rivals.every((r) => Leaderboard.SCORES.every((score) => whole(r[score]))), rivals);
row("a rival has homers exactly when he has a longest one", rivals.every((r) => r.homers > 0 === r.longest > 0), rivals);
row("no rival has more feet than his homers could give", rivals.every((r) => r.feet <= r.homers * r.longest), rivals);

// The real people's scores, typed by hand (leaderboard/friends.js). There may be none.
const real = Friends.rows, taken = [...rivals, ...real].map((r) => r.id).concat(DerbyRounds.ME.id);
row("every real person has an id, a name, the kind friend and finite feet", real.every((r) => r.id && r.name && r.kind === "friend" && Number.isFinite(r.feet)), real);
row("no real person has the id of a rival, of another one or of the player", new Set(taken).size === taken.length, taken);
console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;
