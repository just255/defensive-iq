// Lead probe (SHEET-10 plan): the Count's head-on exit speed at u.x 0 and +-1 (the barrel's ends) per level and pitch,
// against Tin's EV_FLOOR 55 mph (batted_ball.gd:103). A taper lerps exit speed toward 55; if the edge is under 55,
// the "floor" would RAISE it. Run: node .proof-10/lead10_probe_ev.mjs
import { loadTL } from "../tl-blocks.mjs";
const TL = loadTL(["tl-physics"]);
const { Swing, Contact, PitchPath, Units, Field, Vec2 } = TL;
const IN = 0.0254;
// Hand copy of index.html LEVELS (mph, bat) and PITCH_TYPES speedRatio, read 2026-12-14.
const LEVELS = {
  youth: { mph: 60, bat: { mph: 46, lengthIn: 30, oz: 20 } },
  "13u": { mph: 65, bat: { mph: 54, lengthIn: null, oz: null } },
  hs: { mph: 81.5, bat: { mph: 65, lengthIn: 33, oz: 30 } },
  mlb: { mph: 94.2, bat: null },
};
const KINDS = [["four-seam", 1], ["changeup", 0.88], ["curveball", 0.82]];
const BATTER = { bats: "R", contact: 50, power: 50 };
for (const [name, lv] of Object.entries(LEVELS)) {
  let type = Swing.NORMAL;
  if (lv.bat) {
    type = "normal-" + name;
    Swing.TYPES[type] = { ...Swing.TYPES.normal, bat_mph: lv.bat.mph };
  }
  const b = lv.bat && lv.bat.lengthIn
    ? { ...BATTER, bat: { length_m: lv.bat.lengthIn * IN, mass_kg: lv.bat.oz / Units.KG_TO_OZ } } : BATTER;
  for (const [kind, ratio] of KINDS) {
    const p = PitchPath.make("R", PitchPath.kind_row(kind), lv.mph * ratio, 1, new Vec2(0, (Field.ZONE_BOTTOM + Field.ZONE_TOP) / 2));
    const v = p.plate_speed();
    const ev = (ux) => Units.mph(Contact._head_on(type, b, ux, v));
    const row = [name, kind, (lv.mph * ratio).toFixed(1), ev(0).toFixed(1), ev(1).toFixed(1), ev(-1).toFixed(1),
      (ev(1) * Math.cos(Math.asin(0.9))).toFixed(1)];
    console.log(row.join("\t") + (Math.min(ev(1), ev(-1)) < 55 ? "\tEDGE BELOW 55" : ""));
  }
}
console.log("cols: level kind pitch_mph ev(u.x 0) ev(u.x +1 end) ev(u.x -1 handle) ev(+1)*cos(asin .9)");
