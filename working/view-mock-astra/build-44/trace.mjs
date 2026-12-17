// One play's runners, each time something changes. node build-44/trace.mjs mph deg spray bases outs
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const { Contact, Field, Launch, PlayCount, Regulation, Runners, Play, Spin, Vec2, Vec3 } = TL;
const [mph, deg, spray, held, outs] = process.argv.slice(2);
const s = Launch.launch_state(+mph, +deg, +spray, { pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: 2200 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(+deg, 10))); s.contact_at = new Vec3(0, .8, Field.FRONT_Z);
const bases = [1, 2, 3].map((b) => held.includes(b) ? 0 : Regulation.EMPTY_BASES[b - 1]);
const make = Play.make, decide = Runners.decide;
Runners.decide = function (r, t, d, e) { const need = Runners.time_to_next(r, t), b = Runners.next_base(r), go = decide.call(Runners, r, t, d, e); console.log(`   ${(t - .45).toFixed(2)} ${r.who} on ${b}: needs ${need.toFixed(2)}, defense ${d.toFixed(2)}, e ${e.toFixed(2)} -> ${go ? 'goes' : 'holds'}`); return go; };
Play.make = function (...a) { const p = make.apply(this, a); let was = ''; const enter = p._enter; p._enter = function (n) { enter.call(this, n); const now = this.runners.map((r) => `${r.who} last${r.last_base} on${r.on_base} to${r.target} ${r.mode}${r.held_up ? ' HELD' : ''}`).join(' | ') + ` | ball ${this.holder || (this.throw ? 'thrown' : this._touched ? 'down' : 'air')}`; if (now !== was) console.log((this.t - .45).toFixed(2), now); was = now; }; return p; };
const r = PlayCount.simulate({ launch: s, t_contact: .45, rng: mulberry32(1), bases, outs: +outs, runner_error: 0 });
console.log(r.scoring, r.runs, r.bases_after);
