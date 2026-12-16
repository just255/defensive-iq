p='E:/dev/defensive-iq/working/view-mock-astra/SHEET-17.md'
t=open(p,encoding='utf-8').read()
def r(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:60]); t=t.replace(a,b)
r('10. **The bat is behind the ball:** order is bat, then the ball at true size (`Bat.BALL_R`) at the crossing, then the tap line and dot, then today\'s pitch marker on top.',
  '10. **The bat covers the ball** (bb-1547, newer than bb-1546: "The ball is still behind the bat, the bat should cover the ball"; contact is on the pitcher\'s side of the bat). On contact the order is the\n    ball at true size (`Bat.BALL_R`) at the crossing, today\'s pitch marker, the bat, then the tap line and dot. On a miss or a take the pitch marker draws as today.')
r('drawn before the ball. Taps','drawn after the ball and the pitch marker, so it covers them. Taps')
r('untilted; bat over the ball','untilted; ball over the bat')
r('`build-17/bat-scene/bat-under.png`; the page that drew it is `build-17/bat-scene/bat-tmp.html`','`build-17/bat-scene/over/bat-plain-under.png`; the page that drew it is `build-17/bat-scene/bat-over.html`')
open(p,'w',encoding='utf-8',newline='\n').write(t)
