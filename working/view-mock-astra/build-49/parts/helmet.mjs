import { fan, gatheredStrip, headScale, mirrored, panel, panels, surface } from './shapes.mjs';

// The lower cut climbs over the exposed ear, then sweeps down to the nape.
const hem = [
  [0,.685,.478], [.56,.674,.451], [.954,.633,.274], [1.105,.605,.074],
  [1.117,.595,-.152], [.947,.411,-.353], [.57,.396,-.467], [0,.409,-.481],
];
const shoulder = [
  [0,.905,.433], [.54,.899,.405], [.885,.876,.246], [1.032,.901,.072],
  [1.012,.921,-.149], [.859,.884,-.325], [.541,.869,-.429], [0,.868,-.467],
];
const high = [
  [0,1.037,.301], [.589,1.019,.254], [.807,1.023,-.042],
  [.589,1.011,-.31], [0,1.029,-.347],
];
const lowerCrown = [hem[2], [1.127,.688,.091], [1.141,.723,-.165],
  [.969,.651,-.347], [.594,.601,-.475], [0,.608,-.51]];
const crown = [
  ...panels(hem.slice(0,3), shoulder.slice(0,3)),
  [hem[2],hem[3],lowerCrown[1]],
  ...panels(hem.slice(3), lowerCrown.slice(1)),
  ...panels(lowerCrown, shoulder.slice(2)),
  ...gatheredStrip(shoulder, high, [0,1,1,2,2,3,3,4]),
  ...fan(high, [0,1.088,-.035]),
];
// The bill shares its root with the shell. Its last corner dies into the temple.
const tip = [[0,.656,.753], [.548,.646,.718], [.865,.623,.537]];
const bill = panels(tip, hem.slice(0,3));

// The ear aperture and the cheek edge follow the same sweep. The cheek rolls
// inward below the ear while the punch stays proud of the cartilage.
const cheek = [
  hem[5], hem[4], hem[3], hem[2],
  [.987,.448,.223], [.939,.285,.248], [.898,.184,.161],
  [.96,.193,.019], [1.025,.266,-.136],
];
const punch = [
  [1.126,.459,-.158], [1.135,.493,-.12], [1.137,.497,-.052],
  [1.132,.475,-.011], [1.128,.438,.002], [1.12,.405,-.021],
  [1.115,.389,-.065], [1.115,.396,-.117], [1.12,.423,-.153],
];
const closed = loop => [...loop,loop[0]];
const guard = panels(closed(cheek), closed(punch));

function lining([x,y,z]) {
  return [.947*x, y-.014-.018*Math.max(0,y-.65), .975*z];
}

function helmetSurfaces() {
  const half = [...crown,...bill];
  const shell = [...half,...mirrored(half),...guard];
  const inside = shell.map(face => face.map(lining).reverse());
  // Bridge only the free cuts. The guard replaces the temple rim on its side.
  const lip = path => path.slice(1).flatMap((b,i) => {
    const a = path[i];
    return panel(b,a,lining(a),lining(b));
  });
  const brow = [...tip,hem[2]];
  const bare = lip([...brow,...hem.slice(3)]);
  const guarded = lip([...brow,...cheek.slice(4),hem[5],...hem.slice(6)]);
  return [['navy',shell],['trim',[...inside,...mirrored(bare),...guarded,...lip(closed(punch).reverse())]]];
}

export const helmet = {
  name: 'helmet', joint: 'head', group: 'batter', slot: 'headwear',
  build(body, joints, side = 'L') {
    return helmetSurfaces().map(([color,faces]) => surface(color,
      side === 'R' ? mirrored(faces) : faces, headScale(body), joints.at.head));
  },
};
