// The ONE home of the pitcher-strategy checks' expected values (SHEET-8). pitch-check.mjs (node) and shoot.mjs's
// `strategy` spec (browser) both import it. Every value is a literal from a source named beside it, never read from
// the code under test. Hand-edited since SHEET-12 (the retired miss constants removed, the pitcher rows PITCHER_*
// and measureRow added); .proof-8/lead_make_cases.py, which generated it (the weight rows run through lead_weights.py,
// an independent Python copy of pitch_roles.gd), is SHEET-8's record, no longer its source. TL_CASES sits below the
// marker.
import { readFileSync } from "node:fs";

// The Count's 12 counts, "balls-strikes".
export const COUNTS = ["0-0", "0-1", "0-2", "1-0", "1-1", "1-2", "2-0", "2-1", "2-2", "3-0", "3-1", "3-2"];
// Each kind's family (pitching_plans.gd FAMILY_OF, all 8 kinds), by the NAME of the PitchingPlans constant
// (pitching_plans.gd: FASTBALL, BREAKING, OFFSPEED): a check compares family(k) with PitchingPlans[FAMILY_OF[k]].
export const FAMILY_OF = { "four-seam": "FASTBALL", sinker: "FASTBALL", cutter: "FASTBALL", slider: "BREAKING",
  curveball: "BREAKING", changeup: "OFFSPEED", splitter: "OFFSPEED", sweeper: "BREAKING" };
