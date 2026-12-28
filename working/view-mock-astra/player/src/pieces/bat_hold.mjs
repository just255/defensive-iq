import { thigh } from './thigh.mjs';

// How the bat hangs from the right hand of a player at ease, the barrel down: the one place for its place and angle. Degrees and
// meters. Everything is worked out on the left, as all of the hand is, and mirrored at the end.
export const HOLD = {
  // How the page stands him: his arms this far out from the body.
  armOut: 11,
  // Where the middle of the grip is on the bat, from the knob, and in the open hand, from the wrist: off the palm, down (a share of the
  // hand's length), and toward the thumb.
  fromKnob: .076, inHand: [-.028,-.55,.010],
  // The lowest part of the tip stays this far off the ground, if the lean that takes, forward from straight down, is one of these.
  tipOff: .03, lean: [13,32],
  // The tip swings this far away from the leg.
  aside: 3,
  // The angle between the hand and the bat, seen from the palm. Whatever of it the lean leaves, the wrist bends back toward the little
  // finger, so that the hand closes the same way on every body. The wrist also bends this far toward the palm.
  across: 48, wristFlex: 18,
  // The handle keeps this far from the outside of the thigh, room for the fingers around it. Where a thigh is too thick for that, the
  // wrist turns out, and the tip with it by this share.
  offThigh: .045, tipFollows: .75,
};
export const BAT_JOINT = 'wrist.R';

const rad = degrees => degrees*Math.PI/180;
const sines = degrees => [Math.cos(rad(degrees)), Math.sin(rad(degrees))];
// Turns about an axis by an angle in degrees. These move the very point they are given and give it back, for a search that turns
// hundreds of thousands of them.
export const moving = {
  x: a => { const [c,s] = sines(a); return p => { const y = p[1], z = p[2]; p[1] = y*c - z*s; p[2] = y*s + z*c; return p; }; },
  y: a => { const [c,s] = sines(a); return p => { const x = p[0], z = p[2]; p[0] = z*s + x*c; p[2] = z*c - x*s; return p; }; },
  z: a => { const [c,s] = sines(a); return p => { const x = p[0], y = p[1]; p[0] = x*c - y*s; p[1] = x*s + y*c; return p; }; },
};
// Any turn that moves its point, giving a new point instead, and the one of the three that is wanted that way.
export const copying = turn => ([x,y,z]) => turn([x,y,z]);
export const degrees = { z: a => copying(moving.z(a)) };
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
const unit = v => v.map(x => x/Math.hypot(...v));

// How far the thigh reaches sideways where it is thickest.
function thighOutside(body) {
  return Math.max(...thigh('L').build(body, { at: { 'hip.L': [body.hipWidth/2,0,0] } })[0].points.map(([x]) => x));
}

// From the wrist of a hanging left arm: the middle of the knob's end, the way to the tip, the way the front of the bat looks,
// and how the wrist turns the hand, as a new point and, `moveWrist`, moving the point itself. The length and the radius at the tip are
// those of both bats.
export function grip(body, joints, length = .85344, tipRadius = .031) {
  const { armOut, fromKnob, inHand: [off,down,forward], tipOff, lean: [least,most], aside, across, wristFlex, offThigh, tipFollows } = HOLD;
  const shoulder = joints.at['shoulder.L'][1], arm = shoulder - joints.at['wrist.L'][1];
  const clear = thighOutside(body) + offThigh;
  // The lean brings the lower edge of the tip down to `tipOff`, but it also bends the wrist, which moves the hand: a few rounds settle it.
  let lean = rad(least), out = 0, moveWrist, middle;
  for (let round = 0; round < 12; round++) {
    const bend = moving.x(across - lean*180/Math.PI), flex = moving.z(out-wristFlex);
    moveWrist = p => bend(flex(p));
    middle = moveWrist([off, down*body.hand, forward]);
    const [x,y] = degrees.z(armOut)([middle[0], middle[1]-arm, 0]), high = shoulder + y - tipOff;
    out = Math.max(0, out + (clear - x - joints.at['shoulder.L'][0])/Math.hypot(...middle)*180/Math.PI);
    const reach = (length-fromKnob)*Math.cos(rad(aside + tipFollows*out)), far = Math.hypot(reach, tipRadius);
    lean = Math.min(rad(most), Math.max(rad(least), Math.atan(tipRadius/reach) + Math.acos(Math.min(1, high/far))));
  }
  const away = rad(aside + tipFollows*out), standing = [Math.sin(away), -Math.cos(away)*Math.cos(lean), Math.cos(away)*Math.sin(lean)];
  const toRest = degrees.z(-armOut), along = toRest(standing);
  const front = unit(cross(cross(along, toRest([0,0,1])), along));
  return { knob: middle.map((v,i) => v - fromKnob*along[i]), along, front, wrist: copying(moveWrist), moveWrist };
}

// Puts a point of the bat about its own axis into the right hand.
export function held(body, joints) {
  const right = ([x,y,z]) => [-x,y,z], { knob, along, front } = grip(body, joints), wrist = joints.at[BAT_JOINT];
  const [o,y,z] = [right(knob), right(along), right(front)], x = cross(y,z);
  return p => o.map((v,i) => wrist[i] + v + p[0]*x[i] + p[1]*y[i] + p[2]*z[i]);
}
