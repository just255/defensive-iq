import { fan, legCap, legRing, panels, sectionLid, sidedPiece, wristRing } from './shapes.mjs';

function sleeve(body) {
  const g = body.armGirth, length = body.upperArm;
  // The crown pitches toward the chest. The cuff sits lower on the outside
  // of the arm, leaving a little more room under the armpit.
  const outline = [[.40,1],[1,.44],[.96,-.47],[.38,-1],[-.54,-.92],[-1,-.08],[-.72,.76],[.40,1]];
  function section(height, x, width, depth, tilt = 0, z = 0) {
    return outline.map(([u,v]) => [(x + width*u)*g, height*length + tilt*u*g, (z + depth*v)*g]);
  }
  const crown = section(.079, -.011, .038, .043, -.013);
  const shoulder = section(-.13, .002, .064, .066, -.012);
  const hem = section(-.705, .008, .057, .059, -.008);
  const binding = section(-.767, .008, .056, .058, -.008);
  const biceps = section(-.767, .008, .043, .046, -.008);
  const elbow = section(-.974, .003, .036, .037, 0, -.004);
  const end = section(-1.095, .001, .023, .026, 0, -.005);
  return [
    ['cloth', [...sectionLid(crown), ...panels(shoulder,crown), ...panels(hem,shoulder)]],
    ['trim', [...panels(binding,hem), ...panels(biceps,binding)]],
    ['skin', [...panels(elbow,biceps), ...panels(end,elbow), ...sectionLid(end).map(f => f.reverse())]],
  ];
}

function lowerArm(body) {
  const g = body.forearmGirth, length = body.forearm;
  function section(height, x, width, front, back, z = 0) {
    return legRing(x*g, height*length, width*g, front*g, back*g)
      .map(([px,py,pz]) => [px,py,pz+z*g]);
  }
  const dome = section(.107, .001, .024, .025, .024, -.002);
  const elbow = section(.005, .002, .037, .035, .040, -.002);
  const belly = section(-.225, .007, .045, .047, .040);
  const low = section(-.83, .005, .024, .032, .030);
  const wrist = wristRing(body).map(([x,y,z]) => [x,y-length,z]);
  return [['skin', [...legCap(dome), ...panels(elbow,dome), ...panels(belly,elbow),
    ...panels(low,belly), ...panels(wrist,low),
    ...fan(wrist,[.005*g,-1.065*length,0]).map(f => f.reverse())]]];
}

export const upperArm = side => sidedPiece('upper_arm', 'shoulder', side, 'shirt', sleeve);
export const forearm = side => sidedPiece('forearm', 'elbow', side, 'body', lowerArm);
