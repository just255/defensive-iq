// The nine hitters, the pitcher they face, and each hitter's numbers (bb-1619 to bb-1621, bb-1627). Pure: the page hands
// in the storage, and nothing here reads the game or the page. Ratings are 0-99, 50 average.
globalThis.Lineup = (() => {
	"use strict";

	// In batting order. `photo` is his card's picture, cards/<photo>.jpg.
	const PLAYERS = [
		{ id: "bell", no: 7, name: "Marcus Bell", pos: "CF", photo: "bat-load", contact: 68, timing: 60, power: 41, speed: 93, aggressive: 82 },
		{ id: "lindgren", no: 12, name: "Theo Lindgren", pos: "2B", photo: "bat-finish", contact: 84, timing: 72, power: 34, speed: 66, aggressive: 55 },
		{ id: "rivers", no: 34, name: "Dante Rivers", pos: "1B", photo: "bat-stance", contact: 35, timing: 50, power: 99, speed: 38, aggressive: 45 },
		{ id: "castellano", no: 21, name: "Owen Castellano", pos: "RF", photo: "bat-portrait", contact: 52, timing: 55, power: 78, speed: 61, aggressive: 60 },
		{ id: "okafor", no: 5, name: "Ray Okafor", pos: "3B", photo: "bat-load", contact: 50, timing: 52, power: 72, speed: 47, aggressive: 38 },
		{ id: "vargas", no: 18, name: "Nico Vargas", pos: "LF", photo: "bat-stance", contact: 55, timing: 48, power: 57, speed: 77, aggressive: 88 },
		{ id: "whitlock", no: 44, name: "Sam Whitlock", pos: "DH", photo: "bat-finish", contact: 40, timing: 45, power: 75, speed: 25, aggressive: 22 },
		{ id: "pruitt", no: 27, name: "Jonah Pruitt", pos: "C", photo: "bat-portrait", contact: 45, timing: 50, power: 52, speed: 31, aggressive: 30 },
		{ id: "navarro", no: 2, name: "Eli Navarro", pos: "SS", photo: "bat-stance", contact: 62, timing: 54, power: 28, speed: 85, aggressive: 71 },
	];
	const POSITIONS = { CF: "Center field", "2B": "Second base", "1B": "First base", RF: "Right field", "3B": "Third base",
		LF: "Left field", DH: "Designated hitter", C: "Catcher", SS: "Shortstop" };

	// The ratings the player can change, by the name each has on the card, and what every man came with.
	const RATINGS = { contact: "Contact", timing: "Timing", power: "Power" };
	const CAME_WITH = new Map(PLAYERS.map((man) => [man.id, { ...man }]));
	const own = (man, rating) => CAME_WITH.get(man.id)[rating];
	const changed = (man) => Object.keys(RATINGS).some((rating) => man[rating] !== own(man, rating));

	const lastName = ({ name }) => name.split(" ").at(-1);

	const STATS = ["ab", "h", "d", "t", "hr", "r", "rbi", "bb", "so", "sf"];
	const EXTRA_BASES = { 2: "d", 3: "t" };
	const blank = () => Object.fromEntries(STATS.map((stat) => [stat, 0]));

	// What a finished at-bat adds to the batter's line. `end`: {walk} or {strikeout} or {play: the simulated play}, and
	// `runs`, how many scored. A double play on the ground earns no RBI, and a sacrifice fly is not an at-bat.
	function credit({ walk = false, strikeout = false, play = null, runs = 0 }) {
		const line = blank();
		if (walk) {
			return { ...line, bb: 1, rbi: runs };
		}
		const flied = play?.scoring === "sacrifice_fly";
		line.ab = flied ? 0 : 1;
		line.sf = flied ? 1 : 0;
		line.so = strikeout ? 1 : 0;
		if (!play) {
			return line;
		}
		if (play.hit) {
			line.h = 1;
			if (play.scoring === "home_run") {
				line.hr = 1;
			} else if (EXTRA_BASES[play.bases]) {
				line[EXTRA_BASES[play.bases]] = 1;
			}
		}
		const grounded_into_two = play.outs > 1 && play.out_how !== "caught";
		line.rbi = grounded_into_two ? 0 : runs;
		return line;
	}

	// The rates of a line, as numbers; 0 when there is nothing to divide by.
	function rates({ ab, h, d, t, hr, bb, sf }) {
		const share = (n, of) => (of > 0 ? n / of : 0);
		const obp = share(h + bb, ab + bb + sf);
		const slg = share(h + d + 2 * t + 3 * hr, ab);
		return { avg: share(h, ab), obp, slg, ops: obp + slg };
	}

	// ".280", "1.000".
	const three = (rate) => rate.toFixed(3).replace(/^0/, "");

	const KEY = "count-lineup";
	const VERSION = 1;
	// Whether `line` has every stat, each a whole number from 0.
	const isLine = (line) => line !== null && typeof line === "object" && STATS.every((stat) => Number.isInteger(line[stat]) && line[stat] >= 0);

	// The saved lines in `storage` (anything Storage-shaped): {line(id), today(id), add(id, line), reset(id), problem}. Other tabs save there
	// too: see SharedSave. Saved numbers it cannot read are left as they are and the book goes on with what it has, saying why in `problem`;
	// they are written over only by a reset. A change that could not be written says so too.
	function book(storage) {
		const today = {}, made = { problem: null, line, today: (id) => today[id] ?? blank(), add, reset };
		const trouble = (problem) => {
			made.problem = problem;
			console.warn(`The lineup's stats: ${problem}`);
		};
		const players = SharedSave.open({
			load: () => storage.getItem(KEY),
			store: (text) => storage.setItem(KEY, text),
			parse(text) {
				const value = JSON.parse(text);
				if (value?.version !== VERSION || !Object.values(value.players ?? [null]).every(isLine)) {
					throw new Error("not a book this page can read");
				}
				return value.players;
			},
			format: (lines) => JSON.stringify({ version: VERSION, players: lines }),
			start: {},
			leaves: () => true,
			unreadable: (error) => trouble(`the saved ones could not be read (${error.message})`),
			unsaved: (error) => trouble(`not saved on this device (${error.message})`),
		});
		const plus = (old, more) => Object.fromEntries(STATS.map((stat) => [stat, (old?.[stat] ?? 0) + (more[stat] ?? 0)]));
		function line(id) {
			return players.value[id] ?? blank();
		}
		function add(id, more) {
			const added = (lines) => ({ ...lines, [id]: plus(lines[id], more) });
			players.change(added);
			Object.assign(today, added(today));
		}
		function reset(id) {
			players.change(({ [id]: cleared, ...others }) => others, { over: true });
			delete today[id];
		}
		return made;
	}

	return { PLAYERS, POSITIONS, RATINGS, own, changed, lastName, STATS, blank, isLine, credit, rates, three, book };
})();
