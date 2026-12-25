import { fan, lerp, panels, sectionLid, standOff } from './shapes.mjs';

// The leather over the fingers and the thumb. Each ring of the bare digit has five corners: two edges on its back, one toward the little
// finger, one on the palm side, one toward the thumb.
const LEATHER = .0013, INNER = .0010, TIP = .0019;  // the tip stands off more, which squares it
const EDGES = ['back','back','side','palm','side'];
const BREAK = .0048;       // how far a flex break runs from a knuckle toward the tip
const END = [.0024,.80];   // the leather ends this far past the fingertip, drawn in to this share
const MARGIN = .008;       // how far inside its lane a finger stays, in u

const thickness = tip => EDGES.map(edge => edge === 'palm' ? INNER : tip ? TIP : LEATHER);
const middle = ring => [0,1,2].map(k => ring.reduce((s,p) => s+p[k], 0)/ring.length);
const far = (p, q) => Math.hypot(...p.map((v,i) => v-q[i]));

// One digit's three parts, each { back, breaks, side, palm }: faces from the wrist, all but the palm's with their place on the map, so that what
// is painted across the back goes on around the sides and over the tip. A finger keeps to its `lane`, from u to u, beyond its first
// part: there a design is drawn for each finger by itself. The thumb, which grows out of the side of the hand, is `apart`: in its lane from its root.
export function digitLeather({ centers, rings, inside }, map, back, lane, apart) {
  const skins = rings.map((ring, n) => standOff(ring, thickness(n === 3))), mids = skins.map(middle);
  const last = mids[3].map((v,k) => (v-mids[2][k])/far(mids[3],mids[2]));
  const end = skins[3].map(p => lerp(mids[3],p,END[1]).map((v,k) => v + END[0]*last[k]));
  // How far down the hand each ring lies, along the bend of the finger.
  const down = [-mids[0][1]];
  for (let n = 1; n < 4; n++) down.push(down[n-1]+far(mids[n],mids[n-1]));
  const spots = (ring, along) => {
    const own = ring.map(p => back(p[2],along)), us = own.map(([u]) => u), low = Math.min(...us), high = Math.max(...us);
    const share = apart ? 1 : Math.max(0,Math.min(1,(along-down[0])/(down[1]-down[0]))), fit = Math.min(1,(lane[1]-lane[0]-2*MARGIN)/(high-low));
    return own.map(([u,v]) => [u+share*((lane[0]+lane[1])/2+fit*(u-(low+high)/2)-u),v]);
  };
  const laid = (ring, along) => { spots(ring,along).forEach((spot, i) => map.at(ring[i],spot)); return ring; };

  const middleSpot = ring => { const uv = map.of(ring); return [0,1].map(k => uv.reduce((sum,spot) => sum+spot[k],0)/uv.length); };

  return centers.map((_, i) => {
    const part = { back: [], breaks: [], side: [], palm: [] }, long = far(mids[i],mids[i+1]);
    const place = (edge, broken) => part[EDGES[edge] !== 'back' ? EDGES[edge] : broken ? 'breaks' : 'back'];
    const wall = (from, to, broken) => EDGES.forEach((_, e) => {
      const f = (e+1)%5;
      place(e,broken).push(...panels([to[e],to[f]], [from[e],from[f]]));
    });
    const base = laid(skins[i],down[i]), tip = laid(skins[i+1],down[i+1]);
    // The fold inside a knuckle comes to view when it bends, and is part of the break.
    const fold = (ring, point, along, outward) => fan([...ring,ring[0]], map.at(point.slice(), middleSpot(ring))).forEach((face, e) => place(e,true).push(outward ? face : face.reverse()));
    if (i) {
      const edge = laid(base.map((p,k) => lerp(p,tip[k],BREAK/long)), down[i]+BREAK);
      wall(base, edge, true);
      wall(edge, tip, false);
      fold(base, inside[2*i-1], down[i], true);
    } else {
      wall(base, tip, false);
      part.side.push(...sectionLid([...base,base[0]]));
    }
    if (i < 2) fold(tip, inside[2*i], down[i+1], false);
    else {
      const close = laid(end,down[3]+END[0]);
      wall(tip, close, false);
      part.side.push(...sectionLid([...close,close[0]]).map(face => face.reverse()));
    }
    return part;
  });
}
