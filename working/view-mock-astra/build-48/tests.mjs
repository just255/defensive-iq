// v48: the checks of the old fixed target become checks of PitchSpots' odds. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
function edit(file, work) {
  let s = readFileSync(file, 'utf8'); const crlf = s.includes('\r\n'); if (crlf) s = s.replaceAll('\r\n', '\n');
  const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${file}: ${n} of: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
  const cut = (from, to, b = '') => { const i = s.indexOf(from), j = s.indexOf(to, i + 1); if (i < 0 || j < 0 || s.indexOf(from, i + 1) >= 0) throw new Error(`${file} cut: ${from.slice(0, 70)}`); s = s.slice(0, i) + b + s.slice(j); };
  work(once, cut); writeFileSync(file, crlf ? s.replaceAll('\n', '\r\n') : s);
}

edit('index.html', once => {
  once('		// The pitch every other is quoted relative to (pitch.gd:37).\n		REF_PITCH: "four-seam",\n', '');
  once('		ZONE_RING: 1.0,\n', '');
  once('	// ---- pitching_plans.gd: the situation, the intent, the aim and the choice ----', '	// ---- pitching_plans.gd: the situation and the choice ----');
});

edit('strategy-cases.mjs', (once, cut) => {
  cut('// The intent per count (pitching_plans.gd:78-85', '// The histories the `strategy` spec walks');
  cut('// Each attack-zone band\'s middle, in rings', "// The sheet's tolerance (SHEET-8 Proof)", `// The attack-zone bands, in band order (HEART 0, SHADOW 1, CHASE 2, WASTE 3): \`AttackZones.band_name(i)\` (T23's
// names, run.gd:782).
export const BANDS = ["heart", "shadow", "chase", "waste"];
// How often he throws for each band at each count, %: where MLB's pitches went on ten days of 2025 (43,550 pitches,
// Baseball Savant), as build-48/make-tables.mjs printed them. Each row adds to 99-101 (rounding).
export const BAND_SHARES = {
  "0-0": [30, 44, 20, 6], "0-1": [25, 43, 24, 8], "0-2": [16, 36, 30, 19], "1-0": [33, 43, 19, 5],
  "1-1": [27, 45, 21, 7], "1-2": [19, 39, 28, 14], "2-0": [33, 46, 17, 5], "2-1": [32, 46, 18, 4],
  "2-2": [24, 42, 24, 9], "3-0": [36, 47, 15, 3], "3-1": [36, 44, 16, 4], "3-2": [34, 44, 17, 5],
};
// Outside the heart, how often each kind goes to the side away from the batter and above the middle, %, from the same
// pitches (the eight ways' shares, a way on the line counted half).
export const SIDE_SHARES = { "four-seam": { away: 58.5, up: 66.5 }, changeup: { away: 65, up: 20 }, curveball: { away: 56.5, up: 21 } };
`);
  cut("// The Count's kinds' aim cells in KINDS order", "// PitchRoles.weights' expected probabilities");
  cut("// The measurement's run (artifacts/pitcher-measure", '// ---- TL_CASES (B1 appends below', `// Per level, this many never-swing at-bats, each pitch on its own stream keyed \`<seed>|pitch|<n>\`.
export const PITCHER_SEED = "s";
export const PITCHER_AT_BATS = 5000;
// The Leverage Index the first half is thrown at; the second half at the page's own.
export const PITCHER_MEASURE_LI = 1;

`);
  once('import { readFileSync } from "node:fs";\n\n', '\n');
  once('The band names and middles are not here: they are BAND_MIDDLES above.', 'The band names are not here: they are BANDS above.');
  once(' (metres) and the band middles (rings) (run.gd:98)', ' (metres) (run.gd:98)');
  once("(SHEET-12, the strategy spec's rows S12-S14)", "(SHEET-12, the strategy spec's row S14)");
  once('the retired miss constants removed, the pitcher rows PITCHER_*\n// and measureRow added)', 'the retired miss constants removed, the pitcher rows PITCHER_*\n// added; v48: the odds tables in place of the fixed target)');
});