// The kinds of the fastball family, derived from FAMILY_OF.
export const FASTBALL_KINDS = Object.keys(FAMILY_OF).filter((k) => FAMILY_OF[k] === "FASTBALL");
// The situation per count: [last two pitches NOT both fastballs, last two both fastballs] (pitching_plans.gd:61-71,
// the first that applies: PUT_AWAY, CHANGE_SPEEDS, BEHIND, FIRST_PITCH, EVEN).
export const SITUATION = {
  "0-0": ["first_pitch", "change_speeds"], "0-1": ["even", "change_speeds"], "0-2": ["put_away", "put_away"],
  "1-0": ["behind", "change_speeds"], "1-1": ["even", "change_speeds"], "1-2": ["put_away", "put_away"],
  "2-0": ["behind", "change_speeds"], "2-1": ["behind", "change_speeds"], "2-2": ["put_away", "put_away"],
  "3-0": ["behind", "change_speeds"], "3-1": ["behind", "change_speeds"], "3-2": ["behind", "change_speeds"],
};
// The situation at `count` after `kinds` (the at-bat's pitches so far): SITUATION's second column when the last two
// are both FASTBALL_KINDS, else its first. The ONE reading of SITUATION (pitch-check P1, the strategy spec's S1, S11).
export function situationAfter(count, kinds) {
  const ff = kinds.length >= 2 && kinds.slice(-2).every((k) => FASTBALL_KINDS.includes(k));
  return SITUATION[count][ff ? 1 : 0];
}
// The intent per count (pitching_plans.gd:78-85; Tin League's list at exhibition/run.gd:790-802).
export const INTENT = {
  "0-0": "heart", "0-1": "edge", "0-2": "waste", "1-0": "attack", "1-1": "heart", "1-2": "expand",
  "2-0": "attack", "2-1": "attack", "2-2": "expand", "3-0": "attack", "3-1": "attack", "3-2": "attack",
};
// The histories the `strategy` spec walks, per count: a history as long as the count's pitches (balls + strikes),
// NONE ending in a changeup (not two fastballs) and, from two pitches on, FF ending in two four-seams. 21 cells.
export function histories(count) {
  const [b, s] = count.split("-").map(Number);
  const n = b + s;
  const none = n === 0 ? [] : [...Array(n - 1).fill("four-seam"), "changeup"];
  return n < 2 ? [{ name: "none", kinds: none }]
    : [{ name: "none", kinds: none }, { name: "FF", kinds: [...Array(n - 2).fill("changeup"), "four-seam", "four-seam"] }];
}
// Each attack-zone band's middle, in rings of the call zone (attack_zones.gd:74-82; Tin League's T23 list at
// exhibition/run.gd:770-787). The ONE home of these four values AND of the band names: its keys, in band order
// (HEART 0, SHADOW 1, CHASE 2, WASTE 3), are `AttackZones.band_name(i)` (T23's names, run.gd:782).
export const BAND_MIDDLES = { heart: 1 / 3, shadow: 1, chase: 5 / 3, waste: 7 / 3 };
const MID = BAND_MIDDLES;
// Where each aim lands, in rings of the call zone. "along": ring_of(aim) is `ring` (the aim cell scaled along its own direction). "y": the aim's
// y ring is `ring` (the kind's way: the four-seam HIGH, the changeup and curveball LOW; pitching_plans.gd:96-145).
// Every aim's x ring is >= 0 (away from the right-handed batter, pitching_plans.gd:119-121).
export const AIM_RING = {
  heart: { "four-seam": ["along", MID.heart], changeup: ["along", MID.heart], curveball: ["along", MID.heart] },
  attack: { "four-seam": ["along", MID.heart], changeup: ["along", MID.heart], curveball: ["along", MID.heart] },
  edge: { "four-seam": ["along", MID.shadow], changeup: ["along", MID.shadow], curveball: ["along", MID.shadow] },
  expand: { "four-seam": ["y", MID.shadow], changeup: ["y", -MID.chase], curveball: ["y", -MID.chase] },
  waste: { "four-seam": ["y", MID.chase], changeup: ["y", -MID.waste], curveball: ["y", -MID.waste] },
};
// The tolerance on an aim's ring (pitch-check P3, the strategy spec's S4).
export const AIM_TOL = 1e-9;
// How far an aim's rings `rings` ([x, y], AttackZones.to_rings) are off its AIM_RING row `[mode, ring]`: "along" reads
// the larger |ring|, "y" the y ring; Infinity when the x ring is under 0 (toward the batter). The ONE reading of an
// AIM_RING row (pitch-check P3, S4); it closes over nothing, so the strategy spec passes its source into the page.
export function aimRingError([mode, ring], rings) {
  if (rings[0] < 0) {
    return Infinity;
  }
  const got = mode === "along" ? Math.max(Math.abs(rings[0]), Math.abs(rings[1])) : rings[1];
  return Math.abs(got - ring);
}
// The landing band order per intent (S5, SHEET-12 rulings 8-10): along this order the heart share falls and the waste
// share does not fall. (Each intent's own band is not its index here: S5 reads it per kind from the page's aim.) HEART
// and ATTACK share their aims, so their heart shares agree within POINTS. (SHEET-8's BAND_STEP_MIN, 3 points per
// step, retired: it held only with the retired league-mean miss; build-12/B2-strategy.txt.)
export const BAND_ORDER = ["heart", "edge", "expand", "waste"];
// The sheet's tolerance (SHEET-8 Proof): role shares within 2 points.
export const POINTS = 2;
// Pitches per strategy cell (the sheet asks at least 2,000 per level; 21 cells x 10,000 = 210,000 per level).
export const N_PER_CELL = 10000;
// The ball radius of Tin League's call zone (pitch.gd:121), written out so the edge rows do not read the code under
// test (as exhibition/run.gd:708-712 does).
export const BALL_R_M = 0.037;
// Tin League's default zone (pitch.gd:211), for its own cases.
export const DEFAULT_ZONE = { half_width: 0.2159, bottom: 0.485, top: 1.036 };
// The Count's pitch lists (SHEET-8 call 1): every level throws four-seam, changeup, curveball; Youth (curves: false)
// no curveball.
export const PITCH_LIST = { youth: ["four-seam", "changeup"], "13u": ["four-seam", "changeup", "curveball"],
  hs: ["four-seam", "changeup", "curveball"], mlb: ["four-seam", "changeup", "curveball"] };
// The Count's kinds' aim cells in KINDS order, zone-normalized [x in half widths, y 0 at the zone's bottom to 1 at its
// top] (Tin League scripts/game/pitch.gd at HEAD 1841a2a0: four-seam :76-77, changeup :100, curveball :103), and
// aim_cell's draw: the cell at index randi() % length (pitch.gd:311-313). pitch-check P9.
export const AIM_CELLS = {
  "four-seam": [[-0.88, 0.82], [0.88, 0.82], [0.00, 0.95], [-0.92, 0.38], [0.92, 0.38]],
  changeup: [[0.70, 0.16], [-0.70, 0.16], [0.00, 0.02]],
  curveball: [[0.00, -0.04], [-0.55, 0.08], [0.55, 0.08]],
};

