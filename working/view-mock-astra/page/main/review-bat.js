// Where the review's bat sits: the COLLISION's own offsets (SHEET-17, bb-1545), so it lines up with the result. The ball's
// center, at `ball` on the plate plane, is u.x barrel reaches from the sweet spot toward the tip (Contact._head_on) and
// off_y of the two radii above the bat's line (Launch.launch_state), the line turned by the judged tilt. `place` takes
// inches along the bat (+ toward the tip) and across it from the sweet spot to the plate plane; `size` is drawBat's.
function batAt(ball, contact, bat) {
  const tilt = contact.oval.shape.tilt, reach = TL.Contact.BARREL_REACH;
  const sweet = new TL.Vec2(ball.x, ball.y).sub(
    new TL.Vec2(contact.u.x * reach, contact.off_y * (TL.Bat.BAT_R + TL.Bat.BALL_R)).rotated(tilt));
  const lengthIn = bat.length / IN;
  return {
    place: (along, across) => sweet.add(new TL.Vec2(along * IN, across * IN).rotated(tilt)),
    size: { lengthIn, sweetToTipIn: lengthIn * (1 - bat.sweet_spot()), barrelRadiusIn: TL.Bat.BAT_R / IN,
      fullFromIn: -reach / IN }
  };
}

/** Draw the review bat in its projected frame. All distances passed to place are inches. A shape is the bat's edge as the
 * camera sees it: its outline, `radius(fraction)` in barrel radii at a station from the knob (0) to the tip (1), and
 * `across(fraction, height)`, the point that many barrel radii off the bat's line, toward its edge. */
function drawBat(ctx, place, bat, contactShape) {
  const { lengthIn, sweetToTipIn, barrelRadiusIn, fullFromIn } = bat;
  const heel = sweetToTipIn - lengthIn;
  const along = fraction => heel + fraction * lengthIn;
  const point = (fraction, height) => place(along(fraction), height * barrelRadiusIn);

  const { outline, radius, across } = contactShape ?? legacyBatShape(point, (fullFromIn - heel) / lengthIn);
  // `share` of the way from the bat's line to its edge.
  const onHandle = (fraction, share) => across(fraction, share * radius(fraction));

  // Canvas gradients run perpendicular to their stops. Use a projected
  // tangent to keep each stop aligned with its station even in a skewed view.
  function wash(start, end, tangent, stops) {
    const nx = start[1] - tangent[1];
    const ny = tangent[0] - start[0];
    const span = nx * nx + ny * ny;
    if (!span) return stops[0][1];
    const reach = ((end[0] - start[0]) * nx + (end[1] - start[1]) * ny) / span;
    const paint = ctx.createLinearGradient(...start, start[0] + reach * nx, start[1] + reach * ny);
    for (const [offset, color] of stops) paint.addColorStop(offset, color);
    return paint;
  }
  function crossLight(station, at, stops) {
    return wash(at(station, 1), at(station, -1), at(station + .01, 1), stops);
  }
  function lengthLight(from, to, stops) {
    return wash(place(from, 0), place(to, 0), place(from, barrelRadiusIn), stops);
  }
  function lay(path, paint) {
    ctx.fillStyle = paint;
    ctx.fill(path);
  }

  // Slightly bowed ends make the grip and binding turn around the handle. The sides run past its edge, where the outline
  // trims them, so no wood shows beside them.
  function binding(from, to, bow) {
    const path = new Path2D();
    path.moveTo(...onHandle(from, 1));
    path.lineTo(...across(from, 1));
    path.lineTo(...across(to, 1));
    path.lineTo(...onHandle(to, 1));
    path.bezierCurveTo(...onHandle(to + bow, .6), ...onHandle(to + bow, -.6), ...onHandle(to, -1));
    path.lineTo(...across(to, -1));
    path.lineTo(...across(from, -1));
    path.lineTo(...onHandle(from, -1));
    path.bezierCurveTo(...onHandle(from + bow, -.6), ...onHandle(from + bow, .6), ...onHandle(from, 1));
    path.closePath();
    return path;
  }

  // A sliver with two pointed ends, like the edge of a growth line in planed wood.
  function fiber(a, b, c, d, e, f, g, h, width, ink) {
    const path = new Path2D();
    path.moveTo(...point(a, b));
    path.bezierCurveTo(...point(c, d), ...point(e, f), ...point(g, h));
    path.bezierCurveTo(...point(e, f + width), ...point(c, d + width), ...point(a, b));
    path.closePath();
    lay(path, ink);
  }

  ctx.save();
  try {
    lay(outline, crossLight(.78, point, [
      [0, '#cb905f'], [.19, '#e6b986'], [.38, '#e1ad79'],
      [.64, '#d49760'], [.83, '#ba8052'], [.97, '#986441'], [1, '#956341']
    ]));
    ctx.clip(outline);
    lay(outline, lengthLight(heel, sweetToTipIn, [
      [0, '#542b2033'], [.48, '#542b200e'], [.74, '#542b2000'],
      [.96, '#542b2000'], [1, '#542b2042']
    ]));

    // A five-inch glaze centered 0.3 in tipward of the sweet spot.
    lay(outline, lengthLight(-2.2, 2.8, [
      [0, '#ffecc900'], [.12, '#ffecc910'], [.32, '#ffecc94d'],
      [.5, '#ffecc973'], [.68, '#ffecc94d'], [.88, '#ffecc910'], [1, '#ffecc900']
    ]));

    fiber(.39, .08, .51, .06, .59, .39, .78, .37, .039, '#542b2031');
    fiber(.55, .23, .65, .46, .77, .48, .91, .4, .022, '#ffecc93d');
    fiber(.69, .37, .79, .29, .87, .27, .962, .39, .043, '#542b2027');
    fiber(.49, -.18, .64, -.11, .67, -.43, .853, -.32, .052, '#542b202f');
    fiber(.605, -.165, .695, -.18, .755, -.27, .814, -.27, .025, '#542b2022');
    fiber(.765, -.62, .84, -.58, .904, -.46, .957, -.54, .031, '#ffecc937');

    // A little open arch where the cut crosses a growth ring near the end.
    const grain = new Path2D();
    grain.moveTo(...point(.967, .16));
    grain.bezierCurveTo(...point(.895, .14), ...point(.873, .008), ...point(.843, .065));
    grain.bezierCurveTo(...point(.828, .09), ...point(.845, -.11), ...point(.959, -.245));
    grain.bezierCurveTo(...point(.86, -.15), ...point(.811, .12), ...point(.844, .095));
    grain.bezierCurveTo(...point(.872, .042), ...point(.9, .18), ...point(.967, .16));
    grain.closePath();
    lay(grain, '#542b2029');

    // The end turns away from the light in a narrow, rounded face.
    const face = new Path2D();
    face.moveTo(...point(.975, 1));
    face.bezierCurveTo(...point(.994, .81), ...point(.996, -.68), ...point(.974, -1));
    face.lineTo(...point(1, -1));
    face.lineTo(...point(1, 1));
    face.closePath();
    lay(face, crossLight(.98, point, [
      [0, '#ffecc92b'], [.48, '#d486431a'], [1, '#542b202a']
    ]));

    lay(binding(.035, .371, .006), crossLight(.22, onHandle, [
      [0, '#28394a'], [.23, '#465260'], [.52, '#303e4d'], [1, '#132439']
    ]));
    for (const start of [.063, .121, .179, .237, .295]) {
      const lap = new Path2D();
      lap.moveTo(...onHandle(start, 1));
      lap.bezierCurveTo(...onHandle(start + .007, .64), ...onHandle(start + .025, -.55), ...onHandle(start + .026, -1));
      lap.bezierCurveTo(...onHandle(start + .021, -.6), ...onHandle(start + .004, .55), ...onHandle(start, 1));
      lap.closePath();
      lay(lap, '#13243966');
    }
    lay(binding(.401, .42, .004), crossLight(.41, onHandle, [
      [0, '#e6b971'], [.48, '#f1b75b'], [1, '#a87540']
    ]));
    fiber(.003, .31, .009, .49, .015, .49, .022, .41, .063, '#ffecc94d');
  } finally {
    ctx.restore();
  }
  return outline;
}

