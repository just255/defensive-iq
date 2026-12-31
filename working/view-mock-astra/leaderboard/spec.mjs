// The leaderboard in the browser: `node shoot.mjs leaderboard`. His place on the card that ends a round, the full board, the
// ways in and out of it, what is saved, and how both look at four sizes. The rules themselves are in leaderboard-check.mjs.
import { DERBY_HOMER_TAP as HOMER } from '../derby-rows.mjs';

const MISS = { dx: 0, dy: 14, ms: 0 };
const OLD_KEY = 'count-derby', KEY = 'count-derby-rounds';
// What version 51 kept: the best of each number, over several rounds.
const V51 = { rounds: 6, feet: 19231, homers: 44, longest: 480, best: 22, streaks: { 22: 1 } };
const SIZES = [[412, 807, 2], [412, 694, 2], [360, 640, 2], [1280, 900, 1]];
const PITCH_WAIT_MS = 3000;   // the derby's next pitch comes by itself after 1.5 s
const TAP_PX = 44;

// The place each of these [feet, homers, longest] shows: one more than the lines ahead of it, by feet, then homers, then longest. Equal lines share one.
const placesOf = lines => lines.map(one => 1 + lines.filter(other => {
	const at = other.findIndex((n, i) => n !== one[i]);
	return at >= 0 && other[at] > one[at];
}).length);
// A board row's three numbers; a dash, which is not known, ranks as 0.
const scoresShown = ({ feet, rest }) => [feet, ...rest].map(text => text === '–' ? 0 : Number(text.replaceAll(',', '')));
// What the card says, '11th of 13', as [11, 13].
const placeSaid = text => text.match(/^(\d+)(?:st|nd|rd|th) of (\d+)$/)?.slice(1).map(Number) ?? [];

// Page side: what shows now, read off the screen.
function reading() {
	const shown = e => !!e && e.getClientRects().length > 0, text = (e, find) => e.querySelector(find)?.textContent.trim();
	const rows = find => [...document.querySelectorAll(find + ' .standings li')].filter(shown).map(li => ({ place: Number(text(li, 'b')), name: li.querySelector('.who').firstChild.textContent,
		small: text(li, 'small'), feet: text(li, 'strong'), rest: [...li.querySelectorAll('i')].map(i => i.textContent), you: li.classList.contains('you') }));
	const { game, derbyMode, playerCards } = proof, { feet, outs, homers, longest } = derbyMode.round, card = document.getElementById('derby-end');
	return { open: derbyMode.board.open, cards: playerCards.open, rows: rows('#leaderboard'), card: shown(card), place: card.querySelector('.place')?.innerText.replace(/\s+/g, ' '), near: rows('#derby-end'),
		feet, outs, homers, longest, over: derbyMode.over, phase: game.phase, pitch: game.pitchNumber, button: document.getElementById('action-label').textContent,
		strip: document.querySelector('#pitcher-card b').textContent, menu: document.body.hasAttribute('data-menu') };
}

// Page side: whether the main button and the middle of the field are out of a finger's reach, and Space pressed on the page.
function behind() {
	const dialog = document.querySelector('dialog[open]'), covered = id => {
		const { left, top, width, height } = document.getElementById(id).getBoundingClientRect();
		return dialog.contains(document.elementFromPoint(left + width / 2, top + height / 2));
	};
	const reach = [covered('action'), covered('field')];
	document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
	return reach;
}

// Page side: names and lines full of HTML, on a board of their own and on a round's card. Returns what was made of them.
function hostileNames() {
	const dialog = document.body.appendChild(document.createElement('dialog')), box = document.createElement('div');
	const rows = [{ id: 'x', name: '<b>x</b>', by: '<i>by</i>', kind: 'friend', feet: 900, homers: '<u>3</u>', longest: 400, best: 1 }];
	const board = LeaderboardScreen.make({ dialog, title: 'a <u>title</u>', note: 'n', done: 'd', sources: [{ name: 'friends', rows: () => rows }], leave() {} });
	board.show();
	box.innerHTML = board.place({ id: 'you', name: 'You', kind: 'you', feet: 100, homers: 1, longest: 100, best: 1 });
	const seen = [dialog, box].map(where => ({ name: where.querySelector('.who b') ? 'bold' : where.querySelector('li .who').firstChild.textContent, small: where.querySelector('li small')?.textContent, made: where.querySelectorAll('.who b, .who i, u').length }));
	board.close(); dialog.remove();
	return seen;
}

