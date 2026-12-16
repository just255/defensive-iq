import { loadTL } from "./tl-blocks.mjs";
const S = process.argv[2], IN = 0.0254;
const Z = { youth: [60, 0.38, 0.84], "13u": [65, 0.40, 0.91], hs: [81.5, 0.45, 1.04], mlb: [94.2, 0.46, 1.07] };
for (const pg of ["head-index.html", "index.html"]) {
  const { Vec2, Field, PitchPath, Contact } = loadTL(["tl-physics"], `${S}/${pg}`);
  const at = (lv, x, y, dx, dy, ms = 0) => {
    const [mph, b, t] = Z[lv], p = PitchPath.make("R", PitchPath.kind_row("four-seam"), mph, 1.0, new Vec2(x, y));
    return Contact.resolve(p, { type: "normal", click_t: p.time_at_z(Field.FRONT_Z) - 0.2 + ms / 1000, aim: new Vec2(x + dx * IN, y + dy * IN), zone: { bottom: b, top: t } }, { bats: "R", power: 50 });
  };
  const f = (r) => `${r.kind}/${r.contact ? "c" : "-"} off ${r.oval.off.x.toFixed(3)},${r.oval.off.y.toFixed(3)} la ${r.launch_deg.toFixed(1)} ev ${r.exit_mph.toFixed(1)} tm ${r.timing_miss}`;
  console.log("== " + pg);
  for (const lv of Object.keys(Z)) {
    const [, b, t] = Z[lv];
    for (const d of [3.3, 3.7, 4.0]) console.log(lv, "below", d, f(at(lv, 0, b - d * IN, 0, 0)));
    for (const d of [3.2, 3.3]) console.log(lv, "above", d, f(at(lv, 0, t + d * IN, 0, 0)));
    for (const s of [-1, 1]) console.log(lv, "off 4.2", s, f(at(lv, s * (8.5 + 4.2) * IN, (b + t) / 2, 0, 0)));
  }
  const m = (0.40 + 0.91) / 2;
  for (const a of [[0, -2], [0, 0], [0, 2], [0, 5], [0, -5], [7, 0], [0, 0, 61], [0, 0, 52], [0, 6], [0, -6]]) console.log("13u kit", a.join(), f(at("13u", 0, m, ...a)));
}
