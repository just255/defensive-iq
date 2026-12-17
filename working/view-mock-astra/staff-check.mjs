// node staff-check.mjs [page]: the five pitchers - who they are, their plans, and what they learn about the batter (v50).
import { argPage, loadPage, mulberry32 } from "./tl-blocks.mjs";

const { Staff, TL } = loadPage(["tl-physics", "tl-play", "tl-pitching", "staff"], argPage());
const { PITCHERS, KINDS, SWING_PCT } = Staff;
const ZONE = { half_width: 8.5 * 0.0254, bottom: 0.46, top: 1.07 }, EMPTY = TL.Regulation.EMPTY, PITCHES = 2500;
let failed = 0;
function row(name, ok, seen) {
	failed += ok ? 0 : 1;
	console.log(`[${ok ? "PASS" : "FAIL"}] ${name}: ${seen}`);
}
const man = (id) => PITCHERS.find((p) => p.id === id);
const pct = (share) => `${Math.round(100 * share)}%`;
// `PITCHES` of his at `count`, as plans, against a batter he knows as `known`.
function plans(id, count, { known = Staff.memory(), kinds = [], bases = [EMPTY, EMPTY, EMPTY], outs = 0, power = 50 } = {}) {
	const [balls, strikes] = count.split("-").map(Number), arm = Staff.arm(man(id)), rng = TL.PlayCount.Rng(mulberry32(5));
	const spot = { count: { balls, strikes }, kinds, zone: ZONE, bases, outs, bats_right: true, power, known };
	return Array.from({ length: PITCHES }, () => {
		const plan = arm.choose(spot, rng), [x, y] = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, ZONE);
		return { ...plan, region: Staff.regionOf(new TL.Vec2(x, y), ZONE) };
	});
}
const share = (list, test) => list.filter(test).length / list.length;
const isIn = (p) => p.region === "in", is = (kind) => (p) => p.kind === kind, fast = (p) => p.family === TL.PitchingPlans.FASTBALL;

// ---- Who they are ----
row("five men, each with his own id, number, name, type and photo", ["id", "no", "name", "type", "photo"].every((key) => new Set(PITCHERS.map((p) => p[key])).size === 5), PITCHERS.map((p) => p.type).join(", "));
for (const p of PITCHERS) {
	const whole = p.pitches.length >= 4 && p.pitches.every(([kind, role, control]) => KINDS[kind] && TL.PitchSpots.WAY_PCT[kind] && TL.PitchRoles.ROLES.includes(role) && control >= 1 && control <= 99);
	const leans = [...Object.values(p.lean.bands).map((b) => [b, 4]), ...Object.values(p.lean.ways ?? {}).map((w) => [w, 8])].every(([list, n]) => list.length === n && list.every((x) => x > 0));
	const s = p.season, sums = s && s.ip === 180 && ["h", "hr", "r", "bb", "so"].every((k) => Number.isInteger(s[k])) && Math.abs(9 * s.r / s.ip - s.era) < 0.06;
	row(`${p.type}: known pitches, whole leans, a season whose ERA is its runs`, whole && leans && sums, JSON.stringify(s));
}
row("the next game's man is never the last one, and every other one comes up", PITCHERS.every((last) => {
	const seen = new Set(Array.from({ length: 100 }, (_, i) => Staff.next(last.id, i / 100).id));
	return seen.size === 4 && !seen.has(last.id);
}) && new Set(Array.from({ length: 100 }, (_, i) => Staff.next(null, i / 100).id)).size === 5, "4 of 4 after each, 5 of 5 with nobody before");

// Every pitch he can throw must fly: v50 shipped a sweeper with no physics, and each one stopped the game.
for (const kind of Object.keys(KINDS)) {
	let seen;
	try {
		const row = TL.PitchPath.kind_row(kind), mph = 95 * KINDS[kind].ratio;
		const path = TL.PitchPath.make("R", row, mph, 1, new TL.Vec2(0, 0.75));
		const plain = TL.PitchTrajectory.crossing(path.samples[0][0], path.samples[0][1], TL.Vec3.ZERO, TL.Field.FRONT_Z).position;
		seen = { ms: Math.round(1000 * path.time_at_z(TL.Field.FRONT_Z)), ride_in: +((0.75 - plain.y) * 39.37).toFixed(1), run_in: +((0 - plain.x) * 39.37).toFixed(1) };
	} catch (e) {
		seen = { error: String(e.message) };
	}
	row(`a ${kind} flies`, seen.ms > 350 && seen.ms < 650, JSON.stringify(seen));
}

