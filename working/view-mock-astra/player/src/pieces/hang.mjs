import { handwear } from './shapes.mjs';

// How everything worn on the hand hangs there. A piece is scaled evenly
// by `size` about the middle of its heel, which goes to `heel`, inches from the wrist, and is turned by `tilt` about its own width; then
// `cant` turns the pocket about the forearm, to where the bare palm looks, and `lean` swings the fingers sideways. Radians. A glove's
// pocket leans up in the glove and a mitt's looks straight out of it, so each kind has its own turn.
export const HANG = {
  glove: { cant:-2.000, lean:.100, tilt:.360, heel:[0,-.70,0], size:1 },
  mitt:  { cant:-1.600, lean:-.080, tilt:.100, heel:[0,-.45,0], size:.92 },
};
// What a piece worn here hides: nothing of this slot is drawn on the piece's own side.
const covers = 'hands';
const heelMiddle = [0,0,1.5];

function seated(faces, { tilt, heel, size }) {
  const c = Math.cos(tilt), s = Math.sin(tilt);
  return faces.map(face => face.map(p => {
    const [x,y,z] = p.map((v,i) => size*(v-heelMiddle[i]));
    return [x+heel[0], y*c - z*s + heel[1], y*s + z*c + heel[2]].map(v => v*.0254);
  }));
}

// A piece of one of the kinds above from `parts`, which returns surfaces [{ color: faces }] in the glove's inches.
export function handPiece(name, group, kind, parts) {
  return { name, joint:'wrist.L', group, slot:'glove', covers,
    build(body, joints, side = 'L', { cant, lean, ...seat } = HANG[kind]) {
      return parts().filter(part => Object.values(part)[0].length).flatMap(part => handwear(body, joints, side, { cant, lean },
        Object.fromEntries(Object.entries(part).map(([color, faces]) => [color, seated(faces, seat)]))));
    } };
}
