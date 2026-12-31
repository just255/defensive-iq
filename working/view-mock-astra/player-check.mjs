// node player-check.mjs [folder]: the players' module in player/. Its sources have one home for every list, size and color, and name no
// person; the table of what each slider moves belongs to the pieces as they are; and a save is read, and a player dressed, as they must be.
// folder: the copy to check, the one this file is in when left out. Exit 0 on PASS, 1 on any [FAIL].
// The rows read the sources as text, or call the built module, which needs three.js: run npm ci in player/ once. The page's own batter, from
// page/, moves the figure that swings. One function a row: it gives how many things it looked at, and what is wrong.
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BUILT, filesIn, printOf } from './player/sources-hash.mjs';
import { readText } from './read-text.mjs';
import { anything, checker, loadPage, pageDecl } from './tl-blocks.mjs';
import { codeOf as editedCode, rowsOf } from './wrong-versions.mjs';

const FOLDER = process.argv[2] ?? import.meta.dirname;
const SHOWN = 12;   // finds named in a message

// Two files may share a name only here: the page's names and colors of the muscle groups, and the groups themselves.
const SHARED_NAMES = ['muscles.mjs'];
const LEAST_VALUES = 4;   // a table of fewer numbers and words is no list
const BODY = 'pieces/body.mjs', PALETTE = 'pieces/palettes.json', MOVED_BY = 'pieces/moved-by.json', PAINT_MAPS = 'gear/maps.mjs';
const GROWTH = ['pieces/muscles.mjs', 'choices/follow.mjs'];   // how far each muscle and each neighbor grows, under the names the body has for them
const METERS_IN_INCH = .0254, SAME_INCHES = .001;
// The same color in two places on purpose: `gold` is the metal of the buckle, whatever the cloth called gold is; `white` is the plain
// color of a muscle group with none of its own, not the painter's white.
const SAME_COLOR = { 0xf1b75b: ['choices/cloth.mjs', PALETTE], 0xffffff: ['gear/paint-tools.mjs', 'muscles.mjs'] };
// Words with a capital that the sources do not also use in lower case. A new one is looked at by a person before it is added.
const CAPITALS = ('Eyebrows Road Forearms Torched Night Sunday Hot Clean Classic Blackout Old Traced Twelve Give Flame Digital Spiral Mixamo Parallel Stacked Laying '
	+ 'Transverse Interpolating Quadriceps Weld Offset Link Underneath Reckoned Polished Chips Preserve Could Resolves Enter').split(' ');
const FAMILY = 'dad daddy mom mommy son sons daughter daughters kid kids boy boys wife husband brother brothers sister sisters father mother family uncle aunt grandpa grandma cousin nephew niece';
const FAMILY_WORD = new RegExp(`(?<![A-Za-z])(?:${FAMILY.replaceAll(' ', '|')})(?![a-z])`, 'gi');
// What the files, the pieces, the choices and their options are called is made of these words, so a new one is looked at too.
const NAMES = ('abdomen abs and angle angled ankle anvil arched argyle arm arms arrow arrows ash assembly at back bands barrel base bat batting battinggloves beard behind '
	+ 'belly belt bend best biceps bison black blackout blend block blocks blond blue body bolt bottom box boxes breaks broken bronze brow brown brows bulb butt buttons by '
	+ 'calf calm calves camo canvas cap catcher cell center cheek cheekbone cherry chest chevrons chin chip choice choices classic clean cleats clip close '
	+ 'closed cloth collar color colors comet contours corner corners country cream crest crosshatch crown cuff curl cut dark darkbrown data deep delts depth '
	+ 'diamonds dipped down dressing drop ear edge edges el elbow elements end ends eye eyelid eyes face faces facts fade fair feet fielding figure finger fingers first '
	+ 'fixed flare flat focused follow foot fore forearm frame from front frown game gear geometry girth glove glutes gold gray green grip grips grooves grows guard '
	+ 'hair hairline halves hammer hamstrings hand handgrip handle hands hang hat hazel head headwear heel helmet hem heron high hinge hip hips hive '
	+ 'hold hollow home honey honeycomb hot in inch inches index inner inside iris ironwood ivory jaw jersey kinds knee knob knuckle knuckles '
	+ 'labels laces lacing laid last lats lay lean left leg legguard lengths lies lift lifts light line lines lining lip little lobe logo logos long '
	+ 'look looks low lower mahogany main map maple maps marble maroon mask mastoid mesh middle midsole mitt more motion mountain mouth moved muscle muscles muscular '
	+ 'name nape natural navy neck needs night noise none normal northpaw nose notch note numbers obliques off old on opener options out outer outline own pads '
	+ 'page paint painted palettes palm panel panels pants part parts patch paths pattern patterns pec pelvis picture pictures pieces pine pinky piped piping place plain '
	+ 'player pocket pointerup pose position protector pupil quads random rattlesnake rays reach red rest ridge ring rings root round row rows royal runner saddle same save '
	+ 'scenes screen seam second septum shape shapes shards shell shield shin shins shirt shoe shoes shop short shoulder side sideburn size sizes skin skins '
	+ 'skull sleepy slider sliders slim slope small smile smirk socket socks sole soles span speckled spike spine splatter square stage stain star steel stocky stone stops '
	+ 'straight strap stride styles sunday surface swatches sweep swept swing tab tall talvane tan tape tempered temple text the thick thigh thin third throat thumb tip title to '
	+ 'toe tone tongue tools top topo torched torpedo torso toward traps triceps trim turn turns two under up upper use uv veins view views volta waist walls '
	+ 'walnut watched way wear web white wide width wing wood woods wrist yoke zones').split(' ');
