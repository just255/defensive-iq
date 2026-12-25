const TAG_GAP = 8, TAG_EDGE = 5, TAG_CLEAR = 3, TAG_REACH = 60;
const tagDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const nearestTagPoint = (box, p) => ({ x: clamp(p.x, box.left, box.right), y: clamp(p.y, box.top, box.bottom) });
const tagCovers = (box, circle, room) => tagDistance(nearestTagPoint(box, circle), circle) < circle.r + room;
const tagOverlap = (a, b, room) => Math.max(0, Math.min(a.right, b.right + room) - Math.max(a.left, b.left - room))
  * Math.max(0, Math.min(a.bottom, b.bottom + room) - Math.max(a.top, b.top - room));

function nearestFieldEdge(mark, width, height) {
  const dx = mark.x - clamp(mark.x, 0, width), dy = mark.y - clamp(mark.y, 0, height);
  if (!dx && !dy) return null;
  const side = Math.abs(dx) >= Math.abs(dy);
  return { side, x: clamp(mark.x, TAG_EDGE, width - TAG_EDGE), y: clamp(mark.y, TAG_EDGE, height - TAG_EDGE) };
}

function tagLeader(box, mark, edge, balls) {
  if (edge) {
    const from = edge.side ? { x: edge.x, y: clamp(edge.y, box.top + 3, box.bottom - 3) }
      : { x: clamp(edge.x, box.left + 3, box.right - 3), y: edge.y };
    return { from, to: nearestTagPoint(box, from) };
  }
  const to = nearestTagPoint(box, mark), distance = tagDistance(mark, to);
  if (!distance) return { from: mark, to };
  const dx = (to.x - mark.x) / distance, dy = (to.y - mark.y) / distance;
  let start = mark.r;
  for (const ball of balls) {
    if (tagDistance(ball, mark) > ball.r) continue;
    const along = (ball.x - mark.x) * dx + (ball.y - mark.y) * dy;
    const across = (ball.x - mark.x) * dy - (ball.y - mark.y) * dx;
    start = Math.max(start, along + Math.sqrt(Math.max(0, ball.r ** 2 - across ** 2)));
  }
  return { from: { x: mark.x + dx * Math.min(start, distance), y: mark.y + dy * Math.min(start, distance) }, to };
}

let batMask;
function batCoverage(path, width, height, balls, blocks) {
  if (!path) return () => 0;
  batMask ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const step = Math.max(3, width / 180, height / 160);
  const w = batMask.canvas.width = Math.ceil(width / step), h = batMask.canvas.height = Math.ceil(height / step);
  batMask.scale(1 / step, 1 / step);
  batMask.fill(path);
  batMask.globalCompositeOperation = 'destination-out';
  for (const b of blocks) batMask.fillRect(b.left, b.top, b.right - b.left, b.bottom - b.top);
  for (const b of balls) ellipse(batMask, b.x, b.y, b.r, b.r, '#000');
  const pixels = batMask.getImageData(0, 0, w, h).data, sums = new Float32Array((w + 1) * (h + 1));
  const index = (x, y) => y * (w + 1) + x;
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += pixels[(y * w + x) * 4 + 3] / 255;
      sums[index(x + 1, y + 1)] = sums[index(x + 1, y)] + row;
    }
  }
  return ({ left, right, top, bottom }) => {
    const a = clamp(Math.floor(left / step), 0, w), b = clamp(Math.ceil(right / step), 0, w);
    const c = clamp(Math.floor(top / step), 0, h), d = clamp(Math.ceil(bottom / step), 0, h);
    return Math.max(0, sums[index(b, d)] - sums[index(a, d)] - sums[index(b, c)] + sums[index(a, c)]);
  };
}

// Include the search boundaries and the natural points beside the mark in addition to the grid.
function tagAxis(low, high, step, exact) {
  const points = new Set([low, high, ...exact.map(n => clamp(n, low, high))]);
  for (let n = low + step; n < high; n += step) points.add(n);
  return points;
}

