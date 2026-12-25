// Where the knuckle pads begin on the paint map of a batting glove, read off the glove itself: a design made of whole shapes stays between
// them and the cuff. A bigger hand has a bigger map, so its pads begin lower on it. `pieces` are all he wears; nothing without such a glove.
const ROUND = 1000;
export function padsBegin(pieces) {
  const pads = pieces.flatMap(({ surfaces }) => surfaces).find(({ color, map }) => map && color === 'batting_knuckles');
  return pads && { pads: Math.floor(ROUND * Math.min(...pads.uv.flat().map(([, v]) => v))) / ROUND };
}