// Where such names stand: after name:, value:, key: or kind:, or first in a call or a row that makes an option or a piece; and
// the key of a table's row, or anything written with_a_line, since bats and bodies are listed by their keys.
const KEYED = /(?<![\w$.'])([a-z]\w*(?=: ?[[{])|[a-z]+(?:_[a-z0-9]+)+)(?![\w$])/g;
const NAMED = /(?:\b(?:name|value|key|kind|slot): |\b(?:piece|option|stain|look|sidedPiece|legPiece|handPiece|swatches|fieldingGlove|catcherMitt|eye|brow|mouth|nose)\(|\[)'([^'\n]+)'/g;

// ---- The sources as text
const sources = filesIn(join(FOLDER, 'player/src')).sort((a, b) => a.file.localeCompare(b.file)), code = sources.filter(({ file }) => file.endsWith('.mjs'));
function textOf(file) {
	const found = sources.find((one) => one.file === file);
	if (!found) throw new Error(`player/src has no ${file}`);
	return found.text;
}
const commentsOf = (text) => [...text.matchAll(/(?:^|\s)\/\/ ?(.*)$/gm)].map(([, words]) => words);
const wordsOf = (text) => [...text.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map(([, a, b, c]) => a ?? b ?? c).filter((words) => !/^M\d/.test(words));   // not the outline of a logo
const codeOf = (text) => text.replace(/(^|\s)\/\/.*$/gm, '$1');
// What `what` finds in the code of each file, as [what is in its first brackets that hold anything, file].
const foundInCode = (what) => code.flatMap(({ file, text }) => [...codeOf(text).matchAll(what)].map(([, ...groups]) => [groups.find((group) => group !== undefined), file]));
// Every table written out at the start of a line: { file, name, values }.
const tablesOf = ({ file, text }) => [...codeOf(text).matchAll(/^(?:export )?const (\w+) = ([[{][\s\S]*?[\]}]);$/gm)].map(([, name, table]) => ({ file, name, values: table.match(/-?\d*\.?\d+|'[^']*'/g) ?? [] }));
// Of pairs [what, where]: each `what` that is there more than once, with all its places.
const twice = (pairs) => [...Map.groupBy(pairs, ([what]) => what)].filter(([, all]) => all.length > 1).map(([what, all]) => [what, all.map(([, where]) => where)]);

// ---- C23: one source for each list, size and color
function fileNames() {
	const shared = twice(sources.map(({ file }) => [basename(file), file])).filter(([name]) => !SHARED_NAMES.includes(name));
	return { looked: sources.length, found: shared.map(([, where]) => where.join(' and ')) };
}
function lists() {
	const tables = code.flatMap(tablesOf).filter(({ values }) => values.length >= LEAST_VALUES);
	return { looked: tables.length, found: twice(tables.map(({ file, name, values }) => [values.join(), `${name} in ${file}`])).map(([, where]) => where.join(' and ')) };
}
function choices() {
	const keys = foundInCode(/\bkey: '(\w+)'/g);
	return { looked: keys.length, found: twice(keys).map(([key, where]) => `${key} in ${where.join(' and ')}`) };
}
function bodyNumbers() {
	const numbers = [...new Set([...codeOf(textOf(BODY)).matchAll(/(\w+): -?[\d.]+/g)].map(([, name]) => name))];
	const sized = new RegExp(`(?<![\\w$.])((?:${numbers.join('|')}): (?!1\\b(?!\\.))-?[\\d.]+)(?![\\w.])`, 'g');   // 1 is the plain size, for a part measured without it
	return { looked: numbers.length, found: foundInCode(sized).filter(([, file]) => ![BODY, ...GROWTH].includes(file)).map(([found, file]) => `${found} in ${file}`) };
}
// The paint maps and the pieces that lie on them both know how large a map is, in inches and in meters: they must say the same.
function mapSizes() {
	const numbersIn = (file, what) => textOf(file).match(what)?.slice(1).map(Number), size = '\\[([\\d.]+), ?([\\d.]+)\\]';
	const inches = (map) => numbersIn(PAINT_MAPS, new RegExp(`\\b${map}: \\{ inches: ${size}`));
	const glove = (name) => numbersIn('pieces/batting_map.mjs', new RegExp(`\\b${name} = ${size}`))?.map((meters) => meters / METERS_IN_INCH);
	const sizes = [['bat', inches('bat')?.slice(0, 1), numbersIn('pieces/bat.mjs', /\bLENGTH = ([\d.]+)/)], ['batting_back', inches('batting_back'), glove('BACK')], ['batting_strap', inches('batting_strap'), glove('STRAP')]];
	return { looked: sizes.length, found: sizes.filter(([, a, b]) => !a || !b || a.some((v, i) => Math.abs(v - b[i]) > SAME_INCHES)).map(([map, a, b]) => `${map}: ${a} and ${b} inches`) };
}
// A finger of a batting glove lies on the paint map where the painter draws that finger's part: both have the same numbers.
function fingerLanes() {
	const numbersOf = (file, what) => (textOf(file).match(what)?.[1].match(/-?\d*\.?\d+/g) ?? []).map(Number);
	const lanes = numbersOf('pieces/batting_map.mjs', /\bLANES = \{(.*)\};/), [thumb, fingers] = [/\bthumb: ([\d.]+)/, /\bfingers: \[(.*)\] \}/].map((what) => numbersOf(PAINT_MAPS, what));
	return { looked: lanes.length, found: thumb.length === 1 && fingers.length === 8 && lanes.join() === [0, ...thumb, ...fingers].join() ? [] : [`the glove has ${lanes}, the painter 0,${thumb},${fingers}`] };
}
function colors() {
	const written = foundInCode(/0x([0-9a-f]{6})\b|'#([0-9a-f]{6})'/gi).map(([color, file]) => [parseInt(color, 16), file]);
	const all = [...written, ...Object.values(JSON.parse(textOf(PALETTE))).map((color) => [color, PALETTE])];
	return { looked: all.length, found: twice(all).filter(([color, where]) => (SAME_COLOR[color] ?? []).join() !== where.toSorted().join()).map(([color, where]) => `0x${color.toString(16).padStart(6, '0')} in ${where.join(' and ')}`) };
}

// ---- C23: no person's name
function capitals() {
	const lower = new Set(sources.flatMap(({ text }) => text.match(/(?<![A-Za-z])[a-z]+/g) ?? [])), capital = /(?<![A-Za-z0-9_.])[A-Z][a-z]+(?:[A-Z][a-z]+)*/g;
	const said = code.flatMap(({ file, text }) => [...commentsOf(text), ...wordsOf(codeOf(text))].flatMap((words) => (words.match(capital) ?? []).map((word) => [word, file])));
	return { looked: said.length, found: said.filter(([word]) => !/^[A-Z][a-z]+[A-Z]/.test(word) && !lower.has(word.toLowerCase()) && !CAPITALS.includes(word)).map(([word, file]) => `${word} in ${file}`) };
}
function names() {
	const called = [...sources.map(({ file }) => [file.replace(/\.\w+$/, ''), file]), ...foundInCode(NAMED), ...foundInCode(KEYED)]
		.flatMap(([name, file]) => (name.match(/[A-Z]?[a-z]+/g) ?? []).map((word) => [word.toLowerCase(), file]));
	return { looked: called.length, found: called.filter(([word]) => !NAMES.includes(word)).map(([word, file]) => `${word} in ${file}`) };
}
function family() {
	return { looked: sources.length, found: sources.flatMap(({ file, text }) => [...`${file}\n${text}`.matchAll(FAMILY_WORD)].map(([word]) => `${word} in ${file}`)) };
}

// ---- The table of what each slider moves: with an old one, a piece is not built again when a slider that moves it has changed. It is
// measured in the workshop, and the script that brings it over notes the pieces it was measured on (`on`) and their print (`of`).
function sliderTable() {
	const { of, on = [] } = JSON.parse(textOf(MOVED_BY)), now = printOf(on.map((name) => [name, textOf(`pieces/${name}`)]));
	return { looked: on.length, found: now === of ? [] : [`a piece in ${MOVED_BY}'s list "on" has changed since the sliders were measured: change it in the workshop, measure there and bring both over`] };
}

// ---- C10 to C18: the save, and what he wears. These rows call the built module; page-check.mjs holds that to its sources.
// Storage is watched from before the module is loaded, so a write while it loads is seen too.
const pageStorage = [];
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: watchedStore(null, pageStorage) });
const built = await import(pathToFileURL(join(FOLDER, 'player', BUILT)).href).catch((error) => ({ error }));
const { DEFAULT_LOOK, SAVE_KEY, SAVE_VERSION, atPlate, onBases, readSave } = built;

// A save written out here, as the browser would hold it, so that a change of the format in the module is noticed. His look has all a man
// can wear in the field.
const LOOK_TEXT = [
	'THE COUNT, MY PLAYER', 'Preset: Stocky', 'Waist (waistWidth): 1.20, was 1.38',
	'Head shape: Long | Eyes: Calm | Eye color: Green | Eyebrows: Angled | Nose: Regular | Mouth: Smirk | Hair: Swept | Hair color: Red | Beard: Short | Skin tone: Deep brown',
	'On his head: Catcher\'s mask | Catcher\'s gear: On | Bat: Torpedo | Batting gloves: On | In his hand: Mitt',
	'Jersey: Navy | Trim: Gold | Pants: Gray | Socks: Red | Cap: Maroon | Belt: Black',
	'Bat look: Torched', 'Batting gloves look: Red arrow', 'Glove look: Blackout', 'Shoes look: Deep woods',
].join('\n');
const LOOK = { preset: 'stocky', head: 'head_long', eyeColor: 'green', hair: 'hair_swept', hairColor: 'red', beard: 'beard_short', skin: 'deep', hat: 'mask', catcher: 'on',
	bat: 'bat_torpedo', batting: 'on', glove: 'mitt', jersey: 'navy', trim: 'gold', pants: 'gray', socks: 'red', cap: 'maroon', belt: 'black', batBarrel: 'tempered', battingBack: 'chevrons',
	gloveShell: 'black', shoePattern: 'camo' };
const WAIST = 1.2;
const DEFAULT = { preset: 'athlete', head: 'head_square', hat: 'helmet', catcher: 'off', bat: 'bat_normal', batting: 'on', glove: 'none', jersey: 'cream', cap: 'green', batBarrel: 'maple' };
const PLAYER = { id: 'b', name: 'Player 2', number: 7, bats: 'R', look: LOOK_TEXT }, OTHER = { ...PLAYER, id: 'a', look: LOOK_TEXT.replace('Stocky', 'Slim') };
const SAVE = { version: 1, active: 'b', players: [OTHER, PLAYER] };
const saveWith = (changes) => JSON.stringify({ ...SAVE, players: [OTHER, { ...PLAYER, ...changes }] });
const lookWith = (from, to) => { if (LOOK_TEXT.split(from).length !== 2) throw new Error(`The look does not have once: ${from}`); return saveWith({ look: LOOK_TEXT.replace(from, () => to) }); };

// A store that holds `text`, or throws it when it is an error, and notes in `used` all that is asked of it.
function watchedStore(text, used) {
	return new Proxy({}, {
		get: (_, name) => (...given) => { used.push([name, given[0]].join(' ')); if (text instanceof Error) throw text; return name === 'getItem' ? text : undefined; },
		set: (_, name) => { used.push(`set ${String(name)}`); return true; },
	});
}
function read(text) {
	const used = [], warned = [], { look, from } = readSave(watchedStore(text, used), (...said) => warned.push(said.join(' ')));
	return { look, from, used, warned };
}
// What in a look is not as `wanted` says.
const unlike = (look, wanted) => Object.entries(wanted).filter(([key, value]) => look[key] !== value).map(([key, value]) => `${key} is ${look[key]}, not ${value}`);
const keysThatDiffer = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((key) => JSON.stringify(a[key]) !== JSON.stringify(b[key]));
// Reads `text` and gives what is wrong when it must come from `from`, look like `wanted` and warn once with each of `words`, or never without them.
function misread(text, from, wanted, words) {
	const got = read(text), said = got.warned.join(' / ');
	return [...unlike(got.look, wanted), ...(got.from === from ? [] : [`it is from ${got.from}, not ${from}`]), ...(got.warned.length === (words ? 1 : 0) ? [] : [`${got.warned.length} warnings: ${said}`]),
		...(words ?? []).filter((word) => !said.includes(word)).map((word) => `the warning has no "${word}": ${said}`)];
}

function goodSave() {
	const { look } = read(JSON.stringify(SAVE)), first = read(JSON.stringify({ ...SAVE, active: 'a' })).look;
	return { looked: Object.keys(LOOK).length, found: [...misread(JSON.stringify(SAVE), 'save', LOOK), ...unlike(look.sizes, { waistWidth: WAIST }), ...unlike(first, { ...LOOK, preset: 'slim' }),
		...(SAVE_KEY === 'count-players' && SAVE_VERSION === 1 ? [] : [`the key and version are ${SAVE_KEY}, ${SAVE_VERSION}`])] };
}
const noSave = () => ({ looked: Object.keys(DEFAULT).length, found: [...misread(null, 'no save', DEFAULT), ...unlike(DEFAULT_LOOK, DEFAULT)] });
const BAD_SAVES = [   // [what is wrong, the text, words of the warning]
	['a later version', JSON.stringify({ ...SAVE, version: 2 }), 'version is 2'], ['an earlier version', JSON.stringify({ ...SAVE, version: 0 }), 'version is 0'], ['no version', JSON.stringify({ ...SAVE, version: undefined }), 'version'],
	['cut short', JSON.stringify(SAVE).slice(0, 90), 'damaged'], ['empty text', '', 'damaged'], ['only null', 'null', 'version'], ['a list', '[]', 'version'],
	['no such active', JSON.stringify({ ...SAVE, active: 'c' }), '"c"'], ['no active and no ids', JSON.stringify({ version: 1, players: [{ ...PLAYER, id: undefined }] }), 'active'],
	['an empty list', JSON.stringify({ ...SAVE, players: [] }), 'no players'], ['no list', JSON.stringify({ ...SAVE, players: undefined }), 'no players'], ['nobody in the list', JSON.stringify({ ...SAVE, players: [null] }), 'active'],
	['an unknown body', lookWith('Preset: Stocky', 'Preset: Giant'), 'body'], ['no body', lookWith('Preset: Stocky', ''), 'body'], ['an empty look', saveWith({ look: '' }), 'body'],
	['a look that is no text', saveWith({ look: { preset: 'stocky' } }), 'no look'], ['no look', saveWith({ look: undefined }), 'no look'],
	['left-handed', saveWith({ bats: 'L' }), '"L"'], ['no side', saveWith({ bats: undefined }), 'bats'],
];
const badSaves = () => ({ looked: BAD_SAVES.length, found: BAD_SAVES.flatMap(([what, text, word]) => misread(text, 'bad save', DEFAULT, [word]).map((wrong) => `${what}: ${wrong}`)) });
const ODD_LOOKS = [   // [what is odd, the text, { what alone may be different }, words of the warning]
	['an unknown jersey', lookWith('Jersey: Navy', 'Jersey: Plaid'), { jersey: 'cream' }, ['Jersey: Plaid']],
	['an unknown batting glove', lookWith('Batting gloves: On', 'Batting gloves: Foil'), {}, ['Batting gloves: Foil']],   // the default player's are on
	['a size too large', lookWith('1.20, was', '9.00, was'), { sizes: {} }, ['waistWidth']], ['a size too small', lookWith('1.20, was', '0.10, was'), { sizes: {} }, ['waistWidth']],
	['a size that is no number', lookWith('1.20, was', 'wide, was'), { sizes: {} }, ['waistWidth']],
	['a choice of a later version', lookWith('Belt: Black', 'Belt: Black | Cape: Long'), {}, ['Cape: Long']],
	['a choice left out', lookWith('Socks: Red | ', ''), { socks: 'green' }, ['Socks']],
	['two at once', lookWith('Jersey: Navy | Trim: Gold', 'Jersey: Plaid | Trim: Foil'), { jersey: 'cream', trim: 'pine' }, ['Jersey: Plaid', 'Trim: Foil']],
];
function oddLooks() {
	const whole = read(JSON.stringify(SAVE)).look;
	return { looked: ODD_LOOKS.length, found: ODD_LOOKS.flatMap(([what, text, changed, words]) => {
		const { sizes, ...choices } = changed, { look } = read(text), more = keysThatDiffer(look, whole).filter((key) => !(key in changed));
		return [...misread(text, 'save', choices, words), ...keysThatDiffer(look.sizes, sizes ?? whole.sizes).map((key) => `the size ${key} is ${look.sizes[key]}`), ...more.map((key) => `${key} changed too`)].map((wrong) => `${what}: ${wrong}`);
	}) };
}
// The ends of every slider, written down here and not read from the module. A ready-made body that starts past the usual ends takes its slider that far.
const SLIDER_ENDS = { low: .7, high: 1.4 }, PAST_ENDS = { bellyDepth: { high: 1.45 } }, SIZE_STEP = .01;
// A save of the athlete, whose own sizes are all 1, with `sizes` of his own.
const sizedSave = (sizes) => lookWith('Preset: Stocky\nWaist (waistWidth): 1.20, was 1.38', ['Preset: Athlete', ...Object.entries(sizes).map(([name, size]) => `Size (${name}): ${size.toFixed(2)}, was 1.00`)].join('\n'));
function sliderEnds() {
	const names = [...codeOf(textOf(BODY)).match(/^export const BODY = \{([\s\S]*?)^\};/m)[1].matchAll(/(\w+): 1\b(?!\.)/g)].map(([, name]) => name);   // a number of 1 is a scale, and each scale has a slider
	const found = Object.keys(SLIDER_ENDS).flatMap((end) => {
		const at = Object.fromEntries(names.map((name) => [name, PAST_ENDS[name]?.[end] ?? SLIDER_ENDS[end]])), past = Object.fromEntries(names.map((name) => [name, at[name] + (end === 'low' ? -SIZE_STEP : SIZE_STEP)]));
		return [...unlike(read(sizedSave(at)).look.sizes, at), ...misread(sizedSave(at), 'save', {})].map((wrong) => `at the ${end} end: ${wrong}`)
			.concat([...keysThatDiffer(read(sizedSave(past)).look.sizes, {}).map((name) => `${name} is kept`), ...misread(sizedSave(past), 'save', {}, names)].map((wrong) => `past the ${end} end: ${wrong}`));
	});
	return { looked: names.length, found };
}
const blocked = () => ({ looked: 1, found: misread(new Error('The storage is blocked'), 'blocked storage', DEFAULT) });
function neverWrites() {
	const texts = [null, JSON.stringify(SAVE), ...BAD_SAVES.map(([, text]) => text), ...ODD_LOOKS.map(([, text]) => text)], used = texts.map((text) => read(text).used.join(', '));
	return { looked: texts.length, found: [...used.filter((all) => all !== 'getItem count-players'), ...pageStorage.map((one) => `${one} on the page's own storage`)] };
}
function plateClothes() {
	const looks = ['none', 'cap', 'mask', 'helmet'].flatMap((hat) => ['mitt', 'mitt_block', 'glove', 'glove_closed', 'none'].map((glove) => Object.freeze({ ...LOOK, hat, glove })));   // frozen: a change of the look itself throws
	return { looked: looks.length, found: looks.flatMap((look) => unlike(atPlate(look), { ...LOOK, hat: 'helmet', catcher: 'off', glove: 'none' })) };
}
const emptyHands = () => ({ looked: 2, found: [...unlike(atPlate({ ...LOOK, bat: 'none' }), { bat: 'bat_normal', batBarrel: 'tempered', batting: 'on' }), ...unlike(atPlate({ ...LOOK, batting: 'off' }), { batting: 'off', bat: 'bat_torpedo' })] });
const runnerClothes = () => ({ looked: 2, found: [LOOK, DEFAULT].flatMap((look) => unlike(onBases(look), { ...look, hat: 'helmet', catcher: 'off', glove: 'none', bat: 'none' })) });

// ---- C19, C38, C39: the bat, the mesh and the paint. They need three.js, in player/node_modules.
const BAT_METERS = 33.6 * METERS_IN_INCH, BAT_THICK = .034;   // a bat's length, and how far it reaches from its axis at most
const SAME_PLACE = 1e-6, SAME_SHARE = 1e-6, SAME_LIGHT = 1e-6;   // meters, shares and colors that the mesh keeps in 32 bits
// The pieces that bend, by the color that does: the joints that carry it between them, from its lower end to its upper one. Every other surface is carried by its piece's one joint.
const BENDING = { 'abdomen cloth': ['pelvis', 'chest'], 'neck skin': ['chest', 'throat'], 'pelvis ivory': ['hip.L', 'hip.R', 'pelvis'], ...Object.fromEntries(['L', 'R'].map((side) => [`upper_arm.${side} cloth`, [`shoulder.${side}`, `cap.${side}`, 'chest']])),
	...Object.fromEntries(['L', 'R'].flatMap((side) => Object.entries({ back: ['wrist', 'cuff'], palm: ['wrist', 'cuff'], trim: ['cuff'], strap: ['cuff'] }).map(([color, joints]) => [`batting_glove.${side} batting_${color}`, joints.map((joint) => `${joint}.${side}`)]))) };
const PAINTED = ['batting_back', 'batting_back mirrored', 'batting_strap', 'batting_strap mirrored', 'shoe', 'shoe mirrored'];   // the canvases on a man in batting gloves
const HALF_SIZES = { bat: '1024x256', batting_back: '256x512', batting_strap: '512x128', shoe: '512x256' };
const QUARTER_TURN = [0, Math.SQRT1_2, 0, Math.SQRT1_2], quarterTurned = ([x, y, z]) => [z, y, -x];   // about the way up, as the mesh takes it and worked out here

const frozen = (thing) => { if (thing && typeof thing === 'object' && !Object.isFrozen(thing)) { Object.freeze(thing); Object.values(thing).forEach(frozen); } return thing; };
const lookOf = (changes) => frozen({ ...DEFAULT_LOOK, ...changes });
// The pieces and joints of a man, frozen: a function that changes what it is given throws. A sleeve bends about a joint of its own at the shoulder, a glove about one at the wrist, and the neck about one where the head sits.
function madeOf(look) {
	const { at, pieces } = built.makeAssembler()({ ...look, bat: 'none' });
	return frozen({ at: { ...at, 'cap.L': at['shoulder.L'], 'cap.R': at['shoulder.R'], 'cuff.L': at['wrist.L'], 'cuff.R': at['wrist.R'], throat: at.head }, pieces });
}
// What `work` throws, as a complaint when it is not an error that says `words`.
function unlessThrown(what, words, work) {
	try { work(); } catch (error) { return error.message.includes(words) ? [] : [`${what}: it says "${error.message}"`]; }
	return [`${what}: nothing is thrown`];
}
const farApart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
// Where corner `n` of a mesh is drawn now, in the world.
const drawnAt = (mesh, n) => mesh.getVertexPosition(n, mesh.position.clone()).applyMatrix4(mesh.matrixWorld).toArray();
const cornersOf = (mesh) => mesh.geometry.attributes.position.count;
// The ball a ray is held against, as show() leaves it: without one three.js works out every corner of him again for each picture.
function outOfBall(mesh) {
	if (!mesh.boundingSphere) return ['his mesh has no ball around it, so three.js measures him in every picture'];
	const { center, radius } = mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld), most = Math.max(...Array.from({ length: cornersOf(mesh) }, (_, n) => farApart(drawnAt(mesh, n), center.toArray())));
	return most <= radius + SAME_PLACE ? [] : [`a corner is ${inMm(most - radius)} outside the ball a ray is held against`];
}

function batLength() {
	const looks = built.PRESETS.flatMap(({ value: preset }) => ['bat_normal', 'bat_torpedo'].map((bat) => lookOf({ preset, bat })));
	const knob = [.3, 1.1, -.2], turn = [.5, .5, .5, .5], size = Math.hypot(.32, .947), way = [.947 / size, 0, -.32 / size];   // the slant of a bat in a hand, turned x to y to z to x
	const found = looks.flatMap((look) => {
		const { mesh, length, show } = built.batFigure(look);
		show(frozen([...knob]), frozen([...turn]));
		mesh.updateMatrixWorld(true);
		const corners = Array.from({ length: cornersOf(mesh) }, (_, n) => drawnAt(mesh, n).map((v, i) => v - knob[i])), alongOf = (p) => p.reduce((sum, v, i) => sum + v * way[i], 0);
		const tip = Math.max(...corners.map(alongOf)), thick = Math.max(...corners.map((p) => farApart(p, way.map((v) => v * alongOf(p)))));
		return [['drawn', tip], ['given', length]].filter(([, long]) => Math.abs(long - BAT_METERS) > SAME_PLACE).map(([what, long]) => `${look.preset}, ${look.bat}: ${what} ${long.toFixed(4)} m long, not ${BAT_METERS.toFixed(4)}`)
			.concat(thick > BAT_THICK ? [`${look.preset}, ${look.bat}: ${thick.toFixed(3)} m off its axis`] : []);
	});
	return { looked: looks.length, found: [...found, ...unlessThrown('no bat', 'none', () => built.batFigure(lookOf({ bat: 'none' })))] };
}

const MEN = () => [...built.PRESETS.map(({ value: preset }) => lookOf({ preset })), lookOf({ batting: 'off', beard: 'beard_short', hair: 'hair_swept', head: 'head_long' }), lookOf({ ...LOOK, sizes: { waistWidth: WAIST } })];
// The triangles of a man's pieces as they were made: their corners as the mesh keeps them -> the pieces that have such a one, with the joints that may carry it.
function trianglesOf(pieces) {
	const all = new Map();
	for (const { name, joint, surfaces } of pieces) for (const { points, faces, color } of surfaces) for (const face of faces) for (let i = 1; i < face.length - 1; i++) {
		const key = [0, i, i + 1].flatMap((k) => points[face[k]]).map(Math.fround).join();
		if (!all.has(key)) all.set(key, []);
		all.get(key).push({ name, color, joints: BENDING[`${name} ${color}`] ?? [joint] });
	}
	return all;
}
// Each corner of the mesh with the joints that carry it, { joint: share }.
function carriedBy(mesh, n) {
	const { skinIndex, skinWeight } = mesh.geometry.attributes, by = {};
	for (let k = 0; k < 4; k++) { const share = skinWeight.array[4 * n + k]; if (share) { const joint = mesh.skeleton.bones[skinIndex.array[4 * n + k]].name; by[joint] = (by[joint] ?? 0) + share; } }
	return by;
}
function ownJoints() {
	let looked = 0;
	const found = MEN().flatMap((look) => {
		const made = madeOf(look), { mesh } = built.figureMesh(made, look), all = trianglesOf(made.pieces), wrong = [], carries = {};   // of each surface: { joint: [the shares it carries, those shares times how high they are] }
		mesh.updateMatrixWorld(true);
		for (let n = 0; n < cornersOf(mesh); n += 3) {
			const corners = [n, n + 1, n + 2], by = corners.map((k) => carriedBy(mesh, k)), places = [...mesh.geometry.attributes.position.array.subarray(3 * n, 3 * n + 9)], same = all.get(places.join()) ?? [];
			const fits = ({ joints }) => by.every((shares) => Math.abs(joints.reduce((sum, joint) => sum + (shares[joint] ?? 0), 0) - 1) < SAME_SHARE), i = same.findIndex(fits);
			looked++;
			if (i < 0) { wrong.push(same.length ? `${same[0].name} is carried by ${Object.keys(by[0]).join(' and ')}` : 'a triangle that no piece has'); continue; }
			const [{ name, color }] = same.splice(i, 1);
			by.forEach((shares, c) => { for (const [joint, share] of Object.entries(shares)) { const sums = (carries[`${name} ${color}`] ??= {})[joint] ??= [0, 0]; sums[0] += share; sums[1] += share * places[3 * c + 1]; } });
			if (corners.some((k, c) => farApart(drawnAt(mesh, k), places.slice(3 * c, 3 * c + 3)) > SAME_PLACE)) wrong.push(`${name} is not where it was made`);
		}
		for (const [bends, joints] of Object.entries(BENDING)) {
			if (bends.startsWith('batting_glove') && !made.pieces.some(({ name }) => bends.startsWith(`${name} `))) continue;   // bare hands, or a fielder's glove over it
			const [low, ...others] = joints.map((joint) => { const [sum, high] = carries[bends]?.[joint] ?? [0, 0]; return high / sum; }), top = others.at(-1);   // no number for a joint that carries nothing
			if (![low, ...others].every(Number.isFinite) || low >= top) wrong.push(`${bends} is carried by ${joints.join(', ')} at heights ${[low, ...others].map((v) => v.toFixed(3)).join(', ')}`);
		}
		return [...wrong, ...[...all.values()].flat().map(({ name }) => `${name} has a triangle that is not drawn`)].map((one) => `${look.preset}: ${one}`);
	});
	return { looked, found };
}
// Every joint goes a way of its own and turns a quarter: each corner must go with the joints that carry it.
function followsJoints() {
	const look = lookOf({}), made = madeOf(look), { mesh, show } = built.figureMesh(made, look), found = [];
	const pose = frozen(Object.fromEntries(Object.entries(made.at).map(([name, at], i) => [name, { at: at.map((v, k) => v + (i + 1) * [.1, .2, -.3][k]), turn: QUARTER_TURN }])));
	show(pose);
	mesh.updateMatrixWorld(true);
	for (let n = 0; n < cornersOf(mesh); n++) {
		const own = [...mesh.geometry.attributes.position.array.subarray(3 * n, 3 * n + 3)], to = [0, 0, 0], shares = Object.entries(carriedBy(mesh, n));
		for (const [joint, share] of shares) quarterTurned(own.map((v, k) => v - made.at[joint][k])).forEach((v, k) => { to[k] += share * (v + pose[joint].at[k]); });
		if (farApart(drawnAt(mesh, n), to) > 10 * SAME_PLACE) found.push(`a corner on ${shares.map(([joint]) => joint).join(' and ')} is not where they take it`);
	}
	found.push(...outOfBall(mesh));
	if (mesh.frustumCulled) found.push('he may be left out of the picture where he stood at rest');
	return { looked: cornersOf(mesh), found };
}
const inLight = (color) => [16, 8, 0].map((shift) => (color >> shift & 255) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
// The triangles of a mesh by the piece and color they were made as: { n, name, color }, `n` the first of its three corners.
function namedTriangles(mesh, pieces) {
	const all = trianglesOf(pieces), { array } = mesh.geometry.attributes.position;
	return Array.from({ length: cornersOf(mesh) / 3 }, (_, i) => 3 * i).flatMap((n) => (all.get([...array.subarray(3 * n, 3 * n + 9)].join()) ?? []).map(({ name, color }) => ({ n, name, color })));
}
// What of a mesh has not the color of the choice that `wanted` gives for it, { 'piece color': key }, by the table of choices.
function offColor(mesh, triangles, look, wanted) {
	const { color } = mesh.geometry.attributes, seen = new Set(), found = [];
	const chosen = (key) => built.CHOICES.find((choice) => choice.key === key).options.find(({ value }) => value === look[key]).color;
	for (const { n, name, color: called } of triangles) {
		const key = wanted[`${name} ${called}`];
		if (!key) continue;
		seen.add(`${name} ${called}`);
		if ([n, n + 1, n + 2].some((k) => farApart([color.getX(k), color.getY(k), color.getZ(k)], inLight(chosen(key))) > SAME_LIGHT)) found.push(`the ${called} of ${name} is not the color of his ${key}`);
	}
	return [...found, ...Object.keys(wanted).filter((one) => !seen.has(one)).map((one) => `there is no ${one}`)];
}
// The plain colors, the groups that show a canvas, and what has no home.
function dressedMesh() {
	const look = lookOf({ ...LOOK, glove: 'none' }), made = madeOf(look), { mesh, skins, dress, remove } = built.figureMesh(made, look), { groups } = mesh.geometry, found = offColor(mesh, namedTriangles(mesh, made.pieces), look, { 'chest cloth': 'jersey', 'pelvis ivory': 'pants', 'neck skin': 'skin', 'abdomen cloth': 'jersey' });
	if (skins.join() !== PAINTED.join()) found.push(`the canvases are ${skins.join()}`);
	if (groups.length !== skins.length + 1 || groups.some(({ start, materialIndex }, i) => materialIndex !== i || start !== groups.slice(0, i).reduce((sum, { count }) => sum + count, 0)) || groups.reduce((sum, { count }) => sum + count, 0) !== cornersOf(mesh)) found.push('the groups do not cover the mesh');
	const plain = mesh.material[0], freed = [], canvases = Object.fromEntries(PAINTED.map((name) => [name, { name }]));
	if (!mesh.material.every((material) => material === plain && material.vertexColors)) found.push('what is not painted yet has not its plain color');
	dress((name) => (name === 'shoe' ? undefined : canvases[name]));
	if (mesh.material.some((material, i) => material !== (i && skins[i - 1] !== 'shoe' ? canvases[skins[i - 1]] : plain))) found.push('a canvas is on the wrong part');
	for (const [what, thing] of [['geometry', mesh.geometry], ['material', plain]]) thing.addEventListener('dispose', () => freed.push(what));
	mesh.clone().clear().add(mesh);
	remove();
	if (freed.join() !== 'geometry,material' || mesh.parent) found.push(`taken down, it frees ${freed.join() || 'nothing'}${mesh.parent ? ' and still hangs there' : ''}`);
	const piece = made.pieces.find(({ name }) => !Object.keys(BENDING).some((bends) => bends.startsWith(`${name} `))), odd =(changes) => () => built.figureMesh({ ...made, pieces: [{ ...piece, ...changes }] }, look);
	found.push(...unlessThrown('a color with no home', 'plaid', odd({ surfaces: [{ ...piece.surfaces[0], color: 'plaid' }] })), ...unlessThrown('a joint with no home', 'tail', odd({ joint: 'tail' })));
	return { looked: cornersOf(mesh), found };
}

// A canvas that can be painted on and shows nothing, with the few answers the painter waits for.
const standIn = (width, height) => ({ width, height, getContext: () => new Proxy({}, { set: () => true, get: (_, name) => ({
	createImageData: (wide, tall) => ({ data: new Uint8ClampedArray(4 * wide * tall) }), createLinearGradient: () => ({ addColorStop() {} }),
})[name] ?? (() => {}) }) });
// Runs `work` with a clock that stands: turn() does what is waiting for the next turn, and says how many things that was.
function withClock(work) {
	const { setTimeout, clearTimeout, Path2D } = globalThis, waiting = new Map();
	let last = 0;
	Object.assign(globalThis, { setTimeout: (what) => { waiting.set(++last, what); return last; }, clearTimeout: (id) => waiting.delete(id), Path2D: class {} });
	try { return work(() => { const now = [...waiting]; waiting.clear(); now.forEach(([, what]) => what()); return now.length; }); } finally { Object.assign(globalThis, { setTimeout, clearTimeout, Path2D }); }
}
// The paint of a batter, shown and not yet painted.
function paintOf({ width = .5, makeCanvas = standIn, look = lookOf({}) } = {}) {
	const names = frozen(['bat', ...PAINTED]), zones = frozen(built.zonesOf(madeOf(look).pieces)), heard = [], skins = built.makeSkins({ width, makeCanvas, painted: () => heard.push(1) });
	skins.show(look, names, zones);
	return { look, names, zones, heard, skins, done: () => names.filter((name) => skins.materialOf(name)?.map) };
}
const expected = (what, got, wanted) => (String(got) === String(wanted) ? [] : [`${what}: ${got}, not ${wanted}`]);

const finishing = () => withClock((turn) => {
	const all = 1 + PAINTED.length, { skins, heard, done } = paintOf(), found = [...expected('painted at once', done().length, 0), ...expected('waiting at first', skins.busy, true)];
	turn();
	found.push(...expected('painted in one turn', done().length, 1), ...expected('painted by finish()', skins.finish(), all - 1), ...expected('waiting after finish()', skins.busy, false), ...expected('painted then', done().length, all),
		...expected('told of', heard.length, all), ...expected('turns left', turn(), 0), ...expected('painted by a second finish()', skins.finish(), 0));
	const other = paintOf();
	for (let n = 1; n <= all; n++) { turn(); found.push(...expected(`painted after ${n} turns`, other.done().length, n)); }
	return { looked: all, found: [...found, ...expected('waiting after all turns', other.skins.busy, false), ...expected('turns after the last', turn(), 0)] };
});
const canvasWidths = () => withClock(() => {
	const sizes = (width, made = []) => { const { skins, names } = paintOf({ width, makeCanvas: (wide, tall) => { made.push(wide); return standIn(wide, tall); } }); skins.finish(); return { made, sizes: names.map((name) => { const { image } = skins.materialOf(name).map; return [name.split(' ')[0], image.width, image.height]; }) }; };
	const half = sizes(.5), quarter = sizes(.25), found = half.sizes.flatMap(([map, wide, tall], i) => [...expected(`${map} at half`, `${wide}x${tall}`, HALF_SIZES[map]), ...expected(`${map} at a quarter`, quarter.sizes[i].slice(1), [wide / 2, tall / 2])]);
	const wrong = [0, -1, 512, NaN, undefined].flatMap((width) => unlessThrown(`a width of ${width}`, 'width', () => built.makeSkins({ width, makeCanvas: standIn, painted() {} })));
	return { looked: half.sizes.length, found: [...found, ...expected('the widest canvas at half', Math.max(...half.made), 1024), ...wrong] };
});
const freeing = () => withClock((turn) => {
	const { skins, names } = paintOf(), freed = new Set(), found = [];
	skins.finish();
	for (const name of names) for (const [what, thing] of [['material', skins.materialOf(name)], ['texture', skins.materialOf(name).map]]) thing.addEventListener('dispose', () => freed.add(`${what} of ${name}`));
	skins.remove();
	found.push(...expected('freed', freed.size, 2 * names.length));
	const early = paintOf();   // taken down when only one is painted
	turn();
	early.skins.remove();
	return { looked: names.length, found: [...found, ...expected('turns after it is gone', turn(), 0), ...expected('waiting after it is gone', early.skins.busy, false), ...expected('painted by finish() after it is gone', early.skins.finish(), 0), ...expected('told of', early.heard.length, 1)] };
});
// Shown again, only what looks different is painted, and the canvas it had is freed.
const paintAgain = () => withClock(() => {
	const { skins, look, names, zones } = paintOf(), freed = [];
	skins.finish();
	for (const name of names) skins.materialOf(name).map.addEventListener('dispose', () => freed.push(name));
	const again = (next, edges) => { freed.length = 0; skins.show(next, names, edges); skins.finish(); return freed.join(); };
	const { midsoleTop, midsoleBottom } = zones.shoe, moved = { ...zones, shoe: { midsoleTop: midsoleTop.map(([u, v]) => [u, v + .01]), midsoleBottom } };
	return { looked: 4, found: [...expected('the same man', again(look, zones), ''), ...expected('another barrel', again(lookOf({ batBarrel: 'tempered' }), zones), 'bat'),
		...expected('another shoe', again(lookOf({ batBarrel: 'tempered' }), moved), 'shoe,shoe mirrored'),
		...expected('another batting glove', again(lookOf({ batBarrel: 'tempered' }), { ...moved, batting_back: { pads: zones.batting_back.pads - .01 } }), 'batting_back,batting_back mirrored')] };
});
// All that is asked of the canvases of a man with `changes`, in order: a stand-in each, that notes every call and setting.
function paintCalls(changes) {
	const calls = [], noted = (value) => (value?.data ? printOf([['pixels', Buffer.from(value.data.buffer).toString('latin1')]]) : typeof value === 'object' ? 'a thing' : String(value));
	const noting = (ctx) => new Proxy(ctx, {
		set: (_, name, value) => { calls.push(`${name} = ${noted(value)}`); return true; },
		get: (_, name) => (...given) => { calls.push([name, ...given.map(noted)].join(' ')); return ctx[name](...given); },
	});
	paintOf({ look: lookOf(changes), makeCanvas: (width, height) => { const canvas = standIn(width, height); return { ...canvas, getContext: () => noting(canvas.getContext()) }; } }).skins.finish();
	return calls.join('\n');
}
const paintChosen = () => withClock(() => {
	const pairs = [['battingBack', 'chevrons', 'honeycomb'], ['batStain', 'honey', 'walnut']];
	return { looked: pairs.length, found: pairs.flatMap(([key, one, other]) => {
		const calls = paintCalls({ [key]: one });
		return [...(calls === paintCalls({ [key]: other }) ? [`${key}: ${one} and ${other} are painted with the same calls`] : []), ...(calls === paintCalls({ [key]: one }) ? [] : [`${key}: ${one} is painted another way the second time`])];
	}) };
});
// A canvas that throws is not caught; the others are painted all the same, and its part stays plain.
const brokenCanvas = () => withClock((turn) => {
	const broken = () => paintOf({ makeCanvas: (width, height) => { if (width === 1024) throw new Error('no canvas for the bat'); return standIn(width, height); } }), timed = broken(), found = unlessThrown('in its turn', 'no canvas', turn);
	for (let n = 0; n < PAINTED.length; n++) turn();
	const finished = broken();
	found.push(...unlessThrown('in finish()', 'no canvas', () => finished.skins.finish()));
	for (let n = 0; n < PAINTED.length; n++) turn();
	return { looked: 2, found: [...found, ...[timed, finished].flatMap(({ done }) => expected('painted all the same', done(), PAINTED))] };
});

// ---- C20, C21, C26, C28, C34, C37, C41 and the last of C19: the figure that swings. The page's own batter drives it: his clip, his hidden
// skeleton and his bat from page/main, with nothing drawn on them.
const HITTER_PARTS = ['mesh-kit', 'figure-kit', 'rig', 'swing-clip', 'arm-reach', 'batter', 'save-change', 'saved-player', 'player-figures'];
const TO_CHECK = 'return { hitter, dressPlayer, finishPaint, poseBatter, moments: { load: SWING_LOAD, contact: SWING_CONTACT }, easeS: STANCE_EASE_S };';
const SIZE = 1.0496, BALL = [.21, .9, -.33];   // how large the page draws that skeleton, 1.88 m over the height of the pitcher's cap, and a place for the ball
const HZ = 120, MM = .001;
async function pageBatter() {
	const three = pathToFileURL(createRequire(join(FOLDER, 'player/package.json')).resolve('three')), beside = (path) => import(new URL(path, three).href);   // the same three.js as the module's
	const THREE = await beside('three.module.js'), { GLTFLoader } = await beside('../examples/jsm/loaders/GLTFLoader.js'), partOf = (name) => readText(join(FOLDER, 'page', name));
	const { TL } = loadPage([], join(FOLDER, 'index.html'), ['page/blocks/tl-physics.js']), clamp = pageDecl(join(FOLDER, 'page/main/helpers.js'), 'clamp'), clipText = partOf('data/cmu-swing.glb.b64').trim();
	// What the page has beside these files, as far as they ask for it. `made` notes each figure asked for, `ran` each one that runs, and `asked` how the page asks for a canvas,
	// and `readied` what it has the graphics card ready. The page's landing ring has no texture; this one has, to show that a ring's would be readied too.
	const cards = [], made = [], ran = [], asked = [], readied = { compiled: [], textures: [] }, landingRing = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: new THREE.Texture() })), runners = [new THREE.Group()], place = () => ({ value: { set() {} } }), game = { phase: 'ready', pitch: null, swing: null }, document = { body: { dataset: {} }, createElement: () => ({ ...standIn(0, 0), getContext(kind, how) { asked.push(how); return standIn(0, 0).getContext(); } }) };
	const given = { dayBoard: { dressed: (name, number) => cards.push([name, number]) }, THREE, GLTFLoader, TL, clamp, $: () => ({ textContent: clipText }), scene: new THREE.Scene(), game, document, DEFAULT_LOOK, SAVE_KEY, SAVE_VERSION, fromText: built.fromText, toText: built.toText, nameOf: built.nameOf, numberOf: built.numberOf, readSave, atPlate, onBases, runners, turf: { uniforms: { leadFoot: place(), rearFoot: place(), batterScale: {} } }, LATE_TAP_MS: 100,
		renderer: { compile: (part) => readied.compiled.push(part), initTexture: (texture) => readied.textures.push(texture) }, camera: new THREE.PerspectiveCamera(), landingRing,
		makeSwingFigure(wanted) { if (made.fails) throw new Error('no figure'); made.push(wanted); return built.makeSwingFigure(wanted); },
		makeRunnerFigure(wanted) { const figure = built.makeRunnerFigure(wanted); ran.push({ ...wanted, figure }); return figure; } };
	runners[0].visible = false;
	const Work = (async () => {}).constructor, work = new Work(...Object.keys(given), [...HITTER_PARTS.map((name) => partOf(`main/${name}.js`)), TO_CHECK].join('\n'));
	const { hitter, dressPlayer, finishPaint, poseBatter, moments, easeS } = await work(...Object.values(given));
	hitter.place(new THREE.Vector3(...BALL), SIZE);
	const { body, pose, batLine, duration } = hitter, [{ clipReader }, { clipRest }] = await Promise.all(['clip-pose', 'clip-rest'].map((name) => import(pathToFileURL(join(FOLDER, `player/src/motion/${name}.mjs`)).href)));   // the module keeps these to itself
	return { THREE, clipReader, hiddenRest: clipReader(clipRest(clipText))(), hitter, easeS, page: { cards, dressPlayer, finishPaint, poseBatter, game, document, made, ran, runners, asked, readied, landingRing }, driver: Object.freeze({ body, pose, batLine, clipText, moments: Object.freeze(moments), duration }) };
}
const batter = built.error ? built : await pageBatter().catch((error) => ({ error }));

