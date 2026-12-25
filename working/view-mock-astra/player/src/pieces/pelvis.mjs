import { BELT, SEAT, flatLid, flatRing, lerp, mirrored, net, panels, sectionLid, surface, swell, trouserRings, trunk, tube } from './shapes.mjs';
import { groupAt, growth, hip as arrived, resting, tagged } from './muscles.mjs';

// The seat has a column for the fly, one for the groin and one for each corner of the leg from the inner front one outward and
// around, then the inner side of the buttock and the cleft. The plane edges run straight on into the thigh, and the thigh's
// round front runs up to the outer third of the belt. Where each column of the leg starts on the belt: between which two of its
// corners, and how far along.
const STARTS = [[0,0,.60],[0,1,.35],[0,1,.95],[1,2,.30],[2,3,.35],[3,4,.45],[4,5,.10],[5,5,1]];
// The front's rows between belt and hem, from the hem up.
const ROWS = [.75,.50];
// How far each column of the front stands beyond the straight line from belt to hem in each of those rows, outward and forward. The groin is
// a turn between two planes, which leaves the crotch up and outward and is gone halfway to the belt.
const FLY = [[0,.0015],[0,.002]], GROIN = [[.014,.005],[.021,.005]], INNER = [[.006,-.001],[.010,-.001]], OUTER = [[0,.003],[0,.001]], NONE = [[0,0],[0,0]];
// The front has only the two lower rows. Which of its panels, from the hem up, are split from the lower outer corner.
const FRONT = 5, SPLIT = [[0,1,1,1,0],[0,1,1,0,0],[0,1,0,1,0]];
const SWELL = [FLY,GROIN,INNER,OUTER,NONE,NONE];
// The seat behind the flank: the leg's columns and one more between each two of them, then the inner side and the crease. How far
// each stands beyond its straight line, outward and forward, in each row from the hem up.
const SEAT_ROWS = [.82,.64,.45,.25];
export const BUTT = [
  [[-.0036,-.0164],[-.0069,-.0281],[-.0027,-.0167],[.0085,-.0176],[.0040,-.0140],[.0006,-.0152],[0,-.0176]],
  [[-.0055,-.0232],[-.0105,-.0406],[-.0071,-.0293],[.0069,-.0304],[.0064,-.0277],[.0036,-.0299],[0,-.0279]],
  [[-.0065,-.0236],[-.0148,-.0443],[-.0102,-.0355],[.0041,-.0361],[.0074,-.0345],[.0055,-.0360],[0,-.0331]],
  [[-.0065,-.0224],[-.0083,-.0298],[-.0085,-.0276],[.0006,-.0287],[.0045,-.0277],[.0029,-.0284],[0,-.0271]],
];
// The degrees at which the front's panels and the seat's stand, for the muscle map.
const PANELS = [5,15,35,55,75], CHEEK = [105,120,130,140,150,160,170];
// How far the round under each leg hangs below the hem, in thighs, around from the inner front corner.
export const DROP = [.012,.030,.045,.055,.055,.045,.030,.012,0,.006,.012];
export const FALLS = [[0,0,1,0,0,0,1],[0,0,1,0,0,0,0],[1,0,0,0,0,0,0],[0,1,0,0,0,0,0],[0,1,0,0,0,0,0]];

