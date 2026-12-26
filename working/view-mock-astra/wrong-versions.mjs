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
