import { readFileSync, writeFileSync } from "node:fs";
import { loadTL } from "./tl-blocks.mjs";
const S = process.argv[2], src = readFileSync(S + "/index.html", "utf8");
const V = { good: src,
 spin: src.replace("u.y, pitch, attack, dt, bats)", "u.y, pitch, Swing.attack_deg(type), dt, bats)"),
 zone: src.replace("HitOval.zone_y(ball.y, swing.zone)", "HitOval.zone_y(ball.y, { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP })"),
 head: readFileSync(S + "/head-index.html", "utf8") };
for (const [k, t] of Object.entries(V)) {
  writeFileSync(`${S}/v-${k}.html`, t);
  const { Vec2, Field, PitchPath, Contact, Flight, Units } = loadTL(["tl-physics"], `${S}/v-${k}.html`);
  for (const [lv, mph, zb, zt] of [["mlb", 94.2, 0.46, 1.07], ["youth", 60, 0.38, 0.84]])
    for (const [nm, x, y] of [["low in", -0.2, zb + .02], ["high out", 0.2, zt - .02], ["mid", 0, (zb + zt) / 2]]) {
      const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), mph, 1.0, new Vec2(x, y));
      const r = Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) - 0.2, aim: new Vec2(x, y - 0.03), zone: { bottom: zb, top: zt } }, { bats: "R", power: 50 });
      console.log(k, lv, nm, r.kind, "attack", r.attack_deg?.toFixed(2), "launch", r.launch_deg.toFixed(2), "exit", r.exit_mph.toFixed(1), "rpm", r.state.spin_rpm?.toFixed(0));
    }
}
