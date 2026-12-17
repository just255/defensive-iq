// The friends server: a Cloudflare Worker. This file is its calls: who may make one, which player it is for, and the answer. What a
// call may hold is in rules.mjs, the rows in store.mjs, Google sign-in in sign-in.mjs.
//
// The caller's address is only ever a rate limiter's key. It is never stored, logged or sent back.
import { networkOf } from "./address.mjs";
import { newPhoneKey } from "./phone-key.mjs";
import { own, shown } from "./player.mjs";
import { Refusal } from "./refusal.mjs";
import { beats, codesOf, dayOf, daysAfter, linkOf, nicknameOf, onlyFields, roundOf, savedOf, signInOf } from "./rules.mjs";
import { hashOf, isSecret, newCode, newSecret } from "./secrets.mjs";
import { KEEP_ONE_DAY, MAX_BODY, MAX_NEW_A_DAY, MAX_SAVED_BODY, MAX_STORED, ORIGINS } from "./settings.mjs";
import { signIn, startSignIn } from "./sign-in.mjs";
import { storeOn } from "./store.mjs";

const CODE_TRIES = 5;

async function within(limiter, key) {
	const { success } = await limiter.limit({ key });
	if (!success) throw new Refusal(429, "Too many calls. Wait a minute and try again.");
}
async function withinAddress(limiter, request) {
	const address = request.headers.get("CF-Connecting-IP");
	if (!address) throw new Error("a call came with no address to limit");
	await within(limiter, networkOf(address));
}

async function see({ store, today }, player) {
	if (player.seen !== today) await store.markSeen(player.code, today);
}

// The player whose key the call carries, with that key's hash. Using a key is being seen.
async function playerOf(call) {
	const { request, env, store } = call;
	await withinAddress(env.WRITES_BY_ADDRESS, request);
	const key = request.headers.get("Authorization")?.replace(/^Bearer /, "");
	if (!isSecret(key)) throw new Refusal(401, "This call needs the player's private key.");
	const keyHash = await hashOf(key);
	await within(env.WRITES_BY_KEY, keyHash);
	const player = await store.useKey(keyHash);
	if (!player) throw new Refusal(401, "That key opens no player. It was signed out, or the player was erased.");
	await see(call, player);
	return { ...player, keyHash };
}

async function freeCode(store, nickname) {
	for (let i = 0; i < CODE_TRIES; i++) {
		const code = newCode(nickname);
		if (!await store.hasCode(code)) return code;
	}
	throw new Error(`no free friend code in ${CODE_TRIES} tries`);
}

// One more player, if there is room for him. It is the last thing asked before he is made, so a refused call counts for nothing.
async function roomForOne(store, today) {
	if (await store.size() > MAX_STORED) throw new Refusal(507, "The friends server is full. It takes no new players for now.");
	if (!await store.countNew(today, MAX_NEW_A_DAY)) throw new Refusal(503, "Too many new players today. Try again tomorrow.");
}

// Every call, by its method and path. Each takes {request, env, store, now, today, body} and gives the answer's JSON.
const CALLS = {
	async "POST /player"({ request, env, store, today, body }) {
		await withinAddress(env.NEW_PLAYERS_BY_ADDRESS, request);
		const nickname = nicknameOf(body), code = await freeCode(store, nickname), key = newSecret();
		await roomForOne(store, today);
		await store.addPlayer(code, nickname, await hashOf(key), today);
		return { ...own({ code, nickname, google: false }), key };
	},
	// Who am I?
	async "GET /player"(call) {
		return own(await playerOf(call));
	},
	async "PUT /player/nickname"(call) {
		const player = await playerOf(call), nickname = nicknameOf(call.body);
		await call.store.rename(player.code, nickname);
		return own({ ...player, nickname });
	},
	async "DELETE /player"(call) {
		const { code } = await playerOf(call);
		await call.store.erase(code);
		return { erased: code };
	},
	async "POST /round"(call) {
		const { code } = await playerOf(call);
		return call.store.keepRound(code, roundOf(call.body, call.today), beats);
	},
	async "POST /rows"({ request, env, store, body }) {
		await withinAddress(env.ROWS_BY_ADDRESS, request);
		const players = await store.board(codesOf(body));
		return { players: players.map((player) => ({ ...shown(player), rounds: player.rounds })) };
	},
	async "GET /saved"(call) {
		const { code } = await playerOf(call);
		return call.store.saved(code);
	},
	async "PUT /saved"(call) {
		const { code } = await playerOf(call), { basedOn, data } = savedOf(call.body), version = await call.store.save(code, basedOn, data);
		if (version === null) throw new Refusal(409, "The saved data changed since that version. Here is what is saved now.", await call.store.saved(code));
		return { version };
	},
	// Makes a new private link. The one before it stops working; the phones that came in by it stay.
	async "POST /link"(call) {
		const { code } = await playerOf(call), link = newSecret();
		onlyFields(call.body, []);
		await call.store.setLink(code, await hashOf(link));
		return { link };
	},
	// A private link's key, for a key of this phone's own. That is all a link can do.
	async "POST /key"(call) {
		const { request, env, store, body } = call;
		await withinAddress(env.WRITES_BY_ADDRESS, request);
		const linkHash = await hashOf(linkOf(body));
		await within(env.WRITES_BY_KEY, linkHash);
		const player = await store.playerOfLink(linkHash);
		if (!player) throw new Refusal(401, "That link opens no player. A newer link replaced it, or the player was erased.");
		await see(call, player);
		return { ...own(player), key: await newPhoneKey(store, player.code) };
	},
	// Signs this phone out: its key stops working.
	async "DELETE /key"(call) {
		const { code, keyHash } = await playerOf(call);
		if (!await call.store.dropKey(keyHash)) throw new Refusal(409, "This key is the only way back to this player. Make a private link first, or erase the player.");
		return { signedOut: code };
	},
	async "POST /google/nonce"({ request, env, store, now, body }) {
		await withinAddress(env.WRITES_BY_ADDRESS, request);
		onlyFields(body, []);
		return { nonce: await startSignIn(store, env, now) };
	},
	// With a key, for the phone's player; with none, from a phone that has no player yet.
	async "POST /google"(call) {
		const { request, env, store, now, body } = call;
		let mine = null;
		if (request.headers.has("Authorization")) mine = await playerOf(call);
		else await withinAddress(env.WRITES_BY_ADDRESS, request);
		const { player, key } = await signIn(store, env, now, mine, signInOf(body));
		await see(call, player);
		return key ? { ...own(player), key } : own(player);
	},
	async "DELETE /google"(call) {
		const player = await playerOf(call);
		await call.store.unlinkGoogle(player.code);
		return own({ ...player, google: false });
	}
};
const HAS_BODY = ["POST", "PUT"], mostOf = (name) => name === "PUT /saved" ? MAX_SAVED_BODY : MAX_BODY;

