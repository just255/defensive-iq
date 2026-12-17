import { mirrored, strip, surface } from './shapes.mjs';

// Sculpt in fractions of half-width, height and full depth about the head joint.
// The last four landmarks of each section turn from the temple to the occiput.
// The jaw climbs toward the ear while the suboccipital plane drops into the neck.
const jaw = [
  [0,.038,.323],[.23,.047,.315],[.42,.074,.251],[.66,.112,.126],[.765,.165,-.01],
  [.73,.20,-.138],[.61,.215,-.248],[.36,.222,-.307],[0,.225,-.326],
];
const chin = [
  [0,.101,.402],[.205,.105,.391],[.405,.124,.322],[.655,.155,.187],[.787,.204,.033],
  [.778,.25,-.136],[.654,.258,-.29],[.39,.256,-.361],[0,.256,-.383],
];
const lowerMuzzle = [
  [0,.17,.399],[.166,.177,.389],[.335,.186,.355],[.606,.202,.266],[.802,.247,.068],
  [.816,.285,-.14],[.708,.295,-.31],[.422,.30,-.388],[0,.30,-.408],
];
const noseBase = [
  [0,.308,.455],[.103,.314,.436],[.231,.327,.414],[.571,.32,.314],[.837,.328,.108],
  [.868,.33,-.136],[.753,.355,-.316],[.448,.362,-.404],[0,.365,-.430],
];
const noseTip = [
  [0,.361,.543],[.098,.354,.528],[.218,.35,.455],[.586,.384,.351],[.857,.411,.149],
  [.89,.43,-.13],[.776,.442,-.326],[.47,.446,-.414],[0,.448,-.443],
];
const malar = [
  [0,.455,.478],[.179,.458,.397],[.40,.448,.381],[.656,.468,.337],[.84,.482,.188],
  [.895,.505,-.113],[.804,.525,-.317],[.49,.528,-.412],[0,.53,-.449],
];
const brow = [
  [0,.562,.43],[.18,.552,.425],[.424,.562,.402],[.676,.548,.319],[.813,.533,.181],
  [.89,.57,-.11],[.813,.606,-.306],[.50,.611,-.409],[0,.614,-.445],
];
const browInner = [.216,.55,.431], browArch = [.55,.559,.366];
const forehead = [
  [0,.721,.407],[.23,.719,.40],[.456,.717,.371],[.67,.701,.294],[.828,.682,.166],
  [.902,.695,-.084],[.825,.71,-.282],[.526,.72,-.38],[0,.728,-.414],
];
const parietal = [
  [0,.84,.33],[.212,.842,.318],[.419,.836,.295],[.632,.819,.23],[.783,.812,.119],
  [.85,.818,-.078],[.771,.828,-.233],[.50,.84,-.325],[0,.847,-.36],
];
const dome = [
  [0,.94,.208],[.16,.941,.201],[.317,.936,.178],[.472,.926,.132],[.595,.918,.062],
  [.637,.922,-.082],[.57,.928,-.18],[.365,.94,-.24],[0,.945,-.264],
];
const crown = [0,.977,-.039];
const neckSeat = [
  [0,-.015,.14],[.15,-.017,.13],[.32,-.02,.097],[.44,-.023,.04],[.47,-.023,-.03],
  [.446,-.018,-.10],[.344,-.01,-.157],[.20,-.005,-.19],[0,-.003,-.204],
];

// Drop coincident tips when a tapered band closes at the corner of a feature.
function band(low, high) {
  return strip(low, high).filter(f => new Set(f).size === 3);
}

function halfSkull() {
  const rows = [jaw, chin, lowerMuzzle, noseBase, noseTip, malar, brow, forehead, parietal, dome];
  const faces = [];
  for (let i = 0; i < jaw.length - 1; i++) {
    faces.push([[0,-.023,-.03],neckSeat[i + 1],neckSeat[i]], [dome[i],dome[i + 1],crown]);
  }
  faces.push(...strip(neckSeat, jaw));
  for (let i = 1; i < rows.length; i++) {
    const low = rows[i-1], high = rows[i];
    for (let k=0; k<4; k++) {
      if ((high === noseBase || high === brow) && k<3) continue;
      if ((high === noseTip || high === malar) && k<3) continue;
      if (high === forehead && (k===1 || k===2)) continue;
      faces.push(...strip(low.slice(k,k+2), high.slice(k,k+2)));
    }
  }
  // The broad side of the cranium does not need a loop for each facial fold.
  const rearRows = [0,2,4,6,7,8,9];
  for (let i=1; i<rearRows.length; i++) {
    const start = rearRows[i-1], end = rearRows[i], low = rows[start], high = rows[end];
    if (end === start+1) {
      faces.push(...strip(low.slice(4),high.slice(4)));
    } else {
      const middle = rows[start+1][4];
      faces.push([low[4],low[5],middle],[low[5],high[5],middle],[middle,high[5],high[4]],
        ...strip(low.slice(5),high.slice(5)));
    }
  }
  return faces;
}

