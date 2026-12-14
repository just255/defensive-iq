// Lead 2 probe: K0/K1/K2/K4 in mph through TL.Launch.launch_velocity on a merged page (argv[2]).
import { loadTL } from 'file:///E:/dev/defensive-iq/working/view-mock-astra/tl-blocks.mjs';
const page = process.argv[2];
const TL = loadTL(['tl-physics', 'tl-play'], page);
const { Ball, Vec2, Vec3, Bat, Surface, PlayCount, Launch, Units } = TL;
console.log('Launch', typeof Launch.launch_velocity, 'M_TO_FT', Units.M_TO_FT);
const B = PlayCount.BACKSTOP;
const levels = [['Youth', 70, 225, 25], ['13U', 90, 300, 60], ['HS', 90, 380, 60], ['MLB', 90, 400, 60]];
const fly = (park, mph, up, spray) => {
  const st = Ball.fly(Ball.start(new Vec3(0, 1, 0), Launch.launch_velocity(mph, up, spray), Vec3.ZERO), TL.Air.still(), null, park);
  const ev = [];
  for (const x of st) for (const e of x.events || []) if (!ev.includes(e)) ev.push(e);
  return { st, ev };
};
for (const [label, baseFt, wallFt, ft] of levels) {
  const park = PlayCount.park_of({ baseFt, wallFt, fenceH: 3, backstopFt: ft });
  const D = park.FOUL_WALL[0].y;
  const k0 = Math.abs(D - ft / Units.M_TO_FT);
  let k1 = null;
  for (let s = 10; s <= 90; s += .5) {
    const { st, ev } = fly(park, s, 30, 180);
    const w = ev.find(e => e.kind === Ball.WALL);
    if (w && w.pos.y > B.wallH + Bat.BALL_R && w.pos.y < B.netH - Bat.BALL_R) {
      k1 = { s, y: +w.pos.y.toFixed(3), dz: w.pos.z - (D - (Bat.BALL_R + Surface.BALL_CLEAR)), walls: ev.filter(e => e.kind === Ball.WALL).length, last: ev[ev.length - 1].kind, lastZ: +st[st.length - 1].pos.z.toFixed(3) };
      break;
    }
  }
  let k2 = null;
  for (let s = 10; s <= 90; s += .5) {
    const { st, ev } = fly(park, s, 60, 180);
    const i = st.findIndex(x => x.pos.z > D);
    if (i < 1) continue;
    const a = st[i - 1].pos, b = st[i].pos, y = a.y + (b.y - a.y) * (D - a.z) / (b.z - a.z);
    if (y > B.netH + Bat.BALL_R) {
      const last = st[st.length - 1];
      k2 = { s, y: +y.toFixed(3), last: ev[ev.length - 1].kind, mode: last.out_mode, z: +last.pos.z.toFixed(2), x: +last.pos.x.toFixed(2) };
      break;
    }
  }
  const hw = B.halfWidth;
  let n = 0, walls = 0, nets = 0, rest = 0, beside = 0;
  for (let s = 20; s <= 90; s += 10) for (let up = 20; up <= 80; up += 10) for (let h = 140; h <= 220; h += 10) {
    const { st, ev } = fly(park, s, up, h);
    n++;
    if (ev.some(e => e.kind === Ball.WALL)) walls++;
    const last = ev[ev.length - 1], p = st[st.length - 1].pos;
    if (last && last.kind === Ball.OUT_OF_PLAY && st[st.length - 1].out_mode === Ball.OUT_NET) nets++;
    const inStrip = Math.abs(p.x) < hw && p.z > D;
    if (inStrip && !(last && last.kind === Ball.OUT_OF_PLAY)) rest++;
    if (!inStrip && p.z > D && Math.abs(p.x) >= hw) beside++;
  }
  console.log(label, 'D', D.toFixed(4), 'K0 err', k0, 'K1', JSON.stringify(k1), 'K2', JSON.stringify(k2), 'K4', { n, walls, nets, rest, beside });
}
