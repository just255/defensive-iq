// The server's rows: all of its SQL, and nothing else. `db` is a D1 database, or anything with its prepare, bind, first, all, run
// and batch. Secrets arrive here already hashed.
const ROUND = `game, feet, homers, longest, best, hitter AS "by", day AS "date"`;
const ADD_KEY = "INSERT INTO keys (key_hash, code, turn) SELECT ?1, ?2, 1 + COALESCE(MAX(turn), 0) FROM keys WHERE code = ?2";
const WRITE_TRIES = 3;

export function storeOn(db) {
	const ask = (sql, ...values) => db.prepare(sql).bind(...values);
	const nicknameOf = (row) => [row.first_word, row.second_word];
	const player = (row) => row && { code: row.code, nickname: nicknameOf(row), seen: row.seen, google: row.google_hash !== null };

	return {
		hasCode: async (code) => await ask("SELECT code FROM players WHERE code = ?", code).first() !== null,
		addPlayer: (code, [first, second], keyHash, today) => db.batch([
			ask("INSERT INTO players (code, first_word, second_word, made, seen) VALUES (?, ?, ?, ?, ?)", code, first, second, today, today),
			ask(ADD_KEY, keyHash, code)
		]),
		// Counts one more new player on `day`; false, and not counted, when there were `most` already.
		countNew: async (day, most) => await ask(`INSERT INTO new_players (day, made) VALUES (?, 1)
			ON CONFLICT (day) DO UPDATE SET made = made + 1 WHERE made < ? RETURNING made`, day, most).first() !== null,
		dropOldCounts: (day) => ask("DELETE FROM new_players WHERE day < ?", day).run(),
		// The whole database's size in bytes, which comes with every answer of D1's.
		async size() {
			const { meta } = await db.prepare("SELECT 1").run();
			if (!Number.isFinite(meta?.size_after)) throw new Error("the database did not say how big it is");
			return meta.size_after;
		},
		rename: (code, [first, second]) => ask("UPDATE players SET first_word = ?, second_word = ? WHERE code = ?", first, second, code).run(),
		markSeen: (code, today) => ask("UPDATE players SET seen = ? WHERE code = ?", today, code).run(),
		// His keys, rounds and saved data go with him.
		erase: (code) => ask("DELETE FROM players WHERE code = ?", code).run(),
		// Erases every player last seen on `day` or before, and one seen only on the day he was made when that was `oneDay` or before.
		// Says how many.
		eraseUnseen: async (day, oneDay) => (await ask("DELETE FROM players WHERE seen <= ? OR (seen = made AND seen <= ?) RETURNING code", day, oneDay).all()).results.length,

		// The player a phone's key, a private link or a Google account opens, {code, nickname, seen, google}, or null. Using a key makes
		// it the latest of his; nothing is written when it is that already.
		async useKey(keyHash) {
			const [, { results: [row] }] = await db.batch([
				ask(`UPDATE keys SET turn = 1 + (SELECT MAX(turn) FROM keys AS his WHERE his.code = keys.code)
					WHERE key_hash = ? AND turn < (SELECT MAX(turn) FROM keys AS his WHERE his.code = keys.code)`, keyHash),
				ask("SELECT players.* FROM players JOIN keys USING (code) WHERE key_hash = ?", keyHash)
			]);
			return row ? player(row) : null;
		},
		playerOfLink: async (linkHash) => player(await ask("SELECT * FROM players WHERE link_hash = ?", linkHash).first()),
		playerOfGoogle: async (googleHash) => player(await ask("SELECT * FROM players WHERE google_hash = ?", googleHash).first()),
		// Adds a key, and keeps the `most` used latest.
		addKey: (code, keyHash, most) => db.batch([
			ask(ADD_KEY, keyHash, code),
			ask("DELETE FROM keys WHERE code = ?1 AND key_hash NOT IN (SELECT key_hash FROM keys WHERE code = ?1 ORDER BY turn DESC LIMIT ?2)", code, most)
		]),
		// His private link. The one before it stops working.
		setLink: (code, linkHash) => ask("UPDATE players SET link_hash = ? WHERE code = ?", linkHash, code).run(),
		// Drops a key; false, and nothing dropped, when it is the last way in to its player.
		dropKey: async (keyHash) => await ask(`DELETE FROM keys WHERE key_hash = ?1 AND (
				EXISTS (SELECT 1 FROM players WHERE players.code = keys.code AND (link_hash IS NOT NULL OR google_hash IS NOT NULL))
				OR EXISTS (SELECT 1 FROM keys AS other WHERE other.code = keys.code AND other.key_hash <> ?1)
			) RETURNING code`, keyHash).first() !== null,
		// Joins a Google account to this player and to no other.
		joinGoogle: (code, googleHash) => db.batch([
			ask("UPDATE players SET google_hash = NULL WHERE google_hash = ?", googleHash),
			ask("UPDATE players SET google_hash = ? WHERE code = ?", googleHash, code)
		]),
		unlinkGoogle: (code) => ask("UPDATE players SET google_hash = NULL WHERE code = ?", code).run(),

		// Keeps `round` when he has none of that game or it `beats` the one he has. The write holds only while the round it was
		// compared with is still there, so of two phones at once the better one stays. Gives {kept, round}, the round he has now.
		async keepRound(code, round, beats) {
			const { game, feet, homers, longest, best, by, date } = round;
			for (let i = 0; i < WRITE_TRIES; i++) {
				const old = await ask(`SELECT ${ROUND} FROM rounds WHERE code = ? AND game = ?`, code, game).first();
				if (old && !beats(round, old)) return { kept: false, round: old };
				const compared = old ? [old.feet, old.homers, old.longest] : [null, null, null];   // equal to nothing
				const written = await ask(`INSERT INTO rounds (code, game, feet, homers, longest, best, hitter, day) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
					ON CONFLICT (code, game) DO UPDATE SET feet = excluded.feet, homers = excluded.homers, longest = excluded.longest,
						best = excluded.best, hitter = excluded.hitter, day = excluded.day
					WHERE rounds.feet = ? AND rounds.homers = ? AND rounds.longest = ? RETURNING code`,
					code, game, feet, homers, longest, best, by, date, ...compared).first();
				if (written) return { kept: true, round };
			}
			throw new Error(`the kept round changed under all ${WRITE_TRIES} tries to write one`);
		},
		// The players of `codes`, each with his best round of every game: [{code, nickname, rounds}]. Unknown codes are left out.
		async board(codes) {
			const among = `WHERE code IN (${codes.map(() => "?").join(", ")})`;
			const [men, rounds] = await db.batch([
				ask(`SELECT code, first_word, second_word FROM players ${among}`, ...codes),
				ask(`SELECT code, ${ROUND} FROM rounds ${among}`, ...codes)
			]);
			const roundsOf = (code) => rounds.results.filter((row) => row.code === code).map(({ code: his, ...round }) => round);
			return men.results.map((row) => ({ code: row.code, nickname: nicknameOf(row), rounds: roundsOf(row.code) }));
		},

		// His saved data, {version, data}; version 0 and null before the first.
		saved: async (code) => await ask("SELECT version, data FROM saved WHERE code = ?", code).first() ?? { version: 0, data: null },
		// Writes `data` over version `basedOn` and gives the new version; null, and nothing written, when another version is there.
		async save(code, basedOn, data) {
			const write = basedOn === 0
				? ask("INSERT INTO saved (code, version, data) VALUES (?, 1, ?) ON CONFLICT (code) DO NOTHING RETURNING version", code, data)
				: ask("UPDATE saved SET version = version + 1, data = ? WHERE code = ? AND version = ? RETURNING version", data, code, basedOn);
			return (await write.first())?.version ?? null;
		},

		addNonce: (nonceHash, until) => ask("INSERT INTO nonces (nonce_hash, until) VALUES (?, ?)", nonceHash, until).run(),
		hasNonce: async (nonceHash, now) => await ask("SELECT until FROM nonces WHERE nonce_hash = ? AND until > ?", nonceHash, now).first() !== null,
		// Uses a nonce up; false when it was used already.
		takeNonce: async (nonceHash) => await ask("DELETE FROM nonces WHERE nonce_hash = ? RETURNING nonce_hash", nonceHash).first() !== null,
		dropOldNonces: (now) => ask("DELETE FROM nonces WHERE until <= ?", now).run()
	};
}
