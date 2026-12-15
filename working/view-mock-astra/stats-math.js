// The Count's stats (SHEET-11, plan-11 section 3): the numbers the panel shows, as pure functions of a list of records
// (stats-record.js's shape): outcome class, zone cell, summary, swing decisions, by count, zone metrics, the timing
// histogram and habit with per-type leans, the aim averages with per-type leans, and the spray split. Ported from the
// approved mock's "Stats" code (working/stats-mock/stats-mock.html); its sample-data code is not. Thresholds come
// from `page` (plan-11 1b: onTimeMs, hardHitMph, ballRIn, fieldOfBearing, bats, pitchTypes) and from TL. Classic
// script: it adds CountStats.math and reads TL, `page` and CountStats.text only inside its functions.
globalThis.CountStats ??= {};

CountStats.math = (() => {
	"use strict";

	// The mock's approved chart rules (orchestrator call 3; Tin League's swing_charts.gd for the histogram): the
	// timing section's sample (the last KEEP swings), its BUCKETS bars of BUCKET_MS each (odd, so one bar is centered
	// on dead on), the fewest swings a habit or a per-type lean is named from, the share of swings on the lean's side
	// that makes it "consistently", and the fewest pitches a zone cell shows a value for (fewer: gray).
	const KEEP = 40;
	const BUCKET_MS = 15;
	const BUCKETS = 13;
	const HABIT_MIN_SWINGS = 4;
	const CONSISTENT_SHARE = 0.7;
	const MIN_CELL_SAMPLE = 3;

	// A swing's outcome classes from worst to best for the hitter (a histogram bar's best outcome is its highest
	// index); a pitch with no swing is "take".
	const OUTCOMES = ["whiff", "foul", "play", "hard"];
	const [WHIFF, FOUL, PLAY, HARD] = OUTCOMES;
	const TAKE = "take";
	// Statcast's 13 zones from the catcher's view: the four outside corners (11/12 high, 13/14 low, +1 on the first
	// base side), then the 3x3 of the zone (1-9, rows top to bottom, left to right), GRID cells a side.
	const ZONES = [11, 12, 13, 14, 1, 2, 3, 4, 5, 6, 7, 8, 9];
	const GRID = 3;

	// A finite number a record holds, or a throw naming it (records come from record.of or a validated store read).
	function need(value, name) {
		if (!Number.isFinite(value)) {
			throw new Error(`CountStats.math: record ${name} missing`);
		}
		return value;
	}

	const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
	const ratio = (a, b) => (b ? a / b : null);
	const swingsOf = (records) => records.filter((r) => r.swing !== null);
	const msOf = (r) => need(r.swing.ms, "swing.ms");

	// Whether a timing of `ms` (signed, early < 0) is on time: the page's own comparison (index.html timingPhrase).
	function onTime(ms, page) {
		return Math.abs(ms) < page.onTimeMs;
	}

	// The record's outcome: "take" (no swing), "whiff" (no contact), "foul" (a foul tip, a foul straight back, or a
	// ball in play ruled foul), "hard" (in play at page.hardHitMph or more, the page's hard-hit label) or "play".
	function outcomeOf(r, page) {
		const s = r.swing;
		if (s === null) {
			return TAKE;
		}
		if (!s.contact) {
			return WHIFF;
		}
		if (s.kind !== "in_play" || s.ruling === TL.Play.FOUL) {
			return FOUL;
		}
		return need(s.exit, "swing.exit") >= page.hardHitMph ? HARD : PLAY;
	}

	const isFair = (r, page) => [PLAY, HARD].includes(outcomeOf(r, page));
	const inPlay = (records, page) => records.filter((r) => isFair(r, page));
	const contactShare = (records, page) => {
		const swings = swingsOf(records);
		return ratio(swings.filter((r) => [FOUL, PLAY, HARD].includes(outcomeOf(r, page))).length, swings.length);
	};
	const whiffShare = (records, page) => {
		const swings = swingsOf(records);
		return ratio(swings.filter((r) => outcomeOf(r, page) === WHIFF).length, swings.length);
	};
	const chaseShare = (records) => {
		const outside = records.filter((r) => !r.inZone);
		return ratio(swingsOf(outside).length, outside.length);
	};

	// The record's zone (ZONES): an in-zone pitch is in 1-9 by its zx, zy clamped into the zone (so a called strike
	// whose center sits just past an edge lands in the edge cell); an out-of-zone pitch is 11/12 when high (zy < 0),
	// 13/14 when low, +1 on the first-base side (zx > 0). zx, zy are in zone half-sizes (+x first base, +y low).
	function zoneCellOf(r) {
		const zx = need(r.zx, "zx");
		const zy = need(r.zy, "zy");
		if (r.inZone) {
			const cell = (u) => TL.Builtins.clampf(Math.floor((u + 1) * GRID / 2), 0, GRID - 1);
			return cell(zy) * GRID + cell(zx) + 1;
		}
		return (zy < 0 ? 11 : 13) + (zx > 0 ? 1 : 0);
	}

	// The summary cards: pitches, swings, contact, whiff and chase shares, average timing (ms) and aim miss (in).
	function summary(records, page) {
		const swings = swingsOf(records);
		return {
			pitches: records.length,
			swings: swings.length,
			contact: contactShare(records, page),
			whiff: whiffShare(records, page),
			chase: chaseShare(records),
			timing: averageMs(swings),
			aim: mean(swings.map((r) => need(r.swing.aimIn, "swing.aimIn"))),
		};
	}

	// Swing decisions (plan-11 3.1): swings at in-zone pitches per in-zone pitch, in-zone pitches taken (count and
	// share), and good decisions (swings at in-zone pitches plus takes of out-of-zone ones) per pitch.
	function decisions(records) {
		const zone = records.filter((r) => r.inZone);
		const takenOut = records.filter((r) => !r.inZone && r.swing === null);
		const zoneSwings = swingsOf(zone).length;
		const taken = zone.length - zoneSwings;
		return {
			zoneSwing: ratio(zoneSwings, zone.length),
			takenStrikes: taken,
			takenStrikeShare: ratio(taken, zone.length),
			goodDecisions: ratio(zoneSwings + takenOut.length, records.length),
		};
	}

	// By count (plan-11 3.5): ahead, even, behind, and two strikes (the page's foulBall expression; it overlaps the
	// other three), each with its pitches `n` and its contact, whiff and chase shares.
	function byCount(records, page) {
		const twoStrikes = TL.Count.STRIKES_FOR_OUT - 1;
		const groups = {
			ahead: (r) => need(r.balls, "balls") > need(r.strikes, "strikes"),
			even: (r) => need(r.balls, "balls") === need(r.strikes, "strikes"),
			behind: (r) => need(r.strikes, "strikes") > need(r.balls, "balls"),
			two: (r) => need(r.strikes, "strikes") === twoStrikes,
		};
		return Object.fromEntries(Object.entries(groups).map(([name, test]) => {
			const group = records.filter(test);
			return [name, { n: group.length, contact: contactShare(group, page), whiff: whiffShare(group, page),
				chase: chaseShare(group) }];
		}));
	}

	// The zone grid's metrics: each one's sample (the records its `n` counts) and its value over a cell's records.
	const METRICS = {
		contact: { sample: (records) => swingsOf(records), value: contactShare },
		whiff: { sample: (records) => swingsOf(records), value: whiffShare },
		exit: { sample: inPlay,
			value: (records, page) => mean(inPlay(records, page).map((r) => need(r.swing.exit, "swing.exit"))) },
		swingPct: { sample: (records) => records,
			value: (records) => ratio(swingsOf(records).length, records.length) },
		swings: { sample: (records) => records, value: (records) => swingsOf(records).length },
	};

	// Each zone of ZONES with `metric`'s sample size `n` and value `v` over the records in it; `v` is null (drawn
	// gray) when `n` is under MIN_CELL_SAMPLE.
	function zones(records, metric, page) {
		const m = METRICS[metric];
		if (m === undefined) {
			throw new Error(`CountStats.math.zones: unknown metric ${JSON.stringify(metric)}`);
		}
		return ZONES.map((zone) => {
			const here = records.filter((r) => zoneCellOf(r) === zone);
			const n = m.sample(here, page).length;
			return { zone, n, v: n >= MIN_CELL_SAMPLE ? m.value(here, page) : null };
		});
	}

	// The timing section's sample: the last KEEP swings, oldest first.
	function timingSample(records) {
		return swingsOf(records).slice(-KEEP);
	}

	// The average timing of `swings` (ms, early < 0), null for none.
	function averageMs(swings) {
		return mean(swings.map(msOf));
	}

	// The timing histogram of `swings`: BUCKETS bars, the middle one centered on dead on, a swing in the bar
	// Math.round(ms / BUCKET_MS) from it (clamped to the ends); each bar's count `n` and `best`, the index in OUTCOMES
	// of its best outcome (-1 when empty).
	function histogram(swings, page) {
		const mid = Math.floor(BUCKETS / 2);
		const bars = Array.from({ length: BUCKETS }, () => ({ n: 0, best: -1 }));
		for (const r of swings) {
			const bar = bars[TL.Builtins.clampf(mid + Math.round(msOf(r) / BUCKET_MS), 0, BUCKETS - 1)];
			bar.n += 1;
			bar.best = Math.max(bar.best, OUTCOMES.indexOf(outcomeOf(r, page)));
		}
		return bars;
	}

	// The habit line of the timing sample `swings` (Tin's summary(), leaning past the page's on-time rule): null under
	// HABIT_MIN_SWINGS; else its head, average `avg` and spread `sd` (ms), hard-hit share, and, when the filter's
	// `kind` is "all", the per-type leans ("late on fastballs (+15 ms), ..."): each type of page.pitchTypes, in order,
	// with at least HABIT_MIN_SWINGS swings whose mean is not on time.
	function habit(swings, kind, page) {
		if (swings.length < HABIT_MIN_SWINGS) {
			return null;
		}
		const text = CountStats.text;
		const avg = averageMs(swings);
		const sd = Math.sqrt(mean(swings.map((r) => (msOf(r) - avg) ** 2)));
		const hard = ratio(swings.filter((r) => outcomeOf(r, page) === HARD).length, swings.length);
		let head;
		if (onTime(avg, page)) {
			head = `You are on time on average (${text.msSize(avg)} ms ${text.msSide(avg)})`;
		} else {
			const side = ratio(swings.filter((r) => Math.sign(msOf(r)) === Math.sign(avg)).length, swings.length);
			const how = side >= CONSISTENT_SHARE ? "consistently " : "";
			head = `You are ${how}${text.msWay(avg, page)}: ${text.msSize(avg)} ms on average`;
		}
		const leans = typeLeans(swings, kind, page, (own) => {
			const ms = averageMs(own);
			return onTime(ms, page) ? [] : [[text.msSide(ms), text.plusMs(ms)]];
		});
		return { head, avg, sd, hard, leans };
	}

	// The per-type leans of `swings` when the filter's `kind` is "all" (else ""): for each type of page.pitchTypes,
	// in order, with at least HABIT_MIN_SWINGS swings, `lean(own swings)` gives its [way, amount] pairs, joined as
	// "<way> on <type plural> (<amount>)".
	function typeLeans(swings, kind, page, lean) {
		if (kind !== "all") {
			return "";
		}
		const parts = [];
		for (const type of page.pitchTypes) {
			const own = swings.filter((r) => r.kind === type.kind);
			if (own.length >= HABIT_MIN_SWINGS) {
				for (const [way, amount] of lean(own)) {
					parts.push(`${way} on ${CountStats.text.plural(type.kind, page)} (${amount})`);
				}
			}
		}
		return parts.join(", ");
	}

	// The aim miss map's averages over the filtered `records`' swings (inches, catcher's view: x +first base, y +tap
	// above the ball; null for none) and, when `kind` is "all", the per-type leans: a type's mean up/down, then in/out
	// miss of at least the drawn ball's radius (page.ballRIn). Outside is the aim x sign -TL.Field.batter_side(bats).
	function aim(records, kind, page) {
		const swings = swingsOf(records);
		const xOf = (r) => need(r.swing.aimX, "swing.aimX");
		const yOf = (r) => need(r.swing.aimY, "swing.aimY");
		const outside = -TL.Field.batter_side(page.bats);
		const text = CountStats.text;
		const leans = typeLeans(swings, kind, page, (own) => {
			const y = mean(own.map(yOf));
			const x = outside * mean(own.map(xOf));
			const pairs = [];
			if (Math.abs(y) >= page.ballRIn) {
				pairs.push([y > 0 ? "above" : "below", text.plusIn(y)]);
			}
			if (Math.abs(x) >= page.ballRIn) {
				pairs.push([x > 0 ? "outside" : "inside", text.plusIn(x)]);
			}
			return pairs;
		});
		return { x: mean(swings.map(xOf)), y: mean(swings.map(yOf)), leans };
	}

	// The spray chart's numbers over the filtered `records`: every ball that landed (`balls`, each its record, feet
	// from home `ft` and bearing `deg` of its first landing, by TL.Field), how many are fair and foul, the fouls with
	// no landing (`notShown`: foul tips and fouls straight back), and the fair balls' pull / center / oppo shares by
	// page.fieldOfBearing of each landing, the pull field being the field of the batter's pull-side foul line.
	function spray(records, page) {
		const swings = swingsOf(records);
		const balls = swings.filter((r) => r.swing.landing !== null).map((r) => {
			const [x, z] = r.swing.landing.map((v, i) => need(v, `swing.landing.${i}`));
			return { record: r, ft: TL.Field.ground_distance({ x, z }), deg: TL.Field.bearing_of({ x, z }) };
		});
		const fair = balls.filter((b) => isFair(b.record, page));
		const pullLine = TL.Field.batter_side(page.bats) * TL.Field.FOUL_LINE_DEG;
		const pullName = page.fieldOfBearing(pullLine);
		const oppoName = page.fieldOfBearing(-pullLine);
		const share = (name) => ratio(fair.filter((b) => page.fieldOfBearing(b.deg) === name).length, fair.length);
		return {
			balls,
			fair: fair.length,
			fouls: balls.length - fair.length,
			notShown: swings.filter((r) => r.swing.landing === null && outcomeOf(r, page) === FOUL).length,
			pull: share(pullName),
			center: share(page.fieldOfBearing(0)),
			oppo: share(oppoName),
		};
	}

	return {
		KEEP, BUCKET_MS, BUCKETS, HABIT_MIN_SWINGS, CONSISTENT_SHARE, MIN_CELL_SAMPLE, OUTCOMES, ZONES,
		onTime, outcomeOf, zoneCellOf, summary, decisions, byCount, zones, timingSample, averageMs, histogram, habit,
		aim, spray,
	};
})();
