import { grown, growth, groupAt, joint, lift, tagged } from './muscles.mjs';

// Sections follow the same direction. The first runs along the lower edge
// of a patch, with its visible side on the left as the surface rises.
export function strip(lower, upper) {
  return lower.slice(1).flatMap((_, i) => [
    [lower[i], lower[i + 1], upper[i + 1]],
    [lower[i], upper[i + 1], upper[i]],
  ]);
}

// Two neighboring columns, each from the bottom up, whose corners need not match in number or height.
export function zip(a, b) {
  const faces = [], part = (column, p) => (p[1]-column[0][1])/(column.at(-1)[1]-column[0][1]);
  for (let i = 0, j = 0; i < a.length-1 || j < b.length-1;) {
    const left = j === b.length-1 || (i < a.length-1 && part(a,a[i+1]) < part(b,b[j+1])-1e-9);
    faces.push(left ? [a[i],b[j],a[i+1]] : [a[i],b[j],b[j+1]]);
    left ? i++ : j++;
  }
  return faces;
}

// A net of planes over rows of corners from the bottom up. Each plane is split along its rising diagonal or, where `falls` says
// so, along the other: falls[row][column].
export function net(rows, falls = []) {
  return rows.slice(1).flatMap((up, r) => up.slice(1).flatMap((c, i) => {
    const a = rows[r][i], b = rows[r][i+1], d = up[i];
    return falls[r]?.[i] ? [[a,b,d],[b,c,d]] : [[a,b,c],[a,c,d]];
  }));
}

// Several lower corners can meet one upper landmark, for example around an ear.
export function gatheredStrip(lower, upper, anchors) {
  return lower.slice(1).flatMap((p, i) => {
    const a = upper[anchors[i]], b = upper[anchors[i + 1]];
    return a === b ? [[lower[i], p, a]] : strip([lower[i], p], [a, b]);
  });
}

export function mirrored(polygons) {
  return polygons.map(face => tagged([face.map(([x, y, z]) => [-x, y, z]).reverse()], face.group)[0]);
}

// Continue a front-to-back section around the other side, closing the ring.
// Both ends of the section lie on the sagittal plane.
export function ringFromHalf(half) {
  return [...half, ...half.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z]), half[0]];
}

export function fan(rim, center) {
  return rim.slice(1).map((p, i) => [rim[i], p, center]);
}

// A section with a flat front and back. Its positive-x half runs front to back. A corner on the centerline has no twin.
export function flatRing(half) {
  return [...half, ...half.filter(([x]) => x !== 0).map(([x, y, z]) => [-x, y, z]).reverse(), half[0]];
}

// The two ends of each crosswise panel have matching heights and depths.
export function flatLid(half) {
  const other = half.map(([x, y, z]) => [-x, y, z]);
  const lid = half.slice(1).map((p, i) => [half[i], p, other[i + 1], other[i]]);
  if (half.at(-1)[0] !== 0) return lid;
  // A section ending in a furrow: its last panels meet at the furrow instead of bridging it.
  const n = half.length - 1, a = half[n-2], b = half[n-1], c = half[n];
  return [...lid.slice(0, -2), [a,b,c], [a,c,other[n-2]], [other[n-2],c,other[n-1]]];
}

// Keep a flat panel whole. For a turning panel use the shorter diagonal.
export function panel(a, b, c, d) {
  const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]);
  const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  if (Math.abs(n.reduce((s, x, i) => s + x*(d[i]-a[i]), 0)) < 1e-12) return [[a,b,c,d]];
  const distance2 = (p, q) => p.reduce((s, x, i) => s + (x-q[i])**2, 0);
  return distance2(a,c) < distance2(b,d) ? [[a,b,c],[a,c,d]] : [[a,b,d],[b,c,d]];
}

export function panels(lower, upper) {
  return lower.slice(1).flatMap((p, i) => panel(lower[i], p, upper[i+1], upper[i]));
}