// PitchRoles.weights' expected probabilities (lead_weights.txt): Tin League's practice machine, and the Count's whole
// input set (both lists x 5 situations x outs 0-2, bases empty, trip 0, Balanced).
export const WEIGHT_CASES = [
  { label: "practice machine, EVEN, bases empty, 0 out, trip 0, Balanced", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.15, "sinker": 0.15, "slider": 0.095, "cutter": 0.15, "splitter": 0.095, "changeup": 0.17, "curveball": 0.095, "sweeper": 0.095 } },
  { label: "practice machine, EVEN, Power", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: false, first: false, outs: 0, trip: 0, style: "Power",
    probs: { "four-seam": 0.18333333333333335, "sinker": 0.18333333333333335, "slider": 0.07772727272727273, "cutter": 0.18333333333333335, "splitter": 0.07772727272727273, "changeup": 0.1390909090909091, "curveball": 0.07772727272727273, "sweeper": 0.07772727272727273 } },
  { label: "practice machine, EVEN, Crafty", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: false, first: false, outs: 0, trip: 0, style: "Crafty",
    probs: { "four-seam": 0.11666666666666665, "sinker": 0.11666666666666665, "slider": 0.11227272727272727, "cutter": 0.11666666666666665, "splitter": 0.11227272727272727, "changeup": 0.20090909090909093, "curveball": 0.11227272727272727, "sweeper": 0.11227272727272727 } },
  { label: "practice machine, EVEN, runner on third, 1 out", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: true, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.13333333333333333, "sinker": 0.13333333333333333, "slider": 0.1075, "cutter": 0.13333333333333333, "splitter": 0.1075, "changeup": 0.17, "curveball": 0.1075, "sweeper": 0.1075 } },
  { label: "practice machine, EVEN, runner on third, 2 out (no move)", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: true, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.15, "sinker": 0.15, "slider": 0.095, "cutter": 0.15, "splitter": 0.095, "changeup": 0.17, "curveball": 0.095, "sweeper": 0.095 } },
  { label: "practice machine, EVEN, trip 1", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: false, first: false, outs: 0, trip: 1, style: "Balanced",
    probs: { "four-seam": 0.14, "sinker": 0.14, "slider": 0.10018181818181818, "cutter": 0.14, "splitter": 0.10018181818181818, "changeup": 0.17927272727272728, "curveball": 0.10018181818181818, "sweeper": 0.10018181818181818 } },
  { label: "practice machine, EVEN, runner on first, 0 out (sinker lean)", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "even", third: false, first: true, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.1464705882352941, "sinker": 0.16999999999999998, "slider": 0.09276470588235294, "cutter": 0.1464705882352941, "splitter": 0.09276470588235294, "changeup": 0.166, "curveball": 0.09276470588235294, "sweeper": 0.09276470588235294 } },
  { label: "practice machine, BEHIND (main share to the four-seam)", kinds: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"], situation: "behind", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.54, "sinker": 0.0, "slider": 0.065, "cutter": 0.0, "splitter": 0.065, "changeup": 0.2, "curveball": 0.065, "sweeper": 0.065 } },
  { label: "the Count, MLB/HS/13U list, put_away, 0 out", kinds: ["four-seam", "changeup", "curveball"], situation: "put_away", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.38, "changeup": 0.17, "curveball": 0.45 } },
  { label: "the Count, MLB/HS/13U list, put_away, 1 out", kinds: ["four-seam", "changeup", "curveball"], situation: "put_away", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.38, "changeup": 0.17, "curveball": 0.45 } },
  { label: "the Count, MLB/HS/13U list, put_away, 2 out", kinds: ["four-seam", "changeup", "curveball"], situation: "put_away", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.38, "changeup": 0.17, "curveball": 0.45 } },
  { label: "the Count, MLB/HS/13U list, change_speeds, 0 out", kinds: ["four-seam", "changeup", "curveball"], situation: "change_speeds", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.56, "changeup": 0.15, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, change_speeds, 1 out", kinds: ["four-seam", "changeup", "curveball"], situation: "change_speeds", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.56, "changeup": 0.15, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, change_speeds, 2 out", kinds: ["four-seam", "changeup", "curveball"], situation: "change_speeds", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.56, "changeup": 0.15, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, behind, 0 out", kinds: ["four-seam", "changeup", "curveball"], situation: "behind", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.54, "changeup": 0.2, "curveball": 0.26 } },
  { label: "the Count, MLB/HS/13U list, behind, 1 out", kinds: ["four-seam", "changeup", "curveball"], situation: "behind", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.54, "changeup": 0.2, "curveball": 0.26 } },
  { label: "the Count, MLB/HS/13U list, behind, 2 out", kinds: ["four-seam", "changeup", "curveball"], situation: "behind", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.54, "changeup": 0.2, "curveball": 0.26 } },
  { label: "the Count, MLB/HS/13U list, first_pitch, 0 out", kinds: ["four-seam", "changeup", "curveball"], situation: "first_pitch", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.55, "changeup": 0.16, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, first_pitch, 1 out", kinds: ["four-seam", "changeup", "curveball"], situation: "first_pitch", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.55, "changeup": 0.16, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, first_pitch, 2 out", kinds: ["four-seam", "changeup", "curveball"], situation: "first_pitch", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.55, "changeup": 0.16, "curveball": 0.29 } },
  { label: "the Count, MLB/HS/13U list, even, 0 out", kinds: ["four-seam", "changeup", "curveball"], situation: "even", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.45, "changeup": 0.17, "curveball": 0.38 } },
  { label: "the Count, MLB/HS/13U list, even, 1 out", kinds: ["four-seam", "changeup", "curveball"], situation: "even", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.45, "changeup": 0.17, "curveball": 0.38 } },
  { label: "the Count, MLB/HS/13U list, even, 2 out", kinds: ["four-seam", "changeup", "curveball"], situation: "even", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.45, "changeup": 0.17, "curveball": 0.38 } },
  { label: "the Count, Youth list, put_away, 0 out", kinds: ["four-seam", "changeup"], situation: "put_away", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.6909090909090908, "changeup": 0.3090909090909091 } },
  { label: "the Count, Youth list, put_away, 1 out", kinds: ["four-seam", "changeup"], situation: "put_away", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.6909090909090908, "changeup": 0.3090909090909091 } },
  { label: "the Count, Youth list, put_away, 2 out", kinds: ["four-seam", "changeup"], situation: "put_away", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.6909090909090908, "changeup": 0.3090909090909091 } },
  { label: "the Count, Youth list, change_speeds, 0 out", kinds: ["four-seam", "changeup"], situation: "change_speeds", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7887323943661971, "changeup": 0.21126760563380279 } },
  { label: "the Count, Youth list, change_speeds, 1 out", kinds: ["four-seam", "changeup"], situation: "change_speeds", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7887323943661971, "changeup": 0.21126760563380279 } },
  { label: "the Count, Youth list, change_speeds, 2 out", kinds: ["four-seam", "changeup"], situation: "change_speeds", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7887323943661971, "changeup": 0.21126760563380279 } },
  { label: "the Count, Youth list, behind, 0 out", kinds: ["four-seam", "changeup"], situation: "behind", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7297297297297298, "changeup": 0.2702702702702703 } },
  { label: "the Count, Youth list, behind, 1 out", kinds: ["four-seam", "changeup"], situation: "behind", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7297297297297298, "changeup": 0.2702702702702703 } },
  { label: "the Count, Youth list, behind, 2 out", kinds: ["four-seam", "changeup"], situation: "behind", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7297297297297298, "changeup": 0.2702702702702703 } },
  { label: "the Count, Youth list, first_pitch, 0 out", kinds: ["four-seam", "changeup"], situation: "first_pitch", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7746478873239436, "changeup": 0.22535211267605632 } },
  { label: "the Count, Youth list, first_pitch, 1 out", kinds: ["four-seam", "changeup"], situation: "first_pitch", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7746478873239436, "changeup": 0.22535211267605632 } },
  { label: "the Count, Youth list, first_pitch, 2 out", kinds: ["four-seam", "changeup"], situation: "first_pitch", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7746478873239436, "changeup": 0.22535211267605632 } },
  { label: "the Count, Youth list, even, 0 out", kinds: ["four-seam", "changeup"], situation: "even", third: false, first: false, outs: 0, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7258064516129032, "changeup": 0.2741935483870968 } },
  { label: "the Count, Youth list, even, 1 out", kinds: ["four-seam", "changeup"], situation: "even", third: false, first: false, outs: 1, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7258064516129032, "changeup": 0.2741935483870968 } },
  { label: "the Count, Youth list, even, 2 out", kinds: ["four-seam", "changeup"], situation: "even", third: false, first: false, outs: 2, trip: 0, style: "Balanced",
    probs: { "four-seam": 0.7258064516129032, "changeup": 0.2741935483870968 } },
];
// The Count's expected kind shares for a level and a situation: the WEIGHT_CASES row of its list at 0 out.
export function kindShares(level, situation) {
  const kinds = PITCH_LIST[level];
  return WEIGHT_CASES.find((c) => c.label.startsWith("the Count") && c.outs === 0 && c.situation === situation
    && c.kinds.join() === kinds.join()).probs;
}

