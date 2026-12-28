import { BAT_JOINT, held } from './bat_hold.mjs';
import { mappedSurface } from './shapes.mjs';

// The two bats about their own axis. Each zone lists where its rings go, [inches from the knob, diameter], and starts at the last ring
// of the zone before it. The numbers are read off a smooth curve through the sizes of real bats, at places where
// straight facets stay within .02 in of it.
const LENGTH = 33.6, INCH = .0254, SIDES = 12;
const GRIP = [
  ['bat_knob', [[.02,1.125],[.45,1.902],[.6,2],[1.15,1.545],[1.8,1.254]]],
  ['bat_handle', [[3,1.06],[4.6,.956],[8.6,.95],[14,1.11]]],
  ['bat_ring', [[14.5,1.134]]],
];
const BATS = {
  bat_normal: [...GRIP,
    ['bat_barrel', [[16.25,1.262],[24,2.248],[25.25,2.342],[28.25,2.459],[32.5,2.51],[33,2.441]]],
    ['bat_end', [[33.25,2.339],[33.4,2.139],[LENGTH,1.2]]]],
  bat_torpedo: [...GRIP,
    ['bat_barrel', [[16.75,1.313],[20.5,1.793],[23.75,2.385],[26.25,2.523],[32.5,2.385],[33,2.318]]],
    ['bat_end', [[33.25,2.219],[33.4,2.02],[LENGTH,1.1]]]],
};
// The knob's end is a very low crown rather than a disk: its middle, as far out as the .02 in allows.
const KNOB_CROWN = [-.02,0];
// The hollow in the tip: a ring on its wall, and the middle of its floor.
const CUP = [[33.38,.76],[33.28,0]];

// Rings are turned a quarter of a side, one this way and the next that way, so the facets interlock and every ring shows the same share
// of its width from the front. That share is short of the full width; standing the corners out by it puts the outline on the curve.
const TURN = .25, STAND_OUT = 1/Math.cos(2*Math.PI*TURN/SIDES);

// The corners of a ring once around from the map's seam and back to it, so there is one more than it has sides. Both turns of the first
// corner count as the seam: it runs along edges, and no facet has to be cut.
function ring([along, diameter], place, u = place ? along/LENGTH : 0) {
  return Array.from({ length: SIDES+1 }, (_, i) => {
    const turned = (i % SIDES + (place % 2 ? TURN : -TURN))/SIDES;
    return { at: around(turned, along, diameter), uv: [u, i % SIDES ? turned : i/SIDES] };
  });
}

// Seen from outside with the tip to the right, v runs up; v .5 looks toward +z.
function around(v, along, diameter) {
  const angle = 2*Math.PI*(v-.5), r = STAND_OUT*diameter/2;
  return [-r*Math.sin(angle), along, r*Math.cos(angle)];
}

function facets(low, high, place) {
  return low.slice(1).flatMap((b, i) => {
    const a = low[i], c = high[i+1], d = high[i];
    return place % 2 ? [[a,c,b],[a,d,c]] : [[a,d,b],[d,c,b]];
  });
}

// Close a ring with a fan around one point, which has a v of its own for every facet.
function lid(rim, [along], u) {
  return rim.slice(1).map((b, i) => [rim[i], b, { at: [0,along,0], uv: [u, (rim[i].uv[1]+b.uv[1])/2] }]);
}

// The bat for the game: its axis along +y from the knob's end at the origin to the tip, meters, v .5 of the map toward +z.
export function bar(name) {
  let place = 0, last;
  const surfaces = BATS[name].map(([zone, stations]) => {
    const corners = [];
    for (const station of stations) {
      const next = ring(station, place);
      corners.push(...(last ? facets(last, next, place-1) : lid(next, KNOB_CROWN, 0)));
      last = next;
      place++;
    }
    return [zone, corners];
  });
  // The hollow continues the end past u 1, where the map has no more to show.
  const wall = ring(CUP[0], place, 1);
  surfaces.at(-1)[1].push(...facets(last, wall, place-1), ...lid(wall, CUP[1], 1).map(face => face.reverse()));
  return surfaces.map(([zone, corners]) => mappedSurface(zone, 'bat', corners, [INCH,INCH,INCH], [0,0,0]));
}

// How far the handle reaches from its axis at a distance from the knob, both in meters: what the fingers close on.
const handle = GRIP.flatMap(([, stations]) => stations.map(([along, diameter]) => [along*INCH, STAND_OUT*diameter/2*INCH]));
export function handleRadius(along) {
  let i = 1;
  while (i < handle.length-1 && handle[i][0] < along) i++;
  const low = handle[i-1], high = handle[i], a = low[0], r = low[1];
  return r + (high[1]-r)*(along-a)/(high[0]-a);
}

export const bats = Object.keys(BATS).map(name => ({
  name, joint: BAT_JOINT, group: 'option', slot: 'bat',
  build(body, joints) {
    const place = held(body, joints);
    return bar(name).map(surface => ({ ...surface, points: surface.points.map(place) }));
  },
}));