edit('pitch-check.mjs', (once, cut) => {
  once('// the intent, the aim, the role weights, the draw order and the call zone.', '// the role weights, the draw order and the call zone - and the Count\'s own odds of where he throws (PitchSpots).');
  once('P0-P6, P8, P9 (P7 retired by SHEET-12)', 'P0, P1, P3-P6, P8 (P7 retired by SHEET-12, P2 and P9 by v48)');
  once(`// P9: aim_cell is given randi values lap * length + i for each cell index i and each of these laps, so the cell it
// draws must be index i whatever the lap (pitch.gd:311-313).
const DRAW_LAPS = [0, 1, 1000];
`, `// P3: the spots drawn per kind, count and zone, and how far a share may sit from its table, points (over 3 standard
// errors of the smallest group compared, and the tables' own rounding).
const SPOTS = 20000;
const SHARE_TOL = 2;
// P3: an aim may sit this far outside its band's edges, rings (the round trip through the zone cell).
const RING_TOL = 1e-9;
`);
  cut('	row("P2 intent at all 12 counts"', '	row("P4 band names and middles', `	row("P3 PitchSpots: every aim in the band drawn and off the ground, each count's bands and each kind's sides on the tables",
		() => {
			const t = tally();
			let worst = 0;
			const near = (got, want, what) => {
				worst = Math.max(worst, Math.abs(got - want));
				t.expect(Math.abs(got - want) <= SHARE_TOL, \`\${what} \${got.toFixed(1)}%, want \${want}\`);
			};
			for (const [zn, zone] of Object.entries(ZONES)) {
				for (const kind of COUNT_KINDS) {
					let out = 0, away = 0, up = 0;
					for (const name of C.COUNTS) {
						const rng = TL.PlayCount.Rng(mulberry32(C.COUNTS.indexOf(name) + 1)), bands = C.BANDS.map(() => 0);
						for (let i = 0; i < SPOTS; i++) {
							const spot = TL.PitchSpots.aim(kind, countOf(name), zone, rng, BATS_RIGHT);
							const [x, y] = TL.Pitch.zone_point(spot.aim.x, spot.aim.y, zone);
							const at = new TL.Vec2(x, y), ring = Z.ring_of(at, zone), grounded = y <= C.BALL_R_M + RING_TOL;
							bands[spot.band]++;
							t.expect(y >= C.BALL_R_M - RING_TOL && (grounded || Z.band_of(at, zone) === spot.band
								|| C.TL_CASES.BAND_EDGES.some(([e]) => Math.abs(ring - e) <= RING_TOL)),
								\`\${zn} \${kind} \${name} drew \${C.BANDS[spot.band]}, aimed at ring \${ring}, \${y} m up\`);
							if (spot.band > 0) {
								out++;
								away += x > 0;
								up += Z.to_rings(at, zone)[1] > 0;
							}
						}
						const total = C.BAND_SHARES[name].reduce((a, w) => a + w, 0);
						C.BANDS.forEach((b, i) => near(100 * bands[i] / SPOTS, 100 * C.BAND_SHARES[name][i] / total, \`\${zn} \${kind} \${name} \${b}\`));
					}
					near(100 * away / out, C.SIDE_SHARES[kind].away, \`\${zn} \${kind} away\`);
					near(100 * up / out, C.SIDE_SHARES[kind].up, \`\${zn} \${kind} up\`);
				}
			}
			// A left-handed batter's spot is the same one mirrored; a kind or count with no odds is an error.
			const draw = (right) => TL.PitchSpots.aim("curveball", countOf("1-1"), ZONES.mlb, TL.PlayCount.Rng(mulberry32(9)), right).aim;
			t.expect(draw(true).x !== 0 && draw(true).x === -draw(false).x && draw(true).y === draw(false).y, "the left-handed batter's spot is not the mirror");
			for (const [kind, name] of [["slider", "0-0"], ["curveball", "4-0"]]) {
				let threw = false;
				try { TL.PitchSpots.aim(kind, countOf(name), ZONES.mlb, TL.PlayCount.Rng(mulberry32(1)), true); } catch { threw = true; }
				t.expect(threw, \`\${kind} at \${name} has no odds and did not throw\`);
			}
			return [t.ok(), t.detail(\`zones \${Object.keys(ZONES).join(" ")}, worst share off by \${worst.toFixed(2)} points\`)];
		});

`);
  once('P4 band names and middles, the to/from-rings', 'P4 band names, the to/from-rings');
  once(`			const names = Object.keys(C.BAND_MIDDLES);
			for (let i = 0; i < names.length; i++) {
				t.expect(Z.band_name(i) === names[i] && Math.abs(Z.band_middle(i) - C.BAND_MIDDLES[names[i]]) <= T.ZONES_TOL,
					\`band \${i} is \${Z.band_name(i)} at \${Z.band_middle(i)}, want \${names[i]} at \${C.BAND_MIDDLES[names[i]]}\`);
			}
`, `			C.BANDS.forEach((name, i) => t.expect(Z.band_name(i) === name, \`band \${i} is \${Z.band_name(i)}, want \${name}\`));
`);
  once('P6 draw order: choose takes randf, randf, randi (5 situations x 2 lists)', 'P6 draw order: choose takes six randf, role, kind and the spot\'s four (5 situations x 2 lists)');
  once('log.join() === "randf,randf,randi"', 'log.join() === Array(6).fill("randf").join()');
  cut('	row("P9 the Count\'s kinds\' aim cells', "}\n\n// The point at `coord`");
});

