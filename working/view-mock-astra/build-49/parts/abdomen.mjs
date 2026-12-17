import { flatLid, flatRing, panels, surface, waistSection } from './shapes.mjs';

export const abdomen = {
  name: 'abdomen', joint: 'spine', group: 'both', slot: 'shirt',
  build(body, joints) {
    const w = body.waistWidth, d = body.waistDepth, t = body.torso;
    const ribsW = .48*body.chestWidth + .52*w, ribsD = .48*body.chestDepth + .52*d;
    // The outward turn lies just above the belt. Both ends taper inside their
    // neighbors, leaving extra length beyond the spine and chest pivots.
    const tuck = waistSection(-.076*t, .097*w, .063*d, .063*d);
    const blouse = waistSection(.062*t, .151*w, .111*d, .102*d);
    const ribs = waistSection(.222*t, .150*ribsW, .116*ribsD, .103*ribsD);
    const top = waistSection(.339*t, .120*ribsW, .089*ribsD, .083*ribsD);
    const faces = [...flatLid(tuck).map(f => f.reverse()), ...panels(flatRing(tuck),flatRing(blouse)),
      ...panels(flatRing(blouse),flatRing(ribs)), ...panels(flatRing(ribs),flatRing(top)), ...flatLid(top)];
    return [surface('cloth',faces,[1,1,1],joints.at.spine)];
  },
};