function candidateTags(tag, field, full) {
  const { mark, width: w, height: h, edge } = tag;
  const { width, height, balls, circles, blocks, soft, hidesBat } = field;
  const anchor = edge ?? mark, radius = edge ? 0 : mark.r;
  const reach = TAG_REACH + radius, farX = Math.max(TAG_EDGE, width - w - TAG_EDGE), farY = Math.max(TAG_EDGE, height - h - TAG_EDGE);
  const ax = anchor.x, ay = anchor.y, gap = radius + TAG_GAP;
  const limit = (from, to, far) => full ? [TAG_EDGE, far] : [clamp(from, TAG_EDGE, far), clamp(to, TAG_EDGE, far)];
  const step = full ? 10 : 6;
  const besideX = [ax - w / 2, ax - w - gap, ax + gap], besideY = [ay - h / 2, ay - h - gap, ay + gap];
  if (full) {
    for (const b of blocks) {
      besideX.push(b.left - w - TAG_CLEAR, b.right + TAG_CLEAR);
      besideY.push(b.top - h - TAG_CLEAR, b.bottom + TAG_CLEAR);
    }
    for (const c of circles) {
      besideX.push(c.x - c.r - w - TAG_CLEAR, c.x + c.r + TAG_CLEAR);
      besideY.push(c.y - c.r - h - TAG_CLEAR, c.y + c.r + TAG_CLEAR);
    }
  }
  let xs = tagAxis(...limit(ax - w - reach, ax + reach, farX), step, besideX);
  let ys = tagAxis(...limit(ay - h - reach, ay + reach, farY), step, besideY);
  if (!full && edge?.side) xs = [clamp(edge.x < width / 2 ? TAG_EDGE + 14 : farX - 14, TAG_EDGE, farX)];
  if (!full && edge && !edge.side) ys = [clamp(edge.y < height / 2 ? TAG_EDGE + 14 : farY - 14, TAG_EDGE, farY)];
  const places = [];
  for (const left of xs) for (const top of ys) {
    const box = { left, top, right: left + w, bottom: top + h };
    const near = nearestTagPoint(box, anchor), distance = tagDistance(near, anchor);
    if (!full && distance > reach) continue;
    const obstruction = blocks.reduce((n, b) => n + tagOverlap(box, b, 0), 0)
      + circles.reduce((n, c) => n + (tagCovers(box, c, 1) ? 12 + (c.r + 1 - tagDistance(nearestTagPoint(box, c), c)) * 15 : 0), 0);
    const line = tagLeader(box, mark, edge, balls), short = Math.max(0, TAG_GAP - tagDistance(line.from, line.to));
    const cost = distance + .3 * Math.min(Math.abs(near.x - ax), Math.abs(near.y - ay)) + 4 * short
      + 1.5 * soft.filter(p => tagCovers(box, p, 0)).length
      + circles.filter(c => tagCovers(box, c, TAG_CLEAR)).length
      + blocks.filter(b => tagOverlap(box, b, TAG_CLEAR)).length;
    places.push({ box, line, obstruction, bat: hidesBat(box), cost });
  }
  return places.sort(compareTagPlaces);
}

function compareTagPlaces(a, b) {
  return a.obstruction - b.obstruction || a.bat - b.bat || a.cost - b.cost;
}

function leaderCrosses({ from, to }, box) {
  const steps = Math.max(1, Math.ceil(tagDistance(from, to) / 5));
  for (let i = 0; i <= steps; i++) {
    const p = { x: mix(from.x, to.x, i / steps), y: mix(from.y, to.y, i / steps) };
    if (tagDistance(p, nearestTagPoint(box, p)) < 2) return true;
  }
  return false;
}

function chooseTagPair(first, second) {
  if (!second) return { ...first[0], picks: [first[0]] };
  let best;
  const joint = (a, b) => ({ obstruction: a.obstruction + b.obstruction, bat: a.bat + b.bat, cost: a.cost + b.cost });
  for (const a of first) {
    if (best && compareTagPlaces(joint(a, second[0]), best) >= 0) break;
    for (const b of second) {
      const score = joint(a, b);
      if (best && compareTagPlaces(score, best) >= 0) break;
      score.obstruction += tagOverlap(a.box, b.box, 0);
      if (tagOverlap(a.box, b.box, TAG_CLEAR)) score.cost += 6;
      if (best && compareTagPlaces(score, best) >= 0) continue;
      if (leaderCrosses(a.line, b.box) || leaderCrosses(b.line, a.box)) score.cost += 30;
      if (!best || compareTagPlaces(score, best) < 0) best = { ...score, picks: [a, b] };
    }
  }
  return best;
}

function placeReviewTags(tags, field) {
  const near = tags.map(tag => candidateTags(tag, field, false));
  const best = near.every(list => list.length) ? chooseTagPair(...near) : null;
  if (best?.obstruction === 0) return best.picks;
  const all = tags.map((tag, i) => [...near[i], ...candidateTags(tag, field, true)].sort(compareTagPlaces));
  return chooseTagPair(...all).picks;
}
