// The More box: what he seldom needs, each with a small picture. It opens over the button that asks for it.
import { clamp } from '../index.mjs';

const GAP = 12, EDGE = 12;   // pixels: from the box down to the button, and at least to the sides of the screen

// `choices`: the id of each button in the box, with what it does. One that answers true is finished with the box.
export function makeMore(dialog, opener, boxes, choices) {
  // In the middle of the row of buttons the opener stands in, with its point on the opener.
  function place() {
    const at = opener.getBoundingClientRect(), row = opener.parentElement.getBoundingClientRect(), wide = dialog.offsetWidth;
    const left = clamp(row.left + (row.width - wide) / 2, EDGE, innerWidth - EDGE - wide);
    dialog.style.setProperty('--left', `${left}px`);
    dialog.style.setProperty('--above', `${innerHeight - at.top + GAP}px`);
    dialog.style.setProperty('--point', `${at.left + at.width / 2 - left}px`);
  }
  // Its button is lit while the box is open.
  const mark = () => { opener.ariaExpanded = String(dialog.open); };
  const box = boxes.add('more', dialog, () => { place(); mark(); });
  dialog.addEventListener('close', mark);
  for (const [id, act] of Object.entries(choices)) dialog.querySelector('#' + id).onclick = async () => { if (await act()) box.leave(); };
  opener.onclick = box.open;
  addEventListener('resize', () => { if (dialog.open) place(); });
}
