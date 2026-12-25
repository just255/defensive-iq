import { aroundFront, bar } from './shapes.mjs';

// A thick tab: it comes out from behind the last lace bar and stands up against the front of the sock, its corners lower and
// farther back. Low and high edge of the outer face, then of the inner one.
export function tongue(b, { point }) {
  const at = point(.9);
  const sections = [
    [[.046,.389,.445],[.041,.446,.408],[.039,.447,.362],[.044,.350,.385]],
    [[.092,.358,.420],[.085,.427,.366],[.081,.427,.322],[.086,.335,.345]],
  ].map(section => section.map(at));
  const lines = [0,1,2,3].map(i => aroundFront(sections.map(s => s[i])));
  return bar(lines[0].map((_,k) => lines.map(line => line[k])));
}
