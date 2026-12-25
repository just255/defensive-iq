// Where a field of numbers crosses one level: the lines of a topo map, and the edge of a logo in a picture.
// `at(column, row)` gives the field at a corner of the grid. Each piece is [from, to] in grid units, the high side always on
// the same hand, so pieces that meet share a point exactly and can be joined.
const CASES = { 1: ['LB'], 2: ['BR'], 3: ['LR'], 4: ['RT'], 5: ['LB', 'RT'], 6: ['BT'], 7: ['LT'],
  8: ['TL'], 9: ['TB'], 10: ['BR', 'TL'], 11: ['TR'], 12: ['RL'], 13: ['RB'], 14: ['BL'] };

export function crossings(at, columns, rows, level) {
  const pieces = [];
  for (let y = 0; y < rows - 1; y++) for (let x = 0; x < columns - 1; x++) {
    const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1);
    const kind = (d >= level) + 2 * (c >= level) + 4 * (b >= level) + 8 * (a >= level);
    if (!CASES[kind]) continue;
    const share = (from, to) => (level - from) / (to - from);
    const point = { T: () => [x + share(a, b), y], B: () => [x + share(d, c), y + 1], L: () => [x, y + share(a, d)], R: () => [x + 1, y + share(b, c)] };
    for (const [from, to] of CASES[kind]) pieces.push([point[from](), point[to]()]);
  }
  return pieces;
}
