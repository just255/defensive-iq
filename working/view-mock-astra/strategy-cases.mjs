// The ONE home of the pitcher-strategy checks' expected values (SHEET-8). pitch-check.mjs (node) and shoot.mjs's
// `strategy` spec (browser) both import it. Every value is a literal from a source named beside it, never read from
// the code under test. Hand-edited since SHEET-12 (the retired miss constants removed, the pitcher rows PITCHER_*
// added; v48: the odds tables in place of the fixed target); .proof-8/lead_make_cases.py, which generated it (the weight rows run through lead_weights.py,
// an independent Python copy of pitch_roles.gd), is SHEET-8's record, no longer its source. TL_CASES sits below the
// marker.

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
// The histories the `strategy` spec walks, per count: a history as long as the count's pitches (balls + strikes),
// NONE ending in a changeup (not two fastballs) and, from two pitches on, FF ending in two four-seams. 21 cells.
export function histories(count) {
  const [b, s] = count.split("-").map(Number);
  const n = b + s;
  const none = n === 0 ? [] : [...Array(n - 1).fill("four-seam"), "changeup"];
  return n < 2 ? [{ name: "none", kinds: none }]
    : [{ name: "none", kinds: none }, { name: "FF", kinds: [...Array(n - 2).fill("changeup"), "four-seam", "four-seam"] }];
}
// The attack-zone bands, in band order (HEART 0, SHADOW 1, CHASE 2, WASTE 3): `AttackZones.band_name(i)` (T23's
// names, run.gd:782).
export const BANDS = ["heart", "shadow", "chase", "waste"];
// How often he throws for each band at each count, %: where MLB's pitches went on ten days of 2025 (43,550 pitches,
// Baseball Savant), as build-48/make-tables.mjs printed them. Each row adds to 99-101 (rounding).
export const BAND_SHARES = {
  "0-0": [30, 44, 20, 6], "0-1": [25, 43, 24, 8], "0-2": [16, 36, 30, 19], "1-0": [33, 43, 19, 5],
  "1-1": [27, 45, 21, 7], "1-2": [19, 39, 28, 14], "2-0": [33, 46, 17, 5], "2-1": [32, 46, 18, 4],
  "2-2": [24, 42, 24, 9], "3-0": [36, 47, 15, 3], "3-1": [36, 44, 16, 4], "3-2": [34, 44, 17, 5],
};
// Outside the heart, how often each kind goes to the side away from the batter and above the middle, %, from the same
// pitches, right-handers to right-handed batters (build-50/tables.mjs; the eight ways' shares, a way on the line counted half).
export const SIDE_SHARES = { "four-seam": { away: 59.9, up: 64.9 }, changeup: { away: 45.5, up: 17.3 }, curveball: { away: 68.3, up: 19.3 } };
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

// ---- The pitcher's throw (SHEET-12, the strategy spec's row S14) ----
// Per level, this many never-swing at-bats, each pitch on its own stream keyed `<seed>|pitch|<n>`.
export const PITCHER_SEED = "s";
export const PITCHER_AT_BATS = 5000;
// The Leverage Index the first half is thrown at; the second half at the page's own.
export const PITCHER_MEASURE_LI = 1;

// ---- TL_CASES (B1 appends below: Tin League's own cases, each citing its exhibition/run.gd lines) ----
// Tin League's own rows, copied from E:/dev/baseball-game-tin tests/exhibition/run.gd (commit 1841a2a0, read with
// `git show HEAD:`). The band names are not here: they are BANDS above.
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
  // T23's tolerance for the round trip (metres) (run.gd:98).
  ZONES_TOL: 1e-12,
};
