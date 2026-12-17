// The numbers and lists the server goes by. The ones Cloudflare itself reads are in wrangler.toml: how long a player is kept, when
// the daily run is, and the rate limits.
//
// The hitters and the outs come from the game's own files, which set a global each and read nothing of the page.
import "../view-mock-astra/page/blocks/lineup.js";
import "../view-mock-astra/page/derby/derby.js";

// The pages that may call: the published one, and any served from this computer.
export const ORIGINS = [/^https:\/\/just255\.github\.io$/, /^http:\/\/localhost(:\d+)?$/];

// How many friend codes one call may ask for.
export const MAX_CODES = 50;

// What keeps throwaway players from filling the database, which Cloudflare stops at 500 MB on the free plan.
//   - A player with all the saved data he may have and 10 phones takes 19 KB there (SQLite's pages round it up).
//   - Whoever makes players only to fill it has each for KEEP_ONE_DAY days: 500 a day x 30 days x 19.2 KB = 288 MB, under MAX_STORED.
//   - Past MAX_STORED there are no new players, and the 100 MB left are for those who exist.
// Not covered: whoever makes all 500 every day and uses each again on a second day. Full ones reach MAX_STORED after about 42 days, and
// ones filled up only after that can go on to 500 MB.
//
// Saved data, in bytes of its text. The page stores about 3 KB after a year of play, and under 9 KB with numbers far past any
// player's and 50 named friends, encrypted. In a call's JSON a quote or a line end takes two bytes, so that call may be twice as long.
export const MAX_SAVED = 16 * 1024, MAX_SAVED_BODY = 2 * MAX_SAVED + 1024;
// New players a day, over the whole server.
export const MAX_NEW_A_DAY = 500;
// How many days a player is kept who was seen on one day only. One seen on two or more is kept for KEEP_DAYS (wrangler.toml).
export const KEEP_ONE_DAY = 30;
// The database's size in bytes past which there are no new players.
export const MAX_STORED = 400 * 1000 * 1000;

// How many phones can have a key to one player.
export const MAX_PHONES = 10;
// Any call but the one that writes saved data, in bytes: 50 codes take under 1 KB, a Google token about 1.
export const MAX_BODY = 8 * 1024;

// The games with a board, and what a round of each can be.
export const GAMES = {
	derby: {
		hitters: Lineup.PLAYERS.map(({ name }) => name),
		outs: Derby.OUTS,
		// A homer's feet. The shortest is the wall at its nearest, down the line, where nothing shorter clears it. The longest is what
		// the strongest hitter gets out of a lit ball struck perfectly, 463, and some room. server-check.mjs works both out from
		// the game's physics (homer-range.mjs) and fails when they no longer hold.
		homer: { min: 327, max: 480 },
		// The day the derby opened. No round is older.
		firstDay: "2026-12-17"
	}
};

export const GOOGLE = {
	// Google's published signing keys, and the two ways it writes its own name in a token.
	KEYS: "https://www.googleapis.com/oauth2/v3/certs",
	ISSUERS: ["https://accounts.google.com", "accounts.google.com"],
	// How long a sign-in may take, from asking for its nonce to sending the token.
	NONCE_MS: 10 * 60 * 1000
};
