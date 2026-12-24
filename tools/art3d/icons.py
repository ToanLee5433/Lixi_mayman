import sys,time;sys.path.insert(0,'/tmp/w/b3')
from lib import *
F='/tmp/w/b3/f.ttf'
def X(n,c,r=.35,**k):return mat(n,c,r,**({'coat':.5}|k))
def wheel3d(m,e,R_=1.25):
    cols=['#e0141f','#ffc12a','#0f8a55','#ff7fa6','#1f56b8','#fff1d6','#e0141f','#ffc12a']
    n=8
    for i in range(n):
        p=[(0,0)]+[(R_*.9*math.sin(R(45*i+a*45/8)),R_*.9*math.cos(R(45*i+a*45/8))) for a in range(9)]
        flat(p,.12,X('w%d'%(i%6 if i<6 else (0 if i==6 else 1)),cols[i]),e,bev=.012)
    torus((0,0,0),R_,.13,m['gold'],e,rot=(90,0,0));torus((0,-.08,0),R_*.9,.03,m['gold'],e,rot=(90,0,0))
    for i in range(16):
        a=R(22.5*i);ball((R_*math.sin(a),-.13,R_*math.cos(a)),.055,mat('bulb','#fff6d8',.3,emit=3,emitcol='#ffe2a0'),e,seg=12)
    cyl((0,-.12,0),.3,.16,m['gold'],e,rot=(90,0,0),bev=.05);ball((0,-.2,0),(.2,.1,.2),m['red'],e)
    flat([(-.17,.24),(.17,.24),(0,-.2)],.12,m['red'],e,loc=(0,-.16,R_+.12),bev=.05)
def ticket(m,e,loc=(0,0,0),rot=(0,0,0),col='#ffc12a',sc=1):
    q=empty(loc,rot,sc,e);flat(rrect(1.9,1.1,.12),.07,X('tk'+col,col),q,bev=.02);flat(rrect(1.05,.46,.06),.03,mat('sil','#c9ccd6',.25,.9),q,loc=(-.28,-.07,-.08),bev=.01)
    for x in(-.52,-.28,-.04):cyl((x,-.1,-.08),.13,.03,m['gold'],q,rot=(90,0,0),bev=.01)
    text('VÉ LỘC',F,.26,.012,.006,m['deep'],q,loc=(-.28,-.06,.33));cyl((.62,-.07,0),.22,.05,m['red'],q,rot=(90,0,0),bev=.015);flower(m,q,(.62,-.11,0),r=.17,kind='mai')
def head(m,e,loc,hair,skin='#ffd9b8',glasses=False,s=1,acc='#e0141f',mood=1):
    q=empty(loc,(0,0,0),s,e);sk=mat('sk'+skin,skin,.5,sss=.3);H=X('hr'+hair,hair,.5)
    ball((0,0,0),.5,sk,q);ball((0,.08,.12),(.53,.5,.48),H,q);ball((0,-.05,-.06),(.47,.47,.42),sk,q)
    for x in(-.17,.17):
        ball((x,-.49,-.02),(.045,.03,.06),m['black'],q,seg=16);ball((x*1.7,-.43,-.14),(.08,.04,.05),m['pink'],q,seg=16)
        if glasses:torus((x,-.52,-.02),.125,.018,m['gold'],q,rot=(90,0,0))
    if mood>0:tube([(-.12,-.49,-.17),(0,-.5,-.24),(.12,-.49,-.17)],.022,m['mouth'],q)
    else:tube([(-.11,-.49,-.24),(0,-.5,-.18),(.11,-.49,-.24)],.022,m['mouth'],q)
    lathe([(.02,-1.25),(.62,-1.25),(.62,-1.1),(.45,-.7),(.22,-.42)],X('cl'+acc,acc),q,scale=(1,.8,1));return q
def bubble(m,e,loc,t,col,s=1):
    q=empty(loc,(0,0,0),s,e);flat(rrect(1,.72,.2),.16,X('bb'+col,col),q,bev=.06);flat([(-.12,.1),(.16,.1),(-.02,-.2)],.12,X('bb'+col,col),q,loc=(-.05,0,-.42),bev=.03);text(t,F,.6,.03,.015,m['white'],q,loc=(0,-.16,.0))