function nose() {
  // Separate the alar wing from the bulb and roll the rim under into
  // the nostril. Its shadow comes from a recess in the skin.
  const sill = [[0,.324,.479],[.067,.324,.469],[.142,.32,.434],[.197,.331,.434],noseBase[2]];
  const rim = [[0,.343,.518],[.081,.339,.502],[.145,.341,.465],[.194,.341,.455],noseTip[2]];
  const lateral = [.133,.358,.481], wing = [.17,.367,.462];
  const ridge = [[0,.406,.514],[.078,.404,.504],[.151,.395,.433]];
  const crease = [.237,.362,.406], innerCheek = [.35,.389,.383];
  return [
    [noseBase[0],noseBase[1],sill[1]],[noseBase[0],sill[1],sill[0]],
    [noseBase[1],sill[2],sill[1]],[noseBase[1],sill[4],sill[2]],[sill[2],sill[4],sill[3]],
    ...strip(sill,rim),
    [rim[0],rim[1],noseTip[1]],[rim[0],noseTip[1],noseTip[0]],
    [rim[1],rim[2],lateral],[rim[1],lateral,noseTip[1]],
    [rim[2],rim[3],wing],[rim[2],wing,lateral],[rim[3],rim[4],wing],
    [noseTip[0],noseTip[1],ridge[1]],[noseTip[0],ridge[1],ridge[0]],
    [noseTip[1],lateral,ridge[1]],[lateral,ridge[2],ridge[1]],
    [lateral,wing,ridge[2]],[wing,noseTip[2],ridge[2]],
    [noseTip[2],crease,ridge[2]],[ridge[2],crease,innerCheek],[ridge[2],innerCheek,malar[1]],
    [noseBase[2],crease,noseTip[2]],[noseBase[2],noseBase[3],crease],
    [crease,noseBase[3],noseTip[3]],[crease,noseTip[3],innerCheek],
    [innerCheek,noseTip[3],malar[2]],[innerCheek,malar[2],malar[1]],
    [noseTip[3],malar[3],malar[2]],
    [ridge[1],ridge[2],malar[1]],[ridge[1],malar[1],malar[0]],[ridge[0],ridge[1],malar[0]],
  ];
}

function lips(skin) {
  const corner = [.344,.224,.354];
  const lowRoll = [[0,.196,.421],[.18,.198,.409],corner];
  const slitLow = [[0,.211,.422],[.171,.215,.407],corner];
  const slitHigh = [[0,.220,.425],[.171,.222,.41],corner];
  const cupid = [[0,.247,.42],[.089,.253,.421],[.216,.243,.394],corner];
  skin.push(...band(lowerMuzzle.slice(0,3),lowRoll), ...band(lowRoll,slitLow));
  skin.push([slitHigh[0],slitHigh[1],cupid[1]], [slitHigh[0],cupid[1],cupid[0]],
    [slitHigh[1],cupid[2],cupid[1]], [slitHigh[1],corner,cupid[2]]);
  skin.push(...strip(cupid.slice(0,3),noseBase.slice(0,3)),
    [corner,noseBase[2],cupid[2]],[corner,noseBase[3],noseBase[2]],
    [lowerMuzzle[2],lowerMuzzle[3],corner],[lowerMuzzle[3],noseBase[3],corner]);
  return band(slitLow,slitHigh);
}

