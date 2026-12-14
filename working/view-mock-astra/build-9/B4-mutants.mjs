// B4 fix round: writes the reviewer's survivors R8, R9, R10 as copies of index.html under .proof-9/mut/<id>/, each
// one exact-text edit whose old text must occur exactly once in the page. Prints each edit's result.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const MUTANTS = [
	["R8", "NET_H: BACKSTOP.netH,", "NET_H: BACKSTOP.netH + 1,"],
	["R9", "netH: PARK_JSON.net_h });", "netH: PARK_JSON.net_h * 1.5 });"],
	["R10", "wallH: PARK_JSON.side_wall_h,", "wallH: PARK_JSON.side_wall_h * 2,"],
];

const page = readFileSync(new URL("index.html", ROOT), "utf8");
let bad = 0;
for (const [id, oldText, newText] of MUTANTS) {
	const count = page.split(oldText).length - 1;
	if (count !== 1) {
		console.log(`${id}: old text found ${count} time(s), not written`);
		bad += 1;
		continue;
	}
	const dir = new URL(`.proof-9/mut/${id}/`, ROOT);
	mkdirSync(dir, { recursive: true });
	writeFileSync(new URL("index.html", dir), page.replace(oldText, newText));
	console.log(`${id}: written, "${oldText}" -> "${newText}"`);
}
console.log(`${MUTANTS.length - bad} of ${MUTANTS.length} written`);
process.exitCode = bad ? 1 : 0;
