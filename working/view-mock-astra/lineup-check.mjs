// node lineup-check.mjs [page]: the lineup's numbers, the saved book, and who runs in a play (v49).
import { argPage, loadPage, mulberry32 } from "./tl-blocks.mjs";

const { Lineup, TL } = loadPage(["tl-physics", "tl-play", "lineup"], argPage());
const { PLAYERS, credit, rates, three, blank, book } = Lineup;
let failed = 0;
function row(name, ok, seen) {
	failed += ok ? 0 : 1;
	console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : `: ${seen}`}`);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const only = (line) => Object.fromEntries(Object.entries(line).filter(([, n]) => n));
const gives = (name, end, want) => row(name, same(only(credit(end)), want), JSON.stringify(only(credit(end))));

// ---- The ratings he can change ----
{
	const man = PLAYERS[3], { own, changed, RATINGS } = Lineup, names = Object.keys(RATINGS), was = { ...man }, seen = [changed(man)];
	for (const name of names) { man[name] += 1; seen.push(changed(man)); man[name] = own(man, name); seen.push(changed(man)); }
	row("contact, timing and power can be changed, and each man's own are kept beside them", same(names, ["contact", "timing", "power"]) && same(seen, [false, true, false, true, false, true, false]) && same(man, was), JSON.stringify([names, seen, man]));
}

// ---- What each at-bat is worth ----
const hit = (bases, scoring) => ({ hit: true, bases, scoring, outs: 0, out_how: "" });
gives("a walk is no at-bat, and forcing a run in earns an RBI", { walk: true, runs: 1 }, { rbi: 1, bb: 1 });
gives("a strikeout is an at-bat", { strikeout: true }, { ab: 1, so: 1 });
gives("a single that scores one", { play: hit(1, "single"), runs: 1 }, { ab: 1, h: 1, rbi: 1 });
gives("a ground-rule double", { play: hit(2, "ground_rule_double") }, { ab: 1, h: 1, d: 1 });
gives("a triple", { play: hit(3, "triple"), runs: 2 }, { ab: 1, h: 1, t: 1, rbi: 2 });
gives("a grand slam", { play: hit(4, "home_run"), runs: 4 }, { ab: 1, h: 1, hr: 1, rbi: 4 });
gives("a sacrifice fly is no at-bat", { play: { hit: false, scoring: "sacrifice_fly", outs: 1, out_how: "caught" }, runs: 1 }, { rbi: 1, sf: 1 });
gives("a run on a ground out earns an RBI", { play: { hit: false, scoring: "out", outs: 1, out_how: "thrown out at first" }, runs: 1 }, { ab: 1, rbi: 1 });
gives("a run on a ground-ball double play does not", { play: { hit: false, scoring: "out", outs: 2, out_how: "thrown out at first" }, runs: 1 }, { ab: 1 });

// Babe Ruth, 1921 (Baseball-Reference): 540 AB, 204 H, 44 2B, 16 3B, 59 HR, 145 BB; his 4 times hit by a pitch, which the
// Count has not got, are left out, so his .512 on-base average reads a hair lower.
const ruth = rates({ ...blank(), ab: 540, h: 204, d: 44, t: 16, hr: 59, bb: 145 });
row("the rates agree with a real season", three(ruth.avg) === ".378" && three(ruth.slg) === ".846" && three(ruth.obp) === ".509", JSON.stringify(ruth));
row("nobody has batted: .000, not NaN", three(rates(blank()).ops) === ".000", rates(blank()).ops);

// ---- The saved book ----
const shelf = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } });
const quiet = (make) => { const { warn } = console; console.warn = () => {}; try { return make(); } finally { console.warn = warn; } };
{
	const storage = shelf(), first = book(storage);
	first.add("bell", credit({ play: hit(4, "home_run"), runs: 1 }));
	first.add("bell", { r: 1 });
	first.add("vargas", credit({ strikeout: true }));
	const next = book(storage);
	row("the numbers are there after a refresh", same(only(next.line("bell")), { ab: 1, h: 1, hr: 1, r: 1, rbi: 1 }), storage.text);
	row("today's start again", same(only(next.today("bell")), {}) && only(first.today("bell")).hr === 1, JSON.stringify(next.today("bell")));
	next.reset("bell");
	const last = book(storage);
	row("a reset clears one player and leaves the others", same(only(last.line("bell")), {}) && last.line("vargas").so === 1, storage.text);
}
for (const [what, text] of [["broken text", "{oops"], ["another version", '{"version":9,"players":{}}'], ["a line missing a number", '{"version":1,"players":{"bell":{"ab":3}}}'],
	["a line with a negative number", '{"version":1,"players":{"bell":{"ab":3,"h":1,"d":0,"t":0,"hr":0,"r":0,"rbi":-1,"bb":0,"so":1,"sf":0}}}']]) {
	const storage = shelf(text), kept = quiet(() => book(storage));
	kept.add("bell", credit({ strikeout: true }));
	row(`${what} is left alone and said`, storage.text === text && kept.problem !== null && kept.line("bell").so === 1, storage.text);
}
row("a full phone keeps the numbers until the page closes", quiet(() => {
	const full = book({ getItem: () => null, setItem() { throw new Error("full"); } });
	full.add("bell", credit({ walk: true }));
	return full.line("bell").bb === 1 && full.problem.includes("full");
}), "");

// ---- The order ----
row("nine hitters, each with his own id, number and position", PLAYERS.length === 9 && ["id", "no", "pos"].every((key) => new Set(PLAYERS.map((p) => p[key])).size === 9), "");
row("every rating is 0 to 99", PLAYERS.every((p) => ["contact", "timing", "power", "speed", "aggressive"].every((key) => p[key] >= 0 && p[key] <= 99)), "");

// ---- Who runs: the slots a play leaves on base and the slots it scores ----
const { Vec2, Vec3, PlayCount, Launch, Field } = TL;
// A ball hit `speed` mph off a 90 mph pitch met squarely belt high, at `up` and `spray` degrees.
function batted(speed, up, spray, opts) {
	const launch = Launch.launch_state(speed, up, spray, { pitch_ms: 36, attack_deg: 10, descent_deg: -6, spin_in: 0 }, new Vec2(0, 0));
	launch.contact_at = new Vec3(0, 0.8, Field.FRONT_Z);
	return PlayCount.simulate({ launch, t_contact: 0.42, rng: () => 0.5, ...opts });
}
{
	const slam = batted(114, 30, 2, { bases: [3, 2, 1], batter: 4 });
	row("a grand slam scores each man by his slot", slam.scoring === "home_run" && same([...slam.scored].sort(), [1, 2, 3, 4]) && same([...slam.bases_after], [-1, -1, -1]), `${slam.scoring} ${slam.scored}`);
	let kept = 0, wrong = "";
	for (let spray = -40; spray <= 40; spray += 8) for (const [speed, up] of [[80, 14], [95, 12], [70, -5], [88, 20]]) {
		const play = batted(speed, up, spray, { bases: [6, 5, -1], batter: 7 });
		const left = play.bases_after.filter((slot) => slot >= 0), men = [...left, ...play.scored];
		kept += left.length;
		if (play.ruling === "foul" ? left.length !== 2 : new Set(men).size !== men.length || men.some((slot) => ![5, 6, 7].includes(slot))
			|| play.runs !== play.scored.length || !play.third_out && play.outs + men.length !== 3) wrong ||= `${speed} mph ${up} deg ${spray}: ${play.scoring} left ${left} scored ${play.scored} outs ${play.outs}`;
	}
	row("no man is lost or doubled on any ball in play", kept > 0 && !wrong, wrong);
}
// A man's speed and aggressiveness reach his feet: over the same balls, a fast, bold man takes more bases than a slow, careful one.
{
	const taken = (man) => {
		let bases = 0, seed = 0;
		for (let spray = -40; spray <= 40; spray += 4) for (const [speed, up] of [[82, 14], [92, 13], [98, 16], [88, 22]]) for (let again = 0; again < 4; again++) {
			const play = batted(speed, up, spray, { rng: mulberry32(++seed), bases: [1, -1, -1], batter: 0, men: { batter: { speed: 50, aggressive: 50 }, r1: man } });
			if (!play.hit) continue;
			const at = play.bases_after.indexOf(1);
			bases += play.scored.includes(1) ? 4 : at + 1;
		}
		return bases;
	};
	const [slow, average, fast, bold, timid] = [[20, 50], [50, 50], [95, 50], [50, 95], [50, 5]].map(([speed, aggressive]) => taken({ speed, aggressive }));
	console.log(`    bases reached from first on the same hits: slow ${slow}, average ${average}, fast ${fast}; timid ${timid}, bold ${bold}`);
	row("speed counts", slow < average && average < fast, `${slow} ${average} ${fast}`);
	row("aggressiveness counts", timid < bold, `${timid} ${bold}`);
	row("a man rated 50 runs as Tin League's does", taken(undefined) === average, `${taken(undefined)} ${average}`);
}
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exitCode = failed ? 1 : 0;
