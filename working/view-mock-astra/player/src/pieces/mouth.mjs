import { laidFlat, needsHead } from './lay.mjs';
import { mirrored } from './shapes.mjs';

// A plain dark line, as thick as the head's own mouth. No lips.
//   line   from his right to his left: how far across, as a share of the head's half-width of the mouth, and how far up from
//          its own height, in heads
const SHAPES = {
  flat: [[-1, 0], [1, 0]],
  smile: [[-1, .011], [-.5, -.006], [.5, -.006], [1, .011]],
  frown: [[-1, -.030], [-.45, .008], [.45, .008], [1, -.030]],
  smirk: [[-.95, -.003], [.5, -.003], [1, .012]],
  short: [[-.58, 0], [.58, 0]],
};

export const mouths = Object.entries(SHAPES).map(([name, line]) => ({
  name: 'mouth_' + name, joint: 'head', group: 'both', slot: 'mouth',
  // The room it takes on a head whose own mouth is `place`: what a beard leaves free, the same on both sides, and a
  // little more over a raised end.
  room([half, low, high]) {
    const up = end => line.filter(([across]) => (Math.abs(across) > .55) === end).map(([, y]) => y), ends = up(true), middle = up(false);
    const span = ys => ys.length ? [low + Math.min(0, ...ys), high + 2.2 * Math.max(0, ...ys)] : [low, high];
    return { half: half * Math.max(1, ...line.map(([across]) => across)), ends: span(ends), middle: span(middle) };
  },
  build(body, joints, { head, nose } = {}) {
    needsHead(this, head);
    const [half, low, high] = head.place.mouth, planes = head.planes(body, nose);
    const bars = line.slice(1).map(([b, up], i) => {
      const [a, from] = line[i];
      return [[a * half, low + from], [b * half, low + up], [b * half, high + up], [a * half, high + from]];
    });
    return [laidFlat('web', bars, [...planes, ...mirrored(planes)], .6, body, joints)];
  },
}));
