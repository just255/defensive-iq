// Where the camera looks from: turned, tilted, zoomed and moved by the fingers or the mouse, or sent to one of the views.
import { clamp } from '../index.mjs';

const FRAME = { height: 2.07, width: 1.02 };    // meters that fit in the picture at zoom 1: room for the tallest in a helmet
const MIDDLE = .945, MOST = 8, LEAST = .8;
const CLOSEST = 1.04;                            // meters from his middle: any closer and the camera is inside his arm; from there on it magnifies
const TILT = { low: -.09, high: .7 };
export const FIELD = 26;                        // degrees, up and down
const LEVEL = .04;
// The face is seen from a little beside and above: straight on, the bill of a cap is one flat line.
const VIEWS = { front: { yaw: 0 }, side: { yaw: Math.PI / 2 }, back: { yaw: Math.PI }, face: { yaw: .22, tilt: .12, zoom: 4.3 }, hands: { yaw: -1.45, tilt: .12, zoom: 3.7 }, feet: { yaw: .6, tilt: .3, zoom: 3.2 } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function makeViewAngle(changed) {
  let now = { yaw: 0, tilt: LEVEL, zoom: 1, height: MIDDLE, across: 0 }, going = null, view = 'front', heights = {};
  const heightOf = name => heights[name] ?? MIDDLE, spotOf = name => ({ tilt: LEVEL, zoom: 1, across: 0, height: heightOf(name), ...VIEWS[name] });
  function go(name, to) {
    const yaw = to.yaw + Math.round((now.yaw - to.yaw) / (2 * Math.PI)) * 2 * Math.PI;   // the short way around
    view = name;
    going = { from: { ...now }, to: { ...to, yaw }, start: performance.now(), time: reduced.matches ? 1 : 320 };
    changed();
  }
  const moved = () => { going = null; view = null; changed(); };
  return {
    get view() { return view; },
    get moving() { return Boolean(going); },
    show(name) { go(name, spotOf(name)); },
    // Where the camera is, or is on its way to, for backTo().
    get spot() { return { view, at: { ...(going?.to ?? now) } }; },
    backTo({ view: name, at }) { go(name, name ? spotOf(name) : at); },
    // The player changed: a view of one part of him follows it. `next` holds the height of each such view.
    follow(next) {
      heights = next;
      if (view) (going?.to ?? now).height = heightOf(view);
    },
    turn(across, up, picture) {
      now.yaw -= across / picture.clientHeight * 4;
      if (now.zoom > 1.2) now.height = clamp(now.height + up / picture.clientHeight * FRAME.height / now.zoom, 0, FRAME.height);
      else now.tilt = clamp(now.tilt + up / picture.clientHeight * 1.6, TILT.low, TILT.high);
      moved();
    },
    // Closer by `times`, holding still what is at [x, y], from -1 at the left and the bottom of the picture to 1 at the right and the top.
    zoom(times, [x, y], picture) {
      const zoom = clamp(now.zoom * times, LEAST, MOST), closer = FRAME.height / 2 * (1 / now.zoom - 1 / zoom);
      now.height = clamp(now.height + y * closer, 0, FRAME.height);
      now.across = zoom > 1 ? clamp(now.across + x * closer * picture.clientWidth / picture.clientHeight, -FRAME.width / 2, FRAME.width / 2) : 0;
      now.zoom = zoom;
      moved();
    },
    // Sets the camera for this moment; true while it is still on its way.
    place(camera, time) {
      if (going) {
        const t = clamp((time - going.start) / going.time, 0, 1), eased = 1 - (1 - t) ** 3;
        now = Object.fromEntries(Object.entries(going.to).map(([key, to]) => [key, going.from[key] + (to - going.from[key]) * eased]));
        if (t === 1) going = null;
      }
      const half = Math.tan(FIELD / 2 * Math.PI / 180), far = Math.max(FRAME.height, FRAME.width / camera.aspect) / 2 / half / now.zoom, away = Math.max(far, CLOSEST);
      const [x, z] = [Math.cos(now.yaw) * now.across, -Math.sin(now.yaw) * now.across];
      camera.position.set(x + Math.sin(now.yaw) * Math.cos(now.tilt) * away, now.height + Math.sin(now.tilt) * away, z + Math.cos(now.yaw) * Math.cos(now.tilt) * away);
      camera.zoom = away / far;
      camera.updateProjectionMatrix();
      camera.lookAt(x, now.height, z);
      return Boolean(going);
    },
    get yaw() { return now.yaw; },
  };
}

// Fingers and mouse on the picture: one turns, two pinch, the wheel zooms, and a tap that stays where it was goes to `tap(x, y)`.
const STILL = 8;   // pixels a tap may slip
export function connectTouch(picture, angle, tap) {
  const down = new Map();
  let start;
  const place = (x, y) => { const box = picture.getBoundingClientRect(); return [2 * (x - box.left) / box.width - 1, 1 - 2 * (y - box.top) / box.height]; };
  const spread = () => { const [a, b] = [...down.values()]; return { wide: Math.hypot(a.x - b.x, a.y - b.y), at: place((a.x + b.x) / 2, (a.y + b.y) / 2) }; };
  picture.addEventListener('pointerdown', e => {
    picture.setPointerCapture(e.pointerId);
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    start = down.size === 1 ? { x: e.clientX, y: e.clientY } : null;
  });
  picture.addEventListener('pointermove', e => {
    const last = down.get(e.pointerId);
    if (!last || start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < STILL) return;
    start = null;
    const before = down.size === 2 && spread();
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (down.size === 1) angle.turn(e.clientX - last.x, e.clientY - last.y, picture);
    else if (before) { const after = spread(); angle.zoom(after.wide / Math.max(1, before.wide), after.at, picture); }
  });
  picture.addEventListener('pointerup', e => { if (start && down.size === 1) { const box = picture.getBoundingClientRect(); tap(e.clientX - box.left, e.clientY - box.top); } });
  for (const end of ['pointerup', 'pointercancel']) picture.addEventListener(end, e => { down.delete(e.pointerId); start = null; });
  picture.addEventListener('wheel', e => { e.preventDefault(); angle.zoom(Math.exp(-e.deltaY * .0013), place(e.clientX, e.clientY), picture); }, { passive: false });
}
