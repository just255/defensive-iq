// The at-bat and the view from above use the same landing ring, in meters.
function landingRadius(height) {
  const RING_R_MIN = 0.9, RING_R_MAX = 5.0, RING_AT_HEIGHT = 20.0;
  return RING_R_MIN + (RING_R_MAX - RING_R_MIN) * clamp(height / RING_AT_HEIGHT);
}

function shape(context, points, fill, stroke, width = 1) {
  context.beginPath();
  points.forEach(([x, y], index) => index === 0 ? context.moveTo(x, y) : context.lineTo(x, y));
  if (fill) {
    context.closePath();
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.lineWidth = width;
    context.strokeStyle = stroke;
    context.stroke();
  }
}

function ellipse(context, x, y, rx, ry, fill, stroke, width = 1) {
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.lineWidth = width;
    context.strokeStyle = stroke;
    context.stroke();
  }
}
