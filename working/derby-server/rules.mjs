// What a call may hold. Pure: each rule takes the body of a call and returns what it means, or throws a Refusal that says what is
// wrong. Who ranks ahead of whom is the board's own rule (board.js).
import "../view-mock-astra/leaderboard/board.js";
import "../view-mock-astra/leaderboard/nicknames.js";
import { Refusal } from "./refusal.mjs";
import { isSecret } from "./secrets.mjs";
import { GAMES, MAX_CODES, MAX_SAVED } from "./settings.mjs";

const DAY_MS = 24 * 60 * 60 * 1000;
// The day `ms` falls on, yyyy-mm-dd, and the day `n` days after `day`. The server's days are UTC ones.
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
export const daysAfter = (day, n) => dayOf(Date.parse(day) + n * DAY_MS);
const isDay = (text) => typeof text === "string" && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && dayOf(Date.parse(text)) === text;

function need(ok, sentence) {
	if (!ok) throw new Refusal(400, sentence);
}
// Only the named fields: text that has no business here, like a friend's real name, is refused and not quietly dropped.
export function onlyFields(body, names) {
	need(body !== null && typeof body === "object" && !Array.isArray(body), "The call must send a JSON object.");
	need(Object.keys(body).every((name) => names.includes(name)), `This call takes only ${names.join(", ") || "an empty object"}.`);
}

// {nickname: ["iron", "hawk"]} gives the two ids.
export function nicknameOf(body) {
	onlyFields(body, ["nickname"]);
	need(Nicknames.known(body.nickname), "The nickname must be two words from the game's own lists.");
	return body.nickname;
}

// A finished round: the game, its numbers, the hitter (`by`) and the day it was played by the phone's clock (`date`).
export function roundOf(body, today) {
	onlyFields(body, ["game", ...Leaderboard.SCORES, "by", "date"]);
	const { game, feet, homers, longest, best, by, date } = body;
	need(typeof game === "string" && Object.hasOwn(GAMES, game), "There is no board for that game.");
	const { hitters, outs, homer, firstDay } = GAMES[game];
	for (const score of Leaderboard.SCORES) need(Number.isSafeInteger(body[score]) && body[score] >= 0, `The round's ${score} must be a whole number, 0 or more.`);
	need(homers === 0 ? longest === 0 : longest >= homer.min && longest <= homer.max, "The longest home run is not one the game can give.");
	// One homer is the longest, and each of the others is between the shortest there is and that one. So the longest is never
	// over the feet.
	need(feet <= homers * longest && feet >= longest + Math.max(0, homers - 1) * homer.min, "The feet do not fit that many home runs.");
	need(best <= homers, "The streak is longer than the number of home runs.");
	// The outs cut a round's homers into at most `outs` streaks.
	need(best * outs >= homers, "The streak is too short for that many home runs.");
	need(hitters.includes(by), "That hitter is not in the game.");
	// The phone's clock may be a day ahead of the server's.
	need(isDay(date) && date >= firstDay && date <= daysAfter(today, 1), "The date must be a day the game could be played on, as yyyy-mm-dd.");
	return { game, feet, homers, longest, best, by, date };
}

// Does `round` rank ahead of `old`? An equal one does not.
export const beats = (round, old) => Leaderboard.rank([old, { ...round, fresh: true }])[0].fresh === true;

// The friend codes asked for. One typed in small letters is the same code.
export function codesOf(body) {
	onlyFields(body, ["codes"]);
	const { codes } = body;
	need(Array.isArray(codes) && codes.every((code) => typeof code === "string"), "The codes must be a list of friend codes.");
	need(codes.length <= MAX_CODES, `Ask for at most ${MAX_CODES} friend codes at a time.`);
	return codes.map((code) => code.trim().toUpperCase());
}

// Saved data: text the server never reads, and the version it was changed from (0 for the first).
export function savedOf(body) {
	onlyFields(body, ["basedOn", "data"]);
	const { basedOn, data } = body;
	need(Number.isSafeInteger(basedOn) && basedOn >= 0, "The number basedOn must be the version this data was changed from, 0 for the first.");
	need(typeof data === "string", "The data must be text.");
	if (new TextEncoder().encode(data).length > MAX_SAVED) throw new Refusal(413, `Saved data can be at most ${MAX_SAVED / 1024} KB.`);
	return { basedOn, data };
}

// The key a private link carries.
export function linkOf(body) {
	onlyFields(body, ["link"]);
	need(isSecret(body.link), "The link must be the whole key a private link carries.");
	return body.link;
}

// A Google sign-in: the token, and, when both sides have a player, which one to keep on this phone.
export function signInOf(body) {
	onlyFields(body, ["token", "keep"]);
	const { token, keep } = body;
	need(typeof token === "string", "The token must be the text Google gave the page.");
	need([undefined, "phone", "google"].includes(keep), "The choice to keep must be phone or google.");
	return { token, keep };
}
