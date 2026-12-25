import { BELT, SEAM, flatLid, girdle, rounded, surface, swell, trunk } from './shapes.mjs';

export const abdomen = {
  name: 'abdomen', joint: 'spine', group: 'both', slot: 'shirt',
  build(body, joints) {
    const t = body.torso, at = (section, h) => section.map(([x,,z]) => [x,h*t,z]);
    // The shirt blouses over the belt and turns under behind it. Above, the chest runs on inside it.
    const rows = [at(swell(trunk(body,BELT[1]),.93),BELT[1]-.012), trunk(body,.250), trunk(body,.335), trunk(body,SEAM)], rings = rows.map(rounded);
    const faces = [...girdle(rings,t), ...flatLid(rings.at(-1)), ...flatLid(rings[0]).map(f => f.reverse())];
    return [surface('cloth',faces,[1,1,1],joints.at.pelvis)];
  },
};