// A wall of rings from the bottom up like tube(), each plane marked with the group that lies at its place on the limb. A ring's
// corners stand at `turns` degrees; `along` tells a height's place.
export function muscled(rings, limb, turns, along) {
  return rings.slice(1).flatMap((up, r) => up.slice(1).flatMap((c, i) => {
    const a = rings[r][i], b = rings[r][i+1], d = up[i], middle = turns[i] + ((turns[i+1]-turns[i])%360+360)%360/2;
    return tagged(panel(a,b,c,d),groupAt(limb,along((a[1]+b[1]+c[1]+d[1])/4),middle));
  }));
}

export function lerp(a, b, f) {
  return a.map((v, i) => v + f*(b[i]-v));
}

// The trunk from the belt to the shelf of the chest: height in torsos above the hip, half width, front, back, how far out
// the front corner, the bevel, the back bevel and the back corner stand.
// The sides taper from the chest to the waist, narrowest just above the belt, and the ribs' planes turn in with them.
export const SEAM = .44, BELT = [.165,.222];
const TRUNK = [
  [BELT[0], .1469, .110, .100, [.36,.76,.76,.38]],
  [BELT[1], .1440, .108, .097, [.36,.76,.76,.38]],
  [.250, .1478, .115, .103, [.34,.75,.76,.38]],
  [.335, .1470, .114, .096, [.32,.74,.76,.37]],
  [SEAM, .1580, .123, .111, [.36,.76,.78,.38]],
  [.590, .1780, .136, .138, [.43,.79,.80,.38]],
  [.700, .1830, .153, .151, [.49,.82,.81,.36]],
];
// The degrees at which the corners of a rounded() section stand, front to back.
export const TRUNK_AROUND = [30,41,52,64,76,106,129,156];

// Half a section front to back: front corner, bevel, two flank corners, back bevel, back corner. From the hip's height.
function trunkSection(body, [h, width, front, back, [f1,f2,b2,b1]]) {
  const x = width*growth(body,'torso','side',h), zf = front*growth(body,'torso','front',h), zb = -back*growth(body,'torso','back',h), lat = growth(body,'torso','flare',h);
  return [[f1*x,zf],[f2*x,.75*zf],[x,.30*zf],[.985*x*lat,.34*zb],[b2*x*lat,.80*zb],[b1*x*lat,zb]].map(([px,z]) => [px,h*body.torso,z]);
}

// How wide the neck and the collar around it are, seen from the front, so that they stay within the jaw: narrower still under a narrow one.
const SLENDER = .82, WITH_JAW = .6;
export const slenderness = body => body.neckToHead*SLENDER*(1+WITH_JAW*Math.min(0,body.jawGirth-1));

const SLEEVE_ROOM = .12;
// The jersey above the shelf: two more sections, `slope` and `upper`, whose flanks stand inside the sleeve; `tip`, the end of
// the shoulder, front and back; `end`, where it closes inside the sleeve; `yoke`, where the back rolls over toward the nape; and `ridge`, the shoulder's top beside the
// collar, front and back, for what is worn over it.
export function shoulders(body) {
  const t = body.torso, s = body.shoulderWidth/2, cap = lift(body,'cap'), y = t - body.shoulderDrop + cap;
  const w = growth(body,'torso','side',.8), wide = growth(body,'torso','shoulder',.8), tip = lift(body,'tip'), nape = lift(body,'yoke');
  const f = h => growth(body,'torso','front',h), b = h => growth(body,'torso','back',h), flare = growth(body,'torso','flare',.78);
  // The shirt's end stays inside a sleeve that has become thinner by more than the room it has there.
  const lean = direction => Math.min(1,growth(body,'upperArm',direction,.2)+SLEEVE_ROOM);
  const inset = s - .2025, collar = grown(body,'neck',[.5*slenderness(body)*body.headWidth,0,-.02],.8)[0];
  return {
    slope: [[.084*w,.780*t,.139*f(.78)],[.143*w,.780*t,.107*f(.78)],[.170*wide+.6*inset,.780*t,.052],
      [(.170*wide+.6*inset)*flare,.780*t,-.066],[.141*w*flare,.780*t,-.126*b(.78)],[.058*w*flare,.780*t,-.151*b(.78)]],
    upper: [[.070*w,.865*t,.113*f(.865)],[.130*wide+.5*inset,.865*t,.088*f(.865)],[s-.044,.865*t,.062*lean('front')],
      [s-.044,.865*t,-.080*lean('back')],[.130*wide+.5*inset,.865*t,-.117*b(.865)],[.056*w,.865*t,-.142*b(.865)]],
    tip: [[s-.036,y+.004+tip,.022],[s-.036,y+.007+tip,-.030]],
    end: [s-.006,y-.036-cap,-.006],
    yoke: [[.112*wide+.5*inset-.5*(1-slenderness(body))*body.headWidth,.970*t+nape,-.100*b(.97)],[.050*w,.985*t+nape,-.114*b(.97)]],
    ridge: [[collar+.28*(s-collar),1.005*t+tip,.050*(1+.6*(f(.865)-1))],[collar+.22*(s-collar),1.045*t+nape,-.066*b(.97)]],
  };
}