def die(m,e,loc,rot,s=1,col='#fff6e8',pip=None):
    q=empty(loc,rot,s,e);box((0,0,0),(1,1,1),X('d'+col,col,.25),q,bev=.16,seg=6);P=pip or m['red']
    D={1:[(0,0)],2:[(-.22,.22),(.22,-.22)],3:[(-.25,.25),(0,0),(.25,-.25)],5:[(-.25,.25),(.25,.25),(0,0),(-.25,-.25),(.25,-.25)]}
    for f,(ax,n) in enumerate((('y',5),('x',3),('z',1))):
        for a,b in D[n]:
            l={'y':(a,-.5,b),'x':(.5,a,b),'z':(a,b,.5)}[ax];sc=.17 if n==1 else .1;ball(l,{'y':(sc,.035,sc),'x':(.035,sc,sc),'z':(sc,sc,.035)}[ax],P,q,seg=20)
def I_wheel(m,e):
    wheel3d(m,empty((0,0,.1),(0,0,-16),1,e));cyl((.05,.25,-1.35),.75,.2,m['red'],e,bev=.06);cyl((.05,.3,-.8),.12,1.1,m['gold'],e)
def I_boc(m,e):
    for i,(c,r) in enumerate(((X('lxg','#0e7a52'),-26),(X('lxy','#ffb21c'),24),('red',-3))):lixi(m,e,(.55*math.sin(R(r))*1.2,-.18*i,-.05-.1*abs(r)/20),(0,r,0),1.35,col=c,font=F)
    for x,z,r in((-1.1,-1,.25),(.95,-1.05,.3),(1.25,-.75,.2)):coin(m,e,(x,-.6,z),(70,20*x,0),r)
def I_cao(m,e):
    ticket(m,e,(.1,.15,.35),(0,14,-10),'#ff86a8',1.1);ticket(m,e,(-.05,-.2,-.25),(0,-9,-14),'#ffc12a',1.2);coin(m,e,(.95,-.75,-.75),(70,0,30),.42)
def I_anh(m,e):
    q=empty((0,0,-.1),(0,0,-22),1,e);box((0,0,0),(2,.8,1.3),X('cam','#e0141f'),q,bev=.18,seg=6);box((0,-.02,.22),(2.02,.8,.2),m['gold'],q,bev=.05);box((-.1,0,.72),(.8,.6,.32),X('cam','#e0141f'),q,bev=.1)
    cyl((0,-.5,-.05),.5,.35,m['gold'],q,rot=(90,0,0),bev=.05);cyl((0,-.68,-.05),.42,.25,m['black'],q,rot=(90,0,0),bev=.05);ball((0,-.76,-.05),(.32,.12,.32),mat('lens','#1a2a66',.04,coat=1),q);ball((-.12,-.88,.08),(.07,.03,.07),m['white'],q,seg=12)
    ball((.72,-.4,.48),(.1,.06,.1),mat('fl','#fff6d8',.3,emit=2),q);cyl((.7,0,.74),.16,.16,m['gold'],q,bev=.03)
    p=empty((.85,.5,.75),(0,16,-8),1,e);flat(rrect(1,1.15,.05),.05,m['white'],p,bev=.015);flat(rrect(.8,.75,.03),.02,X('ph','#ffc9d6'),p,loc=(0,-.05,.1),bev=.005);head(m,p,(-.17,-.1,.12),'#2a1a14',s=.32);head(m,p,(.19,-.1,.08),'#5a3a24',s=.28,acc='#1f56b8')
def scroll(m,e,ch,col='red',z=0):
    flat(rrect(1.3,1.75,.03),.05,m[col],e,loc=(0,0,z),bev=.01);tube([(x,-.05,q) for x,q in rrect(1.12,1.55,.05,3)],.012,m['gold'],e,cyclic=True)
    for s in(-1,1):cyl((0,0,z+s*.92),.1,1.5,m['gold'],e,rot=(0,90,0),bev=.03);[ball((x*.8,0,z+s*.92),.13,m['deep'],e,seg=20) for x in(-1,1)]
    text(ch,F,.95,.02,.01,m['gold'],e,loc=(0,-.05,z))
def brush(m,e,loc,rot,s=1):
    q=empty(loc,rot,s,e);cyl((0,0,.7),.075,1.5,X('bamb','#8a4a20'),q,bev=.02);cyl((0,0,1.48),.09,.1,m['gold'],q,bev=.02);cyl((0,0,-.08),.1,.16,m['gold'],q,bev=.02);lathe([(.09,0),(.15,-.12),(.13,-.28),(.05,-.45),(.005,-.55)],m['black'],q,loc=(0,0,-.14))
