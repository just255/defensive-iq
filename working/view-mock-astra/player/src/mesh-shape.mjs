// One flat-shaded geometry of a piece, around its joint. Its corners lie in runs of one color, `runs`: { color, skin, corners }.
// A run with a `skin` lies on a paint map and shows a painted canvas; runs with the same skin lie together and are one group.
import { BufferAttribute, BufferGeometry } from 'three';
import { MAPS } from './gear/maps.mjs';
import { muscleNumber } from './muscles.mjs';

// A face that turns too far from the side a map is drawn for would smear the design along it. Below this share of its true size on
// the map it shows the plain color of its zone instead.
const LEAST_SHARE = { shoe: .45 };
const ALWAYS_PLAIN = ['batting_knuckles'];   // zones on a map that keep a color of their own
const INCH = .0254;

const area = (a, b, c) => { const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]); return Math.hypot(u[1] * (v[2] ?? 0) - (u[2] ?? 0) * v[1], (u[2] ?? 0) * v[0] - u[0] * (v[2] ?? 0), u[0] * v[1] - u[1] * v[0]); };
function smears({ map, uv, points, faces }, n) {
  if (!LEAST_SHARE[map]) return false;
  const [wide, tall] = MAPS[map].inches, [a, b, c] = uv[n].map(([u, v]) => [u * wide * INCH, v * tall * INCH]);
  return area(a, b, c) < LEAST_SHARE[map] * area(...faces[n].slice(0, 3).map(i => points[i]));
}
export const skinName = ({ map, mirror }) => mirror ? map + ' mirrored' : map;

// The faces of a piece by what they show: [{ color, skin, surface, faces: [index] }], those with no skin first.
function runsOf(surfaces) {
  const runs = surfaces.flatMap(surface => {
    const mapped = surface.map && !ALWAYS_PLAIN.includes(surface.color), plain = { color: surface.color, skin: '', surface, faces: [] }, painted = { ...plain, skin: mapped ? skinName(surface) : '', faces: [] };
    surface.faces.forEach((_, n) => (mapped && !smears(surface, n) ? painted : plain).faces.push(n));
    return [plain, painted].filter(({ faces }) => faces.length);
  });
  return runs.sort((a, b) => a.skin.localeCompare(b.skin));
}

export function shapeOf(surfaces, [ox, oy, oz]) {
  const places = [], normals = [], spots = [], muscles = [], runs = [], geometry = new BufferGeometry();
  for (const { color, skin, surface: { points, faces, uv, groups }, faces: own } of runsOf(surfaces)) {
    const start = places.length / 3;
    for (const n of own) for (let i = 1; i < faces[n].length - 1; i++) {
      const corners = [0, i, i + 1], [a, b, c] = corners.map(k => points[faces[n][k]]), muscle = muscleNumber(groups?.[n]);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, size = Math.hypot(x, y, z) || 1;
      for (const p of [a, b, c]) { places.push(p[0] - ox, p[1] - oy, p[2] - oz); normals.push(x / size, y / size, z / size); muscles.push(muscle); }
      for (const k of corners) spots.push(...(skin ? uv[n][k] : [0, 0]));
    }
    runs.push({ color, skin, start, corners: places.length / 3 - start });
  }
  const attribute = (name, numbers, size) => geometry.setAttribute(name, new BufferAttribute(new Float32Array(numbers), size));
  attribute('position', places, 3);
  attribute('normal', normals, 3);
  attribute('color', places.length, 3);
  if (runs.some(({ skin }) => skin)) attribute('uv', spots, 2);
  if (muscles.some(Boolean)) attribute('muscle', muscles, 1);
  const skins = [...new Set(runs.map(({ skin }) => skin))];
  skins.forEach((skin, i) => { const own = runs.filter(run => run.skin === skin); geometry.addGroup(own[0].start, own.reduce((sum, { corners }) => sum + corners, 0), i); });
  return { geometry, runs, skins };
}
