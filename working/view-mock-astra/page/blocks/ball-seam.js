// The ball on a unit sphere, and its drawing as seen from the front. Distances on the drawing are in radii, y up.
export const BallSeam = (() => {
  const { cos, sin, sqrt, hypot, PI } = Math;
  const wave = .235, roll = -.5, cr = cos(roll), sr = sin(roll);
  const skin = [255, 246, 223], colors = { groove: '#ecd9b4', seam: '#5f2018', thread: '#962a20', rim: '#4f3a24' };
  const tones = [[-1, [198, 168, 130]], [.24, [232, 212, 176]], [.5, [250, 240, 216]], [.86, [255, 255, 250]]];
  const blend = .09, light = (x, y, z) => -.42 * x + .5 * y + .76 * z;
  const regular = { count: 56, length: .165, lean: .1, thick: .06, line: .03, rim: .035 };
  const small = { count: 30, length: .24, lean: .13, thick: .105, line: .05, rim: .07 };

  const unit = p => {
    const n = hypot(...p);
    return p.map(v => v / n);
  };
  const point = t => [(1 - wave) * cos(t) + wave * cos(3 * t), 2 * sqrt(wave * (1 - wave)) * sin(2 * t),
    (1 - wave) * sin(t) - wave * sin(3 * t)];
  const angle = (i, steps) => i / steps * 2 * PI;
  const seam = Array.from({ length: 401 }, (_, i) => unit(point(angle(i, 400))));
  const face = ([x, y, z]) => [x * cr - z * sr, -x * sr - z * cr, y];
  const sphere = (x, y, z) => [x * cr - y * sr, z, -x * sr - y * cr];

  // Space the stitches by distance along the seam. The flat drawing starts half a stitch later, clear of the silhouette.
  function stitches({ count, length, lean }, flat) {
    const steps = flat ? 4000 : 2000, at = [0];
    const sample = flat ? t => unit(point(t)) : point;
    let prev = sample(0);
    for (let i = 1; i <= steps; i++) {
      const p = sample(angle(i, steps));
      at.push(at[i - 1] + hypot(...p.map((v, j) => v - prev[j])));
      prev = p;
    }
    const result = [];
    for (let k = 0, i = 0; k < count; k++) {
      while (at[i] < (k + (flat ? .5 : 0)) * at[steps] / count) i++;
      const t = angle(i, steps), p = sample(t), before = sample(t - .001);
      const along = unit(sample(t + .001).map((v, j) => v - before[j]));
      const out = [p[1] * along[2] - p[2] * along[1], p[2] * along[0] - p[0] * along[2], p[0] * along[1] - p[1] * along[0]];
      const leg = (side, s) => unit(p.map((v, j) => v + out[j] * side * s * length + along[j] * s * lean));
      if (flat) {
        if (p[1] >= .02) result.push([leg(-1, 1), p, leg(1, 1)].map(face));
      } else {
        for (const side of [-1, 1]) result.push([.1, .55, 1].map(s => leg(side, s)));
      }
    }
    return result;
  }

  const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const tint = tone => hex(tone.map((v, j) => v * skin[j] / 255));
  const mixTone = (i, s) => tones[i][1].map((v, j) => tones[i - 1][1][j] + (v - tones[i - 1][1][j]) * s);

  // Find the boundary of each lit patch along rays from inside the highlight.
  function region(from) {
    const cx = -.42 * .8, cy = .5 * .8;
    return Array.from({ length: 90 }, (_, i) => {
      const a = angle(i, 90), dx = cos(a), dy = sin(a);
      const lit = q => {
        const x = cx + dx * q, y = cy + dy * q, rr = x * x + y * y;
        return rr <= 1 && light(x, y, sqrt(1 - rr)) >= from;
      };
      let lo = 0;
      for (let k = 1; k <= 60 && lit(k / 60 * 1.9); k++) lo = k / 60 * 1.9;
      let hi = lo + 1.9 / 60;
      for (let k = 0; k < 14; k++) {
        const mid = (lo + hi) / 2;
        if (lit(mid)) lo = mid;
        else hi = mid;
      }
      return [cx + dx * lo, cy + dy * lo];
    });
  }

  // Paths shared by the SVGs and the two layers of the small ball on the field.
  function drawing(tiny) {
    const style = tiny ? small : regular, patches = [], runs = [];
    for (let i = 1; i < tones.length; i++) for (const s of tiny ? [1] : [.25, .5, .75, 1]) {
      patches.push({ points: region(tones[i][0] - blend * (1 - s)), color: tint(mixTone(i, s)) });
    }
    let run = [];
    for (const p of seam.map(face)) {
      if (p[2] > -.02) {
        if (!run.length) runs.push(run);
        run.push(p);
      } else run = [];
    }
    return { base: tint(tones[0][1]), patches, runs, legs: stitches(style, true), style, rimRadius: .985, rimOpacity: .75 };
  }

  return { colors, leather: hex(skin), tones, blend, light, sphere, seam, regular, stitches, drawing };
})();