const PAINT = Object.freeze({ width: .5, makeCanvas: standIn });
const swinger = (look, paint = PAINT) => withClock(() => built.makeSwingFigure(Object.freeze({ look, driver: batter.driver, paint })));   // its paint waits for a turn that never comes
// ---- What a save shows on the man at the plate. What must be there is written down here; only where each piece lies comes from the module.
// The batter of a save as the page draws him: his mesh, his bat, and the triangles of his mesh by name.
function savedBatter(text) {
	const look = atPlate(read(text).look), [mesh, bat] = swinger(look).group.children;
	return { mesh, bat, triangles: namedTriangles(mesh, madeOf(look).pieces) };
}
// The corners of one piece of him, one after the other.
const placesOf = ({ mesh, triangles }, piece) => triangles.filter(({ name }) => name === piece).flatMap(({ n }) => [...mesh.geometry.attributes.position.array.subarray(3 * n, 3 * n + 9)]);
const notAmong = (triangles, names) => { const drawn = new Set(triangles.map(({ name }) => name)); return names.filter((name) => !drawn.has(name)); };

// No choice of this face is the default man's, but for the hat, which is the same for every batter.
const FACE_SAVE = lookWith('Eyes: Calm | Eye color: Green | Eyebrows: Angled | Nose: Regular | Mouth: Smirk', 'Eyes: Round | Eye color: Green | Eyebrows: Thick | Nose: Wide | Mouth: Smile');
const FACE = ['head_long', 'eyes_round', 'brows_thick', 'mouth_smile', 'hair_swept', 'beard_short', 'helmet'];
const NOSES = ['Regular', 'Wide'];   // a nose is no piece of its own: it is in the shape of the head
function savedFace() {
	const noses = NOSES.map((nose) => placesOf(savedBatter(lookWith('Nose: Regular', `Nose: ${nose}`)), 'head_long').join());
	return { looked: FACE.length + 1, found: [...notAmong(savedBatter(FACE_SAVE).triangles, FACE).map((name) => `${name} is not drawn`), ...(noses[0] === noses[1] ? [`his head is the same with the noses ${NOSES.join(' and ')}`] : [])] };
}
const FACE_COLORS = { 'helmet navy': 'cap', 'hair_swept hair': 'hairColor', 'brows_thick hair': 'hairColor', 'eyes_round iris': 'eyeColor', 'head_long skin': 'skin' };
const savedColors = () => { const { mesh, triangles } = savedBatter(FACE_SAVE); return { looked: Object.keys(FACE_COLORS).length, found: offColor(mesh, triangles, LOOK, FACE_COLORS) }; };   // LOOK: the colors as the save has them
const CATCHER_PIECES = ['protector', 'protector_belly', ...['L', 'R'].flatMap((side) => ['thigh', 'knee', 'shin', 'foot'].map((part) => `guard_${part}.${side}`))];
function noCatcher() {
	const { triangles } = savedBatter(JSON.stringify(SAVE)), absent = notAmong(triangles, CATCHER_PIECES), worn = madeOf(lookOf({ catcher: 'on' })).pieces.map(({ name }) => name);   // worn: so that a piece called something else by now is noticed
	return { looked: CATCHER_PIECES.length, found: [...CATCHER_PIECES.filter((name) => !absent.includes(name)).map((name) => `${name} is drawn on the batter`), ...CATCHER_PIECES.filter((name) => !worn.includes(name)).map((name) => `a catcher has no ${name}`)] };
}
const WIDENS = { waistWidth: 'abdomen', armGirth: 'upper_arm.L', thighGirth: 'thigh.L' };   // a slider and a piece that it makes wider, side to side
function savedSizes() {
	const [narrow, wide] = [SLIDER_ENDS.low, SLIDER_ENDS.high].map((size) => savedBatter(sizedSave(Object.fromEntries(Object.keys(WIDENS).map((name) => [name, size])))));
	const widthOf = (man, piece) => { const across = placesOf(man, piece).filter((_, i) => i % 3 === 0); return Math.max(...across) - Math.min(...across); };
	return { looked: Object.keys(WIDENS).length, found: Object.entries(WIDENS).map(([name, piece]) => [name, piece, widthOf(narrow, piece), widthOf(wide, piece)]).filter(([, , low, high]) => !(high > low + MM)).map(([name, piece, low, high]) => `${name}: ${piece} is ${inMm(low)} wide at the low end and ${inMm(high)} at the high one`) };
}
// A torpedo is fullest nearer to the hands than a normal bat.
function savedBat() {
	const fullest = (label) => {
		const { bat } = savedBatter(lookWith('Bat: Torpedo', `Bat: ${label}`)), { position } = bat.geometry.attributes, corners = Array.from({ length: cornersOf(bat) }, (_, n) => [Math.hypot(position.getX(n), position.getZ(n)), position.getY(n)]);
		return corners.reduce((most, one) => (one[0] > most[0] ? one : most))[1];
	};
	const [torpedo, normal] = ['Torpedo', 'Normal'].map(fullest);
	return { looked: 2, found: torpedo < normal - MM ? [] : [`the torpedo is fullest ${inMm(torpedo)} from the knob's end, the normal bat ${inMm(normal)}`] };
}

// The six ready-made men, made once, and the same six with bare hands. at(t, from, weight, lift) puts one of them where the page would: alone in the body, posed, and lifted.
const theMen = [];   // every one of them so far
const leaveBody = () => theMen.forEach(({ figure }) => figure.group.removeFromParent());
const sixWith = (changes) => built.PRESETS.map(({ value: name }) => {
	const look = lookOf({ preset: name, ...changes }), figure = swinger(look), [mesh, bat] = figure.group.children, { bones } = mesh.skeleton;
	const { driver: { body, pose } } = batter;
	const at = (t, lift = figure.liftAt(t), from, weight) => {
		leaveBody();
		body.add(figure.group);
		pose(t, from, weight);
		return figure.show(lift);
	};
	const man = { name, look, figure, mesh, bat, bones, at };
	theMen.push(man);
	return man;
});
let six, bare;
const SIX = () => (six ??= sixWith({})), BARE = () => (bare ??= sixWith({ batting: 'off' }));
const eachMan = (look, men = SIX()) => { const found = men.flatMap((man) => look(man).map((wrong) => `${man.name}: ${wrong}`)); return { looked: men.length, found }; };
const FRAMES = () => Array.from({ length: Math.floor(batter.driver.duration * HZ) + 1 }, (_, i) => i / HZ);
const inMm = (meters) => `${(meters / MM).toFixed(2)} mm`;
const handsOf = ({ figure }) => Object.values(figure.palms()).map((palm) => palm.toArray());
const mostMoved = (before, now) => Math.max(...now.map((place, i) => farApart(place, before[i])));
const offLine = (place, { knob, dir }) => { const out = place.clone().sub(knob); return out.addScaledVector(dir, -out.dot(dir)).length(); };

// What each body's hands must rise to bring the bat to the ball's height, in millimeters: from the first trial, another program than this one.
const LIFTS = { athlete: 21, slim: 21, stocky: 71, muscular: 21, short: 169, tall: -90 };
const ARM = /^(shoulder|elbow|wrist|cap|cuff|thumb\d|index\d|middle\d|ring\d|pinky\d)\./, SHOULDER = /^shoulder\./;
const OFF_BAT = MM, OFF_HEIGHT = MM, LIFT_OFF = 2 * MM;
const onlyArmsLift = () => eachMan((man) => {
	const { figure, bones, at, name } = man, { moments: { contact } } = batter.driver, wrong = [], shoulders = bones.filter((bone) => SHOULDER.test(bone.name)), rest = bones.filter((bone) => !ARM.test(bone.name));
	const still = () => [...shoulders.map(({ position }) => position.toArray()), ...rest.map(({ position, quaternion }) => [position.toArray(), quaternion.toArray()])].join(), joints = ['pelvis', 'head', 'ankle.L', 'ankle.R', 'toe.L', 'toe.R'];
	if (!joints.every((joint) => rest.some((bone) => bone.name === joint)) || shoulders.length !== 2) wrong.push('he has no hips, head, feet or shoulders to look at');
	let moved = 0, off = 0;
	for (const t of FRAMES()) {
		at(t, 0);
		const before = still(), lift = figure.liftAt(t), reached = at(t);
		if (still() !== before) moved++;
		if (Math.abs(lift - reached - figure.short) > 1e-12) wrong.push(`at ${t.toFixed(2)} s short is ${figure.short}, not ${lift - reached}`);
		const line = figure.batLine();
		off = Math.max(off, ...Object.values(figure.palms()).map((palm) => offLine(palm, line)));
	}
	if (moved) wrong.push(`more than his arms moves for the lift in ${moved} frames`);
	if (off > OFF_BAT) wrong.push(`a palm is ${inMm(off)} off the bat`);
	at(contact);
	const high = figure.batLine().sweet.y - batter.driver.batLine().sweet.y;
	if (Math.abs(high) > OFF_HEIGHT) wrong.push(`at contact the sweet spot is ${inMm(high)} off its height`);
	if (Math.abs(figure.liftAt(contact) - LIFTS[name] * MM) > LIFT_OFF) wrong.push(`the lift is ${inMm(figure.liftAt(contact))}, not ${LIFTS[name]}`);
	return wrong;
});

// Of the smooth step, worked out by hand: a quarter of the way it is 5/32, in the middle a half.
const SHARES = [[0, 0], [.25, .15625], [.5, .5], [.75, .84375], [1, 1]];
const liftComesAndGoes = () => eachMan((man) => {
	const { figure, at } = man, { moments: { load, contact }, duration } = batter.driver, whole = figure.liftAt(contact), wrong = [];
	const wanted = [[0, 0], [load / 2, 0], ...SHARES.map(([f, share]) => [load + f * (contact - load), share]), ...SHARES.map(([f, share]) => [duration - f * (duration - contact), share])];
	for (const [t, share] of wanted) if (Math.abs(figure.liftAt(t) - share * whole) > 1e-9) wrong.push(`at ${t.toFixed(3)} s the lift is ${inMm(figure.liftAt(t))}, not ${share} of ${inMm(whole)}`);
	for (const t of [0, load, duration]) { at(t, 0); const plain = handsOf(man); at(t); if (mostMoved(plain, handsOf(man)) > 1e-9) wrong.push(`at ${t.toFixed(3)} s his hands are moved`); }
	at(contact, 0);
	const plain = handsOf(man), reached = at(contact), up = handsOf(man).map(([, y], i) => y - plain[i][1]);
	if (Math.abs(reached - whole) > 1e-9 || up.some((y) => Math.abs(y - whole) > 1e-6)) wrong.push(`at contact his hands rise ${up.map(inMm).join(' and ')}, not ${inMm(whole)}`);
	const steepest = 1.5 * Math.abs(whole) / ((contact - load) * HZ), lifts = FRAMES().map(figure.liftAt), step = Math.max(...lifts.slice(1).map((lift, i) => Math.abs(lift - lifts[i])));   // a smooth step is 1.5 times as steep as a straight one
	if (step > steepest + 1e-9) wrong.push(`the lift jumps ${inMm(step)} in a frame, more than ${inMm(steepest)}`);
	return wrong;
});

// The page's ease from wherever he is back to his stance (poseBatter): it mixes the bones, and the lift as the bones.
const FIRST_FRAME = .5 * MM;
const smoothly = (f) => f * f * (3 - 2 * f);
const mixedLift = (lift, from, weight) => lift * (1 - weight) + from * weight;
const easeFrames = () => Math.round(batter.easeS * HZ);
// Cuts his swing at `cut`, lifted by `lift`, eases him back and calls each(i) in every frame i of that.
function easeBack({ figure, at }, cut, lift, each) {
	at(cut, lift);
	const from = batter.hitter.snapshot(), frames = easeFrames();
	for (let i = 0; i <= frames; i++) {
		const weight = 1 - smoothly(i / frames);
		at(0, mixedLift(figure.liftAt(0), lift, weight), from, weight);
		each(i);
	}
}
const easesBack = () => eachMan((man) => {
	const { figure, at } = man, { driver: { moments: { contact }, duration } } = batter, frames = easeFrames();
	const cuts = { 'the end': duration, contact, 'just before contact': contact - 2 / HZ, 'half way through the follow-through': (contact + duration) / 2 };
	return Object.entries(cuts).flatMap(([when, cut]) => {
		const lift = figure.liftAt(cut), wrong = [], steps = { eased: [], plain: [] };
		for (const [how, first] of [['eased', lift], ['plain', 0]]) {
			at(cut, first);
			let last = handsOf(man);
			easeBack(man, cut, first, () => {
				const now = handsOf(man);
				steps[how].push(mostMoved(last, now));
				last = now;
			});
		}
		const own = 1.5 * Math.abs(lift) / frames, more = Math.max(...steps.eased.map((step, i) => step - steps.plain[i]));
		if (steps.eased[0] > FIRST_FRAME) wrong.push(`cut at ${when}, his hands jump ${inMm(steps.eased[0])} in the first frame`);
		if (more > own + FIRST_FRAME) wrong.push(`cut at ${when}, a frame moves his hands ${inMm(more)} more than with no lift, and the lift is ${inMm(own)} of it at most`);
		return wrong;
	});
});

