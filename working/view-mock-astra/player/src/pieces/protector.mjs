import { backedPatch, lerp, mirrored, paddedSurface, panels, shoulders, surface, trunk } from './shapes.mjs';
import { grown, growth } from './muscles.mjs';
import { upperArm } from './arm.mjs';
import { HOLD, degrees } from './bat_hold.mjs';
import { chest } from './chest.mjs';
import { cross, laidOver, less, sized, strapOn } from './laid.mjs';

const both = half => [...half,...mirrored(half)];
const unit = [1,1,1];

// Rows describe the broad frontal plane, its beveled corner and the swept wing. They stand `lift` off the jersey, whatever
// is under it; `edge` lifts the wing alone, where a slanting rim would cut the shirt. Heights follow the torso from the hip to the collar.
function padRow(body, height, rise, lift, narrow = 1, edge = .006) {
  const [panel] = trunk(body,height), [,corner,flank] = trunk(body,height+rise);
  return [[Math.min(.61*flank[0],panel[0])*narrow,panel[1],panel[2]+lift],
    [lerp(corner,flank,.45)[0]*narrow,corner[1],lerp(panel,corner,narrow)[2]+.006+.45*lift+edge]];
}

const padBack = ([x,y,z]) => [.975*x,y,z-.012];

function frontPad(rows) {
  const sections = rows.map(half => {
    return [...mirrored([half])[0],...half];
  });
  const face = sections.slice(1).flatMap((s,i)=>panels(sections[i],s));
  return [...face,...backedPatch(face,padBack)];
}

// The left half of what the protector lies on, from the hip's height: the shirt, and the sleeve, turned out as far as he stands with it.
function jersey(body, joints) {
  const [ox,oy,oz] = joints.at.pelvis, [sx,sy] = joints.at['shoulder.L'], turn = degrees.z(HOLD.armOut);
  const facesOf = (piece, place = p => p) => piece.build(body,joints).filter(({ color }) => color === 'cloth')
    .flatMap(({ points, faces }) => { const own = points.map(p => { const [x,y,z] = place(p); return [x-ox,y-oy,z-oz]; }); return faces.map(face => face.map(i => own[i])); });
  return { shirt: facesOf(chest), sleeve: facesOf(upperArm('L'),([x,y,z]) => { const [u,v,w] = turn([x-sx,y-sy,z]); return [u+sx,v+sy,w]; }) };
}
// The left half of the straps, which lie on the shirt: one comes from under the cap down to the spine, the other goes from there around
// his side to under the plate, whose edge is at `front`. Each is what lies between two parallel planes, so its edges are straight.
const STRAP = .032, STRAP_LIFT = .005, CROSS = .690, RIBS = [.545,.505]; // where they meet on the spine, and where the lower one is behind and in front, as shares of the torso
function harness(body, shirt, capRear, front) {
  const t = body.torso, between = (place, normal) => [-1,1].map(side => [place.map((v,k) => v-side*STRAP/2*normal[k]),normal.map(v => side*v)]);
  const left = [[0,0,0],[1,0,0]], spine = [0,CROSS*t,trunk(body,CROSS).at(-1)[2]];
  const top = capRear[0].map((v,k) => (v+capRear[1][k])/2), [x,,behind] = trunk(body,RIBS[0])[3];
  const down = between(spine,sized(cross(less(top,spine),[0,0,1])));
  const around = between(spine,sized(cross(less([x,RIBS[0]*t,behind],spine),less([x,RIBS[1]*t,front],spine))));
  return [...strapOn(shirt,[left,[[0,0,top[2]+.045],[0,0,-1]],[[0,CROSS*t-STRAP/2,0],[0,1,0]],...down],STRAP_LIFT),
    ...strapOn(shirt,[left,[[0,0,front],[0,0,-1]],...around],STRAP_LIFT)];
}
// The cap's planes: rows of four corners from the collar to the lip, in front, over the crest and behind, and before them all one corner lower in front.
const CAP = [...[0,1].flatMap(r => [0,1,2].flatMap(i => { const a = 1+4*r+i; return [[a,a+1,a+5],[a,a+5,a+4]]; })),[0,2,1]];

export const protector = {
  name:'protector', joint:'chest', group:'catcher', slot:'catcher_chest',
  build(body,joints) {
    const t = body.torso;
    const shoulder = body.shoulderWidth/2, g = growth(body,'upperArm','outer',.2);
    const { ridge: [clavicle,nape] } = shoulders(body);
    const origin = joints.at.pelvis;
    const hem = padRow(body,.410,.056,.009), lowerFace = padRow(body,.447,.050,.034), upperFace = padRow(body,.594,.043,.035);
    const groove = padRow(body,.631,.047,.012), pecBase = padRow(body,.653,.045,.013), pec = padRow(body,.693,.035,.034);
    const breast = padRow(body,.838,.020,.030);
    // The center dips at the neck while the two outer corners climb to the yoke.
    const neckline = [[grown(body,'neck',[.055,0,.05],.9)[0],.905*t,breast[0][2]-.008],[clavicle[0]-.006,clavicle[1]-.012*t,clavicle[2]+.024]];
    // The cap of the shoulder lies on the jersey and on the sleeve as it hangs, all the way from the collar to its lip, and in front it runs
    // down to the plate. The lip is short, so that a raised sleeve can come out from under it.
    const pivot = t-body.shoulderDrop, over = .034*g, aims = [
      [shoulder-.022,.880*t,.078*g],
      neckline[1],[shoulder-.024,pivot+.014,.066*g],[shoulder+.026*g,pivot+.008,.064*g],[shoulder+.069*g,pivot-.012*g,.046*g],
      [clavicle[0]-.012,1.030*t+.012,.004],[shoulder-.026,pivot+over+.020,.002],[shoulder+.024*g,pivot+over+.012,.002],[shoulder+.074*g,pivot-.004*g,.001],
      [nape[0],nape[1]+.012,nape[2]-.010],[shoulder-.027,pivot+.016,-.068*g],[shoulder+.024*g,pivot+.010,-.062*g],[shoulder+.067*g,pivot-.012*g,-.046*g],
    ];
    const { shirt, sleeve } = jersey(body,joints), laid = laidOver([...shirt,...sleeve],[shoulder-.045,pivot-.060,-.004],aims,CAP,.0085), capRear = laid.slice(9);
    neckline[1] = laid[1];
    const cap = [...CAP.map(plane => plane.map(i => laid[i])),[breast[1],laid[0],laid[1]]];
    const saddles = paddedSurface(both(cap),.013), plate = frontPad([hem,lowerFace,upperFace,groove,pecBase,pec,breast,neckline]);
    return [surface('navy',[...plate,...saddles],unit,origin),surface('steel',both(harness(body,shirt,capRear,groove[1][2])),unit,origin)];
  },
};

export const protector_belly = {
  name:'protector_belly', joint:'spine', group:'catcher', slot:'catcher_abdomen',
  build(body,joints) {
    const row = (...at) => padRow(body,...at);
    const face = frontPad([row(.190,.020,.014,.45,.014),row(.275,0,.030,.88,.015),row(.338,.046,.033),row(.397,.054,.010),row(.520,.048,.007,.95)]);
    return [surface('navy',face,unit,joints.at.pelvis)];
  },
};
