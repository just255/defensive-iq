s=open('index.html',encoding='utf-8',newline='').read()
a="""				this._plan = { kind: Choice.HOLD };
				this._carry = null;
"""
assert s.count(a)==1
b="""				const lead = this._live_runners()[0];
				if (lead && Defense.is_outfielder(this.holder) && @COND@) {
					const standing = lead.on_base >= 0;
					const from = standing ? Runners.next_base(lead) : lead.target;
					let base = -1, d = null;
					for (let n = from; n <= Regulation.HOME_PLATE; n++) {
						const c = this._covers.get(n);
						if (c === undefined || c === k) { continue; }
						base = n;
						d = Throw.delivery(this._hold, n, this._cover_time(n), this.t, null);
						const at = standing ? this.t + Runners.time_to_next(lead, this.t) : Runners.arrival_t(lead, n);
						if (standing || at - d.t >= @M@) { break; }
					}
					if (base >= 0 && !d.carry) {
						this._plan = { kind: Choice.THROW, base: base, in_flight: false, receiver: this._covers.get(base),
							release_t: d.release_t, arrive_t: d.arrive_t, held_t: d.t, decided_n: this.i };
						this._carry = null;
						return;
					}
				}
"""
for name,cond,m in (("ahead","true","Choice.THROW_MARGIN_S"),("ahead-run","lead.on_base < 0","Choice.THROW_MARGIN_S")):
    open(f'build-19/{name}.html','w',encoding='utf-8',newline='').write(s.replace(a,b.replace("@COND@",cond).replace("@M@",m)+a))