function eye(skin) {
  const root = [0,.51,.437], canthusWall = [.176,.502,.392];
  skin.push(...strip(malar.slice(0,2),[root,canthusWall]),
    ...strip([root,canthusWall],brow.slice(0,2)));
  const inner = [.224,.494,.389], outer = [.604,.502,.341];
  // Seven vertical slices across the visible globe. The iris widens at its
  // equator and disappears beneath the upper lid.
  const low = [inner,[.295,.487,.391],[.342,.485,.391],[.417,.484,.386],
    [.477,.487,.375],[.531,.492,.361],outer];
  const high = [inner,[.286,.508,.392],[.342,.515,.392],[.411,.516,.387],
    [.477,.514,.376],[.544,.51,.359],outer];
  const equator = [inner,[.282,.495,.394],[.326,.497,.394],[.411,.498,.389],
    [.49,.50,.375],[.541,.502,.361],outer];
  const fold = [inner,[.30,.528,.399],[.416,.534,.394],[.538,.525,.369],outer];
  const lowerRim = [inner,[.306,.474,.393],[.413,.471,.387],[.528,.481,.364],outer];
  const stretch = (a,b) => [
    [a[0],a[1],b[1]], [a[1],a[2],b[1]], [a[2],b[2],b[1]],
    [a[2],a[3],b[2]], [a[3],a[4],b[2]], [a[4],b[3],b[2]],
    [a[4],a[5],b[3]], [a[5],a[6],b[3]],
  ];
  skin.push(...stretch(high,fold),...stretch(low,lowerRim).map(f => f.reverse()));
  function socket(rim, row) {
    const inner = row === brow ? [[rim[1],browInner,row[1]],[rim[1],row[2],browInner]] : [[rim[1],row[2],row[1]]];
    const outer = row === brow ? [[rim[3],browArch,row[2]],[rim[3],row[3],browArch]] : [[rim[3],row[3],row[2]]];
    return [[rim[0],rim[1],row[1]],...inner,[rim[1],rim[2],row[2]],
      [rim[2],rim[3],row[2]],...outer,[rim[3],rim[4],row[3]]];
  }
  skin.push(...socket(fold,brow),...socket(lowerRim,malar).map(f => f.reverse()),
    [malar[1],inner,canthusWall],[canthusWall,inner,brow[1]],
    [malar[3],brow[3],outer]);
  const white = [];
  for (let i=0; i<6; i++) {
    if (i===2 || i===3) continue;
    for (const [lo,hi] of [[low,equator],[equator,high]]) {
      white.push(...band(lo.slice(i,i+2),hi.slice(i,i+2)));
    }
  }
  const limbus = [low[2],low[3],low[4],equator[4],high[4],high[3],high[2],equator[2]];
  const pupil = limbus.map(([x,y,z]) =>
    [.411+.54*(x-.411),.501+.75*(y-.501),.389+.54*(z-.389)]);
  const loop = a => [...a,a[0]];
  const iris = strip(loop(limbus),loop(pupil));
  const pupilFaces = pupil.slice(1,-1).map((p,i) => [pupil[0],p,pupil[i+2]]);
  return { white, iris, pupilFaces };
}

function eyebrow(skin) {
  const upper = [brow[1],[.218,.57,.428],[.426,.581,.401],[.548,.573,.365],brow[3]];
  const lower = [brow[1],browInner,brow[2],browArch,brow[3]];
  skin.push([upper[0],upper[1],forehead[1]],[upper[1],forehead[2],forehead[1]],
    [upper[1],upper[2],forehead[2]],[upper[2],upper[3],forehead[2]],
    [upper[3],forehead[3],forehead[2]],[upper[3],upper[4],forehead[3]]);
  return band(lower,upper);
}

function ear() {
  // The pinna opens forward. Its helix flares farthest from the skull at
  // the upper rear, then rolls into a smaller, attached lobe.
  const helix = [
    [.945,.512,-.027],[.937,.462,-.022],[.943,.424,-.012],
    [.938,.388,-.027],[.945,.348,-.045],[.966,.344,-.084],
    [.986,.385,-.127],[1,.465,-.158],[.997,.524,-.143],[.971,.543,-.093],
  ];
  const root = helix.map(([x,y,z]) => [x-.175,.44+.87*(y-.44),-.08+.84*(z+.08)]);
  const hollow = [
    [.94,.49,-.043],[.926,.461,-.047],[.953,.432,-.036],
    [.934,.412,-.045],[.94,.38,-.056],[.951,.379,-.078],
    [.963,.407,-.094],[.975,.461,-.121],[.969,.497,-.111],[.955,.514,-.087],
  ];
  const floor = [.912,.44,-.07];
  const loop = a => [...a,a[0]];
  const faces = [...strip(loop(root),loop(helix)),...strip(loop(helix),loop(hollow)),
    ...hollow.map((p,i) => [p,hollow[(i+1)%hollow.length],floor]),
    ...root.map((p,i) => [root[(i+1)%root.length],p,[.78,.44,-.08]])];
  return faces.map(f => f.map(([x,y,z]) => [
    x-.039*Math.max(0,(.415-y)/.075)-.021*Math.max(0,(z+.075)/.065),
    .442+1.16*(y-.44),z]));
}

export const head = {
  name: 'head', joint: 'head', group: 'both', slot: 'body',
  build(body, joints) {
    const scale = [body.headWidth / 2, body.headHeight, body.headDepth];
    const skin = halfSkull();
    skin.push(...nose());
    const mouth = lips(skin), { white, iris, pupilFaces } = eye(skin);
    const brows = eyebrow(skin);
    const paired = (color, half) => surface(color,[...half,...mirrored(half)],scale,joints.at.head);
    return [paired('skin',skin),paired('skin',ear()),paired('cloth',white),paired('web',iris),
      paired('navy',pupilFaces),paired('hair',brows),paired('shadow',mouth)];
  },
};
