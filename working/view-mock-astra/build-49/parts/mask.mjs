import { backedPatch, fan, gatheredStrip, headScale, mirrored, panel, panels, surface } from './shapes.mjs';

const both = half => [...half, ...mirrored(half)];
const brow = [[0,.696,.559],[.68,.685,.516],[1.09,.61,.253],
  [1.20,.58,-.134],[.91,.606,-.399],[0,.61,-.53]];
const shoulder = [[0,.925,.441],[.58,.926,.407],[.985,.867,.239],
  [1.086,.857,-.149],[.808,.871,-.368],[0,.90,-.454]];
const top = [[0,1.08,.237],[.54,1.067,.208],
  [.78,1.041,-.126],[.57,1.032,-.288],[0,1.051,-.338]];
const jaw = [[0,-.041,.504],[.40,-.031,.493],[.78,.024,.305],
  [1.00,.139,-.113],[.890,.233,-.395],[0,.254,-.472]];
const chin = [[0,.089,.598],[.41,.095,.582],[.82,.195,.413],[1.105,.283,.218]];
const temple = [1.16,.488,.17];
const shell = both([...panels(brow,shoulder),...gatheredStrip(shoulder,top,[0,1,1,2,3,4]),...fan(top,[0,1.104,-.047]),
  ...panels(jaw.slice(0,3),chin.slice(0,3)), ...panel(jaw[2],jaw[3],chin[3],chin[2]),
  [jaw[3],temple,chin[3]], [jaw[3],brow[3],temple], [temple,brow[3],brow[2]],
  ...panels(jaw.slice(3),brow.slice(3))]);

// The perimeter follows the actual cut of the shell, including the return at the temple.
const outside = [chin[0],chin[1],chin[2],chin[3],temple,brow[2],brow[1],brow[0]];
const opening = [[0,.132,.605],[.374,.139,.590],[.765,.223,.439],
  [1.034,.308,.255],[1.089,.483,.214],[1.023,.574,.294],[.65,.637,.531],[0,.646,.570]];
const frame = both(panels(outside,opening));

export const mask = {
  name:'mask', joint:'head', group:'catcher', slot:'headwear',
  build(body,joints) {
    const scale = headScale(body), origin = joints.at.head;
    const lining = ([x,y,z]) => [.966*x,.982*y+.004,.974*z];
    const steel = [...frame,...backedPatch(frame,([x,y,z]) => [.929*x,y,z-.051])];
    // Cross rails follow the wrap of the face, with a broad flat central span.
    function rail(height, tip, sideX, sideZ) {
      const half = [[.66,height,tip],[sideX,height,sideZ]];
      const edge = [...mirrored([half])[0],...half];
      const front = panels(edge,edge.map(([x,y,z]) => [x,y+.047,z]));
      steel.push(...front,...backedPatch(front,([x,y,z]) => [.95*x,y,z-.058]));
    }
    rail(.361,.662,1.106,.212);
    rail(.183,.620,.817,.422);
    function upright(edge, width, center) {
      const face = panels(edge.map(([x,y,z]) => [x-width,y,z]), edge.map(([x,y,z]) => [x+width,y,z]))
        .map(f => f.reverse());
      // edge travels upward; the offset across it is toward +x.
      const front = center ? face : both(face);
      steel.push(...front,...backedPatch(front,([x,y,z]) => [x,y,z-.054]));
    }
    upright([[0,.101,.608],[0,.383,.675],[0,.675,.574]],.066,true);
    upright([[.39,.108,.596],[.813,.386,.607],[.63,.661,.545]],.072,false);
    const inside = backedPatch(shell,lining);
    return [surface('navy',shell,scale,origin),surface('trim',inside,scale,origin),
      surface('steel',steel,scale,origin)];
  },
};