// The turned profile for the original plate-plane contact model.
function legacyBatShape(point, full) {
  const profile = [
    [0, .62, .001, .77, .008, .78],
    [.020, .795, .023, .74, .026, .61],
    [.029, .48, .038, .48, .053, .48],
    [.14, .48, .29, .455, .35, .455],
    [.46, .455, .55, .72, .67, .92],
    [.718, 1, .756, 1, .804, 1],
    [.886, 1, .943, 1, .967, .985],
    [.989, .971, 1, .84, 1, 0]
  ];
  const ease = (full - .35) / (.718 - .35);
  for (const row of profile) {
    for (const i of [0, 2, 4]) if (row[i] > .35 && row[i] <= .718) row[i] = .35 + (row[i] - .35) * ease;
  }
  const outline = new Path2D();
  outline.moveTo(...point(0, 0));
  for (const [a, b, c, d, e, f] of profile) {
    outline.bezierCurveTo(...point(a, b), ...point(c, d), ...point(e, f));
  }
  for (let i = profile.length - 1; i >= 0; i--) {
    const [a, b, c, d] = profile[i];
    const end = i ? profile[i - 1].slice(4) : [0, 0];
    outline.bezierCurveTo(...point(c, -d), ...point(a, -b), ...point(end[0], -end[1]));
  }
  outline.closePath();
  // The profile's height at a station: halve toward it along the curve that holds it.
  function radius(fraction) {
    const i = Math.max(0, profile.findIndex(row => fraction <= row[4])), [a, b, c, d, e, f] = profile[i];
    const [x, y] = i ? profile[i - 1].slice(4) : [0, 0];
    const curve = (t, p0, p1, p2, p3) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
    let low = 0, high = 1;
    for (let n = 0; n < 20; n++) {
      const middle = (low + high) / 2;
      if (curve(middle, x, a, c, e) < fraction) low = middle; else high = middle;
    }
    return curve(low, y, b, d, f);
  }
  return { outline, radius, across: point };
}
