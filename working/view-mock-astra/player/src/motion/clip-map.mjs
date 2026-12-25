// Which bone of the clip turns each joint of the figure, and what stands between the two at rest: the clip's skeleton rests with its
// arms straight out, the figure with his arms down.
import { about, after, back, frame, minus, turnTo, turned } from './turns.mjs';

export const SIDES = ['L', 'R'], DIGITS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const LONG = { L: 'Left', R: 'Right' }, SIGN = { L: 1, R: -1 };
const capital = word => word[0].toUpperCase() + word.slice(1);
export const boneOf = (part, side) => LONG[side] + part;
const TRUNK = { pelvis: 'Hips', spine: 'Spine1', chest: 'Spine2', neck: 'Neck', head: 'Head' };
const LIMBS = { shoulder: ['Arm','elbow'], elbow: ['ForeArm','wrist'], hip: ['UpLeg','knee'], knee: ['Leg','ankle'] };
const NEXT = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' };

// { joint: { bone, rest } }: the joint's turn is the bone's turn after `rest`. `clip` is the clip at rest, `at` the figure's joints.
// A finger the clip does not have follows its neighbor.
export function mapClip(clip, at) {
  const map = {}, tie = (joint, bone, turn) => { map[joint] = { bone, rest: after(back(clip[bone].turn), turn) }; };
  for (const [joint, bone] of Object.entries(TRUNK)) tie(joint, bone, [0,0,0,1]);
  for (const side of SIDES) {
    const armOut = about([0,0,1], SIGN[side]*Math.PI/2);
    // `from` first, then the least more that lays the figure's own part along the bone.
    const along = (own, bone, next, from) => after(turnTo(turned(from, own), minus(clip[next].at, clip[bone].at)), from);
    for (const [joint, [part, next]] of Object.entries(LIMBS)) {
      const own = minus(at[`${next}.${side}`], at[`${joint}.${side}`]), bone = boneOf(part, side), arm = joint === 'shoulder' || joint === 'elbow';
      tie(`${joint}.${side}`, bone, along(own, bone, boneOf(NEXT[part], side), arm ? armOut : [0,0,0,1]));
    }
    // The hand lies as its knuckles do.
    const hand = boneOf('Hand', side), own = name => at[`${name}1.${side}`], bone = (digit, n) => `${hand}${capital(digit)}${n}`;
    const palm = after(
      frame(minus(clip[bone('middle',1)].at, clip[hand].at), minus(clip[bone('index',1)].at, clip[bone('ring',1)].at)),
      back(frame(minus(own('middle'), at[`wrist.${side}`]), minus(own('index'), own('ring')))));
    tie(`wrist.${side}`, hand, palm);
    for (const digit of DIGITS) {
      const source = clip[bone(digit,1)] ? digit : 'ring', [a,b,c] = [1,2,3].map(n => at[`${digit}${n}.${side}`]);
      const first = minus(b,a), second = minus(c,b), third = turned(turnTo(first, second), second);   // the tip bends on as the middle does
      [first, second, third].forEach((part, i) => tie(`${digit}${i+1}.${side}`, bone(source,i+1), along(part, bone(source,i+1), bone(source,i+2), palm)));
    }
    // The feet are taken from `standing` later, not from the rest pose: see feet.mjs.
  }
  return map;
}
export const jointTurn = (map, clip, joint) => after(clip[map[joint].bone].turn, map[joint].rest);
