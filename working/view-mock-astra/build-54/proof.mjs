// Shows the publish gate failing on broken copies and passing on good ones: node build-54/proof.mjs
// First page-check.mjs, each case a fresh copy of the page and its files in the temp folder; then test-all.mjs and coverage.mjs,
// each case a small page with checks of its own. Exit 0 when every case ends as it should.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MARKUP, PAGE, pagePieces } from "../build-page.mjs";
import { ALLOWED, BLOCKS } from "../coverage.mjs";
import { readText } from "../read-text.mjs";
import { BROWSER_SPECS, specName } from "../test-all.mjs";

const J = join(import.meta.dirname, "..");
const read = (folder, file) => readText(join(folder, file));
const FILES = [...new Set([PAGE, "version.json", ...pagePieces(J).map(({ file }) => file)])];
const MAIN = "page/main/scoring.js", LINE = "function inningOver() {", TAIL = read(J, MAIN).trimEnd();
const write = (folder, file, text) => writeFileSync(join(folder, file), text);
// Replaces the one `from` in a copy's file.
function swap(folder, file, from, to) {
	const text = read(folder, file);
	if (text.split(from).length !== 2) throw new Error(`${file} does not hold ${from} once`);
	write(folder, file, text.replace(from, () => to));
}
const toCRLF = (folder) => FILES.forEach((file) => write(folder, file, read(folder, file).replaceAll("\n", "\r\n")));
const runIn = (folder, script, ...args) => spawnSync(process.execPath, [join(folder, script), ...args], { cwd: folder, encoding: "utf8" });
const run = (script, ...args) => runIn(J, script, ...args);
const pageSha = (folder) => createHash("sha256").update(read(folder, PAGE)).digest("hex");
const sha = pageSha(J);

// A copy with `to` in place of `from` in the markup file, then built.
const built = (from, to) => (folder) => {
	swap(folder, MARKUP, from, to);
	run("build-page.mjs", folder);
};