// The trunk's surface at any height from the belt to the upper chest, on the straight lines between its sections.
export function trunk(body, h) {
  const levels = [...TRUNK.map(row => [row[0], () => trunkSection(body, row)]), [.78, () => shoulders(body).slope], [.865, () => shoulders(body).upper]];
  const i = Math.max(1, Math.min(levels.length-1, levels.findIndex(([y]) => y >= h)));
  const [[a,low],[c,high]] = [levels[i-1], levels[i]], upper = high();
  return low().map((p, k) => lerp(p, upper[k], (h-a)/(c-a)));
}

// How far the shirt stands out between the corners of the trunk's section, so that it turns from front to side in even steps.
const ROUND = [[0,1,.5,.0045,.0065],[1,2,.5,.0060,.0040]];
// A section of the trunk with a corner more between front and bevel and between bevel and flank.
export function rounded(half) {
  const [fore,aft] = ROUND.map(([i,j,f,x,z]) => { const p = lerp(half[i],half[j],f); return [p[0]+x,p[1],p[2]+z]; });
  return [half[0],fore,half[1],aft,...half.slice(2)];
}

// The wall between rounded() sections of the trunk, all around, each plane marked with its group. `t` is the torso's height.
export function girdle(rings, t) {
  const across = ([x,y,z]) => [-x,y,z];
  return rings.slice(1).flatMap((up, r) => {
    const low = rings[r], at = degrees => groupAt('torso',(low[0][1]+up[0][1])/2/t,degrees), a = low.at(-1), b = up.at(-1);
    const side = up.slice(1).flatMap((c, i) => tagged(panel(low[i],low[i+1],c,up[i]),at((TRUNK_AROUND[i]+TRUNK_AROUND[i+1])/2)));
    return [...side, ...mirrored(side), ...tagged(panel(across(low[0]),low[0],up[0],across(up[0])),at(0)), ...tagged(panel(a,across(a),across(b),b),at(180))];
  });
}

export function swell(half, k) {
  return half.map(([x,y,z]) => [k*x,y,k*z]);
}

export function headScale(body) {
  return [body.headWidth / 2, body.headHeight, body.headDepth];
}

// A limb's section: ten corners on an ellipse, from the outer front corner around the back. Its four quarters differ, and flats,
// not corners, face front, back and side. `outer` and `inner` are its two ends across the limb, [x, y], so it can tilt.
const TURNS = [16,50,82,118,158].map(deg => [Math.sin(deg*Math.PI/180)/Math.sin(82*Math.PI/180), Math.cos(deg*Math.PI/180)]);
const DEGREES = [16,50,82,118,158];
export const AROUND = [...DEGREES,...DEGREES.map(d => 360-d).reverse(),376];
const FORE = TURNS[0][1], AFT = -TURNS[4][1];
export function limbRing(outer, inner, front, back) {
  const place = side => ([u,v]) => {
    const f = .5 + .5*side*u;
    return [inner[0]+f*(outer[0]-inner[0]), inner[1]+f*(outer[1]-inner[1]), v > 0 ? v/FORE*front : v/AFT*back];
  };
  const ring = [...TURNS.map(place(1)), ...TURNS.map(place(-1)).reverse()];
  return [...ring, ring[0]];
}

// A wall of rings from the bottom up, and a lid for either end.
export function tube(rings) {
  return rings.slice(1).flatMap((ring, i) => panels(rings[i], ring));
}
export function floor(ring) {
  return sectionLid(ring).map(face => face.reverse());
}

