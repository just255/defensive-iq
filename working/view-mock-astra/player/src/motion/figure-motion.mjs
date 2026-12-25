// The new figure moved by a clip made for another skeleton. Numbers in, poses out: no page, no scene, no game.
//
//   const motion = makeFigureMotion({ rest, standing, at, parent, hand, soles, bat, stays });
//   motion.pose(clip, { bat, lift, reach }) -> { joints: { joint: { at: [x,y,z], turn: [x,y,z,w] } }, bat: { knob, along }, lifted }
//   motion.at                    all the joints `pose` gives, at rest
//   motion.inHand(side, clip, place) -> the `point` for `reach`: where a thing the clip's hand holds lies in his
//
// A clip pose is { bone: { at, turn } } for the Mixamo bone names, in meters, as the game draws it, with the ground at y 0.
//   rest      the clip's skeleton at rest, arms straight out
//   standing  the clip's pose with both feet flat on the ground
//   at, parent  the figure's joints at rest and the joint each hangs from, as body.mjs gives them
//   hand      { length, girth } of his hands
//   soles     { L, R: { foot: [points from the ankle], toe: [points from the toe joint] } }: the lowest corners of his shoes
//   bat       { clip, knob, along, radius, leather }: a pose with both hands closed on the bat, if he holds one, and how thick its handle is at a
//             distance from the knob: meters -> meters; and how thick his gloves are, 0 when left out
//   stays     what keeps its place over the ground however tall he is: { clip, knob, along, far, spot }: the place `far` up the bat in
//             that pose comes over `spot`; or { clip, foot: 'L' or 'R' }, that ankle
// The clip is drawn at his size first (size.mjs), and the bat it holds goes along: draw the bat where `pose` says it is.
// `lift` raises bat and hands that many meters, or lowers them, after the rest of him is placed: only his arms move for it. Where the
// arms do not reach that far, they go as far as both can, and `lifted` says how far that was.
// In each frame, `bat` { knob, along } is the clip's own bat, and both hands are kept on it; or `reach` { L, R: { to, point, weight, turn } } brings the
// `point` of a hand (from the wrist) to `to`, as far as `weight` says, with the hand turned as `turn` if it is given.
import { CAP, CUFF, THROAT, throatIn, withCaps, withCuffs, withThroat } from './blend.mjs';
import { DIGITS, SIDES, boneOf, jointTurn, mapClip } from './clip-map.mjs';
import { makeFeet } from './feet.mjs';
import { closeHand } from './close-hand.mjs';
import { TOP_HAND, elbowSwing } from './elbow.mjs';
import { HANDLE_WAY, fromKnob, handsOn, holdPoint, wristAt } from './hold.mjs';
import { reach } from './reach.mjs';
import { sizeFor, sizedBat, sizedClip, sizedPlace, slideTo } from './size.mjs';
import { about, after, angleAbout, back, between, cross, dot, halfTurn, long, minus, mixTurns, oneWay, plus, smooth, softly, times, turnTo, turned, unit } from './turns.mjs';

const LEG_MOST = .992, ARM_MOST = .985;   // how straight a limb gets
const SOFT = .006;                        // meters over which he starts to sink or lean
const SHRUG = .6;                         // the share of the clip's collarbone he has: his shoulder moves on his chest by that much
const LEAN_MOST = .30, LEAN_ROUNDS = 3;   // radians his trunk helps the hands in one round
const HIP_MOST = .12, HIP_ROUNDS = 4;     // meters his hips help them
const BENT = [.3,1];                     // sines of the elbow's bend: from here on the upper arm faces it, and wholly
const BEND = .02;                         // meters: a straight limb still knows which way it bends
const UP = [0,1,0];                       // what a limb turns about when it rolls: at rest his arms hang
const FACE_MOST = 110*Math.PI/180, LIKE_MOST = 190*Math.PI/180;   // where an upper arm and a forearm change the way they roll: see oneWay()

