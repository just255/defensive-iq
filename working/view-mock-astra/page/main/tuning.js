// === TUNING CONSTANTS: pitch selection and aim are Tin League's (`tl-pitching` above, SHEET-8); the pitch speeds stay
// the Count's. Everything from the pitch's flight to the play's result is Tin League's physics (the TL section above,
// SHEET-5). ===
// The recorded delivery replaces the 2D random 1000–1500 ms windup.
const ZONE_WIDTH_IN = 17;
const SWING_MARGIN_ZONE_WIDTH = 0.5;
const BALLS_FOR_WALK = TL.Count.BALLS_FOR_WALK;
const STRIKES_FOR_STRIKEOUT = TL.Count.STRIKES_FOR_OUT;
const ON_TIME_MS = 8;
const WAY_OFF_MS = 65;
const TIMING_BAR_RANGE_MS = 150;

// ---- Field sizes (meters).
const FT = 0.3048, IN = 0.0254;
const PLATE_W = ZONE_WIDTH_IN * IN, PLATE_DEPTH = 17 * IN, BALL_R = 1.45 * IN;
// Where the (unmodeled) catcher's mitt stops the ball: 7 in behind the plate's
// back point, 24 in behind its front edge. An estimate, not a sourced value.
const CATCH_DEPTH = 24 * IN;
// Pitch display speed shares are placeholders.
const LEVELS = {
  youth: { label: "Youth", speedShare: 0.68 },
  "13u": { label: "13U", speedShare: 0.78 },
  hs:    { label: "HS", speedShare: 0.86 },
  mlb:   { label: "MLB", speedShare: 1 }
};
const { COUNT_PARK, PITCHER_HEIGHT, FIELDER_SCALE } = TL.PlayCount;
const MOUND_H = 10 * IN;
const ZONE = { half_width: PLATE_W / 2, bottom: 0.46, top: 1.07 };

// The practice arm: the pitches the park is measured with and the checks throw. The game's pitchers are Staff's.
const FASTBALL_MPH = 94.2;
// Off-speed ratios are placeholders. Tin League's arsenal supplies spin and the pitcher's choice of kind.
const PITCH_TYPES = [
  { name: Staff.KINDS["four-seam"].name, kind: "four-seam", color: "#ffc56e", speedRatio: 1 },
  { name: "Changeup", kind: "changeup", color: "#9edcb7", speedRatio: 0.88 },
  { name: "Curveball", kind: "curveball", color: "#a7c8f8", speedRatio: 0.82 }
];
const PITCHER_CONTROL = 80;
const PITCHER_CARD = {
  control: Object.fromEntries(PITCH_TYPES.map(t => [t.kind, PITCHER_CONTROL])),
  composure: 80,
  tilt_deg: TL.PitchMiss.POOLED_TILT_DEG,
  reach_back: TL.PitcherRatings.REACH_BACK_UNRATED
};
const PRACTICE_ARM = { man: null, fastball: FASTBALL_MPH, types: PITCH_TYPES, card: PITCHER_CARD,
  choose: ({ count, kinds, zone, bases, outs, bats_right }, rng) =>
    TL.PitchingPlans.choose(count, kinds, 0, zone, rng, TL.Pitcher.practice(PITCH_TYPES.map(t => t.kind)), bases, outs, bats_right) };
