// What scaling the tap's miss (and the timing slide) does to the owner's swing and to the size of the good tap area.
// Nothing in the page changes: the aim is moved to ball + s * (tap - ball), and the slide constant is scaled in memory.
import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics"], "index.html");
const { Vec2, Field, PitchPath, Contact, HitOval } = TL, IN = 0.0254;
const zone = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP }, R0 = HitOval.TIMING_RADIUS;
const swing = (ball, missX, missY, ms, s, ts) => {
	const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), 80.9, 1.0, ball);
	HitOval.TIMING_RADIUS = R0 * ts;
	const r = Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) + ms / 1000 - TL.Swing.swing_time("normal"),
		aim: new Vec2(ball.x + s * missX * IN, ball.y + s * missY * IN), zone }, { bats: "R", power: 50 });
	HitOval.TIMING_RADIUS = R0;
	return r;
};
const say = (r) => r.contact ? `${r.kind} ${r.exit_mph.toFixed(0)} mph ${r.launch_deg.toFixed(0)} deg` : "MISS";
const own = new Vec2((530 - 467) / 340 * 17 * IN, zone.top - (839 - 682) / (1136 - 682) * (zone.top - zone.bottom));
console.log("OWNER'S SWING (tap 0.75 in over, 1.55 in high, 49 ms early)");
for (const s of [1, 0.5, 1 / 3, 0.25]) for (const ts of [1, 0.5, 1 / 3]) {
	console.log(`  tap x${s.toFixed(2)} timing slide x${ts.toFixed(2)}: ${say(swing(own, 0.75, 1.55, -49, s, ts))}`);
}
const mid = new Vec2(0, (zone.bottom + zone.top) / 2);
console.log("\nMIDDLE PITCH, ON TIME: vertical tap miss, in (+ = tap above the ball)");
for (const s of [1, 0.5, 1 / 3, 0.25]) {
	console.log(`  tap x${s.toFixed(2)}: ` + [-6, -4, -3, -2, -1, 0, 1, 2, 3, 4, 6].map((y) => `${y}: ${say(swing(mid, 0, y, 0, s, 1))}`).join(" | "));
	const ok = (lo, hi) => { const g = []; for (let y = -9; y <= 9.001; y += 0.02) { const r = swing(mid, 0, y, 0, s, 1);
		if (r.kind === "in_play" && r.launch_deg >= lo && r.launch_deg <= hi) g.push(y); } return `${g[0].toFixed(1)} to ${g.at(-1).toFixed(1)} (${(g.at(-1) - g[0]).toFixed(1)} in tall)`; };
	console.log(`      line drive 10-25 deg: ${ok(10, 25)}; 0-35 deg: ${ok(0, 35)}; any contact in play: ${ok(-90, 90)}`);
}
console.log("\nMIDDLE PITCH, TAP ON THE BALL: timing only");
for (const ts of [1, 0.5, 1 / 3]) console.log(`  slide x${ts.toFixed(2)}: ` + [-49, -40, -30, -20, -10, 0, 10, 20, 30, 40, 49].map((ms) => { const r = swing(mid, 0, 0, ms, 1, ts); return `${ms}: ${say(r)} spray ${r.spray_deg.toFixed(0)}`; }).join(" | "));
