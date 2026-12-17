-- Everything the server keeps. No address, device, email or real name has a column here. A player's other rows go when he does.
CREATE TABLE players (
	code TEXT PRIMARY KEY,         -- the public friend code
	first_word TEXT NOT NULL,      -- the nickname, as the ids of its two words
	second_word TEXT NOT NULL,
	made TEXT NOT NULL,            -- the day he was made, yyyy-mm-dd
	seen TEXT NOT NULL,            -- the last day one of his keys was used
	link_hash TEXT UNIQUE,         -- the hash of his private link's key, if he made one
	google_hash TEXT UNIQUE        -- the keyed hash of his Google account's number, if he joined one
) WITHOUT ROWID;

-- A player may have several keys, one for each phone.
CREATE TABLE keys (
	key_hash TEXT PRIMARY KEY,
	code TEXT NOT NULL REFERENCES players (code) ON DELETE CASCADE,
	turn INTEGER NOT NULL          -- the order his keys were last used in: the highest is the latest
) WITHOUT ROWID;
CREATE INDEX keys_of_player ON keys (code);

-- His best round of each game.
CREATE TABLE rounds (
	code TEXT NOT NULL REFERENCES players (code) ON DELETE CASCADE,
	game TEXT NOT NULL,
	feet INTEGER NOT NULL,
	homers INTEGER NOT NULL,
	longest INTEGER NOT NULL,
	best INTEGER NOT NULL,         -- the longest streak
	hitter TEXT NOT NULL,
	day TEXT NOT NULL,
	PRIMARY KEY (code, game)
) WITHOUT ROWID;

-- His saved data, as the page sent it. The server never reads it.
CREATE TABLE saved (
	code TEXT PRIMARY KEY REFERENCES players (code) ON DELETE CASCADE,
	version INTEGER NOT NULL,
	data TEXT NOT NULL
);

-- How many players were made on a day, erased ones too.
CREATE TABLE new_players (
	day TEXT PRIMARY KEY,
	made INTEGER NOT NULL
) WITHOUT ROWID;

-- Google sign-ins under way. Each nonce works once.
CREATE TABLE nonces (
	nonce_hash TEXT PRIMARY KEY,
	until INTEGER NOT NULL         -- ms since 1970
) WITHOUT ROWID;
