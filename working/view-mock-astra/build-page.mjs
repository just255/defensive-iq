// Builds index.html and player/screen.html from their source files, the only way code gets into a page:
//   node build-page.mjs [folder]   (folder: the copy to build, the one this file is in when left out)
// page/page.html is the page's markup. Where a file's text goes it has a marker, `<!-- part: <path from the folder> -->`;
// the markers are the one list of the parts, in the page's order. page-check.mjs fails when index.html is anything else.
// The page's import map has the marker `<!-- modules -->`: there every module the page loads from this folder gets an address
// with the page's version, so a phone never runs a new page with an old module it kept.
// PAGES lists the pages. Parts are named from this folder, whatever the page; a module's address starts from the page's own folder.
// Another page than index.html has the marker `<!-- three -->` in its map: the address of three stands in page/page.html alone.
import { existsSync, renameSync, writeFileSync } from "node:fs";
import { join, posix } from "node:path";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";

export const PAGE = "index.html", MARKUP = "page/page.html";
// Each page with its markup file. The functions here take one of them, and the first when none is given.
export const PAGES = [{ page: PAGE, markup: MARKUP }, { page: "player/screen.html", markup: "player/src/screen/page.html" }];
const [GAME] = PAGES;
export const MARKER = /<!-- part: (\S+) -->/g;
export const MODULES = "<!-- modules -->", THREE = "<!-- three -->";
export const VERSION_FILE = "page/main/version.js", VERSION_LINE = /^const VERSION = (\d+);$/m;   // what `node version.mjs stamp` writes
const PART = /^(?:\w[\w.-]*\/)*\w[\w.-]*\.(?:js|css|b64|svg)$/;   // a script, a style, data or a drawing, inside the folder
const SHOWN = 100;   // characters of a differing line in a message: a data line has 300,000

// The text of `path` and the version on its VERSION line, which it must have.
export function withVersion(path) {
	const text = readText(path), line = text.match(VERSION_LINE);
	if (!line) throw new Error(`${path} has no "const VERSION = <number>;" line`);
	return { text, version: Number(line[1]) };
}

// The address of three in the import map of the game's page.
function threeAddress(folder) {
	const address = readText(join(folder, MARKUP)).match(/"three": "([^"]+)"/)?.[1];
	if (!address) throw new Error(`${MARKUP} has no address for "three" in its import map`);
	return address;
}

// The text of part `file`, without its last line break: the marker's own line has one. `markup` and `line` are the marker's, for the error.
function partText(folder, file, markup, line) {
	if (!PART.test(file)) throw new Error(`${markup} line ${line} names ${file}: a part is a .js, .css, .b64 or .svg file in this folder`);
	let text;
	try {
		text = readText(join(folder, file));
	} catch (e) {
		if (e.code !== "ENOENT") throw e;
		throw new Error(`${markup} line ${line} names ${file}, which does not exist`, { cause: e });
	}
	if (!text.endsWith("\n")) throw new Error(`${file} must end with a line break`);
	// Joined into the middle of a style, the mark becomes part of the next selector, and the browser drops that rule.
	if (text.includes("\ufeff")) throw new Error(`${file} holds a byte-order mark: save it as UTF-8 without one`);
	if (/<\/(?:script|style)/i.test(text)) throw new Error(`${file} would close the page's <script> or <style> element`);
	return text.slice(0, -1);
}

// The markup and the parts in the page's order, as { file, line, text }: each part whole, and the markup between the parts with
// the line it starts on.
function markupAndParts(folder, { markup: source }) {
	const markup = readText(join(folder, source)).replace(THREE, () => threeAddress(folder)), pieces = [], used = new Set();
	let from = 0, line = 1;
	const addMarkup = (to) => {
		const text = markup.slice(from, to);
		pieces.push({ file: source, line, text });
		line += text.split("\n").length - 1;
	};
	for (const marker of markup.matchAll(MARKER)) {
		const [whole, file] = marker;
		addMarkup(marker.index);
		if (used.has(file)) throw new Error(`${source} line ${line} names ${file} a second time`);
		used.add(file);
		pieces.push({ file, line: 1, text: partText(folder, file, source, line) });
		from = marker.index + whole.length;
	}
	addMarkup(markup.length);
	return pieces;
}

