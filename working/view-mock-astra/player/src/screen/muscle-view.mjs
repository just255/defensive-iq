// The Muscles view: finds out which muscle group is seen at each place of the picture, names the groups beside the player with a line
// to each, and says which group was tapped.
import { DoubleSide, ShaderMaterial, WebGLRenderTarget } from 'three';
import { MUSCLES, css } from '../index.mjs';
import { el } from './el.mjs';

const COARSE = 3;       // pixels of the page to one of the hidden picture
const LEAST_SEEN = 14;  // of those, for a group to get a name
const SETTLED = 140;    // milliseconds after the last movement
const LINE = 23, ROOM = 8, EDGE = 4, GAP = 22, CLEAR = 3, REACH = 70;   // pixels: from one name to the next, over and under them, to the picture's edge, to the player's muscles, to any part of him, and how far up from the right side's names a muscle may be

// `corners` are the page's elements at the top left and the top right, which the names stay under; `ground` is the shadow under him.
export function makeMuscleView(renderer, scene, camera, overlay, corners, ground) {
  // Every mesh in one flat color that is the number of its muscle.
  const numbers = new ShaderMaterial({ side: DoubleSide,
    vertexShader: 'attribute float muscle; varying float number; void main() { number = muscle; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float number; void main() { gl_FragColor = vec4(floor(number + .5) / 255., 0., 0., 1.); }' });
  const target = new WebGLRenderTarget(1, 1);
  const lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), names = el('div');
  overlay.append(lines, names);
  let on = false, timer, valueOf = () => 0;

  // The hidden picture: { width, at(column, row), touches(left, top, right, bottom) }, rows from the top. `at` gives the number of a muscle, and `touches` says whether
  // any part of him is in a box, in pixels of the page.
  function picture() {
    const { clientWidth, clientHeight } = renderer.domElement, width = Math.ceil(clientWidth / COARSE), height = Math.ceil(clientHeight / COARSE), pixels = new Uint8Array(width * height * 4);
    target.setSize(width, height);
    scene.overrideMaterial = numbers;
    ground.visible = false;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    renderer.setRenderTarget(null);
    scene.overrideMaterial = null;
    ground.visible = true;
    const place = (x, y) => ((height - 1 - y) * width + x) * 4;
    return { width, height, at: (x, y) => pixels[place(x, y)] ?? 0, touches(left, top, right, bottom) {
      for (let y = Math.max(0, Math.floor(top / COARSE)); y < Math.min(height, bottom / COARSE); y++) for (let x = Math.max(0, Math.floor(left / COARSE)); x < Math.min(width, right / COARSE); x++) if (pixels[place(x, y) + 3]) return true;
      return false;
    } };
  }

  // The place nearest to the middle of a patch.
  function middleOf(spots) {
    const middle = [0, 1].map(k => spots.reduce((sum, p) => sum + p[k], 0) / spots.length), far = p => Math.hypot(p[0] - middle[0], p[1] - middle[1]);
    return spots.reduce((best, p) => far(p) < far(best) ? p : best).map(v => (v + .5) * COARSE);
  }

  // The groups that are seen, from the top down, and how far to the left and the right they reach: { found: [{ muscle, spots, y }], from, to, touches }.
  function seen() {
    const { width, height, at, touches } = picture(), spots = MUSCLES.map(() => []);
    let from = width, to = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) { const number = at(x, y); if (number) { spots[number - 1].push([x, y]); from = Math.min(from, x); to = Math.max(to, x); } }
    const found = MUSCLES.map((muscle, i) => ({ muscle, spots: spots[i] })).filter(({ spots }) => spots.length >= LEAST_SEEN);
    for (const one of found) one.y = one.spots.reduce((sum, [, y]) => sum + y, 0) / one.spots.length * COARSE;
    return { found: found.sort((a, b) => a.y - b.y), from: from * COARSE, to: (to + 1) * COARSE, touches };
  }

  // Heights for one side's names: each as near to its muscle as the ones above it allow, then up again from the bottom. `free(row, top)` says
  // whether a name there is clear of him; one that finds no such place, as in the Face view, lies on him.
  function stack(rows, top, bottom, free) {
    const clear = (row, start, step, end) => { for (let at = start; step > 0 ? at <= end : at >= end; at += step) if (free(row, at)) return at; return start; };
    rows.forEach((row, i) => { row.top = clear(row, Math.max(row.y - LINE / 2, i ? rows[i - 1].top + LINE : top), COARSE, bottom - LINE); });
    for (let i = rows.length - 1; i >= 0; i--) {
      const lowest = (i === rows.length - 1 ? bottom : rows[i + 1].top) - LINE;
      if (rows[i].top > lowest) rows[i].top = clear(rows[i], lowest, -COARSE, top);
    }
  }

  function draw() {
    overlay.hidden = false;   // first: what is hidden has no size
    const { clientWidth, clientHeight } = overlay, { found, from, to, touches } = seen(), bottom = clientHeight - ROOM, half = (from + to) / 2 / COARSE;
    const under = element => element.offsetTop + element.offsetHeight + ROOM, tops = { left: under(corners.left), right: under(corners.right) };
    // The lower ones go to the right, where the view buttons leave room only at the bottom.
    const most = Math.min(found.filter(({ y }) => y > tops.right - REACH).length, Math.floor((bottom - tops.right) / LINE));
    const made = found.map(({ muscle }) => {
      const name = el('span', { className: 'muscle left', data: { slider: muscle.slider } }, muscle.label, el('b', { textContent: valueOf(muscle.slider).toFixed(2) }));
      name.style.setProperty('--color', css(muscle.color));
      return name;
    });
    names.replaceChildren(...made);   // to be measured; a name is as wide on the right
    const widths = made.map(name => name.offsetWidth), free = ({ left, wide }, top) => !touches(left - CLEAR, top - CLEAR, left + wide + CLEAR, top + LINE + CLEAR);
    // Every name's place, with `right` of them on the right side.
    const layOut = right => {
      const rows = found.map(({ muscle, spots }, i) => {
        const side = i < found.length - right ? 'left' : 'right', near = spots.filter(([x]) => side === 'left' ? x < half : x >= half), [x, y] = middleOf(near.length >= LEAST_SEEN ? near : spots);
        const wide = widths[i], left = side === 'left' ? Math.max(EDGE, from - GAP - wide) : Math.min(clientWidth - EDGE - wide, to + GAP);
        return { side, x, y, wide, left, end: side === 'left' ? left + wide : left, color: css(muscle.color) };
      });
      for (const side of ['left', 'right']) stack(rows.filter(row => row.side === side).sort((a, b) => a.y - b.y), tops[side], bottom, free);
      return rows;
    };
    // As many on the right as leave every name clear of him, or where none do, as many as there is room for.
    let right = most;
    while (right > 0 && !layOut(right).every(row => free(row, row.top))) right--;
    const rows = layOut(right || most);
    rows.forEach(({ side, left, top }, i) => { made[i].className = 'muscle ' + side; Object.assign(made[i].style, { left: left + 'px', top: top + 'px' }); });
    lines.innerHTML = rows.map(({ x, y, end, top, color }) => `<path d="M${end} ${top + LINE / 2 - 1}L${x} ${y}"/><circle cx="${x}" cy="${y}" r="3.5" fill="${color}"/>`).join('');
  }
  function later() {
    if (!on) return;
    clearTimeout(timer);
    timer = setTimeout(draw, SETTLED);
  }

  return {
    get on() { return on; },
    // `value` gives the number of a slider.
    show(next, value) {
      on = next;
      valueOf = value;
      clearTimeout(timer);
      if (!on) { overlay.hidden = true; return; }
      for (const { dataset, lastChild } of names.children) lastChild.textContent = value(dataset.slider).toFixed(2);
    },
    // The picture has changed: the names come back when it rests. `turned` hides them until then, since their lines no longer fit.
    changed(turned) { if (turned) overlay.hidden = true; later(); },
    // The muscle at a place of the picture, or nothing.
    muscleAt(x, y) { const { at } = picture(); return MUSCLES[at(Math.floor(x / COARSE), Math.floor(y / COARSE)) - 1]; },
    // Frees what the graphics card holds for it, and names nothing any more.
    remove() {
      on = false;
      clearTimeout(timer);
      target.dispose();
      numbers.dispose();
    },
  };
}