def I_chu(m,e):
    q=empty((-.15,0,.05),(0,-6,-14),1,e);scroll(m,q,'TÀI');brush(m,e,(.75,-.6,-.15),(0,32,0),1.05)
def I_que(m,e):
    lathe([(.02,-1),(.62,-1),(.68,-.92),(.72,.25),(.72,.35),(.62,.35),(.6,.1),(.02,.1)],m['red'],e);torus((0,0,-.8),.68,.04,m['gold'],e);torus((0,0,.3),.68,.05,m['gold'],e);flower(m,e,(0,-.76,-.28),(0,0,0),.34,'mai')
    for i,(a,b) in enumerate(((-24,5),(-13,-9),(-3,7),(8,-6),(17,8),(27,-2))):
        q=empty((a*.016,b*.02,.2),(-b,a,0),1,e);box((0,0,.55),(.16,.05,1.25),X('stick','#ffd98a',.5),q,bev=.02);box((0,0,1.08),(.165,.055,.22),m['red'],q,bev=.02)
def I_thiep(m,e):
    q=empty((0,0,-.2),(0,0,-14),1,e);flat(rrect(2.1,1.4,.1),.1,m['red'],q,loc=(0,.1,0));flat(rrect(1.7,1.4,.05),.04,m['cream'],q,loc=(0,0,.5),bev=.01)
    h=[(.36*.062*16*math.sin(R(t))**3,.36*.062*(13*math.cos(R(t))-5*math.cos(R(2*t))-2*math.cos(R(3*t))-math.cos(R(4*t)))) for t in range(0,360,10)];flat([(x*1.05,z*1.05) for x,z in h],.1,m['red'],q,loc=(0,-.08,.72),bev=.05)
    flat([(-1,-.68),(1,-.68),(1,.6),(0,-.2),(-1,.6)],.08,m['red'],q,loc=(0,-.12,0),bev=.02);tube([(-1,-.19,.6),(0,-.19,-.2),(1,-.19,.6)],.02,m['gold'],q);flower(m,e,(.95,-.45,-.75),(0,20,0),.42,'mai');flower(m,e,(.45,-.5,-.95),(0,-10,20),.26)
def I_thach(m,e):
    die(m,e,(-.42,0,-.35),(14,-12,-32),1.25);die(m,e,(.72,.15,.5),(-22,28,18),.9,'#e0141f',m['white']);coin(m,e,(.75,-.6,-.9),(70,10,0),.36)
def I_hohang(m,e):
    head(m,e,(-.62,.1,-.02),'#d9d9e4',glasses=True,s=1.05,acc='#7a2a8a');head(m,e,(.68,-.1,-.2),'#2a1a14',s=.98,mood=-1);bubble(m,e,(-.35,-.15,1.05),'?','#e0141f',.95);bubble(m,e,(.9,-.2,.75),'...','#1f56b8',.6)
def I_chiso(m,e):
    for i,c in enumerate(('#0f8a55','#8ac43a','#ffc12a','#ff8a1c','#e0141f')):
        a0,a1=180-36*i,180-36*(i+1);p=[(1.3*math.cos(R(a0+(a1-a0)*k/8)),1.3*math.sin(R(a0+(a1-a0)*k/8))) for k in range(9)]+[(.78*math.cos(R(a1+(a0-a1)*k/8)),.78*math.sin(R(a1+(a0-a1)*k/8))) for k in range(9)];flat(p,.3,X('gg'+c,c),e,loc=(0,0,-.55),bev=.03)
    q=empty((0,-.3,-.5),(0,38,0),1,e);flat([(-.09,0),(.09,0),(.02,1.05),(-.02,1.05)],.08,m['deep'],q,bev=.02);cyl((0,-.3,-.5),.2,.2,m['gold'],e,rot=(90,0,0),bev=.06);box((0,0,-.78),(2.9,.6,.3),m['gold'],e,bev=.1)
