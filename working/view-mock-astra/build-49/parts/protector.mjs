import { backedPatch, mirrored, paddedSurface, panels, surface } from './shapes.mjs';

const both = half => [...half,...mirrored(half)];
const unit = [1,1,1];

// Rows describe the broad frontal plane, its beveled corner and the swept wing.
// Heights follow the torso from the hip to the collar.
function padRow(t, width, height, rise, front, fall) {
  return [[0,height*t,front],[.61*width,height*t,front],
    [width,(height+rise)*t,front-fall]];
}

function molded(half, inset) {
  const face = both(half);
  return [...face,...backedPatch(face,inset)];
}
const padBack = ([x,y,z]) => [.975*x,y,z-.012];

function frontPad(rows) {
  const sections = rows.map(row => {
    const half = row.slice(1);
    return [...mirrored([half])[0],...half];
  });
  const face = sections.slice(1).flatMap((s,i)=>panels(sections[i],s));
  return [...face,...backedPatch(face,padBack)];
}

export const protector = {
  name:'protector', joint:'chest', group:'catcher', slot:'catcher_chest',
  build(body,joints) {
    const t = body.torso, w = body.chestWidth, d = body.chestDepth;
    const shoulder = body.shoulderWidth/2, g = body.armGirth;
    const ribW = .45*w+.55*body.waistWidth, ribD = .45*d+.55*body.waistDepth;
    const origin = joints.at.pelvis;
    const hem = padRow(t,Math.min(.157*w,.157*ribW,shoulder-.076*g),.407,.057,.121*ribD+.024,.019*d);
    const groove = padRow(t,Math.min(.158*w,shoulder-.076*g),.574,.044,.138*d+.019,.018*d);
    
    const upperRoll = groove.map(([x,y,z])=>[x,y+.022*t,z+.009]);
    const pec = padRow(t,Math.min(.143*w,shoulder-.080*g),.744,.038,.145*d+.021,.012*d);
    const collarWidth = .076*body.neckGirth;
    const neckline = [[0,.901*t,.138*d],[.62*collarWidth,.901*t,.138*d],
      [collarWidth+.014, .972*t,.108*d]];
    const plate = frontPad([hem,groove,upperRoll,pec,neckline]);

    // A high shoulder saddle bridges the plate to the harness over the sleeve pivot.
    const pivot = t-body.shoulderDrop;
    const capFront = [neckline[2],[shoulder-.075*g,pivot+.019*g,.130*d],
      [shoulder-.016*g,pivot+.087*g,.076*d],[shoulder+.066*g,pivot+.073*g,.044*d]];
    const capCrest = [[collarWidth+.014,1.042*t,.056*d],
      [shoulder-.074*g,pivot+.048*g,.036*d],[shoulder-.019*g,pivot+.083*g,-.011*d],
      [shoulder+.066*g,pivot+.058*g,-.022*d]];
    const capRear = [[collarWidth+.025,1.048*t,-.065*d],
      [shoulder-.070*g,1.043*t,-.073*d],[shoulder-.046*g,1.040*t,-.072*d],
      [shoulder+.040*g,pivot+.029*g,-.063*d]];
    const eave = [[shoulder+.083*g,pivot+.012*g,.054*d],
      [shoulder+.083*g,pivot+.002*g,-.018*d],[shoulder+.056*g,pivot+.003*g,-.058*d]];
    const cap = [...panels(capFront,capCrest),...panels(capCrest,capRear),
      ...panels(eave,[capFront[3],capCrest[3],capRear[3]]),
      [pec[2],capFront[1],capFront[0]]];
    const saddles = paddedSurface(both(cap),.008*g);

    // A continuous Y on each half meets its reflection at the central back junction.
    const strap = (x,y,z,width) => [[x-width/2,y*t,z],[x+width/2,y*t,z]];
    const upper = strap(collarWidth+.041,1.035,-.066*d,.033);
    const scapula = strap(.098*w,.987,-.115*d,.034);
    const back = strap(.073*w,.867,-.132*d,.034);
    
    const cross = [[0,.701*t,-.133*d],[.025*w,.728*t,-.133*d]];
    const middle = [[0,.649*t,-.130*d],[.024*w,.659*t,-.131*d]];
    const lower = strap(.106*ribW,.533,-.119*ribD,.035);
    const corner = [[.146*ribW,.465*t,-.085*ribD],[.145*ribW,.530*t,-.089*ribD]];
    const side = [[.167*ribW,.465*t,-.008*d],[.169*ribW,.530*t,-.009*d]];
    const end = [[hem[2][0]-.004,.474*t,hem[2][2]],[groove[2][0]-.005,.535*t,groove[2][2]+.004]];
    const ribbons = [...panels(upper,scapula),...panels(scapula,back),...panels(back,cross),
      ...panels(cross,middle),...panels(middle,lower),...panels(lower,corner),
      ...panels(corner,side),...panels(side,end)];
    const harness = molded(ribbons,([x,y,z])=>[x*.974,y-.001,z*.968]);
    return [surface('navy',[...plate,...saddles],unit,origin),surface('steel',harness,unit,origin)];
  },
};

export const protector_belly = {
  name:'protector_belly', joint:'spine', group:'catcher', slot:'catcher_abdomen',
  build(body,joints) {
    const t = body.torso, w = body.waistWidth, d = body.waistDepth;
    const ribW = .45*body.chestWidth+.55*w, ribD = .45*body.chestDepth+.55*d;
    const tip = padRow(t,.062*w,.102,.040,.112*d+.014,.006);
    const lower = padRow(t,.111*w,.207,.042,.112*d+.023,.021*d);
    const valley = padRow(t,.136*w,.300,.048,.113*d+.012,.035*d);
    const roll = valley.map(([x,y,z])=>[x,y+.018*t,z+.009]);
    const belly = padRow(t,Math.min(.151*ribW,body.shoulderWidth/2-.073*body.armGirth),.406,.05,.121*ribD+.013,.038*ribD);
    const tongue = padRow(t,Math.min(.147*ribW,body.shoulderWidth/2-.078*body.armGirth),.566,.037,.130*ribD+.011,.039*ribD);
    const face = frontPad([tip,lower,valley,roll,belly,tongue]);
    return [surface('navy',face,unit,joints.at.pelvis)];
  },
};










