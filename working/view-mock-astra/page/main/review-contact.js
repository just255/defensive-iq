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

// The judge's bat lies flat in the plate's plane. It is turned about the vertical through the ball at `at`, so that seen from
// above it is square to the way the ball leaves (`spray_deg`, below 0 to left). A foul or foul tip called at contact is a glance: the
// ball skids off, so its way says nothing of the bat's, which stays flat and has no middle.
function legacyBatPose(at, contact) {
  const glance = contact.kind !== 'in_play', turnDeg = glance ? 0 : contact.spray_deg;
  if (!Number.isFinite(turnDeg)) {
    console.warn(`The review draws no bat: the contact's spray_deg is ${turnDeg}`);
    return null;
  }
  const { place, size } = batAt(at, contact, new TL.Bat());
  const turn = turnDeg * PI / 180, leaves = v(sin(turn), 0, -cos(turn));
  const turned = (along, across) => {
    const p = place(along, across), aside = p.x - at.x;
    return v(at.x + aside * cos(turn), p.y, at.z + aside * sin(turn));
  };
  const { sweetToTipIn: tip, lengthIn, barrelRadiusIn: r } = size;
  if (![tip - lengthIn, tip].every(along => ahead(turned(along, r)) && ahead(turned(along, -r)))) return null;
  // The ball leaves from the bat's face, so the bat's middle is behind it.
  const middle = glance ? null : at.clone().addScaledVector(leaves, -(TL.Bat.BAT_R + TL.Bat.BALL_R));
  return { size, place: (along, across) => screenPair(turned(along, across)), middle };
}

// Where they meet, is the ball nearer the camera than the bat? A bat with no middle has no depth: bat over ball.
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
