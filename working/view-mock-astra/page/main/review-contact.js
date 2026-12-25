const BAT_RING = Array.from({ length: 32 }, (_, i) => [cos(i * PI / 16), sin(i * PI / 16)]);
const contactPoint = ({ x, y, z }) => v(x, y, -z);
const screenPair = point => {
  const { x, y } = screen(point);
  return [x, y];
};

// The collision's round cross sections form a convex taper. Its projected hull also includes
// the end faces, so the wood keeps its width even when Look around sees it end-on.
function batHull(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = sorted => {
    const chain = [];
    for (const p of sorted) {
      while (chain.length > 1) {
        const a = chain.at(-2), b = chain.at(-1);
        if ((b.x - a.x) * (p.y - a.y) > (b.y - a.y) * (p.x - a.x)) break;
        chain.pop();
      }
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  const rim = [...half(points), ...half(points.reverse())], path = new Path2D();
  rim.forEach(({ x, y }, i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
  path.closePath();
  return path;
}

function geometricBatPose({ knob, tip, sweetSpot, surface, bat }, atBarrel) {
  const start = contactPoint(knob), end = contactPoint(tip), sweet = contactPoint(sweetSpot);
  const axis = end.clone().sub(start).normalize();
  const up = v(0, 1, 0).addScaledVector(axis, -axis.y).normalize(), side = v().crossVectors(axis, up);
  const center = distance => start.clone().addScaledVector(axis, distance);
  const stations = [...Array.from({ length: 13 }, (_, i) => bat.length * i / 12), atBarrel];
  const rings = stations.flatMap(distance => {
    const middle = center(distance), radius = bat.radius_at(distance);
    return BAT_RING.map(([x, y]) => middle.clone().addScaledVector(up, x * radius).addScaledVector(side, y * radius));
  });
  if (surface) rings.push(contactPoint(surface));
  if (!rings.every(ahead)) return null;
  const lengthIn = bat.length / IN, sweetToTipIn = end.distanceTo(sweet) / IN, barrelRadiusIn = bat.radius_at(bat.length) / IN;
  const place = (along, across) => screenPair(sweet.clone().addScaledVector(axis, along * IN).addScaledVector(up, across * IN));
  // The bat's edge on the screen is square to both its line and the camera's.
  const rim = v().crossVectors(axis, camera.position.clone().sub(sweet)).normalize();
  if (rim.dot(up) < 0) rim.negate();
  const barrel = bat.radius_at(bat.length);
  const shape = { outline: batHull(rings.map(screen)), radius: fraction => bat.radius_at(fraction * bat.length) / barrel,
    across: (fraction, height) => screenPair(center(fraction * bat.length).addScaledVector(rim, height * barrel)) };
  return { place, size: { lengthIn, sweetToTipIn, barrelRadiusIn }, shape, middle: center(atBarrel) };
}

function legacyBatPose(at, contact) {
  const { place, size } = batAt(at, contact, new TL.Bat());
  const onPlate = (along, across) => {
    const p = place(along, across);
    return v(p.x, p.y, at.z);
  };
  const { sweetToTipIn: tip, lengthIn, barrelRadiusIn: r } = size;
  if (![tip - lengthIn, tip].every(along => ahead(onPlate(along, r)) && ahead(onPlate(along, -r)))) return null;
  return { size, place: (along, across) => screenPair(onPlate(along, across)) };
}

// Where they meet, is the ball nearer the camera than the bat? The original plate-plane contact has no depth: bat over ball.
const ballInFront = (ball, middle) => !!middle && camera.position.distanceTo(ball) < camera.position.distanceTo(middle);

let reviewPose;
function reviewContactPose(pitch, contact, view) {
  if (!contact?.contact) return null;
  if (reviewPose?.contact === contact && reviewPose.view === view) return reviewPose;
  const geometry = contact.geometry, showBat = !geometry || !ovalSwitch.checked || preset === 'L';
  const at = geometry ? fromTL(contact.state.contact_at) : pitch.crossing;
  const bat = showBat ? geometry ? geometricBatPose(geometry, contact.along_m) : legacyBatPose(at, contact) : null;
  const touch = geometry && contactPoint(geometry.surface);
  return reviewPose = { contact, view, bat, ball: reviewBallMark(at, TL.Bat.BALL_R), ballOver: ballInFront(at, bat?.middle),
    touch: touch && reviewMark(touch, 2.5) };
}

function drawReviewContact(pose) {
  if (!pose) return null;
  const { bat, ball, ballOver, touch } = pose;
  if (ball && !ballOver) drawReviewBall(ctx, ball);
  const outline = bat && drawBat(ctx, bat.place, bat.size, bat.shape);
  if (ball && ballOver) drawReviewBall(ctx, ball);
  if (touch) ellipse(ctx, touch.x, touch.y, touch.r, touch.r, '#ffe27a', '#0c172a', 1);
  return outline;
}
