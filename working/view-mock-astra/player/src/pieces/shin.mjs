import { AROUND, floor, kneeGirth, kneeRing, knob, legPiece, limbRing, muscled } from './shapes.mjs';
import { grown } from './muscles.mjs';

function lowerLeg(body) {
  const length = body.shin, knees = kneeGirth(body), along = y => -y/length;
  const ring = (height, outer, inner, front, back) =>
    limbRing([outer,height*length], [-inner,height*length], front, back).map(p => grown(body,'shin',p,-height));
  const sock = [
    ring(-1.030, .037, .037, .040, .042),
    ring(-.760, .041, .041, .044, .050),
    ring(-.560, .055, .053, .050, .070),
    ring(-.400, .067, .063, .055, .087),
    ring(-.300, .069, .065, .057, .087),
  ];
  // The trousers end over the top of the calf. Above, the kneecap stands out in front and the hollow of the knee behind.
  const knee = kneeRing(body);
  const trousers = [
    sock.at(-1), ring(-.300, .073, .069, .061, .091),
    ring(-.200, .068, .064, .063, .080),
    ring(-.100, .063, .059, .073, .066),
    knee,
  ];
  return [
    ['green', [...floor(sock[0]), ...muscled(sock,'shin',AROUND,along)]],
    ['ivory', [...muscled(trousers,'shin',AROUND,along), ...knob(knee,.046*knees)]],
  ];
}

export const shin = side => legPiece('shin','knee',side,lowerLeg);
