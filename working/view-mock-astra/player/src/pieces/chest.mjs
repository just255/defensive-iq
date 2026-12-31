import { SEAM, fan, flatLid, girdle, lerp, mirrored, net, panel, rounded, shoulders, slenderness, surface, swell, trunk, tube, zip } from './shapes.mjs';
import { reach } from './neck.mjs';
import { groupAt, growth, lift, resting, tagged } from './muscles.mjs';

// All around from a front-to-back half that starts on the centerline and ends beside it, so the nape is flat.
const around = half => [...half, ...half.slice(1).reverse().map(([x,y,z]) => [-x,y,z]), half[0]];

// The front, from the seam up: how high each row stands, and how far each of its corners stands off the trunk's own section, outward
// and forward: the middle, the muscle's crown, the front corner, the turn, the bevel, the turn to the flank, the flank.
const ROWS = [.515,.585,.650,.715,.785,.865], CROWN = .5;
export const FRONT = [
  [[0,.0014],[.0034,.0013],[.0046,-.0015],[.0032,-.0029],[.0037,.0005],[.0002,.0012],[-.0011,.0075]],
  [[0,.0021],[.0048,.0025],[.0070,-.0010],[.0061,-.0030],[.0060,.0015],[.0043,.0025],[.0012,.0076]],
  [[0,-.0005],[.0031,.0008],[.0051,-.0027],[.0053,-.0055],[.0057,-.0007],[.0024,.0026],[.0024,.0108]],
  [[0,-.0064],[.0033,-.0030],[.0041,-.0087],[.0035,-.0086],[.0036,-.0044],[.0003,-.0010],[-.0002,.0081]],
  [[0,-.0027],[.0051,.0004],[.0080,-.0026],[.0064,-.0021],[.0010,.0068],[.0011,.0055],[.0032,.0055]],
  [[0,.0026],[.0068,.0025],[.0158,.0026],[.0165,.0021],[.0105,.0093],[.0026,.0052],[.0012,.0071]],
];
export const FALLS = [[0,1,1,0,1,0],[0,0,1,1,0,1],[0,0,1,1,1,0],[0,1,0,1,1,1],[0,0,0,0,0,1],[0,0,0,0,0,0]];
// Between the top row and the collar: three corners, from the neckline out to the shoulder.
export const YOKE = [[-.0136,-.0071,.0082],[-.0205,.0141,.0083],[-.0183,.0314,-.0070]];

// How far forward the foot of the collar's V stands, in meters: on the breastbone, whatever the head's size: the shirt under it folds when it stands further out.
const V_FOOT = .1005;

