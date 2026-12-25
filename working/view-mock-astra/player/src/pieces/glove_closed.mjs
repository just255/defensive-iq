import { fieldingGlove, webAt } from './glove.mjs';
import { panel } from './shapes.mjs';

// One solid sheet on the same line as the open web: four panels with three grooves between them.
export function closedWeb() {
  const us = [0,.34,.68,1], front = [[0,.02],[.23,.02],[.26,-.12],[.29,.02],[.48,.02],[.51,-.12],[.54,.02],[.73,.02],[.76,-.12],[.79,.02],[1,.08]];
  const outline = [...front, [1,-.26], [0,-.26]]; // [height, how far toward the ball], up the front and down the back
  const end = u => [webAt(u,0,.02), webAt(u,1,.08), webAt(u,1,-.26), webAt(u,0,-.26)]; // flat, and mostly inside the finger
  return [end(0), end(1).reverse(), ...outline.flatMap(([v,off], j) => us.slice(1).flatMap((u,i) => {
    const [w,out] = outline[(j+1)%outline.length];
    return panel(webAt(us[i],v,off), webAt(u,v,off), webAt(u,w,out), webAt(us[i],w,out));
  }))];
}

export const glove_closed = fieldingGlove('glove_closed', 'option', closedWeb);
