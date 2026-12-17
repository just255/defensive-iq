// Builds build-43/proto.html: the runners read the relay, not a throw the outfielder never makes. node build-43/proto.mjs [margin] [sd]
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');
const e = (a, b) => { if (s.split(a).length !== 2) throw Error(a); s = s.replace(a, () => b); };
e(`			const rec = this._next_hold();
			if (rec === null) {
				return Infinity;
			}
			return Throw.delivery(rec, b,`, `			const rec = this._relayed(this._next_hold());
			if (rec === null) {
				return Infinity;
			}
			return Throw.delivery(rec, b,`);
e(`		_live_runners() {`, `		_relayed(rec) {
			if (rec === null || this._cutoff === null || rec.position !== this.fielders[this._primary.fielder].position) {
				return rec;
			}
			const k = this._cutoff.fielder;
			const got = Throw.to_moving(rec, this.t, (t) => this._spot_pos_at(k, t), (n) => this._time_at(n), this.i + 1, Play.LIMIT_STEPS);
			return got === null ? rec : this._fielding_record(k, got.to, got.t, true);
		}

		_live_runners() {`);
e('RUN_MARGIN_S: 0.3,', `RUN_MARGIN_S: ${process.argv[2] ?? 0.3},`);
e('RUN_EST_SD_S: 0.25,', `RUN_EST_SD_S: ${process.argv[3] ?? 0.25},`);
writeFileSync('build-43/proto.html', s);