// How near what is drawn of each finger comes to the handle, below 0 when it sinks in: [to one as thick all along as in the middle of that hand, to the
// handle as it is drawn]. Looked at in the corners of its triangles, in their middles and in the middles of their edges.
const THUMB_SINKS = 1.5 * MM, FINGER_SINKS = 2 * MM, FINGER_OPEN = 2 * MM, THUMB_OPEN = 6 * MM, ROLLS = .002;   // ROLLS in radians
// The fingers close on one thickness for the whole hand, and toward the knob the handle is thicker: there these two sink in deeper than they should.
const BY_KNOB = { 'ring.L': 2.5 * MM, 'pinky.L': 3.5 * MM };
const IN_HAND = /^(thumb|index|middle|ring|pinky|wrist)\d?\.([LR])$/, PALM = 'wrist';   // the palm hangs on the wrist
function nearHandle({ mesh, bat, figure }) {
	for (const one of [mesh, bat]) one.updateMatrixWorld(true);
	const line = figure.batLine(), Place = line.knob.constructor, rings = new Map(), near = {};
	const alongOf = (place) => place.clone().sub(line.knob).dot(line.dir);
	for (let n = 0; n < cornersOf(bat); n++) { const place = new Place(...drawnAt(bat, n)); rings.set(alongOf(place).toFixed(5), offLine(place, line)); }
	const profile = [...rings].map(([along, r]) => [Number(along), r]).sort(([a], [b]) => a - b);
	const thickAt = (along) => { const next = profile.findIndex(([x]) => x >= along); if (next < 1) return 0; const [[a, r], [b, s]] = [profile[next - 1], profile[next]]; return r + (s - r) * (along - a) / (b - a); };
	const { Left, Right } = figure.palms(), held = { L: thickAt(alongOf(Left)), R: thickAt(alongOf(Right)) };
	for (let n = 0; n < cornersOf(mesh); n += 3) {
		const [joint] = Object.keys(carriedBy(mesh, n)), finger = joint.match(IN_HAND);
		if (!finger) continue;
		const [a, b, c] = [n, n + 1, n + 2].map((k) => new Place(...drawnAt(mesh, k))), middle = (...all) => all.reduce((sum, one) => sum.add(one), new Place()).divideScalar(all.length);
		const last = near[`${finger[1]}.${finger[2]}`] ??= [Infinity, Infinity];
		for (const place of [a, b, c, middle(a, b), middle(b, c), middle(c, a), middle(a, b, c)]) [held[finger[2]], thickAt(alongOf(place))].forEach((thick, i) => { last[i] = Math.min(last[i], offLine(place, line) - thick); });
	}
	return near;
}
// A bare thumb is not opened for leather: at most 3.80 mm off, and 5.56 or more on every man where it is opened all the same.
const BARE_THUMB_OPEN = 4.5 * MM;
// The palm stands off the handle, which lies in the bend of the fingers: 2.49 to 2.58 mm, in gloves and bare. With no room for the leather a gloved one is at
// 1.52 at most, and with room for leather that he does not wear a bare one at 3.50 at least.
const PALM_LEAST = 2.2 * MM, PALM_MOST = 2.9 * MM;
const closedHands = (men, thumbOpen) => () => eachMan((man) => { let held; return ['load', 'contact'].flatMap((moment) => {
	man.at(batter.driver.moments[moment]);
	const parts = Object.entries(nearHandle(man)), [palms, near] = [true, false].map((palm) => parts.filter(([part]) => part.startsWith(PALM) === palm)), inHand = man.bones.find(({ name }) => name === 'wrist.L').quaternion.clone().invert().multiply(man.bat.quaternion).normalize();
	held ??= inHand;
	return [...(inHand.angleTo(held) < ROLLS ? [] : [`the bat turns ${inHand.angleTo(held).toFixed(4)} radians in his bottom hand`]), ...near.flatMap(([finger, [off, drawn]]) => { const [sinks, open] = finger.startsWith('thumb') ? [THUMB_SINKS, thumbOpen] :[FINGER_SINKS, FINGER_OPEN];
		return [off < -sinks && `${finger} sinks ${inMm(-off)} into the handle`, drawn < -(BY_KNOB[finger] ?? sinks) && `${finger} sinks ${inMm(-drawn)} into the handle as it is drawn`, off > open && `${finger} is ${inMm(off)} off the handle`].filter(Boolean).map((wrong) => `at the ${moment} ${wrong}`); }),
	...palms.filter(([, [off]]) => !(off >= PALM_LEAST && off <= PALM_MOST)).map(([palm, [off]]) => `at the ${moment} the palm at ${palm} is ${inMm(off)} off the handle, not from ${inMm(PALM_LEAST)} to ${inMm(PALM_MOST)}`),
	...expected('fingers', near.length, 10), ...expected('palms', palms.length, 2)];
}); }, men());

// The cuffs of his gloves on his forearms: no glove may let the arm out above the wrist, and its open end must stay near the arm all the way around.
// Looked at in the forearm's own frame, with the wrist in its middle, where the arm and the glove are cut level at HEIGHTS and measured in WAYS directions.
const CUFF_END = .038, HEIGHTS = [.001, .004, .010, .016, .022, .028, .034, .0365], WAYS = 36;   // meters up the arm
const CUFF_LOOSE = 14 * MM, CUFF_TILT = .1 * MM, ARM_OUT = .05 * MM;   // CUFF_LOOSE: an arm has corners, and the cuff goes around them; where the two lie corner on flat it stands off the most
const DIRECTIONS = Array.from({ length: WAYS }, (_, i) => [Math.cos(2 * Math.PI * i / WAYS), Math.sin(2 * Math.PI * i / WAYS)]);
// How far the triangles reach from the middle line at a height, in each direction; 0 where there are none.
function reachAt(triangles, height) {
	const far = DIRECTIONS.map(() => 0);
	for (const corners of triangles) {
		const cut = corners.flatMap((a, i) => { const b = corners[(i + 1) % 3], f = (height - a.y) / (b.y - a.y); return (a.y > height) === (b.y > height) ? [] : [[a.x + f * (b.x - a.x), a.z + f * (b.z - a.z)]]; });
		if (!cut.length) continue;
		const [[ax, az], [bx, bz]] = cut;
		DIRECTIONS.forEach(([c, s], i) => {
			const from = ax * s - az * c, to = bx * s - bz * c;   // how far each end lies beside the line that way
			if ((from > 0) !== (to > 0)) { const f = from / (from - to); far[i] = Math.max(far[i], (ax + f * (bx - ax)) * c + (az + f * (bz - az)) * s); }
		});
	}
	return far;
}
const cuffsStay = () => eachMan((man) => {
	const { mesh, bones, at } = man, { THREE: { Triangle, Vector3 }, driver: { body } } = batter, { position } = mesh.geometry.attributes, near = new Vector3();
	return ['L', 'R'].flatMap((side) => {
		const [elbow, wrist] = ['elbow', 'wrist'].map((joint) => bones.find(({ name }) => name === `${joint}.${side}`)), rest = new Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[bones.indexOf(wrist)]).negate();
		const arm = [], glove = [], cuff = new Map(), most = { out: [0], loose: [0], tilted: [0] }, note = (what, far, t) => { if (far > most[what][0]) most[what] = [far, t]; };
		for (let n = 0; n < cornersOf(mesh); n += 3) {
			const joints = [n, n + 1, n + 2].flatMap((k) => Object.keys(carriedBy(mesh, k))), places = [n, n + 1, n + 2].map((k) => new Vector3().fromBufferAttribute(position, k).sub(rest));
			if (joints.every((joint) => joint === elbow.name) && places.some(({ y }) => y < 2 * CUFF_END)) arm.push(n);
			if (!joints.every((joint) => joint === wrist.name || joint === `cuff.${side}`)) continue;
			glove.push(n);
			places.forEach((place, k) => { if (place.y > HEIGHTS[0]) cuff.set(place.toArray().map((v) => v.toFixed(5)).join(), [n + k, place.y]); });
		}
		const ends = [...cuff.values()].filter(([, y]) => Math.abs(y - CUFF_END) < 10 * SAME_PLACE);
		for (const t of FRAMES()) {
			at(t);
			body.updateMatrixWorld(true);
			const back = elbow.quaternion.clone().invert(), placed = (n) => mesh.getVertexPosition(n, new Vector3()).sub(wrist.position).applyQuaternion(back), triangle = (n) => [placed(n), placed(n + 1), placed(n + 2)];
			const armNow = arm.map(triangle), gloveNow = glove.map(triangle);
			for (const height of HEIGHTS) { const covered = reachAt(gloveNow, height); reachAt(armNow, height).forEach((far, i) => note('out', far - covered[i], t)); }
			for (const [n, y] of cuff.values()) note('tilted', Math.abs(placed(n).y - y), t);
			for (const [n] of ends) { const place = placed(n); note('loose', Math.min(...armNow.map((corners) => new Triangle(...corners).closestPointToPoint(place, near).distanceTo(place))), t); }
		}
		return [...expected('corners of the open end, enough of them', ends.length > 10, true), ...expected('triangles of the forearm, some', arm.length > 10, true),
			...[['out', ARM_OUT, 'his forearm comes out through the cuff by'], ['loose', CUFF_LOOSE, 'the open end of the cuff stands off his forearm by'], ['tilted', CUFF_TILT, 'the cuff does not lie straight around his forearm, by']]
				.filter(([what, limit]) => most[what][0] > limit).map(([what, , words]) => `${side}: ${words} ${inMm(most[what][0])} at ${most[what][1].toFixed(2)} s`)];
	});
});

// The neck stands in the shirt and holds the head: over every frame of the swing and of a stride its lowest ring goes with the chest, its highest ring sits where the
// head does and leans with it, and in between it is not wrung thin and has no sharp folds. The six men, the thickest and the
// thinnest neck that the sliders give, and the two men it folds most on when every other slider that pulls it is at its high end.
const NECK_OFF = 3 * MM, NECK_LEAST = .85, NECK_FOLD = 20, NECK_ENDS = { thickest: SLIDER_ENDS.high, thinnest: SLIDER_ENDS.low }, NECK_PULLED = ['muscular', 'short'];   // NECK_LEAST: a share of how wide it is there at rest; NECK_FOLD: degrees
const NECK_HEIGHTS = Array.from({ length: 19 }, (_, i) => (i + 1) / 20), ONE_STRIDE = Array.from({ length: 111 }, (_, i) => i * .04);   // shares of its height; meters run, a little more than a stride of the tallest
// How wide `loop`, a cut through the neck, is from the side where it looks narrowest, seen from beside `axis`.
function narrowest(loop, axis) {
	const across = loop[0].clone().set(1, 0, 0).addScaledVector(axis, -axis.x).normalize(), over = axis.clone().cross(across);
	return Math.min(...DIRECTIONS.map(([c, s]) => { const along = loop.map((p) => c * p.dot(across) + s * p.dot(over)); return Math.max(...along) - Math.min(...along); }));
}
// That width at each of NECK_HEIGHTS, with corner n at at(n). `cuts` has for each height the edges that cross it, [corner, corner, how far along].
function neckWidths(cuts, at) {
	const loops = cuts.map((edges) => edges.map(([a, b, f]) => at(a).lerp(at(b), f))), middles = loops.map((loop) => loop.reduce((sum, p) => sum.add(p), loop[0].clone().set(0, 0, 0)).divideScalar(loop.length));
	return loops.map((loop, i) => narrowest(loop, middles[Math.min(i + 1, loops.length - 1)].clone().sub(middles[Math.max(i - 1, 0)]).normalize()));
}
// The way a triangle faces, given by its first corner, with corner n at at(n).
const facing = (n, at) => { const from = at(n); return at(n + 1).sub(from).cross(at(n + 2).sub(from)).normalize(); };
// The edges between two of `triangles`, corner n at rest at rest(n): for each, both triangles by their first corner, with 1 where that one faces out of the neck at rest and -1
// where it faces in, and the corner of the second that is not on the edge.
function neckEdges(triangles, rest) {
	const edges = new Map(), named = (n) => rest(n).toArray().join(), outward = (n) => Math.sign(facing(n, rest).dot(rest(n).add(rest(n + 1)).add(rest(n + 2)).setY(0)));
	for (const n of triangles) for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) {
		const edge = [named(n + a), named(n + b)].sort().join('|');
		edges.set(edge, [...(edges.get(edge) ?? []), { n, out: outward(n), far: n + c }]);
	}
	return [...edges.values()].filter((sides) => sides.length === 2).map(([one, other]) => ({ one, other, far: other.far }));
}
// The deepest inward fold at any of those edges, in degrees between the ways its two triangles face.
const deepestFold = (edges, at) => Math.max(...edges.map(({ one, other, far }) => {
	const [a, b] = [one, other].map(({ n, out }) => facing(n, at).multiplyScalar(out));
	return at(far).sub(at(one.n)).dot(a) > SAME_PLACE ? a.angleTo(b) * DEGREES : 0;
}));
// How far place `now` is from place `then`, both from where the head sits and in its own frame, when a turn about the neck's length counts for nothing.
const offButTurned = (now, then) => Math.hypot(now.y - then.y, Math.hypot(now.x, now.z) - Math.hypot(then.x, then.z));
// What the neck of one man does while put(time) moves him: how far a corner of its lowest ring gets from its place on the chest and one of its highest ring from
// where the head has it, the least width, and the deepest fold.
function neckMoved(look, { group }, times, put) {
	const { THREE: { Vector3 } } = batter, [mesh] = group.children, { bones, boneInverses } = mesh.skeleton, { position } = mesh.geometry.attributes, rest = (n) => new Vector3().fromBufferAttribute(position, n);
	const all = trianglesOf(madeOf(look).pieces.filter(({ name }) => name === 'neck')), triangles = Array.from({ length: cornersOf(mesh) / 3 }, (_, i) => 3 * i).filter((n) => all.has([...position.array.subarray(3 * n, 3 * n + 9)].join()));
	const corners = [...new Map(triangles.flatMap((n) => [n, n + 1, n + 2]).map((n) => [rest(n).toArray().join(), n])).values()], heights = corners.map((n) => rest(n).y), low = Math.min(...heights), tall = Math.max(...heights) - low;
	const joints = Object.fromEntries(['chest', 'head'].map((name) => { const i = bones.findIndex((bone) => bone.name === name); return [name, { bone: bones[i], rests: new Vector3().setFromMatrixPosition(boneInverses[i]).negate() }]; }));
	const cuts = NECK_HEIGHTS.map((share) => { const y = low + share * tall; return triangles.flatMap((n) => [[n, n + 1], [n + 1, n + 2], [n + 2, n]].map((edge) => [...edge, ...edge.map((k) => rest(k).y)]).filter(([, , a, b]) => (a > y) !== (b > y)).map(([one, other, a, b]) => [one, other, (y - a) / (b - a)])); });
	const wide = neckWidths(cuts, rest), rings = { chest: corners.filter((n) => rest(n).y - low < SAME_PLACE), head: corners.filter((n) => low + tall - rest(n).y < SAME_PLACE) };
	// The lids at both ends are left out: they lie in the shirt and in the head.
	const edges = neckEdges(triangles.filter((n) => Object.values(rings).every((ring) => [n, n + 1, n + 2].some((k) => !ring.some((one) => rest(one).equals(rest(k)))))), rest);
	const most = { corners: Math.min(rings.chest.length, rings.head.length), edges: edges.length, chest: [0, 0], head: [0, 0], width: [1, 0], fold: [0, 0] };
	for (const t of times) {
		put(t);
		mesh.updateMatrixWorld(true);
		const at = (n) => mesh.getVertexPosition(n, new Vector3());
		for (const [name, ring] of Object.entries(rings)) for (const n of ring) {
			const { bone, rests } = joints[name], now = at(n).sub(bone.position).applyQuaternion(bone.quaternion.clone().invert()), then = rest(n).sub(rests);
			const off = name === 'head' ? offButTurned(now, then) : now.distanceTo(then);
			if (off > most[name][0]) most[name] = [off, t];
		}
		const least = Math.min(...neckWidths(cuts, at).map((width, i) => width / wide[i])), fold = deepestFold(edges, at);
		if (least < most.width[0]) most.width = [least, t];
		if (fold > most.fold[0]) most.fold = [fold, t];
	}
	return most;
}
let necks;
const NECKS = () => (necks ??= [...built.PRESETS.map(({ value: preset }) => [preset, { preset }]), ...Object.entries(NECK_ENDS).map(([name, girth]) => [`the ${name} neck`, { sizes: { neckGirth: girth, traps: girth } }]),
	...NECK_PULLED.map((preset) => [`${preset}, a thin neck on a big body`, { preset, sizes: { ...Object.fromEntries('shoulderGirth chestWidth pecDepth backDepth armGirth waistWidth bellyDepth hipsWidth buttDepth thighGirth'.split(' ').map((name) => [name, SLIDER_ENDS.high])), neckGirth: SLIDER_ENDS.low } }])].flatMap(([name, changes]) => {
	const look = lookOf(changes), { driver: { body, pose } } = batter, swings = swinger(look), runs = runner(frozen(onBases(look)));
	body.add(swings.group);
	const swing = neckMoved(look, swings, FRAMES(), (t) => { pose(t); swings.show(swings.liftAt(t)); });
	swings.group.removeFromParent();
	return [[`${name}, swing`, 's', swing], [`${name}, stride`, 'm', neckMoved(look, runs, ONE_STRIDE, (meters) => runs.run(meters))]];
}));
const neckRow = (wrongIn) => () => ({ looked: NECKS().length, found: NECKS().flatMap(([name, unit, most]) => (most.corners > 9 && most.edges > 10 ? wrongIn(most, (t) => `at ${t.toFixed(2)} ${unit}`) : [`only ${most.corners} corners in a ring of a neck, and ${most.edges} edges`]).map((wrong) => `${name}: ${wrong}`)) });
const neckGoesWith = (joint) => neckRow(({ [joint]: [off, t] }, when) => (off <= NECK_OFF ? [] : [`${inMm(off)} from its place on the ${joint} ${when(t)}`]));
const neckKeepsWidth = neckRow(({ width: [share, t] }, when) => (share >= NECK_LEAST ? [] : [`${(100 * share).toFixed(1)} percent as wide as at rest ${when(t)}`]));
const neckIsSmooth = neckRow(({ fold: [degrees, t] }, when) => (degrees <= NECK_FOLD ? [] : [`a fold of ${degrees.toFixed(1)} degrees ${when(t)}`]));

// The skeleton in numbers against another way to them: each bone's own turns and places up to the body, never the world's, then the body's size.
const SAME_TURN = 1e-4;   // radians: the clip's turns are rounded in its file
const STANDS = [['where the page has him', SIZE, BALL, Math.PI, [0, 0, 0], 0], ['smaller, turned and moved', .5, [3, .4, -2], .7, [0, 0, 0], 0], ['on a turned and moved stage', SIZE, BALL, Math.PI, [-5, 1, 8], -1.1]];
// Runs work(name, size) with the body in each of STANDS, and puts it back.
function inEachStand(stands, work) {
	const { THREE: { Object3D }, driver: { body } } = batter, home = body.parent, was = { at: body.position.clone(), turn: body.quaternion.clone(), size: body.scale.x };
	try {
		return stands.flatMap(([name, size, place, turn, stageAt, stageTurn]) => {
			const stage = new Object3D();
			stage.position.fromArray(stageAt); stage.rotation.y = stageTurn; stage.add(body);
			body.position.fromArray(place); body.rotation.set(0, turn, 0); body.scale.setScalar(size);
			return work(size).map((wrong) => `${name}: ${wrong}`);
		});
	} finally { home.add(body); body.position.copy(was.at); body.quaternion.copy(was.turn); body.scale.setScalar(was.size); }
}
function readsClip() {
	const { THREE: { Matrix4, Quaternion, Vector3 }, clipReader, driver: { body, pose, moments: { load, contact }, duration } } = batter, read = clipReader(body);
	const apart = (one, other) => { const [a, b] = [one, other].map((turn) => new Quaternion(...turn).normalize()); return 2 * Math.min(...[1, -1].map((sign) => Math.hypot(a.x - sign * b.x, a.y - sign * b.y, a.z - sign * b.z, a.w - sign * b.w))); };
	let looked = 0;
	const found = inEachStand(STANDS, (size) => [0, load, contact, duration].flatMap((t) => {
		pose(t);
		const got = read(), wrong = [];
		body.traverse((node) => {
			if (!node.name.startsWith('mixamorig')) return;
			const matrix = new Matrix4(), turn = new Quaternion(), name = node.name.replace(/^mixamorig:?/, ''), bone = got[name];
			for (let up = node; up !== body; up = up.parent) { matrix.premultiply(new Matrix4().compose(up.position, up.quaternion, up.scale)); turn.premultiply(up.quaternion); }
			const off = bone ? farApart(bone.at, new Vector3().setFromMatrixPosition(matrix).multiplyScalar(size).toArray()) : Infinity, turned = bone ? apart(bone.turn, turn.toArray()) : Infinity;
			looked++;
			if (off > SAME_PLACE || turned > SAME_TURN) wrong.push(`${name} is ${inMm(off)} and ${turned.toFixed(5)} radians off`);
		});
		return wrong;
	}));
	return { looked, found: [...found, ...expected('bones', looked / STANDS.length / 4, 65)] };
}
// Wherever the body stands and whatever its size, the drawn bat meets the ball where the hidden one does, as long as it was made.
const FIGURE_STANDS = [STANDS[0], ['a little larger, turned and moved', 1.02, [3, 0, -2], .7, [0, 0, 0], 0], STANDS[2]];
function drawnThere() {
	const { driver: { body, pose, batLine, moments: { contact } } } = batter, looks = ['athlete', 'short', 'tall'].map((preset) => lookOf({ preset }));
	leaveBody();
	const found = inEachStand(FIGURE_STANDS, () => looks.flatMap((look) => {
		const figure = swinger(look);
		body.add(figure.group);
		pose(contact);
		figure.show(figure.liftAt(contact));
		const hidden = batLine(), { knob, dir, length, sweet } = figure.batLine(), off = sweet.distanceTo(hidden.sweet), wrong = [];
		if (off > OFF_HEIGHT) wrong.push(`the sweet spot is ${inMm(off)} from the hidden one`);
		if (dir.angleTo(hidden.dir) > SAME_TURN) wrong.push(`the bat is turned ${dir.angleTo(hidden.dir).toFixed(4)} radians from the hidden one`);
		if (Math.abs(length - BAT_METERS) > 10 * SAME_PLACE || Math.abs(knob.distanceTo(sweet) / length - hidden.knob.distanceTo(hidden.sweet) / hidden.length) > 1e-6) wrong.push(`the bat is ${length} m long, its sweet spot ${knob.distanceTo(sweet)} m along`);
		figure.remove();
		return wrong.map((one) => `${look.preset}, ${one}`);
	}));
	return { looked: FIGURE_STANDS.length * looks.length, found };
}
// The same bat in the hands of every man, measured on its corners.
const lengthInHands = () => eachMan((man) => {
	const { figure, bat, at } = man;
	at(batter.driver.moments.contact);
	bat.updateWorldMatrix(true, false);
	const { knob, dir, length } = figure.batLine(), tip = Math.max(...Array.from({ length: cornersOf(bat) }, (_, n) => { const [x, y, z] = drawnAt(bat, n); return (x - knob.x) * dir.x + (y - knob.y) * dir.y + (z - knob.z) * dir.z; }));
	return [['drawn', tip], ['given', length]].filter(([, long]) => Math.abs(long - BAT_METERS) > 10 * SAME_PLACE).map(([what, long]) => `${what} ${long.toFixed(4)} m long, not ${BAT_METERS.toFixed(4)}`);
});

