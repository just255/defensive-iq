const reviewTags = (() => {
  const layer = $('review-tags'), description = $('review-description');
  const blocks = [...document.querySelectorAll('.field-pill, .field-menu, #feedback, .strip, #step-out .bar')];
  const labels = ['pitch', 'tap'].map(name => {
    const element = $(name + '-tag');
    return { element, text: element.lastElementChild, leader: $(name + '-leader') };
  });
  let pitch, swing, view, frame, placed;

  function paint(nextPitch, nextSwing) {
    layer.hidden = description.hidden = !nextPitch;
    if (!nextPitch) {
      pitch = swing = frame = placed = null;
      return;
    }
    if (pitch === nextPitch && swing === nextSwing) return;
    pitch = nextPitch;
    swing = nextSwing;
    frame = placed = null;
    const thrown = `${pitch.type.name} ${seenMph(pitch.speed, pitch.haste).toFixed(1)}`;
    const aim = swing && `${swing.pageAimed ? 'Auto aim' : 'Tap'} ${swing.aimIn.toFixed(1)}`;
    labels[0].text.textContent = thrown;
    labels[0].element.style.setProperty('--tag-color', pitch.type.color);
    labels[1].text.textContent = aim ? aim + ' in' : '';
    labels[1].element.style.setProperty('--tag-color', TAP_COLOR);
    description.textContent = thrown + ' mph.' + (aim ? ' ' + aim + ' inches.' : '');
  }

  function fieldBlocks() {
    const field = layer.getBoundingClientRect();
    return blocks.flatMap(el => {
      const { left, right, top, bottom, width, height } = el.getBoundingClientRect();
      return width && height ? [{ left: left - field.left, right: right - field.left,
        top: top - field.top, bottom: bottom - field.top }] : [];
    });
  }

  function leaderPath({ from, to }, { edge, mark }) {
    const line = `M${to.x} ${to.y}L${from.x} ${from.y}`;
    if (!edge) return line;
    const angle = Math.atan2(mark.y - from.y, mark.x - from.x), dx = cos(angle), dy = sin(angle);
    const wing = side => `${from.x - dx * 7 - side * dy * 4.5} ${from.y - dy * 7 + side * dx * 4.5}`;
    return line + `M${wing(1)}L${from.x} ${from.y}L${wing(-1)}`;
  }

  function layout() {
    if (!frame || layer.hidden || !viewWidth || !viewHeight) return;
    const { plate, tap, bat, balls, touch, path, flight } = frame;
    const bounds = fieldBlocks(), key = view + JSON.stringify([bounds, balls]);
    if (key === placed) return;
    placed = key;
    const tags = [plate, tap].flatMap((mark, i) => {
      const label = labels[i];
      label.element.hidden = !mark;
      if (!mark) {
        label.leader.removeAttribute('d');
        return [];
      }
      const { width, height } = label.element.getBoundingClientRect();
      return [{ ...label, mark, width, height, edge: nearestFieldEdge(mark, viewWidth, viewHeight) }];
    });
    if (!tags.length) return;
    const circles = [plate, tap, touch, ...balls].filter(Boolean);
    const soft = [path, flight].flatMap(points => points.filter((_, i) => i % Math.ceil(points.length / 16) === 0)
      .map(point => reviewMark(point, 1)).filter(Boolean));
    if (plate && tap) for (let i = 1; i < 8; i++) soft.push({ x: mix(plate.x, tap.x, i / 8), y: mix(plate.y, tap.y, i / 8), r: 1 });
    const picks = placeReviewTags(tags, { width: viewWidth, height: viewHeight, circles, balls, blocks: bounds, soft,
      hidesBat: batCoverage(bat, viewWidth, viewHeight, balls, bounds) });
    tags.forEach((tag, i) => {
      const { box, line } = picks[i];
      tag.element.style.transform = `translate(${box.left}px, ${box.top}px)`;
      tag.leader.setAttribute('d', leaderPath(line, tag));
    });
  }

  const watch = new ResizeObserver(layout);
  [...blocks, ...labels.map(label => label.element)].forEach(el => watch.observe(el));
  return { paint, draw(nextView, nextFrame) {
    if (!pitch) return;
    // Skip layout reads and the search while the view and the balls hold still.
    if (view === nextView && frame && frame.balls.length === nextFrame.balls.length
        && frame.balls.every(({ x, y, r }, i) => {
          const ball = nextFrame.balls[i];
          return x === ball.x && y === ball.y && r === ball.r;
        })) return;
    view = nextView;
    frame = nextFrame;
    layout();
  } };
})();
