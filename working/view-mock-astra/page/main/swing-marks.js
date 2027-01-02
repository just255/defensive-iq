const TAP_COLOR = '#7de3ff', TAP_MARK_R = 4;
ui.park.style.setProperty('--tap-color', TAP_COLOR);

function reviewMark(point, r) {
  if (!ahead(point)) return null;
  const { x, y } = screen(point);
  return Number.isFinite(x) && Number.isFinite(y) ? { x, y, r } : null;
}

function reviewBallMark(point, radius) {
  const mark = reviewMark(point, 0);
  if (!mark) return null;
  const r = screenRadius(point, radius);
  return r > 0 && Number.isFinite(r) ? { ...mark, r } : null;
}

function drawPitchMark(mark, color, contact) {
  if (!mark) return;
  if (!contact) return drawReviewBall(ctx, mark);
  const { x, y, r } = mark;
  ellipse(ctx, x, y, r, r, color + '8c', '#142430', 3.4);
  ellipse(ctx, x, y, r, r, null, color, 1.8);
}

function drawSwing({ point, effectiveAim }, plate = null, tap = reviewMark(point, TAP_MARK_R)) {
  if (tap && plate) {
    const error = [[tap.x, tap.y], [plate.x, plate.y]];
    shape(ctx, error, null, '#0c172a99', 4);
    shape(ctx, error, null, '#fff3d8', 2);
  }
  if (tap) ellipse(ctx, tap.x, tap.y, tap.r, tap.r, TAP_COLOR, '#0c172a', 1.8);
  if (ovalSwitch.checked && preset !== 'L' && effectiveAim && !effectiveAim.equals(point) && ahead(effectiveAim)) {
    const aim = screen(effectiveAim);
    trail([point, effectiveAim], OVAL_COLORS.core, 1);
    ellipse(ctx, aim.x, aim.y, 2.5, 2.5, OVAL_COLORS.core, '#0c172a', 1);
  }
}
