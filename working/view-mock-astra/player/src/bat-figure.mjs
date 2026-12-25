// The drawn bat, a mesh of its own beside the figure's: as long as it was modeled, whoever holds it. Its origin is the knob's end and its tip lies along +y.
import { stillMesh } from './figure-mesh.mjs';
import { HANDLE_WAY } from './motion/hold.mjs';
import { after, turnTo } from './motion/turns.mjs';
import { bar } from './pieces/bat.mjs';
import { pieceNamed } from './pieces/pieces.mjs';

const IN_HAND = turnTo([0, 1, 0], HANDLE_WAY);   // how it lies in the bottom hand

// The bat of `look`, in his colors. `length` is from the knob's end to the tip, in meters. show(knob, handTurn) puts it where a pose has it: the
// place of its knob, and the turn of the bottom hand's wrist. So it rolls with the hand, as a bat held tight does.
export function batFigure(look) {
  const piece = pieceNamed(look.bat), surfaces = bar(piece.name), { mesh, ...worn } = stillMesh([{ ...piece, surfaces }], look);
  return {
    mesh, ...worn, length: Math.max(...surfaces.flatMap(({ points }) => points.map(([, along]) => along))),
    show(knob, handTurn) { mesh.position.fromArray(knob); mesh.quaternion.fromArray(after(handTurn, IN_HAND)); },
  };
}
