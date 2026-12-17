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

export function headScale(body) {
  return [body.headWidth / 2, body.headHeight, body.headDepth];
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
