// Which pieces a player is made of, and their surfaces. A piece is built again only when a number or a joint it is built from has changed; the head
// and all that is on it are built as one, by wear().
import { joints } from './pieces/body.mjs';
import { wear } from './pieces/wear.mjs';
import { PIECES, numbersOf, ofSlot, pieceNamed } from './pieces/pieces.mjs';
import { bodyOf } from './choices/player.mjs';
import { unchanged, watched } from './watched.mjs';

const ON_HEAD = ['head', 'eyes', 'brows', 'mouth', 'hair', 'beard', 'hat'];   // what wear() gives, each under the key of its choice
const CHOSEN = ['head', 'nose', 'eyes', 'brows', 'mouth', 'hair', 'beard', 'headwear', 'glove', 'bat', 'battinggloves'];   // slots that a choice fills
const ALWAYS = PIECES.filter(({ slot, group = 'both' }) => !CHOSEN.includes(slot) && group === 'both');
const CATCHER = PIECES.filter(({ slot, group }) => !CHOSEN.includes(slot) && group === 'catcher');
const JOINTED = PIECES.filter(piece => piece.joints);   // these bring joints of their own: fingers, toes

// What a hand can wear, from the skin outward. A piece that covers the hands hides everything under it on its own side.
const HAND_LAYERS = ['hands', 'battinggloves', 'glove'];
const layer = piece => HAND_LAYERS.indexOf(piece.slot), sideOf = piece => piece.joint.split('.')[1];
const hides = (over, under) => over.covers === 'hands' && layer(under) >= 0 && layer(under) < layer(over) && sideOf(over) === sideOf(under);
const uncovered = pieces => pieces.filter(piece => !pieces.some(over => hides(over, piece)));

const grips = ({ name }) => /grip\.[LR]$/.test(name);   // handgrip.R, batting_grip.R
// A layer of the hands as it is worn: open, or on the side that holds the bat closed around its handle.
function handLayer(slot, bat) {
  const pieces = ofSlot(slot), closed = pieces.filter(piece => grips(piece) && bat && sideOf(piece) === sideOf(bat));
  return [...closed, ...pieces.filter(piece => !grips(piece) && !(closed.length && sideOf(piece) === sideOf(bat)))];
}

function piecesOn(player) {
  const chosen = key => player[key] === undefined || player[key] === 'none' ? [] : [pieceNamed(player[key])], [bat] = chosen('bat');
  return uncovered([...ALWAYS.filter(({ slot }) => slot !== 'hands'), ...(player.catcher === 'on' ? CATCHER : []), ...handLayer('hands', bat),
    ...(player.batting === 'on' ? handLayer('battinggloves', bat) : []), ...chosen('glove'), ...(bat ? [bat] : [])]);
}

// What is built together: the pieces, a name for the whole, and build(body, joints), which gives the surfaces of each piece.
function unitsOf(player) {
  const worn = Object.fromEntries(['nose', ...ON_HEAD].filter(part => player[part] !== 'none').map(part => [part, pieceNamed(player[part])]));
  const parts = ON_HEAD.filter(part => worn[part]);
  return [
    ...piecesOn(player).map(piece => ({ name: piece.name, pieces: [piece], build: (body, at) => [piece.build(body, at)] })),
    { name: Object.values(worn).map(({ name }) => name).join(' '), pieces: parts.map(part => worn[part]), build: (body, at) => { const made = wear(body, at, worn); return parts.map(part => made[part]); } },
  ];
}

// The joints of the body and those that pieces bring along.
export function withJoints(body, { at, parent }) {
  for (const [name, joint] of JOINTED.flatMap(piece => Object.entries(piece.joints(body, { at, parent })))) { at[name] = joint.at; parent[name] = joint.parent; }
  return { at, parent };
}

// assemble(player) gives { at, parent, pieces, rebuilt }: the joints, and { id, name, slot, joint, surfaces } for each piece.
// With `lastOnly` it keeps no more than the player of its last call is made of.
export function makeAssembler({ lastOnly = false } = {}) {
  const kept = new Map();   // unit name -> { made, sizes, places }: what was built, and the numbers and joints it read
  return player => {
    const body = bodyOf(player), { at, parent } = withJoints(body, joints(body)), rebuilt = [], units = unitsOf(player);
    const pieces = units.flatMap(unit => {
      let last = kept.get(unit.name);
      if (!last || !unchanged(last.sizes, body) || !unchanged(last.places, at)) {
        const known = unit.pieces.length === 1 && numbersOf(unit.pieces[0]), sizes = new Map(known ? known.map(name => [name, body[name]]) : []), places = new Map();
        last = { sizes, places, made: unit.build(known ? body : watched(body, sizes), { at: watched(at, places), parent }) };
        kept.set(unit.name, last);
        rebuilt.push(...unit.pieces.map(({ name }) => name));
      }
      return unit.pieces.map((piece, i) => ({ id: piece.name, name: piece.name, slot: piece.slot, joint: piece.joint, surfaces: last.made[i] }));
    });
    if (lastOnly) {   // only now that all of him is built: a build that throws takes nothing away
      const names = new Set(units.map(({ name }) => name));
      for (const name of kept.keys()) if (!names.has(name)) kept.delete(name);
    }
    return { at, parent, pieces, rebuilt };
  };
}
// The one that the figures of the game take their pieces from, for as long as the page lives: at the plate and on the bases he is made of the same
// ones, so what is built for the first figure is there for the second. A figure only reads them.
export const assembleFigure = makeAssembler({ lastOnly: true });
