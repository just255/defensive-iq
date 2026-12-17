// Builds index.html from its source files, the only way code gets into the page:
//   node build-page.mjs [folder]   (folder: the copy to build, the one this file is in when left out)
// page/page.html is the page's markup. Where a file's text goes it has a marker, `<!-- part: <path from the folder> -->`;
// the markers are the one list of the parts, in the page's order. page-check.mjs fails when index.html is anything else.
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";

export const PAGE = "index.html", MARKUP = "page/page.html";
export const MARKER = /<!-- part: (\S+) -->/g;
const PART = /^(?:\w[\w.-]*\/)*\w[\w.-]*\.(?:js|css|b64)$/;   // a script, a style or data, inside the folder
const SHOWN = 100;   // characters of a differing line in a message: a data line has 300,000

// The text of part `file`, without its last line break: the marker's own line has one. `line` is the marker's, for the error.
function partText(folder, file, line) {
	if (!PART.test(file)) throw new Error(`${MARKUP} line ${line} names ${file}: a part is a .js, .css or .b64 file in this folder`);
	let text;
	try {
		text = readText(join(folder, file));
	} catch (e) {
		if (e.code !== "ENOENT") throw e;
		throw new Error(`${MARKUP} line ${line} names ${file}, which does not exist`, { cause: e });
	}
	if (!text.endsWith("\n")) throw new Error(`${file} must end with a line break`);
	if (/<\/(?:script|style)/i.test(text)) throw new Error(`${file} would close the page's <script> or <style> element`);
	return text.slice(0, -1);
}

// The page in order, as { file, line, text }: each part whole, and the markup between the parts with the line it starts on.
export function pagePieces(folder) {
	const markup = readText(join(folder, MARKUP)), pieces = [], used = new Set();
	let from = 0, line = 1;
	const addMarkup = (to) => {
		const text = markup.slice(from, to);
		pieces.push({ file: MARKUP, line, text });
		line += text.split("\n").length - 1;
	};
	for (const marker of markup.matchAll(MARKER)) {
		const [whole, file] = marker;
		addMarkup(marker.index);
		if (used.has(file)) throw new Error(`${MARKUP} line ${line} names ${file} a second time`);
		used.add(file);
		pieces.push({ file, line: 1, text: partText(folder, file, line) });
		from = marker.index + whole.length;
	}
	addMarkup(markup.length);
	return pieces;
}

const joinPieces = (pieces) => pieces.map(({ text }) => text).join("");
export const lineOf = (text, at) => text.slice(0, at).split("\n").length;
// The line of `text` around `at`, cut short.
function shown(text, at) {
	const start = text.lastIndexOf("\n", at - 1) + 1, end = text.indexOf("\n", at);
	const from = Math.max(start, at - SHOWN / 2);
	return JSON.stringify(text.slice(from, Math.min(from + SHOWN, end < 0 ? text.length : end)));
}

// Where `page` first differs from the page `pieces` build, as a sentence with the page's line, the file and line it comes
// from, and both texts; "" when it does not.
export function firstDifference(page, pieces) {
	const built = joinPieces(pieces);
	if (page === built) return "";
	let at = 0;
	while (at < page.length && page[at] === built[at]) at++;
	// The piece that builds the character at `at`. Past the last character of a part's last line, it is still that part.
	const ends = pieces.map(((end) => ({ text }) => end += text.length)(0));
	const found = ends.findIndex((end, i) => at < end || (at === end && (i === pieces.length - 1 || (pieces[i].file !== MARKUP && built[at - 1] !== "\n"))));
	const { file, line, text } = pieces[found], partLine = line + lineOf(text, at - ends[found] + text.length) - 1;
	return `${PAGE} line ${lineOf(page, at)} has ${shown(page, at)}, ${file} line ${partLine} builds ${shown(built, at)}`;
}

// Writes the page of `folder` from its files, whole: a new file takes the old one's place. A page that is already right is
// left alone, its time too: test-all.mjs takes browser results older than the page as stale. Says what it did, with the first
// thing it wrote over, so an edit made straight in the page is not lost unseen.
export function writePage(folder) {
	const page = join(folder, PAGE), pieces = pagePieces(folder);
	const difference = existsSync(page) ? firstDifference(readText(page), pieces) : "there was none";
	if (!difference) return `${PAGE}: already what the files build`;
	writeFileSync(`${page}.new`, joinPieces(pieces));
	renameSync(`${page}.new`, page);
	return `${PAGE}: built. Before: ${difference}`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	console.log(writePage(process.argv[2] ?? import.meta.dirname));
}
