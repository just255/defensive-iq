import { loadTL } from "./tl-blocks.mjs";
const S = process.argv[2];
for (const k of ["good", "spin", "zone"]) {
  const { Vec2, Field, PitchPath, Contact, Flight } = loadTL(["tl-physics"], `${S}/v-${k}.html`);
  for (const [lv, mph, b, t] of [["mlb", 94.2, .46, 1.07], ["youth", 60, .38, .84]]) for (const [n, x, y] of [["low in", -.2, b + .02], ["high out", .2, t - .02]]) {
    const p = PitchPath.make("R", PitchPath.kind_row("four-seam"), mph, 1, new Vec2(x, y));
    const r = Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) - .2, aim: new Vec2(x, y - .03), zone: { bottom: b, top: t } }, { bats: "R", power: 50 });
    const f = Flight.predict(r.state.contact_at, r.state.velocity, 12, r.state.spin);
    console.log(k, lv, n, "attack", r.attack_deg.toFixed(2), "rpm", r.state.spin_rpm.toFixed(0), "carry ft", (f.distance / .3048).toFixed(1));
  }
}