// ---- The pitcher's throw (SHEET-12, the strategy spec's rows S12-S14) ----
// The measurement's run (artifacts/pitcher-measure/tin-pitcher-measure.mjs `atBats`, :711-746): per level, this many
// never-swing at-bats, each pitch on its own stream keyed `<seed>|pitch|<n>` with this seed, n from 1 at each level.
export const PITCHER_SEED = "s";
export const PITCHER_AT_BATS = 5000;
// The card (control/composure: the Count's, R1, bb-1503) and the LI whose rows results.txt is read for.
export const PITCHER_MEASURE_CARD = { control: 80, composure: 80 };
export const PITCHER_MEASURE_LI = 1;
// The level results.txt's section 1 grid was thrown at (its title, "Grid at HS"; measureRow checks the title).
export const PITCHER_GRID_LEVEL = "hs";
// The radii, inches, of results.txt's "<=3in" and "<=6in" columns (tin-pitcher-measure.mjs :732-733), by the names
// measureRow gives those columns.
export const PITCHER_WITHIN_IN = { within3: 3, within6: 6 };
// Exact tallies of those at-bats per level, from build-12/lead-probe2.txt (sha256
// 515b188e85144eaa5a7ed89e89a809f704ccf95a3e807aa5e3e7de3b6ef787b1, the measurement's port): thrown at LI 1
// (PITCHER_LI1, its "LI1" columns) and at the page's own LI per count (PITCHER_PAGE_LI, its "slice LI" columns).
export const PITCHER_LI1 = {
  youth: { pitches: 25847, strikes: 14990, walks: 10 },
  "13u": { pitches: 27624, strikes: 14989, walks: 11 },
  hs: { pitches: 27656, strikes: 14993, walks: 7 },
  mlb: { pitches: 27650, strikes: 14995, walks: 5 },
};
export const PITCHER_PAGE_LI = {
  youth: { pitches: 25853, strikes: 14984, walks: 16 },
  "13u": { pitches: 27636, strikes: 14989, walks: 11 },
  hs: { pitches: 27668, strikes: 14992, walks: 8 },
  mlb: { pitches: 27662, strikes: 14995, walks: 5 },
};
// The measurement's saved results, read (never typed) by measureRow.
const MEASURE_RESULTS = new URL("./artifacts/pitcher-measure/results.txt", import.meta.url);
// Each section's table: its header row as words, and the names of the values a row gives after its card.
const MEASURE_TABLES = {
  "1b": { head: ["card", "youth", "13u", "hs", "mlb"] },
  "1": { head: ["ctl", "cmp", "<=3in", "<=6in", "mean", "in", "zone%", "walk%"],
    values: ["within3", "within6", "mean", "zone", "walk"] },
};
// The row of results.txt's section `section` for PITCHER_MEASURE_CARD at LI PITCHER_MEASURE_LI, as the file's text:
// "1b" -> `level`'s { zone, walk } (its "zone/ walk" column); "1" (the grid, thrown at the one level its title names)
// -> { within3, within6, mean, zone, walk }. A section, LI block, header, level or row not found throws.
export function measureRow(level, section) {
  const table = MEASURE_TABLES[section];
  if (!table) throw Error(`measureRow: no table for section "${section}"`);
  const lines = readFileSync(MEASURE_RESULTS, "utf8").split(/\r?\n/);
  const start = lines.findIndex((l) => l.startsWith(`== ${section}. `));
  if (start < 0) throw Error(`measureRow: section "${section}" not in results.txt`);
  if (table.values && !lines[start].includes(` ${level.toUpperCase()} `)) {
    throw Error(`measureRow: section "${section}" is not thrown at ${level}: ${lines[start]}`);
  }
  const li = lines.findIndex((l, i) => i > start && l === `-- LI ${PITCHER_MEASURE_LI} --`);
  const next = lines.findIndex((l, i) => i > start && l.startsWith("== "));
  if (li < 0 || (next >= 0 && li > next)) throw Error(`measureRow: no LI ${PITCHER_MEASURE_LI} block in "${section}"`);
  const head = lines[li + 1].trim().split(/\s+/);
  if (head.join(" ") !== table.head.join(" ")) throw Error(`measureRow: "${section}" header is ${lines[li + 1]}`);
  const { control, composure } = PITCHER_MEASURE_CARD;
  const rows = [];
  for (let i = li + 2; i < lines.length && lines[i].trim(); i++) rows.push(lines[i].trim());
  if (!table.values) {
    const column = head.indexOf(level) - 1;
    const card = `${control}/${composure}`;
    const row = rows.find((r) => r.split(/\s+/)[0] === card);
    const cells = row ? [...row.slice(card.length).matchAll(/([\d.]+)\/\s*([\d.]+)/g)] : [];
    if (column < 0 || !cells[column]) throw Error(`measureRow: no ${card} ${level} cell in "${section}"`);
    return { zone: cells[column][1], walk: cells[column][2] };
  }
  const words = rows.map((r) => r.split(/\s+/)).find((w) => w[0] === `${control}` && w[1] === `${composure}`);
  if (!words || words.length !== 2 + table.values.length) {
    throw Error(`measureRow: no ${control} ${composure} row in "${section}"`);
  }
  return Object.fromEntries(table.values.map((name, i) => [name, words[2 + i]]));
}

