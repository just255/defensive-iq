s=open('index.html',encoding='utf-8',newline='').read()
a="""				this._plan = { kind: Choice.HOLD };
				this._carry = null;
"""
assert s.count(a)==1
b="""				const lead = this._live_runners()[0];
				const b = lead ? (lead.on_base >= 0 ? Runners.next_base(lead) : lead.target) : -1;
				if (lead && Defense.is_outfielder(this.holder) && this._covers.has(b) && this._covers.get(b) !== k) {
					const d = Throw.delivery(this._hold, b, this._cover_time(b), this.t, null);
					if (!d.carry) {
						this._plan = { kind: Choice.THROW, base: b, in_flight: false, receiver: this._covers.get(b),
							release_t: d.release_t, arrive_t: d.arrive_t, held_t: d.t, decided_n: this.i };
						this._carry = null;
						return;
					}
				}
"""
open('build-19/throwin.html','w',encoding='utf-8',newline='').write(s.replace(a,b+a))