export function makeFigureMotion({ rest, standing: drawn, at, parent, hand, soles, bat, stays }) {
  const size = sizeFor(drawn, at), standing = sizedClip(drawn, size), map = mapClip(rest, at), feet = makeFeet(standing, at, soles);
  const step = (from, to) => minus(at[to], at[from]);
  const sizeOf = (a, b, c) => { const upper = long(step(a, b)), lower = long(step(b, c)); return { upper, lower, whole: upper+lower }; };
  const clipLong = (clip, a, b, c) => long(minus(clip[b].at, clip[a].at)) + long(minus(clip[c].at, clip[b].at));
  const sides = Object.fromEntries(SIDES.map(side => {
    const bone = part => boneOf(part, side), leg = sizeOf(`hip.${side}`, `knee.${side}`, `ankle.${side}`), arm = sizeOf(`shoulder.${side}`, `elbow.${side}`, `wrist.${side}`);
    return [side, { leg, arm, bone, armShare: arm.whole/clipLong(standing, bone('Arm'), bone('ForeArm'), bone('Hand')),
      legShare: leg.whole/clipLong(standing, bone('UpLeg'), bone('Leg'), bone('Foot')), shoulderRest: turned(back(rest.Spine2.turn), minus(rest[bone('Arm')].at, rest.Spine2.at))}];
  }));
  const scale = clipScale(rest, standing);
  // On a bat: how far each hand is from the knob, and his fingers closed around the handle.
  const grips = bat && Object.fromEntries(SIDES.map(side => {
    const far = fromKnob(side, bat.clip, bat), radius = bat.radius(far), { leather } = bat, point = holdPoint(side, hand, radius, leather);
    return [side, { far, point, fingers: closeHand(side, at, hand.girth, { point, way: HANDLE_WAY, radius, leather }) }];
  }));
  const slide = stays ? slideOf(stays) : [0,0,0];
  function slideOf({ clip, foot, far, spot, ...on }) {
    if (foot) { const { at: ankle } = clip[boneOf('Foot', foot)]; return slideTo(ankle, sizedPlace(ankle, size, [0,0,0])); }
    const { knob, along } = sizedBat(on, grips.L.far, size);
    return slideTo(spot, plus(knob, along, far));
  }

  // The middle joint of a limb bends the way the clip's does.
  function limb(clip, [a, b, c], root, target, rootTurn, forward, size, most) {
    const from = clip[a].at, line = unit(minus(clip[c].at, from)), out = minus(clip[b].at, from);
    return reach(root, target, plus(plus(out, line, -dot(out, line)), turned(rootTurn, [0,0,forward]), BEND), size.upper, size.lower, most);
  }

  function pose(asDrawn, { bat: asHeld, reach: wanted = {}, lift = 0 } = {}) {
    const clip = sizedClip(asDrawn, size, slide), held = asHeld && sizedBat(asHeld, grips.L.far, size, slide);
    const made = {}, own = joint => jointTurn(map, clip, joint);
    const put = (joint, place, turn) => { made[joint] = { at: place, turn }; };
    const hang = (joint, turn) => { const p = made[parent[joint]]; put(joint, plus(p.at, turned(p.turn, step(parent[joint], joint))), turn); };

    const pelvisTurn = own('pelvis'), middle = between(clip.LeftUpLeg.at, clip.RightUpLeg.at, .5);
    const standsOn = Object.fromEntries(SIDES.map(side => [side, feet.pose(clip, side)]));
    const trunk = { spine: own('spine'), chest: own('chest'), neck: own('neck'), head: own('head') }, onHandle = held && handsOn(held, own('wrist.L'));
    // Where a hand is out of its reach, first the trunk leans that way, then the hips go too, as far as his legs let them.
    let lean = [0,0,0,1], shift = [0,0,0], hands;
    for (let help = 0; ; help++) {
      put('pelvis', hipsAt(shift), pelvisTurn);
      hands = leanIn();
      if (help === HIP_ROUNDS) break;
      shift = plus(shift, hands.reduce((sum, hand) => plus(sum, missOf(hand)), [0,0,0]));
      if (long(shift) > HIP_MOST) shift = times(unit(shift), HIP_MOST);
    }
    for (const side of SIDES) {
      const { leg, bone } = sides[side], foot = standsOn[side], hip = `hip.${side}`, knee = `knee.${side}`, ankle = `ankle.${side}`;
      hang(hip, own(hip));
      const { middle: bend, end } = limb(clip, [bone('UpLeg'), bone('Leg'), bone('Foot')], made[hip].at, foot.ankle, made[hip].turn, 1, leg, .999);
      lay(hip, knee, made[hip].at, bend); lay(knee, ankle, bend, end);
      put(ankle, end, foot.turn);
      hang(`toe.${side}`, foot.toeTurn);
    }
    const lifted = held ? liftWithin(lift, hands) : 0;
    if (held) held.knob = plus(held.knob, [0, lifted, 0]);
    for (const { side, shoulder, target: before, handTurn, most } of hands) {
      const target = plus(before, [0, lifted, 0]);
      const { arm, bone } = sides[side], joint = `shoulder.${side}`, elbow = `elbow.${side}`, wrist = `wrist.${side}`;
      put(joint, shoulder, own(joint));
      const { middle, end } = limb(clip, [bone('Arm'), bone('ForeArm'), bone('Hand')], shoulder, target, made[joint].turn, -1, arm, most/arm.whole);
      const out = minus(middle, shoulder), swing = held && side === TOP_HAND ? elbowSwing(made.chest.turn, unit(minus(end, shoulder)), out) : null;
      if (swing) {   // the whole arm goes along, and the more it swings the less it is rolled as the hidden one, whose elbow may be somewhere else in the next frame
        const { turn, share } = swing, bend = plus(shoulder, turned(turn, out));
        lay(joint, elbow, shoulder, bend, after(turn, own(joint))); faceBend(joint, minus(end, bend), share);
        lay(elbow, wrist, bend, end, after(turn, own(elbow))); rollLike(elbow, wrist, made[joint].turn, share);
      } else { lay(joint, elbow, shoulder, middle); faceBend(joint, minus(end, middle)); lay(elbow, wrist, middle, end); }
      const bend = made[elbow].at;
      put(wrist, end, handTurn);
      put(CUFF(side), end, after(turnTo(turned(handTurn, step(wrist, elbow)), minus(bend, end)), handTurn));
      put(CAP(side), shoulder, after(made.chest.turn, halfTurn(step(joint, elbow), after(back(made.chest.turn), made[joint].turn))));
      const moved = after(handTurn, back(own(wrist)));
      for (const digit of DIGITS) for (const n of [1,2,3]) {
        const finger = `${digit}${n}.${side}`;
        hang(finger, held ? after(handTurn, grips[side].fingers[digit][n-1]) : after(moved, own(finger)));
      }
    }
    made[THROAT] = throatIn(made, at);
    return { joints: made, bat: held, lifted };

    // The pelvis goes where the clip's hip joints are and `shift` from there, as high as his legs are long, and lower where a standing
    // leg would not reach.
    function hipsAt([aside, up, ahead]) {
      const x = middle[0]+aside, z = middle[2]+ahead;
      let height = at['ankle.L'][1] + (middle[1] - feet.ankleHeight)*sides.L.legShare + up;
      for (const side of SIDES) {
        const { ankle, planted } = standsOn[side], hip = turned(pelvisTurn, step('pelvis', `hip.${side}`)), most = sides[side].leg.whole*LEG_MOST;
        const away = Math.hypot(x+hip[0]-ankle[0], z+hip[2]-ankle[2]);
        height -= planted*softly(height + hip[1] - ankle[1] - Math.sqrt(Math.max(0, most*most-away*away)), SOFT);
      }
      return [x, height, z];
    }
    // What a hand that has to be at its target is short of it.
    function missOf({ shoulder, target, must, most }) {
      const to = minus(target, shoulder), far = long(to);
      return times(to, must*softly(far-most, SOFT)/far);
    }
    // Hangs the trunk on the pelvis, leaning as far as the hands need it to. Gives the hands: where each shoulder is, and its target.
    function leanIn() {
      for (let round = 0; ; round++) {
        for (const [joint, share] of [['spine', .5], ['chest', 1], ['neck', 1], ['head', 0]]) hang(joint, after(mixTurns([0,0,0,1], lean, share), trunk[joint]));
        const found = SIDES.map(side => shoulderAndTarget(side));
        if (round === LEAN_ROUNDS) return found;
        const pull = found.reduce((sum, hand) => { const arm = minus(hand.shoulder, made.spine.at); return plus(sum, cross(arm, missOf(hand)), 1/dot(arm, arm)); }, [0,0,0]);
        const angle = long(pull);
        if (angle > 1e-6) lean = after(about(times(pull, 1/angle), Math.min(angle, LEAN_MOST)), lean);
      }
    }
    // Turns `joint` the least from `turn`, the clip's own when left out, that lays the next joint at `to`.
    function lay(joint, next, from, to, turn = own(joint)) {
      put(joint, from, after(turnTo(turned(turn, step(joint, next)), minus(to, from)), turn));
    }
    // Rolls an upper arm about itself until the forearm bends to its front, as far as it is bent enough to tell, or by the share `least` when that is more.
    function faceBend(joint, lower, least = 0) {
      const [x,,z] = turned(back(made[joint].turn), unit(lower));
      roll(joint, oneWay(Math.atan2(x, z), FACE_MOST)*Math.max(least, smooth(Math.hypot(x, z), ...BENT)));
    }
    // Rolls a laid limb about itself, by the share `share` of the way to where it would be if it had been laid from the turn `like`.
    function rollLike(joint, next, like, share) {
      const { turn } = made[joint], along = step(joint, next), wanted = after(turnTo(turned(like, along), turned(turn, along)), like);
      roll(joint, oneWay(angleAbout(UP, after(back(turn), wanted)), LIKE_MOST)*share);
    }
    function roll(joint, angle) {
      const { at: place, turn } = made[joint];
      put(joint, place, after(turn, about(UP, angle)));
    }
    function shoulderAndTarget(side) {
      const { arm, armShare, bone, shoulderRest } = sides[side], chest = made.chest, wrist = clip[bone('Hand')].at, from = clip[bone('Arm')].at;
      const shrug = minus(turned(back(clip.Spine2.turn), minus(from, clip.Spine2.at)), times(shoulderRest, scale));
      const shoulder = plus(chest.at, turned(chest.turn, plus(step('chest', `shoulder.${side}`), turned(back(map.chest.rest), shrug), SHRUG)));
      const free = plus(shoulder, minus(wrist, from), armShare), turn = own(`wrist.${side}`), most = arm.whole*ARM_MOST;
      if (held) return { side, shoulder, target: wristAt(held, grips[side].far, onHandle[side], grips[side].point), handTurn: onHandle[side], must: 1, most };
      const asked = wanted[side];
      if (!asked) return { side, shoulder, target: free, handTurn: turn, must: 0, most: arm.whole*.999 };
      const handTurn = asked.turn ? mixTurns(turn, asked.turn, asked.weight) : turn;
      return { side, shoulder, target: between(free, minus(asked.to, turned(handTurn, asked.point)), asked.weight), handTurn, must: asked.weight, most };
    }
  }
  // A place in the clip's hand, as the same place in his: from his wrist, with his hand as large as it is.
  function inHand(side, clip, place) {
    const wrist = clip[boneOf('Hand', side)].at, knuckle = clip[boneOf('HandMiddle1', side)].at;
    const share = long(step(`wrist.${side}`, `middle1.${side}`))/long(minus(knuckle, wrist));
    return times(turned(back(jointTurn(map, clip, `wrist.${side}`)), minus(place, wrist)), share);
  }
  return { at: withThroat(withCuffs(withCaps(at))), pose, inHand, size, slide, grips };
}

// How large the clip is drawn, against its rest pose.
const clipScale = (rest, drawn) => long(minus(drawn.LeftForeArm.at, drawn.LeftArm.at)) / long(minus(rest.LeftForeArm.at, rest.LeftArm.at));

// `lift` meters up, or as much of it as both arms reach with the shoulders where they are.
function liftWithin(lift, hands) {
  let low = -Infinity, high = Infinity;
  for (const { shoulder, target, most } of hands) {
    const [x, y, z] = minus(target, shoulder), side = Math.sqrt(Math.max(0, most*most - x*x - z*z));
    low = Math.max(low, Math.min(0, -y - side)); high = Math.min(high, Math.max(0, -y + side));
  }
  return Math.min(high, Math.max(low, lift));
}
