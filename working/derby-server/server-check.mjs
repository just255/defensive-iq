// node server-check.mjs: the friends server, called as a phone calls it, on a database in memory. No network: Google's keys are made
// here. Expected values are typed, not read from the server's settings.
import { generateKeyPairSync, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { inspect } from "node:util";
import { checker } from "../view-mock-astra/tl-blocks.mjs";
import { newDatabase } from "./d1-on-node.mjs";
import { homerRange } from "./homer-range.mjs";
import { newCode } from "./secrets.mjs";
import { GAMES } from "./settings.mjs";
import worker from "./worker.mjs";

const { check, passed, failures } = checker();
const row = (name, ok, seen) => check(name, Boolean(ok), ok ? "" : JSON.stringify(seen));
const ADDRESS = "203.0.113.77", ADDRESS_6 = "2001:db8:7:7::77", NETWORK_6 = "2001:db8:7:7", PAGE = "https://just255.github.io", CLIENT = "test-client-id", DAY = 24 * 60 * 60 * 1000;
const START = Date.parse("2026-12-20T15:00:00Z");
let clock = START;
Date.now = () => clock;

// What `run` gives, and what is printed while it runs, by any way the console has. All of it is kept for a search at the end, a
// printed object with everything in it.
const everyLine = [];
async function printed(run) {
	const from = everyLine.length, screen = { ...console };
	for (const way of Object.keys(console)) console[way] = (...words) => { everyLine.push(words.map((word) => typeof word === "string" ? word : inspect(word, { depth: 9 })).join(" ")); };
	try { return { made: await run(), lines: everyLine.slice(from) }; } finally { Object.assign(console, screen); }
}

// ---- A server of its own for each group of rows ----
// Every call goes through here, so its answer, its key and what it printed are all searched at the end. `everyKey` has those the server
// gave, a private link's too; `everySent` those a call carried.
const everyAnswer = [], everyKey = [], everySent = new Set();
function newServer(more = {}) {
	const asked = {};
	// `allowed` calls for each key, then no more.
	const limiter = (name, allowed = Infinity) => ({ async limit({ key }) {
		const seen = asked[name] ??= {};
		seen[key] = (seen[key] ?? 0) + 1;
		return { success: seen[key] <= allowed };
	} });
	const db = newDatabase();
	const env = { DB: db, KEEP_DAYS: 365, NEW_PLAYERS_BY_ADDRESS: limiter("new", more.newPlayers), WRITES_BY_ADDRESS: limiter("address", more.byAddress), ROWS_BY_ADDRESS: limiter("rows", more.rows),
		WRITES_BY_KEY: limiter("key", more.byKey), GOOGLE_CLIENT_ID: CLIENT, GOOGLE_PEPPER: "test-pepper", ...more.env };
	async function send(name, { body, key, headers = {}, raw } = {}) {
		const [method, path] = name.split(" ");
		if (key) everySent.add(key);
		const { made: answer } = await printed(() => worker.fetch(new Request(`https://friends.example${path}`, { method, body: raw ?? (body && JSON.stringify(body)),
			duplex: "half", headers: { "CF-Connecting-IP": ADDRESS, Origin: PAGE, ...(key && { Authorization: `Bearer ${key}` }), ...headers } }), env));
		const text = await answer.text();
		everyAnswer.push({ name, text, headers: JSON.stringify([...answer.headers]) });
		const made = text ? JSON.parse(text) : null;
		for (const secret of [made?.key, made?.link]) if (secret) everyKey.push(secret);
		return { status: answer.status, headers: answer.headers, ...made };
	}
	const daily = (at) => printed(() => worker.scheduled({ scheduledTime: at }, env));
	return { db, env, asked, send, daily, make: (nickname = ["iron", "hawk"]) => send("POST /player", { body: { nickname } }) };
}
// A sound round: 3 homers, two of them in a row.
const ROUND = { game: "derby", feet: 1240, homers: 3, longest: 450, best: 2, by: "Dante Rivers", date: "2026-12-20" };
const rowsOf = async (server, ...codes) => (await server.send("POST /rows", { body: { codes } })).players;
const refused = (answer, status, word) => answer.status === status && answer.error.includes(word) && /^[A-Z].*\.$/.test(answer.error);

// ---- Players ----
{
	const server = newServer(), hawk = await server.make(), bear = await server.make(["lucky", "bear"]);
	row("a new player gets a code, his name and a key", hawk.status === 200 && /^HAWK-[2-9B-DF-HJKMNP-TWXZ][2-9][2-9B-DF-HJKMNP-TWXZ]{2}$/.test(hawk.code) && hawk.name === "Iron Hawk" && hawk.key.length === 64, hawk);
	// 5,000 of the 140,608 codes a word has: about 89 come twice.
	const codes = Array.from({ length: 5000 }, () => newCode(["iron", "hawk"])), any = "23456789BCDFGHJKMNPQRSTWXZ";
	const used = [0, 1, 2, 3].map((place) => [...new Set(codes.map((code) => code.slice(5)[place]))].sort().join(""));
	row("of 5,000 codes the second character is always a digit, the others are any but 0, 1, the vowels, L, V and Y, and few come twice", codes.every((code) => /^HAWK-.{4}$/.test(code)) && used.join() === [any, "23456789", any, any].join() && new Set(codes).size > 4800, [used, new Set(codes).size]);
	for (const [what, nickname] of [["a word not in the lists", ["iron", "dude"]], ["the two words the wrong way round", ["hawk", "iron"]], ["one word", ["iron"]], ["a third word", ["iron", "hawk", "hudson"]], ["free text", "Iron Hawk"]]) {
		const answer = await server.make(nickname);
		row(`a nickname with ${what} is refused`, refused(answer, 400, "nickname"), answer);
	}
	const extra = await server.send("POST /player", { body: { nickname: ["iron", "hawk"], realName: "Hudson" } });
	row("a field the call does not take is refused, and not repeated", refused(extra, 400, "only nickname") && !extra.error.includes("realName"), extra);
	const me = await server.send("GET /player", { key: hawk.key });
	row("who am I: the key gives the code and the name", me.code === hawk.code && me.name === "Iron Hawk" && me.google === false, me);
	const renamed = await server.send("PUT /player/nickname", { key: hawk.key, body: { nickname: ["cosmic", "otter"] } }), players = await rowsOf(server, hawk.code, bear.code);
	const [seen, other] = [hawk, bear].map(({ code }) => players.find((player) => player.code === code));
	row("a new nickname shows to friends, the code stays, and no one else changes", renamed.name === "Cosmic Otter" && seen.name === "Cosmic Otter" && seen.code === hawk.code && other.name === "Lucky Bear", [renamed, seen, other]);
	for (const [what, key, word] of [["no key", undefined, "needs"], ["a wrong key", "ab".repeat(32), "opens no player"], ["the friend code as the key", hawk.code, "needs"]]) {
		const answer = await server.send("POST /round", { key, body: ROUND });
		row(`${what} writes nothing`, refused(answer, 401, word) && (await rowsOf(server, hawk.code))[0].rounds.length === 0, answer);
	}
	// The same random numbers twice: the second player would get the first one's code.
	const { getRandomValues } = crypto;
	let calls = 0;
	crypto.getRandomValues = (array) => array instanceof Uint32Array && ++calls < 3 ? array.fill(7) : getRandomValues.call(crypto, array);
	const [first, second] = [await server.make(), await server.make()];
	delete crypto.getRandomValues;
	row("a code that is taken is never given twice", first.code === "HAWK-9999" && second.status === 200 && second.code !== first.code, [first.code, second]);
}

// ---- Rounds ----
{
	const server = newServer(), hawk = await server.make(), bear = await server.make(["lucky", "bear"]);
	const play = (more = {}) => server.send("POST /round", { key: hawk.key, body: { ...ROUND, ...more } });
	const best = async () => (await rowsOf(server, hawk.code))[0].rounds[0];
	const first = await play(), { status, headers, ...answer } = first;
	row("a first round is kept", JSON.stringify(answer) === JSON.stringify({ kept: true, round: ROUND }) && JSON.stringify(await best()) === JSON.stringify(ROUND), [first, await best()]);
	const worse = await play({ feet: 1239 });
	row("a worse round does not replace it, and the answer says which is kept", worse.kept === false && worse.round.feet === 1240 && (await best()).feet === 1240, worse);
	const same = await play({ by: "Sam Whitlock" });
	row("an equal round does not replace it", same.kept === false && (await best()).by === "Dante Rivers", same);
	const longer = await play({ longest: 451, by: "Ray Okafor", best: 1 });
	row("the board's rank decides: the same feet and homers with a longer homer replaces it, whole", longer.kept === true && JSON.stringify(await best()) === JSON.stringify({ ...ROUND, longest: 451, by: "Ray Okafor", best: 1 }), [longer, await best()]);
	row("another player's round is his own", (await rowsOf(server, bear.code))[0].rounds.length === 0);

	const no = async (what, more, word) => {
		const answer = await play({ feet: 9000, homers: 20, longest: 455, best: 4, ...more });
		row(`refused: ${what}`, refused(answer, 400, word) && (await best()).feet === 1240, answer);
	};
	await no("feet as text", { feet: "9000" }, "feet must be");
	await no("homers not whole", { homers: 20.5 }, "homers must be");
	await no("a negative streak", { best: -1 }, "best must be");
	await no("no longest", { longest: null }, "longest must be");
	await no("a homer farther than any", { longest: 481, feet: 9100 }, "longest home run");
	await no("a homer shorter than the wall", { homers: 1, feet: 326, longest: 326, best: 1 }, "longest home run");
	await no("a longest with no homer", { homers: 0, feet: 0, longest: 400, best: 0 }, "longest home run");
	await no("more feet than the homers can give", { feet: 9101 }, "feet do not fit");
	await no("fewer feet than the homers must give", { feet: 455 + 19 * 327 - 1 }, "feet do not fit");
	await no("feet with no homer", { homers: 0, feet: 400, longest: 0, best: 0 }, "feet do not fit");
	await no("a longest over the feet", { homers: 1, feet: 400, longest: 401, best: 1 }, "feet do not fit");
	await no("a streak over the homers", { best: 21 }, "streak is longer");
	await no("20 homers in 10 outs with no two in a row", { best: 1 }, "streak is too short");
	await no("a hitter not in the game", { by: "Hudson" }, "hitter");
	await no("a computer player as the hitter", { by: "Boone Maddox" }, "hitter");
	await no("a game with no board", { game: "chess" }, "no board");
	await no("words after the day", { date: "2026-12-20 hi" }, "date");
	clock = Date.parse("2027-02-28T15:00:00Z");
	await no("a day that does not exist", { date: "2027-02-30" }, "date");
	clock = START;
	await no("a day before the derby", { date: "2026-12-16" }, "date");
	await no("a day two days ahead", { date: "2026-12-22" }, "date");
	await no("a note beside the numbers", { note: "hi" }, "only");
	const none = await server.send("POST /round", { key: bear.key, body: { ...ROUND, feet: 0, homers: 0, longest: 0, best: 0 } });
	row("a round with no homer is a round", none.kept === true, none);
	const edge = await play({ feet: 455 + 19 * 327, homers: 20, longest: 455, best: 2, date: "2026-12-21" });
	row("the fewest feet 20 homers can give are taken, and a phone whose day has begun", edge.kept === true, edge);

	// Another phone's better round lands between the look and the write.
	const { prepare } = server.db;
	let between = true;
	server.db.prepare = (sql) => {
		if (between && sql.startsWith("INSERT INTO rounds")) {
			between = false;
			prepare("UPDATE rounds SET feet = 9000").bind().run();
		}
		return prepare(sql);
	};
	const late = await play({ feet: 8000, homers: 20, longest: 455, best: 4 });
	row("of two phones at once the better round stays", late.kept === false && (await best()).feet === 9000, [late, await best()]);

	const found = homerRange(), { min, max } = GAMES.derby.homer;
	row("every homer the game's physics gives fits the limits, with little to spare", found.homers > 1000 && min <= found.wall && found.wall - min <= 10 && found.min >= min && found.max <= max && max - found.max <= 30, { found, min, max });
}

// ---- Reading rows ----
{
	const server = newServer(), hawk = await server.make();
	const answer = await server.send("POST /rows", { body: { codes: ["BEAR-2222", hawk.code, hawk.code] } });
	row("unknown codes are left out, and a man asked for twice comes once", answer.status === 200 && answer.players.length === 1 && JSON.stringify(answer.players[0]) === JSON.stringify({ code: hawk.code, name: "Iron Hawk", rounds: [] }), answer);
	row("a code typed in small letters is the same code", (await rowsOf(server, ` ${hawk.code.toLowerCase()} `))[0]?.code === hawk.code);
	row("no codes, no players", (await rowsOf(server)).length === 0);
	const codes = (n) => Array(n).fill("BEAR-2222"), fifty = await server.send("POST /rows", { body: { codes: codes(50) } }), more = await server.send("POST /rows", { body: { codes: codes(51) } });
	row("50 codes are answered, 51 refused", fifty.status === 200 && refused(more, 400, "at most 50"), [fifty, more]);
	const wrong = await server.send("POST /rows", { body: { codes: hawk.code } });
	row("codes must be a list", refused(wrong, 400, "list"), wrong);
}

// ---- Saved data ----
{
	const server = newServer(), hawk = await server.make(), bear = await server.make();
	const save = (basedOn, data, key = hawk.key) => server.send("PUT /saved", { key, body: { basedOn, data } }), saved = (key = hawk.key) => server.send("GET /saved", { key });
	const none = await saved(), one = await save(0, "first"), two = await save(1, "second \"quoted\" \n é"), read = await saved();
	row("saved data comes back as it was sent, its version counting up", none.version === 0 && none.data === null && one.version === 1 && two.version === 2 && read.version === 2 && read.data === "second \"quoted\" \n é", [none, one, two, read]);
	const stale = await save(1, "from the other phone");
	row("a stale write is refused with the newer data, and changes nothing", refused(stale, 409, "changed") && stale.version === 2 && stale.data.startsWith("second") && (await saved()).data === read.data, stale);
	const again = await save(0, "a phone that thinks it is first"), ahead = await save(7, "from nowhere");
	row("so is a first write over saved data, and one based on a version that never was", again.status === 409 && ahead.status === 409 && (await saved()).version === 2, [again, ahead]);
	row("another player's saved data is his own", (await saved(bear.key)).data === null);
	const full = await save(2, "\"".repeat(16 * 1024)), over = await save(3, "x".repeat(16 * 1024 + 1)), wide = await save(3, "é".repeat(8 * 1024 + 1)), huge = await save(3, "x".repeat(200 * 1024));
	row("16 KB are kept, more are refused", full.version === 3 && refused(over, 413, "16 KB") && refused(wide, 413, "16 KB") && refused(huge, 413, "too long"), [full, over, wide, huge]);
	const [odd, text, keyless] = [await save("3", "x"), await save(3, { friends: [] }), await server.send("GET /saved")];
	row("a version that is no number, data that is no text, and a call with no key are refused", refused(odd, 400, "basedOn") && refused(text, 400, "text") && keyless.status === 401, [odd, text, keyless]);
}

// ---- The private link ----
{
	const server = newServer(), hawk = await server.make(), bear = await server.make(["lucky", "bear"]);
	const linkFor = async (man) => (await server.send("POST /link", { key: man.key, body: {} })).link, open = (link) => server.send("POST /key", { body: { link } });
	const opens = async (key) => (await server.send("GET /player", { key })).code;
	await server.send("PUT /saved", { key: hawk.key, body: { basedOn: 0, data: "his stats" } });
	const first = await linkFor(hawk), [one, two] = [await open(first), await open(first)], there = await server.send("GET /saved", { key: one.key });
	row("a phone that opens the link gets a key of its own to the same player, each time", first.length === 64 && one.code === hawk.code && one.name === "Iron Hawk" && there.data === "his stats" && two.code === hawk.code && new Set([first, hawk.key, one.key, two.key]).size === 4, [first, one, two]);
	const asKey = [];
	for (const name of ["GET /player", "DELETE /player", "GET /saved", "POST /link", "DELETE /key"]) asKey.push((await server.send(name, { key: first, ...(name.startsWith("POST") && { body: {} }) })).status);
	row("the link's key does nothing else, and a phone's key is no link", asKey.join() === "401,401,401,401,401" && refused(await open(hawk.key), 401, "opens no player") && await opens(hawk.key) === hawk.code, asKey);
	const his = await linkFor(bear), second = await linkFor(hawk), old = await open(first), bears = await open(his);
	row("a new link ends the old one, and no one else's; the phones stay", refused(old, 401, "newer link") && (await open(second)).code === hawk.code && bears.code === bear.code && await opens(one.key) === hawk.code, old);
	for (const [what, link] of [["a code", hawk.code], ["a number", 7], ["a list", [second]]]) row(`${what} as the link is refused`, refused(await open(link), 400, "link"));

	const out = await server.send("DELETE /key", { key: one.key });
	row("signing one phone out stops its key and no other", out.signedOut === hawk.code && await opens(one.key) === undefined && await opens(two.key) === hawk.code && await opens(hawk.key) === hawk.code, out);
	const phones = [bear.key, bears.key];
	while (phones.length < 10) phones.push((await open(his)).key);
	await opens(phones[0]);
	await opens(phones[2]);
	const eleventh = (await open(his)).key, twelfth = (await open(his)).key, left = [];
	for (const key of [...phones, eleventh, twelfth]) left.push(await opens(key) === bear.code ? 1 : 0);
	row("ten phones have a key; the 11th and the 12th each end the one unused longest, and no one else's", left.join("") === "101011111111" && await opens(hawk.key) === hawk.code, left);
	await server.send("DELETE /player", { key: bear.key });
	const after = [];
	for (const key of [bear.key, phones[5], twelfth]) after.push(await opens(key));
	row("erase me ends all his keys and his link", after.every((code) => code === undefined) && refused(await open(his), 401, "erased") && server.db.dump().keys.every(({ code }) => code === hawk.code), after);

	const alone = await server.make(), only = await server.send("DELETE /key", { key: alone.key });
	row("the only way in to a player is not dropped, and the answer speaks of no Google", refused(only, 409, "private link") && !/google/i.test(only.error) && await opens(alone.key) === alone.code, only);
	const back = await linkFor(alone), last = await server.send("DELETE /key", { key: alone.key });
	row("with a link made, the last phone can sign out, and he comes back by it", last.status === 200 && (await open(back)).code === alone.code, last);
	const tight = newServer({ byKey: 2 }), man = await tight.make(), { link } = await tight.send("POST /link", { key: man.key, body: {} }), tries = [];
	for (let i = 0; i < 3; i++) tries.push((await tight.send("POST /key", { body: { link } })).status);
	row("opening one link is limited, whoever does it", tries.join() === "200,200,429" && !Object.keys(tight.asked.key).includes(link), tries);
}

// ---- Google sign-in ----
const google = generateKeyPairSync("rsa", { modulusLength: 2048 }), stranger = generateKeyPairSync("rsa", { modulusLength: 2048 });
const SUB = "112233445566778899000", part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function tokenOf(nonce, more = {}, { head = {}, by = google } = {}) {
	const signed = `${part({ alg: "RS256", kid: "key-1", ...head })}.${part({ iss: "https://accounts.google.com", aud: CLIENT, sub: SUB, nonce, exp: clock / 1000 + 3600, email: "kid@example.com", ...more })}`;
	return `${signed}.${sign("sha256", Buffer.from(signed), by.privateKey).toString("base64url")}`;
}
let published = [{ ...google.publicKey.export({ format: "jwk" }), kid: "key-1", alg: "RS256", use: "sig" }], keyReads = 0, googleIsUp = true;
globalThis.fetch = async (url) => {
	if (url !== "https://www.googleapis.com/oauth2/v3/certs") throw new Error(`the test has no network: ${url}`);
	if (!googleIsUp) throw new Error("no answer");
	keyReads++;
	return Response.json({ keys: published }, { headers: { "Cache-Control": "public, max-age=20000, must-revalidate" } });
};
const nonceFrom = async (server) => (await server.send("POST /google/nonce", { body: {} })).nonce;
async function signIn(server, key, { claims, how, keep } = {}) {
	return server.send("POST /google", { key, body: { token: tokenOf(await nonceFrom(server), claims, how), ...(keep && { keep }) } });
}
{
	const server = newServer(), hawk = await server.make();
	await server.send("PUT /saved", { key: hawk.key, body: { basedOn: 0, data: "his stats" } });
	const nobody = await signIn(server);
	row("a Google account with no player, on a phone with none: nothing to join", refused(nobody, 404, "No player"), nobody);
	const joined = await signIn(server, hawk.key);
	row("signing in on a phone with a player joins the two, with no new key", joined.status === 200 && joined.code === hawk.code && joined.google === true && !("key" in joined), joined);
	const token = tokenOf(await nonceFrom(server)), second = await server.send("POST /google", { body: { token } });
	const there = await server.send("GET /saved", { key: second.key });
	row("on a second phone the player comes back, with a key of its own that opens his saved data", second.code === hawk.code && second.key !== hawk.key && there.data === "his stats", [second, there]);
	const replayed = await server.send("POST /google", { body: { token } });
	row("the same token again is refused: its nonce is used up", refused(replayed, 401, "used already") && !replayed.key, replayed);
	const repeat = await signIn(server, second.key);
	row("signing in again on a joined phone changes nothing", repeat.code === hawk.code && !("key" in repeat) && server.db.dump().keys.length === 2, repeat);

	const no = async (what, word, how) => {
		const keys = server.db.dump().keys.length, answer = await signIn(server, undefined, how);
		row(`refused: a token ${what}`, refused(answer, 401, word) && server.db.dump().keys.length === keys, answer);
	};
	await no("that has expired", "expired", { claims: { exp: clock / 1000 - 1 } });
	await no("with no end", "expired", { claims: { exp: undefined } });
	await no("made for another app", "another app", { claims: { aud: "someone-else" } });
	await no("made by someone else", "did not make it", { claims: { iss: "https://accounts.example.com" } });
	await no("signed with another key", "signature", { how: { by: stranger } });
	await no("signed by a key Google does not publish", "did not sign", { how: { by: stranger, head: { kid: "key-9" } } });
	await no("that says it needs no signature", "way Google signs", { how: { head: { alg: "none" } } });
	await no("with a nonce the server never gave", "used already", { claims: { nonce: "cd".repeat(32) } });
	await no("with no nonce", "nonce", { claims: { nonce: undefined } });
	await no("with no account", "account", { claims: { sub: "" } });
	const garbage = await server.send("POST /google", { body: { token: "not.a.token" } });
	row("text that is no token is refused", refused(garbage, 401, "not a Google token"), garbage);
	const slow = tokenOf(await nonceFrom(server));
	clock += 10 * 60 * 1000;
	const tooSlow = await server.send("POST /google", { body: { token: slow } });
	row("a sign-in that took ten minutes is refused", refused(tooSlow, 401, "too long"), tooSlow);

	const reads = keyReads;
	await signIn(server, hawk.key);
	row("Google's keys are read once and kept", keyReads === reads, [reads, keyReads]);
	published = [{ ...stranger.publicKey.export({ format: "jwk" }), kid: "key-2", alg: "RS256", use: "sig" }];
	const turned = await signIn(server, hawk.key, { how: { by: stranger, head: { kid: "key-2" } } });
	row("a new key of Google's is found", turned.status === 200, turned);
	clock += DAY;
	googleIsUp = false;
	const { made: down, lines } = await printed(() => signIn(server, hawk.key, { how: { by: stranger, head: { kid: "key-2" } } }));
	row("with Google out of reach the sign-in says so, and the log too", refused(down, 503, "could not be reached") && lines.some((line) => line.includes("no answer")), [down, lines]);
	googleIsUp = true;
	published = [{ ...google.publicKey.export({ format: "jwk" }), kid: "key-1", alg: "RS256", use: "sig" }];
	clock = START;
}
{
	const server = newServer(), hawk = await server.make(), bear = await server.make(["lucky", "bear"]);
	await signIn(server, hawk.key);
	const before = JSON.stringify(server.db.dump().players), nonce = await nonceFrom(server), token = tokenOf(nonce);
	const asked = await server.send("POST /google", { key: bear.key, body: { token } });
	row("a phone and an account with a player each: the answer names both, and nothing changes", refused(asked, 409, "Choose") && asked.phone.code === bear.code && asked.phone.name === "Lucky Bear" && asked.google.code === hawk.code && JSON.stringify(server.db.dump().players) === before, asked);
	const odd = await server.send("POST /google", { key: bear.key, body: { token, keep: "both" } });
	row("keep must be one of the two", refused(odd, 400, "keep"), odd);
	const taken = await server.send("POST /google", { key: bear.key, body: { token, keep: "google" } }), old = await server.send("GET /player", { key: bear.key });
	row("keep the account's: the same token gives a key to him, and the phone's player is still there", taken.code === hawk.code && taken.key && old.code === bear.code && old.google === false, [taken, old]);
	const kept = await signIn(server, bear.key, { keep: "phone" }), other = await server.send("GET /player", { key: hawk.key });
	row("keep the phone's: the account moves to him, and the other player is still there with his keys", kept.code === bear.code && kept.google === true && !("key" in kept) && other.code === hawk.code && other.google === false, [kept, other]);
	const another = await signIn(server, bear.key, { claims: { sub: "998877" } });
	row("a player joined to one account is not quietly moved to another", refused(another, 409, "Unlink") && (await signIn(server)).code === bear.code, another);

	const unlinked = await server.send("DELETE /google", { key: bear.key }), gone = await signIn(server);
	row("unlinked, the account opens no player, and the phone still does", unlinked.google === false && gone.status === 404 && (await server.send("GET /player", { key: bear.key })).code === bear.code, [unlinked, gone]);
}
{
	const server = newServer(), hawk = await server.make();
	await signIn(server, hawk.key);
	const last = await server.send("DELETE /key", { key: hawk.key }), back = await signIn(server);
	row("the last phone can sign out of a player joined to Google, who comes back by it", last.status === 200 && back.code === hawk.code && back.key, [last, back]);
	const spare = await signIn(server);
	await server.send("DELETE /google", { key: back.key });
	const dropped = await server.send("DELETE /key", { key: spare.key });
	row("with no Google and two keys, one can go", dropped.status === 200, dropped);
	const third = await server.send("DELETE /key", { key: back.key });
	row("and the other is then the only way in", third.status === 409, third);
	await signIn(server, back.key);
	for (let i = 0; i < 10; i++) await signIn(server);
	row("phones that come in by Google count toward the ten too", server.db.dump().keys.length === 10 && (await server.send("GET /player", { key: back.key })).status === 401, server.db.dump().keys.length);
}
{
	const server = newServer({ env: { GOOGLE_CLIENT_ID: undefined } }), hawk = await server.make();
	const { made, lines } = await printed(() => server.send("POST /google/nonce", { body: {} }));
	const { made: token } = await printed(() => server.send("POST /google", { key: hawk.key, body: { token: tokenOf("x") } }));
	row("with no client id set, Google sign-in says it is off and the rest works", refused(made, 503, "not switched on") && token.status === 503 && lines[0].includes("GOOGLE_CLIENT_ID") && hawk.status === 200, [made, token, lines]);
}

// ---- Erasing, and the daily run ----
// Seen on two days, the second one START.
async function fullPlayer(server) {
	clock = START - DAY;
	const hawk = await server.make();
	await server.send("POST /round", { key: hawk.key, body: ROUND });
	await server.send("PUT /saved", { key: hawk.key, body: { basedOn: 0, data: "x" } });
	clock = START;
	const { link } = await server.send("POST /link", { key: hawk.key, body: {} });
	await signIn(server, hawk.key);
	return { ...hawk, link, second: (await signIn(server)).key };
}
const counts = (server) => Object.entries(server.db.dump()).map(([name, rows]) => `${name} ${rows.length}`).sort().join(", ");
{
	const server = newServer(), hawk = await fullPlayer(server), full = counts(server);
	const bear = await server.make(["lucky", "bear"]), erased = await server.send("DELETE /player", { key: hawk.key });
	row("erase me takes the player, both keys, his round, his Google account and his saved data, and no one else", full === "keys 2, new_players 1, nonces 0, players 1, rounds 1, saved 1" && erased.erased === hawk.code && counts(server) === "keys 1, new_players 2, nonces 0, players 1, rounds 0, saved 0", [full, erased, counts(server)]);
	const [first, second, account, rows] = [await server.send("GET /player", { key: hawk.key }), await server.send("GET /saved", { key: hawk.second }), await signIn(server), await rowsOf(server, hawk.code, bear.code)];
	row("an erased player's keys and account open nothing, and his friends no longer see him", first.status === 401 && second.status === 401 && account.status === 404 && rows.length === 1, [first, second, account, rows]);
}
{
	const server = newServer(), hawk = await fullPlayer(server), at = (days) => START + days * DAY;
	await nonceFrom(server);
	const early = await server.daily(at(364)), still = counts(server), late = await server.daily(at(365));
	row("364 days unseen he is kept, at 365 he is gone with all that was his", still === "keys 2, new_players 0, nonces 0, players 1, rounds 1, saved 1" && counts(server) === "keys 0, new_players 0, nonces 0, players 0, rounds 0, saved 0" && early.lines[0].includes("erased 0") && late.lines[0].includes("erased 1"), [still, counts(server), early.lines, late.lines]);
	const bear = await fullPlayer(server);
	clock = at(300);
	await server.send("GET /player", { key: bear.key });
	await server.daily(at(366));
	row("using a key is being seen", (await rowsOf(server, bear.code)).length === 1 && server.db.dump().players[0].seen === "2027-10-16", server.db.dump().players);
	clock = START;
	const late366 = newServer();
	await fullPlayer(late366);
	await late366.daily(at(366));
	row("at 366 days too, when the daily run missed a day", counts(late366).includes("players 0, rounds 0"), counts(late366));

	const brief = newServer(), [once, twice] = [await brief.make(), await brief.make()];
	clock = at(1);
	const { code } = await brief.make();
	await brief.send("GET /player", { key: twice.key });
	const there = async () => (await rowsOf(brief, once.code, twice.code, code)).map((player) => [once.code, twice.code, code].indexOf(player.code)).sort().join();
	await brief.daily(at(29));
	const day29 = await there();
	await brief.daily(at(30));
	const day30 = await there();
	await brief.daily(at(365));
	const day365 = await there();
	await brief.daily(at(366));
	row("a player seen on one day only is kept 29 days and gone at 30; one seen on two days is kept 364 and gone at 365", [day29, day30, day365, await there()].join(" | ") === "0,1,2 | 1,2 | 1 | ", [day29, day30, day365]);
	clock = START;

	const pair = newServer(), [user, idle] = [await pair.make(), await pair.make()];
	clock = at(5);
	await pair.send("GET /player", { key: user.key });
	const { link } = await pair.send("POST /link", { key: user.key, body: {} });
	clock = at(6);
	await pair.send("POST /key", { body: { link } });
	const seen = Object.fromEntries(pair.db.dump().players.map((player) => [player.code, player.seen]));
	row("using a key or a link marks its own player as seen, and no one else", seen[user.code] === "2026-12-26" && seen[idle.code] === "2026-12-20", seen);
	clock = START;
	const broken = newServer({ env: { KEEP_DAYS: undefined } });
	await broken.make();
	const error = await broken.daily(at(9999)).catch((caught) => caught.message);
	row("with no KEEP_DAYS the daily run fails and erases no one", String(error).includes("KEEP_DAYS") && counts(broken).includes("players 1"), error);
}

// ---- Room for new players ----
{
	const server = newServer(), first = await server.make(), statuses = [];
	await server.send("DELETE /player", { key: first.key });
	for (let i = 2; i <= 500; i++) statuses.push((await server.make()).status);
	const more = await server.make(), wrong = await server.make(["iron", "dude"]), { key } = await (async () => { clock += DAY; return server.make(); })();
	row("500 new players a day, an erased one counted, then try again tomorrow; and tomorrow works", statuses.length === 499 && statuses.every((status) => status === 200) && refused(more, 503, "tomorrow") && wrong.status === 400 && key, [more, wrong]);
	clock -= DAY;
	const still = await server.make(), old = await server.send("PUT /saved", { key, body: { basedOn: 0, data: "x" } });
	row("a full day stops no one who is here already", still.status === 503 && old.version === 1, [still, old]);
	await server.daily(clock);
	const later = await server.make();
	row("the daily run leaves today's count alone: a full day is still full after it", refused(later, 503, "tomorrow"), later);

	const roomy = newServer(), hawk = await roomy.make(), { link } = await roomy.send("POST /link", { key: hawk.key, body: {} });
	roomy.db.size = () => 400_000_000;
	const fits = await roomy.make();
	roomy.db.size = () => 400_000_001;
	const full = await roomy.make(), saved = await roomy.send("PUT /saved", { key: hawk.key, body: { basedOn: 0, data: "x".repeat(16 * 1024) } }), round = await roomy.send("POST /round", { key: hawk.key, body: ROUND }), phone = await roomy.send("POST /key", { body: { link } });
	row("past 400 MB stored there are no new players, and those who exist still save, play and add a phone", fits.status === 200 && refused(full, 507, "full") && roomy.db.dump().players.length === 2 && saved.version === 1 && round.kept && phone.code === hawk.code, [fits, full, saved, round, phone]);
	roomy.db.size = () => undefined;
	const { made: unknown, lines } = await printed(() => roomy.make());
	row("a database that does not say its size makes no player, and the log says why", refused(unknown, 500, "problem") && lines[0]?.includes("how big"), [unknown, lines]);

	// Throwaway players, each with all he may have: ten phones, a link, a round and 16 KB.
	const heavy = newServer(), from = heavy.db.size(), EACH = 40;
	for (let i = 0; i < EACH; i++) {
		const man = await heavy.make(["lightning", "shortstop"]), his = await heavy.send("POST /link", { key: man.key, body: {} });
		for (let n = 0; n < 9; n++) await heavy.send("POST /key", { body: { link: his.link } });
		await heavy.send("POST /round", { key: man.key, body: ROUND });
		await heavy.send("PUT /saved", { key: man.key, body: { basedOn: 0, data: "x".repeat(16 * 1024) } });
	}
	const bytes = (heavy.db.size() - from) / EACH;
	row("30 days of 500 throwaway players a day, all full, stay under 400 MB", bytes > 16 * 1024 && 30 * 500 * bytes < 400_000_000, bytes);
}

// ---- Limits, pages and errors ----
{
	const tight = newServer({ newPlayers: 2 }), made = [await tight.make(), await tight.make(), await tight.make()];
	row("making players is limited by address", made[1].status === 200 && refused(made[2], 429, "Too many") && counts(tight).includes("players 2"), made[2]);
	const calls = newServer({ newPlayers: 5 }), from6 = async (address) => (await calls.send("POST /player", { body: { nickname: ["iron", "hawk"] }, headers: { "CF-Connecting-IP": address } })).status;
	const home = [];
	for (const address of ["2001:db8:1:1::1", "2001:0DB8:0001:0001:ffff::2", "2001:db8:1:1:0:0:0:3", "2001:DB8:1:1:a:b:c:d", "2001:db8:1:1::203.0.113.9", "2001:db8:1:1:9::"]) home.push(await from6(address));
	row("one IPv6 /64 shares one allowance, however the address is written", home.join() === "200,200,200,200,200,429" && Object.keys(calls.asked.new).length === 1, [home, calls.asked.new]);
	const others = [];
	for (const address of ["2001:db8:1:2::1", "2001:db8::1", "2001:db8:0:0:5::", "203.0.113.1", "203.0.113.2", "::ffff:203.0.113.2", "::ffff:cb00:7103"]) others.push(await from6(address));
	row("the /64 beside it has its own, and so does each IPv4 address, written as IPv6 too", others.every((status) => status === 200) && Object.values(calls.asked.new).join() === "6,1,2,1,2,1", calls.asked.new);
	const { made: odd, lines: oddLines } = await printed(() => calls.send("POST /player", { body: { nickname: ["iron", "hawk"] }, headers: { "CF-Connecting-IP": "2001:db8:bad" } }));
	row("an address that cannot be read is a fault, and is not logged", refused(odd, 500, "problem") && oddLines[0]?.includes("cannot be read") && !oddLines.join().includes("2001:db8:bad"), [odd, oddLines]);
	const readers = newServer({ rows: 2 }), asks = [];
	for (const address of [ADDRESS, ADDRESS, ADDRESS, "203.0.113.78"]) asks.push((await readers.send("POST /rows", { body: { codes: [] }, headers: { "CF-Connecting-IP": address } })).status);
	row("reading rows is limited by address", asks.join() === "200,200,429,200", asks);
	const byKey = newServer({ byKey: 2 }), [hawk, bear] = [await byKey.make(), await byKey.make()], play = (server, key) => server.send("POST /round", { key, body: ROUND });
	const writes = [await play(byKey, hawk.key), await play(byKey, hawk.key), await play(byKey, hawk.key), await play(byKey, bear.key)].map(({ status }) => status);
	row("writes are limited by key", writes.join() === "200,200,429,200", writes);
	const byAddress = newServer({ byAddress: 2 }), tries = [];
	for (const key of ["aa", "bb", "cc"]) tries.push((await play(byAddress, key.repeat(32))).status);
	const nonce = await byAddress.send("POST /google/nonce", { body: {} }), account = await byAddress.send("POST /google", { body: { token: "x" } }), link = await byAddress.send("POST /key", { body: { link: "aa".repeat(32) } });
	row("and by address, wrong keys, links and Google sign-ins too", tries.join() === "401,401,429" && nonce.status === 429 && account.status === 429 && link.status === 429, [tries, nonce, account, link]);
	row("a key reaches the limiter only as its hash", Object.keys(byKey.asked.key).length === 2 && !Object.keys(byKey.asked.key).includes(hawk.key));

	const server = newServer(), from = (Origin, name = "POST /rows") => server.send(name, { headers: { Origin }, ...(name.startsWith("POST") && { body: { codes: [] } }) });
	const allowed = (answer, origin) => answer.status < 300 && answer.headers.get("Access-Control-Allow-Origin") === origin;
	for (const origin of [PAGE, "http://localhost", "http://localhost:8765"]) row(`${origin} may call`, allowed(await from(origin), origin));
	for (const origin of ["https://evil.example", "https://just255.github.io.evil.example", "http://localhost.evil.example", "null"]) {
		const answer = await from(origin);
		row(`${origin} may not`, refused(answer, 403, "page") && !answer.headers.has("Access-Control-Allow-Origin"), answer);
	}
	const ahead = await from(PAGE, "OPTIONS /saved");
	row("a browser's question before a call is answered", ahead.status === 204 && allowed(ahead, PAGE) && ["PUT", "DELETE"].every((way) => ahead.headers.get("Access-Control-Allow-Methods").includes(way)) && ahead.headers.get("Access-Control-Allow-Headers").includes("Authorization"));
	const [unknown, notJson, list, long] = [await server.send("GET /everyone"), await server.send("POST /rows", { raw: "{oops" }), await server.send("POST /rows", { body: [] }), await server.send("POST /rows", { body: { codes: ["x".repeat(9000)] } })];
	row("a call that does not exist, one that is not JSON, one that is a list and one too long say so", refused(unknown, 404, "no such call") && refused(notJson, 400, "JSON") && refused(list, 400, "object") && refused(long, 413, "too long"), [unknown, notJson, list, long]);
	// A body of 1 MB in pieces of 1 KB, with and without its length said.
	const sendLong = async (headers) => {
		let read = 0, ended = false;
		const raw = new ReadableStream({ pull(to) { read++ < 1024 ? to.enqueue(new Uint8Array(1024).fill(32)) : to.close(); }, cancel() { ended = true; } }, { highWaterMark: 0 });
		return { answer: await server.send("POST /rows", { raw, headers }), read, ended };
	};
	const said = await sendLong({ "Content-Length": "1048576" }), unsaid = await sendLong({});
	row("a body that says it is too long is not read at all", refused(said.answer, 413, "too long") && said.read === 0, said);
	row("one that does not say is read up to the limit, 8 KB, and no further", refused(unsaid.answer, 413, "too long") && unsaid.read === 9 && unsaid.ended, unsaid);
	const { made: noAddress, lines } = await printed(() => server.send("POST /player", { body: { nickname: ["iron", "hawk"] }, headers: { "CF-Connecting-IP": "" } }));
	row("a fault of the server's own is a 500 with no details, and is logged", refused(noAddress, 500, "had a problem") && lines[0]?.includes("no address"), [noAddress, lines]);
}

// ---- What is kept and said ----
{
	// Every call there is, once done, once refused and once with the database gone, from an IPv6 address.
	const there = [...readFileSync(new URL("worker.mjs", import.meta.url), "utf8").matchAll(/^\tasync "([^"]+)"/gm)].map(([, name]) => name);
	const bodies = { "POST /player": () => ({ nickname: ["iron", "hawk"] }), "GET /player": null, "PUT /player/nickname": () => ({ nickname: ["cosmic", "otter"] }), "DELETE /player": null, "POST /round": () => ROUND,
		"POST /rows": ({ code }) => ({ codes: [code] }), "GET /saved": null, "PUT /saved": () => ({ basedOn: 0, data: "x" }), "POST /link": () => ({}), "POST /key": ({ link }) => ({ link }), "DELETE /key": null,
		"POST /google/nonce": () => ({}), "POST /google": ({ nonce }) => ({ token: tokenOf(nonce) }), "DELETE /google": null };
	row("every call the server has is in the list below", there.length === 14 && there.sort().join() === Object.keys(bodies).sort().join(), there);
	for (const [name, bodyFor] of Object.entries(bodies)) {
		const server = newServer(), man = await server.make(), { link } = await server.send("POST /link", { key: man.key, body: {} }), body = bodyFor?.({ ...man, link, nonce: await nonceFrom(server) });
		const ask = () => printed(() => server.send(name, { key: man.key, body, headers: { "CF-Connecting-IP": ADDRESS_6 } }));
		const limits = Object.keys(server.env).filter((binding) => /_BY_/.test(binding)), open = limits.map((binding) => [binding, server.env[binding]]), { prepare } = server.db;
		for (const binding of limits) server.env[binding] = { limit: async () => ({ success: false }) };
		const no = await ask();
		Object.assign(server.env, Object.fromEntries(open));
		server.db.prepare = () => { throw new Error("the database is away"); };
		const fault = await ask();
		server.db.prepare = prepare;
		const done = await ask(), { status, headers, ...said } = fault.made;
		row(`${name}: done and refused, it logs nothing`, done.made.status === 200 && refused(no.made, 429, "Too many") && done.lines.length === 0 && no.lines.length === 0, [done, no]);
		row(`${name}: a 500 holds its one sentence and no more, and logs the fault without address or key`, status === 500 && JSON.stringify(said) === '{"error":"The friends server had a problem. Try again later."}'
			&& fault.lines.length === 1 && fault.lines[0].includes("the database is away") && ![NETWORK_6, man.key, link].some((secret) => fault.lines[0].includes(secret)), fault);
	}
}
{
	const server = newServer(), hawk = await fullPlayer(server);
	await server.send("DELETE /key", { key: "ef".repeat(32) });
	const kept = JSON.stringify(server.db.dump()), secrets = [ADDRESS, hawk.key, hawk.second, hawk.link, SUB, "kid@example.com"];
	row("no stored row holds an address, a key, or anything of the Google account", kept.includes(hawk.code) && !secrets.some((secret) => kept.includes(secret)), kept);
	const unsaid = [ADDRESS, "203.0.113.", "2001:db8", SUB, "kid@example.com"], logged = everyLine.filter((line) => [...unsaid, ...everyKey, ...everySent].some((secret) => line.includes(secret)));
	row("nothing printed in this whole check holds an address, a key or a Google account", everyLine.length > 20 && everySent.size > 50 && logged.length === 0, [everyLine.length, everySent.size, logged.slice(0, 3)]);
	const firstGiven = new Set(), leaks = everyAnswer.filter(({ name, text, headers }) => {
		const given = everyKey.filter((key) => (text + headers).includes(key)), fresh = given.length === 1 && !firstGiven.has(given[0]) && ["POST /player", "POST /link", "POST /key", "POST /google"].includes(name);
		given.forEach((key) => firstGiven.add(key));
		return (given.length && !fresh) || unsaid.some((secret) => (text + headers).includes(secret));
	});
	row("no answer holds an address or a Google account, and a key is said once, to the phone it is made for", everyAnswer.length > 100 && everyKey.length > 50 && leaks.length === 0, [everyAnswer.length, leaks.slice(0, 3)]);
	// The calls that answer with the player himself, and what each may say of him.
	const mine = "code,google,name", withKey = "code,google,key,name";
	const fields = { "POST /player": [withKey], "GET /player": [mine], "PUT /player/nickname": [mine], "POST /key": [withKey], "POST /google": [mine, withKey], "DELETE /google": [mine] };
	for (const [name, may] of Object.entries(fields)) {
		const said = everyAnswer.filter((answer) => answer.name === name).map(({ text }) => Object.keys(JSON.parse(text)).sort().join()).filter((names) => !names.split(",").includes("error"));
		row(`${name}: a player's own answer holds its listed fields and no other`, may.every((names) => said.includes(names)) && said.every((names) => may.includes(names)), [...new Set(said)]);
	}
}

// ---- The names, and what Cloudflare is told ----
{
	const { FIRST, SECOND, name } = Nicknames, words = [...FIRST, ...SECOND];
	row("60 first words and 60 second ones, each a plain word that comes once", FIRST.length === 60 && SECOND.length === 60 && new Set(words).size === 120 && words.every((word) => /^[A-Z][a-z]+$/.test(word)), words);
	row("no Cheetah, which sounds like a cheater, no Brave, and no Silver Fox", !words.includes("Cheetah") && !words.includes("Brave") && !(FIRST.includes("Silver") && SECOND.includes("Fox")), words);
	let said = "";
	try { name(["iron", "dude"]); } catch (error) { said = error.message; }
	row("a name of unknown words says so", said.includes("dude"), said);
	const toml = readFileSync(new URL("wrangler.toml", import.meta.url), "utf8"), named = [...toml.matchAll(/^(?:binding|name) = "([A-Z_]+)"$/gm)].map(([, binding]) => binding).sort().join();
	const limits = [...toml.matchAll(/^name = "([A-Z_]+)"\r?\nnamespace_id = "(\d+)"\r?\nsimple = \{ limit = (\d+), period = (\d+) \}$/gm)];
	row("the limits a minute: 5 new players, 60 writes and 10 reads of rows by address, 20 writes by key, each counted apart", limits.map(([, binding, , limit, period]) => `${binding} ${limit}/${period}`).sort().join() === "NEW_PLAYERS_BY_ADDRESS 5/60,ROWS_BY_ADDRESS 10/60,WRITES_BY_ADDRESS 60/60,WRITES_BY_KEY 20/60" && new Set(limits.map(([, , id]) => id)).size === 4, limits.map(([text]) => text));
	row("wrangler.toml names what the Worker reads, keeps players 365 days, looks daily, logs nothing and holds no account", named === "DB,NEW_PLAYERS_BY_ADDRESS,ROWS_BY_ADDRESS,WRITES_BY_ADDRESS,WRITES_BY_KEY"
		&& /^KEEP_DAYS = 365$/m.test(toml) && /^crons = \["\d+ \d+ \* \* \*"\]$/m.test(toml) && /^\[observability\]\nenabled = false$/m.test(toml.replace(/\r/g, "")) && !/account_id|apps\.googleusercontent/.test(toml), named);
}

console.log(failures.length ? `${failures.length} FAILED, ${passed()} passed` : `all ${passed()} passed`);
process.exitCode = failures.length ? 1 : 0;
