import { legCap, legRing, mirrored, panel, panels, surface, wristRing } from './shapes.mjs';

// Sections run from the thumb across the web to the little finger.
// Each landmark is [width, distance from wrist, catching face, back].
const heel = [
  [-.35,.32,.37,-.10],[-.23,.15,.31,-.20],[-.12,.075,.24,-.24],
  [.035,.055,.22,-.25],[.15,.09,.24,-.22],[.27,.17,.29,-.17],[.37,.28,.36,-.09],
];
const bowl = [
  [-.41,.68,.68,.02],[-.24,.75,.46,-.14],[-.085,.70,.32,-.30],
  [.095,.72,.26,-.32],[.28,.70,.24,-.29],[.455,.65,.34,-.18],[.56,.58,.50,.04],
];
const bend = [
  [-.46,1.08,.61,.35],[-.27,1.05,.56,-.10],[.035,1.17,.45,-.20],
  [.245,1.19,.22,-.03],[.45,1.18,.24,-.04],[.64,1.12,.34,.08],[.78,.99,.52,.28],
];
const ends = [
  [-.42,1.32,.90,.67],[-.245,1.35,.73,.49],[.08,1.465,.61,.37],
  [.295,1.51,.42,.23],[.51,1.49,.43,.24],[.705,1.40,.50,.33],[.84,1.24,.66,.49],
];
const sections = [heel,bowl,bend,ends];
// The catching side of the web lies in one plane from the crotch to its welt.
for (const section of [bowl,bend,ends]) {
  for (const i of [1,2]) {
    const p=section[i];
    p[2]=.47+.41*(p[1]-.75)-.47*(p[0]+.24);
  }
}

function shell(materials) {
  // Shared valleys keep the stalls joined. The crown widens into a clipped
  // fingertip, while the inside follows a single scooped palm.
  const rows = sections.map((section, level) => {
    const row = [];
    for (let lane = 0; lane < 6; lane++) {
      const a = section[lane], b = section[lane+1];
      row.push(a);
      if (lane === 1) continue;
      const fractions = level === 3 ? [.27,.72] : [.5];
      for (const t of fractions) {
        const p = a.map((v,k) => v+(b[k]-v)*t);
        p[1] += [0,0,.025,.085][level];
        p[2] += [.025,.008,.046,.035][level];
        p[3] -= [.015,.045,.105,.073][level];
        row.push(p);
      }
    }
    return [...row,section[6]];
  });
  const point = (p,back) => [p[0],-p[1],p[back ? 3 : 2]];
  const rim = [];
  for (let lane=0, col=0; lane<6; lane++) {
    const web = lane===1, n = web ? 1 : 2;
    const endCol = col + lane - (lane>1 ? 1 : 0);
    for (const back of [false,true]) {
      const path = (level) => rows[level].slice(level===3 ? endCol : col,
        level===3 ? endCol+n+(web ? 1 : 2) : col+n+1).map(p=>point(p,back));
      const add = (color, faces) => materials[color].push(...faces.map(f=>back ? f.reverse() : f));
      for (let level=0; level<3; level++) {
        const low = path(level), high = path(level+1);
        if (!back && level===0) continue;
        const color = web && level>0 ? 'web' : !back && level===1 && lane>1 && lane<5 ? 'shadow' : 'leather';
        if (level===2 && !web) {
          add(color, [...panel(low[0],high[0],high[1],low[1]),
            [low[1],high[1],high[2]], ...panel(low[1],high[2],high[3],low[2])]);
        } else {
          add(color, panels(high,low));
        }
      }
    }
    col+=n;
  }
  // A padded heel rolls over into the hollow. Gather the wide finger bases
  // onto four palm facets instead of carrying finger flutes up to the wrist.
  const inner = [[-.28,-.45,.47],[-.12,-.34,.36],[.10,-.29,.33],[.29,-.35,.34],[.41,-.46,.41]];
  const palmEdge = [0,0,1,1,2,2,2,3,3,4,4,4];
  const innerRow = palmEdge.map(i=>inner[i]);
  for (let i=0;i<rows[0].length-1;i++) {
    const a=innerRow[i], b=innerRow[i+1];
    const upper=rows[0].slice(i,i+2).map(p=>point(p,false));
    const lower=rows[1].slice(i,i+2).map(p=>point(p,false));
    materials.leather.push(...(a===b ? [[a,upper[1],upper[0]]] : panel(a,b,upper[1],upper[0])));
    materials[i<2 || i>8 ? 'leather' : 'web'].push(...(a===b ? [[...lower,a]] : panel(...lower,b,a)));
  }
  const first=row=>point(row[0],false), last=row=>point(row.at(-1),false);
  materials.leather.push([first(rows[0]),first(rows[1]),inner[0]],
    [last(rows[0]),last(rows[1]),inner.at(-1)].reverse());
  // Follow the entire silhouette, so the binding closes both skins.
  rim.push(...rows[0],...rows.slice(1).map(row=>row.at(-1)),
    ...rows[3].slice(0,-1).reverse(),rows[2][0],rows[1][0],rows[0][0]);
  materials.rawhide.push(...panels(rim.map(p=>point(p,false)),rim.map(p=>point(p,true))));

  // A folded welt across the solid web, with a broad flat face.
  const [a,b] = ends.slice(1,3);
  const bar = (p,q) => {
    const bottom = p.map((v,k)=>v*.70+q[k]*.30);
    return [[bottom[0],-bottom[1],bottom[2]-.018],[bottom[0],-bottom[1],bottom[2]+.023],
      [p[0],-p[1],p[2]+.030],[p[0],-p[1],p[2]-.018]];
  };
  const left=bar(a,bend[1]), right=bar(b,bend[2]);
  materials.web.push(left.slice().reverse(),right,...panels([...left,left[0]],[...right,right[0]]));
}

export const glove = {
  name:'glove', joint:'wrist.L', group:'pitcher', slot:'glove',
  build(body,joints,side='L') {
    const materials={leather:[],shadow:[],web:[],rawhide:[]};
    shell(materials);
    const girth=.55*body.forearmGirth+.45*body.handGirth;
    const width=.185*(.7*body.handGirth+.3*girth);
    const scale=[width,body.hand,width];
    const origin=joints.at['wrist.'+side];
    const make=(color,faces,dimensions)=>surface(color,side==='R' ? mirrored(faces) : faces,dimensions,origin);
    const cuff=(h,w,d)=>legRing(.006*girth,h*body.hand,w*girth,d*girth,d*girth);
    const top=cuff(.12,.031,.038), waist=cuff(.045,.034,.041), base=cuff(-.16,.036,.043);
    const inside=wristRing(body).map(([x,y,z])=>[x,.10*body.hand,z]);
    const strap=[...panels(top,inside),...legCap(inside),...panels(waist,top),...panels(base,waist),...legCap(base).map(f=>f.reverse())];
    return [...Object.entries(materials).map(([color,faces])=>make(color,faces,scale)),make('rawhide',strap,[1,1,1])];
  },
};





