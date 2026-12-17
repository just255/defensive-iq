// Is a Google ID token real, and whose is it? Checked as Google asks: the signature by one of its published keys, who made it, who
// it was made for, and when it ends. Whether its nonce is one of ours is the caller's to check.
import { Refusal } from "./refusal.mjs";
import { GOOGLE } from "./settings.mjs";

const RS256 = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
const refuse = (why) => { throw new Refusal(401, `The Google sign-in was not accepted: ${why}.`); };

// Google's keys, kept for as long as its answer says.
let published = { keys: [], until: 0 };
async function fetchKeys() {
	try {
		const answer = await fetch(GOOGLE.KEYS);
		if (!answer.ok) throw new Error(`status ${answer.status}`);
		const { keys } = await answer.json(), seconds = Number(answer.headers.get("Cache-Control")?.match(/max-age=(\d+)/)?.[1] ?? 0);
		published = { keys, until: Date.now() + 1000 * seconds };   // with no age given, they are read again for the next sign-in
	} catch (error) {
		console.error(`Google's keys could not be read: ${error.message}`);
		throw new Refusal(503, "Google could not be reached to check the sign-in. Try again in a minute.");
	}
}
// The key called `kid`. One not seen before may be new, so the keys are read again before it is refused.
async function keyCalled(kid) {
	const find = () => published.keys.find((key) => key.kid === kid);
	if (Date.now() >= published.until || !find()) await fetchKeys();
	return find() ?? refuse("Google did not sign it");
}

const bytesOf = (part) => Uint8Array.from(atob(part.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const jsonOf = (part) => Object(JSON.parse(new TextDecoder().decode(bytesOf(part))));
function read(token) {
	try {
		const [head, claims, signature] = token.split(".");
		return { head: jsonOf(head), claims: jsonOf(claims), signed: new TextEncoder().encode(`${head}.${claims}`), signature: bytesOf(signature) };
	} catch {
		return refuse("it is not a Google token");
	}
}

// The token's `sub` (the account's number) and `nonce`, once everything about it holds.
export async function checkToken(token, clientId) {
	const { head, claims, signed, signature } = read(token);
	if (head.alg !== "RS256") refuse("it is not signed the way Google signs");
	const key = await crypto.subtle.importKey("jwk", await keyCalled(head.kid), RS256, false, ["verify"]);
	if (!await crypto.subtle.verify(RS256, key, signature, signed)) refuse("its signature is wrong");
	if (!GOOGLE.ISSUERS.includes(claims.iss)) refuse("Google did not make it");
	if (claims.aud !== clientId) refuse("it was made for another app");
	if (!(claims.exp * 1000 > Date.now())) refuse("it has expired");
	if (typeof claims.sub !== "string" || !claims.sub) refuse("it names no account");
	if (typeof claims.nonce !== "string") refuse("it carries no nonce");
	return { sub: claims.sub, nonce: claims.nonce };
}