export const pelvis = {
  name: 'pelvis', joint: 'pelvis', group: 'both', slot: 'pants',
  build(body, joints) {
    const hip = body.hipWidth/2, waist = trunk(body,BELT[0]);
    const belly = growth(body,'pelvis','front',.5), butt = growth(body,'pelvis','back',.5);
    const start = ([a,b,f]) => a === b ? [f*waist[a][0],waist[a][1],waist[a][2]] : lerp(waist[a],waist[b],f);
    const top = [[0,waist[0][1],waist[0][2]],...STARTS.map(start),[.016,waist[5][1],waist[5][2]],[0,waist[5][1],waist[5][2]]];
    const legless = resting(body,['quads','hamstrings','innerThigh']), atRest = trouserRings(legless)[SEAT];
    const seat = trouserRings(body)[SEAT].map(([x,y,z]) => [hip+x,y,z]), crotch = -.25*body.thigh, fore = seat[9][2], rear = seat[5][2];
    const hem = [[0,.78*crotch,.90*fore],seat[8],seat[9],...seat.slice(0,6),[.018,crotch-.007,.86*rear],[0,crotch-.004,.81*rear]];
    // A big thigh carries the hip with it: what it adds at the hem arrives early on the way down from the belt.
    const added = [[0,0,0],[8],[9],[0],[1],[2],[3],[4],[5],[0,0,0],[0,0,0]].map(a => a.length > 1 ? a : [0,1,2].map(k => seat[a[0]][k]-(k ? 0 : hip)-atRest[a[0]][k]));
    const toward = (p, i, down) => { const more = arrived(down)-down; return lerp(p,hem[i],down).map((v,k) => k === 1 ? v : v+more*added[i][k]); };
    const [low,mid] = ROWS.map((down,row) => top.slice(0,FRONT+1).map((p,i) => {
      const [x,z] = SWELL[i][row] ?? [0,0], [px,py,pz] = toward(p,i,down);
      return [px+x,py,pz+z*(z > 0 ? belly : butt)];
    }));
    const between = ([a,b,c,d,e,f]) => [a,lerp(a,b,.5),b,lerp(b,c,.5),c,d,e];
    // The flank is straight from belt to hem, so the seat's rows can start on it where they like.
    const belted = [top[FRONT],...between(top.slice(FRONT+1))], hemmed = [hem[FRONT],...between(hem.slice(FRONT+1))];
    const moved = [added[FRONT],...between(added.slice(FRONT+1))];
    const seated = [hemmed,...SEAT_ROWS.map((down,row) => belted.map((p,i) => {
      const [x,z] = BUTT[row][i-1] ?? [0,0], [px,py,pz] = lerp(p,hemmed[i],down).map((v,k) => k === 1 ? v : v+(arrived(down)-down)*moved[i][k]);
      return [px+x,py,pz+butt*z];
    })),belted];
    // Between the legs the fly turns under and back in small steps. Under each leg the seat is round, for when the leg is raised;
    // only the buttock's inner corner stays level, since it shows between the legs.
    const under = [[0,.95*crotch,.80*fore],[0,crotch,.35*fore]], cleft = hem.at(-1), inner = hem.at(-2), near = seat[7];
    const rim = [...hem.slice(1,-1),near,hem[1]], round = rim.map((p,i) => [hip+.70*(p[0]-hip),p[1]-DROP[i]*body.thigh,.70*p[2]]);
    const half = [
      ...[low,mid,top].flatMap((row,r) => SPLIT[r].flatMap((other,i) => {
        const a = [hem,low,mid][r][i], b = [hem,low,mid][r][i+1], c = row[i+1], d = row[i];
        return tagged(other ? [[a,b,d],[b,c,d]] : [[a,b,c],[a,c,d]],groupAt('pelvis',.5,PANELS[i]));
      })),
      ...net(seated,FALLS).map((face,n) => tagged([face],groupAt('pelvis',.5,CHEEK[(n>>1)%7]))[0]),
      ...[[hem[0],under[0],hem[1]],[under[0],near,hem[1]],[under[0],under[1],near],[under[1],cleft,inner],[under[1],inner,near]],
      ...panels(round,rim), ...sectionLid(round).map(f => f.reverse()),
    ];
    const pants = [...half,...mirrored(half)];

    const beltLow = swell(waist,1.03), beltHigh = swell(trunk(body,BELT[1]),1.04);
    const belt = [...tube([beltLow,beltHigh].map(flatRing)), ...flatLid(beltHigh), ...flatLid(beltLow).map(f => f.reverse())];
    // A block standing on the belt between two of its corners, `from` to `to` of the way along.
    function block(i, j, from, to, spill, proud) {
      const a = beltLow[i] ?? mirrored([[beltLow[0]]])[0][0], b = beltLow[j], c = beltHigh[j], d = beltHigh[i] ?? mirrored([[beltHigh[0]]])[0][0];
      const base = [[from,-spill],[to,-spill],[to,1+spill],[from,1+spill]].map(([f,g]) => lerp(lerp(a,b,f),lerp(d,c,f),g));
      const length = Math.hypot(b[0]-a[0],b[2]-a[2]), out = [-(b[2]-a[2])/length,0,(b[0]-a[0])/length];
      const face = base.map(p => p.map((v,k) => v+proud*out[k]));
      return [...panels([...base,base[0]],[...face,face[0]]),face,base.slice().reverse()];
    }
    const plate = block(-1,0,.34,.66,-.20,.008);
    const loops = [...block(0,1,.18,.36,.06,.003),...block(4,5,.62,.80,.06,.003)];
    const buckle = block(-1,0,.24,.76,.08,.007);
    const origin = joints.at.pelvis;
    return [surface('ivory',[...pants,...loops,...mirrored(loops)],[1,1,1],origin), surface('navy',[...belt,...plate],[1,1,1],origin),
      surface('gold',buckle,[1,1,1],origin)];
  },
};