// He is dressed anew: the first figure leaves the body and frees all it had, and the second keeps all of its own.
const CALLS = { group: (f) => f.group, liftAt: (f) => f.liftAt(0), show: (f) => f.show(0), short: (f) => f.short, palms: (f) => f.palms(), batLine: (f) => f.batLine(), soles: (f) => f.soles(), jointOf: (f) => f.jointOf({}), finishPaint: (f) => f.finishPaint(), painted: (f) => f.painted, remove: (f) => f.remove() };
// Watches `things` from now on: a function that says how many of them are freed, "3 of 12".
function freedOf(things) {
	const freed = new Map(things.map((thing) => [thing, false]));
	for (const thing of freed.keys()) thing.addEventListener('dispose', () => freed.set(thing, true));
	return () => `${[...freed.values()].filter(Boolean).length} of ${freed.size}`;
}
const dressedTwice = () => withClock((turn) => {
	const { driver: { body } } = batter, make = (look) => built.makeSwingFigure({ look, driver: batter.driver, paint: PAINT }), first = make(lookOf({})), found = [], all = 1 + PAINTED.length;
	const watch = (figure) => {
		const { children: [mesh, bat] } = figure.group, { skeleton } = mesh, plain = [mesh.material[0], bat.material[0]];
		found.push(...expected('waiting at first', figure.painted, false), ...expected('canvases painted by finishPaint()', figure.finishPaint(), all), ...expected('by a second one', figure.finishPaint(), 0), ...expected('all painted', figure.painted, true));
		skeleton.computeBoneTexture();
		const worn = [mesh, bat].flatMap(({ material }) => material).filter((material) => material.map);
		found.push(...expected('parts that show a canvas', worn.length, all));
		return freedOf([mesh.geometry, bat.geometry, skeleton.boneTexture, ...plain, ...worn, ...worn.map(({ map }) => map)]);
	};
	const freedOfFirst = watch(first), { group } = first, count = freedOfFirst().split(' of ')[1];
	body.add(group);
	const second = make(lookOf({ preset: 'tall', batBarrel: 'tempered' })), freedOfSecond = watch(second);
	body.add(second.group);
	first.remove();
	found.push(...expected('freed of the first', freedOfFirst(), `${count} of ${count}`), ...expected('freed of the second', freedOfSecond(), `0 of ${count}`), ...expected('the first hangs in', group.parent, null), ...expected('the second hangs there', second.group.parent === body, true));
	for (const [name, call] of Object.entries(CALLS)) found.push(...unlessThrown(`${name} of the first`, 'removed', () => call(first)));
	found.push(...expected('the second shows a lift of', second.show(.01), .01));
	const early = make(lookOf({}));   // taken down before any of it is painted
	turn();
	early.remove();
	second.group.removeFromParent();
	second.remove();
	return { looked: Object.keys(CALLS).length, found: [...found, ...expected('turns left when all are gone', turn(), 0)] };
});

// The other calls: what a ray hits, the shadow's places, and what must throw.
function otherCalls() {
	const { THREE: { Raycaster, Mesh, Vector3 }, driver } = batter, men = SIX(), found = [];
	for (const man of men.filter(({ name }) => ['short', 'tall'].includes(name))) for (const t of [0, driver.moments.contact, driver.duration]) {
		const { figure, mesh, bat, bones, name, at } = man, says = (wrong) => found.push(`${name} at ${t.toFixed(2)} s: ${wrong}`);
		at(t);
		driver.body.updateMatrixWorld(true);
		outOfBall(mesh).forEach(says);
		// What each triangle's own corners add up to; two joints with as much are both right.
		for (let n = 0; n < cornersOf(mesh); n += 3) {
			const sums = {}, joint = figure.jointOf({ object: mesh, face: { a: n, b: n + 1, c: n + 2 } });
			for (const k of [n, n + 1, n + 2]) for (const [one, share] of Object.entries(carriedBy(mesh, k))) sums[one] = (sums[one] ?? 0) + share;
			if (!(sums[joint] >= Math.max(...Object.values(sums)) - SAME_SHARE)) says(`a triangle of ${JSON.stringify(sums)} is said to be on ${joint}`);
		}
		const rayTo = (place, from) => new Raycaster(from, place.clone().sub(from).normalize()).intersectObject(figure.group, true)[0];
		const head = bones.find((bone) => bone.name === 'head').getWorldPosition(new Vector3()), above = rayTo(head, head.clone().add(new Vector3(0, 3, 0)));
		if (!above || figure.jointOf(above) !== 'head') says(`from above a ray meets ${above ? figure.jointOf(above) : 'nothing'}, not his head`);
		const { knob, dir, sweet } = figure.batLine(), side = dir.clone().cross(new Vector3(0, 1, 0)).normalize(), end = knob.clone().addScaledVector(dir, .8), hits = [1, -1].map((way) => rayTo(end, end.clone().addScaledVector(side, way * 3)));
		if (!hits.some((hit) => hit?.object === bat && figure.jointOf(hit) === null)) says(`no ray meets his bat near ${sweet.toArray()}`);
		// Each shadow lies under its own shoe: inside what is drawn of it, in the middle while he stands, and along it.
		figure.soles().forEach(([x, minusZ, cosine, sine], i) => {
			const joint = ['ankle.L', 'ankle.R'][i], toe = joint.replace('ankle', 'toe'), shoe = Array.from({ length: cornersOf(mesh) }, (_, n) => n).filter((n) => { const by = carriedBy(mesh, n); return (by[joint] || by[toe]) && mesh.geometry.attributes.position.getY(n) < .06; }).map((n) => drawnAt(mesh, n));
			const along = shoe.map(([a, , c]) => (a - x) * cosine + (-c - minusZ) * sine), across = shoe.map(([a, , c]) => (a - x) * -sine + (-c - minusZ) * cosine), [back, front, left, right] = [-Math.min(...along), Math.max(...along), -Math.min(...across), Math.max(...across)];
			if (!(t ? back > .02 && front > .02 : Math.abs(front - back) < .06 && back + front > .2) || Math.min(left, right) < .02 || Math.abs(Math.hypot(cosine, sine) - 1) > 1e-9) says(`the shadow of ${joint} has ${[back, front, left, right].map(inMm).join(', ')} of shoe behind, ahead and beside it`);
		});
	}
	const [{ figure, mesh }] = men, hand = driver.body.getObjectByName('mixamorigLeftHandRing2'), { name } = hand;
	found.push(...[NaN, undefined, null, '0', Infinity].flatMap((lift) => unlessThrown(`a lift of ${lift}`, 'lift', () => figure.show(lift))), ...unlessThrown('a hit on something else', 'not this figure', () => figure.jointOf({ object: new Mesh(mesh.geometry), face: { a: 0, b: 1, c: 2 } })),
		...unlessThrown('no bat', 'none', () => swinger(lookOf({ bat: 'none' }))));
	hand.name = 'lost';
	try { found.push(...unlessThrown('a bone that is missing', 'LeftHandRing2', () => swinger(lookOf({})))); } finally { hand.name = name; }
	return { looked: men.length, found };
}

// ---- The page's own code around him: batter.js, whose pose() shows what he wears, and player-figures.js, which dresses him.
// A figure that only notes what it is asked for: each lift it is shown with, and where the skeleton stood then.
const TENTH = 10;   // its lift at a time of the clip: a tenth of the seconds, in meters
function noting(bones) {
	const { THREE: { Object3D } } = batter, shown = [], places = [[1, 2, 1, 0], [3, 4, 0, 1]];
	return { group: new Object3D(), shown, places, removed: 0, liftAt: (t) => t / TENTH, show(lift) { shown.push({ lift, bones: bones() }); }, soles: () => places, remove() { this.removed++; } };
}
const bonesNow = () => batter.hitter.snapshot().map(({ position, quaternion }) => [...position.toArray(), ...quaternion.toArray()].join()).join(' ');
function poseShows() {
	const { hitter, driver: { body, moments: { load, contact } } } = batter, first = noting(bonesNow), second = noting(bonesNow), found = [], near = (what, got, wanted) => { if (!(Math.abs(got - wanted) < 1e-12)) found.push(`${what}: ${got}, not ${wanted}`); };
	// Poses him, bare and with `first` on: the bones must be the same, and the figure shown once, last, with `lift`.
	const posed = (what, lift, ...given) => {
		const pose = () => { hitter.pose(0); hitter.pose(...given); };   // by way of the stance: posed twice at one time, the top arm goes on from where it was
		hitter.wear(null);
		pose();
		const bare = bonesNow(), before = first.shown.length + 1;
		hitter.wear(first);
		pose();
		const [last, ...more] = first.shown.slice(before);
		if (!last || more.length) return found.push(`${what}: he is shown ${more.length + (last ? 1 : 0)} times`);
		near(`${what}, the lift`, last.lift, lift);
		near(`${what}, the lift in the snapshot`, hitter.snapshot().lift, lift);
		if (last.bones !== bonesNow()) found.push(`${what}: he is shown before the bones are where they stay`);
		if (bonesNow() !== bare) found.push(`${what}: his bones are not where they are with nothing on`);
	};
	try {
		posed('at the load', load / TENTH, load);
		const from = hitter.snapshot(), quarter = .75 * contact / TENTH + .25 * load / TENTH;
		found.push(...expected('bones in a snapshot', from.length, 65), ...expected('it can be mapped over', Array.isArray(from), true));
		posed('a quarter of the way back from contact', quarter, contact, from, .25);
		posed('with no weight', contact / TENTH, contact, from, 0);
		posed('all the way back', load / TENTH, contact, from, 1);
		found.push(...expected('the shadow is from', hitter.shadow() === first.places, true), ...expected('he hangs in the body', first.group.parent === body, true));
		hitter.wear(second);
		found.push(...expected('the first hangs in', first.group.parent, null), ...expected('the first is freed by wear()', first.removed, 0), ...expected('the second hangs in the body', second.group.parent === body, true));
		for (const thing of [undefined, {}, { group: second.group }]) found.push(...unlessThrown(`wearing ${JSON.stringify(Object.keys(thing ?? {}))}`, 'wears a figure', () => hitter.wear(thing)));
		found.push(...expected('after that he still wears the second', hitter.drawn === second && second.group.parent === body, true));
		hitter.wear(null);
		hitter.pose(contact);
		found.push(...expected('he wears', hitter.drawn, null), ...expected('the second hangs in', second.group.parent, null), ...expected('the second is shown', second.shown.length, 0), ...expected('the lift with nothing on', hitter.snapshot().lift, 0), ...unlessThrown('a shadow with nothing on', 'dressPlayer', () => hitter.shadow()));
	} finally { hitter.wear(null); }
	return { looked: first.shown.length, found };
}

// What `look` finds wrong with each man while the page's batter wears him.
const eachWorn = (look) => eachMan((man) => {
	leaveBody();
	batter.hitter.wear(man.figure);
	try { return look(man); } finally { batter.hitter.wear(null); }
});
// A whole swing by the page's own pose(), and his way back from where it is cut.
const wornSwing = () => eachWorn((man) => {
	const { hitter, driver: { batLine, moments: { contact }, duration } } = batter, { figure } = man, wrong = [];
	let turned = 0, off = 0;
	for (const t of FRAMES()) {
		hitter.pose(t);
		const line = figure.batLine();
		turned = Math.max(turned, line.dir.angleTo(batLine().dir));
		off = Math.max(off, ...Object.values(figure.palms()).map((palm) => offLine(palm, line)));
	}
	if (turned > SAME_TURN) wrong.push(`the drawn bat is turned ${turned.toFixed(5)} radians from the hidden one`);
	if (off > OFF_BAT) wrong.push(`a palm is ${inMm(off)} off the bat`);
	hitter.pose(contact);
	const apart = figure.batLine().sweet.distanceTo(batLine().sweet);
	if (apart > OFF_HEIGHT) wrong.push(`at contact the sweet spot is ${inMm(apart)} from the hidden one`);
	for (const cut of [contact, (contact + duration) / 2]) {
		hitter.pose(cut);
		const from = hitter.snapshot(), last = handsOf(man);
		hitter.pose(0, from, 1);
		if (mostMoved(last, handsOf(man)) > FIRST_FRAME) wrong.push(`cut at ${cut.toFixed(2)} s, his hands jump ${inMm(mostMoved(last, handsOf(man)))}`);
	}
	return wrong;
});

// The shadows of his shoes turn as shoes do, also when the rear one stands on its toe, and point from heel to toe while he stands.
const SHADOW_TURNS = 49, ALONG_SHOE = 15;   // degrees: the most in a frame on the page before this figure, and from the line ankle to toe joint
const shadowTurns = () => eachWorn(({ bones }) => {
	const { THREE: { Vector3 }, hitter, easeS, driver: { moments: { load, contact }, duration } } = batter, wrong = [];
	const between = ([, , cosine, sine], [x, y]) => Math.abs(Math.atan2(cosine * y - sine * x, cosine * x + sine * y)) * DEGREES;
	const watch = (when, times, pose) => ['lead', 'rear'].forEach((shoe, i) => {
		const ways = times.map((t) => { pose(t); return hitter.shadow()[i]; }), most = Math.max(...ways.slice(1).map((way, n) => between(ways[n], way.slice(2))));
		if (!(most <= SHADOW_TURNS)) wrong.push(`${when}, the ${shoe} shadow turns ${most.toFixed(0)} degrees in a frame`);
	});
	watch('in the swing', FRAMES(), (t) => hitter.pose(t));
	const frames = Math.round(easeS * HZ), steps = Array.from({ length: frames + 1 }, (_, i) => i / frames);
	for (const cut of [load, contact, (contact + duration) / 2, duration]) {
		hitter.pose(cut);
		const from = hitter.snapshot();
		watch(`back from ${cut.toFixed(2)} s`, steps, (f) => hitter.pose(0, from, 1 - smoothly(f)));
	}
	hitter.pose(0);
	hitter.shadow().forEach((way, i) => {
		const [ankle, toe] = ['ankle', 'toe'].map((joint) => bones.find(({ name }) => name === `${joint}.${'LR'[i]}`).getWorldPosition(new Vector3())), off = between(way, [toe.x - ankle.x, ankle.z - toe.z]);
		if (!(off <= ALONG_SHOE)) wrong.push(`in his stance the shadow of the ${['lead', 'rear'][i]} shoe points ${off.toFixed(0)} degrees off it`);
	});
	return wrong;
});

// Runs `work` with `text` in the browser's storage, or with a browser that throws an error as soon as its storage is named. Gives the warnings.
function withStorage(text, work) {
	const warned = [], { warn } = console, was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
	Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { if (text instanceof Error) throw text; return watchedStore(text, []); } });
	console.warn = (...said) => warned.push(said.join(' '));
	try { work(); } finally { console.warn = warn; Object.defineProperty(globalThis, 'localStorage', was); }
	return warned;
}
// He stays on the bases for the next row: the page takes him off as it dresses the next one.
const readiesFirstSeen = () => withClock(() => {
	const { hitter, page: { dressPlayer, finishPaint, ran, readied, landingRing } } = batter;
	leaveBody();
	withStorage(null, dressPlayer);
	const { group } = ran.at(-1).figure, before = readied.compiled.length + readied.textures.length;
	finishPaint();
	const wanted = [];
	for (const part of [group, landingRing]) part.traverse(({ material }) => [material ?? []].flat().forEach((one) => wanted.push(...Object.values(one).filter((value) => value?.isTexture))));
	const textures = new Set(wanted), missed = [...textures].filter((texture) => !readied.textures.includes(texture)).length, worn = hitter.drawn;
	hitter.wear(null);
	worn.remove();
	return { looked: textures.size, found: [...expected('readied before finishPaint()', before, 0), ...expected('the runner is compiled', readied.compiled.includes(group), true), ...expected('the landing ring is compiled', readied.compiled.includes(landingRing), true),
		...expected('textures of the runner and the ring', textures.size > 1 && textures.has(landingRing.material.map), true), ...expected('textures not readied', missed, 0)] };
});
const PLATE = { hat: 'helmet', catcher: 'off', glove: 'none' };   // whatever his save says
const DRESSED = [
	['no save', null, 'no save', DEFAULT], ['a good save', JSON.stringify(SAVE), 'save', { ...LOOK, ...PLATE }],
	['blocked storage', new Error('The storage is blocked'), 'blocked storage', DEFAULT], ['a bad save', '{', 'bad save', DEFAULT, 1],
];
const pageDresses = () => withClock((turn) => {
	const { hitter, page: { cards, dressPlayer, finishPaint, poseBatter, game, document, made, ran, runners: [onTheBases], asked }, driver: { body, moments, clipText } } = batter, found = [], menIn = () => body.children.filter((child) => child === hitter.drawn?.group || child.children.some(({ isSkinnedMesh }) => isSkinnedMesh)).length;
	leaveBody();
	try {
		for (const [what, text, from, look, warnings = 0] of DRESSED) {
			const before = cards.length;
			const old = hitter.drawn, ranBefore = ran.at(-1)?.figure, said = withStorage(text, dressPlayer), { look: given, paint, driver } = made.at(-1), running = ran.at(-1), says = (wrong) => found.push(...wrong.map((one) => `with ${what}: ${one}`));
			const card = from === 'save' ? [PLAYER.name, String(PLAYER.number)] : [undefined, undefined];
			says(expected('day board updates', JSON.stringify(cards.slice(before)), JSON.stringify([card])));
			says([...unlike(given, look), ...expected('the page says he is from', document.body.dataset.playerFrom, from), ...expected('warnings', said.length, warnings), ...expected('men in the body', menIn(), 1), ...expected('width of the paint', paint.width, .5),
				...expected('the moments', JSON.stringify(driver.moments), JSON.stringify({ load: 81 / 120, contact: 92 / 120 })), ...expected('the clip is the page\'s', driver.clipText === clipText, true)]);
			says([...unlike(running.look, { ...look, bat: 'none' }), ...expected('men on the bases', onTheBases.children.length, 1), ...expected('the last one made is there', onTheBases.children[0] === running.figure.group, true),
				...expected('width of the paint on the bases', running.paint.width, .5)]);
			if (old) says([...unlessThrown('what he wore', 'removed', () => old.group), ...unlessThrown('what he wore on the bases', 'removed', () => ranBefore.group)]);
		}
		const { width, height } = made.at(-1).paint.makeCanvas(8, 4);
		found.push(...expected('a canvas of 8 by 4', `${width} by ${height}`, '8 by 4'), ...expected('its context stays in memory', asked.at(-1)?.willReadFrequently, true));
		const both = [hitter.drawn, ran.at(-1).figure], paintedNow = () => both.map(({ painted }) => painted).join(' and ');
		found.push(...expected('painted when he is dressed', paintedNow(), 'false and false'));
		finishPaint();
		found.push(...expected('painted by finishPaint()', paintedNow(), 'true and true'));
		// In the review he is where the pitch has him, and stays there in the new clothes.
		Object.assign(game, { phase: 'review', pitch: { clock: moments.load + 1, flightMs: 400 } });
		poseBatter(game.pitch.clock);
		const stood = bonesNow();
		withStorage(null, dressPlayer);
		if (bonesNow() !== stood) found.push('dressed in the review, he does not stand where he stood');
		const worn = hitter.drawn, count = made.length;
		for (const phase of ['windup', 'flight', 'play']) { game.phase = phase; found.push(...unlessThrown(`dressed in the ${phase}`, 'between pitches', () => withStorage(null, dressPlayer))); }
		found.push(...expected('figures made during a pitch', made.length - count, 0));
		game.phase = 'ready';
		made.fails = true;
		found.push(...unlessThrown('a figure that cannot be made', 'no figure', () => withStorage(null, dressPlayer)), ...expected('then he keeps what he wore', hitter.drawn === worn && worn.group.parent === body, true));
	} finally {
		made.fails = false;
		Object.assign(game, { phase: 'ready', pitch: null });
		const last = hitter.drawn;
		hitter.wear(null);
		last?.remove();
		ran.at(-1)?.figure.remove();
	}
	return { looked: made.length, found: [...found, ...expected('turns left when he is gone', turn(), 0)] };
});

