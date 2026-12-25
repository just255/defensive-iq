import { minus } from './turns.mjs';

// The lowest corners of his shoes, as makeFigureMotion takes them.
export function solesOf(pieces, at) {
  const under = joint => pieces.filter(piece => piece.joint === joint && piece.slot === 'shoes')
    .flatMap(({ surfaces }) => surfaces.flatMap(({ points }) => points)).filter(p => p[1] < .02).map(p => minus(p, at[joint]));
  return Object.fromEntries(['L', 'R'].map(side => [side, { foot: under(`ankle.${side}`), toe: under(`toe.${side}`) }]));
}
