import { fan, flatLid, flatRing, mirrored, panel, panels, ringFromHalf, surface } from './shapes.mjs';

export const chest = {
  name: 'chest', joint: 'chest', group: 'both', slot: 'shirt',
  build(body, joints) {
    const t = body.torso, w = body.chestWidth, d = body.chestDepth;
    const shoulder = joints.at['shoulder.L'][0], drop = body.shoulderDrop;
    // Work down from the neck pivot. A wide sternum panel turns into the side
    // of the rib cage before the shoulder socket starts.
    function ribs(y, width, front, back) {
      return [[.58,1],[.88,.69],[1,.22],[.98,-.37],[.85,-.77],[.56,-1]]
        .map(([x,z]) => [x*width, y*t, z*(z > 0 ? front : back)]);
    }
    const lowerWidth = .45*w + .55*body.waistWidth;
    const lowerDepth = .45*d + .55*body.waistDepth;
    const hem = ribs(-.578, .155*lowerWidth, .120*lowerDepth, .108*lowerDepth);
    const barrel = ribs(-.285, .179*w, .146*d, .127*d);
    // The overhang covers the pivot. Its highest point stays inboard of the
    // arm, then the cloth turns down around the end of the shoulder.
    const ridge = [
      [.094*w,-.070*t,.111*d], [shoulder-.022*w,-drop+.048*t,.062*d],
      [shoulder+.015*w,-drop+.025*t,.029*d], [shoulder+.014*w,-drop+.024*t,-.036*d],
      [shoulder-.025*w,-drop+.051*t,-.067*d], [.098*w,.024*t,-.097*d],
    ];
    // Leave the sternum on one plane all the way up to the clavicles.
    const breast = ridge[0].map((v,i) => v + .35*(barrel[0][i]-v));
    const sockets = [
      breast, [shoulder-.019*w,-.138*t,.087*d],
      [shoulder+.032*w,-drop-.015*t,.034*d], [shoulder+.031*w,-drop-.018*t,-.042*d],
      [shoulder-.016*w,-.135*t,-.089*d], [.103*w,-.123*t,-.124*d],
    ];

    // The front point descends onto the breastbone. The rear stands upright
    // against the nape. Collar depth follows the head and neck on each build.
    const nw = body.headWidth * body.neckGirth, nd = body.headDepth * body.neckGirth;
    const foot = [[0,-.034,.348],[.227,.027,.258],[.391,.059,.114],
      [.452,.073,-.060],[.347,.075,-.262],[.172,.073,-.365],[0,.072,-.379]]
      .map(([x,y,z]) => [x*nw,y*t,z*nd]);
    const lip = foot.map(([x,y,z]) => [.94*x, y+.020*t, .94*z]);
    const facing = lip.map(([x,y,z]) => [.72*x, y-.041*t, .72*z]);
    const [a,b,c,e,f,g] = ridge;
    const [v,clavicle,sideFront,side,sideBack,nape,back] = foot;
    const yoke = [[a,clavicle,v], ...panel(a,b,sideFront,clavicle),
      [b,c,sideFront], ...panel(c,e,side,sideFront), [e,f,side],
      [f,sideBack,side], ...panel(f,g,nape,sideBack), [g,back,nape]];
    const across = p => [-p[0],p[1],p[2]];
    const cloth = [
      ...flatLid(hem).map(f => f.reverse()),
      ...panels(flatRing(hem),flatRing(barrel)), ...panels(flatRing(barrel),flatRing(sockets)),
      ...panels(flatRing(sockets),flatRing(ridge)), ...yoke, ...mirrored(yoke),
      [across(a),a,v], [g,across(g),back],
      ...fan(ringFromHalf(facing), [0,-.052*t,0]),
    ];
    const edge = [...panels(ringFromHalf(foot),ringFromHalf(lip)),
      ...panels(ringFromHalf(lip),ringFromHalf(facing))];
    return [surface('cloth',cloth,[1,1,1],joints.at.neck),
      surface('trim',edge,[1,1,1],joints.at.neck)];
  },
};