// ---- C18, drawn: the figure that runs, alone in his group and still, as he is made. He runs toward +z, his left is +x.
const RUNNER_OFF = .01 * MM, SHOE_UP = .15, HALF_BENT = 1e-6;   // meters; radians
const SQUARE = [75, 105], LEANS = [5, 25];   // degrees: about a right angle, and a little ahead
const DEGREES = 180 / Math.PI;
const runner = (look) => withClock(() => built.makeRunnerFigure({ look, paint: PAINT }));   // its paint waits for a turn that never comes
let sixRunners;
const eachRunner = (look) => {
	sixRunners ??= built.PRESETS.map(({ value: name }) => { const figure = runner(frozen(onBases(lookOf({ preset: name })))), [mesh] = figure.group.children; figure.group.updateMatrixWorld(true); return { name, figure, mesh, bones: Object.fromEntries(mesh.skeleton.bones.map((bone) => [bone.name, bone])) }; });
	return { looked: sixRunners.length, found: sixRunners.flatMap((man) => look(man).map((wrong) => `${man.name}: ${wrong}`)) };
};
// All that is drawn of him is his own pieces without a bat, whatever he wore in the field: each triangle once, and none left over.
function runnerDrawn() {
	const looks = [...MEN(), lookOf({ ...LOOK, hat: 'cap', glove: 'none' })].map((look) => frozen(onBases(look)));
	const found = looks.flatMap((look, i) => {
		const { group } = runner(look), [mesh, ...more] = group.children, { pieces } = madeOf(look), all = trianglesOf(pieces), wrong = [];
		for (let n = 0; n < cornersOf(mesh); n += 3) if (!all.get([...mesh.geometry.attributes.position.array.subarray(3 * n, 3 * n + 9)].join())?.pop()) wrong.push('a triangle that is none of his pieces');
		wrong.push(...expected('meshes beside his own', more.length + mesh.children.filter(({ isBone }) => !isBone).length, 0), ...expected('triangles that are not drawn', [...all.values()].flat().length, 0), ...expected('helmets', pieces.filter(({ name }) => name === 'helmet').length, 1));
		return wrong.map((one) => `man ${i + 1}, ${look.preset}: ${one}`);
	});
	return { looked: looks.length, found: [...found, ...unlessThrown('a look with a bat', 'bat', () => runner(lookOf({})))] };
}
// Which shoe a corner is of, second in the list: 'L', 'R' or none.
const shoeAt = (mesh, n) => Object.keys(carriedBy(mesh, n))[0].match(/^(?:ankle|toe)\.([LR])$/) ?? [];
const onTheGround = () => eachRunner(({ mesh }) => {
	const low = { 'L': Infinity, 'R': Infinity }, wrong = [];
	let lowest = Infinity;
	for (let n = 0; n < cornersOf(mesh); n++) {
		const [, y] = drawnAt(mesh, n), [, side] = shoeAt(mesh, n);
		lowest = Math.min(lowest, y);
		if (side) low[side] = Math.min(low[side], y);
	}
	if (!(Math.abs(low.R) < RUNNER_OFF)) wrong.push(`the lowest corner of his right shoe is at ${inMm(low.R)}`);
	if (!(lowest > -RUNNER_OFF)) wrong.push(`he is ${inMm(-lowest)} under the ground`);
	if (!(low.L > SHOE_UP)) wrong.push(`his left shoe is only ${inMm(low.L)} up`);
	return wrong;
});
// The way a joint's own down points now.
const downOf = ({ position, quaternion }) => position.clone().set(0, -1, 0).applyQuaternion(quaternion);
// How far the sleeve's own joint is from pointing half way between chest and arm, in radians, and Infinity when it is not in the shoulder.
function sleeveOff(bones, side) {
	const [arm, cap] = ['shoulder', 'cap'].map((joint) => bones[`${joint}.${side}`]);
	return arm.position.distanceTo(cap.position) > SAME_PLACE ? Infinity : downOf(cap).distanceTo(downOf(bones.chest).add(downOf(arm)).normalize());
}
// How far a joint of an arm is rolled about the arm's own length, seen from the chest, radians, -pi to pi: at rest the arms hang, so it is the part of its turn that is about y.
const rolledBy = ({ chest }, { quaternion }) => { const { y, w } = chest.quaternion.clone().invert().multiply(quaternion); return 2 * Math.atan2(y * Math.sign(w || 1), Math.abs(w)); };
// How far the sleeve's own joint is from being rolled half as far as the arm, in radians; null where the arm is so near half a circle around that no half is meant.
const HALF_CIRCLE_NEAR = 2.9;
function sleeveRollOff(bones, side) {
	const [arm, cap] = ['shoulder', 'cap'].map((joint) => rolledBy(bones, bones[`${joint}.${side}`]));
	return Math.abs(arm) > HALF_CIRCLE_NEAR ? null : Math.abs(cap - arm / 2);
}
const midStride = () => eachRunner(({ name, bones }) => {
	const at = (joint) => bones[joint].position, way = (from, to) => at(to).clone().sub(at(from)), bend = (a, b, c) => way(b, a).angleTo(way(b, c)) * DEGREES, wrong = [];
	const within = (what, value, [low, high]) => { if (!(value >= low && value <= high)) wrong.push(`${what} is ${value.toFixed(2)}, not from ${low} to ${high}`); }, lean = way('pelvis', 'neck');
	within('the bend of his left knee', bend('hip.L', 'knee.L', 'ankle.L'), SQUARE);
	within('the bend of his right knee', bend('hip.R', 'knee.R', 'ankle.R'), [140, 175]);
	for (const side of ['L', 'R']) within(`the bend of elbow.${side}`, bend(`shoulder.${side}`, `elbow.${side}`, `wrist.${side}`), SQUARE);
	within('the lean of his trunk', Math.atan2(lean.z, lean.y) * DEGREES, LEANS);
	for (const [what, z] of Object.entries({ 'left knee': way('hip.L', 'knee.L').z, 'right wrist': way('shoulder.R', 'wrist.R').z, 'right foot': -way('hip.R', 'ankle.R').z, 'left elbow': -way('shoulder.L', 'elbow.L').z })) within(`how far his ${what} is on its side of him`, z, [.1, 1]);
	// Nothing is pulled apart: each joint is as far from the one it hangs from as at rest, and the sleeve's own joint points between chest and arm.
	const { at: rest, parent } = built.makeAssembler()(onBases(lookOf({ preset: name })));
	for (const [joint, from] of Object.entries(parent)) if (from && Math.abs(way(from, joint).length() - farApart(rest[joint], rest[from])) > SAME_PLACE) wrong.push(`${joint} is pulled off ${from}`);
	for (const side of ['L', 'R']) {
		if (!(sleeveOff(bones, side) <= HALF_BENT)) wrong.push(`the sleeve of shoulder.${side} does not turn half as far as his arm`);
		if (downOf(bones[`shoulder.${side}`]).angleTo(way(`shoulder.${side}`, `elbow.${side}`)) > SAME_TURN) wrong.push(`shoulder.${side} does not point at its elbow`);
		for (const digit of ['index', 'middle', 'ring', 'pinky']) {
			const open = farApart(rest[`${digit}3.${side}`], rest[`wrist.${side}`]), now = way(`wrist.${side}`, `${digit}3.${side}`).length(), palm = way(`wrist.${side}`, `${digit}3.${side}`).applyQuaternion(bones[`wrist.${side}`].quaternion.clone().invert()).x * (side === 'L' ? -1 : 1);
			if (now > .8 * open || palm < .02) wrong.push(`${digit}.${side} is not closed`);
		}
	}
	return wrong;
});
const RUNNER_CALLS = Object.fromEntries(['group', 'finishPaint', 'painted', 'remove'].map((name) => [name, CALLS[name]]).concat([['run', (f) => f.run(1)]]));
const runnerRemoved = () => withClock((turn) => {
	const make = () => built.makeRunnerFigure({ look: onBases(lookOf({})), paint: PAINT }), figure = make(), { group } = figure, [mesh] = group.children, found = [], all = PAINTED.length;
	found.push(...expected('his calls', Object.keys(figure).toSorted().join(), Object.keys(RUNNER_CALLS).toSorted().join()), ...expected('painted at first', figure.painted, false), ...expected('canvases painted by finishPaint()', figure.finishPaint(), all), ...expected('by a second one', figure.finishPaint(), 0), ...expected('all painted', figure.painted, true));
	mesh.skeleton.computeBoneTexture();
	const worn = mesh.material.filter((material) => material.map), freed = freedOf([mesh.geometry, mesh.skeleton.boneTexture, mesh.material[0], ...worn, ...worn.map(({ map }) => map)]), count = 3 + 2 * all, stage = mesh.clone().clear().add(group);
	figure.remove();
	found.push(...expected('freed', freed(), `${count} of ${count}`), ...expected('he hangs in', group.parent, null), ...expected('left on the stage', stage.children.length, 0));
	for (const [name, call] of Object.entries(RUNNER_CALLS)) found.push(...unlessThrown(name, 'removed', () => call(figure)));
	const early = make();   // taken down before any of it is painted
	turn();
	early.remove();
	return { looked: Object.keys(RUNNER_CALLS).length, found: [...found, ...expected('turns left when he is gone', turn(), 0)] };
});

// ---- C36: the runner's stride. strideAt() alone, then the figure it moves, then the distance the page gives him.
const BASE = 27.432, NEAR_STRIDE = 4.1;   // from one base to the next, m; the stride he has when no base is near, in lengths of his leg
const { strideAt } = await import(pathToFileURL(join(FOLDER, 'player/src/stride.mjs')).href);   // the module keeps this one to itself
const LEG = frozen({ thigh: .45, shin: .41, foot: { ahead: .13, down: .05 }, ball: .03 }), HOUR = 3600e3;
const FAR = [0, .4, 1.3, 2.9, 27.432, 54.9, 109.7, 1e4], SAME_POSE = 1e-6, JERK = .5;   // meters; degrees, and degrees in a millimeter
const FASTEST = 9, SLIP = 1 * MM, AT_BASE = 2 * MM;   // no stride of a leg like LEG is longer, m; how far a foot that is down may slide, and how high the lower one may be at a base
const longer = ({ thigh, shin, foot, ball }, k) => ({ thigh: k * thigh, shin: k * shin, foot: { ahead: k * foot.ahead, down: k * foot.down }, ball: k * ball });
const anglesIn = ({ turns }) => Object.values(turns).flat();
const apart = (a, b) => Math.max(...anglesIn(a).map((angle, i) => Math.abs(angle - anglesIn(b)[i])));
// The same work an hour later, by every clock a figure could look at.
function anHourLater(work) {
	const { now } = Date, own = performance.now.bind(performance);
	Date.now = () => now() + HOUR;
	performance.now = () => own() + HOUR;
	try { return work(); } finally { Date.now = now; delete performance.now; }
}
// The first distance after which he is as he was at `from`: the length of a stride, with bases `path` meters apart.
function strideOf(leg, from = 0, path) {
	const first = strideAt(from, leg, path);
	let best = null;
	for (let mm = 1000; mm <= FASTEST * 1000; mm++) { const off = apart(strideAt(from + mm * MM, leg, path), first); if (off < JERK) { if (!best || off < best.off) best = { off, long: mm * MM }; } else if (best) break; }
	if (!best) throw new Error(`no stride under ${FASTEST} m`);
	return best.long;
}
function strideNumbers() {
	const found = [], first = FAR.map((meters) => strideAt(meters, LEG)), again = anHourLater(() => FAR.toReversed().map((meters) => strideAt(meters, LEG)).toReversed());
	FAR.forEach((meters, i) => { if (JSON.stringify(first[i]) !== JSON.stringify(again[i])) found.push(`${meters} m gives another pose the second time`); });
	for (const k of [.5, .8, 1.3, 3]) for (const [i, meters] of FAR.entries()) {
		const other = strideAt(k * meters, longer(LEG, k));
		if (apart(other, first[i]) > SAME_POSE || Math.abs(other.hips - k * first[i].hips) > SAME_POSE) found.push(`a leg ${k} times as long is posed otherwise after ${k} times ${meters} m`);
	}
	return { looked: FAR.length, found: [...found, ...unlessThrown('no distance', 'distance', () => strideAt(NaN, LEG)), ...unlessThrown('a leg too short for its foot', 'reach', () => strideAt(0, { ...LEG, foot: { ahead: .9, down: .05 } }))] };
}
function strideRepeats() {
	const found = [], long = strideOf(LEG), STEPS = Math.round(2 * long / MM);
	if (!(long > 2 && long < 5)) found.push(`a stride is ${long} m`);
	let before = strideAt(0, LEG);
	const most = { 'hip.L': [0, 0], 'hip.R': [0, 0] };   // the least angle, and where it is
	for (let n = 1; n <= STEPS; n++) {
		const now = strideAt(n * MM, LEG);
		if (!anglesIn(now).every(Number.isFinite)) found.push(`no number at ${n} mm`);
		if (apart(now, before) > JERK || Math.abs(now.hips - before.hips) > MM) found.push(`he jerks at ${n} mm`);
		for (const [hip, least] of Object.entries(most)) if (now.turns[hip][0] < least[0]) most[hip] = [now.turns[hip][0], n * MM];
		before = now;
	}
	// With a knee farthest ahead the other arm is ahead and the arm of its side is back. Half a stride on, left and right have changed places.
	for (const [knee, side, other] of [['hip.L', 'L', 'R'], ['hip.R', 'R', 'L']]) {
		const { turns } = strideAt(most[knee][1], LEG), half = strideAt(most[knee][1] + long / 2, LEG).turns;
		if (!(turns[knee][0] < -40 && turns[`hip.${other}`][0] > -20)) found.push(`with knee ${side} up, the hips are at ${turns[knee][0]} and ${turns[`hip.${other}`][0]}`);
		if (!(turns[`shoulder.${other}`][0] < -30 && turns[`shoulder.${side}`][0] > 30)) found.push(`with knee ${side} up, the arm of its side is at ${turns[`shoulder.${side}`][0]} and the other at ${turns[`shoulder.${other}`][0]}`);
		for (const joint of ['hip', 'knee', 'ankle', 'toe', 'shoulder', 'elbow']) if (farApart(turns[`${joint}.${side}`], half[`${joint}.${other}`]) > JERK) found.push(`${joint}.${other} does not do after half a stride what ${joint}.${side} did`);
	}
	return { looked: STEPS, found };
}
// From base to base he takes a whole number of steps, two to a stride, and neither one step more nor one less would bring the stride nearer to NEAR_STRIDE.
function strideFits() {
	const found = [], SIZES = [.9, .95, 1, 1.05, 1.1];
	for (const k of SIZES) {
		const leg = longer(LEG, k), steps = 2 * BASE / strideOf(leg, 0, BASE), whole = Math.round(steps), off = (count) => Math.abs(2 * BASE / (count * (leg.thigh + leg.shin)) - NEAR_STRIDE);
		if (Math.abs(steps - whole) > .01) found.push(`a leg ${k} times as long takes ${steps.toFixed(3)} steps from base to base`);
		if (off(whole) > Math.min(off(whole - 1), off(whole + 1))) found.push(`a leg ${k} times as long takes ${whole} steps from base to base, and another number is nearer to its own stride`);
	}
	for (const path of [NaN, 0, -BASE, .5, Infinity]) found.push(...unlessThrown(`bases ${path} m apart`, 'steps', () => strideAt(0, LEG, path)));
	return { looked: SIZES.length, found };
}
// On the figure: where he stands still nothing moves, and over the ground a foot that is down stays where it is.
const runsOnMesh = () => eachRunner(({ figure, bones, mesh }) => {
	const wrong = [], soles = shoesOf(mesh), placesOf = () => JSON.stringify(Object.values(bones).map(({ position, quaternion }) => [...position.toArray(), ...quaternion.toArray()])), at = (meters) => { figure.run(meters); return placesOf(); };
	const first = FAR.map(at);
	anHourLater(() => FAR.toReversed().forEach((meters, i) => { if (at(meters) !== first[FAR.length - 1 - i]) wrong.push(`after ${meters} m he is another way the second time`); }));
	const stopped = at(12.3);
	if (anHourLater(() => Array.from({ length: 5 }, () => at(12.3))).some((now) => now !== stopped)) wrong.push('he moves after he has stopped');
	wrong.push(...overGround({ figure, bones, mesh }, soles));
	asMade({ figure, mesh });
	return wrong;
});
// What is wrong with his feet over 8 m, with bases `path` meters apart: a foot that slides while it is down, or goes under the ground.
function overGround({ figure, bones, mesh }, soles, path) {
	const wrong = [], down = {}, landed = { L: 0, R: 0 };
	for (let meters = 10; meters < 18; meters += .02) {
		figure.run(meters, path);
		mesh.updateMatrixWorld(true);
		for (const [side, corners] of Object.entries(soles)) {
			const low = lowestOf(mesh, corners), z = meters + bones[`toe.${side}`].position.z;
			if (low < -RUNNER_OFF) wrong.push(`shoe ${side} is ${inMm(-low)} under the ground at ${meters.toFixed(2)} m`);
			if (low > MM) { down[side] = null; continue; }
			if (down[side] == null) { down[side] = z; landed[side]++; }
			if (Math.abs(z - down[side]) > SLIP) wrong.push(`shoe ${side} slides ${inMm(Math.abs(z - down[side]))} over the ground at ${meters.toFixed(2)} m`);
		}
	}
	if (!(landed.L >= 2 && landed.R >= 2)) wrong.push(`his feet are put down ${landed.L} and ${landed.R} times in 8 m`);
	return wrong;
}
const lowestOf = (mesh, corners) => Math.min(...corners.map((n) => drawnAt(mesh, n)[1]));
// The rows of C18 look at these men too.
function asMade({ figure, mesh }) {
	figure.run(0);
	mesh.updateMatrixWorld(true);
}
// At every base, home at the end too, he has a foot on the ground, and with the stride that takes his feet slide no more than before.
const downAtBases = () => eachRunner(({ figure, bones, mesh }) => {
	const soles = shoesOf(mesh), wrong = [];
	for (const base of [1, 2, 3, 4]) {
		figure.run(base * BASE, BASE);
		mesh.updateMatrixWorld(true);
		const low = lowestOf(mesh, Object.values(soles).flat());
		if (!(Math.abs(low) <= AT_BASE)) wrong.push(`after ${base} times the way between two bases his lower shoe is ${inMm(low)} up`);
	}
	wrong.push(...overGround({ figure, bones, mesh }, soles, BASE));
	asMade({ figure, mesh });
	return wrong;
});
// The corners of each of his shoes that are lower than `below` at rest, each place once: those under it when that is left out.
function shoesOf(mesh, below = .02) {
	const soles = { L: [], R: [] }, seen = new Set(), { position } = mesh.geometry.attributes;
	for (let n = 0; n < cornersOf(mesh); n++) {
		const [, side] = shoeAt(mesh, n), place = [position.getX(n), position.getY(n), position.getZ(n)].join();
		if (side && position.getY(n) < below &&!seen.has(place)) { seen.add(place); soles[side].push(n); }
	}
	return soles;
}
// The page's own distance, for places on the way around the bases, asked for in no order: only the place counts. And what the page hands him with it.
function pageDistance() {
	const PLAY_FIGURES = join(FOLDER, 'page/main/play-figures.js'), { TL } = loadPage(['tl-physics', 'tl-play'], join(FOLDER, 'index.html')), distanceRun = pageDecl(PLAY_FIGURES, 'distanceRun', { TL });
	const wanted = [0, 3, 27, 27.432, 28, 54, 54.864, 60, 82.296, 90, 109, 0, 40, 3], corner = BASE / Math.SQRT2;
	const spots = [[0, 0], [corner, -corner], [0, -2 * corner], [-corner, -corner], [0, 0]], found = [];
	for (const meters of wanted) {
		const last = Math.min(3, Math.floor(meters / BASE)), share = meters / BASE - last, [x, z] = spots[last].map((v, i) => v + share * (spots[last + 1][i] - v)), got = distanceRun(new TL.Vec3(x, 0, z));
		if (!(Math.abs(got - meters) < MM)) found.push(`${meters} m from home the page says ${got}`);
	}
	const spot = { length: () => 0 }, handed = [];   // a place that is always the same one: he has not moved
	for (const name of ['setY', 'clone', 'sub', 'add']) spot[name] = () => spot;
	pageDecl(PLAY_FIGURES, 'showRunners', { TL, distanceRun, BATTER_AWAY_M: 2, runners: [{ position: spot }], fromTL: () => spot, sendBatter() {}, standAt() {}, onTheBases: { run: (...given) => handed.push(given) } })({ runners: [{ who: 'batter', pos: new TL.Vec3(0, 0, -3), scored: false }] });
	const [[ran, path]] = handed;
	found.push(...expected('runs asked for', handed.length, 1), ...expected('the distance he is given', ran, distanceRun(new TL.Vec3(0, 0, -3))));
	if (!(Math.abs(path - BASE) < MM)) found.push(`the page says one base is ${path} m from the next`);
	return { looked: wanted.length, found };
}