// ---- TL_CASES (B1 appends below: Tin League's own cases, each citing its exhibition/run.gd lines) ----
// Tin League's own rows, copied from E:/dev/baseball-game-tin tests/exhibition/run.gd (commit 1841a2a0, read with
// `git show HEAD:`). The band names and middles are not here: they are BAND_MIDDLES above.
export const TL_CASES = {
  // D-T3 (run.gd:4868-4880): the situation is the first that applies, in the sheet's order. [balls, strikes, the
  // at-bat's kinds so far, the situation's name].
  SITUATION_ROWS: [
    [2, 2, ["four-seam", "sinker"], "put_away"],
    [1, 1, ["four-seam", "cutter"], "change_speeds"],
    [2, 1, [], "behind"],
    [0, 0, [], "first_pitch"],
    [1, 1, ["four-seam", "slider"], "even"],
    [3, 2, [], "behind"],
    [1, 1, ["slider", "four-seam"], "even"],
    [1, 1, ["four-seam"], "even"],
  ],
  // T23 (run.gd:776): the points `to_rings` then `from_rings` must give back, metres [x, y].
  ROUND_TRIP_POINTS: [[0.0, 0.5], [-0.31, 1.12], [0.4, 0.2], [0.12, 0.76], [-0.05, 1.6]],
  // T11 (run.gd:708-731, its loop at :719): each band edge in rings and the band inside it (HEART 0, SHADOW 1,
  // CHASE 2); the edge is in that band, a point ZONES_PAST_EDGE past it in the next.
  BAND_EDGES: [[2 / 3, 0], [4 / 3, 1], [2, 2]],
  // How far past an edge the "past" point lies, rings (run.gd:96).
  ZONES_PAST_EDGE: 1e-6,
  // T23's tolerance for the round trip (metres) and the band middles (rings) (run.gd:98).
  ZONES_TOL: 1e-12,
};