def I_ve(m,e):
    q=empty((-.1,0,.05),(0,-22,-24),1,e)
    o=lathe([(.24,-.6),(.3,-.1),(.45,.45),(.75,.95),(.98,1.15),(1.02,1.2),(.92,1.16),(.68,.95),(.36,.45),(.02,.3)],m['red'],q,loc=(-.3,0,0));o.rotation_euler=(R(0),R(90),0)
    t=torus((.9,0,0),.98,.06,m['gold'],q,rot=(0,90,0));cyl((-.95,0,0),.3,.4,m['gold'],q,rot=(0,90,0),bev=.08);tube([(-.55,0,-.2),(-.6,-.02,-.75),(-.25,0,-.75),(-.2,0,-.3)],.08,m['deep'],q)
    for x,z,s in((1.15,.95,.8),(.55,1.3,.6)):
        n=empty((x,-.4,z),(0,8,0),s,e);ball((0,0,0),(.19,.12,.14),m['gold'],n);tube([(.16,0,.03),(.16,0,.62),(.42,0,.46)],.04,m['gold'],n)
def I_batlac(m,e):
    C=X('china','#f4f7ff',.12,coat=1);B=X('cob','#1f4fb0',.2)
    lathe([(.02,-.18),(.7,-.18),(1.3,.02),(1.34,.08),(1.2,.06),(.7,-.06),(.02,-.06)],C,e,loc=(0,0,-.8));torus((0,0,-.74),1.28,.035,B,e)
    q=empty((-.28,.25,.38),(0,-24,0),1,e);lathe([(1.0,-.6),(1.02,-.5),(.95,0),(.7,.42),(.35,.6),(.02,.64)],C,q);torus((0,0,-.5),1.02,.05,B,q);torus((0,0,.62),.26,.07,B,q);torus((0,0,.05),.965,.02,B,q)
    for i in range(5):a=R(-140+25*i);flower(m,q,(.99*math.cos(a),.99*math.sin(a),-.22),(0,0,math.degrees(a)+90),.0001) if False else ball((.985*math.cos(a),.985*math.sin(a),-.2),(.09,.09,.09),B,q,seg=12)
    die(m,e,(.55,-.6,-.55),(0,0,25),.42);die(m,e,(.98,-.35,-.52),(0,0,-20),.4,'#e0141f',m['white']);die(m,e,(.2,-.85,-.55),(0,0,55),.38,'#ffc12a')
def I_loto(m,e):
    q=empty((-.15,.1,.1),(0,-8,-14),1,e);flat(rrect(2,2,.1),.12,m['cream'],q);C=[X('lr','#e0141f'),X('ly','#ffc12a'),X('lg','#0f8a55')]
    for i in range(4):
        for j in range(4):
            if (i*3+j*5)%4!=1:flat(rrect(.4,.4,.05),.04,C[(i+j)%3] if (i+2*j)%3==0 else m['white'],q,loc=(-.7+.467*i,-.09,.7-.467*j),bev=.012)
    for x,y,z,c,t in((.75,-.7,-.7,C[0],'27'),(.05,-.85,-.95,C[2],'9'),(1.15,-.5,.05,C[1],'68')):ball((x,y,z),.36,c,e);cyl((x,y-.33,z),.21,.06,m['white'],e,rot=(90,0,0),bev=.02);text(t,F,.24,.01,.003,m['black'],e,loc=(x,y-.37,z))
def I_banquan(m,e):
    q=empty((0,0,-.1),(26,0,-12),1,e);W=X('wd','#a4632c',.45);D=X('wd2','#6b3a18',.5);flat(rrect(2.9,1.5,.7,14),.28,W,q,bev=.08)
    rnd=random.Random(2);J=[X('sr','#e0141f',.15),X('sg','#17a567',.15),X('sb','#2a6ad6',.15),X('sy','#ffc12a',.15)]
    for i in range(3):
        for j in range(2):
            x=-.55+.55*i;z=.32-.64*j;ball((x,-.16,z),(.23,.07,.25),D,q)
            for k in range(4):ball((x+rnd.uniform(-.1,.1),-.27,z+rnd.uniform(-.12,.12)),.075,J[rnd.randrange(4)],q,seg=16)
    for s in(-1,1):ball((s*1.1,-.16,0),(.22,.07,.55),D,q);ball((s*1.1,-.3,0),(.15,.12,.2),J[0 if s<0 else 1],q)
def I_nhip(m,e):
    lathe([(.02,-.75),(.8,-.75),(1.02,-.3),(1.05,0),(1.02,.3),(.8,.75),(.02,.75)],m['red'],e,scale=(1.05,1.05,1),loc=(0,0,-.3));cyl((0,0,.48),.86,.08,m['cream'],e,bev=.03);torus((0,0,.44),.87,.07,m['gold'],e);torus((0,0,-1.03),.87,.07,m['gold'],e)
    for i in range(20):a=R(18*i);ball((.93*math.cos(a),.93*math.sin(a),.3),.045,m['gold'],e,seg=10)
    flower(m,e,(0,-1.12,-.3),(0,0,0),.4,'mai')
    for s in(-1,1):q=empty((s*.35,-.3,.95),(20,s*50,0),1,e);cyl((0,0,.35),.06,1.3,X('stk','#c98a3c'),q,bev=.02);ball((0,0,-.33),.14,m['gold'],q)