// Every import of a module by its address that a page of `folder` makes, as { by, address, file }: first those of `sources`, the
// page's own code as { file, text }, then those of the modules they load, and so on. `base` is the page's own folder; `file` is the path from `folder`. Names like
// "three" are not files here. Throws, naming the file and who loads it, when one cannot be read.
export function modulesFrom(folder, sources, base = ".") {
	const LOADS = /(?:\bfrom|\bimport\s*\(?)\s*["'](\.{1,2}\/[^"'?#]+)/g, imports = [], followed = new Set();
	const follow = (by, text, from) => {
		for (const [, address] of text.matchAll(LOADS)) {
			const file = posix.join(from, address);
			imports.push({ by, address, file });
			if (followed.has(file)) continue;
			followed.add(file);
			let source;
			try {
				source = readText(join(folder, file));
			} catch (e) {
				throw new Error(`${by} loads ${file}, which could not be read: ${e.message}`, { cause: e });
			}
			follow(file, source, posix.dirname(file));
		}
	};
	// The page's own code runs in the page, so its addresses start from the page's folder, not from the file's.
	for (const { file, text } of sources) follow(file, text, base);
	return imports;
}
// What the parts of one of our own pages load.
export const pageImports = (folder, page = GAME) => modulesFrom(folder, markupAndParts(folder, page), posix.dirname(page.page));
export const pageModules = (folder, page = GAME) => [...new Set(pageImports(folder, page).map(({ file }) => file))];
// The address of the module `file` in the import map of a page, without the version.
export function moduleAddress(file, { page }) {
	const address = posix.relative(posix.dirname(page), file);
	return address.startsWith("../") ? address : `./${address}`;
}

// The page in order, as { file, line, text }: what markupAndParts gives, with the modules' addresses in place of their marker.
export function pagePieces(folder, page = GAME) {
	const { markup } = page, pieces = markupAndParts(folder, page), { version } = withVersion(join(folder, VERSION_FILE));
	const marked = pieces.filter(({ file, text }) => file === markup && text.includes(MODULES));
	if (marked.length !== 1) throw new Error(`${markup} must have ${MODULES} once, in its import map`);
	const [{ line, text }] = marked, [before, after, more] = text.split(MODULES), at = line + lineOf(text, before.length) - 1;
	if (more !== undefined) throw new Error(`${markup} line ${at} has ${MODULES}, and so does a later one`);
	// All on the marker's own line, so that a line of the markup keeps its number.
	const addresses = pageModules(folder, page).map((file) => moduleAddress(file, page)).map((address) => `, "${address}": "${address}?v=${version}"`).join("");
	pieces.splice(pieces.indexOf(marked[0]), 1, { file: markup, line, text: before }, { file: markup, line: at, text: addresses }, { file: markup, line: at, text: after });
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

// Where the text `page` first differs from the page `pieces` build, `name` from `markup`, as a sentence with the page's line, the file and line it comes
// from, and both texts; "" when it does not.
export function firstDifference(page, pieces, { page: name, markup } = GAME) {
	const built = joinPieces(pieces);
	if (page === built) return "";
	let at = 0;
	while (at < page.length && page[at] === built[at]) at++;
	// The piece that builds the character at `at`. Past the last character of a part's last line, it is still that part.
	const ends = pieces.map(((end) => ({ text }) => end += text.length)(0));
	const found = ends.findIndex((end, i) => at < end || (at === end && (i === pieces.length - 1 || (pieces[i].file !== markup && built[at - 1] !== "\n"))));
	const { file, line, text } = pieces[found], partLine = line + lineOf(text, at - ends[found] + text.length) - 1;
	return `${name} line ${lineOf(page, at)} has ${shown(page, at)}, ${file} line ${partLine} builds ${shown(built, at)}`;
}

// Writes one page of `folder` from its files, whole: a new file takes the old one's place. A page that is already right is
// left alone, its time too: test-all.mjs takes browser results older than the page as stale. Says what it did, with the first
// thing it wrote over, so an edit made straight in the page is not lost unseen.
function writeOne(folder, one) {
	const { page: name } = one, page = join(folder, name), pieces = pagePieces(folder, one);
	const difference = existsSync(page) ? firstDifference(readText(page), pieces, one) : "there was none";
	if (!difference) return `${name}: already what the files build`;
	writeFileSync(`${page}.new`, joinPieces(pieces));
	renameSync(`${page}.new`, page);
	return `${name}: built. Before: ${difference}`;
}
// Writes every page of `folder`, and says a line for each.
export const writePage = (folder) => PAGES.map((one) => writeOne(folder, one)).join("\n");

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	console.log(writePage(process.argv[2] ?? import.meta.dirname));
}
