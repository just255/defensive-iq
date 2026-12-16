import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics"], new URL("../index.html", import.meta.url).pathname.slice(1));
const H = TL.HitOval, C = TL.Contact, clamp0 = H.clamp_to_reach;
const zone = { bottom: .46, top: 1.07 };
const flight = (kind, mph, x, y) => TL.PitchPath.make("R", TL.PitchPath.kind_row(kind), mph, 1, new TL.Vec2(x, y), new TL.Vec3(-.6, 1.8, -16.7));
const k = .36, w = .2159 / 1.5, h = .61 / 3;
export function go(path, aim, { share = 1 / 3, err = 0, pref = 0, b = 0, type = "normal" }) {
  const t = path.time_at_z(TL.Field.FRONT_Z), base = { type, zone, tap_scale: share, slide_scale: 1 };
  const at = ms => ({ ...base, aim, click_t: t + ms / 1000 - TL.Swing.swing_time(type) });
  const o = C.resolve(path, at(err), { bats: "R", power: 50 }).oval.shape;
  H.clamp_to_reach = (p, z) => clamp0(p, z)
    .add(new TL.Vec2(H.slide(err / 1000) - H.slide((err + pref) / 1000), 0).rotated(o.tilt))
    .add(new TL.Vec2(0, o.ry * .5 * b).rotated(o.tilt));
  const r = C.resolve(path, at(err + pref), { bats: "R", power: 50 });
  H.clamp_to_reach = clamp0;
  return `${r.kind} ${r.exit_mph.toFixed(0)} mph ${r.launch_deg.toFixed(0)} deg spray ${r.spray_deg.toFixed(0)} off ${r.u.x.toFixed(2)},${r.u.y.toFixed(2)}`;
}
const FB = flight("four-seam", 94.2, 0, .765), CH = flight("changeup", 82.9, 0, .765);
const V = (x, y) => new TL.Vec2(x, y);
console.log("flight", FB.time_at_z(TL.Field.FRONT_Z), CH.time_at_z(TL.Field.FRONT_Z));
for (const share of [1 / 3, 1 / 5, 1 / 6]) for (const [n, dx, dy] of [["right", 0, 0], ["cell low", 0, -h], ["cell high", 0, h], ["cell in", -w, 0], ["cell out", w, 0], ["diag in-low", -w, -h], ["diag out-low", w, -h], ["corner far", 1.0 * w, 2 * h]])
  console.log(share.toFixed(2), n, go(FB, V(dx, .765 + dy), { share }));
for (const b of [-1, -.5, 0, .5, 1]) console.log("ball aim", b, go(FB, V(0, .765), { b }));
for (const pref of [-25, 0, 25]) for (const err of [0, -20, -50, 50]) console.log("pref", pref, "err", err, go(FB, V(0, .765), { pref, err }));