// Name, what is done to the copy, and the words page-check.mjs must fail with, or null when it must pass.
const CASES = [
	["an untouched copy", () => {}, null],
	["a copy with CRLF line ends", toCRLF, null],
	["a line added to the main script in index.html only", (f) => swap(f, PAGE, LINE, `let extra = 1;\n${LINE}`), `${MAIN} line 12 builds`],
	["a new <script> block in index.html only", (f) => swap(f, PAGE, '<script id="staff">', '<script id="extra">\nlet extra = 1;\n</script>\n<script id="staff">'), `${MARKUP} line 255 builds "<script id=\\"staff\\">"`],
	["code after the last line of a part, in index.html only", (f) => swap(f, PAGE, `${TAIL}\n`, `${TAIL} let extra = 1;\n`), `${MAIN} line 42 builds "}"`],
	["code after the page's end, in index.html only", (f) => write(f, PAGE, `${read(f, PAGE)}<script>let extra = 1;</script>\n`), `${MARKUP} line ${read(J, MARKUP).split("\n").length} builds ""`],
	["a source changed without a build", (f) => swap(f, MAIN, LINE, `let extra = 1;\n${LINE}`), `${MAIN} line 12 builds`],
	["a part file missing", (f) => rmSync(join(f, MAIN)), `names ${MAIN}, which does not exist`],
	["code in the markup file, built", built("</main>", "</main>\n<script>let extra = 1;</script>"), "holds \"let extra = 1;\""],
	["styles in the markup file, built", built("</style>", ".extra { top: 0; }\n</style>"), "holds \".extra { top: 0; }\""],
	["a script file loaded by the markup, built", built("</main>", '</main>\n<script src="extra.js"></script>'), "loads a file"],
	...['<main onclick="extra()">', '<main title="a > b" onclick="extra()">', '<main title="a"onclick="extra()">', '<main/onclick="extra()">', '<main style="top: 0">',
		'<main><iframe srcdoc="&lt;script&gt;let extra = 1&lt;/script&gt;"></iframe>'].map((tag) => [`code in an attribute, built: ${tag}`, built("<main>", tag), "code in an attribute"]),
	...['<link rel="stylesheet" href="extra.css">', '<link rel="modulepreload" href="extra.js">', '<iframe src="extra.html"></iframe>',
		'<link rel="icon stylesheet" href="extra.css">', '<link data-rel="icon" rel="stylesheet" href="extra.css">', '<svg><script href="extra.js"></script></svg>']
		.map((tag) => [`a loose file, built: ${tag}`, built("<main>", `<main>${tag}`), "loads a file"]),
	["a second import map, built", built("<main>", '<main><script type="importmap">{"imports":{"extra":"./extra.js"}}</script>'), "is a second import map"],
	["a word that only looks like code, built", built("<main>", '<main title="set on = 1">'), null],
	["a part outside the folder", (f) => swap(f, MARKUP, MAIN, "../outside.js"), "a part is a .js, .css or .b64 file in this folder"],
	["a part that closes its script", (f) => swap(f, MAIN, LINE, `</script>\n${LINE}`), `${MAIN} would close the page's`],
	["a file in page/ that no marker names", (f) => write(f, "page/main/extra.js", "let extra = 1;\n"), "names page/main/extra.js"],
];
let wrong = 0;
const say = (ok, name, detail) => { wrong += ok ? 0 : 1; console.log(`${ok ? "as it should" : "WRONG"}: ${name}\n    ${detail}`); };
// A fresh folder with a copy of `files`, handed to `use`, then removed.
function withFolder(files, use) {
	const folder = mkdtempSync(join(tmpdir(), "count-page-"));
	try {
		for (const file of files) cpSync(join(J, file), join(folder, file));
		use(folder);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
}
const withCopy = (use) => withFolder(FILES, use);
for (const [name, spoil, words] of CASES) withCopy((folder) => {
	spoil(folder);
	const { status, stdout, stderr } = run("page-check.mjs", folder);
	const failed = stdout.split("\n").filter((line) => line.startsWith("[FAIL]")).join("\n    ");
	say(words === null ? status === 0 : status === 1 && failed.includes(words), name, failed || `rc ${status}, no [FAIL] ${stderr}`);
});
// The build and the stamp, on CRLF copies whose page is out of date.
withCopy((folder) => {
	toCRLF(folder);
	write(folder, PAGE, "old\r\n");
	const { stdout } = run("build-page.mjs", folder);
	say(pageSha(folder) === sha, "a build from CRLF files", `${stdout.trim()}, sha256 ${pageSha(folder)}`);
});
withCopy((folder) => {
	toCRLF(folder);
	const stamped = Number(run("version.mjs", "stamp", folder).stdout.match(/^stamped (\d+)/m)?.[1]);
	const checks = [run("version.mjs", "check", folder), run("page-check.mjs", folder)];
	const holds = ["page/main/version.js", PAGE].every((file) => read(folder, file).includes(`const VERSION = ${stamped};`));
	say(stamped > 0 && holds && checks.every(({ status }) => status === 0), "a stamp", `stamped ${stamped}; ${checks[0].stdout.trim()}`);
});
// The node checks' loader reads a block from a CRLF page.
withCopy((folder) => {
	toCRLF(folder);
	const { status, stderr } = run("derby-check.mjs", join(folder, PAGE));
	say(status === 0, "derby-check.mjs on a CRLF page", `rc ${status} ${stderr.split("\n")[0]}`);
});

// The gate itself. A page whose blocks each hold a function that is run, and the never-run ones ALLOWED names; `more` goes in the
// first block. Three checks: a-check.mjs ends only after b-check.mjs has, so it fails unless the two run at the same time;
// b-check.mjs loads every block, then does `last`; gpu-lost-check.mjs must never run. Each adds its letter to runs.txt.
const GATE = ["test-all.mjs", "coverage.mjs", "run-checks.mjs", "build-page.mjs", "read-text.mjs", "tl-blocks.mjs", "version.json"];
const RUN_LOG = "runs.txt", RECORD = "build-18/passed.json";
const allowedIn = (id) => Object.keys(ALLOWED).filter((key) => key.startsWith(`${id}:`)).map((key) => key.slice(id.length + 1));
const gatePage = (more) => BLOCKS.map((id, i) => [`<script id="${id}">`, "function used() {}", "used();",
	...allowedIn(id).map((name) => `function ${name}() {}`), i ? "" : more, "</script>\n"].join("\n")).join("");
const note = (letter) => `import { appendFileSync, readFileSync } from "node:fs";\nappendFileSync("${RUN_LOG}", "${letter}");\n`;
const A = `${note("a")}const end = Date.now() + 20000;
while (!readFileSync("${RUN_LOG}", "utf8").includes("B")) if (Date.now() > end) throw new Error("b-check.mjs did not run beside this one");\n`;
const B = `import { loadTL } from "./tl-blocks.mjs";\n${note("b")}loadTL(${JSON.stringify(BLOCKS)});\nappendFileSync("${RUN_LOG}", "B");\n`;
function withGate({ more = "", last = "" }, use) {
	withFolder(GATE, (folder) => {
		write(folder, PAGE, gatePage(more));
		write(folder, "a-check.mjs", A);
		write(folder, "b-check.mjs", B + last);
		write(folder, "gpu-lost-check.mjs", note("g"));
		mkdirSync(join(folder, "build-18"));
		for (const spec of BROWSER_SPECS) write(folder, `build-18/p-shoot-${spec}.rc`, "0\n");
		use(folder);
	});
}
withGate({}, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "test-all.mjs", "--from", "p");
	const names = ["a-check.mjs", "b-check.mjs", "coverage.mjs", ...BROWSER_SPECS.map(specName)].join();
	const printed = [...stdout.matchAll(/^PASS (.+) rc 0$/gm)].map(([, name]) => name).join();
	const runs = read(folder, RUN_LOG), record = existsSync(join(folder, RECORD)) ? JSON.parse(read(folder, RECORD)).tests.join() : "none";
	say(status === 0 && printed === names && record === names && [...runs].sort().join("") === "Bab", "the gate, each check run once and side by side",
		`rc ${status}, runs ${runs}, ${RECORD}: ${record} ${stderr}`);
});
// Name, the page and checks, and the words test-all.mjs must fail with; it must leave no passed.json.
const ALLOWED_CALLS = allowedIn(BLOCKS[0]).map((name) => `${name}();`).join(" ");
for (const [name, spoil, words] of [
	["the gate, a check that fails", { last: 'console.log("the reason");\nprocess.exitCode = 3;\n' }, "FAILED b-check.mjs rc 3\nthe reason"],
	["the gate, a new function no check runs", { more: "function extra() {}" }, "NEW, not in ALLOWED: extra"],
	["the gate, an ALLOWED function that is run", { more: ALLOWED_CALLS }, "ALLOWED entries that are run"],
]) withGate(spoil, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "test-all.mjs", "--from", "p");
	const recorded = existsSync(join(folder, RECORD));
	say(status === 1 && stdout.includes(words) && !recorded, name, `rc ${status}, passed.json ${recorded ? "written" : "not written"}, ${stdout.split("\n").filter((line) => words.includes(line) || line.includes(words)).filter(Boolean).join(" / ")} ${stderr}`);
});
// coverage.mjs by itself: every check, or the named ones, which never fail on the list.
for (const [name, spoil, checks, rc] of [
	["coverage.mjs alone, a new function no check runs", { more: "function extra() {}" }, [], 1],
	["coverage.mjs with a check named, the same function", { more: "function extra() {}" }, ["b-check.mjs"], 0],
	["coverage.mjs with a check named, which fails", { last: "process.exitCode = 3;\n" }, ["b-check.mjs"], 1],
]) withGate(spoil, (folder) => {
	const { status, stdout, stderr } = runIn(folder, "coverage.mjs", ...checks);
	say(status === rc && /functions run/.test(stdout), name, `rc ${status}, ${stdout.trim().split("\n").slice(0, 2).join(" / ")} ${stderr}`);
});
console.log(`${PAGE} sha256 ${sha}`);
process.exitCode = wrong ? 1 : 0;
