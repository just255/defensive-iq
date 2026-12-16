// Where the judged bat's sweet spot sat against the ball on the owner's swing (the picture's bat A), at each scale.
import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics"], "index.html");
const { Vec2, Field, PitchPath, Contact, HitOval, Swing } = TL, IN = 0.0254, R0 = HitOval.TIMING_RADIUS;
const zone = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP };
const ball = new Vec2((530 - 467) / 340 * 17 * IN, zone.top - (839 - 682) / (1136 - 682) * (zone.top - zone.bottom));
for (const [s, ts] of [[1, 1], [0.5, 0.5], [1 / 3, 0.5], [1 / 3, 1 / 3]]) {
	HitOval.TIMING_RADIUS = R0 * ts;
	const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), 80.9, 1.0, ball);
	const r = Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) - 0.049 - Swing.swing_time("normal"),
		aim: new Vec2(ball.x + s * 0.75 * IN, ball.y + s * 1.55 * IN), zone }, { bats: "R", power: 50 });
	const o = r.oval;
	console.log(`tap x${s.toFixed(2)} slide x${ts.toFixed(2)}: ball ${(o.off.x * o.shape.rx / IN).toFixed(1)} in past the sweet spot toward the tip, ${(-o.off.y * o.shape.ry / IN).toFixed(1)} in under the bat's line; ${r.exit_mph.toFixed(0)} mph ${r.launch_deg.toFixed(0)} deg`);
}
