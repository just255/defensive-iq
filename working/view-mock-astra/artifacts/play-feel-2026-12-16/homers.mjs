// What a tap must do for an MLB home run: node homers.mjs, in build-23 (live v22 code; wall: today's circle, and SHEET-21's rounded one)
import { loadTL, mulberry32, pageDecl } from "../tl-blocks.mjs";
const J = "E:/dev/defensive-iq/working/view-mock-astra/", PAGE = J + "build-23/live/index.html";
const TL = loadTL(["tl-physics", "tl-play"], PAGE), RD = loadTL(["tl-physics", "tl-play"], J + "build-21/round-play.html");
const { Contact, Vec2, Field, Units, Swing } = TL, F = Units.M_TO_FT, IN = 0.0254;
const LV = pageDecl(PAGE, "LEVELS", { IN }), L = LV.mlb, zone = { bottom: L.zone[0], top: L.zone[1] };
const kind = TL.PitchPath ? Object.getOwnPropertyNames(TL.PitchPath).join() : "";
const type = Swing.NORMAL ?? "normal"; console.log("swing type", JSON.stringify(type), "PitchPath", kind, "zone", JSON.stringify(zone), "power 50 bat speed");
export { TL, RD, LV, L, zone, IN, F, type, mulberry32 };