def I_dovui(m,e):
    lantern(m,e,(0,0,.1),1.0,kind='red');text('?',F,1.5,.05,.03,m['gold'],e,loc=(0,-1.12,.1))
def fruit_tray(m,e):
    C=X('china','#f4f7ff',.12,coat=1);B=X('cob','#1f4fb0',.2);lathe([(.02,-.5),(.55,-.5),(.45,-.3),(.6,-.18),(1.2,.05),(1.3,.18),(1.2,.16),(.6,0),(.02,-.02)],C,e,loc=(0,0,-.72));torus((0,0,-.56),1.26,.035,B,e)
    G=X('buoi','#8cc63a',.4,bump=(60,.15));O=X('cam2','#ff8a14',.38,bump=(70,.2));Yy=X('xoai','#ffc12a',.35)
    ball((0,.15,.12),(.62,.6,.66),G,e);cyl((0,.15,.8),.05,.15,m['bark'],e);ball((.2,.1,.88),(.24,.03,.1),m['leaf'],e,rot=(0,-25,0))
    for x,y,z in((-.72,-.35,-.35),(-.28,-.7,-.4),(.8,-.3,-.35)):ball((x,y,z),.33,O,e);ball((x,y-.02,z+.32),(.05,.05,.03),m['leaf'],e,seg=10)
    ball((.32,-.68,-.32),(.42,.3,.28),Yy,e,rot=(0,-20,0));ball((-.85,.2,.05),(.33,.33,.38),X('tl','#e8295f'),e);[ball((-.85+.33*math.cos(R(a)),.2+.33*math.sin(R(a)),.05+.1*(k%3-1)),(.05,.05,.13),m['leaf'],e,rot=(0,30*math.cos(R(a)),0),seg=10) for k,a in enumerate(range(0,360,40))]
    ball((.8,.2,.1),(.33,.33,.36),X('du','#0f8a55'),e)
def I_nguqua(m,e):fruit_tray(m,e)
def I_but(m,e):
    q=empty((-.1,0,0),(0,4,-12),1,e);scroll(m,q,'PHÚC' if False else 'AN');brush(m,e,(-.75,-.6,-.1),(0,-30,0),1.0)
    lathe([(.02,-.1),(.42,-.1),(.46,.1),(.38,.12),(.34,0),(.02,0)],m['black'],e,loc=(.85,-.6,-1.05))
def I_phao(m,e):
    q=empty((-.35,0,-.45),(0,26,0),1,e);cyl((0,0,0),.3,1.2,m['red'],q,bev=.03);cyl((0,0,.82),.36,.46,m['gold'],q,r2=.03,bev=.02);torus((0,0,-.35),.305,.04,m['gold'],q);torus((0,0,.35),.305,.04,m['gold'],q);cyl((.0,0,-1.05),.04,1,X('stk','#c98a3c'),q,bev=.01);flower(m,q,(0,-.34,0),r=.24,kind='mai')
    for i in range(12):
        a=R(30*i);r0,r1=.26,(.72 if i%2 else .52);c=mat('s%d'%(i%3),('#ffd24a','#ff5a7a','#4ad6c0')[i%3],.4,emit=1.5);tube([(.75+r0*math.cos(a),.2,.75+r0*math.sin(a)),(.75+r1*math.cos(a),.2,.75+r1*math.sin(a))],.045,c,e);ball((.75+(r1+.1)*math.cos(a),.2,.75+(r1+.1)*math.sin(a)),.065,c,e,seg=12)
if __name__=='__main__':
    names=sys.argv[1:] or [k[2:] for k in globals() if k.startswith('I_')]
    import traceback
    for n in names:
        t=time.time();s=reset();m=M();studio(1.05);e=empty((0,0,0),(0,0,0),1);
        try:globals()['I_'+n](m,e)
        except Exception:traceback.print_exc();continue
        cam((0,-11,2.6),(0,0,0),92);render(f'/tmp/w/b3/a/i-{n}.png',560,560,40);print('DONE',n,round(time.time()-t,1),flush=True)
