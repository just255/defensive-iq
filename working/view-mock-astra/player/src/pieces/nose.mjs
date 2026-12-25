import { needsHead } from './lay.mjs';

// A nose is a shape for the one a head has, so the face stays one skin: see headPoints(). The regular one leaves it as it is.
const SHAPES = {
  regular: undefined,
  wide: { wide: 1.4, low: 0, out: -.004 },
  long: { wide: 1, low: .027, out: .014 },
  short: { wide: 1, low: -.035, out: -.02 },
};

export const noses = Object.entries(SHAPES).map(([name, shape]) => ({
  name: 'nose_' + name, joint: 'head', group: 'both', slot: 'nose', shape,
  // The whole skin of the head with this nose, in place of the head's own build.
  build(body, joints, { head } = {}) {
    needsHead(this, head);
    return head.build(body, joints, { nose: this });
  },
}));