// ---- His pose against the hidden skeleton's, over every frame of the swing: one walk for each man, and a row for each thing that is looked at.
const STANDING = 10 * MM;   // the clip has a foot planted while its toe joint is no higher than this over where it stands at first
const LEAST_PLANTED = 20;   // frames: the clip has 41 for his left foot and 106 for his right one
// The joints of a limb, the hidden ones and his, and which way its middle one points by nature: a knee ahead, an elbow back.
const LIMBS = { elbow: { hidden: ['Arm', 'ForeArm', 'Hand'], own: ['shoulder', 'elbow', 'wrist'], points: -1 }, knee: { hidden: ['UpLeg', 'Leg', 'Foot'], own: ['hip', 'knee', 'ankle'], points: 1 } };
// How many degrees the middle joint of his limb, seen along the limb, is from the side where the hidden one has its own. Toward `nature`, the way such a joint points, it may be
// off: a limb that is nearly straight has hardly a side, and he bends it that way. So this gives only what is away from there, or more than a right angle.
function offSide(own, hidden, nature) {
	const line = own[2].clone().sub(own[0]).normalize(), across = (way) => way.clone().addScaledVector(line, -way.dot(line)), over = (a, b) => a.clone().cross(b).dot(line);
	const [mine, wanted] = [own, hidden].map(([root, middle, end]) => { const along = end.clone().sub(root).normalize(), out = middle.clone().sub(root); return across(out.addScaledVector(along, -out.dot(along))); });
	const angle = mine.angleTo(wanted) * DEGREES;
	return angle > 90 || over(wanted, mine) * over(wanted, across(nature)) < 0 ? angle : 0;
}
// The elbow of the top hand leaves the hidden one's side while that hand is across his chest, where the hidden arm would lie inside the drawn chest. How many degrees around from straight
// ahead of his chest the hand is where it starts to leave and where it is all the way, and how far over straight ahead of the line from shoulder to wrist it is then.
const TOP_ARM = 'R', LEAVES = [38, 58], OVER = 30;
// How many degrees around from straight ahead of his chest, turned as `chest`, a way points.
const aroundChest = (way, chest) => { const { x, z } = way.clone().applyQuaternion(chest.clone().invert()); return Math.atan2(x, z) * DEGREES; };
// How many degrees that elbow is off its way: from the hidden one's side to the place ahead of the chest while the hand is on its way, and off that place after it. null before.
function offAhead(own, hidden, chest) {
	const line = own[2].clone().sub(own[0]).normalize(), around = aroundChest(line, chest);
	if (around <= LEAVES[0]) return null;
	const across = (way) => way.clone().addScaledVector(line, -way.dot(line)).normalize(), out = ([root, middle, end]) => { const along = end.clone().sub(root).normalize(), way = middle.clone().sub(root); return across(way.addScaledVector(along, -way.dot(along))); };
	const ahead = across(line.clone().set(0, 0, 1).applyQuaternion(chest)), place = ahead.clone().applyAxisAngle(line, -OVER / DEGREES), [mine, from] = [own, hidden].map(out);
	return around >= LEAVES[1] ? mine.angleTo(place) * DEGREES : (from.angleTo(mine) + mine.angleTo(place) - from.angleTo(place)) * DEGREES;
}
function swungBy({ mesh, bones, at }) {
	const { THREE: { Quaternion, Vector3 }, clipReader, hiddenRest, driver: { body } } = batter, read = clipReader(body), joints = Object.fromEntries(bones.map((bone) => [bone.name, bone])), shoes = shoesOf(mesh, Infinity);
	const most = { across: 0, planted: { L: 0, R: 0 }, under: [0], floats: [0], head: [0], elbow: [0], ahead: [0], knee: [0], sleeve: [0], roll: [0], rolls: 0 }, note = (what, off, t, side) => { if (!Number.isNaN(most[what][0]) && !(off <= most[what][0])) most[what] = [off, t, side]; };   // what is no number stays, and no limit lets it pass
	let first;
	for (const t of FRAMES()) {
		at(t);
		body.updateMatrixWorld(true);
		const clip = read(), since = (bone) => new Quaternion(...clip[bone].turn).multiply(new Quaternion(...hiddenRest[bone].turn).invert()).normalize();   // how the hidden bone is turned from its rest, in which he looks ahead as the drawn man does in his own
		first ??= clip;
		note('head', joints.head.quaternion.angleTo(since('Head')) * DEGREES, t);
		for (const [side, long] of [['L', 'Left'], ['R', 'Right']]) {
			const low = lowestOf(mesh, shoes[side]), toe = `${long}ToeBase`;
			note('under', -low, t, side);
			if (clip[toe].at[1] - first[toe].at[1] <= STANDING) { most.planted[side]++; note('floats', low, t, side); }
			for (const [middle, { hidden, own, points }] of Object.entries(LIMBS)) {
				const his = own.map((joint) => joints[`${joint}.${side}`].position), its = hidden.map((bone) => new Vector3(...clip[long + bone].at)), ahead = middle === 'elbow' && side === TOP_ARM ? offAhead(his, its, joints.chest.quaternion) : null;
				if (ahead === null) note(middle, offSide(his, its, new Vector3(0, 0, points).applyQuaternion(since(long + hidden[0]))), t, side);
				else { note('ahead', ahead, t, side); most.across++; }
			}
			note('sleeve', sleeveOff(joints, side), t, side);
			const rolled = sleeveRollOff(joints, side);
			if (rolled !== null) { note('roll', rolled, t, side); most.rolls++; }
		}
	}
	return most;
}
let swung;
const swungRow = (wrongIn) => () => { swung ??= new Map(SIX().map((man) => [man.name, swungBy(man)])); return eachMan(({ name }) => wrongIn(swung.get(name))); };
const atMost = (what, limit, says) => swungRow(({ [what]: [off, t, side] }) => (off <= limit ? [] : [`${says(off, side)} at ${t.toFixed(2)} s`]));
// Over the ground he is within a thousandth of RUNNER_OFF. A sole that is not raised is 14.7 mm under it or more, and a planted one that is not lowered 4.6 over it, on every man.
const solesOver = atMost('under', RUNNER_OFF, (off, side) => `shoe ${side} is ${inMm(off)} under the ground`);
const plantedDown = swungRow(({ planted, floats: [off, t, side] }) => [...Object.entries(planted).filter(([, frames]) => frames < LEAST_PLANTED).map(([foot, frames]) => `foot ${foot} is planted in only ${frames} frames of the clip`), ...(off <= RUNNER_OFF ? [] : [`the planted shoe ${side} is ${inMm(off)} over the ground at ${t.toFixed(2)} s`])]);
// Degrees. The head is within .013 of the hidden one's turn, and 61.7 off or more when it turns with the hips. An elbow is at most .38 off its side and a knee .002; bent the other way
// where they are nearly straight, an elbow is 39.6 off or more and a knee 17.3. All on every man.
const HEAD_OFF = 1, ELBOW_OFF = 5, KNEE_OFF = 2;
const headFollows = atMost('head', HEAD_OFF, (off) => `his head is turned ${off.toFixed(1)} degrees from the hidden one`);
const bendsAlike = (joint, limit) => atMost(joint, limit, (off, side) => `${joint}.${side} is ${off.toFixed(1)} degrees off the side of the hidden one`);
// The toe of a shoe is a piece of its own that lies on the rest of the shoe. Where it bends up, its rim over the toe joint goes back into the rest; where the rim comes ahead of its
// place there, or goes aside, the shoe is open. The drawn corners of that rim, as [corner, its place on the foot at rest].
function rimOf(mesh, side) {
	const { attributes: { position } } = mesh.geometry, { bones, boneInverses } = mesh.skeleton, on = { ankle: new Map(), toe: new Map() }, placeFrom = (joint, n) => mesh.position.clone().fromBufferAttribute(position, n).applyMatrix4(boneInverses[bones.findIndex(({ name }) => name === `${joint}.${side}`)]);
	for (let n = 0; n < cornersOf(mesh); n++) for (const joint of Object.keys(on)) if (`${joint}.${side}` in carriedBy(mesh, n)) on[joint].set([position.getX(n), position.getY(n), position.getZ(n)].map((v) => v.toFixed(6)).join(), n);
	return [...on.toe].filter(([place, n]) => on.ankle.has(place) && placeFrom('toe', n).y > MM).map(([, n]) => [n, placeFrom('ankle', n)]);
}
// How open each shoe is at most in the swing and on the way back from its end, and how far the rim of each goes back into the rest, in meters.
function toesOf(man) {
	const { mesh, bones, at, figure } = man, { driver: { body, duration } } = batter, most = { open: [0], back: { L: 0, R: 0 }, corners: Infinity };
	const shoes = ['L', 'R'].map((side) => ({ side, rim: rimOf(mesh, side), foot: bones.find(({ name }) => name === `ankle.${side}`) }));
	const look = (when) => {
		body.updateMatrixWorld(true);
		for (const { side, rim, foot } of shoes) for (const [n, rest] of rim) {
			const off = foot.worldToLocal(rest.clone().fromArray(drawnAt(mesh, n))).sub(rest), open = Math.hypot(off.x, Math.max(0, off.z));
			if (!(open <= most.open[0])) most.open = [open, side, when];
			most.back[side] = Math.max(most.back[side], -off.z);
		}
	};
	for (const { rim } of shoes) most.corners = Math.min(most.corners, rim.length);
	for (const t of FRAMES()) { at(t); look(`at ${t.toFixed(2)} s`); }
	easeBack(man, duration, figure.liftAt(duration), (i) => look(`${(i / HZ).toFixed(2)} s on the way back`));
	return most;
}
// On every man, in millimeters: closed, a rim is open by less than .001, and by 32 or more where the toe turns as the hidden one's does. His rear toe goes 17 back or more, a stiff one not at all.
const TOE_OPEN = .5 * MM, TOE_BACK = 10 * MM, LEAST_RIM = 5;   // LEAST_RIM: corners
let toes;
const toesRow = (wrongIn) => () => { toes ??= new Map(SIX().map((man) => [man.name, toesOf(man)])); return eachMan(({ name }) => wrongIn(toes.get(name))); };
const shoesClosed = toesRow(({ open: [off, side, when], corners }) => [...(corners < LEAST_RIM ? [`only ${corners} corners of a toe lie on the rest of its shoe`] : []), ...(off <= TOE_OPEN ? [] : [`shoe ${side} is open by ${inMm(off)} across the toes ${when}`])]);
const toeRolls = toesRow(({ back: { R: far } }) => (far >= TOE_BACK ? [] : [`the toe of his rear shoe bends up by only ${inMm(far)}`]));

const LEAST_ACROSS = 20, LEAST_ROLLS = 100;   // frames; looks at an arm: the swing gives 306, less those near half a circle
const elbowAhead = swungRow(({ across, ahead: [off, t] }) => [...(across < LEAST_ACROSS ? [`his top hand is across his chest in only ${across} frames`] : []), ...(off <= ELBOW_OFF ? [] : [`elbow.${TOP_ARM} is ${off.toFixed(1)} degrees off its way to the front of his chest at ${t.toFixed(2)} s`])]);
// At most 1e-15 radians off in the swing, 1.4 or more on every man where the sleeve is rolled as far as the arm, and 2.8 where it goes the other way around.
const sleevesHalfRolled = swungRow(({ roll: [off, t, side], rolls }) => [...(rolls < LEAST_ROLLS ? [`his arms are less than half a circle around in only ${rolls} looks`] : []), ...(off <= HALF_BENT ? [] : [`the sleeve of shoulder.${side} is not rolled half as far as his arm: it is ${off.toFixed(3)} radians off at ${t.toFixed(2)} s`])]);
// At most 2e-7 off in the swing, and .73 or more on every man where the sleeve's joint turns as far as the arm.
const sleevesHalfBent = atMost('sleeve', HALF_BENT, (off, side) => `the sleeve of shoulder.${side} does not turn half as far as his arm: it is ${off.toFixed(3)} radians off`);

// ---- How far he goes from one frame to the next. A fast step is no jump while a step beside it is as long: a place jumps by what its step is longer than both. In the swing the hidden
// skeleton makes such steps of its own, up to .85 s, so there his arm is looked at only while his top hand is across his chest, and his shoes against the longest step of its feet.
const TOP_ARM_PART = new RegExp(`^(shoulder|elbow|cap|cuff)\\.${TOP_ARM}$`), HIDDEN_FEET = ['Foot', 'ToeBase'].flatMap((bone) => [`Left${bone}`, `Right${bone}`]);
const CUTS_A_SECOND = 240, SKIN_EACH = 4;   // the elbow is looked at for a cut at every 1/240 s, his drawn corners for every fourth of those
// The hidden elbow is pulled in to the hip at 1.025 s. Cut between these moments, in seconds, the skin at his elbow jumps by up to 110 mm, and by up to 124 before that arm was ever swung ahead
// of his chest: known, and not looked at here. The elbow itself is.
const PULLED_IN = [1.02, 1.08];
const stepsOf = (frames) => frames.slice(1).map((now, f) => now.map((place, i) => farApart(place, frames[f][i])));
const worse = (value, most) => !Number.isNaN(most) && !(value <= most);   // what is no number stays, and no limit lets it pass
// The longest jump in these frames, and the frame it ends in.
function jumpIn(frames) {
	const steps = stepsOf(frames);
	let most = [0, 0];
	steps.forEach((step, f) => step.forEach((far, i) => { const jump = far - Math.max(steps[f - 1]?.[i] ?? 0, steps[f + 1]?.[i] ?? 0); if (worse(jump, most[0])) most = [jump, f + 1]; }));
	return most;
}
function steppedBy(man) {
	const { mesh, bones, at, figure } = man, { clipReader, driver: { body, duration, moments: { contact } } } = batter, read = clipReader(body), joints = Object.fromEntries(bones.map((bone) => [bone.name, bone]));
	const arm = Array.from({ length: cornersOf(mesh) }, (_, n) => n).filter((n) => Object.keys(carriedBy(mesh, n)).some((joint) => TOP_ARM_PART.test(joint))), shoes = Object.values(shoesOf(mesh, Infinity)).flat();
	const placesOf = (corners) => corners.map((n) => drawnAt(mesh, n)), most = { elbow: [0], armSwung: [0], armBack: [0], shoesSwung: [0], shoesBack: [0], corners: Math.min(arm.length, shoes.length) };
	const note = (what, off, when) => { if (worse(off, most[what][0])) most[what] = [off, when]; };
	const swing = FRAMES().map((t) => {
		at(t);
		body.updateMatrixWorld(true);
		const clip = read(), line = joints[`wrist.${TOP_ARM}`].position.clone().sub(joints[`shoulder.${TOP_ARM}`].position);
		return { t, across: aroundChest(line, joints.chest.quaternion) > LEAVES[0], arm: placesOf(arm), shoes: placesOf(shoes), feet: HIDDEN_FEET.map((bone) => clip[bone].at) };
	});
	const across = swing.slice(swing.findLastIndex((frame) => !frame.across) + 1), [armJump, armFrame] = jumpIn(across.map((frame) => frame.arm));
	most.across = across.length;
	note('armSwung', armJump, `at ${across[armFrame]?.t.toFixed(3)} s`);
	const [own, hidden] = ['shoes', 'feet'].map((what) => stepsOf(swing.map((frame) => frame[what])).map((step) => Math.max(...step)));
	own.forEach((step, f) => note('shoesSwung', step - hidden[f], `at ${swing[f + 1].t.toFixed(3)} s`));
	const cuts = Array.from({ length: Math.floor((duration - contact) * CUTS_A_SECOND) + 1 }, (_, i) => contact + i / CUTS_A_SECOND);
	cuts.forEach((cut, c) => {
		const skin = c % SKIN_EACH === 0, elbows = [], arms = [], feet = [], after = (what, frames) => { const [jump, frame] = jumpIn(frames); note(what, jump, `${(frame / HZ).toFixed(3)} s after a cut at ${cut.toFixed(3)} s`); };
		easeBack(man, cut, figure.liftAt(cut), () => {
			elbows.push([joints[`elbow.${TOP_ARM}`].position.toArray()]);
			if (!skin) return;
			body.updateMatrixWorld(true);
			arms.push(placesOf(arm));
			feet.push(placesOf(shoes));
		});
		after('elbow', elbows);
		if (skin && !(cut > PULLED_IN[0] && cut < PULLED_IN[1])) after('armBack', arms);
		if (skin) after('shoesBack', feet);
	});
	return most;
}
let stepped;
const steppedRow = (limits) => () => { stepped ??= new Map(SIX().map((man) => [man.name, steppedBy(man)])); return eachMan(({ name }) => {
	const most = stepped.get(name), few = most.corners < LEAST_CORNERS || most.across < LEAST_ACROSS ? [`only ${most.corners} corners in ${most.across} frames were looked at`] : [];
	return [...few, ...Object.entries(limits).filter(([what, [limit]]) => !(most[what][0] <= limit)).map(([what, [, says]]) => `${says} ${inMm(most[what][0])} ${most[what][1]}`)];
}); };
// The largest jump on the page as it is, over the six men, and the smallest a wrong version makes on any of them, in millimeters. The elbow: 18.1, on the tall man; 170 where it goes the
// shorter way around. The arm in the swing: 7.7; 39 where the elbow swings all at once, 52 where the forearm keeps the hidden one's roll. On the way back: 15.8, on the short man; on the worst
// man 42 where the upper arm rolls the shorter way, 112 where the forearm does. Shoes in the swing: 17.1; 55 where the toe's turn has the wrong sign. On the way back: .7; 5.0 where the foot leaves the ground too soon.
const LEAST_CORNERS = 100, ELBOW_JUMP = 40 * MM, ARM_JUMP = 20 * MM, ARM_JUMP_BACK = 25 * MM, SHOE_AHEAD = 25 * MM, SHOE_JUMP = 2 * MM;
const elbowSteps = steppedRow({ elbow: [ELBOW_JUMP, 'his right elbow jumps'] });
const armSteps = steppedRow({ armSwung: [ARM_JUMP, 'in the swing a corner of his right arm jumps'], armBack: [ARM_JUMP_BACK, 'on the way back a corner of his right arm jumps'] });
const shoeSteps = steppedRow({ shoesSwung: [SHOE_AHEAD, 'in the swing a corner of a shoe steps farther than the hidden feet, by'], shoesBack: [SHOE_JUMP, 'on the way back a corner of a shoe jumps'] });

// Between two joints a piece bends softly only where its corners go partly with the one and partly with the other. How many of them each piece has at least, of every
// triangle's three: the six men have 96 in the belly, 196 to 228 in the seat and 60 to 198 in a sleeve, and none where each corner goes wholly with one joint.
const SHARED_CORNERS = { 'abdomen cloth': 80, 'pelvis ivory': 160, 'upper_arm.L cloth': 50, 'upper_arm.R cloth': 50 };
const bendsSoftly = () => eachMan(({ look, mesh }) => {
	const shared = Object.fromEntries(Object.keys(SHARED_CORNERS).map((surface) => [surface, 0]));
	for (const { n, name, color } of namedTriangles(mesh, madeOf(look).pieces)) if (`${name} ${color}` in shared) shared[`${name} ${color}`] += [n, n + 1, n + 2].filter((k) => Object.values(carriedBy(mesh, k)).some((share) => share > SAME_SHARE && share < 1 - SAME_SHARE)).length;
	return Object.entries(shared).filter(([surface, count]) => count < SHARED_CORNERS[surface]).map(([surface, count]) => `${count} corners of ${surface} are shared by two joints, not ${SHARED_CORNERS[surface]} or more`);
});

const ROWS = [
	['C23 one file of each name', fileNames],
	['C23 no list written down twice', lists],
	['C23 one place for each choice', choices],
	['C23 the numbers of a body only in body.mjs', bodyNumbers],
	['C23 a paint map is as large as the piece says', mapSizes],
	['C23 the fingers of a batting glove lie where the painter draws them', fingerLanes],
	['C23 no color written down twice', colors],
	['C23 no name of a person: every word with a capital is a known word', capitals],
	['C23 no name of a person in what a file, a piece or a choice is called', names],
	['C23 no word for a family', family],
	['the slider table was measured on the pieces as they are', sliderTable],
];
const MODULE_ROWS = [
	['C10 the active player of a good save is worn', goodSave],
	['C11 with no save the default player plays, and no warning', noSave],
	['C12 with a bad save the default player plays, and one warning says why', badSaves],
	['C13 of an odd look only the odd part falls back, and one warning names it', oddLooks],
	['C13 a size exactly at an end of its slider is kept with no warning, and one step past it is not', sliderEnds],
	['C14 with blocked storage the default player plays', blocked],
	['C15 the save is only read, never written', neverWrites],
	['C16 at the plate: a helmet, his bat, nothing from the field', plateClothes],
	['C17 at the plate: no bat becomes the normal one in his colors, bare hands stay bare', emptyHands],
	['C18 on the bases: the same clothes, no bat', runnerClothes],
	['C18 what is drawn of the runner is his helmet and his own pieces, and no bat', runnerDrawn],
	['C18 the runner has one shoe on the ground, the other well over it, on every body', onTheGround],
	['C18 the runner is in the middle of a stride, and nothing of him is pulled apart', midStride],
	['C18 the runner is painted at once when asked, frees all he had, and then throws on every call', runnerRemoved],
	['C36 the stride goes by the distance alone, for any distance and length of leg', strideNumbers],
	['C36 the stride repeats without a jerk, left and right in turn, each arm with the other side\'s leg', strideRepeats],
	['C36 the runner stays as he is where he stops, and his feet neither slide nor sink in, on every body', runsOnMesh],
	['C36 from base to base he takes a whole number of steps, his stride as near to its own length as that allows', strideFits],
	['C36 at every base he has a foot on the ground, and on the way there his feet do not slide, on every body', downAtBases],
	['C36 the page tells him how far he has run by where he is on the bases, and how far apart they are', pageDistance],
	['C19 the drawn bat is as long on every body', batLength],
	['C38 every corner is carried by the joint of its own piece, and lies on it at rest', ownJoints],
	['C38 every corner goes where its joints go', followsJoints],
	['C38 the plain colors, the painted parts, and what has no home', dressedMesh],
	['C39 the paint is done a canvas a turn, and finishing leaves nothing waiting', finishing],
	['C39 the canvases are as wide as was asked', canvasWidths],
	['C39 removing frees every canvas', freeing],
	['C39 shown again, only what changed is painted', paintAgain],
	['C39 another glove design and another wood of the bat are painted another way', paintChosen],
	['C39 a canvas that throws is told, and keeps no other waiting', brokenCanvas],
];
const SWING_ROWS = [
	['C10 every choice of his saved face is among the pieces drawn, and his nose is in his head', savedFace],
	['C10 his helmet, hair, brows, eyes and skin have the saved colors', savedColors],
	['C10 a larger saved waist, arm or thigh is drawn wider', savedSizes],
	['C16 the batter is drawn with none of the catcher\'s gear', noCatcher],
	['C16 the bat drawn is the saved one, a torpedo or a normal one', savedBat],
	['C19 the drawn bat is as long in the hands of every man', lengthInHands],
	['C20 only his arms move to bring the bat to the ball, and his palms stay on it', onlyArmsLift],
	['C21 his hands are moved from the load on, wholly at contact, and no more at the end', liftComesAndGoes],
	['C26 dressed anew, he frees the first figure, which then throws on every call', dressedTwice],
	['C28 easing back from anywhere in the swing, his hands do not jump', easesBack],
	['C28 his right elbow does not jump when the next pitch cuts his swing short, at any moment, on every body', elbowSteps],
	['C34 his gloved hands are closed on the handle and do not sink in', closedHands(SIX, THUMB_OPEN)],
	['C41 his bare hands are closed on the handle and do not sink in, with no room for leather', closedHands(BARE, BARE_THUMB_OPEN)],
	['no corner of his shoes is under the ground in the swing, on every body', solesOver],
	['while the clip has a foot planted his shoe is on the ground, on every body', plantedDown],
	['his shoes stay closed across the toes through the swing and on the way back, on every body', shoesClosed],
	['C46 no corner of a shoe jumps from one frame to the next, in the swing or on the way back, on every body', shoeSteps],
	['the toe of his rear shoe bends up as he rolls over it, on every body', toeRolls],
	['his head turns as the hidden skeleton\'s does through the swing, on every body', headFollows],
	['each elbow is on the side of the hidden one while no hand is across his chest, on every body', bendsAlike('elbow', ELBOW_OFF)],
	['the elbow of the top hand goes ahead of his chest while that hand is across it, on every body', elbowAhead],
	['C45 no corner of his right arm jumps from one frame to the next, in the swing or on the way back, on every body', armSteps],
	['each knee is on the side of the hidden one through the swing, on every body', bendsAlike('knee', KNEE_OFF)],
	['the sleeve turns half as far as his arm through the swing, on every body', sleevesHalfBent],
	['C47 the sleeve is rolled half as far as his arm through the swing, on every body', sleevesHalfRolled],
	['belly, sleeves and seat bend softly: many of their corners are shared by two joints, on every body', bendsSoftly],
	['the cuffs of his gloves stay around his forearms through the swing, on every body', cuffsStay],
	['the neck stays under the head through the swing and the stride, on every body, thick or thin', neckGoesWith('head')],
	['the neck stays in the collar through the swing and the stride, on every body, thick or thin', neckGoesWith('chest')],
	['the neck is not wrung thin when he turns his head', neckKeepsWidth],
	['the neck has no sharp folds when he turns his head', neckIsSmooth],
	['C37 the hidden skeleton is read where it stands, at its size', readsClip],
	['C37 the drawn bat meets the ball where the hidden one does, wherever he stands', drawnThere],
	['the figure that swings tells what a ray hits and where his shoes are, and throws on what it cannot do', otherCalls],
	['the page\'s pose() shows what he wears last, with the lift eased as the bones are', poseShows],
	['through a swing of the page\'s own he holds the drawn bat along the hidden one, and goes back without a jump', wornSwing],
	['the shadows of his shoes do not flip in a swing or on the way back, and point as the shoes do', shadowTurns],
	['T7 finishPaint() compiles the runner and the landing ring and readies each of their textures', readiesFirstSeen],
	['C14 the page dresses him from any save or none, frees what he wore, and never during a pitch', pageDresses],
];
// ---- The screen where he is made (player/src/screen): its boxes, its gear lines and lost graphics, over stand-ins for the browser ----
// Each row holds for the screen's files as they are, and fails with every wrong version of them.
const screenFile = (name) => `player/src/screen/${name}.mjs`;
// The files of the screen as one script, `edits` made in them. What they import is `given`, and their exports are plain names there.
function screenCode(names, edits, given, exported) {
	const text = editedCode(FOLDER, names.map(screenFile), edits.map(([name, ...edit]) => [screenFile(name), ...edit])).replace(/^import .*$/gm, '').replace(/^export /gm, '');
	return new Function(...Object.keys(given), `${text}\nreturn { ${exported} };`)(...Object.values(given));
}