edit('shoot.mjs', (once, cut) => {
  once("// ==== strategy: plan-8's browser rows S1-S11, Tin League's pitcher in the page (SHEET-8); S12-S14, his throw\n// (SHEET-12) ====", "// ==== strategy: plan-8's browser rows S1-S11 (S2 retired by v48), Tin League's pitcher in the page (SHEET-8); S14,\n// his throw (SHEET-12; S12 and S13 retired by v48: they held tallies thrown at the old fixed target) ====");
  once('// The shots (call C3): [balls, strikes, the intent that count gives], and how many pitch numbers a shot may search.', '// The shots (call C3): [balls, strikes, the band he throws for], and how many pitch numbers a shot may search.');
  once("[[0,2,'waste'],[1,2,'expand'],[3,0,'attack']]", "[[0,2,'waste'],[1,2,'chase'],[3,0,'heart']]");
  once('// and intent it must give) and the expected tables.', '// it must give) and the expected tables.');
  once('situation:CASES.situationAfter(count,kinds),intent:CASES.INTENT[count]}));', 'situation:CASES.situationAfter(count,kinds)}));');
  cut("  // The intents that aim as BAND_ORDER's first does", '  return JSON.stringify({cells,n:CASES.N_PER_CELL');
  once(`,aimRing:CASES.AIM_RING,aimTol:CASES.AIM_TOL,
    bands:Object.keys(CASES.BAND_MIDDLES),bandOrder:CASES.BAND_ORDER,sameAims,
    points:CASES.POINTS});`, `,bands:CASES.BANDS,bandShares:CASES.BAND_SHARES,
    points:CASES.POINTS});`);
  cut("// strategyPitcher's argument, as JSON", '// The `strategy` spec: per level');
  once("S12-S14 once, on a page seeded as the measurement; then the three shots", 'S14 once; then the three shots');
  once(`  // The row tally and the AIM_RING reading go into the page as their sources: one home each, shared with
  // pitch-check.mjs.
`, `  // The row tally goes into the page as its source: one home, shared with pitch-check.mjs.
`);
  once(`','+tallySource+','+
      CASES.aimRingError.toString()+','+pitchPlace.toString()+')');`, `','+tallySource+','+pitchPlace.toString()+')');`);
  once("await go(testPage+'?level='+CASES.PITCHER_GRID_LEVEL+'&seed='+CASES.PITCHER_SEED);", "await go(testPage+'?level=mlb&seed='+CASES.PITCHER_SEED);");
  once("strategyPitcher.toString()+')('+pitcherCases()+')')", "strategyPitcher.toString()+')('+CASES.PITCHER_AT_BATS+','+CASES.PITCHER_MEASURE_LI+')')");
  once("  for(const [b,s,intent] of STRATEGY_SHOTS) {\n    const name='strategy-'+b+'-'+s+'-'+intent;", "  for(const [b,s,band] of STRATEGY_SHOTS) {\n    const name='strategy-'+b+'-'+s+'-'+band;");
  once("JSON.stringify(intent)+','+SHOT_SEARCH_MAX", "JSON.stringify(band)+','+SHOT_SEARCH_MAX");
  once('// S1-S7 at level `key`', '// S1, S3-S7 at level `key`');
  once('// cell, situation, intent and count. Returns', '// cell, situation, band and count. Returns');
  once('`tally` (input-tally.mjs), `aimRingError` (strategy-cases.mjs) and `pitchPlace` arrive as\n// functions.', '`tally` (input-tally.mjs) and `pitchPlace` arrive as functions.');
  once('function strategyRun(cases,key,tally,aimRingError,pitchPlace) {', 'function strategyRun(cases,key,tally,pitchPlace) {');
  once('const {AttackZones:Z,Pitch,PitchingPlans:P,Units}=TL;\n  const {EXACT}=rig, {rows,row}=rig.table();', 'const {AttackZones:Z,Pitch,Units,Bat}=TL;\n  const {EXACT}=rig, {rows,row}=rig.table();');
  once('const S1=tally(), S2=tally(), S4=tally(), S7=tally();\n  const bySituation={}, byIntent={}, byAimed={}, byCount={}, roles={};', 'const S1=tally(), S4=tally(), S7=tally();\n  const bySituation={}, byBand={}, byCount={}, roles={};');
  once("      const intent=P.INTENT_NAMES[p.intent], at=where+' #'+n;\n", "      const at=where+' #'+n;\n");
  once("      S2.expect(intent===cell.intent,at+' '+intent+', want '+cell.intent);\n", '');
  cut("      // S4: the aim on AIM_RING for", '      S7.expect(p.inZone===', `      // S4: the aim lies in the band he threw for (a spot stopped at the ground may lie nearer).
      const {land,aim,aimBand}=pitchPlace(p,zone);
      S4.expect(aimBand===p.band||aim.y<=Bat.BALL_R+EXACT,at+' '+kind+' threw for '+cases.bands[p.band]+', aimed at '+
        cases.bands[aimBand]+' ['+Z.to_rings(aim,zone).join(', ')+']');
      (byBand[cell.count]??=cases.bands.map(()=>0))[p.band]++;
`);
  once("  row('S2',S2.ok(),said(S2));\n", '');
  once("  row('S4',S4.ok(),said(S4,'AIM_TOL '+cases.aimTol));\n", "  row('S4',S4.ok(),said(S4));\n");
  cut("  // S5 (SHEET-12 rulings 8-10): each (intent", '  // S6: the landing is the aim moved', `  // S5: per count, how often he threw for each band, within POINTS of MLB's shares.
  const off=Object.entries(cases.bandShares).map(([count,want])=>{
    const got=byBand[count]??[], n=got.reduce((a,x)=>a+x,0), whole=want.reduce((a,x)=>a+x,0);
    return {count,got:got.map(x=>(100*x/n).toFixed(1)).join('/'),worst:n?Math.max(...want.map((w,i)=>Math.abs(100*got[i]/n-100*w/whole))):Infinity};
  });
  row('S5',off.every(o=>o.worst<=cases.points),key+': % thrown for '+cases.bands.join('/')+': '+
    off.map(o=>o.count+' '+o.got+' (off '+o.worst.toFixed(2)+')').join(', ')+' (POINTS '+cases.points+')');
`);
  once("SHEET-12 retired the\n  // league mean it was compared with; S12 checks the throw's landing).", 'SHEET-12 retired the\n  // league mean it was compared with).');
  once('tallies:{bySituation,byIntent,roles}', 'tallies:{bySituation,byBand,roles}');
  cut('// S12-S14 on a page seeded as the measurement', '// S8 at level `key`: makePitch on a 1-1 count', `// S14: \`atBats\` never-swing at-bats at LI \`li\` and as many at the page's own LI, pitch n from 1 in each half with the
// at-bat's kinds so far, a strike iff p.inZone. Every pitch's speed is Tin's effort speed off the rated speed for the
// kind (fresh: now = rated), the effort in its range, and some effort over 1. The strikes and walks are printed.
function strategyPitcher(atBats,li) {
  const {TL,FASTBALL_MPH,makePitch}=proof, {Count,MeterLaw}=TL, {rows,row}=rig.table(), d=MeterLaw.dials();
  const speeds={}, wrong=[], halves=[];
  let over1=0, thrown=0;
  for(const extra of [[li],[]]) {
    let number=0, inZone=0, walks=0;
    for(let pa=0;pa<atBats;pa++) {
      let balls=0, strikes=0;
      const kinds=[];
      while(balls<Count.BALLS_FOR_WALK&&strikes<Count.STRIKES_FOR_OUT) {
        const p=makePitch(balls,strikes,++number,kinds,0,undefined,...extra);
        const R=FASTBALL_MPH*p.type.speedRatio, s=speeds[p.type.kind]??={rated:R,min:Infinity,max:-Infinity,sum:0,n:0};
        const inRange=p.effort>=MeterLaw.EFFORT_FLOOR&&p.effort<=MeterLaw.EFFORT_END;
        if(p.speed!==MeterLaw.mph(R,R,p.effort,d)||!inRange) {
          wrong.push(p.type.kind+' #'+number+' speed '+p.speed+' effort '+p.effort);
        }
        thrown++;
        over1+=p.effort>1;
        Object.assign(s,{min:Math.min(s.min,p.speed),max:Math.max(s.max,p.speed),sum:s.sum+p.speed,n:s.n+1});
        kinds.push(p.type.kind);
        if(p.inZone) {inZone++;strikes++} else balls++;
      }
      walks+=balls===Count.BALLS_FOR_WALK;
    }
    halves.push((extra.length?'LI '+li:"the page's LI")+' '+(100*inZone/number).toFixed(1)+'% strikes, '+(100*walks/atBats).toFixed(1)+'% walks');
  }
  row('S14',thrown>0&&!wrong.length&&over1>0,'mlb: '+thrown+' pitches: speed = MeterLaw.mph(R, R, '+
    'effort) and effort in ['+MeterLaw.EFFORT_FLOOR+', '+MeterLaw.EFFORT_END+'] '+(wrong.length?'FAILS on '+
    wrong.length+', first '+wrong.slice(0,3).join('; '):'on every one')+'; efforts over 1: '+over1+
    '; a batter who never swings: '+halves.join('; ')+'; mph min/mean/max per kind: '+Object.entries(speeds).map(([k,s])=>k+' '+
    [s.min,s.sum/s.n,s.max].map(x=>x.toFixed(2)).join('/')+' (rated '+s.rated+')').join(', '));
  return rows;
}
`);
  once('the first pitch number whose landing band is its aim\'s band, whose intent\n// must be `intent`; that pitch', 'the first pitch number thrown for `band` that also lands in it; that pitch');
  once('function strategyShot(b,s,intent,searchMax,pitchPlace) {', 'function strategyShot(b,s,band,searchMax,pitchPlace) {');
  once(`  const {AttackZones:Z,PitchingPlans:P}=TL;
  const bands=p=>{const {landBand,aimBand}=pitchPlace(p,zone);return [landBand,aimBand]};
`, `  const {AttackZones:Z}=TL, landed=p=>Z.band_name(pitchPlace(p,zone).landBand);
`);
  once(`    const q=makePitch(b,s,n,[],0), [land,aim]=bands(q);
    if(land===aim) found=q;
`, `    const q=makePitch(b,s,n,[],0);
    if(Z.band_name(q.band)===band&&landed(q)===band) found=q;
`);
  once("': no landing in its aim\\'s band in '+searchMax+' pitches');\n  if(P.INTENT_NAMES[found.intent]!==intent) {\n    throw Error('strategy shot '+b+'-'+s+': intent '+P.INTENT_NAMES[found.intent]+', want '+intent);\n  }\n", "': no pitch for the '+band+' in '+searchMax+' pitches');\n");
  once(`intent:P.INTENT_NAMES[p.intent],role:p.role,kind:p.type.kind,x:p.x,y:p.y,
    band:Z.band_name(bands(p)[0])};`, `role:p.role,kind:p.type.kind,x:p.x,y:p.y,band:landed(p)};`);
});
