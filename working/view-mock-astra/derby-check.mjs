// node derby-check.mjs [page]: Home Run Derby's rules and records (v51).
import { argPage, loadPage } from "./tl-blocks.mjs";

const { Derby } = loadPage(["derby"], argPage());
let failed = 0;
function row(name, ok, seen = "") {
	failed += ok ? 0 : 1;
	console.log(`[${ok ? "PASS" : "FAIL"}] ${name}${ok ? "" : `: ${JSON.stringify(seen)}`}`);
}
const play = (swings, round = Derby.start()) => swings.reduce(Derby.swing, round);
const homers = (n, feet = 400) => Array(n).fill(feet);

row("ten outs end it, and nine do not", !Derby.over(play(homers(9, 0))) && Derby.over(play(homers(10, 0))));
row("nothing counts after it ends", play([...homers(10, 0), 450]).feet === 0);
const mixed = play([410, 450, 0, 380, 0]);
row("the score is the feet of the homers", mixed.feet === 1240 && mixed.homers === 3 && mixed.longest === 450, mixed);
row("an out ends the streak, the best one stays", mixed.streak === 0 && mixed.best === 2 && mixed.streaks.join() === "2,1", mixed);
row("the ball lights at the fifth in a row, not the fourth", !Derby.lit(play(homers(4))) && Derby.lit(play(homers(5))));
row("it stays lit until the streak ends", Derby.lit(play(homers(14))) && !Derby.lit(play([...homers(14), 0])));
row("a lit ball leaves faster", Derby.FIRE_EXIT > 1);
const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) };
const first = Derby.book(store).add(play([410, 450, ...homers(10, 0)]));
row("a first round sets every record", first.join() === "feet,homers,longest,best", first);
const second = Derby.book(store), broke = second.add(play([470, ...homers(10, 0)]));
row("a later round breaks only what it beat, after a refresh too", broke.join() === "longest" && second.records.feet === 860 && second.records.rounds === 2, second.records);
row("every streak is counted by length", JSON.stringify(second.records.streaks) === '{"1":1,"2":1}', second.records.streaks);
const warn = console.warn; let warned = 0; console.warn = () => { warned++; };
const broken = Derby.book({ getItem: () => "{nonsense", setItem() { throw Error("full"); } });
broken.add(play([400, ...homers(10, 0)]));
console.warn = warn;
row("a spoiled or full store says so and the round still counts", warned === 2 && broken.records.feet === 400, [warned, broken.records]);
console.log(failed ? `${failed} FAILED` : "all passed");
process.exitCode = failed ? 1 : 0;
