// Builds the two modules from the files in src/: player.mjs, which the page loads, and screen.mjs, the screen where a player is made, from src/screen/:
//   npm ci                     (once, in this folder: the bundler)
//   node build.mjs [folder]    (folder: the copy of player/ to build, the one this file is in when left out)
// `three` stays outside: the page brings its own. So does player.mjs for the screen, which has what it needs of the package from there alone. page-check.mjs fails when src/ has changed since the last build.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { BUILT, BUILT_SCREEN, firstLine, SCREEN } from "./sources-hash.mjs";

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

const ENTRY = "index.mjs", OUTSIDE = "three";   // the package's one door, and what every page brings
// Holds the files of the screen to what is theirs: each other, three, and the package through its door, which becomes the module
// `built` when it is given. Any other import stops the build.
const screenImports = (src, built) => ({ name: "screen imports", setup(bundler) {
	const own = join(src, SCREEN), door = join(src, ENTRY);
	bundler.onResolve({ filter: /./ }, ({ path, importer, resolveDir, kind }) => {
		if (kind === "entry-point" || path === OUTSIDE || !importer.startsWith(own)) return undefined;
		const wanted = /^\.{1,2}\//.test(path) ? resolve(resolveDir, path) : path;
		if (wanted === door) return built && { path: `./${built}`, external: true };
		if (!wanted.startsWith(own)) throw new Error(`${importer} imports ${path}: a file of src/${SCREEN} imports only its neighbors, ${OUTSIDE} and ../${ENTRY}`);
		return undefined;
	});
} });

// The modules, each with the file in src/ it starts from and its plugins. `tried` are the plugins of a bundle that is made first and thrown
// away: the bundler does not look into a file that stays outside, so only with the package inside does a name it lacks stop the build.
export const OUTPUTS = [
	{ built: BUILT, entry: ENTRY, plugins: (src) => [keeping(src)] },
	{ built: BUILT_SCREEN, entry: `${SCREEN}main.mjs`, plugins: (src) => [screenImports(src, BUILT)], tried: (src) => [screenImports(src)] },
];

// The bundle of one of OUTPUTS, from the files in `src`: its `text`, and the bundler's `metafile`, which lists the files in it.
export async function bundle(src, { entry, plugins, tried }) {
	const made = (own) => build({ entryPoints: [join(src, entry)], external: [OUTSIDE], plugins: own(src), metafile: true,
		bundle: true, minify: true, write: false, format: "esm", target: "es2022", charset: "utf8", legalComments: "inline", logLevel: "warning" });
	if (tried) await made(tried);
	const { outputFiles: [{ text }], metafile } = await made(plugins);
	return { text, metafile };
}

// Writes the modules of `player`, each whole and none when one cannot be built, and gives the path of the players' own.
export async function buildPlayer(player = import.meta.dirname) {
	const src = resolve(player, "src"), made = [];
	for (const output of OUTPUTS) {
		const first = firstLine(player, output.built);   // before the files are read: one that changes meanwhile is then noticed
		made.push({ path: join(player, output.built), text: `${first}\n${(await bundle(src, output)).text}` });
	}
	for (const { path, text } of made) {
		writeFileSync(`${path}.new`, text);
		renameSync(`${path}.new`, path);
	}
	return join(player, BUILT);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const folder = dirname(await buildPlayer(process.argv[2]));
	for (const { built } of OUTPUTS) console.log(`${join(folder, built)}: ${readFileSync(join(folder, built)).length} bytes`);
}