// Page side: what is cut, too wide, too small or in the way. `find` is the panel.
function fit(find) {
	const panel = document.querySelector(find), box = e => e.getBoundingClientRect(), p = box(panel), park = box(document.getElementById('park')), pill = box(document.getElementById('camera-pill')), button = box(panel.querySelector('button'));
	const list = panel.querySelector('.standings'), mine = box(list.querySelector('.you')), view = box(list);
	const bad = [...panel.querySelectorAll('*')].filter(e => e !== list && e.scrollWidth > Math.ceil(box(e).width) + 1).map(e => e.className || e.tagName);
	const rest = { wide: document.documentElement.scrollWidth > innerWidth, tall: document.documentElement.scrollHeight > innerHeight + 1, button: button.height, hit: panel.contains(document.elementFromPoint(button.left + button.width / 2, button.top + button.height / 2)) };
	const at = list.scrollTop, scrolls = list.scrollHeight > list.clientHeight + 1;
	const mineShown = mine.top >= view.top - 1 && mine.bottom <= view.bottom + 1;
	list.scrollTop = 1e6;
	const last = box(list.lastElementChild), lastShown = last.bottom <= box(list).bottom + 1, moved = list.scrollTop > 0, buttonStays = box(panel.querySelector('button')).top === button.top;
	list.scrollTop = at;
	return { bad, ...rest, inScreen: p.left >= 0 && p.top >= 0 && p.right <= innerWidth && p.bottom <= innerHeight, inField: p.left >= park.left && p.top >= park.top && p.right <= park.right && p.bottom <= park.bottom,
		offPill: p.top >= pill.bottom || p.left >= pill.right, gap: +(p.top - pill.bottom).toFixed(1), height: Math.round(p.height), park: Math.round(park.height), scrolls, moved, mineShown, lastShown, buttonStays, over: list.scrollWidth - list.clientWidth };
}

// Page side: a board and a round's card with one real person, `friend`, in place of the page's own. Returns how he, "You" and a
// computer player look on each, and whether his name is cut.
function friendLooks(friend) {
	Friends.rows = [friend];
	const { board } = proof.derbyMode, card = document.body.appendChild(document.createElement('div'));
	board.show();
	card.innerHTML = board.place({ ...DerbyRounds.ME, feet: friend.feet - 1, homers: 1, longest: 400, best: 1 });
	const look = li => {
		const who = li.querySelector('.who'), { background, boxShadow } = getComputedStyle(li);
		return { name: who.firstChild.textContent, small: who.querySelector('small')?.textContent, look: background + boxShadow, bold: Number(getComputedStyle(who).fontWeight) >= 700,
			star: getComputedStyle(who, '::before').content.includes('★'), cut: who.scrollWidth > who.clientWidth };
	};
	const seen = [document.getElementById('leaderboard'), card].map(where => ['.friend', '.you', 'li:not(.friend, .you)'].map(find => [...where.querySelectorAll('.standings ' + find)].map(look)));
	board.close(); card.remove();
	return seen;
}

