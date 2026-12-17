// What the server makes at random, and the one-way forms it stores.

// What each of a friend code's four characters is picked from. No 0, O, 1, I or L, which are misread. No other vowel either, and no V or
// Y, which pass for one. The second is always a digit, so three letters never stand together, where they could still be read as a word.
const DIGITS = "23456789", ANY = `${DIGITS}BCDFGHJKMNPQRSTWXZ`, CODE_PLACES = [ANY, DIGITS, ANY, ANY];
const SECRET_BYTES = 32;
const SECRET = new RegExp(`^[0-9a-f]{${2 * SECRET_BYTES}}$`);

const hex = (bytes) => [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
const utf8 = (text) => new TextEncoder().encode(text);

// A friend code: the nickname's second word as the player is made, and four characters (HAWK-K7M2). A new nickname leaves it alone.
export function newCode([, word]) {
	const picks = crypto.getRandomValues(new Uint32Array(CODE_PLACES.length));
	return `${word.toUpperCase()}-${CODE_PLACES.map((from, i) => from[picks[i] % from.length]).join("")}`;
}

// A phone's key, a private link's, or a nonce.
export const newSecret = () => hex(crypto.getRandomValues(new Uint8Array(SECRET_BYTES)));
export const isSecret = (text) => typeof text === "string" && SECRET.test(text);
// What is stored of one. It is long and random, so a plain hash cannot be turned back.
export const hashOf = async (secret) => hex(await crypto.subtle.digest("SHA-256", utf8(secret)));
// What is stored of a Google account's number. Numbers can be tried one by one, so this hash needs the server's own `pepper`.
export async function keyedHash(text, pepper) {
	const key = await crypto.subtle.importKey("raw", utf8(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return hex(await crypto.subtle.sign("HMAC", key, utf8(text)));
}
