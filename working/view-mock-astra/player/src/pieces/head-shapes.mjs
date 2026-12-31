// Shapes that only the head and what is on it are made with. All others are in shapes.mjs.
import { mirrored, fan, flatRing, panel, panels, sectionLid, openEdges, loopPanels } from './shapes.mjs';
import { onceFor } from '../watched.mjs';

// Close what drape() laid out with walls that go back `depth` into the skin, so no edge of it floats.
export function slab(parts, depth) {
  const faces = parts.map(part => part.map(p => p.map(v => Math.round(v * 1e6) / 1e6)));
  const back = ([x, y, z]) => [x, y, z - depth];
  return [...faces, ...openEdges(solid(faces)).map(([a, b]) => [b, a, back(a), back(b)])];
}

// Stacked sections of a hat, bottom to top. `plan` is its left half seen from above, [across, forward] as shares of the
// width and of the depth in front or behind, with a flat front and back. A level is [height, half-width, front, back, tilt];
// tilt lifts the front of the section and drops its back.
export function sections(plan, levels) {
  return levels.map(([height, width, front, back, tilt = 0]) =>
    flatRing(plan.map(([u, v]) => [width * u, height + tilt * v, v * (v > 0 ? front : back)])));
}

// The walls through a stack of sections, closed by a low dome.
export function dome(rings, crest) {
  return [...rings.slice(1).flatMap((ring, i) => panels(rings[i], ring)), ...fan(rings.at(-1), crest)];
}

// A solid bill or brim that grows out of a hat. `line` runs from the middle outward: where the top leaves the hat, just
// inside its wall, and the edge beside it; the last place, where the two meet, stands alone. `hem` is the height of the
// hat's lower edge at a depth, which the underside comes back to.
export function bill(line, thick, hem) {
  const stations = line.map(([root, tip]) => {
    const below = [root[0], hem(root[2]), root[2]];
    return tip ? [root, tip, [.985 * tip[0], tip[1] - thick, tip[2] - .008], below] : [root, root, below, below];
  });
  const half = stations.slice(1).flatMap((next, i) => next.flatMap((p, k) => {
    const last = stations[i], m = (k + 1) % next.length;
    return solid(panel(last[m], next[m], p, last[k]));
  }));
  return [...half, ...mirrored(half)];
}

// Faces without the ones that have closed to a line, and without repeated corners.
export function solid(faces) {
  return faces.map(face => face.filter((p, i) => p.join() !== face[(i + 1) % face.length].join()))
    .filter(face => face.length > 2);
}

const unit = ([x, y, z]) => { const length = Math.hypot(x, y, z); return [x / length, y / length, z / length]; };
const cross = (u, v) => [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
const dot = (u, v) => u[0]*v[0] + u[1]*v[1] + u[2]*v[2];
const less = (u, v) => [u[0]-v[0], u[1]-v[1], u[2]-v[2]];
const upright = (v, along) => unit(v.map((x, i) => x - dot(v, along) * along[i])); // the part of v square to `along`

// Bars, straps and pads: a convex profile carried along a path, in meters, with mitered corners and closed ends.
// A corner of the profile is [across, out]; `out(p)` points away from the wearer, and across lies on the left of a
// path seen from outside. Returns the walls, one list for each edge of the profile, and the ends.
export function sweep(path, profile, out) {
  const rings = path.map((p, i) => {
    const before = i ? unit(less(p, path[i-1])) : null, after = i < path.length - 1 ? unit(less(path[i+1], p)) : null;
    const along = before && after ? unit(before.map((x, k) => x + after[k])) : before ?? after;
    const n = upright(out(p), along), side = cross(n, along);
    const turn = before && after ? less(after, before) : [0, 0, 0], bent = Math.hypot(...turn) > 1e-6;
    const stretch = bent ? 1 / dot(along, after) - 1 : 0, b = bent ? unit(turn) : turn;
    return profile.map(([s, o]) => {
      const d = side.map((x, k) => s * x + o * n[k]), more = stretch * dot(d, b);
      return p.map((x, k) => x + d[k] + more * b[k]);
    });
  });
  const lid = ring => sectionLid([...ring, ring[0]]);
  return {
    walls: profile.map((_, k) => rings.slice(1).flatMap((ring, i) => {
      const m = (k + 1) % profile.length;
      return panel(rings[i][k], rings[i][m], ring[m], ring[k]);
    })),
    ends: [...lid(rings[0]).map(face => face.slice().reverse()), ...lid(rings.at(-1))],
  };
}

// A plain buckle lying on a strap that runs from a to b: a raised frame, and what shows inside it.
export function buckle(a, b, place, out, along, across, height) {
  const u = unit(less(b, a)), n = upright(out, u), v = cross(n, u);
  const ring = (inset, o) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([i, j]) =>
    a.map((x, k) => x + place * (b[k] - x) + i * (along - inset) * u[k] + j * (across - inset) * v[k] + o * n[k]));
  const [foot, top, inner] = [ring(0, 0), ring(.0008, height), ring(.0045, height - .001)];
  return { frame: [foot.slice().reverse(), ...loopPanels(foot, top), ...loopPanels(top, inner)], inside: [inner] };
}

