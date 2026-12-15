# Independent 2D oblique ball-bat collision. Not from any game code.
# Normal: v_n' = q*vp_n + (1+q)*vb_n along the line of centers. Tangential: impulse brings the contact point toward no-slip;
# J_t = (1+et)*slip/(1/m + R^2/I + 1/Meff) , bat free to recoil with effective mass Meff and not to rotate about its long axis.
from math import *
import itertools
m=.145; R=.0369; I=.4*m*R*R; REACHIN=2.72; K=.44704; W=2*pi/60
def coll(vp,desc,rpm,vb,att,off,q,et,Meff,mu=9,Ib=None):
    th=asin(off/REACHIN); n=(cos(th),sin(th)); t=(-sin(th),cos(th))
    d=radians(desc); a=radians(att)
    P=(-vp*K*cos(d),-vp*K*sin(d)); B=(vb*K*cos(a),vb*K*sin(a))
    dot=lambda u,v:u[0]*v[0]+u[1]*v[1]
    # w>0 = counterclockwise seen with outfield to the right = backspin on a ball moving right
    # pitch backspin: ball moves left, top moves backward(right) -> clockwise -> w<0
    w=-rpm*W
    vn=q*(-dot(P,n))+(1+q)*dot(B,n)
    # contact point r=-R n ; w x r = w*(-R)*(zhat x n)= -wR*t
    slip=dot(P,t)-w*R-dot(B,t)
    rb=.0333
    inv=1/m+R*R/I+1/Meff+(rb*rb/Ib if Ib else 0)
    J=-(1+et)*slip/inv
    Jn=m*(vn-dot(P,n))
    if abs(J)>mu*Jn: J=copysign(mu*Jn,J)
    vt=dot(P,t)+J/m
    w2=w+(-R)*J/I   # torque r x J t = -R*J (n x t = +1)
    vx=vn*n[0]+vt*t[0]; vy=vn*n[1]+vt*t[1]
    return hypot(vx,vy)/K,degrees(atan2(vy,vx)),w2/W
T=[('fastball max dist',85.8,6,2000,18.8,1.09,100.6,29.6,2421),
   ('curve max dist',70.7,10,-2000,17.8,1.03,100.4,30.3,2285),
   ('tee max dist',0,0,0,25.0,1.60,88.4,33.3,1212),
   ('HR optimum',86,6,2000,24,1.05,101,29.5,None),
   ('hit optimum',86,6,2000,10,.50,100,12,None)]
def game(vp,desc,rpm,vb,att,off):  # the Count's launch; exit by its q at this bat, cos phi
    return att+1.1*degrees(asin(off/2.756))
def tin(att,off): return 28*off-6+.6*att
if __name__=='__main__':
    # fit q (exit speed), et (tangential) and bat rotation on the 5 points
    best=None
    for et in [x/20 for x in range(-20,11)]:
        for Ib in (None,4.0e-5*8,1.5e-4,4e-4):
            for q in (.18,.19,.2,.21,.22):
                e=0
                for nme,vp,d,r,a,o,ev,la,sp in T:
                    qq=q if vp!=70.7 else q+.02
                    x=coll(vp,d,r,70,a,o,qq,et,.75,Ib=Ib)
                    e+=((x[1]-la)/1.5)**2+((x[0]-ev)/1.5)**2+(((x[2]-sp)/250)**2 if sp else 0)
                if best is None or e<best[0]: best=(e,et,Ib,q)
    print('best',best)
    e,et,Ib,q=best
    print('%-18s %-22s %-24s %-9s %-9s'%('case','Nathan EV/LA/rpm','independent','Count LA','Tin LA'))
    for nme,vp,d,r,a,o,ev,la,sp in T:
        x=coll(vp,d,r,70,a,o,q if vp!=70.7 else q+.02,et,.75,Ib=Ib)
        print('%-18s %5.1f %5.1f %5s      %5.1f %5.1f %6.0f      %5.1f     %5.1f'%(nme,ev,la,sp,*x,game(0,0,0,0,a,o),tin(a,o)))
    print('attack 0 (Tin notes: .5 in -> 98 mph, 8 deg; 1.0 in -> 96, 22)',[tuple(round(v,1) for v in coll(86,6,2000,70,0,o,q,et,.75,Ib=Ib)) for o in (.5,1)])
    for et2 in (-1,-.5,0): print('et',et2,[tuple(round(v,1) for v in coll(c[1],c[2],c[3],70,c[4],c[5],.2,et2,.75)) for c in T])
