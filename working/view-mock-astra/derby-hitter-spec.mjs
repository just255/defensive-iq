// The derby's browser rows for its hitter: the screen after the sign, Step out during a round, and Change hitter after the last out.
// Called by derbySpec in shoot.mjs. Which rounds count is played whole in derby-ratings-check.mjs; here the page says it and keeps to it.
const SIZES = [[390, 844], [412, 807], [375, 667], [375, 560], [844, 390], [1280, 800]];   // two phones, two short ones, one held sideways, a computer
const RIVERS = 2, CASTELLANO = 3;
const MISS = { dx: 0, dy: 14, ms: 0 };
const CLOSING_FRAMES = 300;   // the most that gone() waits for
const SOON_MS = 300, NEXT_PITCH_MS = 1900;   // the browser's step back in the history; past the pause before the next pitch

export async function derbyHitterSpec({ evaluate, go, sleep, changeSize, call, shot, pitch, row, homerTap, testPage }) {
	const click = async (selector) => { await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`); await sleep(SOON_MS); };
	// Once the sheet has closed, and one drawn frame later. The browser tells the page of the close only with that frame, which can take longer
	// than SOON_MS on a busy PC. A sheet opened again before it takes the late word for its own and goes a step back too many: the rest would be
	// played on the page of the test before, where the game aims and a tap 14 inches off is a homer.
	const gone = () => evaluate(`new Promise((done,fail)=>{let frames=${CLOSING_FRAMES};const look=()=>!document.getElementById('hitter-sheet').open?requestAnimationFrame(()=>done(true)):frames--?requestAnimationFrame(look):fail(Error('the sheet stays open'));look()})`);
	const back = async () => { await evaluate("history.back()"); await sleep(SOON_MS); await gone(); };
	const LEAVES = ["back", "start", "fresh", "in"];
	const sheet = async (what) => { await click(`#hitter-sheet [data-do=${what}]`); if (LEAVES.includes(what)) await gone(); };
	const man = (n) => click(`#hitter-sheet [data-n="${n}"]`);
	const slide = (rating, value) => evaluate(`(()=>{const el=document.querySelector('#hitter-sheet [data-rating=${rating}]');el.value=${value};el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
	// A finger from the rating `from` through each of `stops`; gives what the slider stood at after each.
	const drag = async (rating, from, stops) => {
		const seen = [], where = (value) => evaluate(`(()=>{const el=document.querySelector('#hitter-sheet [data-rating=${rating}]'),b=el.getBoundingClientRect(),knob=parseFloat(getComputedStyle(el).getPropertyValue('--knob'));return {x:b.left+knob/2+(b.width-knob)*${value}/99,y:b.top+b.height/2}})()`);
		await call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [await where(from)] });
		for (const stop of stops) {
			await call("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [await where(stop)] });
			await sleep(SOON_MS);
			seen.push(await evaluate(`document.querySelector('#hitter-sheet [data-rating=${rating}]').valueAsNumber`));
		}
		await call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
		return seen;
	};
	const key = async (name, code) => { for (const type of ["keyDown", "keyUp"]) await call("Input.dispatchKeyEvent", { type, key: name, code: name === " " ? "Space" : name, windowsVirtualKeyCode: code, text: type === "keyDown" && name === " " ? " " : undefined }); };
	const at = () => evaluate(`(()=>{const {game,order,derbyMode,stepOut,BATTER}=proof,text=s=>document.querySelector(s)?.textContent.trim()??null,box=document.getElementById('hitter-sheet');
		return {menu:document.body.hasAttribute('data-menu'),main:!!document.getElementById('main-modes').getClientRects().length,open:stepOut.open,shown:box.open,place:document.body.dataset.hitter??null,asked:stepOut.asked,phase:game.phase,pitches:game.pitchNumber,up:order.up,
			outs:derbyMode.round.outs,feet:derbyMode.round.feet,counts:derbyMode.counts,contact:BATTER.contact,name:text('#batter-card b'),record:text('#pitcher-card b'),
			say:box.open?text('#hitter-sheet .say'):null,waits:box.open?text('#hitter-sheet .waits'):null,picked:box.open?box.querySelector('[aria-pressed=true]').dataset.n:null,
			action:text('#action-label'),actionOff:document.getElementById('action').disabled,bar:text('#step-out b'),final:!document.getElementById('derby-end').hidden,change:!document.getElementById('change-hitter').hidden,
			carried:document.getElementById('carried').hidden?null:text('#carried'),told:text('.derby-end .not-counted')}})()`);
	const kept = () => evaluate("({book:localStorage.getItem('count-derby'),rounds:localStorage.getItem('count-derby-rounds')})");
	const stop = () => evaluate("kit.stop();proof.derbyMode.cancel()");
	const open = async () => { await go(testPage + "?level=mlb&mode=derby&seed=shots"); await evaluate("for(const key of ['count-derby','count-derby-rounds'])localStorage.removeItem(key);proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)"); };
	const toEnd = async () => { for (let i = 0; i < 12 && !await evaluate("proof.derbyMode.over"); i++) await pitch(MISS); };
	const homer = async () => { for (let i = 0; i < 20 && !await evaluate("proof.derbyMode.round.homers"); i++) await pitch(homerTap); };
	// The pitch in the air run to its end with no swing, its pause before the next pitch still to come: goOn() lets it start. On a busy PC the
	// pause could be over before the key of the next row came, and Space then pressed the opened sheet's "Step back in".
	const letGo = () => evaluate("(()=>{const set=window.setTimeout;window.held=[];window.setTimeout=(...timer)=>{held.push(timer);return 0};try{kit.finish()}finally{window.setTimeout=set}})()");
	const goOn = () => evaluate("held.splice(0).forEach(timer=>setTimeout(...timer))");
	let a;

	// ---- After the sign ----
	const derby = async () => {
		const sign = "#main-modes [data-mode=derby]";
		if (!await evaluate(`document.querySelector(${JSON.stringify(sign)})?.getClientRects().length`)) throw Error("The main Derby sign is not visible");
		await click(sign);
	};
	const sign = async () => {
		await go(testPage + "?v=1");
		await evaluate("proof.order.pinned=null;history.replaceState(null,'')");
		await derby();
	};
	await changeSize(412, 807, 2, true);
	await sign(); a = await at();
	row("the sign opens the hitter's screen, with no pitch", a.open && a.place === "before" && a.picked === String(RIVERS) && !a.menu && a.phase === "ready", a);
	await back(); a = await at();
	row("Back from it is the main menu", a.menu && a.main && !a.open && !a.shown, a);
	await derby(); await sheet("back"); a = await at();
	row("its own Back is the same step", a.menu && a.main && !a.open && !a.shown, a);
	await derby();
	await man(CASTELLANO); await slide("contact", 81); a = await at();
	row("a changed rating says at once that the round won't count", /won’t count/.test(a.say), a.say);
	await sheet("start"); a = await at(); await stop();
	row("Start throws the first pitch at once, to the man picked, with his new rating", !a.open && a.phase === "windup" && a.up === CASTELLANO && a.name === "Owen Castellano" && a.contact === 81, a);

	// ---- Step out ----
	await open(); await pitch(MISS); await pitch(null, .3);
	await click("#step-out"); a = await at();
	row("asked with a pitch coming: it stays up, and the button says so", a.asked && !a.open && a.phase === "flight" && a.bar === "Stepping out after this pitch", a);
	const under = await evaluate("(()=>{const b=document.getElementById('step-out').getBoundingClientRect(),bar=document.querySelector('#step-out .bar').getBoundingClientRect(),y=b.top+b.height/2,id=x=>document.elementFromPoint(x,y).id;return {width:b.width,wide:bar.width,button:id(b.left+60),rest:id(b.right+12)}})()");
	row("only the button's first part takes the step back; a tap on the rest of the bar is the field's", under.wide > under.width + 40 && under.button === "step-out" && under.rest === "field", under);
	await click("#step-out"); a = await at();
	row("a second tap stays in", !a.asked && a.phase === "flight" && a.bar === "Step out", a);
	await click("#step-out"); await letGo(); a = await at();
	row("after that pitch the big button is out of use and says why", a.asked && a.phase === "review" && a.actionOff && a.action === "Stepping out" && !a.open, a);
	await key(" ", 32); a = await at();
	row("Space throws nothing then", a.phase === "review" && !a.open, a);
	await goOn(); await sleep(NEXT_PITCH_MS); a = await at();
	const { pitches, outs } = a;
	row("the sheet opens by itself, the round is kept", a.open && a.place === "out" && a.waits === "The pitcher waits. Your round is kept." && outs === 1, a);
	await sleep(NEXT_PITCH_MS);
	await evaluate("document.querySelector('#hitter-sheet .say').parentElement.focus();document.activeElement.blur()"); await key(" ", 32); a = await at();
	row("the pitcher waits as long as he likes, and Space throws nothing", a.open && a.pitches === pitches, a);
	await slide("contact", 81); a = await at();
	row("a changed rating: 'Your round is kept' goes, the note comes", a.waits === "The pitcher waits." && /won’t count/.test(a.say) && !a.counts, a);
	await sheet("undo"); a = await at();
	row("put back in time: the old words again", a.waits.endsWith("Your round is kept.") && a.counts, a);
	await slide("contact", 60); a = await drag("contact", 60, [50, 36, 30, 36]);
	row("a finger's drag stops once at his own rating, and can then set every other", a.join() === "50,35,30,36", a);
	await sheet("undo");
	await man(CASTELLANO); a = await at();
	row("another man: it says what is lost, and nothing is lost yet", /^Castellano starts a new round\. Your 0 feet and 1 out go back to 0\.$/.test(a.say) && a.outs === 1 && a.up === RIVERS, a);
	await sheet("keep"); await back(); a = await at(); await stop();
	row("the phone's Back steps back in: the next pitch, the same round", !a.open && a.phase === "windup" && a.pitches === pitches + 1 && a.outs === 1 && a.up === RIVERS, a);
	await evaluate("kit.finish();proof.derbyMode.cancel()");
	await click("#step-out"); await man(CASTELLANO); await sheet("fresh"); a = await at(); await stop();
	row("Start new round: he bats, from nothing", !a.open && a.up === CASTELLANO && a.outs === 0 && a.phase === "windup", a);

	// ---- What counts, and the way on after the last out ----
	await open(); await homer(); await toEnd(); a = await at();
	const own = await kept();
	row("a round with his own ratings is the record and on the leaderboard", a.final && a.change && !a.told && !a.carried && JSON.parse(own.book).feet === a.feet && JSON.parse(own.rounds).rounds.length === 1, [a, own]);
	await click("#change-hitter"); a = await at();
	row("Change hitter opens the screen with the last man and no warning", a.open && a.place === "before" && a.picked === String(RIVERS) && a.say === "Pick your hitter", a);
	await back(); a = await at();
	row("Back from there is the final again", !a.open && a.final && !a.menu, a);
	await click("#change-hitter"); await slide("contact", 81); await sheet("start"); await stop(); a = await at();
	row("on the field his record's box says it does not count", a.record === "Not counting" && a.contact === 81 && a.outs === 0, a);
	await evaluate("kit.finish();proof.derbyMode.cancel()"); await homer();
	await click("#step-out"); await sheet("undo"); a = await at();
	row("put back too late: the note stays", !a.counts && /won’t count/.test(a.say) && a.waits === "The pitcher waits.", a);
	await sheet("in"); await stop(); await evaluate("kit.finish();proof.derbyMode.cancel()"); await toEnd(); a = await at();
	const after = await kept();
	row("that round is neither the record nor on the leaderboard, and the final says so", a.final && a.feet > 0 && /Not counted/.test(a.told) && !a.carried && after.book === own.book && after.rounds === own.rounds, [a, after]);
	await click("#change-hitter"); await slide("contact", 81); await back(); a = await at();
	row("beside Play again it says that the changed ratings stay", a.final && /next round won’t count/.test(a.carried), a);
	await click("#action"); a = await at();
	row("Play again keeps them", a.outs === 0 && a.contact === 81 && !a.final && !a.change, a);

	// ---- Every size: nothing cut off, the big buttons on the screen ----
	const fits = () => evaluate(`(()=>{const seen=e=>e.getClientRects().length>0,out=[];
		for(const e of document.querySelectorAll('#hitter-sheet[open] *,.actions *,.derby-end *')){if(!seen(e)||e.closest('svg'))continue;const r=e.getBoundingClientRect();
			if(r.left<-1||r.right>innerWidth+1||e.scrollWidth>Math.ceil(r.width)+1)out.push(e.className+': '+e.textContent.trim().slice(0,30));}
		const box=document.querySelector('#hitter-sheet[open] .box');if(box&&box.scrollHeight>box.clientHeight+1)out.push('scrolls '+(box.scrollHeight-box.clientHeight));
		for(const b of document.querySelectorAll('#hitter-sheet[open] button,.actions button'))if(seen(b)){const r=b.getBoundingClientRect();if(r.height<(b.closest('.actions')?42:44)-.1||r.width<44)out.push('small '+b.textContent+' '+r.width+'x'+r.height);if(r.bottom>innerHeight+1)out.push('below the screen '+b.textContent);}
		return out})()`);
	for (const [w, h] of SIZES) {
		const name = `${w}x${h}`;
		await changeSize(w, h, 2, w < 1000);
		await open(); await click("#batter-card");
		await slide("contact", 81);
		let cut = await fits(); await shot(`derby-hitter-${name}-out`); row(`${name} stepped out fits`, !cut.length, cut);
		await man(CASTELLANO); cut = await fits(); await shot(`derby-hitter-${name}-other`); row(`${name} another hitter fits`, !cut.length, cut);
		await sheet("keep"); await sheet("in"); await stop(); await evaluate("kit.finish();proof.derbyMode.cancel()"); await toEnd();
		cut = await fits(); await shot(`derby-hitter-${name}-final`); row(`${name} the final with its two buttons fits`, !cut.length, cut);
		await click("#change-hitter"); cut = await fits(); await shot(`derby-hitter-${name}-before`); row(`${name} the hitter's screen fits`, !cut.length, cut);
	}
}
