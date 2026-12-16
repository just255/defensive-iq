# bb-1547: the bat covers the ball. Draw order: ball, pitch marker, bat, then the tap dot.
# window.SEE = 'ring' adds a faint ring where the ball is under the bat.
J='E:/dev/defensive-iq/working/view-mock-astra/'
s=open(J+'build-17/bat-scene/bat-tmp.html',encoding='utf-8',newline='').read()
nl='\r\n' if '\r\n' in s else '\n'
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
i=s.index('    drawBat(ctx,P,{lengthIn'); j=s.index('\n',i)+1
bat=s[i:j]; s=s[:i]+s[j:]
k=s.index("    ellipse(ctx,tap.x,tap.y,4,4,'#7de3ff'")
mark="    ellipse(ctx,b.x,b.y,6.5,6.5,game.pitch.type.color,'#142430',2);ellipse(ctx,b.x,b.y,1.7,1.7,'#fff4d9');"+nl
ring="    if(window.SEE==='ring'){ctx.save();ctx.globalAlpha=.55;ellipse(ctx,b.x,b.y,r,r,null,'#fffdf5',1.4);ctx.restore();}"+nl
s=s[:k]+mark+bat+ring+s[k:]
rep("  ellipse(ctx,plate.x,plate.y,6.5,6.5,pitch.type.color,'#142430',2);","  if(!swing?.contact.contact) ellipse(ctx,plate.x,plate.y,6.5,6.5,pitch.type.color,'#142430',2);")
rep("  ellipse(ctx,plate.x,plate.y,1.7,1.7,'#fff4d9');","  if(!swing?.contact.contact) ellipse(ctx,plate.x,plate.y,1.7,1.7,'#fff4d9');")
open(J+'build-17/bat-scene/bat-over.html','w',encoding='utf-8',newline='').write(s)
m=open(J+'build-17/bat-scene/shoot-bat-tmp.mjs',encoding='utf-8').read()
a="await evaluate(\"proof.render();1\");await shot('bat-'+name);}"
assert m.count(a)==1
m=m.replace(a,"for(const see of ['plain','ring']){await evaluate(`window.SEE='${see}';proof.render();1`);await shot('bat-'+see+'-'+name);}}")
open(J+'build-17/bat-scene/shoot-bat-over.mjs','w',encoding='utf-8',newline='\n').write(m)
