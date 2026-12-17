import { flatLid, flatRing, mirrored, panel, panels, surface, waistSection } from './shapes.mjs';

export const pelvis = {
  name: 'pelvis', joint: 'pelvis', group: 'both', slot: 'pants',
  build(body, joints) {
    const t = body.torso, w = body.hipsWidth, d = body.hipsDepth;
    const hip = joints.at['hip.L'][0];
    const seat = waistSection(.028*t, hip+.077*w, .114*d, .128*d, -.005*d);
    const beltW = body.waistWidth, beltD = body.waistDepth;
    const low = waistSection(.188*t, .153*beltW, .112*beltD, .106*beltD);
    const high = waistSection(.247*t, .150*beltW, .111*beltD, .104*beltD);
    const belt = [...panels(flatRing(low),flatRing(high)), ...flatLid(high)];

    // Round each pant leg back under its hip. The saddle rises between the
    // two caps, so lifting a knee exposes a closed, trouser-colored underside.
    const hem = [
      [hip+.016*w,-.159*t,.083*d], [hip+.055*w,-.142*t,.054*d],
      [hip+.064*w,-.112*t,-.007*d], [hip+.049*w,-.145*t,-.076*d],
      [hip+.009*w,-.172*t,-.097*d],
    ];
    const insideFront = [hip-.062*w,-.147*t,.086*d];
    const insideBack = [hip-.063*w,-.157*t,-.066*d];
    const forkFront = [0,-.104*t,.096*d], forkBack = [0,-.107*t,-.097*d];
    const front = [0,seat[0][1],seat[0][2]], back = [0,seat[4][1],seat[4][2]];
    const haunch = waistSection(-.074*t, hip+.075*w, .110*d, .125*d, -.007*d);
    const fly = [0,haunch[0][1],haunch[0][2]], cleft = [0,-.068*t,-.126*d];
    const half = [
      ...panels(hem,haunch), ...panels(haunch,seat),
      ...panel(fly,haunch[0],seat[0],front), ...panel(haunch[4],cleft,back,seat[4]),
      ...panel(forkFront,insideFront,haunch[0],fly), [insideFront,hem[0],haunch[0]],
      [hem[4],insideBack,haunch[4]], ...panel(insideBack,forkBack,cleft,haunch[4]),
      ...panel(forkFront,forkBack,insideBack,insideFront),
      ...panel(insideFront,insideBack,hem[4],hem[0]),
      ...panel(hem[0],hem[4],hem[3],hem[1]), [hem[1],hem[3],hem[2]],
    ];
    // Split the two broad panels at the same center landmarks as the saddle.
    const waist = panels(seat,low);
    half.push(...waist, [front,seat[0],low[0]], [seat[4],back,low[4]]);
    const across = ([x,y,z]) => [-x,y,z];
    const pants = [...half, ...mirrored(half),
      [front,low[0],across(low[0])], [back,across(low[4]),low[4]]];

    // Sink the back of the brass buckle into the belt and bevel its face.
    const buckleZ = .112*beltD, buckleY = .2175*t;
    const frame = (width, height, z) => [[-width,-height],[width,-height],[width,height],[-width,height]]
      .map(([x,y]) => [x,buckleY+y,z]);
    const base = frame(.024,.027*t,buckleZ-.0025);
    const face = frame(.021,.022*t,buckleZ+.005);
    const buckle = [base.slice().reverse(), ...panels([...base,base[0]],[...face,face[0]]), face];
    const origin = joints.at.pelvis;
    return [surface('ivory',pants,[1,1,1],origin), surface('navy',belt,[1,1,1],origin),
      surface('gold',buckle,[1,1,1],origin)];
  },
};
