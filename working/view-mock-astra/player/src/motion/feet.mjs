// The figure's feet move as the clip's do. The clip stands on ankles about 9 cm higher than his, so his foot is tied under the clip's
// while both stand flat (`standing`, the clip's first frame), and is carried by it from there.
import { boneOf, SIDES } from './clip-map.mjs';
import { about, after, back, minus, partTurn, plus, smooth, softly, turned } from './turns.mjs';

// The clip's toes this far over where they stand, meters: on the ground, and off it.
const DOWN = .012, UP = .05;
// A drawn shoe is closed only while its toe turns up against the foot, about the line across it: turned down, aside or about itself, the toe comes off the rest.
// EASE is how round the bend starts, radians: with none asked for, the toe is up by half of it.
const HINGE = [-1,0,0], EASE = .02;

export function makeFeet(standing, at, soles) {
  const tied = Object.fromEntries(SIDES.map(side => {
    const foot = standing[boneOf('Foot', side)], toe = standing[boneOf('ToeBase', side)], tip = standing[boneOf('Toe_End', side)];
    const ahead = minus(tip.at, foot.at), heading = about([0,1,0], Math.atan2(ahead[0], ahead[2]));
    return [side, { foot: after(back(foot.turn), heading), toe: after(back(toe.turn), heading), ankleHeight: foot.at[1], toeHeight: toe.at[1],
      drop: [0, at[`ankle.${side}`][1] - foot.at[1], 0], toeFrom: minus(at[`toe.${side}`], at[`ankle.${side}`]), sole: soles[side] }];
  }));
  return {
    ankleHeight: (tied.L.ankleHeight + tied.R.ankleHeight)/2,
    // One foot of the pose `clip`: where its ankle goes, how the foot and the toe turn, and how much it stands on the ground, 0 to 1.
    pose(clip, side) {
      const own = tied[side], foot = clip[boneOf('Foot', side)], toe = clip[boneOf('ToeBase', side)];
      const turn = after(foot.turn, own.foot), [across] = partTurn(HINGE, after(back(turn), after(toe.turn, own.toe)), 0, 1);
      const toeTurn = after(turn, about(HINGE, softly(-2*Math.asin(across), EASE))), ankle = plus(foot.at, turned(turn, own.drop));
      const planted = 1 - smooth(toe.at[1] - own.toeHeight, DOWN, UP), toeAt = plus(ankle, turned(turn, own.toeFrom));
      const lowest = Math.min(...own.sole.foot.map(p => ankle[1] + turned(turn, p)[1]), ...own.sole.toe.map(p => toeAt[1] + turned(toeTurn, p)[1]));
      // Never under the ground, and on it while the clip's is.
      return { ankle: [ankle[0], ankle[1] - (lowest < 0 ? lowest : planted*lowest), ankle[2]], turn, toeTurn, planted };
    },
  };
}