// The kit is shoot.mjs's: its page calls, and its page function `derbyPitch`.
export async function leaderboardSpec({ go, evaluate, testPage, derbyPitch, changeSize, shot, sleep, call, phone }) {
	const row = (name, ok, seen) => { if (!ok) throw Error('LEADERBOARD FAIL ' + name + ': ' + JSON.stringify(seen)); console.log('LEADERBOARD PASS ' + name); };
	const run = (fn, ...args) => evaluate('(' + fn + ')(' + args.map(a => JSON.stringify(a)).join() + ')');
	const read = () => run(reading), saved = key => evaluate('JSON.parse(localStorage.getItem(' + JSON.stringify(key) + '))');
	const pitch = tap => evaluate('(' + derbyPitch + ')(' + JSON.stringify(tap) + ',null)');
	const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
	// Real presses, where the finger lands: what is under another thing is not reached.
	const press = async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await call('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
	const pressOn = async selector => press(...await evaluate('(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector(' + JSON.stringify(selector) + ').getBoundingClientRect())'));
	// Waits until the page reads as `done` says, and gives the last reading either way: the row after it judges.
	const settle = async (done, most = 2000) => { let now; for (const end = Date.now() + most; ;) { now = await read(); if (done(now) || Date.now() > end) return now; await sleep(50); } };
	const back = async () => { await evaluate('history.back()'); return settle(a => !a.open); };
	// A page with `store` saved on the phone before it loads.
	const open = async (query = 'mode=derby', store = {}) => {
		await go(testPage + '?level=mlb&mode=slow');
		await evaluate('localStorage.clear();for(const [k,v] of Object.entries(' + JSON.stringify(store) + '))localStorage.setItem(k,JSON.stringify(v))');
		await go(testPage + '?level=mlb&seed=shots&' + query);
		await evaluate('proof.order.pinned=null;proof.newGame();proof.nextAtBat(true);proof.showReadyCards()');
	};
	// A whole round: `homers` good taps, then misses.
	const round = async homers => {
		for (let i = 0; i < homers; i++) await pitch(HOMER);
		for (let i = 0; i < 12 && !await evaluate('proof.derbyMode.over'); i++) await pitch(MISS);
		return read();
	};
	await changeSize(...phone);

	await open('mode=live');
	const game = await read();
	await pressOn('#pitcher-card');
	const arm = await read();
	row('the practice arm opens neither a card nor the board', game.strip === 'Practice arm' && await evaluate('document.getElementById("pitcher-card").disabled')
		&& !arm.cards && !arm.open && arm.phase === game.phase && arm.pitch === game.pitch, arm);
	await pressOn('#batter-card');
	const batter = await settle(a => a.cards);
	row("in batting practice the batter's card opens without the board", batter.cards && !batter.open, batter);
	const cardShut = await run(behind), covered = await read();
	row('with a card open the main button and the field are covered, and Space starts nothing', cardShut.every(Boolean) && covered.cards && covered.phase === game.phase && covered.pitch === game.pitch, [cardShut, covered]);
	if (process.argv.includes('--practice-only')) return;

	// ---- The record from before rounds were saved ----
	await open('mode=derby', { [OLD_KEY]: V51 });
	await pressOn('#pitcher-card');
	let a = await settle(a => a.open), mine = a.rows.filter(r => r.you);
	// Everyone on the board but him: the computer players, and the real people typed into the page.
	const computers = await evaluate('Rivals.rows.length'), others = await evaluate('[...Rivals.rows,...Friends.rows].map(({name,feet,homers,longest})=>({name,feet,homers,longest}))'), men = others.length + 1;
	const oldPlace = 1 + others.filter(r => r.feet > V51.feet).length;
	const old = r => r.length === 1 && r[0].feet === '19,231' && r[0].rest.join() === '–,–' && r[0].small === 'Earlier round' && r[0].place === oldPlace;
	row('the strip opens the board, and version 51\'s record is his row with dashes for what is not known', a.open && a.rows.length === men && old(mine), [a.open, mine]);
	a = await back();
	row('Back closes it before any round', !a.open && !a.menu && a.phase === 'ready', a);
	a = await round(0);
	// Some computer players have no homer either, and share the last place with him.
	const zeroPlaces = placesOf([...others.map(r => [r.feet, r.homers, r.longest]), [0, 0, 0]]), zeroPlace = zeroPlaces.at(-1), lastThree = zeroPlaces.toSorted((x, y) => x - y).slice(-3);
	row('a round with no homer is last of ' + men + ', level with any other of no feet, with the two men above it', a.card && placeSaid(a.place).join() === [zeroPlace, men].join() && a.near.map(r => r.place).join() === lastThree.join() && a.near[2].you && a.near.filter(r => r.you).length === 1, [a.place, a.near]);
	await pressOn('#derby-end [data-board]');
	a = await settle(a => a.open); mine = a.rows.filter(r => r.you);
	const kept = [await saved(OLD_KEY), await saved(KEY)];
	row('after a smaller round the old record still stands', old(mine) && a.strip === '19,231 feet' && kept[0].feet === V51.feet && kept[1].rounds.length === 1 && kept[1].rounds[0].feet === 0, [mine, a.strip, kept]);

	// ---- A finished round: the card, the board, and every way back ----
	await open();
	const played = a = await round(6);
	const ahead = others.filter(r => r.feet > a.feet).sort((x, y) => x.feet - y.feet), after = others.filter(r => r.feet < a.feet).sort((x, y) => y.feet - x.feet);
	row('the round has homers and no one else has its feet', a.over && a.homers >= 5 && ahead.length > 0 && after.length > 0 && ahead.length + after.length === men - 1, [a.feet, a.homers]);
	const place = ahead.length + 1;
	row('the card says where the round ranks', a.card && placeSaid(a.place).join() === [place, men].join(), [a.place, place]);
	row('three rows: the man ahead, him, the man behind', a.near.map(r => r.name).join() === [ahead[0].name, 'You', after[0].name].join() && a.near.map(r => r.you).join() === 'false,true,false' && a.near[1].feet === a.feet.toLocaleString('en-US'), a.near);
	await pressOn('#derby-end [data-board]');
	a = await settle(a => a.open); mine = a.rows.filter(r => r.you);
	const places = a.rows.map(r => r.place), wantPlaces = placesOf(a.rows.map(scoresShown));
	row('the card\'s button opens the board: ' + men + ' rows, ' + computers + ' of them computers, best first, equal men level', a.open && a.rows.length === men && a.rows.filter(r => r.small === 'Computer' && !r.you).length === computers && places.join() === wantPlaces.toSorted((x, y) => x - y).join() && places.join() === wantPlaces.join(), [wantPlaces, a.rows]);
	row('his row is marked, with his hitter and the round\'s numbers', mine.length === 1 && mine[0].name === 'You' && mine[0].small === 'Dante Rivers' && mine[0].place === place && mine[0].feet === played.feet.toLocaleString('en-US') && mine[0].rest.join() === [played.homers, played.longest].join(), mine);
	const same = b => !b.open && b.card && b.over && b.button === 'Play again' && b.feet === played.feet && b.outs === 10 && b.pitch === played.pitch && b.phase === 'review' && !b.menu;
	const shut = await run(behind); a = await read();
	row('with the board open the main button and the field are covered, and Space starts nothing', shut.every(Boolean) && a.open && a.over && a.phase === 'review' && a.pitch === played.pitch && a.feet === played.feet, [shut, a]);
	a = await back();
	row('Back closes the board and the card is still up', same(a), a);
	for (const [way, take] of [['its button', () => pressOn('#leaderboard button')], ['a tap outside', () => press(3, 3)], ['Escape', () => evaluate('document.getElementById("leaderboard").dispatchEvent(new Event("cancel",{cancelable:true}))')]]) {
		await pressOn('#derby-end [data-board]');
		const up = await settle(a => a.open);
		await take(); a = await settle(a => !a.open);
		row(way + ' closes it too', up.open && same(a), [up.open, a]);
	}
	await pressOn('#action'); await evaluate('kit.stop()'); a = await read();
	row('Play again starts a new round', !a.over && !a.card && a.outs === 0 && a.feet === 0 && a.phase === 'ready', a);
	const book = await saved(KEY), today = await evaluate('(d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,"0")).join("-"))(new Date())');
	row('the round is saved with his hitter and the day', book.rounds.length === 1 && book.rounds[0].feet === played.feet && book.rounds[0].by === 'Dante Rivers' && book.rounds[0].date === today, book);

	// ---- In the middle of a round, on the real clock ----
	await pitch(HOMER); await pitch(MISS);
	await evaluate('proof.renderer.render=()=>proof.camera.updateMatrixWorld()');   // the real clock needs its frames on time
	await pressOn('#action');
	const before = await settle(a => a.phase === 'review', 15000);
	// The card taps are covered above. Open the same board here to exercise the queue during review.
	await evaluate('proof.derbyMode.showBoard()');
	a = await settle(a => a.open);
	row('the board opens over an unfinished round in review', a.open && before.feet > 0 && before.outs === 1 && !before.over, [a.open, before]);
	await sleep(PITCH_WAIT_MS); a = await read();
	row('no pitch comes while it is open', a.open && a.pitch === before.pitch && a.phase === 'review', a);
	a = await back();
	row('Back leaves the round as it was', !a.open && a.feet === before.feet && a.outs === before.outs && a.homers === before.homers, [before, a]);
	a = await settle(a => a.pitch > before.pitch, PITCH_WAIT_MS);
	row('and the next pitch comes by itself', a.pitch === before.pitch + 1 && !a.over, a);

	// ---- What is not his to keep, and what is not ours to trust ----
	await open('mode=derby&streak=5');
	a = await round(1);
	const none = [await saved(KEY), await saved(OLD_KEY)];
	row('a round given a streak by the address has its place and is not saved', a.over && a.card && !!a.place && none.every(n => n === null), [a.place, none]);
	const names = await run(hostileNames);
	row('a name that is HTML shows as its text', names.every(n => n.name === '<b>x</b>' && n.made === 0) && names[0].small === '<i>by</i>', names);

	// ---- A real person's row, on the narrowest screen: the name has 14 characters ----
	await changeSize(...SIZES[2]);
	await open('mode=derby', { [KEY]: { version: 1, rounds: [{ feet: 6200, homers: 15, longest: 430, best: 4, by: 'Dante Rivers', date: '2026-12-17' }] } });
	const looks = await run(friendLooks, { id: 'example', name: 'Example Player', kind: 'friend', feet: 6300, homers: 15, longest: 440, best: 5, by: 'Dante Rivers' });
	row('a real person is bold with a star and a look of his own on the board and on the card, and his hitter is under his name on the board', looks.every(([real, you, rest]) => real.length === 1 && real[0].name === 'Example Player' && real[0].bold && real[0].star && you.length === 1 && rest.length > 0 && [...you, ...rest].every(r => !r.star && r.look !== real[0].look) && you[0].look !== rest[0].look) && looks[0][0][0].small === 'Dante Rivers', looks);
	row('his star does not cut a name of 14 characters', looks.every(([real]) => !real[0].cut), looks.map(([real]) => real));
	await changeSize(...phone);

	// ---- The typed row of a round this phone played ----
	const PLAYED = { feet: 6200, homers: 15, longest: 430, by: 'Dante Rivers' };
	for (const [whose, rounds, gold] of [['the phone that played it leaves it out', [{ ...PLAYED, best: 4, date: '2026-12-17' }], 0], ['a fresh phone shows it', [], 1]]) {
		await open('mode=derby', { [KEY]: { version: 1, rounds } });
		await evaluate('Friends.rows=' + JSON.stringify([{ ...PLAYED, id: 'example', name: 'Example Player', kind: 'friend', best: null }]) + ';proof.newGame();proof.nextAtBat(true)');
		await pressOn('#pitcher-card');
		a = await settle(a => a.open);
		const onBoard = [a.rows.filter(r => r.name === 'Example Player').length, a.rows.filter(r => r.you).length];
		await back();
		a = await round(0);
		row('a typed row: ' + whose + ', on the board and in the count on the card', onBoard.join() === [gold, rounds.length].join() && a.place?.endsWith(' of ' + (computers + gold + 1)), [onBoard, a.place]);
	}

	// ---- Every size ----
	let scrolled = 0;
	for (const [w, h, dpr] of SIZES) {
		const size = w + 'x' + h;
		await changeSize(w, h, dpr);
		await open();
		a = await round(16);
		await shot('leaderboard-' + size + '-end');
		const end = await run(fit, '#derby-end');
		row(size + ' the card fits the field under the camera pill', a.card && !end.bad.length && !end.wide && !end.tall && end.inField && end.offPill && end.button >= TAP_PX && end.hit && a.near.length === (h <= 670 ? 0 : 3), [end, a.near.length]);
		await pressOn('#derby-end [data-board]'); await settle(a => a.open);
		await shot('leaderboard-' + size + '-board');
		const full = await run(fit, '#leaderboard .board-box');
		row(size + ' the board fits, its list ' + (full.scrolls ? 'scrolls inside itself' : 'needs no scrolling'), !full.bad.length && !full.wide && !full.tall && full.inScreen && full.over <= 0 && full.button >= TAP_PX && full.hit && full.buttonStays && full.mineShown && full.lastShown && full.moved === full.scrolls, full);
		scrolled += full.scrolls ? 1 : 0;
		console.log('LEADERBOARD SEEN ' + size + ' card ' + end.height + ' px in a field of ' + end.park + ', ' + end.gap + ' px under the pill; board ' + full.height + ' px');
	}
	row('at least one size needs the list to scroll', scrolled > 0, scrolled);
}