// The round hats' plan, for sections().
export const HAT_ROUND = [[.4, 1], [.8, .64], [1, .12], [.98, -.42], [.78, -.8], [.4, -1]];

// The face across the middle between two places on his left and the same two on his right.
export function across(low, high) {
  const other = ([x, y, z]) => [-x, y, z];
  return [other(low), low, high, other(high)];
}

// A face as triangles.
export function triangles(faces) {
  return faces.flatMap(face => face.slice(2).map((p, i) => [face[0], face[i + 1], p]));
}

// A ball around each of some triangles and its lowest and highest place, [x, y, z, radius, low, high, x, ...], a hair too large: by them a search
// leaves out a triangle that cannot be what it looks for. Made once for a list, which nobody changes.
const BALL = 6, HAIR = 1e-8;
const ballsOf = tris => onceFor(ballsOf, tris, () => {
  const balls = new Float64Array(BALL*tris.length);
  tris.forEach(([a, b, c], i) => {
    const x = (a[0] + b[0] + c[0])/3, y = (a[1] + b[1] + c[1])/3, z = (a[2] + b[2] + c[2])/3, far = p => (p[0]-x)**2 + (p[1]-y)**2 + (p[2]-z)**2;
    balls.set([x, y, z, Math.sqrt(Math.max(far(a), far(b), far(c)))*1.000001 + HAIR, Math.min(a[1], b[1], c[1]) - HAIR, Math.max(a[1], b[1], c[1]) + HAIR], BALL*i);
  });
  return balls;
});

// The place nearest to p on some triangles, and the way out of the triangle it lies on.
export function nearest(p, tris) {
  let best, least = Infinity;
  const balls = ballsOf(tris), away = i => Math.sqrt((p[0] - balls[BALL*i])**2 + (p[1] - balls[BALL*i + 1])**2 + (p[2] - balls[BALL*i + 2])**2);
  for (let i = 0; i < tris.length; i++) {
    const past = away(i) - balls[BALL*i + 3];
    if (past > 0 && past * past > least) continue;
    const [a, b, c] = tris[i], u = less(b, a), v = less(c, a), n = cross(u, v), square = dot(n, n);
    if (square < 1e-18) continue;
    const w = less(p, a), s = dot(cross(w, v), n) / square, t = dot(cross(u, w), n) / square;
    const spots = s >= 0 && t >= 0 && s + t <= 1 ? [a.map((x, k) => x + s * u[k] + t * v[k])]
      : [[a, b], [b, c], [c, a]].map(([q, r]) => {
        const e = less(r, q), share = Math.min(1, Math.max(0, dot(less(p, q), e) / dot(e, e)));
        return q.map((x, k) => x + share * e[k]);
      });
    for (const spot of spots) {
      const d = less(p, spot), far = dot(d, d);
      if (far < least) { least = far; best = { point: spot, out: unit(n) }; }
    }
  }
  return best;
}

