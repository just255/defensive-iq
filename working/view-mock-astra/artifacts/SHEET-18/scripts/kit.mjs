import { loadPage, pageDecl } from "file:///E:/dev/defensive-iq/working/view-mock-astra/tl-blocks.mjs";
export const PAGE = "E:/dev/defensive-iq/working/view-mock-astra/index.html";
export const ctx = loadPage(["tl-physics","tl-play","tl-pitching"], PAGE);
export const TL = ctx.TL;
const d = (n, s = {}) => pageDecl(PAGE, n, s);
export const IN = d("IN"), ZONE_WIDTH_IN = d("ZONE_WIDTH_IN"), LEVELS = d("LEVELS", { IN });
export const PITCH_TYPES = d("PITCH_TYPES"), BATTER = d("BATTER"), POSE = d("CONTACT_POSE_MS");
const PLATE_W = d("PLATE_W", { ZONE_WIDTH_IN, IN }), PLATE_DEPTH = d("PLATE_DEPTH", { ZONE_WIDTH_IN, IN });
const CATCH_DEPTH = d("CATCH_DEPTH", { IN });
export const zoneOf = d("zoneOf", { PLATE_W }), cellOf = d("cellOf");
const plateTarget = d("plateTarget", { TL, cellOf, zoneOf }), toTL = d("toTL", { TL, PLATE_DEPTH });
export const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const fromTL = d("fromTL", { v, PLATE_DEPTH });
const throwPitch = d("throwPitch", { TL, plateTarget, toTL, fromTL, CATCH_DEPTH, PLATE_DEPTH });
const swingType = d("swingType", { TL });
export const batterFor = d("batterFor", { BATTER, IN, TL });
const swingAt = d("swingAt", { TL, CONTACT_POSE_MS: POSE, IN, swingType, zoneOf, batterFor });
export function pitch(key, x, y, speed = null, type = 0) {
  const L = LEVELS[key], t = PITCH_TYPES[type];
  return throwPitch({ type: t, speed: speed ?? L.mph * t.speedRatio, x, y }, fromTL(TL.Field.release_point(TL.Field.RIGHT)), L);
}
export { swingAt, PLATE_W };
export function swing(key, p, dx, dy, ms, sc) {
  const c = p.crossing;
  return swingAt(p, v(c.x + dx * IN, c.y + dy * IN, c.z), p.flightMs + ms - POSE, { tap: sc[0], slide: sc[1] }, LEVELS[key]).contact;
}
export const say = (c) => (c.contact ? `${c.kind === "swinging_strike" ? "TIP" : c.kind} ${c.exit_mph.toFixed(0)}mph ${c.launch_deg.toFixed(0)}deg sp${c.spray_deg.toFixed(0)}` : "MISS" + (c.timing_miss ? "(t)" : ""));
