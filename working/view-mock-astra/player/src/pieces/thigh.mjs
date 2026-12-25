import { AROUND, kneeGirth, muscled, knob, legPiece, sectionLid, trouserRings } from './shapes.mjs';

function trousers(body) {
  const rings = trouserRings(body);
  return [['ivory', [...knob(rings[0],-.046*kneeGirth(body)), ...muscled(rings,'thigh',AROUND,y => -y/body.thigh), ...sectionLid(rings.at(-1))]]];
}

export const thigh = side => legPiece('thigh','hip',side,trousers);