// The call's JSON, of at most `most` bytes. A length that says more is refused before anything is read, and with none said the reading
// stops there.
async function bodyOf(request, most) {
	const tooLong = () => new Refusal(413, "The call is too long.");
	if (Number(request.headers.get("Content-Length")) > most) throw tooLong();
	const reader = request.body?.getReader(), decoder = new TextDecoder();
	let length = 0, text = "";
	for (let part = await reader?.read(); part && !part.done; part = await reader.read()) {
		length += part.value.byteLength;
		if (length > most) {
			await reader.cancel();
			throw tooLong();
		}
		text += decoder.decode(part.value, { stream: true });
	}
	try {
		return JSON.parse(text + decoder.decode());
	} catch {
		throw new Refusal(400, "The call must send JSON.");
	}
}

async function answer(request, env) {
	const name = `${request.method} ${new URL(request.url).pathname}`, now = Date.now();
	if (!Object.hasOwn(CALLS, name)) throw new Refusal(404, "There is no such call.");
	const body = HAS_BODY.includes(request.method) ? await bodyOf(request, mostOf(name)) : null;
	return CALLS[name]({ request, env, store: storeOn(env.DB), now, today: dayOf(now), body });
}

// What lets the page read the answer, or null for a page that may not call. A call from no page at all has no origin.
function headersFor(origin) {
	const headers = { "Cache-Control": "no-store", Vary: "Origin" };
	if (origin === null) return headers;
	return ORIGINS.some((allowed) => allowed.test(origin)) ? { ...headers, "Access-Control-Allow-Origin": origin } : null;
}
const PREFLIGHT = { "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "86400" };

export default {
	async fetch(request, env) {
		const headers = headersFor(request.headers.get("Origin"));
		if (!headers) return Response.json({ error: "This page may not use the friends server." }, { status: 403 });
		if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...headers, ...PREFLIGHT } });
		try {
			return Response.json(await answer(request, env), { headers });
		} catch (error) {
			if (error instanceof Refusal) return Response.json({ error: error.message, ...error.more }, { status: error.status, headers });
			console.error(`The friends server failed: ${error.stack}`);
			return Response.json({ error: "The friends server had a problem. Try again later." }, { status: 500, headers });
		}
	},
	// The daily run: erases the players not seen for KEEP_DAYS, or for KEEP_ONE_DAY when they were only ever seen on one day. Then the
	// counts of days gone by and the sign-ins nobody finished.
	async scheduled({ scheduledTime }, { DB, KEEP_DAYS }) {
		if (!Number.isSafeInteger(KEEP_DAYS) || KEEP_DAYS < 1) throw new Error(`KEEP_DAYS must be a whole number of days, not ${KEEP_DAYS}`);
		const store = storeOn(DB), today = dayOf(scheduledTime), gone = await store.eraseUnseen(daysAfter(today, -KEEP_DAYS), daysAfter(today, -KEEP_ONE_DAY));
		await store.dropOldCounts(today);
		await store.dropOldNonces(scheduledTime);
		console.log(`The daily run erased ${gone} players not seen for ${KEEP_DAYS} days, or for ${KEEP_ONE_DAY} when seen on one day only`);
	}
};
