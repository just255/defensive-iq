// The Count's build number: one more than the commits that changed index.html. Each page's VERSION says which build it
// is, version.json which one the site serves; an open page compares the two.
// Run in this folder, before committing a new page: node version.mjs stamp [folder]   (folder: the copy to stamp)
//                                                   node version.mjs check [folder]   (exit 1 when they differ)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const [command, folder = "."] = process.argv.slice(2);
const PAGES = ["index.html", "slow.html"], SERVED = `${folder}/version.json`, LINE = /^const VERSION = (\d+);$/m;
const pages = PAGES.map(name => ({ name, text: readFileSync(`${folder}/${name}`, "utf8") }));
for (const { name, text } of pages) if (!LINE.test(text)) throw new Error(`${name} has no "const VERSION = <number>;" line`);

if (command === "stamp") {
	const commits = execFileSync("git", ["rev-list", "--count", "HEAD", "--", "index.html"], { encoding: "utf8" });
	const version = Number(commits) + 1;
	for (const { name, text } of pages) writeFileSync(`${folder}/${name}`, text.replace(LINE, `const VERSION = ${version};`));
	writeFileSync(SERVED, `${JSON.stringify({ version })}\n`);
	console.log(`stamped ${version}`);
} else if (command === "check") {
	const served = JSON.parse(readFileSync(SERVED, "utf8")).version;
	for (const { name, text } of pages) {
		const inPage = Number(text.match(LINE)[1]);
		console.log(`VERSION: ${inPage === served ? "PASS" : "FAIL"} ${name} ${inPage}, version.json ${served}`);
		if (inPage !== served) process.exitCode = 1;
	}
} else {
	throw new Error("node version.mjs stamp|check [folder]");
}