// How far along a ray from `o` along `d` a triangle lies; 0 if the ray misses it. Written out, since it is asked so often.
function strike(o, d, [a, b, c]) {
  const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2], vx = c[0]-a[0], vy = c[1]-a[1], vz = c[2]-a[2];
  const hx = d[1]*vz - d[2]*vy, hy = d[2]*vx - d[0]*vz, hz = d[0]*vy - d[1]*vx, det = ux*hx + uy*hy + uz*hz;
  if (Math.abs(det) < 1e-15) return 0;
  const sx = o[0]-a[0], sy = o[1]-a[1], sz = o[2]-a[2], i = (sx*hx + sy*hy + sz*hz) / det;
  if (i < -1e-9 || i > 1 + 1e-9) return 0;
  const qx = sy*uz - sz*uy, qy = sz*ux - sx*uz, qz = sx*uy - sy*ux, j = (d[0]*qx + d[1]*qy + d[2]*qz) / det;
  return j < -1e-9 || i + j > 1 + 1e-9 ? 0 : (vx*qx + vy*qy + vz*qz) / det;
}

// The last of some triangles that such a ray meets, and how far along it that is; 0 and none if it meets none.
function lastStrike([x, y, z], [dx, dy, dz], tris) {
  const balls = ballsOf(tris), whole = dx*dx + dy*dy + dz*dz, length = Math.sqrt(whole), from = [x, y, z], way = [dx, dy, dz];
  let far = 0, last;
  for (let i = 0, k = 0; i < tris.length; i++, k += BALL) {
    if (dy <= 0 && balls[k + 4] > y || dy >= 0 && balls[k + 5] < y) continue;   // all of it over or under the ray
    const wx = balls[k] - x, wy = balls[k + 1] - y, wz = balls[k + 2] - z, radius = balls[k + 3], along = wx*dx + wy*dy + wz*dz;
    if (along + radius*length <= far*whole || wx*wx + wy*wy + wz*wz - along*along/whole > radius*radius) continue;   // nearer than the last, or beside the ray
    const d = strike(from, way, tris[i]);
    if (d > far) { far = d; last = tris[i]; }
  }
  return { far, last };
}

// For rays that go out from an upright axis through [0, z], level from below the height `top` and rising from there above it: the triangles, in
// their own order, that such a ray through a place can meet.
const SECTORS = 48, BAND = .01;   // of the way around, and meters of height
export function aroundAxis(tris, z, top) {
  const balls = ballsOf(tris), share = 2*Math.PI/SECTORS, cells = new Map();
  const around = turn => (Math.floor(turn/share) + 2*SECTORS) % SECTORS, bandOf = y => Math.floor(Math.min(y, top)/BAND);
  tris.forEach((tri, i) => {
    const [x, , depth, radius, low, high] = balls.subarray(BALL*i, BALL*(i + 1)), forward = depth - z, off = Math.hypot(x, forward);
    const half = radius < off ? Math.asin(radius/off) + HAIR : Math.PI, turn = Math.atan2(x, forward), first = Math.floor((turn - half)/share);
    const sectors = Math.min(SECTORS, Math.floor((turn + half)/share) - first + 1);
    for (let band = bandOf(low); band <= bandOf(high); band++) for (let k = 0; k < sectors; k++) {
      const cell = SECTORS*band + (first + k + 2*SECTORS) % SECTORS;
      if (cells.has(cell)) cells.get(cell).push(tri); else cells.set(cell, [tri]);
    }
  });
  return ([x, y, depth]) => cells.get(SECTORS*bandOf(y) + around(Math.atan2(x, depth - z))) ?? [];
}

// How far out a ray from `from` along `way` leaves some triangles for the last time; 0 if it meets none.
export function reach(from, way, tris) {
  return lastStrike(from, way, tris).far;
}

// The last triangle such a ray goes through: how far out, and the share of the way that goes along the triangle's outer side.
export function lastHit(from, way, tris) {
  const { far, last } = lastStrike(from, way, tris);
  return { far, get facing() { return last ? dot(unit(cross(less(last[1], last[0]), less(last[2], last[0]))), way) : 0; } };
}

