import { backedPatch, mirrored, paddedSurface, panels, surface } from './shapes.mjs';

const both = half => [...half,...mirrored(half)];
const unit = [1,1,1];

// Rows describe the broad frontal plane, its beveled corner and the swept wing.
// Heights follow the torso from the hip to the collar.
function padRow(t, width, height, rise, front, fall) {
  return [[.61*width,height*t,front],
    [width,(height+rise)*t,front-fall]];
}

function molded(half, inset) {
  const face = both(half);
  return [...face,...backedPatch(face,inset)];
}
const padBack = ([x,y,z]) => [.975*x,y,z-.012];

function frontPad(rows) {
  const sections = rows.map(half => {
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
    const hem = padRow(t,.151*ribW,.410,.056,.130*ribD+.009,.049*ribD);
    const lowerFace = padRow(t,.166*ribW,.447,.050,.134*ribD+.034,.048*ribD);
    const upperFace = padRow(t,.171*w,.594,.043,.141*d+.035,.048*d);
    const groove = padRow(t,.169*w,.631,.047,.142*d+.010,.046*d);
    const pecBase = padRow(t,.170*w,.653,.045,.144*d+.012,.045*d);
    const pec = padRow(t,.175*w,.693,.035,.145*d+.038,.047*d);
    const breast = padRow(t,.181*w,.838,.037,.136*d+.032,.043*d);
    const collarWidth = .076*body.neckGirth;
    // The center dips at the neck while the two outer corners climb to the yoke.
    const neckline = [[.69*collarWidth,.899*t,.141*d],
      [.101*w,.958*t,.122*d]];
    const plate = frontPad([hem,lowerFace,upperFace,groove,pecBase,pec,breast,neckline]);

    // Trace the fixed jersey yoke to its sleeve socket. Keep the outer lip
    // short so that a raised sleeve can rotate out from under the shell.
    const pivot = t-body.shoulderDrop;
    const capFront = [neckline[1],[shoulder-.021*w,pivot+.045*t+.011,.074*d],
      [shoulder+.021*w,pivot+.018*t+.008,.042*d]];
    const capCrest = [[collarWidth+.006,1.064*t+.014,.009*d],
      [shoulder-.022*w,pivot+.050*t+.016,.004*d],
      [shoulder+.022*w,pivot+.024*t+.013,.002*d]];
    const capRear = [[collarWidth+.022,1.027*t+.014,-.097*d],
      [shoulder-.023*w,pivot+.050*t+.012,-.077*d],
      [shoulder+.020*w,pivot+.022*t+.009,-.047*d]];
    const lip = [[shoulder+.048*g,pivot-.014*g,.051*g],
      [shoulder+.051*g,pivot-.008*g,.001*g],[shoulder+.046*g,pivot-.014*g,-.048*g]];
    const cap = [...panels(capFront,capCrest),...panels(capCrest,capRear),
      ...panels(lip,[capFront[2],capCrest[2],capRear[2]]),
      ...panels([breast[1],[shoulder-.014*w,.895*t,.102*d]],[capFront[0],capFront[1]])];
    const saddles = paddedSurface(both(cap),.006);
    // A continuous Y on each half meets its reflection at the central back junction.
    const strap = (x,y,z,width) => [[x-width/2,y*t,z],[x+width/2,y*t,z]];
    const upper = [.12,.58].map(f => capRear[0].map((v,i) => v+f*(capRear[1][i]-v)));
    const scapula = strap(.098*w,.987,-.115*d,.034);
    const back = strap(.073*w,.867,-.132*d,.034);
    
    const cross = [[0,.701*t,-.133*d],[.025*w,.728*t,-.133*d]];
    const middle = [[0,.649*t,-.130*d],[.024*w,.659*t,-.131*d]];
    const lower = strap(.106*ribW,.533,-.119*ribD,.035);
    const corner = [[.146*ribW,.465*t,-.085*ribD],[.145*ribW,.530*t,-.089*ribD]];
    const side = [[.167*ribW,.465*t,-.008*d],[.169*ribW,.530*t,-.009*d]];
    const end = [[hem[1][0]-.004,.474*t,hem[1][2]],[groove[1][0]-.005,.535*t,groove[1][2]+.004]];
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
    const tip = padRow(t,.065*w,.103,.036,.112*d+.012,.011*d);
    const lower = padRow(t,.120*w,.199,.047,.112*d+.033,.034*d);
    const faceTop = padRow(t,.146*ribW,.338,.046,.120*ribD+.033,.043*ribD);
    const valley = padRow(t,.150*ribW,.397,.054,.122*ribD+.010,.045*ribD);
    const tongue = padRow(t,.142*ribW,.540,.048,.127*ribD+.009,.043*ribD);
    const face = frontPad([tip,lower,faceTop,valley,tongue]);
    return [surface('navy',face,unit,joints.at.pelvis)];
  },
};
