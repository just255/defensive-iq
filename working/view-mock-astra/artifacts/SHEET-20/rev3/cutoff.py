"""SHEET-20 rev 3 prototype: an outfielder with no play throws to the cutoff man. Run from build-21/: python cutoff.py"""
s = open('base.html', encoding='utf-8', newline='').read()
def sub(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old)
    s = s.replace(old, new)

# Choice: the base the cutoff lines up with
sub("""		// RD8's five triggers (choice.gd:30-37).
""", """		line_up(entries) {
			let last = null;
			for (const entry of entries) {
				last = entry;
				if (entry.arrive_t - entry.delivery.t >= Choice.THROW_MARGIN_S) {
					break;
				}
			}
			return last;
		},
		// RD8's five triggers (choice.gd:30-37).
""")
# Covers: who, where
sub("""		ready_t(spot, base, start_t, t_contact, vmax) {
""", """		CUTOFF_SHARE: 0.38,
		cutoff(primary, covers) {
			return Defense.is_outfielder(primary) ? Covers._other_middle(covers.get(2)) : "";
		},
		cutoff_spot(from, base) {
			return from.lerp(Field.base_pos(base), Covers.CUTOFF_SHARE);
		},
		ready_t(spot, base, start_t, t_contact, vmax) {
""")
# Runners: each base ahead at contact
sub("""		_run_if_forced(answer, forced) {
""", """		bases_ahead(r) {
			const out = [];
			for (let base = r.motion.goal_base; base <= Regulation.HOME_PLATE; base += 1) {
				out.push({ base: base, arrive_t: Runners.arrival_t(r, base) });
			}
			return out;
		},
		_run_if_forced(answer, forced) {
""")
sub("""			this._cover_t = new Map();
			this._reached_now""", """			this._cover_t = new Map();
			this._cutoff_k = -1;
			this._cutoff_spot = null;
			this._cutoff_base = -1;
			this._reached_now""")
sub("""					this._vmax[c]));
			}
		}
""", """					this._vmax[c]));
			}
			const cut = Covers.cutoff(this.fielders[k].position, covers);
			if (cut === "") {
				return;
			}
			this.i = 0;
			this.t = this._time_at(0);
			const rec = this._predicted_hold();
			const line = Choice.line_up(Runners.bases_ahead(this.runners[0]).map(({ base, arrive_t }) =>
				({ base: base, arrive_t: arrive_t, delivery: Throw.delivery(rec, base, this._cover_time(base), this.t) })));
			this._cutoff_k = Defense.POSITIONS.indexOf(cut);
			this._cutoff_base = line.base;
			this._cutoff_spot = Covers.cutoff_spot(this._spot_run_target(k), line.base);
			this.fielders[this._cutoff_k].role = "cutoff";
		}

		// The throw to the cutoff man, caught where he is when it gets to him on his run.
		_cutoff_throw() {
			const release = Throw.release_t(this._hold.hold, this._hold.exchange, this._hold.touch, this.t);
			for (let n = this.i + 1; n < Play.LIMIT_STEPS; n++) {
				const at_t = this._time_at(n);
				if (at_t <= release) { continue; }
				const to = this._spot_pos_at(this._cutoff_k, at_t);
				const arrive = release + Throw.flight_s(Field.ground_distance(to.sub(this._hold.pos)) * U.M_TO_FT, this._hold.mph);
				if (arrive <= at_t) {
					return { kind: Choice.THROW, base: -1, to: to, in_flight: false, receiver: this._cutoff_k,
						release_t: release, arrive_t: arrive, held_t: at_t, decided_n: this.i };
				}
			}
			throw new Error("no cutoff throw");
		}
""")
sub("""				this._move_mover(c);
			}
		}
""", """				this._move_mover(c);
			}
			if (this._cutoff_k >= 0) {
				this._move_mover(this._cutoff_k);
			}
		}
""")
sub("""			const at_intercept = Read.ball_at(this.path, this._primary.i);
			const p = at""", """			if (k === this._cutoff_k) {
				return this._cutoff_spot;
			}
			const at_intercept = Read.ball_at(this.path, this._primary.i);
			const p = at""")
sub("""from: this.fielders[this._holder_k].pos, to_base: this._plan.base,""", """from: this.fielders[this._holder_k].pos, to: this._plan.to, to_base: this._plan.base,""")
sub("""			return Throw.hold_record(this.fielders[r], Field.base_pos(this._plan.base), held_t, true, held_t, this._vmax[r]);""",
"""			return Throw.hold_record(this.fielders[r], this._plan.to, held_t, true,
				Outs.hold_base(this._plan.to) >= 0 ? held_t : -Infinity, this._vmax[r]);""")
sub("""			if (pick === null) {
				this._plan = { kind: Choice.HOLD };""", """			if (pick === null && this._cutoff_k >= 0 && k === this._primary.fielder && this._live_runners().length > 0) {
				this._plan = this._cutoff_throw();
				this._carry = null;
			} else if (pick === null) {
				this._plan = { kind: Choice.HOLD };""")
sub("""this._plan = { kind: Choice.THROW, base: pick.base, in_flight""", """this._plan = { kind: Choice.THROW, base: pick.base, to: Field.base_pos(pick.base), in_flight""")
sub("""this.throw.from.lerp(Field.base_pos(this.throw.to_base), f)""", """this.throw.from.lerp(this.throw.to, f)""")
open('cut.html', 'w', encoding='utf-8', newline='').write(s)
