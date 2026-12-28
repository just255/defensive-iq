// The print of a built module's sources: build.mjs writes it into the module's first line, and page-check.mjs compares it with the
// files as they are now. It needs nothing installed.
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { readText } from "../read-text.mjs";

// The built modules, beside this file: the players, and the screen where one is made, which has a folder of its own in src/.
export const BUILT = "player.mjs", BUILT_SCREEN = "screen.mjs", SCREEN = "screen/";
const isSourceOf = (built, file) => file.startsWith(SCREEN) === (built === BUILT_SCREEN);

// The sha256 of `texts`, pairs of a file's name and its text, whatever order they come in.
export function printOf(texts) {
	if (!texts.length) throw new Error("There is no file to take a print of");
	const sorted = [...texts].sort(([a], [b]) => (a < b ? -1 : 1));
	return sorted.reduce((hash, [name, text]) => hash.update(`${name}\0${text}\0`), createHash("sha256")).digest("hex");
}

// Every file in `folder` and below, as { file, text }: its path from there with forward slashes, and its text with LF line ends.
export function filesIn(folder) {
	return readdirSync(folder, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => join(one.parentPath, one.name))
		.map((path) => ({ file: relative(folder, path).replaceAll("\\", "/"), text: readText(path) }));
}

// The print of the files in `folder`, a src/, that the module `built` is made of.
export const sourcesHash = (folder, built = BUILT) => printOf(filesIn(folder).filter(({ file }) => isSourceOf(built, file)).map(({ file, text }) => [file, text]));

// The first line of the module `built` from the files that `player`, a folder like this one, has in src/ now.
export const firstLine = (player, built = BUILT) => `// Built by player/build.mjs from player/src: change the files there and build again. Their print: ${sourcesHash(join(player, "src"), built)}`;
