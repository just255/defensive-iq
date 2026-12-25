// What stays the same in every frame of a swing, read once from the hidden skeleton, as makeFigureMotion takes it.
import { batIn } from './bat-pose.mjs';
import { clipReader } from './clip-pose.mjs';
import { plus } from './turns.mjs';

// `driver` is { body, pose(t), batLine(), moments: { load, contact } }; its batLine() gives { knob, dir, length, sweet } in the world.
// `radius` and `length` are the drawn bat's: how thick its handle is at a distance from the knob, and how long it is. In meters.
//   standing  the clip's first pose, with both feet flat on the ground
//   gripped   the load pose, with both hands closed on the bat
//   stays     the contact pose: `far` up the drawn bat is its sweet spot, at the same share of its length as on the hidden bat, and `spot`
//             is where the hidden one has its own
// It leaves the skeleton standing.
export function swingFacts(driver, { radius, length }) {
  const read = clipReader(driver.body), { load, contact } = driver.moments;
  const at = t => { driver.pose(t); return { clip: read(), ...batIn(driver) }; };
  const gripped = { ...at(load), radius }, met = at(contact), hidden = driver.batLine(), sweet = hidden.knob.distanceTo(hidden.sweet);
  const stays = { ...met, far: sweet/hidden.length*length, spot: plus(met.knob, met.along, sweet) };
  return { standing: at(0).clip, gripped, stays };
}
