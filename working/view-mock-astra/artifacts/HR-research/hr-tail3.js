
// Carry against a real-shaped wall: Tin's 325 / 395 / 330 ft, 8 ft, linear in bearing (rough).
const SC = { tap: 1 / 3, slide: 1 / 2 }, level = LEVELS.mlb;
const rel = fromTL(TL.Field.release_point(TL.Field.RIGHT));
const wall = (b) => b < 0 ? 395 + (b / 45) * 70 : 395 - (b / 45) * 65;
for (const [name, x, y] of [["middle", 0, 0], ["low in", -.6, .6], ["middle in", -.6, 0], ["high in", -.6, -.6], ["low mid", 0, .6], ["away", .6, 0]]) {
	const pitch = throwPitch({ type: PITCH_TYPES[0], speed: 94.2, x, y }, rel, level); const hr = [];
	for (let dt = -60; dt <= 40; dt += 5) for (let dy = -8; dy <= 2; dy += .5) {
		const c = swingOf(pitch, [dt, 0, dy], SC, level).contact; if (c.kind !== "in_play") continue;
		const l = TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing;
		const b = Math.atan2(l.x, -l.z) * 180 / Math.PI; if (Math.abs(b) > 45) continue;
		const d = Math.hypot(l.x, l.z) / .3048; if (d > wall(b) + 8) hr.push([dt, dy, d, b, c.exit_mph, c.launch_deg]);
	}
	const R = (i) => hr.length ? `${Math.min(...hr.map((h) => h[i])).toFixed(0)}..${Math.max(...hr.map((h) => h[i])).toFixed(0)}` : "-";
	console.log(name.padEnd(10), "would clear:", hr.length, "of 441 | ms", R(0), "| tap in", R(1), "| ft", R(2), "| bearing", R(3), "| EV", R(4), "| LA", R(5));
}
