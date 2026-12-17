import { fan, legCap, legPiece, legRing, panels } from './shapes.mjs';

function lowerLeg(body) {
  const g = body.calfGirth, length = body.shin;
  const ring = (height, x, width, front, back) =>
    legRing(x*g, height*length, width*g, front*g, back*g);
  const ankle = ring(-1.028, 0, .032, .030, .033);
  const low = ring(-.81, -.001, .034, .031, .042);
  const calf = ring(-.35, -.004, .054, .044, .088);
  const sock = ring(-.19, -.002, .051, .048, .066);
  const cuff = ring(-.19, -.002, .058, .057, .073);
  const knee = ring(.028, -.001, .058, .064, .058);
  const dome = ring(.098, 0, .048, .051, .046);
  return [
    ['green', [...legCap(ankle).map(face => face.reverse()), ...panels(ankle,low),
      ...panels(low,calf), ...panels(calf,sock)]],
    ['ivory', [...panels(sock,cuff), ...panels(cuff,knee), ...panels(knee,dome),
      ...fan(dome,[0,.143*length,0])]],
  ];
}

export const shin = side => legPiece('shin','knee',side,lowerLeg);
