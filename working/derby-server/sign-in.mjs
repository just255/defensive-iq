// Google sign-in: which player a phone and a Google account end up with. One account opens one player. No player is ever merged or
// erased here: the one not kept stays as he was, and his keys still open him.
import { checkToken } from "./google.mjs";
import { newPhoneKey } from "./phone-key.mjs";
import { shown } from "./player.mjs";
import { Refusal } from "./refusal.mjs";
import { hashOf, keyedHash, newSecret } from "./secrets.mjs";
import { GOOGLE } from "./settings.mjs";

// The two secrets the owner sets. Without them everything but Google sign-in works.
function secretsOf(env) {
	const missing = ["GOOGLE_CLIENT_ID", "GOOGLE_PEPPER"].filter((name) => !env[name]);
	if (missing.length) {
		console.error(`Google sign-in is off: ${missing.join(" and ")} not set`);
		throw new Refusal(503, "Google sign-in is not switched on.");
	}
	return { clientId: env.GOOGLE_CLIENT_ID, pepper: env.GOOGLE_PEPPER };
}

// A nonce for the page to give Google, which puts it in the token.
export async function startSignIn(store, env, now) {
	secretsOf(env);
	const nonce = newSecret();
	await store.addNonce(await hashOf(nonce), now + GOOGLE.NONCE_MS);
	return nonce;
}

// `mine` is the phone's player, or null. Gives {player} when the phone keeps him, and {player, key} when it gets the account's. The
// nonce is used up only when something is done, so the page can send the same token again with its answer to a question (`keep`).
export async function signIn(store, env, now, mine, { token, keep }) {
	const { clientId, pepper } = secretsOf(env);
	const { sub, nonce } = await checkToken(token, clientId);
	const nonceHash = await hashOf(nonce), stale = () => new Refusal(401, "This Google sign-in was used already or took too long. Sign in again.");
	if (!await store.hasNonce(nonceHash, now)) throw stale();

	const googleHash = await keyedHash(sub, pepper), theirs = await store.playerOfGoogle(googleHash);
	if (!mine && !theirs) throw new Refusal(404, "No player is joined to this Google account yet.");
	const joined = mine?.code === theirs?.code;
	if (mine && theirs && !joined && !keep) {
		throw new Refusal(409, "This phone and this Google account each have a player. Choose which one to keep on this phone.",
			{ phone: shown(mine), google: shown(theirs) });
	}
	const comesBack = !joined && theirs && (!mine || keep === "google");
	if (!joined && !comesBack && mine.google) throw new Refusal(409, "This player is joined to another Google account. Unlink that one first.");

	if (!await store.takeNonce(nonceHash)) throw stale();
	if (joined) return { player: mine };
	if (comesBack) return { player: theirs, key: await newPhoneKey(store, theirs.code) };
	await store.joinGoogle(mine.code, googleHash);
	return { player: { ...mine, google: true } };
}
