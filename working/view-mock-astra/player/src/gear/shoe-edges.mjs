// Where the midsole's upper and lower edge run on the paint map of a shoe, read off the shoe itself: the painter's `zones`.
const ROUND = 1000;
const round = v => Math.round(v * ROUND) / ROUND;

// Every side of every midsole face on the map, as [[u, v], [u, v]] from heel to toe.
const linesOf = surfaces => surfaces.filter(({ color, uv }) => uv && color === 'shoe_midsole')
  .flatMap(({ uv }) => uv.flatMap(face => face.map((p, i) => [p, face[(i + 1) % face.length]].sort((a, b) => a[0] - b[0]))));

// The heights at which the lines cross one u.
const heights = (lines, u) => lines.filter(([a, b]) => a[0] <= u && u <= b[0])
  .flatMap(([a, b]) => b[0] - a[0] < 1e-9 ? [a[1], b[1]] : [a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])]);

// `rear` and `toe` are the surfaces of the shoe's two pieces. The rear runs on inside the toe, where nobody sees it, so from the
// bend forward only the toe counts.
export function midsoleEdges(rear, toe) {
  const back = linesOf(rear), front = linesOf(toe), bend = Math.min(...front.map(([a]) => a[0]));
  const us = [...new Set([...back.flat().filter(([u]) => u < bend), ...front.flat()].map(([u]) => round(u)))].sort((a, b) => a - b);
  const edge = pick => {
    const line = us.map(u => [u, heights(u < bend ? back : front, u)]).filter(([, vs]) => vs.length).map(([u, vs]) => [u, round(pick(...vs))]);
    return [[0, line[0][1]], ...line, [1, line.at(-1)[1]]];
  };
  return { midsoleTop: edge(Math.max), midsoleBottom: edge(Math.min) };
}
