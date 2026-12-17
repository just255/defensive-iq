// Sections follow the same direction. The first runs along the lower edge
// of a patch, with its visible side on the left as the surface rises.
export function strip(lower, upper) {
  return lower.slice(1).flatMap((_, i) => [
    [lower[i], lower[i + 1], upper[i + 1]],
    [lower[i], upper[i + 1], upper[i]],
  ]);
}

// Several lower corners can meet one upper landmark, for example around an ear.
export function gatheredStrip(lower, upper, anchors) {
  return lower.slice(1).flatMap((p, i) => {
    const a = upper[anchors[i]], b = upper[anchors[i + 1]];
    return a === b ? [[lower[i], p, a]] : strip([lower[i], p], [a, b]);
  });
}

export function mirrored(polygons) {
  return polygons.map(face => face.map(([x, y, z]) => [-x, y, z]).reverse());
}

// Continue a front-to-back section around the other side, closing the ring.
// Both ends of the section lie on the sagittal plane.
export function ringFromHalf(half) {
  return [...half, ...half.slice(1, -1).reverse().map(([x, y, z]) => [-x, y, z]), half[0]];
}

export function fan(rim, center) {
  return rim.slice(1).map((p, i) => [rim[i], p, center]);
}

// A section with a flat front and back. Its positive-x half runs front to back.
export function flatRing(half) {
  return [...half, ...half.map(([x, y, z]) => [-x, y, z]).reverse(), half[0]];
}

// The two ends of each crosswise panel have matching heights and depths.
export function flatLid(half) {
  const other = half.map(([x, y, z]) => [-x, y, z]);
  return half.slice(1).map((p, i) => [half[i], p, other[i + 1], other[i]]);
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

// Five landmarks leave a broad face for the jersey front and a flatter back.
export function waistSection(y, width, front, back, center = 0) {
  return [[.56,1],[.90,.68],[1,-.04],[.87,-.72],[.55,-1]]
    .map(([x,z]) => [width*x, y, center + z*(z > 0 ? front : back)]);
}

export function headScale(body) {
  return [body.headWidth / 2, body.headHeight, body.headDepth];
}

// The front and rear planes are wider than the flanks. Split each end
// across the leg so the cap shares all eight corners with the wall.
export function legRing(x, y, width, front, back) {
  return [[.44,1],[1,.44],[1,-.36],[.58,-1],[-.48,-1],[-1,-.47],[-1,.35],[-.42,1],[.44,1]]
    .map(([u,v]) => [x + u*width, y, v*(v > 0 ? front : back)]);
}

export function legCap(ring) {
  return [[0,1,6,7],[1,2,5,6],[2,3,4,5]].map(face => face.map(i => ring[i]));
}

export function wristGirth(body) {
  return .55*body.forearmGirth + .45*body.handGirth;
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
  const index = new Map(), points = [], faces = [];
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
  }
  return { color, points, faces };
}

// Give an oriented patch a second skin and close every exposed edge.
export function backedPatch(faces, inset) {
  const boundary = new Map();
  for (const face of faces) {
    face.forEach((a, i) => {
      const b = face[(i + 1) % face.length];
      if (!boundary.delete([b,a].join('|'))) boundary.set([a,b].join('|'), [a,b]);
    });
  }
  const inside = faces.map(face => face.map(inset).reverse());
  for (const [a,b] of boundary.values()) inside.push(...panel(b,a,inset(a),inset(b)));
  return inside;
}

// Offset an open faceted surface along its corner normals, including turned-under edges.
export function paddedSurface(faces, depth) {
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
  return [...faces,...backedPatch(faces,p=>{
    const n = normals.get(p.join(',')), length = Math.hypot(...n);
    return p.map((value,i)=>value-depth*n[i]/length);
  })];
}
// Link corresponding vertices around two closed contours.
export function loopPanels(a, b) {
  return panels([...a, a[0]], [...b, b[0]]);
}