// A joint's size, the same for the two parts that meet there.
export const elbowGirth = body => joint(body,'elbow'), kneeGirth = body => joint(body,'knee'), ankleGirth = body => joint(body,'ankle');
export const wristGirth = body => joint(body,'wrist');

// The outline both halves of a limb share at their joint. Each runs on past it as a ball inside the other. Only the two front
// corners of the knee stand out: the kneecap, whose planes run up into the thigh and down into the shin.
export function kneeRing(body) {
  const k = kneeGirth(body);
  return limbRing([.062*k,0], [-.058*k,0], .081*k, .056*k)
    .map(([x,y,z],i) => i % 9 && i < 10 ? [x,y,z] : [.002*k+1.25*(x-.002*k),y,z+.004*k]);
}
export function elbowRing(body) {
  const g = elbowGirth(body);
  return limbRing([.0475*g,0], [-.0470*g,0], .046*g, .056*g);
}
export function ball(ring, rise, k = .74) {
  return ring.map(([x,y,z]) => [k*x, y+rise, k*z]);
}

// A joint's round end: from the shared outline past it to a point, upward or downward.
export function knob(ring, rise) {
  const inner = ball(ring, rise), point = [0,ring[0][1]+1.45*rise,0];
  return rise > 0 ? [...panels(ring, inner), ...fan(inner, point)] : [...panels(inner, ring), ...fan(inner, point).map(f => f.reverse())];
}

// The trouser leg from the knee to inside the seat, in the left hip's frame. SEAT is the slanted outline it shares with the
// pelvis: high over the hip bone, low at the crotch, lowest under the buttock.
export const SEAT = 7;
export function trouserRings(body) {
  const length = body.thigh;
  const ring = ([height, low = height], outer, inner, front, back) => limbRing([outer,height*length], [-inner,low*length], front, back);
  // High up the leg is fuller inside in front: that corner comes forward and in, so the pants can stay upright down to the crotch.
  const full = (r, share) => r.map((p,i) => i === 8 ? [lerp(p,r[7],share)[0],lerp(p,r[7],share)[1],lerp(p,r[9],share)[2]] : p);
  const seat = full(ring([-.075,-.250], .056, .094, .122, .113), .5), rear = Math.min(...seat.map(p => p[2]));
  const above = ring([-.900], .065, .065, .086, .072), lower = ring([-.660], .070, .086, .109, .106), upper = full(ring([-.370], .071, .100, .126, .119), .25);
  // Halfway between, the leg at 1 runs straight; the rings are there for the bellies to swell in a curve.
  const halfway = (a, b, f) => a.map((p,i) => lerp(p,b[i],f));
  const hem = seat.map(([x,y,z]) => [x,y-(z < 0 ? .062*length*z/rear : 0),z]);
  const rings = [above, halfway(above,lower,.5), lower, halfway(lower,upper,.5), upper, halfway(upper,hem,.5), hem, ring([.050], .034, .050, .056, .056)];
  return [kneeRing(body).map(([x,y,z]) => [x,y-length,z]), ...rings.map(r => apart(body,r.map(p => grown(body,'thigh',p,-p[1]/length))))];
}
// The legs all but touch at the top. What a thick one cannot grow inward goes partly outward, the rest into its depth.
function apart(body, ring) {
  const inmost = Math.min(...ring.map(p => p[0])), outmost = Math.max(...ring.map(p => p[0])), limit = .005-body.hipWidth/2, over = limit-inmost;
  if (over <= 0) return ring;
  const middle = (inmost+outmost)/2;
  return ring.map(([x,y,z]) => [x < middle ? middle+(x-middle)*(limit-middle)/(inmost-middle) : x+.25*over*(x-middle)/(outmost-middle), y, z*(1+.5*over)]);
}

// The hand's and gloves' own section, with eight corners: broad planes front and rear, narrower flanks.
export function legRing(x, y, width, front, back) {
  return [[.44,1],[1,.44],[1,-.36],[.58,-1],[-.48,-1],[-1,-.47],[-1,.35],[-.42,1],[.44,1]]
    .map(([u,v]) => [x + u*width, y, v*(v > 0 ? front : back)]);
}

export function wristRing(body) {
  const g = wristGirth(body);
  return legRing(.005*g, 0, .021*g, .030*g, .028*g);
}

