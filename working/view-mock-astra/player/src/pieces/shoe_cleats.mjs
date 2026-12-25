import { BALL } from './shoe_last.mjs';
import { bothSides, lerp, panels } from './shapes.mjs';

// Four pairs: the place of the middle, how wide the base is, and how far the tip hangs above the ground.
const PAIRS = [[.068,.888,.056,.011],[.100,.753,.064,0],[.077,.205,.064,0],[.071,.085,.060,0]];

// A tapered block from the sole down to its tip.
function pair({ point, under }, [x,z,size,tip]) {
  const at = point();
  const sole = p => {
    const i = Math.max(1, under.findIndex(q => q[2] <= p[2])), [front,back] = [under[i-1], under[i]];
    return [p[0], lerp(front, back, (p[2]-front[2])/(back[2]-front[2]))[1], p[2]];
  };
  const ring = (k, y) => [[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,v]) => at([x+u*k*size/2, y, z+v*k*size/2]));
  const base = ring(1,0).map(sole), foot = ring(.76,tip), close = r => [...r, r[0]];
  return bothSides([...panels(close(foot), close(base)), [...foot].reverse(), base]);
}

export const cleatsToe = (b, form) => PAIRS.filter(p => p[1] > BALL).flatMap(p => pair(form, p));
export const cleatsRear = (b, form) => PAIRS.filter(p => p[1] < BALL).flatMap(p => pair(form, p));
