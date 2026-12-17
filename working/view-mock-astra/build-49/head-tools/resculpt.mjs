// Turns Astra's head.mjs into sculpt.mjs: a plain wedge nose and a flat mouth in place of its nose() and lips().
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('../parts-run-1/head-astra.mjs', 'utf8');
const swap = (name, next, body) => { const a = s.indexOf(`function ${name}(`), b = s.indexOf(`function ${next}(`); if (a < 0 || b < a) throw Error(name); s = s.slice(0, a) + body + '\n\n' + s.slice(b); };
swap('nose', 'lips', `// A wedge: the bridge, one plane each side, a blunt tip and the underside.
function nose() {
  const bridge = [.058,.432,.486], tip = [0,.366,.552], tipSide = [.088,.36,.528];
  const under = [0,.334,.538], underSide = [.082,.329,.51], wing = [.215,.35,.424];
  return [
    [malar[0],bridge,malar[1]],[malar[0],tipSide,bridge],[malar[0],tip,tipSide],
    [bridge,wing,malar[1]],[bridge,tipSide,wing],
    [tip,underSide,tipSide],[tip,under,underSide],[tipSide,underSide,wing],
    [under,noseBase[1],underSide],[under,noseBase[0],noseBase[1]],
    [underSide,noseBase[2],wing],[underSide,noseBase[1],noseBase[2]],
    [wing,malar[2],malar[1]],[wing,noseTip[3],malar[2]],[malar[2],noseTip[3],malar[3]],
    [wing,noseBase[3],noseTip[3]],[wing,noseBase[2],noseBase[3]],
  ].map(f => f.reverse());
}`);
swap('lips', 'eye', `// One short flat line, level.
function lips(skin) {
  const low = [[0,.228,.424],[.19,.229,.403]], high = [[0,.242,.425],[.19,.242,.404]], corner = [.262,.236,.386];
  skin.push([lowerMuzzle[0],lowerMuzzle[1],low[1]],[lowerMuzzle[0],low[1],low[0]],[lowerMuzzle[1],lowerMuzzle[2],low[1]],
    [lowerMuzzle[2],corner,low[1]],[lowerMuzzle[2],lowerMuzzle[3],corner],[lowerMuzzle[3],noseBase[3],corner],
    [high[0],high[1],noseBase[1]],[high[0],noseBase[1],noseBase[0]],[high[1],noseBase[2],noseBase[1]],
    [high[1],corner,noseBase[2]],[corner,noseBase[3],noseBase[2]]);
  return [[low[0],low[1],high[1]],[low[0],high[1],high[0]],[low[1],corner,high[1]]];
}`);
writeFileSync('sculpt.mjs', s);
{ // Calmer: the eyebrows level, the eyes a little more open, the temples of the brow out of the forehead.
  let t = readFileSync('sculpt.mjs', 'utf8');
  const put = (a, b) => { if (t.split(a).length !== 2) throw Error(a); t = t.replace(a, () => b); };
  put('  ].map(f => f.reverse());\n}', '  ];\n}');
  put('[0,.562,.43],[.18,.552,.425],[.424,.562,.402]', '[0,.565,.424],[.18,.570,.421],[.424,.572,.402]');
  put('browInner = [.216,.55,.431], browArch = [.55,.559,.366]', 'browInner = [.216,.566,.423], browArch = [.55,.565,.366]');
  put('[brow[1],[.218,.57,.428],[.426,.581,.401],[.548,.573,.365],brow[3]]', '[brow[1],[.218,.590,.420],[.426,.594,.399],[.548,.584,.364],brow[3]]');
  put('[inner,[.286,.508,.392],[.342,.515,.392],[.411,.516,.387],\n    [.477,.514,.376],[.544,.51,.359],outer]', '[inner,[.286,.514,.392],[.342,.523,.392],[.411,.525,.387],\n    [.477,.522,.376],[.544,.515,.359],outer]');
  put('[inner,[.30,.528,.399],[.416,.534,.394],[.538,.525,.369],outer]', '[inner,[.30,.533,.398],[.416,.541,.394],[.538,.531,.369],outer]');
  put('[0,.721,.407],[.23,.719,.40]', '[0,.721,.404],[.23,.719,.40]');
  writeFileSync('sculpt.mjs', t);
}
{ // The mouth is a flat line laid on an unbroken face, so nothing creases out from its corners; the eyebrow's inner end is blunt.
  let t = readFileSync('sculpt.mjs', 'utf8');
  const a = t.indexOf('// One short flat line, level.'), b = t.indexOf('function eye(');
  t = t.slice(0, a) + `// One short flat line, level, laid just in front of the skin.
function lips(skin) {
  skin.push(...strip(lowerMuzzle.slice(0,4), noseBase.slice(0,4)));
  const low = [[0,.224,.429],[.19,.227,.411]], high = [[0,.240,.434],[.19,.239,.413]];
  return [[low[0],low[1],high[1]],[low[0],high[1],high[0]]];
}

` + t.slice(b);
  const put = (x, y) => { if (t.split(x).length !== 2) throw Error(x); t = t.replace(x, () => y); };
  put('[brow[1],[.218,.590,.420]', '[brow[1],[.188,.592,.418]');
  writeFileSync('sculpt.mjs', t);
}
{ // A flat upper lip and chin in front: no groove down the middle.
  let t = readFileSync('sculpt.mjs', 'utf8');
  const put = (x, y) => { if (t.split(x).length !== 2) throw Error(x); t = t.replace(x, () => y); };
  put('[0,.308,.455],[.103,.314,.436]', '[0,.311,.447],[.103,.314,.443]');
  put('[0,.17,.399],[.166,.177,.389]', '[0,.174,.398],[.166,.177,.394]');
  put('[0,.101,.402],[.205,.105,.391]', '[0,.101,.400],[.205,.105,.392]');
  writeFileSync('sculpt.mjs', t);
}
{ // The bridge is one straight ridge from the tip to the brow, the same width all the way.
  let t = readFileSync('sculpt.mjs', 'utf8');
  const put = (x, y) => { if (t.split(x).length !== 2) throw Error(x); t = t.replace(x, () => y); };
  put('const crown = [0,.977,-.039];', 'const crown = [0,.977,-.039];\n// The nose\'s ridge, beside the middle: between the eyes and at the brow.\nconst ridge = [.072,.455,.466], ridgeTop = [.085,.512,.428];');
  put('  const bridge = [.058,.432,.486], tip', '  const tip');
  put('[malar[0],bridge,malar[1]],[malar[0],tipSide,bridge]', '[malar[0],tipSide,ridge]');
  put('[bridge,wing,malar[1]],[bridge,tipSide,wing]', '[ridge,wing,malar[1]],[ridge,tipSide,wing]');
  put('strip(malar.slice(0,2),[root,canthusWall])', 'strip([malar[0],ridge,malar[1]],[root,ridgeTop,canthusWall])');
  put('    ...strip([root,canthusWall],brow.slice(0,2)));', '    [root,ridgeTop,brow[0]],[ridgeTop,brow[1],brow[0]],[ridgeTop,canthusWall,brow[1]]);');
  writeFileSync('sculpt.mjs', t);
}
