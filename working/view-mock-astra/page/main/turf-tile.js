// The park loader also exports the repeat length of the close cut, in metres.
const TILE_M = .63;
// A pair of bends for painted borders, never added to the surface color.
// Interpolate on triangles between the knots so a border has corners even very close up.
// The rows wrap. The second bend reads the same drawing sideways from a different start.
function bakeTurf(size) {
  const knots = [
    [ 1,  3,  2, -2, -1, -3,  0,  2],
    [-2,  1,  4,  1, -3,  0,  2, -1],
    [-4, -1,  0,  2,  1,  3, -1, -2],
    [ 0,  2, -3, -1,  3,  1, -4, -1],
    [ 2,  1, -1, -4,  0, -2, -1,  3],
    [ 0, -3,  2, -1,  1, -1,  2,  4],
    [-1,  0,  3,  1,  4,  2, -2,  1],
    [ 3, -2, -3,  0,  2, -1, -4, -1]
  ];
  const n = knots.length, at = (i, j) => knots[j % n][i % n];
  function bend(x, y) {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j;
    const low = at(i, j), high = at(i + 1, j + 1);
    const value = a > b ? low * (1-a) + at(i+1, j) * (a-b) + high * b
                        : low * (1-b) + at(i, j+1) * (b-a) + high * a;
    return Math.round(128 + 31 * value);
  }
  // Only red and blue carry bends. Leave the other channels neutral.
  const dots = new Uint8Array(4 * size * size).fill(128);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = 4 * (y * size + x), u = (x + .5) * n / size, v = (y + .5) * n / size;
    dots[i] = bend(u, v);
    dots[i+2] = bend(v + 3, n - u + 1);
  }
  return dots;
}
// Where fielders wait for the pitch, [x, z] in meters with z toward center field: the corners, the middle, the outfield's sides, each of these for both
// sides of the field (x is the way out from the middle), and the center fielder. Each is the mean for both hands of a batter. `spots`: Defense.SPOTS.
// The game's grass shows no patches there; the parks' loader (mock/loader.mjs) calls this and hands the places to the parks' page.
function wornSpots(spots, meters) {
  return [['1B', '3B'], ['2B', 'SS'], ['LF', 'RF'], ['CF']].map(men => {
    const stands = men.flatMap(man => Object.values(spots[man].bearing_deg).map(deg => ({ deg: men.length > 1 ? Math.abs(deg) : deg, deep: spots[man].depth_ft * meters })));
    const middle = key => stands.reduce((sum, one) => sum + one[key], 0) / stands.length, turn = middle('deg') * Math.PI / 180;
    return [middle('deep') * Math.sin(turn), middle('deep') * Math.cos(turn)];
  });
}
