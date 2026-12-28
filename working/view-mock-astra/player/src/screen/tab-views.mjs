// Which view goes with what is open in the panel, and the way back to the one he had before. A view that he picks himself stays until he
// changes tab.
const VIEWS = { head: 'face', batting: 'hands', shoes: 'feet' };   // by tab, or by the item that is open in the Gear tab

export function makeTabViews(angle) {
  let tab, before = null, picked = false, own = false;
  const turn = work => { own = true; work(); own = false; };
  return {
    // The camera was sent somewhere, by this file or by him.
    changed() { if (!own) picked = true; },
    opened(next, item) {
      if (next !== tab) picked = false;
      tab = next;
      if (picked) return;
      const view = VIEWS[item ?? tab], back = before;
      if (view) { before ??= angle.spot; turn(() => angle.show(view)); }
      else if (back) { before = null; turn(() => angle.backTo(back)); }
    },
  };
}