export const chest = {
  name: 'chest', joint: 'chest', group: 'both', slot: 'shirt',
  build(body, joints) {
    const t = body.torso;
    const rows = [SEAM,.590,.700].map(h => trunk(body,h)), pec = growth(body,'torso','front',.7);
    // Below the seam it runs on inside the abdomen, so that no edge shows when he bends.
    const inside = swell(trunk(body,.350),.93);
    const { slope, upper, tip: [tipFront,tipBack], end, yoke: [scapula,shoulderBlade] } = shoulders(body);

    // The collar: a V down to the breastbone, standing upright against the nape. It follows the head and neck of each build, but
    // for the V's foot, which follows the neck alone: with any slider every corner stands as far off the skin as it does at 1.
    const nw = body.headWidth, nd = body.headDepth, slender = resting(body,['neck','traps','chest']);
    const worn = ([x,y,z]) => { const p = [x,y-t,z], k = 1+(reach(body,p)-reach(slender,p))/Math.hypot(x,z); return [k*x,y,k*z]; };
    const foot = [[0,-.092,V_FOOT/nd],[.300,-.006,.315],[.480,.066,.060],[.500,.090,-.150],[.290,.094,-.375]]
      .map(([x,y,z]) => [x*slenderness(body)*nw,(1+y)*t,z*nd]);
    const lip = foot.map(([x,y,z],i) => worn(i === 0 ? [0,y+.044*t,z-.010] : [.87*x,y+.020*t,.91*z]));
    foot.forEach((p,i) => foot[i] = worn(p));
    const [v,front,sideFront,side,nape] = foot;
    const section = h => { const s = rounded(trunk(body,h)).slice(0,5), [,y,z] = s[0]; return [[0,y,z],[CROWN*s[0][0],y,z],...s]; };
    const fronts = [section(SEAM),...ROWS.map((h,r) => section(h).map(([x,y,z],i) => [x+FRONT[r][i][0],y,z+pec*FRONT[r][i][1]]))];
    const top = fronts.at(-1), flank = fronts.map(row => row.at(-1));
    const [,,,capBack,blade,spine] = upper, capFront = top.at(-1), throat = lerp(v,front,.5);
    const yoke = [[top[2],front,.50],[top[3],sideFront,.42],[top[4],tipFront,.38]]
      .map(([a,b,f],i) => lerp(a,b,f).map((p,k) => p+YOKE[i][k]*(k === 2 ? pec : 1)));
    // The traps carry the shoulder: its ridge from collar to tip is straight at 1 and rises between them as they grow.
    const crest = ([a,b]) => { const [x,y,z] = lerp(a,b,.5); return [x,y+lift(body,'crest'),z]; }, crestFront = crest([sideFront,tipFront]), crestBack = crest([side,tipBack]);
    // Each plane's group, by its height and direction on the trunk.
    const on = (h, degrees, faces) => tagged(faces,groupAt('torso',h,degrees)), heights = [SEAM,...ROWS], behind = [...rows,slope,upper], up = [SEAM,.59,.70,.78,.865];
    const half = [
      ...net(fronts,FALLS).map((face,n) => on((heights[Math.floor(n/12)]+heights[Math.floor(n/12)+1])/2,[5,20,35,46,58,70][(n>>1)%6],[face])[0]),
      ...on(.6,90,zip(flank,behind.map(row => row[3]))),
      ...net(behind.map(row => row.slice(3))).map((face,n) => on((up[n>>2]+up[(n>>2)+1])/2,[117,142][(n>>1)%2],[face])[0]),
      ...on(.9,30,[[top[0],top[1],v], [top[1],throat,v], ...net([top.slice(1,5),[throat,...yoke]]), [top[4],top[5],yoke[2]], [top[5],capFront,yoke[2]], [capFront,tipFront,yoke[2]],
        [throat,yoke[0],front], [yoke[0],yoke[1],front]]),
      ...on(.97,60,[[yoke[1],sideFront,front], [yoke[1],yoke[2],sideFront], [yoke[2],crestFront,sideFront], [yoke[2],tipFront,crestFront]]),
      ...tagged(fan([capFront,capBack,tipBack,tipFront,capFront],end),'delts'),
      ...on(1,90,[...panel(tipFront,tipBack,crestBack,crestFront), ...panel(crestFront,crestBack,side,sideFront)]),
      ...on(.95,140,[[capBack,blade,tipBack], [blade,scapula,tipBack], ...panel(blade,spine,shoulderBlade,scapula),
        [tipBack,scapula,crestBack], [crestBack,scapula,side], ...panel(scapula,shoulderBlade,nape,side)]),
    ];
    const across = ([x,y,z]) => [-x,y,z];
    const cloth = [
      ...girdle([inside,rows[0]].map(rounded),t), ...half, ...mirrored(half),
      ...net(behind.map(row => [row[5],across(row[5])])).map((face,n) => on((up[n>>1]+up[(n>>1)+1])/2,180,[face])[0]),
      ...on(.97,180,[[spine,across(spine),across(shoulderBlade),shoulderBlade], [shoulderBlade,across(shoulderBlade),across(nape),nape]]),
      ...flatLid(rounded(inside)).map(f => f.reverse()),
    ];
    const edge = [...tube([foot,lip].map(around)), ...fan(around(lip),[0,.93*t,-.01])];
    return [surface('cloth',cloth,[1,1,1],joints.at.pelvis), surface('trim',edge,[1,1,1],joints.at.pelvis)];
  },
};