// The pitcher on the mound (putOnMound), as Staff.arm makes one, and what the game's pitchers have seen this player do.
const mound = { arm: PRACTICE_ARM };
const habits = Staff.memory();
// A pitcher's tiredness f: a fresh arm on every pitch (SHEET-12 R2: the Count keeps no pitch count yet).
const PITCHER_TIREDNESS = 0;
// The meter's dials: Tin League's defaults, as a session's `dials`.
const METER_DIALS = TL.MeterLaw.dials();
// The judged contact (the tap plus CONTACT_POSE_MS, `swingAt`) counts until the bare FOUL window after the ball
// reaches the plate, Tin game's own take cutoff (at_bat.gd:2137, SHEET-10), so a tap counts until LATE_TAP_MS -
// CONTACT_POSE_MS: every later swing misses anyway.
const LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL;
// The man at the plate (SHEET-5), whose ratings change with the order (seatBatter); this one, a slugger (power 99,
// bb-1590), bats in Work the Count. Right-handed, Tin League's NORMAL swing (swing.gd:19-22). His
// contact rating sizes his hit oval's sweet core and is the aim assist (TL.HitOval.aim_share); his card's slider sets it.
const BATTER = { bats: "R", power: 99, contact: 50, timing: 50, speed: 50, aggressive: 50 };
// Statcast's Barrel (mlb.com/glossary/statcast/barrel, read 2026-12-14): at least 98 mph; launch angle 26-30 deg at
// 98, 25-31 at 99, 24-33 at 100, then widening "two to three degrees" per mph to 8-50 at 116 and above. MLB gives
// only these points; between 100 and 116 the edges are interpolated straight (about 2.1 deg per mph).
const BARREL_EDGES = [[98, 26, 30], [99, 25, 31], [100, 24, 33], [116, 8, 50]];
// Statcast's hard-hit ball: 95 mph or more (stated on mlb.com/glossary/statcast/sweet-spot, read 2026-12-14).
const HARD_HIT_MPH = 95;
// How much of the timing's miss counts in a swing (SHEET-17, bb-1544), for an average batter, until his timing rating or the
// address (?slide=) says otherwise; and the range the address can set. The batter's contact rating says it for a tap's miss, or,
// for a test, the address (?tap=).
const START_SCALES = { slide: 1 / 2 };
// An aim the page makes counts his contact rating's share of its miss (TL.HitOval.aim_share) and `restCounts` of the rest,
// so the same miss costs less where he taps (bb-1983). How big the page's miss is goes by his timing (missForTiming, swing-aim.js).
// `onTimeCounts` is the part of that miss a perfectly timed swing keeps, so his contact rating still
// says how near the hit comes to his pick. A starting feel value.
const AUTO_AIM = { restCounts: .15, onTimeCounts: .25 };
// The share of a timing miss that counts for a batter whose timing is rated `rating`: all of it at 0, START_SCALES.slide
// at 50, its square near 99. The contact rating works the same way (TL.HitOval.aim_share).
const timingShare = rating => START_SCALES.slide ** (rating / 50);
// How strict the timing slider's 100% is, in Tin's own timing: at 2, a middle pitch tapped on the ball is missed
// by 27 ms either way (bb-1612). 50% on the slider is Tin's own. Which way the ball goes is no part of it (bat-turn.js).
const TIMING_STRICTNESS = 2;
// The share of a timing miss the geometric bat counts, in addition to the slider. It sets how squarely and how hard he hits,
// not which way: a swing is turned by the whole miss in time (bat-turn.js).
const GEOMETRIC_TIMING_SCALE = 0.41;
// Past this much of a timing miss, after the slider, the geometric bat misses: the hands carry it to a ball met at any time (geom/swing-carry.mjs),
// so without an edge a badly timed swing would always touch. Standard's own edge on a middle four-seam at timing 50 is 52.5; this is as much more as
// lets a hitter rated 20 still touch a ball 35 ms off.
const TIMING_EDGE_MS = 53.1;
const SCALE_RANGE = { min: 0.1, max: 1, step: 0.05 };
// The owner's starting feel values for geometric reach in inches. These are not measurements.
const REACH_RANGE = { min: 2, max: 14, step: 0.5, start: 6 };
const REACH_RATINGS = { base: 50, high: 99, highFactor: 1.5 };
// The sweet spot inside that reach, as a share of its size (bb-2001): a tap he aims in it counts as one on the ball. It grows with the
// contact rating as the reach does. A starting feel value: change it for how a tap in it feels, never for a result rate.
const SWEET_SPOT_SHARE = 1 / 2;
// Work the Count fits the rated oval to the drawn squares.
const COUNT_PICKS = {
  depthIn: 3,     // Depth of the outer row. Its tap area extends to the plate reach limit.
  discount: .4,   // Divide Location by the enclosing block's area in cells raised to this power.
  shrink: 1,      // Divide the sweet radii by the reach growth raised to this power.
  spreadIn: 1.2,  // Extra cross-bat scatter per doubling of reach beyond a single square, inches each way.
  limitIn: 4      // Smooth upper bound on the counted miss in oval coordinates, inches.
};
// How far off the plate a swing reaches (bb-2137), in from the box, the plate's width by the zone's height, to the ball's center (plate-reach.js): up to
// `normalIn` contact is normal, from there to `endIn` weaker, and past `endIn` nothing touches it. The New bat itself stops `normalIn` past the box, but
// on the batter's side `insideStopIn` past the plate's edge: his hands get in the way there. The owner's choice, the same for every hitter; not a setting.
const PLATE_REACH = { normalIn: 2, endIn: 6, insideStopIn: 0 };
// The level the page opens at (bb-1555), until the address (?level=) or the select says otherwise: a key of LEVELS.
const START_LEVEL = "mlb";
// === END TUNING CONSTANTS ===