export function legPiece(name, joint, side, model) {
  return sidedPiece(name, joint, side, 'pants', model);
}

export function sidedPiece(name, joint, side, slot, model) {
  return {
    name: name+'.'+side, joint: joint+'.'+side, group: 'both', slot,
    build(body, joints) {
      const origin = joints.at[joint+'.'+side];
      return model(body).map(([color, polygons]) =>
        surface(color, side === 'L' ? polygons : mirrored(polygons), [1,1,1], origin));
    },
  };
}

// Close a convex cross-section with strips across its width.
export function sectionLid(ring) {
  const faces = [];
  let a = 0, b = ring.length - 2;
  while (b - a >= 3) {
    faces.push(...panel(ring[a], ring[a+1], ring[b-1], ring[b]));
    a++;
    b--;
  }
  if (b - a === 2) faces.push([ring[a], ring[a+1], ring[b]]);
  return faces;
}

// Weld shared landmarks, including vertices on a mirrored centerline.
export function surface(color, polygons, scale, origin) {
  const index = new Map(), points = [], faces = [], groups = [];
  for (const polygon of polygons) {
    const face = polygon.map(point => {
      const key = point.join(',');
      if (!index.has(key)) {
        index.set(key, points.length);
        points.push(point.map((v, i) => origin[i] + v * scale[i]));
      }
      return index.get(key);
    });
    faces.push(face);
    groups.push(polygon.group ?? null);
  }
  // `groups` names the muscle group of each face, where a piece has any.
  return { color, points, faces, ...(groups.some(g => g) && { groups }) };
}

// The edges of an oriented patch that only one face has, in that face's direction.
export function openEdges(faces) {
  const boundary = new Map();
  for (const face of faces) {
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      if (!boundary.delete([b,a].join('|'))) boundary.set([a,b].join('|'), [a,b]);
    });
  }
  return [...boundary.values()];
}

// Give an oriented patch a second skin and close every exposed edge.
export function backedPatch(faces, inset) {
  const inside = faces.map(face => face.map(inset).reverse());
  for (const [a,b] of openEdges(faces)) inside.push(...panel(b,a,inset(a),inset(b)));
  return inside;
}

// The direction in which each corner of a patch, named by its coordinates, stands off: the sum of its faces' normals.
export function cornerNormals(faces) {
  const normals = new Map();
  for (const face of faces) {
    const [a,b,c] = face, u = b.map((v,i)=>v-a[i]), v = c.map((w,i)=>w-a[i]);
    const n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length = Math.hypot(...n);
    for (const p of face) {
      const key = p.join(','), sum = normals.get(key) ?? [0,0,0];
      normals.set(key,sum.map((s,i)=>s+n[i]/length));
    }
  }
  return normals;
}

// Offset an open faceted surface along its corner normals, including turned-under edges.
export function paddedSurface(faces, depth) {
  const normals = cornerNormals(faces);
  return [...faces,...backedPatch(faces,p=>{
    const n = normals.get(p.join(',')), length = Math.hypot(...n);
    return p.map((value,i)=>value-depth*n[i]/length);
  })];
}

// Link corresponding vertices around two closed contours.
export function loopPanels(a, b) {
  return panels([...a, a[0]], [...b, b[0]]);
}

