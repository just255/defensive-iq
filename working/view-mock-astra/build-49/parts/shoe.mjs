import { flatLid, flatRing, panels, sidedPiece } from './shapes.mjs';

const heel = -.25;
const ball = .68;
const pivotHeight = .030;

// Each station marks one outside corner, from the front flat to the heel.
// The toe uses the same coordinates on the last, expressed about its own pivot.
function last(b, toe = false) {
  const width = .055 * b.footWidth * Math.sqrt(b.foot / .285);
  return ([x, y, z]) => [
    x * width,
    y - (toe ? pivotHeight : b.ankle),
    (z + (toe ? -ball : heel)) * b.foot,
  ];
}

function band(bottom, top) {
  return panels(flatRing(bottom), flatRing(top));
}

function underside(half) {
  return flatLid(half).map(face => face.reverse());
}

// A tapered rectangular stud, inset from the light sole edge.
function studs(point, z, height, spread) {
  const faces = [];
  for (const side of [-1, 1]) {
    const rim = (scale, y) => [[1,1],[1,-1],[-1,-1],[-1,1],[1,1]]
      .map(([x,d]) => point([side*spread + x*.18*scale, y, z + d*.037*scale]));
    const base = rim(.75, 0), top = rim(1, height);
    faces.push(base.slice(0,4).reverse(), ...panels(base,top), top.slice(0,4));
  }
  return faces;
}

function rear(b) {
  const point = last(b);
  const g = b.calfGirth;
  const bottom = [[.79,.012,.715],[.97,.004,.65],[.79,.016,.38],
    [.84,.005,.085],[.53,.006,0]].map(point);
  const welt = bottom.map(([x,y,z]) => [x,y+.015,z]);
  const quarter = [[.69,.051,.715],[.88,.061,.64],[.80,.087,.38],
    [.83,.089,.085],[.50,.083,.01]].map(point);

  // Keep the throat centered on the ankle even as the last changes length.
  const collar = [[.43,.030,.043],[.70,.020,.029],[.77,.010,.003],
    [.64,.018,-.036],[.43,.020,-.043]]
    .map(([x,y,z]) => [x*.055*g, y, z*g]);

  // A broad tongue rises behind one beveled lace panel.
  const tongue = [[.31,.073,.58],[.45,b.ankle+.037,.415],[.37,b.ankle+.040,.373]].map(point);
  const tongueBase = tongue.map(([x,y,z]) => [x,y-.014,z]);
  const lace = [[.27,.082,.556],[.34,.110,.455]].map(point);
  const laceBase = lace.map(([x,y,z]) => [x*1.13,y-.006,z]);

  return [
    ['ivory', [...underside(bottom), ...band(bottom,welt)]],
    ['shoe', [...band(welt,quarter), ...band(quarter,collar), ...flatLid(collar),
      ...band(tongueBase,tongue), ...flatLid(tongue), ...underside(tongueBase),
      ...studs(point,.12,.010,.38)]],
    ['trim', [...band(laceBase,lace), ...flatLid(lace), ...underside(laceBase)]],
  ];
}

function forefoot(b) {
  const point = last(b,true);
  const bottom = [[.41,.014,1],[.80,.008,.955],[.98,.003,.86],
    [.97,.004,.69],[.78,.018,.63]].map(point);
  const welt = bottom.map(([x,y,z]) => [x,y+.015,z]);
  const vamp = [[.35,.045,.982],[.64,.052,.94],[.77,.057,.85],
    [.78,.060,.69],[.64,.052,.63]].map(point);
  return [
    ['ivory', [...underside(bottom), ...band(bottom,welt)]],
    ['shoe', [...band(welt,vamp), ...flatLid(vamp), ...studs(point,.81,.007,.44)]],
  ];
}

export function cleat(side) {
  const shoe = sidedPiece('shoe','ankle',side,'shoes',rear);
  const toe = sidedPiece('toe','toe',side,'shoes',forefoot);
  toe.joints = (body,joints) => {
    const parent = 'ankle.'+side;
    const [x,,z] = joints.at[parent];
    return { [toe.joint]: { parent, at: [x,pivotHeight,z+(heel+ball)*body.foot] } };
  };
  return [shoe,toe];
}