// ---- Their plans ----
const high = (p) => p.aim.y > 0.5, low = (p) => p.aim.y < 0.5;
const heat = plans("holloway", "0-1").filter(is("four-seam"));
row("Power throws his fastball up", share(heat, high) > 0.75, pct(share(heat, high)));
const ground = plans("brannigan", "0-1");
row("Ground ball stays low", share(ground, low) > 0.65, pct(share(ground, low)));
const onFirst = (bases) => share(plans("brannigan", "0-0", { bases }), is("sinker"));
row("Ground ball leans on the sinker with a man on first", onFirst([0, EMPTY, EMPTY]) > onFirst([EMPTY, EMPTY, EMPTY]) + 0.04, `${pct(onFirst([0, EMPTY, EMPTY]))}, ${pct(onFirst([EMPTY, EMPTY, EMPTY]))} with nobody on`);
const heart = (id) => share(plans(id, "2-0"), (p) => p.band === TL.AttackZones.HEART);
row("Painter gives in over the plate less than Power when he is behind", heart("mercer") < heart("holloway") - 0.1, `${pct(heart("mercer"))} heart, Power ${pct(heart("holloway"))}`);
const split = (count) => share(plans("serrano", count), is("splitter"));
row("Chaser saves the splitter for two strikes, and not at 3-2", split("0-0") < 0.2 && split("0-2") > 0.5 && split("3-2") < 0.35, ["0-0", "0-2", "3-2"].map((c) => `${c} ${pct(split(c))}`).join(", "));
const top = (count) => Math.max(...man("dufresne").pitches.map(([kind]) => share(plans("dufresne", count), is(kind))));
row("Crafty has no favorite, whatever the count", ["0-0", "3-0", "0-2"].every((c) => top(c) < 0.28), ["0-0", "3-0", "0-2"].map((c) => `${c} at most ${pct(top(c))}`).join(", "));
const again = share(plans("dufresne", "1-1", { kinds: ["cutter"] }), is("cutter")), usual = share(plans("dufresne", "1-1"), is("cutter"));
row("Crafty seldom throws the same pitch twice running", again < usual * 0.65, `${pct(again)} after one, ${pct(usual)} otherwise`);
for (const id of ["holloway", "brannigan", "mercer", "serrano"]) {
	const at30 = share(plans(id, "3-0"), fast), at02 = share(plans(id, "0-2"), fast);
	row(`${man(id).type} throws a fastball at 3-0 as MLB does (93%), and far fewer at 0-2`, at30 > 0.85 && at02 < at30 - 0.25, `${pct(at30)}, ${pct(at02)} at 0-2`);
}

// ---- What they learn ----
// A memory of `n` pitches at `stage`: the batter's swing at each region by `swings`, worth `worth` on `kind`.
function batter(n, stage, swings, { kind = "four-seam", worth = -0.02 } = {}) {
	const known = Staff.memory();
	for (let i = 0; i < n; i++) {
		const region = ["in", "down", "in", "up", "in", "side"][i % 6];
		known.add({ kind, stage, region, swung: swings(region), worth: swings(region) ? worth : 0 });
	}
	return known;
}
const nobody = Staff.memory();
row("with nothing seen, the batter is MLB's average one", Object.entries(SWING_PCT).every(([stage, regions]) => Object.entries(regions).every(([region, p]) => Math.abs(nobody.swings(stage, region) - p / 100) < 1e-9)) && nobody.damage("slider") === 0 && nobody.tell() === "", "every stage and place");
const free = batter(36, "first", () => true), taker = batter(36, "first", () => false);
for (const id of PITCHERS.map((p) => p.id)) {
	const z = (known) => share(plans(id, "0-0", { known }), isIn), plain = z(nobody);
	row(`${man(id).type} throws a free swinger fewer first-pitch strikes and a taker more`, z(free) < plain - 0.03 && z(taker) > plain + 0.01, `${pct(z(free))}, ${pct(plain)} to an average batter, ${pct(z(taker))}`);
}
const gap = (id) => share(plans(id, "0-0"), isIn) - share(plans(id, "0-0", { known: free }), isIn);
row("Crafty adjusts the most", PITCHERS.every((p) => p.id === "dufresne" || gap("dufresne") > gap(p.id)), PITCHERS.map((p) => `${p.type} ${Math.round(100 * gap(p.id))}`).join(", "));
const crushed = Staff.memory();
for (let i = 0; i < 3; i++) {
	crushed.add({ kind: "four-seam", stage: "even", region: "in", swung: true, worth: 1.4 });
}
const ff = (known) => share(plans("holloway", "1-1", { known }), is("four-seam"));
row("three homers off the fastball and he throws fewer of them", ff(crushed) < ff(nobody) - 0.1, `${pct(ff(crushed))}, ${pct(ff(nobody))} before`);
row("he stops giving in once the batter changes", (() => {
	const known = batter(36, "first", () => true), before = known.swings("first", "in");
	for (let i = 0; i < 60; i++) {
		known.add({ kind: "four-seam", stage: "first", region: "in", swung: false, worth: 0 });
	}
	return before > 0.7 && known.swings("first", "in") < 0.35;
})(), "60 taken first pitches undo 36 swings");
const long = batter(200, "first", () => true);
row("he remembers the last 160 pitches he saw, the newest at the end, the 200th being a down one", nobody.seen.length === 0 && long.seen.length === 160 && long.seen.at(-1).region === "down", `${nobody.seen.length}, ${long.seen.length}, ${long.seen.at(-1).region}`);
row("what stands out is said in words", free.tell() !== "" && taker.tell() !== "", `"${free.tell()}", "${taker.tell()}"`);
const loaded = [0, 1, 2], balls = (bases) => 1 - share(plans("mercer", "3-1", { bases }), isIn);
row("the bases full cost him more to miss", balls(loaded) < balls([EMPTY, EMPTY, EMPTY]), `${pct(balls(loaded))} off the plate, ${pct(balls([EMPTY, EMPTY, EMPTY]))} with nobody on`);
const slug = share(plans("mercer", "1-0", { power: 99 }), isIn), punch = share(plans("mercer", "1-0", { power: 20 }), isIn);
row("he pitches a power hitter more carefully", slug < punch - 0.03, `${pct(slug)} strikes, ${pct(punch)} to a light hitter`);

console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;
