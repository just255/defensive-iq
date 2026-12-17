// Every state of the bases and outs, mixed speeds and bad judgment: no passing, no shared base, no run on a caught third out, no stuck play.
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const { Contact, Field, Launch, PlayCount, Regulation, Runners, Play, Spin, Vec2, Vec3 } = TL;
const rnd = mulberry32(44), bad = {}, ex = {}; let plays = 0, stop = null;
const note = (k, what) => { if (stop?.has(k)) return; stop?.add(k); bad[k] = (bad[k] || 0) + 1; ex[k] ??= what; };
const at = Runners.at_contact, draw = Runners.draw_error; let wild = false;
Runners.at_contact = (who, start, speed, ...a) => at.call(Runners, who, start, Math.floor(rnd() * 100), ...a);
Runners.draw_error = (rng) => draw(rng) * (wild ? 8 : 1);
const make = Play.make; let name = '';
Play.make = function (...a) { const p = make.apply(this, a), enter = p._enter; p._enter = function (n) { enter.call(this, n);
  const live = this.runners.filter((r) => !Runners.done(r));
  for (let i = 1; i < live.length; i++) { if (live[i].path_m > live[i - 1].path_m + .01) note('passed', `${name} t ${(this.t - .45).toFixed(2)} ${live[i].who} past ${live[i - 1].who}`); if (live[i].who !== 'batter' && live[i].on_base > 0 && live[i].on_base === live[i - 1].on_base) note('shared', `${name} t ${(this.t - .45).toFixed(2)}`); }
  for (const r of live) if (!Number.isFinite(r.path_m)) note('nan', name); }; Play.last = p; return p; };
for (wild of [false, true]) for (let i = 0; i < 4000; i++) {
  const mph = 50 + rnd() * 65, deg = -10 + rnd() * 70, spray = -46 + rnd() * 92, mask = Math.floor(rnd() * 8), outs = Math.floor(rnd() * 3), seed = Math.floor(rnd() * 1e9);
  const s = Launch.launch_state(mph, deg, spray, { pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: 2200 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(deg, 10))); s.contact_at = new Vec3(0, .8, Field.FRONT_Z);
  const bases = [0, 1, 2].map((k) => mask >> k & 1 ? 0 : Regulation.EMPTY_BASES[k]); name = `${mph.toFixed(1)} ${deg.toFixed(1)} ${spray.toFixed(1)} on ${mask.toString(2)} outs ${outs} seed ${seed} wild ${wild}`;
  stop = new Set(); plays++;
  let r; try { r = PlayCount.simulate({ launch: s, t_contact: .45, rng: mulberry32(seed), bases, outs }); } catch (err) { note('threw ' + err.message, name); continue; }
  if (r.error) note('error ' + r.error, name);
  const p = Play.last; if (outs < 2 && p.ruling === Play.CAUGHT && p._events.some((e) => e.kind === 'safe' && e.base === 4 && e.t <= p._result.t)) note('run before the catch', name + ' ' + JSON.stringify(p._events) + ' caught ' + p._result.t + ' lands ' + (p._in_air?.land_t + .45) + ' runs ' + r.runs + ' ' + JSON.stringify(p.runners.map((x) => [x.who, x.speed, x.air_sure, x.react_end])));
  const men = bases.filter((b) => b !== Regulation.EMPTY_BASES[0]).length + 1;
  if (r.ruling !== 'foul' && p.ruling !== Play.FOUL && outs + r.outs < 3 && r.runs + r.outs + r.bases_after.filter((b) => b !== Regulation.EMPTY_BASES[0]).length !== men) note('a man lost', `${name} runs ${r.runs} outs ${r.outs} after ${r.bases_after}`);
}
console.log(plays, 'plays', JSON.stringify(bad), JSON.stringify(ex, null, 1));
