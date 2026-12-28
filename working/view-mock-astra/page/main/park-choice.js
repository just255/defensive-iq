// ---- Which park he plays in ----
// Original park, a ready one, or one he built. The shelf keeps the pick and his own parks on the phone, and the builder's page keeps them on the
// same one (park/parks.mjs). `parkScene` shows what is picked, `park-setting.js` has the row.
const parkChoice = (() => {
  // The shelf warns by itself when the phone gives or keeps nothing. The game changes no park of his, so there is no loss to tell him of here.
  const shelf = makeShelf(deviceStore, () => {});
  let picked = shelf.picked, isKept = true;
  const others = () => [...PARKS, ...shelf.all()];
  // The park with this id, as the phone has it now. Null is today's park, and so is one that is gone.
  const find = id => others().find(park => park.id === id) ?? null;
  return {
    get id() { return picked; },
    // Whether the phone kept his last pick.
    get isKept() { return isKept; },
    get isLost() { return picked !== TODAY && !find(picked); },
    get list() { return [{ id: TODAY, name: 'Original park' }, ...others().map(({ id, name }) => ({ id, name }))]; },
    find,
    // A pick that cannot be kept still counts until the page closes, and Settings says so.
    choose(id) {
      picked = id;
      isKept = shelf.pick(id);
      if (!isKept) console.warn(`The park ${id} was not saved as the pick`);
    },
    reread() {
      picked = shelf.picked;
      isKept = true;
    }
  };
})();