// Elements that hear, open and shut as a dialog does: the close event comes a moment later, when settle() lets it.
function standInElements() {
	const later = [];
	function element() {
		const heard = {}, parts = new Map();
		const one = {
			open: false, value: '', textContent: '', offsetWidth: 200, selectionStart: 0, style: { setProperty() {} },
			addEventListener: (type, hear) => (heard[type] ??= []).push(hear),
			fire(type, more = {}) { const event = { target: one, prevented: false, preventDefault() { this.prevented = true; }, ...more }; heard[type]?.forEach((hear) => hear(event)); return event; },
			querySelector(selector) { if (!parts.has(selector)) parts.set(selector, element()); return parts.get(selector); },
			getBoundingClientRect: () => ({ left: 100, right: 300, top: 100, bottom: 200, width: 200, height: 100 }),
			showModal() { one.open = true; },
			close() { if (one.open) { one.open = false; later.push(() => one.fire('close')); } },
			focus() {}, select() {}, setSelectionRange() {},
		};
		return one;
	}
	return { element, settle() { while (later.length) later.shift()(); } };
}

// The three boxes as main.mjs sets them up, with the page's step() and back() noted in `asked`.
function boxScreen(edits) {
	const { element, settle } = standInElements(), asked = [], handed = [], said = [], clipboard = {};
	const given = {
		...Object.fromEntries(['NAME_LIMIT', 'charactersOf', 'clamp', 'cutName', 'digitsOf', 'fromText'].map((name) => [name, built[name]])),
		navigator: { clipboard: { writeText: (words) => new Promise((yes, no) => Object.assign(clipboard, { words, yes, no })) } },
		innerWidth: 411, innerHeight: 741, addEventListener() {}, console: { warn() {} },
	};
	const made = screenCode(['boxes', 'numbers-box', 'more', 'name-box'], edits, given, 'makeBoxes, makeNumbersBox, makeMore, makeNameBox');
	const boxes = made.makeBoxes({ step: (box) => asked.push(box), back: () => asked.push('back') });
	const dialogs = { name: element(), more: element(), numbers: element() }, opener = element();
	opener.parentElement = element();
	const numbers = made.makeNumbersBox(dialogs.numbers, boxes, { say: (words) => said.push(words), use() {} });
	made.makeMore(dialogs.more, opener, boxes, { copy: () => numbers.copy('his numbers'), paste: numbers.paste });
	const name = made.makeNameBox(dialogs.name, boxes, { who: () => ({ name: 'Rookie', number: '1' }), done: (typed) => handed.push(`${typed.name} ${typed.number}`) });
	const press = (box, id) => dialogs[box].querySelector(`#${id}`).onclick();
	return { boxes, dialogs, asked, handed, said, clipboard, settle, press, open: { name: name.open, more: opener.onclick, numbers: numbers.paste } };
}

const OUT = {
	'its button': { name: (screen) => screen.press('name', 'name-done'), numbers: (screen) => screen.press('numbers', 'numbers-close') },
	'a tap outside': (screen, box) => { screen.dialogs[box].fire('pointerdown', { clientX: 5, clientY: 5 }); screen.dialogs[box].fire('click', { clientX: 5, clientY: 5 }); },
	'the phone\'s Back or Escape': (screen, box) => { if (!screen.dialogs[box].fire('cancel').prevented) screen.dialogs[box].close(); },
	'the browser shutting it': (screen, box) => screen.dialogs[box].close(),
};
const shut = (screen, box) => `${screen.asked.join() || 'nothing asked'}, ${screen.dialogs[box].open ? 'open' : 'shut'}`;
function waysOut(edits) {
	const got = {};
	for (const box of ['name', 'more', 'numbers']) {
		for (const [way, how] of Object.entries(OUT)) {
			const act = typeof how === 'function' ? how : how[box];
			if (!act) continue;   // More has no button of its own to leave by
			const screen = boxScreen(edits);
			screen.open[box]();
			screen.settle();
			screen.asked.length = 0;
			act(screen, box);
			screen.settle();
			const first = shut(screen, box);
			screen.boxes.show(null);
			screen.settle();
			got[`${box}, ${way}`] = `${first}; then ${shut(screen, box)}`;
		}
		const screen = boxScreen(edits);
		screen.open[box]();
		got[`${box}, the step`] = screen.asked.join();
		screen.asked.length = 0;
		screen.dialogs[box].fire('pointerdown', { clientX: 150, clientY: 150 });
		screen.dialogs[box].fire('click', { clientX: 150, clientY: 150 });
		got[`${box}, a tap inside`] = shut(screen, box);
		OUT['the phone\'s Back or Escape'](screen, box);
		OUT['the phone\'s Back or Escape'](screen, box);
		got[`${box}, twice`] = shut(screen, box);
	}
	return got;
}
const WAITS = 'back, open; then back, shut';
const WAYS_OUT = {
	...Object.fromEntries(['name', 'more', 'numbers'].flatMap((box) => [
		...Object.keys(OUT).filter((way) => way !== 'the browser shutting it' && (way !== 'its button' || box !== 'more')).map((way) => [`${box}, ${way}`, WAITS]),
		[`${box}, the browser shutting it`, 'back, shut; then back, shut'],
		[`${box}, the step`, box], [`${box}, a tap inside`, 'nothing asked, open'], [`${box}, twice`, 'back, open'],
	])),
};

const answered = () => new Promise((done) => setImmediate(done));
async function moreGoesOn(edits) {
	const got = {}, state = (screen) => `${screen.asked.join()} | ${['more', 'numbers'].filter((box) => screen.dialogs[box].open).join('+') || 'none'} open`;
	const inMore = (id) => { const screen = boxScreen(edits); screen.open.more(); screen.press('more', id); screen.settle(); return screen; };
	const paste = inMore('paste');
	got.paste = state(paste);
	paste.dialogs.numbers.querySelector('#numbers-text').value = built.toText(built.DEFAULT_LOOK);
	paste.press('numbers', 'numbers-use');
	got['then used'] = state(paste);
	const copy = inMore('copy');
	got['copy, not answered yet'] = state(copy);
	copy.clipboard.yes();
	await answered();
	copy.settle();
	got['copy, taken'] = `${state(copy)} | ${copy.clipboard.words} | ${copy.said.join()}`;
	const refused = inMore('copy');
	refused.clipboard.no(new Error('refused'));
	await answered();
	refused.settle();
	got['copy, refused'] = `${state(refused)} | ${refused.dialogs.numbers.querySelector('#numbers-text').value} | ${refused.said.length} said`;
	return got;
}

// What is in the two fields after each thing done in the name box, and what it hands on.
function nameBox(edits) {
	const screen = boxScreen(edits), dialog = screen.dialogs.name, [name, number, count] = ['name-text', 'name-number', 'name-count'].map((id) => dialog.querySelector(`#${id}`));
	const type = (field, value, more) => { field.value = value; field.fire('input', more); };
	const fields = () => `${name.value} / ${number.value} / ${count.textContent}`, got = {};
	screen.open.name();
	got.opened = fields();
	type(name, 'abcdefghijklm');
	type(number, '12a3');
	got['13 letters and 3 digits'] = fields();
	type(name, 'abcdefghijklm', { isComposing: true });
	got.composing = fields();
	name.fire('compositionend');
	got['composed'] = fields();
	name.fire('keydown', { key: 'Enter', isComposing: true });
	got['Enter while composing'] = `${screen.handed.length} handed`;
	screen.asked.length = 0;
	name.fire('keydown', { key: 'Enter' });
	got.Enter = `${screen.handed.join()} | ${screen.asked.join()}`;
	const again = () => { screen.boxes.show(null); screen.settle(); screen.open.name(); screen.asked.length = 0; screen.handed.length = 0; };
	again();
	type(name, 'Ace');
	type(number, '');
	screen.press('name', 'name-done');
	got.Done = `${screen.handed.join()} | ${screen.asked.join()}`;
	again();
	type(name, 'Bo');
	OUT['the phone\'s Back or Escape'](screen, 'name');
	again();
	got['after another way out'] = `${fields()} | ${screen.handed.length} handed`;
	return got;
}

// The words the Gear tab shows in each of its groups for a man with the bat `bat`, each as the first thing in its group.
function gearLines(edits) {
	const el = (tag, { data = {}, ...own } = {}, ...inside) => ({ tag, dataset: { ...data }, hidden: false, ...own, inside });
	const inert = () => ({ element: el('div'), buttons: [], show() {}, open() {} });
	const given = {
		...Object.fromEntries(['CHOICES', 'GEAR_ITEMS', 'GEAR_KINDS', 'chosen'].map((name) => [name, built[name]])),
		inUse: () => true, lookOf: () => undefined, el, stripes: () => el('span'), press() {}, choiceRow: inert, foldedChoice: inert, pictureButtons: inert, viewOfLooks: () => true,
	};
	const tab = screenCode(['gear-tab'], edits, given, 'gearTab').gearTab(() => {}, () => {}), got = {};
	for (const bat of ['none', 'bat_normal']) {
		tab.show({ bat });
		for (const page of tab.elements.slice(1)) {
			got[`${page.dataset.item}, bat ${bat}`] = page.inside.map((one, i) => one.className === 'quiet' && !one.hidden ? `${i}: ${one.textContent}` : '').join('');
		}
	}
	return got;
}
const HAT_LINE = '0: At bat he always wears the helmet.', GLOVE_LINE = '0: Worn in the field, not at bat.';
const GEAR_LINES = {
	'headwear, bat none': HAT_LINE, 'bat, bat none': '0: At bat he carries a plain bat.', 'batting, bat none': '', 'fielding, bat none': GLOVE_LINE, 'shoes, bat none': '',
	'headwear, bat bat_normal': HAT_LINE, 'bat, bat bat_normal': '', 'batting, bat bat_normal': '', 'fielding, bat bat_normal': GLOVE_LINE, 'shoes, bat bat_normal': '',
};

// The pictures drawn, of him and for the muscles' names, when the browser gives the graphics back, before and after the stage is removed.
function lostGraphics(edits) {
	const drawn = { him: 0, muscle: 0 }, frames = [], timers = [], heard = new Set();
	const canvas = { clientWidth: 300, clientHeight: 400, addEventListener: (type, hear) => { if (type === 'webglcontextrestored') heard.add(hear); }, removeEventListener: (type, hear) => heard.delete(hear) };
	const element = () => ({ children: [], append() {}, replaceChildren() {} }), corner = { offsetTop: 0, offsetHeight: 40 };
	class Renderer {
		constructor() { this.domElement = canvas; this.target = null; }
		render() { if (!this.target) drawn.him++; }
		readRenderTargetPixels() { drawn.muscle++; }
		setRenderTarget(target) { this.target = target; }
		getContext() { return { flush() {} }; }
		setPixelRatio() {} setSize() {} compile() {} dispose() {} forceContextLoss() {}
	}
	const three = ['CircleGeometry', 'BufferAttribute', 'BufferGeometry', 'Color', 'DirectionalLight', 'DoubleSide', 'Group', 'HemisphereLight', 'Mesh', 'MeshBasicMaterial', 'MeshLambertMaterial', 'PerspectiveCamera', 'Scene', 'ShaderMaterial'];
	const given = {
		...Object.fromEntries(three.map((name) => [name, anything])), WebGLRenderer: Renderer, WebGLRenderTarget: class { setSize() {} dispose() {} },
		...Object.fromEntries(['MUSCLES', 'NO_MUSCLE', 'WHITE', 'css'].map((name) => [name, built[name]])),
		colorsOf: () => () => 0, makeSkins: () => ({ materialOf() {}, show() {}, remove() {} }), shapeOf: anything, zonesOf: anything, ARMS_OUT: 0, makeCanvas: anything, FIELD: 26, connectTouch() {},
		makeViewAngle: () => ({ view: 'front', yaw: 0, moving: false, place: () => false, follow() {} }), el: element, document: { createElementNS: () => ({}) },
		ResizeObserver: class { constructor(sized) { this.sized = sized; } observe() { this.sized(); } disconnect() {} }, devicePixelRatio: 2, performance: { now: () => 0 },
		requestAnimationFrame: (work) => frames.push(work), cancelAnimationFrame() {}, setTimeout: (work) => timers.push(work), clearTimeout: (id) => { timers[id - 1] = null; },
	};
	const overlay = { ...element(), clientWidth: 300, clientHeight: 400 };
	const stage = screenCode(['muscle-view', 'stage'], edits, given, 'makeStage').makeStage(canvas, overlay, { left: corner, right: corner }, () => {}, () => {});
	const run = () => { frames.splice(0).forEach((work) => work(0)); timers.splice(0).forEach((work) => work?.()); };
	const restored = () => {
		run();
		Object.assign(drawn, { him: 0, muscle: 0 });
		[...heard].forEach((hear) => hear());
		run();
		return `${drawn.him} of him, ${drawn.muscle} for the names`;
	};
	stage.show({}, { at: { head: [0, 1.7, 0], 'wrist.L': [0, 1, 0], 'shoulder.L': [0, 1.5, 0], 'shoulder.R': [0, 1.5, 0] }, parent: {}, pieces: [] }, () => 1);
	const before = restored();
	stage.remove();
	return { 'given back': before, 'after remove()': restored() };
}

async function screenRows(holds) {
	await holds('B2 each way out of a box asks for one step back, once, and leaves the dialog to showBox()', WAYS_OUT, waysOut, {
		'the box shuts itself': [['boxes', '    asked = true;\n    host.back();', '    asked = true;\n    boxes.get(name).dialog.close();\n    host.back();']],
		'the close after showBox(null) asks again': [['boxes', 'if (current !== name || asked) return;', 'if (asked) return;']],
		'asked each time': [['boxes', 'if (current !== name || asked) return;', 'if (current !== name) return;']],
		'a tap inside leaves': [['boxes', 'return event.target === dialog && (', 'return true || (']],
		'the browser\'s shutting is not heard': [['boxes', "dialog.addEventListener('close', () => { if (!dialog.open) leave(name); });", '']],
		'the dialog shuts on Back by itself': [['boxes', 'event.preventDefault(); ', '']],
		'no step is asked': [['boxes', 'host.step(name); ', '']],
	});
	await holds('B2 More gives its place to the numbers box, and goes out only when the clipboard has answered', {
		paste: 'more,numbers | numbers open', 'then used': 'more,numbers,back | numbers open', 'copy, not answered yet': 'more | more open',
		'copy, taken': 'more,back | more open | his numbers | Copied. Paste it in a message.', 'copy, refused': 'more,numbers | numbers open | his numbers | 0 said',
	}, moreGoesOn, {
		'More goes before the answer': [['more', 'if (await act()) box.leave();', 'act(); box.leave();']],
		'a refused copy leaves': [['numbers-box', '        return false;\n', '        box.leave();\n        return false;\n']],
		'More stays under the numbers box': [['boxes', 'if (before && before !== next) before.dialog.close();', '']],
		'the close of the box that was replaced asks': [['boxes', 'if (current !== name || asked) return;', 'if (asked) return;']],
	});
	await holds('B1, B2 the name box: held to what a save takes, handed on by Done or Enter, and dropped by any other way out', {
		opened: 'Rookie / 1 / 6/12', '13 letters and 3 digits': 'abcdefghijkl / 12 / 12/12', composing: 'abcdefghijklm / 12 / 13/12', composed: 'abcdefghijkl / 12 / 12/12',
		'Enter while composing': '0 handed', Enter: 'abcdefghijkl 12 | back', Done: 'Ace  | back', 'after another way out': 'Rookie / 1 / 6/12 | 0 handed',
	}, nameBox, {
		'cut while composing': [['name-box', 'if (event.isComposing) counted(); else settle();', 'settle();']],
		'not cut after composing': [['name-box', "field.addEventListener('compositionend', settle);", '']],
		'what was typed stays': [['name-box', '({ name: text.value, number: number.value } = who());', 'text.value ||= who().name; number.value ||= who().number;']],
		'Enter does nothing': [['name-box', '!event.isComposing) finish();', '!event.isComposing) counted();']],
		'Enter counts while composing': [['name-box', "event.key === 'Enter' && !event.isComposing", "event.key === 'Enter'"]],
		'the box stays after Done': [['name-box', '    box.leave();\n', '']],
	});
	await holds('B4 the Gear tab says what he does not wear at bat, the bat\'s line only while None is chosen', GEAR_LINES, gearLines, {
		'the bat\'s line always': [['gear-tab', ", when: player => player.bat === 'none' }", ' }']],
		'every line only with no bat': [['gear-tab', 'when = () => true', "when = player => player.bat === 'none'"]],
		'a line in another group': [['gear-tab', "of: 'glove'", "of: 'batting'"]],
		'under its choices': [['gear-tab', '[...quietLines(item), ...worn.map(choice => choiceRow(choice, choose)), ...(kind ? [lookButtons(kind, choose), paintedParts(kind, choose)] : [])]', '[...worn.map(choice => choiceRow(choice, choose)), ...quietLines(item), ...(kind ? [lookButtons(kind, choose), paintedParts(kind, choose)] : [])]']],
	});
	await holds('G1 graphics taken and given back: he and the muscle picture are drawn again, and after remove() neither is', {
		'given back': '1 of him, 1 for the names', 'after remove()': '0 of him, 0 for the names',
	}, lostGraphics, {
		'only he is drawn again': [['stage', 'ask(); muscles.changed(true); };', 'ask(); };']],
		'only the names are made again': [['stage', 'const restored = () => { ask(); ', 'const restored = () => { ']],
		'not heard': [['stage', "canvas.addEventListener('webglcontextrestored', restored);", '']],
		'still heard, and the muscle view still on': [['stage', "      canvas.removeEventListener('webglcontextrestored', restored);\n", ''], ['muscle-view', '      on = false;\n      clearTimeout(timer);\n      target.dispose();', '      target.dispose();']],
	});
}

const { check, row, failures } = checker();
const runAll = (rows) => rows.forEach(([name, look]) => row(name, () => {
	const { looked, found } = look();   // a row that looked at nothing has not passed
	return [looked > 0 && !found.length, `${looked} looked at, ${found.length} found${found.length ? `: ${[...new Set(found)].slice(0, SHOWN).join('; ')}` : ''}`];
}));
runAll(ROWS);
// The module says only that three.js was not found, not what to do about it.
const NOT_INSTALLED = built.error?.code === 'ERR_MODULE_NOT_FOUND' && built.error.message.includes("'three'");
check('the built module loads', !built.error, NOT_INSTALLED ? 'three is not installed: run npm ci in player/' : built.error?.message);
if (!built.error) {
	runAll(MODULE_ROWS);
	check('the page\'s batter stands with nothing on him', !batter.error, batter.error?.stack);
	if (!batter.error) runAll(SWING_ROWS);
	await screenRows(rowsOf(check));
}
process.exitCode = failures.length ? 1 : 0;
