import { legCap, legPiece, legRing, panels } from './shapes.mjs';

function trousers(body) {
  const g = body.thighGirth, length = body.thigh;
  const ring = (height, inset, width, front, back) =>
    legRing(-Math.min(inset*g, body.hipWidth/2 - width*g - .003),
      height*length, width*g, front*g, back*g);
  const tip = ring(-1.068, .001, .039, .038, .037);
  const knee = ring(-.926, .001, .059, .067, .057);
  const quad = ring(-.64, .006, .076, .092, .074);
  const upper = ring(-.31, .011, .086, .101, .090);
  const hip = ring(-.035, .013, .080, .090, .092);
  const crown = ring(.127, .014, .052, .057, .061);
  return [['ivory', [
    ...legCap(tip).map(face => face.reverse()), ...panels(tip,knee),
    ...panels(knee,quad), ...panels(quad,upper), ...panels(upper,hip),
    ...panels(hip,crown), ...legCap(crown),
  ]]];
}

export const thigh = side => legPiece('thigh','hip',side,trousers);
