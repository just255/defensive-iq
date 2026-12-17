// Lets one more phone in to a player, by his private link or his Google account.
import { hashOf, newSecret } from "./secrets.mjs";
import { MAX_PHONES } from "./settings.mjs";

// Gives the phone a key of its own. When that is one too many, the key unused longest stops working.
export async function newPhoneKey(store, code) {
	const key = newSecret();
	await store.addKey(code, await hashOf(key), MAX_PHONES);
	return key;
}
