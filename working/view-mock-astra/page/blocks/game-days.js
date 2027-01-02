// The seven days of Work the Count's full game (season stage 1a), and who plays in them. Pure data. Uses lineup and leaderboard-rivals.
// `line`: the other team's runs, innings 1 to 12 (10 to 12 are used only when a game gets there). `away`: its at-bats, an inning a row.
// `home`: the eight teammates' results, a time through the order a row; he bats after each row. Nothing here is about his own at-bats.
// `swings`: lost if he makes nothing but outs, won if he singles every time. The codes are GameRules'. A search found the results
// and they are kept as they are: full-game-check.mjs proves every way each game can go.
globalThis.GameDays = (() => {
	"use strict";

	const DAYS = [
		{ day: 1, kind: "A quiet one", pitcher: "dufresne", swings: false, line: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
			away: [
				"F8 K K",
				"GO3 GO6 2B8 RO3",
				"GO5 1B7 K 2B9 F7",
				"F9 GO4 K",
				"1B7 GO4 FC4 DP6",
				"K K GO6",
				"GO4 FC6 1B7 BB 1B9 RO3",
				"BB K GO5 RO4",
				"K K F7",
				"PO3 F7 BB K",
				"2B7 F7 1B7 F7 GO5",
				"BB K K K",
			],
			home: [
				"GO5 K GO6 PO4 1B9 1B7 HR7 F7",
				"RO4 BB K 2B8 K GO3 BB F7",
				"K K K K GO5 F7 F8 1B9",
				"DP4 PO3 F9 1B9 K HR7 HR8 K",
				"GO5 DP4 K GO4 RO3 K GO5 1B7",
				"1B8 K DP5 F8 BB PO3 F9 GO3",
				"F8 DP6 GO4 F8 2B9 F8 HR7 PO6",
				"RO4 K K 1B9 1B7 K 1B7 K",
			] },
		{ day: 2, kind: "A pitchers' duel", pitcher: "mercer", swings: true, line: [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1],
			away: [
				"K F8 RO4",
				"GO4 PO5 K",
				"GO4 K 1B7 GO6",
				"BB F9 BB 1B8 PO3 GO4",
				"F7 PO5 PO5",
				"1B9 FC4 DP5",
				"K K GO5",
				"1B8 F7 GO3 RO4",
				"K 1B9 K K",
				"K F9 1B7 GO4",
				"GO5 K HR8 BB RO4",
				"K 2B8 1B9 K K",
			],
			home: [
				"F7 K K F8 1B7 1B8 F9 K",
				"K 1B7 K 2B9 K K GO6 1B8",
				"PO4 BB BB F9 RO4 K F7 PO3",
				"PO4 GO3 PO3 F7 K K K K",
				"K F7 2B7 RO3 K 3B9 K K",
				"BB 1B7 F8 K K 2B7 GO6 DP5",
				"BB K 2B9 1B8 K K GO6 K",
				"RO4 1B8 K HR9 BB K F8 GO6",
			] },
		{ day: 3, kind: "A late chance", pitcher: "holloway", swings: true, line: [2, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1],
			away: [
				"F9 BB F8 BB 2B8 F9",
				"BB GO6 PO6 K",
				"DP5 PO4 1B9 F8",
				"K GO6 PO5",
				"2B9 1B8 PO4 GO3 GO4",
				"F8 K PO6",
				"K K K",
				"K K GO5",
				"K K GO6",
				"HR9 F9 DP6 K",
				"K K F9",
				"1B8 1B8 1B8 DP6 RO3",
			],
			home: [
				"GO5 1B7 GO4 BB GO3 2B8 K 1B9",
				"1B9 F8 1B7 GO4 K PO6 GO6 DP5",
				"F8 K BB K GO3 1B8 K 1B8",
				"F8 F8 K 1B9 K BB 1B7 BB",
				"DP4 1B9 K F8 F8 F7 1B9 1B9",
				"1B7 F8 BB 2B7 1B7 RO4 GO3 DP4",
				"K 1B8 GO6 K F9 1B8 K GO3",
				"F8 1B9 F7 2B8 GO5 K F9 BB",
			] },
		{ day: 4, kind: "A blowout", pitcher: "serrano", swings: false, line: [3, 0, 4, 0, 2, 0, 1, 0, 0, 0, 1, 1],
			away: [
				"1B8 1B7 GO6 BB 3B8 GO3 F9",
				"K FC6 F9",
				"1B8 GO6 2B8 F9 1B7 2B7 3B9 RO4",
				"1B7 GO3 F8 K",
				"K E5 HR8 F7 1B9 F8",
				"GO5 K DP4",
				"1B7 GO5 1B8 PO5 BB GO3",
				"K RO3 F8",
				"K GO4 K",
				"K K GO3",
				"GO6 FC6 HR8 F7",
				"K HR9 F8 K",
			],
			home: [
				"K 2B9 BB 2B7 GO6 K FC6 K",
				"K GO4 DP5 BB GO6 BB GO6 BB",
				"1B8 1B9 PO6 FC6 K 1B8 K K",
				"RO4 K GO4 RO3 RO4 GO3 BB K",
				"FC4 3B8 K BB F9 RO3 PO3 GO5",
				"K DP5 RO3 F9 1B8 BB BB K",
				"FC6 HR7 BB F9 K K DP6 1B7",
				"1B7 1B9 K 1B8 1B8 RO4 PO6 K",
			] },
		{ day: 5, kind: "A comeback", pitcher: "brannigan", swings: true, line: [4, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
			away: [
				"2B8 HR9 BB HR9 GO5 E6 PO6 BB GO5",
				"2B7 2B7 F8 F8 K",
				"K 1B7 F8 K",
				"K 1B8 GO4 PO3",
				"PO5 BB PO5 FC6",
				"K K K",
				"K 2B7 K GO5",
				"K K F7",
				"K F9 PO5",
				"1B9 K PO6 2B8 PO4",
				"2B8 RO4 F7 PO6",
				"HR8 RO3 K K",
			],
			home: [
				"GO3 1B7 F9 F8 K RO3 GO6 K",
				"1B9 K F7 K 1B7 PO4 RO3 1B9",
				"K 2B8 GO3 1B8 F7 GO5 2B8 3B9",
				"GO5 RO4 K K K GO3 HR8 1B8",
				"F8 K FC4 F7 GO3 K GO5 GO3",
				"HR9 HR9 PO5 K K K F9 PO5",
				"1B8 K K K BB K K PO4",
				"PO4 2B8 F8 1B7 FC6 GO6 F9 DP6",
			] },
		{ day: 6, kind: "A slugfest", pitcher: "dufresne", swings: false, line: [2, 0, 3, 0, 1, 0, 2, 0, 0, 1, 0, 1],
			away: [
				"HR9 FC4 K 2B7 1B9 F9",
				"F9 PO4 F7",
				"2B7 F9 3B9 K HR9 GO4",
				"1B9 K F9 K",
				"BB RO3 RO4 1B9 K",
				"RO3 GO6 GO5",
				"GO6 2B8 PO5 1B7 2B9 F8",
				"K PO3 1B7 RO4",
				"2B7 GO5 F9 DP4",
				"HR9 1B7 K BB F8 K",
				"GO6 K 1B9 F9",
				"K HR9 PO5 1B8 K",
			],
			home: [
				"PO4 BB 1B7 K 1B7 BB K GO5",
				"RO4 PO4 K GO3 F9 F9 RO4 E4",
				"BB 1B9 2B7 GO6 HR9 1B8 RO3 RO3",
				"RO4 1B8 1B7 1B9 1B9 2B7 GO3 K",
				"2B9 FC6 F8 K K F7 DP6 K",
				"PO5 1B7 F9 HR8 DP5 K 2B7 K",
				"PO4 K PO4 K BB F9 E5 F9",
				"PO3 BB 2B9 1B7 K HR9 GO3 F8",
			] },
		{ day: 7, kind: "Extra innings", pitcher: "holloway", swings: true, line: [1, 0, 0, 2, 0, 0, 0, 0, 0, 1, 1, 1],
			away: [
				"1B8 K 1B8 2B9 K GO5",
				"PO5 K FC6",
				"1B8 K K F8",
				"1B7 HR8 K FC6 F7",
				"GO6 1B9 GO4 GO4",
				"F9 GO6 F9",
				"F8 RO4 K",
				"1B7 K GO6 DP4",
				"RO3 K 1B7 GO4",
				"DP6 K 2B9 2B7 F7",
				"2B7 1B8 RO4 F9 FC4",
				"F8 PO4 HR8 GO3",
			],
			home: [
				"GO5 DP5 GO3 K RO3 F7 1B9 1B8",
				"K DP5 GO3 1B8 BB HR7 FC6 F8",
				"1B8 RO3 GO3 K 1B9 RO4 F7 F9",
				"F8 K GO6 1B7 F7 F7 K BB",
				"GO4 K 1B8 PO4 2B8 1B9 F7 E6",
				"F7 K F8 F9 GO6 GO6 HR7 2B7",
				"HR7 2B7 2B9 DP6 1B8 F7 K K",
				"GO5 K F9 K RO3 2B7 F9 K",
			] },
	];

	// His slot: he bats ninth. Teammates are slots 0 to 7.
	const HIM = 8;
	// An average man's running speed.
	const AVERAGE = 50;
	// The Herons are the page's lineup without its ninth man. Copied as the page loads, so a rating slider moved in Exhibition does not
	// change how fast a man runs in a script that was proven at his own speed.
	// His speed is an average man's. `BATTER` in main/tuning.js is the page's own value for him, which a block cannot read:
	// full-game-page-check.mjs holds the two equal.
	// A man's hands: `bats` and `throws` are "L" where they are left and not there where they are right; a team's `throws` is its own `pitcher`'s.
	const HERONS_PITCHER = "Amos Tully";
	const HOME = { name: "Herons", pitcher: HERONS_PITCHER, throws: "L", men: [...Lineup.PLAYERS.slice(0, HIM).map((man) => ({ ...man })), { name: "You", speed: AVERAGE, pos: Lineup.PLAYERS[HIM].pos }] };
	// The Lanterns are nine of the made-up hitters on the leaderboard, in batting order, each with where he plays. They have no running speed there:
	// AVERAGE. Who pitches for them is the day's `pitcher`.
	const LEFT = { bats: "L" };
	const ORDER = [["sato", "2B", LEFT], ["ocampo", "SS"], ["calderon", "RF"], ["maddox", "1B", { ...LEFT, throws: "L" }], ["brisco", "DH"], ["pike", "CF", LEFT], ["haverty", "3B"], ["lindqvist", "LF", LEFT], ["farrow", "C"]];
	const AWAY = { name: "Lanterns", men: ORDER.map(([id, pos, hands]) => {
		const man = Rivals.rows.find((row) => row.id === id);
		if (!man) {
			throw new Error(`no hitter "${id}" on the leaderboard`);
		}
		return { name: man.name, speed: AVERAGE, pos, ...hands };
	}) };
	// By half: the team at bat.
	const TEAMS = [AWAY, HOME];

	return { DAYS, HIM, TEAMS };
})();
