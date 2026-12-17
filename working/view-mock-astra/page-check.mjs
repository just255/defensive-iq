// node page-check.mjs [folder]: index.html is exactly what its source files build, and its markup file holds no code.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
import { readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { firstDifference, lineOf, MARKER, MARKUP, PAGE, pagePieces } from "./build-page.mjs";
import { readText } from "./read-text.mjs";
import { checker } from "./tl-blocks.mjs";

const FOLDER = process.argv[2] ?? import.meta.dirname;
const SOURCES = dirname(MARKUP), NOT_PARTS = [MARKUP, `${SOURCES}/README.md`];
const SHOWN = 100;   // characters of the code found, in a message
const LINKS = ["icon", "apple-touch-icon", "manifest"];   // the only files the page's head may name
const { row, failures } = checker();

// Whether the <link> `tag` names only files of LINKS: every word of its rel, which may hold several. As in a browser, the
// first rel counts, and an attribute that only ends in "rel" is another one.
function isHeadLink(tag) {
	const attributes = tag.replace(/^<[a-z]+/i, "").matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g);
	const rel = [...attributes].find(([, name]) => name.toLowerCase() === "rel");
	const words = (rel?.slice(2).find((value) => value !== undefined) ?? "").toLowerCase().split(/\s+/).filter(Boolean);
	return words.length > 0 && words.every((word) => LINKS.includes(word));
}

// The code in the markup: anything inside a script or a style element but a marker and the one import map, a file the page
// would load beside itself, and code in an attribute.
function codeIn(markup) {
	let importMaps = 0;
	const found = [], say = (at, what) => found.push(`${MARKUP} line ${lineOf(markup, at)}: ${what}`);
	for (const { index, 1: tag, 2: attributes, 3: body } of markup.matchAll(/<(script|style)\b([^>]*)>([\s\S]*?)(?:<\/\1\s*>|$)/gi)) {
		const own = body.replace(MARKER, "").trim();
		if (/\b(?:src|href)\s*=/i.test(attributes)) say(index, `<${tag}${attributes}> loads a file`);
		if (/\btype\s*=\s*["']?importmap\b/i.test(attributes)) {
			JSON.parse(own);
			if (++importMaps > 1) say(index, `<${tag}${attributes}> is a second import map`);
		} else if (own) say(index, `<${tag}${attributes}> holds ${JSON.stringify(own.slice(0, SHOWN))}`);
	}
	// Whole tags: a ">" inside quotes does not end one.
	for (const { index, 0: tag, 1: name } of markup.matchAll(/<([a-z][a-z0-9-]*)(?:"[^"]*"|'[^']*'|[^"'>])*>/gi)) {
		const names = tag.replace(/"[^"]*"|'[^']*'/g, '""'), start = JSON.stringify(tag.slice(0, SHOWN));
		if (/[\s"'/](?:on[a-z]+|style|srcdoc)\s*=/i.test(names) || /\bjavascript:/i.test(tag)) say(index, `code in an attribute: ${start}`);
		if (/^(?:iframe|object|embed)$/i.test(name) || (/^link$/i.test(name) && !isHeadLink(tag))) say(index, `${start} loads a file`);
	}
	return found;
}

row("index.html is what its files build", () => {
	const difference = firstDifference(readText(join(FOLDER, PAGE)), pagePieces(FOLDER));
	return [!difference, difference && `${difference}. Code goes in the files, then: node build-page.mjs`];
});
row("the markup file holds no script or style code", () => {
	const found = codeIn(readText(join(FOLDER, MARKUP)));
	return [!found.length, found.join("; ")];
});
row(`every file in ${SOURCES}/ is a part of the page`, () => {
	const parts = new Set([...NOT_PARTS, ...pagePieces(FOLDER).map(({ file }) => file)]);
	const files = readdirSync(join(FOLDER, SOURCES), { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
		.map((f) => relative(FOLDER, join(f.parentPath, f.name)).replaceAll("\\", "/"));
	const unused = files.filter((file) => !parts.has(file));
	return [!unused.length, unused.length ? `no marker in ${MARKUP} names ${unused.join(", ")}` : `${files.length} files`];
});
process.exitCode = failures.length ? 1 : 0;