// Cut a flat outline, drawn from the front in x and y, along the edges of the planes behind it, and lay each part on
// its plane, `lift` toward +z. Planes are convex and counterclockwise from the front; the outline is convex.
export function drape(outline, planes, lift) {
  const parts = [];
  for (const plane of planes) {
    let part = outline;
    for (let i = 0; i < plane.length && part.length; i++) part = cut(part, plane[i], plane[(i + 1) % plane.length]);
    if (part.length < 3) continue;
    const [a, b, c] = plane;
    const det = (b[0]-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(b[1]-a[1]);
    parts.push(part.map(([x, y]) => {
      const s = ((x-a[0])*(c[1]-a[1]) - (c[0]-a[0])*(y-a[1])) / det;
      const t = ((b[0]-a[0])*(y-a[1]) - (x-a[0])*(b[1]-a[1])) / det;
      return [x, y, a[2] + s*(b[2]-a[2]) + t*(c[2]-a[2]) + lift];
    }));
  }
  return parts;
}

// The part of a convex outline on the left of the line from a to b.
export function cut(outline, a, b) {
  const side = p => (b[0]-a[0])*(p[1]-a[1]) - (b[1]-a[1])*(p[0]-a[0]);
  return outline.flatMap((p, i) => {
    const q = outline[(i + 1) % outline.length], s = side(p), t = side(q);
    const kept = s >= -1e-9 ? [p] : [];
    if ((s > 1e-9 && t < -1e-9) || (s < -1e-9 && t > 1e-9)) kept.push([0, 1].map(k => p[k] + (q[k]-p[k]) * s / (s-t)));
    return kept;
  });
}

// An open run around the front or the back of a mirrored outline, from its positive-x half, front to back.
export function mirrorPoint([x, y, z]) {
  return [-x, y, z];
}
export function aroundFront(half) {
  return [...half.map(mirrorPoint).reverse(), ...half];
}
export function aroundBack(half) {
  return [...half, ...half.map(mirrorPoint).reverse()];
}

// One side's faces and their twins.
export function bothSides(faces) {
  return [...faces, ...mirrored(faces)];
}

// Like gatheredStrip, turning each panel along its shorter diagonal.
export function gatheredPanels(lower, upper, anchors) {
  return lower.slice(1).flatMap((p, i) => {
    const a = upper[anchors[i]], b = upper[anchors[i + 1]];
    return a === b ? [[lower[i], p, a]] : panel(lower[i], p, b, a);
  });
}

// A closed block along a run of matching four-cornered sections: [front low, front high, back high, back low].
export function bar(sections) {
  const wall = sections.slice(1).flatMap((s, i) => panels([...s, s[0]], [...sections[i], sections[i][0]]));
  return [...wall, ...panel(...sections[0]), ...panel(...sections.at(-1)).map(f => f.reverse())];
}

// ---- Handwear: the frame, the padded tubes and the leather straps that gloves and mitts share. ----

// A glove is modeled as you look into its palm with the fingers up: x toward the little finger, y toward the fingertips
// and z out of the pocket, meters from the wrist of a body with a .185 m hand. This hangs it on a hand. `cant` turns the
// pocket out from the thigh, `lean` swings the fingers away from it, and `size` corrects its length and width to the real size;
// the depth follows the girth of the hand inside.
export function handwear(body, joints, side, { cant, lean, size = 1 }, materials) {
  const girth = wristGirth(body), reach = body.hand/.185;
  const wide = size*(.60*reach + .25*body.handGirth + .15*girth), long = size*reach, deep = .7*body.handGirth + .3*girth;
  const [c,s,cl,sl] = [Math.cos(cant), Math.sin(cant), Math.cos(lean), Math.sin(lean)];
  const place = ([x,y,z]) => {
    const u = x*wide*cl - y*long*sl, v = y*long*cl + x*wide*sl, w = z*deep;
    return [w*s - u*c, -v, u*s + w*c];
  };
  return Object.entries(materials).map(([color, faces]) => {
    const hung = faces.map(face => face.map(place));
    return surface(color, side === 'R' ? mirrored(hung) : hung, [1,1,1], joints.at['wrist.'+side]);
  });
}

// Turn a patch over.
export function turned(faces) {
  return faces.map(face => face.slice().reverse());
}

// Eight corners around `center` of a squared tube that runs along `axis`: front left, front right, right side front and
// back, back right, back left, left side back and front. Its front is turned `facing` from +z about y; `edge` is cut off
// every corner, and the back is `flare` wider than the front on either side.
export function squaredTube(center, axis, facing, half, deep, edge, flare = 0) {
  const unit = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const along = unit(axis), across = unit(cross(along, [Math.sin(facing),0,Math.cos(facing)])), out = cross(across, along);
  const right = [[half-edge,deep],[half,deep-edge],[half+flare,edge-deep],[half+flare-edge,-deep]];
  return [[-right[0][0],deep], ...right, ...right.slice(1).reverse().map(([u,v]) => [-u,v])]
    .map(([u,v]) => center.map((c,i) => c + across[i]*u + out[i]*v));
}

// The place on the plane through a, b and c nearest to p, so that a panel with these four corners lies flat.
export function ontoPlane(p, a, b, c) {
  const u = b.map((v,i) => v-a[i]), w = c.map((v,i) => v-a[i]);
  const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
  const off = n.reduce((t,v,i) => t + v*(p[i]-a[i]), 0)/n.reduce((t,v) => t+v*v, 0);
  return p.map((v,i) => v - off*n[i]);
}

// A thick block that follows the leather over a corner. `path` lies on the skin, counterclockwise about `along`, the
// direction of the block's width; it stands `high` off the skin, a little narrower on top, and its foot is sunk;
// `closed` gives it a back, where one can look behind it.
export function bentBlock(path, along, width, high, closed = false) {
  const unit = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const way = unit(along), outs = path.slice(1).map((p,i) => unit(cross(p.map((v,k) => v-path[i][k]), way)));
  const rows = path.map((p,i) => {
    const a = outs[Math.max(0,i-1)], b = outs[Math.min(outs.length-1,i)], sum = unit(a.map((v,k) => v+b[k]));
    const stretch = 1/Math.max(.6, sum.reduce((t,v,k) => t+v*a[k], 0));
    const end = i === 0 ? 1 : i === path.length-1 ? -1 : 0, tangent = cross(way, sum);
    const at = (side, off, inset) => p.map((v,k) => v + way[k]*side*(width/2-inset) + sum[k]*off*stretch + tangent[k]*end*inset);
    return [at(-1,-.10*high/.2,0), at(-1,high,.05), at(1,high,.05), at(1,-.10*high/.2,0)];
  });
  if (closed) for (const row of rows) row.push(row[0]);
  return [...rows.slice(1).flatMap((row,i) => panels(rows[i], row).map(f => f.slice().reverse())),
    ...panel(...rows[0].slice(0,4)), ...panel(...rows.at(-1).slice(0,4).reverse())];
}

// A raised bead of two planes along `path`, which ends where it begins: for every corner its foot, crest and foot; `outs` tells which way it stands off at each corner.
export function bead(path, outs, half, high) {
  const unit = v => { const n = Math.hypot(...v); return v.map(x => x/n); };
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];
  const rows = path.map((p,i) => {
    const run = path[i === path.length-1 ? 1 : i+1].map((v,k) => v-path[i === 0 ? path.length-2 : i-1][k]);
    const out = unit(outs[i]), side = unit(cross(run, out));
    return [-1,0,1].map(w => p.map((v,k) => v + side[k]*w*half + out[k]*(w ? -.13 : high)));
  });
  return rows;
}

