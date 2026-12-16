import os
J='E:/dev/defensive-iq/working/view-mock-astra/'
art=open(J+'build-17/bat-art/bat-art.js',encoding='utf-8').read().replace('export function','function')
def rep(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:60]); return s.replace(a,b)
art=rep(art,'const { lengthIn, sweetToTipIn, barrelRadiusIn } = bat;','const { lengthIn, sweetToTipIn, barrelRadiusIn, fullFromIn } = bat;')
art=rep(art,'  const outline = new Path2D();','''  // The collision uses the full radius over the whole barrel, so the taper ends where that stretch begins.
  const full = (fullFromIn - heel) / lengthIn, ease = (full - .35) / (.718 - .35);
  for (const row of profile) for (const i of [0, 2, 4]) if (row[i] > .35 && row[i] <= .718) row[i] = .35 + (row[i] - .35) * ease;
  const outline = new Path2D();''')
h=open(J+'build-16/bat-tmp.html',encoding='utf-8',newline='').read()
nl='\r\n' if '\r\n' in h else '\n'
a=h.index('    const prof=[[-25.5,.95]'); b=h.index('    const b=screen(v(c.x,c.y,0)),e=',a)
new='''    const K=TL.Bat.of_batter(batterFor(L)), len=K.length/IN, tip=len*(1-K.sweet_spot());
    drawBat(ctx,P,{lengthIn:len,sweetToTipIn:tip,barrelRadiusIn:TL.Bat.BAT_R/IN,fullFromIn:-TL.Contact.BARREL_REACH/IN});
'''.replace('\n',nl)
h=h[:a]+new+h[b:]
m=h.index('function drawSweetSpot')
h=h[:m]+art.replace('\n',nl)+nl+h[m:]
h=h.replace("ctx.globalAlpha=.8;ellipse(ctx,b.x,b.y,r,r,'#fffdf5'","ctx.globalAlpha=1;ellipse(ctx,b.x,b.y,r,r,'#fffdf5'")
open(J+'bat-tmp.html','w',encoding='utf-8',newline='').write(h)
