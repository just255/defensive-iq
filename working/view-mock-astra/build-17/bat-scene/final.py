# bat-final.js = Astra's bat-art.js + two changes the orchestrator made after seeing it in the scene:
# the taper ends where the collision's full-radius stretch begins, and the sweet spot's glaze is stronger.
J='E:/dev/defensive-iq/working/view-mock-astra/build-17/'
s=open(J+'bat-art/bat-art.js',encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:60]); s=s.replace(a,b)
rep('const { lengthIn, sweetToTipIn, barrelRadiusIn } = bat;','const { lengthIn, sweetToTipIn, barrelRadiusIn, fullFromIn } = bat;')
rep('  const outline = new Path2D();','''  // The collision uses the full radius over the whole barrel, so the taper ends where that stretch begins.
  const full = (fullFromIn - heel) / lengthIn, ease = (full - .35) / (.718 - .35);
  for (const row of profile) {
    for (const i of [0, 2, 4]) if (row[i] > .35 && row[i] <= .718) row[i] = .35 + (row[i] - .35) * ease;
  }
  const outline = new Path2D();''')
rep('#ffecc903','#ffecc910',2); rep('#ffecc915','#ffecc94d',2); rep('#ffecc91f','#ffecc973')
open(J+'bat-final.js','w',encoding='utf-8',newline='\n').write(s)
p='E:/dev/defensive-iq/working/view-mock-astra/SHEET-17.md'
t=open(p,encoding='utf-8').read()
def r2(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:50]); t=t.replace(a,b)
r2('from `build-17/bat-art/bat-art.js`, copied into the page unchanged: the art, colors and subtle sweet spot are done. The builder owns\n   only `place(along, across)` and the three sizes.',
 'from `build-17/bat-final.js`, copied into the page unchanged: the art, colors and subtle sweet spot are done. The builder owns\n   only `place(along, across)` and the sizes `{lengthIn, sweetToTipIn, barrelRadiusIn, fullFromIn}`, where `fullFromIn` is `-Contact.BARREL_REACH` in inches. TRAP: `Bat.sweet_spot()` is a SHARE of\n   the length (index.html:1601), so `sweetToTipIn` = length x (1 - share): 7.8 in on MLB, 8.25 in on Youth.')
r2('`artifacts/SHEET-16/bat-lined-up.png` shows the placement only; its drawing code is mode \'E\' of `build-16/bat-tmp.html`.',
 'The target look is\n   `build-17/bat-scene/bat-under.png`; the page that drew it is `build-17/bat-scene/bat-tmp.html`, mode \'E\' (a mock: take its placement, not its structure).')
r2('`build-17/` except `bat-art/`','`build-17/` except `bat-art/`, `bat-scene/` and `bat-final.js`')
open(p,'w',encoding='utf-8',newline='\n').write(t)
