/* Run in the built lab page (DevTools or evaluate_script): the page's own real-physics code against Nathan's swings, and a sweep. */
() => {
  const bat = () => new TL.Bat(), z = lab.sweetOf(bat()), RPM = Math.PI / 30, ms = TL.Units.ms, out = {};
  const T = [['fastball', 85.8, 6, 2000, 18.8, 1.09, '100.6/29.6/2421'], ['curveball', 70.7, 10, -2000, 17.8, 1.03, '100.4/30.3/2285'],
    ['home run', 86, 6, 2000, 24, 1.05, '101/29.5'], ['line drive', 86, 6, 2000, 10, 0.5, '100/12'], ['tee', 0, 0, 0, 25, 1.6, '88.4/33.3/1212'],
    ['level .5', 86, 6, 2000, 0, 0.5, '98/8'], ['level 1', 86, 6, 2000, 0, 1, '96/22']];
  out.nathan = T.map(([n, vp, d, r, a, o, want]) => { const c = lab.strike(bat(), z, ms(70), { vp: ms(vp), attack: a, descent: -d, spinIn: r * RPM, off: o / 2.756 }); return `${n}: want ${want} got ${c.mph.toFixed(1)}/${c.launch.toFixed(1)}/${(c.back / RPM).toFixed(0)}`; });
  // MLB's published maximum exit speed for a swing and a pitch (mlb.com glossary, Squared-Up Rate): the best contact there is.
  const best = (vb, mph) => { const p = lab.pathOf({ ...lab.fresh(), mph }); let m = 0; for (let a = -5; a <= 25; a += 2.5) for (let o = -0.3; o <= 0.31; o += 0.1) m = Math.max(m, lab.strike(bat(), z, ms(vb), { vp: p.v, attack: a, descent: p.descent, spinIn: p.path.spin_in(), off: o }).mph); return m; };
  out.mlb = [[75.6, 98.8, 113.4], [78.6, 98.4, 117.4], [67, 77.2, 98.7]].map(([b, v, want]) => `${b} on ${v}: want ${want} got ${best(b, v).toFixed(1)}`);
  out.top = [60, 70, 75, 80, 84, 90, 100].map(b => `${b}: ${best(b, 95).toFixed(1)}`);
  const show = s => { const r = lab.hit(s); return `${r.c.kind} ${r.ev.toFixed(1)} mph ${r.la.toFixed(1)} deg ${(r.rpm ?? 0).toFixed(0)} rpm dir ${r.dir.toFixed(0)} ${(r.carry ?? 0).toFixed(0)} ft${r.over ? ' HR' : ''}`; };
  const go = (over, off, level) => { const q = { ...lab.fresh(level), ...over }; lab.setOff(q, off); return q; };
  out.offset = [-1.5, -0.8, 0, 0.4, 0.8, 1, 1.2, 1.4, 1.7, 1.9].map(o => `${o} in: ${show(go({}, o))}`);
  out.batSpeed = [60, 65, 70, 75, 80, 85].map(v => `${v}: ${show(go({ bat: v }, 1.1))}`);
  // No limits in Physics: the far ends of the timing, the spray, the tilt and a thin touch.
  out.ends = [['thin under', {}, 2.6], ['thin over', {}, -2.6], ['tilt 70', { tilt: -70 }, 1.1], ['tilt 5', { tilt: -5 }, 1.1]].map(([n, q, o]) => `${n}: ${show(go(q, o))}`);
  for (const dt of [-85, 85]) { const q = go({ dt }, 1.1); lab.setBar(q, 0); out.ends.push(`${dt} ms: ${show(q)}`); }
  out.sets = Object.keys(lab.SETS).map(k => `${k}: ${show(go(lab.SETS[k], 1.1))}`);
  out.barrel = [-4.5, -3, 0, 3, 4.5].map(b => { const q = go({}, 1.1); lab.setBar(q, b); return `${b} in: ${show(q)}`; });
  out.pull = [-75, -45, -30, 0, 30, 45].map(d => `${d} deg ${(100 * lab.pullOf(d)).toFixed(1)}%`);
  out.weight = [24, 28, 32, 36, 40].map(oz => `${oz} oz: ${lab.batMph(go({ oz }, 1)).toFixed(1)} bat, ${show(go({ oz }, 1))}`);
  out.direction = [-30, 0, 30].map(dt => `${dt} ms: ${show(go({ dt }, 1.1))}`);
  out.levels = ['youth', '13u', 'hs', 'mlb'].map(l => `${l}: ${show(go({}, 1.1, l))}`);
  out.room = [0, 25, 50, 100].map(plane => `timing ${plane}%: ` + [5, 9, 12, 16].map(attack => `${attack} deg ${lab.room(go({ plane, attack }, 1))}`).join(', '));
  return out;
}
