import { mirrored, surface } from './shapes.mjs';
import { ANKLE, BALL, PIVOT, last, toeward } from './shoe_last.mjs';
import { toeCap, upperRear, upperToe } from './shoe_upper.mjs';
import { collarEdge } from './shoe_collar.mjs';
import { tongue } from './shoe_tongue.mjs';
import { laces } from './shoe_laces.mjs';
import { midsoleRear, midsoleToe } from './shoe_midsole.mjs';
import { soleRear, soleToe } from './shoe_sole.mjs';
import { cleatsRear, cleatsToe } from './shoe_cleats.mjs';
import { split } from './shoe_zones.mjs';

// The low-cut cleat. Each part is what builds it on the last, and gives [color, faces] once or more: the zones of the paint map.
const one = (color, build) => (b, form) => [[color, build(b, form)]];
// The heel counter is the upper and its collar behind a slanting border.
const upper = (b, form) => split([...upperRear(b, form), ...collarEdge(b, form)], form.behind, 'shoe_heel', 'shoe_upper');
const REAR = [upper,one('shoe_tongue',tongue),one('shoe_laces',laces),one('shoe_midsole',midsoleRear),one('shoe_sole',soleRear),one('shoe_cleats',cleatsRear)];
const TOE = [one('shoe_toe',toeCap),one('shoe_upper',upperToe),one('shoe_midsole',midsoleToe),one('shoe_sole',soleToe),one('shoe_cleats',cleatsToe)];
// These take a design: the map `shoe`.
const PAINTED = ['shoe_upper','shoe_toe','shoe_heel','shoe_midsole'];

// A mapped zone is two surfaces, one for each side of the shoe, since a word reads the other way round on the other side: with `mirror`
// where the toe points left. A plane that straddles the middle goes with the outer side.
function sides(color, faces, uv, outer, shift, origin) {
  const middle = face => face.reduce((sum,p) => sum+p[0],0)/face.length*outer, lay = part => surface(color, part.map(face => face.map(shift)), [1,1,1], origin);
  if (!PAINTED.includes(color)) return [lay(faces)];
  return [1,-1].map(way => {
    const part = faces.filter(face => (middle(face) > -1e-9 ? 1 : -1) === way);
    return { ...lay(part), map: 'shoe', mirror: way*outer > 0, uv: part.map(face => face.map(uv)) };
  }).filter(s => s.faces.length);
}

function piece(name, joint, side, parts, shift) {
  return {
    name: name+'.'+side, joint: joint+'.'+side, group: 'both', slot: 'shoes',
    build(body, joints) {
      const form = last(body), outer = side === 'L' ? 1 : -1;
      return parts.flatMap(part => part(body, form)).flatMap(([color,faces]) =>
        sides(color, outer > 0 ? faces : mirrored(faces), form.uv, outer, shift(body), joints.at[joint+'.'+side]));
    },
  };
}

export function cleat(side) {
  // The last is drawn about the ankle; the toe piece hangs on its own joint.
  const shoe = piece('shoe','ankle',side,REAR,() => p => p);
  const toe = piece('toe','toe',side,TOE,b => ([x,y,z]) => [x, y + b.ankle - PIVOT, z - (BALL-ANKLE)*toeward(b)]);
  toe.joints = (body,joints) => {
    const parent = 'ankle.'+side;
    const [x,,z] = joints.at[parent];
    return { [toe.joint]: { parent, at: [x,PIVOT,z+(BALL-ANKLE)*toeward(body)] } };
  };
  return [shoe,toe];
}