// A smooth map of space that takes each place of `from` to the one of `to` with the same number, and what lies
// between them along: a sum of distances to those places and a straight part.
export function warp(from, to) {
  const n = from.length, size = n + 4, away = (p, q) => Math.hypot(...less(p, q));
  const rows = Array.from({ length: size }, (_, i) => i < n
    ? [...from.map(q => away(from[i], q)), 1, ...from[i], ...less(to[i], from[i])]
    : [...from.map(q => i === n ? 1 : q[i - n - 1]), 0, 0, 0, 0, 0, 0, 0]);
  for (let i = 0; i < size; i++) { // elimination, column by column
    let top = i;
    for (let r = i + 1; r < size; r++) if (Math.abs(rows[r][i]) > Math.abs(rows[top][i])) top = r;
    [rows[i], rows[top]] = [rows[top], rows[i]];
    for (let r = 0; r < size; r++) if (r !== i && rows[r][i]) {
      const f = rows[r][i] / rows[i][i];
      for (let k = i; k < size + 3; k++) rows[r][k] -= f * rows[i][k];
    }
  }
  const share = rows.map((row, i) => row.slice(size).map(v => v / row[i]));
  return p => {
    const by = [...from.map(q => away(p, q)), 1, ...p];
    return p.map((v, k) => v + by.reduce((sum, d, i) => sum + d * share[i][k], 0));
  };
}

// Move the corners of a cover out from `center` until it clears the skin under it by `room`. `cover` and `skin` are
// triangles; each part of the skin seen from the center through a triangle of the cover is checked at its corners, where
// it is nearest. Corners named in `held` stay. Returns where each corner, named by its coordinates, goes.
export function clearOf(cover, skin, center, room, held = new Set(), rounds = 60) {
  const at = new Map(cover.flat().map(p => [p.join(), less(p, center)])), keys = cover.map(face => face.map(p => p.join()));
  const under = skin.map(face => face.map(p => less(p, center))), balls = ballsOf(under);
  let moved = new Set(at.keys()); // only the triangles with a corner that has moved are looked at again
  for (let round = 0; round < rounds && moved.size; round++) {
    const before = moved;
    moved = new Set();
    for (const names of keys) {
      if (!names.some(name => before.has(name) || moved.has(name))) continue;
      const [a, b, c] = names.map(name => at.get(name)), n = cross(less(b, a), less(c, a)), size = Math.hypot(...n);
      if (size < 1e-12 || dot(n, a) <= 0) continue;
      const out = n.map(v => v / size), level = dot(out, a), walls = [[a, b], [b, c], [c, a]].map(([p, q]) => cross(p, q));
      const [ab, bc, ca] = walls, [lab, lbc, lca] = walls.map(wall => Math.hypot(...wall)), to = (v, k) => v[0]*balls[k] + v[1]*balls[k + 1] + v[2]*balls[k + 2];
      let most = 0, spot;
      for (let i = 0; i < under.length; i++) {
        const k = BALL*i, radius = balls[k + 3];
        if (to(out, k) + radius + room <= level || to(ab, k) + radius*lab < 0 || to(bc, k) + radius*lbc < 0 || to(ca, k) + radius*lca < 0) continue;
        let part = under[i];
        if (part.every(p => dot(out, p) + room <= level) || walls.some(wall => part.every(p => dot(wall, p) < 0))) continue;
        for (const wall of walls) part = cutBy(part, wall);
        for (const p of part) { const over = dot(out, p) + room - level; if (over > most) { most = over; spot = p; } }
      }
      if (most < 1e-5) continue;
      // The shares of the three corners in that spot; a corner moves the more, the nearer it is.
      const hit = spot.map(v => v * level / dot(out, spot)), whole = dot(n, n);
      const shares = [[b, c], [c, a], [a, b]].map(([p, q], i) => held.has(names[i]) ? 0 : Math.max(0, dot(cross(less(q, p), less(hit, p)), n) / whole));
      const sum = Math.max(.1, shares.reduce((s, v) => s + v * v, 0));
      names.forEach((name, i) => {
        if (!shares[i]) return;
        moved.add(name);
        const p = at.get(name), far = Math.hypot(...p), slope = Math.max(.35, dot(out, p) / far);
        at.set(name, p.map(v => v * (1 + most * shares[i] / sum / slope / far)));
      });
    }
  }
  return p => at.get(p.join()).map((v, k) => v + center[k]);
}

const cutBy = (face, wall) => face.flatMap((p, i) => {
  const q = face[(i + 1) % face.length], s = dot(wall, p), t = dot(wall, q), kept = s >= 0 ? [p] : [];
  if (s * t < 0) kept.push(p.map((v, k) => v + (q[k] - v) * s / (s - t)));
  return kept;
});
