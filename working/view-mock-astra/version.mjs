// The Count's build number: one more than the commits that changed index.html. index.html's VERSION says which build a
// page is, version.json which one the site serves; an open page compares the two. `stamp` writes VERSION into its source
// file and builds the page, which puts it in the address of every module too.
// Run in this folder, before committing a new index.html: node version.mjs stamp [folder]   (folder: the copy to stamp)
//                                                         node version.mjs check [folder]   (exit 1 when they differ)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { PAGE, VERSION_FILE, VERSION_LINE, withVersion, writePage } from "./build-page.mjs";
import { readText } from "./read-text.mjs";

const [command, folder = "."] = process.argv.slice(2);
const SOURCE = `${folder}/${VERSION_FILE}`, SERVED = `${folder}/version.json`;

if (command === "stamp") {
	const commits = execFileSync("git", ["rev-list", "--count", "HEAD", "--", "index.html"], { encoding: "utf8" });
	const version = Number(commits) + 1;
	writeFileSync(SOURCE, withVersion(SOURCE).text.replace(VERSION_LINE, `const VERSION = ${version};`));
	console.log(writePage(folder));
	writeFileSync(SERVED, `${JSON.stringify({ version })}\n`);
	console.log(`stamped ${version}`);
} else if (command === "check") {
	const inPage = withVersion(`${folder}/${PAGE}`).version, served = JSON.parse(readText(SERVED)).version;
	console.log(`VERSION: ${inPage === served ? "PASS" : "FAIL"} ${PAGE} ${inPage}, version.json ${served}`);
	if (inPage !== served) process.exitCode = 1;
} else {
	throw new Error("node version.mjs stamp|check [folder]");
}
