// The owner's 2026-12-15 5:39 swing (screenshot): an 80.9 mph fastball, aim 1.7 in, 49 ms early, 58.5 mph at -17 deg.
// Pixel reads: zone 17 in = 340 px wide, x 298..636; tap (545,808), ball (530,839), zone y 682..1136.
import { loadTL } from "../tl-blocks.mjs";
for (const page of process.argv.slice(2)) {
	const TL = loadTL(["tl-physics"], page);
	const { Vec2, Field, PitchPath, Contact, HitOval } = TL, IN = 0.0254;
	const zone = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP };
	const bx = (530 - 467) / 340 * 17 * IN, by = zone.top - (839 - 682) / (1136 - 682) * (zone.top - zone.bottom);
	const tap = new Vec2(bx + 15 / 20 * IN, by + 31 / 20 * IN);
	const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), 80.9, 1.0, new Vec2(bx, by));
	console.log(page);
	for (const ms of [-49, -20, 0]) {
		const r = Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) + ms / 1000 - 0.2, aim: tap, zone }, { bats: "R", power: 50 });
		console.log(`  ${ms} ms: ${r.kind} ${r.exit_mph.toFixed(1)} mph ${r.launch_deg.toFixed(0)} deg spray ${r.spray_deg.toFixed(0)}; slid ${(r.oval.slide_m / IN).toFixed(1)} in; off x ${r.oval.off.x.toFixed(2)} y ${r.oval.off.y.toFixed(2)} barrel ${r.oval.onBarrel} sweet ${r.oval.sweet}`);
	}
}
