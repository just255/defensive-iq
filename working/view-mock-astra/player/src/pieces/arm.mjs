import { AROUND, ball, elbowRing, floor, lerp, limbRing, muscled, sectionLid, sidedPiece, tube, wristRing } from './shapes.mjs';
import { grown, lift } from './muscles.mjs';

const halfway = (a, b, f) => a.map((p,i) => lerp(p,b[i],f));

function sleeve(body) {
  const length = body.upperArm, along = y => -y/length;
  // Named by its two ends across the arm, [x, height]. The sections start upright, facing the neck, inside the jersey's
  // shoulder, and turn over the deltoid until they lie square to the arm.
  const section = ([ox,oy], [ix,iy], front, back) => limbRing([ox,oy*length], [ix,iy*length], front, back);
  const grow = (ring, rise = 0) => ring.map(([x,y,z],i) => {
    const p = grown(body,'upperArm',[x,y,z],along(y));
    return [p[0],p[1]+(i < 5 || i === 10 ? rise*(lift(body,'cap')+lift(body,'tip')) : 0),p[2]];
  });
  const drawn = [
    section([.060,-.610], [-.053,-.665], .068, .069),
    section([.050,-.200], [-.066,-.585], .072, .077),
    section([.012,.012], [-.082,-.550], .076, .088),
    section([-.050,.128], [-.090,-.490], .070, .088),
    section([-.125,.090], [-.130,-.440], .062, .078),
  ];
  // One ring more in the middle of the bellies and one below them: straight at 1, a curve when they grow.
  const shirt = [grow(drawn[0]),grow(halfway(drawn[0],drawn[1],.5)),...drawn.slice(1).map(r => grow(r,1))];
  const binding = grow(section([.061,-.690], [-.054,-.745], .069, .070));
  const bare = section([.055,-.680], [-.052,-.735], .067, .060), biceps = grow(bare);
  const elbow = elbowRing(body).map(([x,y,z]) => [x,y-length,z]);
  const low = grow(halfway(elbowRing({}).map(([x,y,z]) => [x,y-length,z]),bare,.5));
  return [
    ['cloth', [...muscled(shirt,'upperArm',AROUND,along), ...sectionLid(shirt.at(-1))]],
    ['trim', tube([biceps,binding,shirt[0]])],
    ['skin', [...tube([ball(elbow,-.030),elbow]), ...muscled([elbow,low,biceps],'upperArm',AROUND,along), ...floor(ball(elbow,-.030))]],
  ];
}

function lowerArm(body) {
  const length = body.forearm, along = y => -y/length;
  const ring = (height, outer, inner, front, back) => limbRing([outer,height*length], [-inner,height*length], front, back);
  const grow = ring => ring.map(p => grown(body,'forearm',p,along(p[1])));
  const elbow = elbowRing(body);
  // The hand has eight corners where it begins. Two more on its edges make ten.
  const hand = wristRing(body).map(([x,y,z]) => [x,y-length,z]);
  const wrist = [hand[0],lerp(hand[0],hand[1],.5),...hand.slice(1,7),lerp(hand[6],hand[7],.5),...hand.slice(7)];
  // Its belly is narrower than the upper arm below the sleeve, and the elbow comes down to it in one line.
  const lower = ring(-.600, .043, .040, .046, .043), belly = ring(-.270, .0500, .0485, .058, .055);
  return [['skin', [...muscled([wrist,...[lower,halfway(lower,belly,.5),belly,ring(-.100, .0485, .0475, .051, .056)].map(grow),elbow],'forearm',AROUND,along),
    ...tube([elbow,ball(elbow,.030)]), ...sectionLid(ball(elbow,.030)), ...floor(wrist)]]];
}

export const upperArm = side => sidedPiece('upper_arm', 'shoulder', side, 'shirt', sleeve);
export const forearm = side => sidedPiece('forearm', 'elbow', side, 'body', lowerArm);
