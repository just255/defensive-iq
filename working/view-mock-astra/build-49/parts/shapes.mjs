// Sections follow the same direction. The first runs along the lower edge
// of a patch, with its visible side on the left as the surface rises.
export function strip(lower, upper) {
  return lower.slice(1).flatMap((_, i) => [
    [lower[i], lower[i + 1], upper[i + 1]],
    [lower[i], upper[i + 1], upper[i]],
  ]);
}

export function mirrored(polygons) {
  return polygons.map(face => face.map(([x, y, z]) => [-x, y, z]).reverse());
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
