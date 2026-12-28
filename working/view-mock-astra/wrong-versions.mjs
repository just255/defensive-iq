// Wrong versions of the page, for the node checks that prove a row can fail. Every edit is [old, new], and the old text is there exactly once.
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { MARKUP, PAGE, pageModules, pagePieces } from "./build-page.mjs";
import { readText } from "./read-text.mjs";
import { loadPage, pageBlock } from "./tl-blocks.mjs";

// `source` with `edits` made in it; `where` is what the error calls it.
function edited(source, edits, where) {
	for (const [old, wrong] of edits) {
		const found = source.split(old).length - 1;
		if (found !== 1) throw new Error(`${where} has this ${found} times, not once: ${old}`);
		source = source.replace(old, () => wrong);
	}
	return source;
}

// The files `files` of the page in `folder`, joined, with `edits` made in them, each [file, old, new].
export const codeOf = (folder, files, edits) => files.map((file) => edited(readText(join(folder, file)), edits.filter(([where]) => where === file).map(([, ...edit]) => edit), file)).join("\n");

// Gives holds(name, wanted, seen, versions), one row of `check`: `seen(edits)` gives what happens, which must be `wanted`, and must not be with any
// of `versions`, { name: edits }.
export const rowsOf = (check) => async (name, wanted, seen, versions) => {
	const wrongs = async (edits) => {
		const got = await seen(edits);
		return Object.keys(wanted).filter((key) => got[key] !== wanted[key]).map((key) => `${key}: ${JSON.stringify(got[key])}, not ${JSON.stringify(wanted[key])}`).join("; ");
	};
	try {
		const real = await wrongs([]), missed = [];
		for (const [version, edits] of Object.entries(versions)) if (!await wrongs(edits)) missed.push(version);
		check(name, !real && !missed.length, [real, missed.length && `NOT CAUGHT: ${missed.join("; ")}`, `wrong versions: ${Object.keys(versions).join("; ")}`].filter(Boolean).join(" | "));
	} catch (error) {
		check(name, false, error.stack.split("\n").slice(0, 3).join(" "));
	}
};

// The blocks `ids` of the page file `page`, with `edits` made in block `id`.
export function brokenBlock(ids, page, id, edits) {
	const own = loadPage(ids, page);
	vm.runInContext(edited(pageBlock(readText(page), id, page), edits, id), own, { filename: `wrong ${id}.js` });
	return own;
}

// A page of its own like that of `folder`, with `old` of `file` changed to `wrong`, given to `use`.
export function withPage(folder, file, old, wrong, use) {
	const copy = mkdtempSync(join(tmpdir(), "count-plays-"));
	try {
		for (const one of new Set([PAGE, MARKUP, ...pagePieces(folder).map((piece) => piece.file), ...pageModules(folder)])) cpSync(join(folder, one), join(copy, one));
		writeFileSync(join(copy, file), edited(readText(join(copy, file)), [[old, wrong]], file));
		return use(copy);
	} finally {
		rmSync(copy, { recursive: true });
	}
}
