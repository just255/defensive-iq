// Chance that always falls the same way: the same seed gives the same numbers, so the same choice gives the same picture.
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = state + 0x6d2b79f5 >>> 0;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

// Smooth noise in space, about -1 to 1. In space, because a bat is round: noise read on its real surface meets
// itself all the way around with no seam.
export function noise(seed) {
  const chance = seeded(seed), table = new Uint8Array(512), order = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < 512; i++) table[i] = order[i & 255];
  const slope = (hash, x, y, z) => {
    const h = hash & 15, u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return (h & 1 ? -u : u) + (h & 2 ? -v : v);
  };
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10), between = (t, a, b) => a + t * (b - a);
  return (x, y, z = 0) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), X = i & 255, Y = j & 255, Z = k & 255;
    x -= i; y -= j; z -= k;
    const u = ease(x), v = ease(y), w = ease(z), a = table[X] + Y, b = table[X + 1] + Y;
    const aa = table[a] + Z, ab = table[a + 1] + Z, ba = table[b] + Z, bb = table[b + 1] + Z;
    return between(w,
      between(v, between(u, slope(table[aa], x, y, z), slope(table[ba], x - 1, y, z)), between(u, slope(table[ab], x, y - 1, z), slope(table[bb], x - 1, y - 1, z))),
      between(v, between(u, slope(table[aa + 1], x, y, z - 1), slope(table[ba + 1], x - 1, y, z - 1)), between(u, slope(table[ab + 1], x, y - 1, z - 1), slope(table[bb + 1], x - 1, y - 1, z - 1))));
  };
}

// Where a height on the canvas lies on a round bar of this radius: every pattern read there wraps without a seam.
export const around = (share, radius) => { const turn = share * 2 * Math.PI; return [-radius * Math.cos(turn), radius * Math.sin(turn)]; };
