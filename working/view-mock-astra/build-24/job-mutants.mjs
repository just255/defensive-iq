import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const script = fileURLToPath(new URL("../play-check.mjs", import.meta.url));
const folder = new URL("mutants/", import.meta.url);
mkdirSync(folder, { recursive: true });

const cases = [
	["B01", "pitcher-misses-first", 'Covers._unless_primary("1B", primary, "P")', 'Covers._unless_primary("1B", primary, "RF")'],
	["B02", "pitcher-backs-up-second", 'line_up_base === Regulation.HOME_PLATE ? Regulation.HOME_PLATE : 3',
		'line_up_base === Regulation.HOME_PLATE ? Regulation.HOME_PLATE : 2'],
	["B03", "pitcher-backs-up-third-only", 'line_up_base === Regulation.HOME_PLATE ? Regulation.HOME_PLATE : 3', '3'],
	["B04", "pitcher-misses-grounder-backup", '["CF", 2], ["P", 1]', '["CF", 2], ["P", 2]'],
	["B05", "right-backs-up-third", '[["RF", 1], ["C", 1]', '[["RF", 3], ["C", 1]'],
	["B06", "catcher-backs-up-second", '[["RF", 1], ["C", 1]', '[["RF", 1], ["C", 2]'],
	["B07", "left-backs-up-second", '["LF", 3], ["CF", 2]', '["LF", 2], ["CF", 2]'],
	["B08", "center-backs-up-third", '["LF", 3], ["CF", 2]', '["LF", 3], ["CF", 3]'],
	["B09", "short-outfield-backup", 'OUTFIELD_BACKUP_M: 30.0', 'OUTFIELD_BACKUP_M: 20.0'],
	["B10", "short-base-backup", 'BACKUP_DEPTH_M: 38.0', 'BACKUP_DEPTH_M: 28.0'],
	["B10", "base-backup-wrong-line", 'const line = bag.sub(target);', 'const line = target.sub(bag);'],
	["B11", "no-near-zero-guard", 'line.length() < Covers.BACKUP_MIN_LINE_M', 'line.length() === 0.0'],
	["B12", "hold-shades-too-far", 'SHADE_M: 14.0', 'SHADE_M: 18.0'],
	["B12", "hold-passes-close-target", 'return line.length() <= Covers.SHADE_M ? target : start.add',
		'return start.add'],
	["B13", "no-backup-spacing", 'BACKUP_SPACING_M: 2.0', 'BACKUP_SPACING_M: 0.0'],
	["B14", "fielder-runs-early", 'this.t_contact + this.fielders[k].reaction;',
		'this.t_contact + this.fielders[k].reaction / 2;'],
	["B15", "run-passes-target", 'Math.min(run, dist)', 'run'],
	["B16", "catcher-leaves-home-on-outfield-ball", 'Covers._unless_primary("C", primary, "P")',
		'Covers._unless_primary("RF", primary, "P")'],
	["B17", "open-home-offered", 'throw_t: covers.has(base)\n\t\t\t\t\t? Throw.to_base(hold, base, this._cover_time(base), this.t_contact).t : Infinity,',
		'throw_t: Throw.to_base(hold, base, this._cover_time(base), this.t_contact).t,'],
	["B17", "open-home-looked-up", '!this._covers.has(b) || this._covers.get(b) === this._holder_k',
		'this._covers.get(b) === this._holder_k || !this._covers.has(b)'],
	["B18", "pitcher-leaves-home-when-catcher-fields", 'primary === "C" || Covers.to_outfield(target)',
		'Covers.to_outfield(target)'],
	["B19", "feet-pass-fence", 'return FieldClamp.feet(dist <= 0.0 ? spot : spot.add(target.sub(spot).div(dist).mul(Math.min(run, dist))),\n\t\t\t\tthis._park);',
		'return dist <= 0.0 ? spot : spot.add(target.sub(spot).div(dist).mul(Math.min(run, dist)));'],
	["B20", "outfield-includes-edge", 'Field.ground_distance(target) > Covers.INFIELD_EDGE_M',
		'Field.ground_distance(target) >= Covers.INFIELD_EDGE_M'],
	["T8", "cutoff-spot-shifts", 'CUTOFF_FRACTION: 0.38', 'CUTOFF_FRACTION: 0.33'],
	["TL play_cases L3: reactions are drawn", "reaction-draw-added", ': Body.reaction(Defense.is_outfielder(position), rng)',
		': (rng.randf(), Body.reaction(Defense.is_outfielder(position), rng))'],
];

async function run([row, name, correct, wrong]) {
	if (source.split(correct).length !== 2) throw new Error("Expected one edit for " + name);
	const page = new URL(name + ".html", folder);
	writeFileSync(page, source.replace(correct, wrong));
	const { status, log } = await new Promise((resolve, reject) => {
		const child = spawn(process.execPath, [script, fileURLToPath(page)], { windowsHide: true });
		let log = "";
		child.stdout.setEncoding("utf8").on("data", (chunk) => { log += chunk; });
		child.stderr.setEncoding("utf8").on("data", (chunk) => { log += chunk; });
		child.on("error", reject);
		child.on("close", (status) => resolve({ status, log: log.replaceAll("\r\n", "\n") }));
	});
	writeFileSync(new URL(name + ".txt", folder), log);
	const failing = log.split("\n").find((line) => line.startsWith("[FAIL] " + row));
	if (status !== 1 || !failing) {
		process.exitCode = 1;
		return name + ": expected " + row + ", got status " + status + "\n"
			+ log.split("\n").filter((line) => line.startsWith("[FAIL]")).join("\n");
	}
	return name + ": " + failing;
}

const selected = process.argv.slice(2);
const batch = selected.length ? cases.filter(([, name]) => selected.includes(name)) : cases;
if (selected.length && batch.length !== selected.length) throw new Error("Unknown mutant name");
for (let i = 0; i < batch.length; i += 4) {
	const lines = await Promise.all(batch.slice(i, i + 4).map(run));
	for (const line of lines) console.log(line);
}
