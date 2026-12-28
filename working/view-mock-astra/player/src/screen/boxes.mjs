// The boxes over the screen, one open at a time, and the one place that opens and closes a dialog. The page keeps a step of its history for the open one, so
// that the phone's Back leaves it: opening a box asks for the step, each way out of it asks to go back, and it is closed only when the page says so.

// `host` of the page: step(box) and back().
export function makeBoxes(host) {
  const boxes = new Map();   // the name of a box -> { dialog, shown }
  let current = null, asked = false;

  // Opens the box `name` in place of the one there is; null closes it. No step of the history is asked for.
  function show(name) {
    if (name !== null && !boxes.has(name)) throw new Error(`The screen has no box ${name}`);
    const before = boxes.get(current), next = boxes.get(name);
    current = name;
    asked = false;
    if (before && before !== next) before.dialog.close();
    if (!next || next.dialog.open) return;
    next.dialog.showModal();
    next.shown();
  }
  // The way out of the box `name`, asked once. A box that is not the open one has none.
  function leave(name) {
    if (current !== name || asked) return;
    asked = true;
    host.back();
  }
  // `shown()` is called each time the dialog has been opened. A tap outside the dialog leaves it, and so does the phone's or the keyboard's own way.
  function add(name, dialog, shown = () => {}) {
    boxes.set(name, { dialog, shown });
    let backdropPress = false;
    const outside = event => {
      const { left, top, right, bottom } = dialog.getBoundingClientRect();
      return event.target === dialog && (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom);
    };
    dialog.addEventListener('pointerdown', event => { backdropPress = outside(event); });
    dialog.addEventListener('click', event => { if (backdropPress && outside(event)) leave(name); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); leave(name); });
    // A browser may close a dialog without asking first: that is the same way out. The event comes a moment after: a box that is open again by then stays.
    dialog.addEventListener('close', () => { if (!dialog.open) leave(name); });
    return { open() { show(name); host.step(name); }, leave: () => leave(name) };
  }
  return { add, show };
}
