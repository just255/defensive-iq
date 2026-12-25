// Builds player.mjs, the one module the page loads, from the files in src/:
//   npm ci                     (once, in this folder: the bundler)
//   node build.mjs [folder]    (folder: the copy of player/ to build, the one this file is in when left out)
// `three` stays outside: the page brings its own. page-check.mjs fails when src/ has changed since the last build.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { BUILT, firstLine } from "./sources-hash.mjs";

// Functions of the pieces that are asked for the same thing again and again: for every point of a muscle, for each of sixteen pieces of
// a glove, for a sleeve that moves over fingers that do not. The files stay as they are; in the bundle each of these is called through
// `once`, which keeps what it made: `made` is the piece's own function, and onceFor() is in src/watched.mjs.
const KEPT = {
	"muscles.mjs": { name: "drivers", once: (made) => `function drivers(body) { return onceFor(${made}, body, () => ${made}(body)); }` },
	"batting_glove.mjs": { name: "leather", once: (made) => `function leather(body) { return onceFor(${made}, body, () => ${made}(body)); }` },
	// The search for how the fingers close looks at the fingers and the bat, not at the palm, which only turns with the wrist.
	"bat_grip.mjs": { name: "closeHand", once: (made) => `export function closeHand(body, joints, palm, digits, hold = grip(body, joints), how = CLOSED) {
		const wrist = [[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(hold.wrist), key = JSON.stringify([digits, hold.knob, hold.along, wrist, how]);
		return [...${made}(body, joints, palm, { thumb: { centers: [], parts: [] } }, hold, how), ...onceFor(${made}, key, () => ${made}(body, joints, [], digits, hold, how).slice(1))];
	}` },
};

// Puts KEPT into the bundle of `src`. A function that is not there exactly once, or a file the bundle never asked for, stops the build.
const keeping = (src) => ({ name: "keeping", setup(bundler) {
	const pieces = join(src, "pieces"), used = new Set();
	bundler.onLoad({ filter: /\.mjs$/ }, ({ path }) => {
		const file = basename(path), kept = dirname(path) === pieces && KEPT[file];
		if (!kept) return undefined;
		used.add(file);
		const { name, once } = kept, own = new RegExp(`^(?:export )?(function|const) ${name}\\b`, "gm"), made = `${name}Made`, text = readFileSync(path, "utf8");
		if (text.match(own)?.length !== 1) throw new Error(`${path} has no function ${name} to keep: see KEPT in build.mjs`);
		return { contents: `import { onceFor } from ${JSON.stringify(join(src, "watched.mjs"))};\n${text.replace(own, `$1 ${made}`)}\n${once(made)}\n` };
	});
	bundler.onEnd(({ errors }) => {
		const missed = Object.keys(KEPT).filter((file) => !used.has(file));
		if (!errors.length && missed.length) throw new Error(`The module never asks for ${missed.join(", ")}: see KEPT in build.mjs`);
	});
} });

// Writes the module of `player`, whole or not at all, and gives its path.
export async function buildPlayer(player = import.meta.dirname) {
	const src = resolve(player, "src"), path = join(player, BUILT);
	const first = firstLine(player);   // before the files are read: one that changes meanwhile is then noticed
	const { outputFiles: [{ text }] } = await build({ entryPoints: [join(src, "index.mjs")], external: ["three"], plugins: [keeping(src)],
		bundle: true, minify: true, write: false, format: "esm", target: "es2022", charset: "utf8", legalComments: "inline", logLevel: "warning" });
	writeFileSync(`${path}.new`, `${first}\n${text}`);
	renameSync(`${path}.new`, path);
	return path;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const path = await buildPlayer(process.argv[2]);
	console.log(`${path}: ${readFileSync(path).length} bytes`);
}
