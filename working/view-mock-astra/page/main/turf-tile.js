// ---- What the ground is made of, close up ----
// One small picture that repeats, made by code at the start: `bakeTurf` gives its dots, four numbers each, 0 to 255 with 128 as the mean.
// red: blades of grass, dark at the root and light at the tip. green: dirt with crumbs and pebbles, lit from center field, where the towers are.
// blue: prints of cleats. alpha: how high the blades stand there, for the cut edge of the grass.
// It is TILE_M wide. The blades stand along its second axis, away from home.
const TILE_M = 1.28;
function bakeTurf(size, random) {
  const count = size * size, dot = TILE_M / size, wrap = i => ((i % size) + size) % size;
  const at = (x, y) => wrap(Math.round(y)) * size + wrap(Math.round(x));
  const blades = new Float32Array(count).fill(.1), high = new Float32Array(count), hill = new Float32Array(count), dent = new Float32Array(count);

  // Blades, the later ones over the earlier: each a bent stroke that narrows to its tip.
  for (let n = Math.round(TILE_M * TILE_M * 5200); n > 0; n--) {
    const x = random() * size, y = random() * size, long = (.024 + .03 * random()) / dot, lean = (random() - .5) * 1.1, bend = (random() - .5) * .9;
    const own = .34 + .5 * random() + (random() < .06 ? .26 : 0), wide = (.0021 + .0016 * random()) / dot;
    for (let step = 0; step <= long; step += .7) {
      const t = step / long, half = wide * (1 - t * t * .85), across = x + (lean * t + bend * t * t) * long * .55;
      for (let side = -half; side <= half; side += .7) {
        const i = at(across + side, y + step), round = .86 + .22 * side / Math.max(half, .5);
        blades[i] = own * (.3 + .75 * t) * round;
        high[i] = t;
      }
    }
  }

  // Dirt: fine grain, crumbs, a few pebbles. Heights in dots; the light on them comes after.
  const lump = (x, y, r, tall) => {
    const reach = Math.ceil(r);
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
      const far = Math.hypot(a, b) / r;
      if (far < 1) { const i = at(x + a, y + b); hill[i] = Math.max(hill[i], tall * Math.sqrt(1 - far * far)); }
    }
  };
  for (let i = 0; i < count; i++) hill[i] = random() * .5;
  for (let n = Math.round(TILE_M * TILE_M * 5200); n > 0; n--) lump(random() * size, random() * size, .9 + 1.9 * random() * random(), .5 + .7 * random());
  for (let n = Math.round(TILE_M * TILE_M * 900); n > 0; n--) lump(random() * size, random() * size, 2 + 2.6 * random(), .3 + .5 * random());
  for (let n = Math.round(TILE_M * TILE_M * 34); n > 0; n--) lump(random() * size, random() * size, 2.2 + 2.4 * random() * random(), 1.5 + 1.3 * random());

  // Prints: a sole pressed in a little, with the holes of its studs. How deep first; the light on it comes after.
  const STUDS = [[-.030, .112], [.028, .116], [-.036, .07], [.036, .074], [-.03, .026], [.03, .028], [-.024, -.08], [.024, -.08], [0, -.115]], STUD = .0085;
  // How wide the sole is on either side, `b` along it from its middle.
  const sole = b => b < -.14 || b > .145 ? 0 : (.047 - .013 * Math.exp(-(((b + .035) / .045) ** 2))) * Math.sqrt(Math.max(0, 1 - ((b - .003) / .1425) ** 8 - (b < 0 ? .25 * (b / .14) ** 2 : .12 * (b / .145) ** 2)));
  for (let n = 0; n < 9; n++) {
    const x = random() * size, y = random() * size, turn = (random() - .5) * 1.9, c = Math.cos(turn), s = Math.sin(turn), deep = .6 + .4 * random(), reach = Math.ceil(.17 / dot);
    for (let down = -reach; down <= reach; down++) for (let over = -reach; over <= reach; over++) {
      const a = (over * c + down * s) * dot, b = (down * c - over * s) * dot, inside = Math.min(1, Math.max(0, (sole(b) - Math.abs(a)) / .006));
      if (!inside) continue;
      let hole = .8 * inside;
      for (const [p, q] of STUDS) hole = Math.max(hole, 2.6 * Math.min(1, Math.max(0, (STUD - Math.hypot(a - p, (b - q) * .8)) / .003)));
      const i = at(x + over, y + down);
      dent[i] = Math.max(dent[i], hole * deep);
    }
  }

  // Each channel around its own mean, so that a smaller copy of the picture, as it is seen from afar, is the plain tone.
  const lit = new Float32Array(count), prints = new Float32Array(count);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, slope = hill[at(x, y + 1)] - hill[at(x, y - 1)], shade = Math.max(0, hill[at(x, y + 2)] - hill[i] - .5);
    prints[i] = -.1 * dent[i] - .34 * (dent[i] - dent[at(x, y + 2)]);
    lit[i] = .5 - .17 * slope - .2 * shade + .07 * hill[i];
  }
  const dots = new Uint8Array(4 * count);
  [[blades, .62], [lit, 1.15], [prints, .75], [high, .9]].forEach(([values, gain], channel) => {
    const mean = values.reduce((sum, one) => sum + one, 0) / count;
    for (let i = 0; i < count; i++) dots[4 * i + channel] = Math.min(255, Math.max(0, 128 + 255 * gain * (values[i] - mean)));
  });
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