// A surface that takes a paint map: every corner of a face is { at, uv }, and `uv` is kept in the same nesting as `faces`.
export function mappedSurface(color, map, corners, scale, origin) {
  return { ...surface(color, corners.map(face => face.map(({ at }) => at)), scale, origin), map, uv: corners.map(face => face.map(({ uv }) => uv)) };
}

// ---- Thin leather over a limb: what the batting gloves lay on the hand and the wrist. ----

// A ring of corners standing off in its own plane: every edge moves out by `off`, one number or one for each edge.
export function standOff(ring, off) {
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x], dot = (p, q) => p.reduce((s,v,i) => s+v*q[i], 0), unit = v => v.map(x => x/Math.hypot(...v));
  const at = i => ring[(i+ring.length)%ring.length];
  const axis = unit(ring.map((p,i) => cross(p,at(i+1))).reduce((s,n) => s.map((v,k) => v+n[k])));
  const outs = ring.map((p,i) => unit(cross(at(i+1).map((v,k) => v-p[k]), axis))), far = i => off[(i+ring.length)%ring.length] ?? off;
  return ring.map((p,i) => {
    // Where the two moved edges meet: along both their normals, by as much as brings it `off` from each.
    const a = outs[(i+ring.length-1)%ring.length], b = outs[i], c = dot(a,b), s = 1-c*c;
    const [u,v] = s < 1e-4 ? [far(i),0] : [(far(i-1)-c*far(i))/s, (far(i)-c*far(i-1))/s];
    return p.map((x,k) => x + (s < 1e-4 ? b[k]*u : a[k]*u + b[k]*v));
  });
}
