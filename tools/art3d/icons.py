# Biểu tượng trang chủ, bản chi tiết.  python icons.py [tên...]   Z=.6 Q=16 để thử nhanh
import time,os
from de import *
from de import _obj,bmesh,_bao

F='/tmp/art3d/f.ttf';FP='/tmp/art3d/phudu-900.ttf'
X=lambda n,c,r=.3,**k:mat(n,c,r,**({'coat':.6}|k))
def den_bong():return mat('bulb','#fff6d8',.3,emit=3,emitcol='#ffe2a0')
def sao(m,e,loc,s,c='gold'):
    P=[((1 if i%2==0 else .30)*s*math.sin(R(45*i)),(1 if i%2==0 else .30)*s*math.cos(R(45*i))) for i in range(8)];flat(P,.03,mat('sao','#ffe9a0',.25,emit=.9,emitcol='#ffd45a'),e,loc=loc,bev=.02)
def buttre(m,e,loc,rot,s=1):
    q=empty(loc,rot,s,e);B=go('truc','#b8763a','#7a4118',3,axis='Z');n=30
    lathe([(.066,0),(.074,.03),(.07,.42),(.082,.45),(.07,.48),(.068,.92),(.080,.95),(.068,.98),(.062,1.4),(.03,1.44)],B,q,seg=40)
    cyl((0,0,1.45),.05,.08,m['gold'],q,bev=.02);torus((0,0,1.53),.045,.014,m['gold'],q,rot=(90,0,0));tube([(0,0,1.57),(.10,-.02,1.62),(.17,0,1.50),(.18,0,1.36)],.012,m['red'],q)
    lathe([(.07,.02),(.105,-.01),(.115,-.14),(.09,-.18)],m['gold'],q);torus((0,0,-.05),.112,.012,m['goldr'],q);LG=mat('longbut','#1a1012',.55,sheen=.5)
    lathe([(.09,-.16),(.15,-.28),(.135,-.44),(.065,-.62),(.004,-.78)],LG,q)
    for k in range(14):a=R(360*k/14);tube([(.10*math.cos(a),.10*math.sin(a),-.18),(.152*math.cos(a),.152*math.sin(a),-.30),(.125*math.cos(a),.125*math.sin(a),-.47),(.01,0,-.77)],.011,mat('soi','#3a2a2c',.4),q,res=3)
def I_wheel(m,e):
    q=empty((0,0,.16),(0,0,0),1,e);C=[('v0','#d40a16'),('v1','#ffb824'),('v2','#0f8a5c'),('v3','#fff0d2'),('v4','#d40a16'),('v5','#ffb824'),('v6','#1c4fae'),('v7','#ff86a6')];W=empty((0,0,0),(0,-11,0),1,q)
    for i in range(8):
        p=[(0,0)]+[(1.16*math.sin(R(45*i+a*45/12)),1.16*math.cos(R(45*i+a*45/12))) for a in range(13)];flat(p,.10,X(C[i][0],C[i][1],.28),W,bev=.012)
        a=R(45*i);tube([(.2*math.sin(a),-.075,.2*math.cos(a)),(1.14*math.sin(a),-.075,1.14*math.cos(a))],.017,m['gold'],W)
        a=R(45*i+22.5);t=(.80*math.sin(a),-.10,.80*math.cos(a));d=math.degrees(a)
        k=i%4
        if k==0:xu(m,W,t,(90,d,0),.19)
        elif k==1:baolixi(m,W,(t[0],-.10,t[2]),(0,d,0),.34,i=0,day=False)
        elif k==2:bong(m,W,t,(0,d,0),.23,'mai')
        else:bong(m,W,t,(0,d,0),.23,'dao')
        ball((.46*math.sin(a),-.07,.46*math.cos(a)),.035,m['gold'],W,seg=16)
    torus((0,0,0),1.27,.135,m['red'],q,rot=(90,0,0))
    for r_,w,y in((1.165,.035,-.08),(1.375,.035,-.06),(1.41,.03,.0)):torus((0,y,0),r_,w,m['gold'],q,rot=(90,0,0))
    for i in range(24):
        a=R(15*i);p=(1.27*math.sin(a),-.125,1.27*math.cos(a));cyl(p,.058,.03,m['gold'],q,rot=(90,0,0),bev=.01,verts=24);ball((p[0],-.145,p[2]),.043,den_bong(),q,seg=16)
    cyl((0,-.10,0),.30,.14,m['gold'],q,rot=(90,0,0),bev=.04);torus((0,-.17,0),.235,.02,m['goldr'],q,rot=(90,0,0));ball((0,-.17,0),(.20,.12,.20),m['ruby'],q);bong(m,q,(0,-.31,0),r=.13)
    flat([(-.21,.26),(-.13,.33),(.13,.33),(.21,.26),(.0,-.24)],.10,m['gold'],q,loc=(0,-.22,1.36),bev=.045);ball((0,-.33,1.55),(.085,.06,.085),m['ruby'],q)
    for s in(-1,1):flat([(s*.06,0),(s*.30,-1.05),(s*.52,-1.05),(s*.18,0)],.10,m['red'],q,loc=(0,.22,-.35),bev=.03)
    lathe([(.02,-1.70),(.98,-1.70),(1.02,-1.64),(.98,-1.56),(.80,-1.53),(.76,-1.44),(.60,-1.40),(.02,-1.38)],m['red'],e,scale=(1,.55,1),loc=(0,.12,.16))
    for r_,z in((1.0,-1.47),(.77,-1.33)):torus((0,.12,z),r_,.03,m['gold'],e,sc=(1,.55,1))
    for s in(-1,1):xu(m,e,(s*.92,-.55,-1.42),(68,0,s*20),.20)
def I_boc(m,e):
    for i,(k,r) in enumerate(((4,-30),(2,30),(3,-15),(1,15),(0,0))):a=R(r);baolixi(m,e,(1.15*math.sin(a),-.16*i,-.12-.35*(1-math.cos(a))+.0),(0,r,0),1.32 if i==4 else 1.2,i=k)
    for x,y,z,r in((-1.12,-1.0,-1.02,.27),(-.70,-1.1,-1.16,.21),(1.0,-1.0,-1.08,.30),(1.34,-.9,-.82,.2)):xu(m,e,(x,y,z),(66,x*18,0),r)
    bong(m,e,(-1.30,-.95,-.62),(0,20,0),.26);bong(m,e,(.62,-1.12,-1.2),(0,0,0),.2,'dao')
def ve_so(m,e,loc,rot,s,c,c2,t,cao=False):
    q=empty(loc,rot,s,e);B=datvang('vs'+c,c,'ve',1.9,2.4,k=.8,col2=c2,emit=.05);P=[];n=9
    for (x0,z0),(x1,z1) in(((-1,.62),(1,.62)),((1,.62),(1,-.62)),((1,-.62),(-1,-.62)),((-1,-.62),(-1,.62))):
        if x0==x1:
            for i in range(n):
                z=z0+(z1-z0)*(i+.5)/n;h=(z1-z0)/n
                for k in range(7):P.append((x0-math.copysign(.05,x0)*math.sin(math.pi*k/6),z-h*.32+h*.64*k/6))
        else:P+=[(x0,z0),(x1,z1)]
    flat(P,.05,B,q,bev=.012);tube([(x,-.048,z) for x,z in rrect(1.72,1.05,.07,4)],.010,m['deep'],q,cyclic=True)
    text(t,FP,.25,.012,.006,m['deep'],q,loc=(-.18,-.045,.36));cyl((.66,-.045,.33),.17,.03,m['deep'],q,rot=(90,0,0),bev=.01);bong(m,q,(.66,-.08,.33),r=.14)
    SV=vang('bac',[(0,'#8d93a5'),(.35,'#f4f6fb'),(.5,'#a9afbf'),(.65,'#ffffff'),(1,'#9aa0b2')],metal=.8,rough=.25,emit=.05)
    flat(rrect(1.5,.56,.06),.03,mat('giay','#fff6e0',.5),q,loc=(0,-.035,-.16),bev=.006)
    if cao:
        text('88',FP,.42,.014,.006,m['red'],q,loc=(-.30,-.055,-.17))
        rnd=random.Random(2);L=[(.75,.28),(.75,-.28),(-.12,-.28)];Y=-.28;x=-.12
        while Y<.28:Y+=.045;x=.02+.12*math.sin(Y*7)+rnd.uniform(-.09,.09);L.append((x,min(.28,Y)))
        flat(L,.018,SV,q,loc=(0,-.055,-.16),bev=.005);[xu(m,q,(.26+.2*i,-.085,-.16),(90,0,0),.085) for i in range(3)]
        for i in range(12):x=rnd.uniform(-.75,.1);z=-.16+rnd.uniform(-.30,.28);tube([(x,-.07,z),(x+.03,-.10,z+.03),(x+.07,-.08,z+.01)],.012,SV,q,res=2)
    else:flat(rrect(1.5,.56,.06),.02,SV,q,loc=(0,-.055,-.16),bev=.006);[xu(m,q,(-.4+.4*i,-.08,-.16),(90,0,0),.14) for i in range(3)]
def I_cao(m,e):
    ve_so(m,e,(.12,.25,.62),(0,13,-8),1.12,'#17a06a','#0a6a44','VÉ LỘC');ve_so(m,e,(.0,.0,.18),(0,2,-8),1.18,'#ff7fa3','#e0467a','VÉ LỘC');ve_so(m,e,(-.06,-.28,-.36),(0,-9,-10),1.26,'#ffbe28','#f28a10','VÉ LỘC',True);xu(m,e,(.72,-1.0,-.72),(62,-18,24),.42);bong(m,e,(-1.12,-.8,-.98),(0,10,0),.24)
def I_anh(m,e):
    q=empty((-.12,0,-.2),(0,0,-20),1,e);DA=mat('da','#b30a14',.5,coat=.25,bump=(48,.5))
    box((0,0,-.05),(2.1,.72,1.02),DA,q,bev=.14,seg=6);box((0,0,.50),(2.12,.74,.20),m['gold'],q,bev=.05);box((0,0,-.60),(2.12,.74,.12),m['gold'],q,bev=.04)
    flat([(-.46,0),(-.32,.36),(.32,.36),(.46,0)],.52,m['red'],q,loc=(0,0,.58),bev=.05);box((0,-.32,.76),(.42,.05,.20),m['gold'],q,bev=.02);box((0,-.345,.76),(.34,.04,.13),mat('kinh','#122a5e',.05,coat=1),q,bev=.02)
    for x,r_,h_ in((.76,.17,.16),(-.80,.15,.13)):
        cyl((x,0,.66),r_,h_,m['gold'],q,bev=.03)
        for k in range(18):a=R(20*k);box((x+r_*math.cos(a),r_*math.sin(a),.66),(.02,.02,h_*.7),m['goldd'],q,bev=.004,seg=1)
    cyl((.46,0,.64),.08,.10,m['ruby'],q,bev=.03)
    z=-.08
    for r_,y,h_,k in((.60,-.40,.16,'gold'),(.54,-.52,.16,'black'),(.50,-.62,.12,'gold'),(.45,-.70,.14,'black')):cyl((0,y,z),r_,h_,m[k],q,rot=(90,0,0),bev=.025,verts=96)
    for k in range(40):a=R(9*k);box((.545*math.sin(a),-.52,z+.545*math.cos(a)),(.025,.13,.025),mat('khia','#2a1a1c',.4),q,rot=(0,9*k,0),bev=.006,seg=1)
    torus((0,-.78,z),.405,.022,m['gold'],q,rot=(90,0,0));L=mat('ongkinh','#0c1648',.02,coat=1);ball((0,-.72,z),(.36,.15,.36),L,q);torus((0,-.80,z),.25,.008,mat('tim','#7a4ad0',.1,emit=.3),q,rot=(90,0,0));ball((-.12,-.855,z+.14),(.075,.02,.055),mat('sang','#ffffff',.2,emit=1),q,rot=(0,-35,0),seg=20);ball((.13,-.85,z-.13),(.03,.012,.03),mat('sang','#ffffff',.2,emit=1),q,seg=14)
    box((.78,-.37,.24),(.34,.05,.18),mat('fl','#fff6d8',.25,emit=1.2),q,bev=.03);[box((.70+.055*k,-.40,.24),(.012,.02,.15),m['gold'],q,bev=.004,seg=1) for k in range(4)]
    bong(m,q,(-.78,-.42,.22),r=.17);tube([(-1.03,0,.40),(-1.30,-.10,.0),(-1.22,-.30,-.55),(-.95,-.50,-.85)],.045,m['deep'],q)
    p=empty((.80,.62,.80),(0,14,-6),1.05,e);flat(rrect(1.12,1.32,.04),.04,mat('giaytrang','#fffdf6',.45),p,bev=.012);flat(rrect(.94,.92,.02),.02,mat('nenanh','#ffb8a0',.6),p,loc=(0,-.03,.11),bev=.004)
    de(m,p,(-.0,-.16,-.40),.30,(0,0,0),mood='vui',cam_bao=False)
def I_chu(m,e):
    q=empty((-.16,.1,.12),(0,-4,-10),1.06,e);G=datvang('lienR','#d30a15','may',1.45,1.95,col2='#a8050e',k=.32,emit=.05);flat(rrect(1.66,2.02,.02),.03,m['goldr'],q,bev=.008);flat(rrect(1.54,1.92,.015),.03,G,q,loc=(0,-.018,0),bev=.006)
    for z in(-1,1):
        cyl((0,0,z*1.04),.09,1.80,go('gotruc','#7a3216','#4a1808',3),q,rot=(0,90,0),bev=.015)
        for x in(-1,1):cyl((x*.87,0,z*1.04),.112,.12,m['gold'],q,rot=(0,90,0),bev=.02);ball((x*.965,0,z*1.04),.075,m['jade'],q,seg=24)
    tube([(-.7,0,1.08),(0,0,1.42),(.7,0,1.08)],.016,m['gold'],q);bong(m,q,(0,-.05,1.42),r=.17);tua(m,q,(-.62,0,-1.18),.30,'red',12);tua(m,q,(.62,0,-1.18),.30,'red',12)
    text('TÀI',FP,.80,.025,.015,m['gold'],q,loc=(0,-.055,.36));text('LỘC',FP,.80,.025,.015,m['gold'],q,loc=(0,-.055,-.46));buttre(m,e,(.78,-.85,-.62),(0,24,0),1.12);bong(m,e,(-1.08,-.7,-1.02),r=.27);bong(m,e,(-.74,-.8,-1.22),r=.17,kind='dao')
def I_que(m,e):
    G=datvang('ongque','#c90812','gam',1.05,1.05,plane='xz',rep=True,off=(.25,.02),rough=.32,coat=.6,emit=.12,cuon=.72)
    lathe([(.02,-1.08),(.66,-1.08),(.71,-1.02),(.74,.22),(.74,.30),(.63,.31),(.61,.1),(.02,.1)],G,e)
    for z,w,r_ in((-1.05,.055,.70),(-.93,.018,.72),(.29,.055,.70),(.17,.018,.745)):torus((0,0,z),r_,w,m['gold'],e)
    for k in range(20):a=R(18*k);ball((.735*math.cos(a),.735*math.sin(a),-.99),.024,m['gold'],e,seg=10)
    s=empty((0,-.78,-.38),(0,0,0),1,e);cyl((0,0,0),.29,.06,m['gold'],s,rot=(90,0,0),bev=.02);cyl((0,-.03,0),.235,.04,m['deep'],s,rot=(90,0,0),bev=.01);text('LỘC',FP,.19,.012,.006,m['gold'],s,loc=(0,-.06,0));bong(m,e,(.38,-.74,-.72),r=.14)
    S=go('thanh','#ffdf9e','#e8ab52',4,axis='Z')
    for i,(a,b) in enumerate(((-26,4),(-15,-10),(-5,8),(7,-8),(17,8),(28,-3),(1,14),(-20,12),(22,14))):
        q=empty((a*.017,b*.022,.05+.05*(i%3)),(-b,a,0),1,e);box((0,0,.62),(.155,.04,1.35),S,q,bev=.018);box((0,0,1.20),(.16,.045,.26),m['red'],q,bev=.018)
        for z in(1.06,.99):box((0,0,z),(.163,.048,.022),m['gold'],q,bev=.005,seg=2)
        for z in(.86,.76,.66):ball((0,-.024,z),(.026,.008,.026),m['deep'],q,seg=10)
    q=empty((.98,-.75,-.92),(0,-62,0),.95,e);box((0,0,0),(.17,.045,1.25),S,q,bev=.018);box((0,0,.52),(.175,.05,.26),m['red'],q,bev=.018);text('ĐẠI CÁT',FP,.125,.005,.002,m['deep'],q,loc=(0,-.027,-.02),rot=(90,-90,0))
def tim(k,n=60):
    f=lambda t:(math.sin(t)**3*k,k*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/16)
    P=[f(2*math.pi*(i+.5)/400) for i in range(400)];o=[]
    for p in P:   # lấy điểm cách đều, bỏ chỗ dồn ở hai mũi nhọn để viền không bị gai
        if not o or math.dist(p,o[-1])>k*6/n:o.append(p)
    return smooth(o[1:-1] if math.dist(o[0],o[-1])<k*3/n else o,1)
def I_thiep(m,e):
    q=empty((0,0,-.25),(0,0,-10),1.02,e);B=datvang('bithu','#cf0a14','gam',.9,.9,rep=True,col2=None,emit=.12);flat(rrect(2.15,1.42,.07),.08,m['deep'],q,loc=(0,.12,0));flat([(-1.05,.68),(1.05,.68),(.12,1.42),(-.12,1.42)],.03,B,q,loc=(0,.10,0),bev=.01)
    flat(rrect(1.78,1.7,.05),.035,mat('giaytrang','#fffaf0',.5),q,loc=(0,.0,.55),bev=.01);tube([(x,-.025,z+.55) for x,z in rrect(1.62,1.54,.05,4)],.010,m['gold'],q,cyclic=True)
    flat(tim(.36),.08,m['red'],q,loc=(0,-.08,.80),bev=.05);tube([(x,-.16,z+.80) for x,z in tim(.29,30)],.010,m['gold'],q,cyclic=True);ball((-.16,-.165,.94),(.06,.02,.04),mat('sang','#ffffff',.2,emit=1),q,rot=(0,-40,0),seg=16)
    for s in(-1,1):bong(m,q,(s*.60,-.06,1.10),r=.16,kind='dao' if s<0 else 'mai');lacay(m,q,(s*.62,-.03,.98),(0,s*130,0),.24)
    flat([(-1.075,-.71),(1.075,-.71),(1.075,.66),(0,-.24),(-1.075,.66)],.06,B,q,loc=(0,-.12,0),bev=.018);tube([(-1.05,-.165,.64),(0,-.165,-.25),(1.05,-.165,.64)],.02,m['gold'],q);[tube([(s*1.04,-.16,-.69),(s*.22,-.16,-.06)],.010,m['gold'],q) for s in(-1,1)]
    cyl((0,-.18,-.22),.21,.06,m['gold'],q,rot=(90,0,0),bev=.02);cyl((0,-.21,-.22),.165,.03,m['deep'],q,rot=(90,0,0),bev=.006);bong(m,q,(0,-.25,-.22),r=.15)
    bong(m,e,(1.05,-.55,-.98),(0,20,0),.36);bong(m,e,(.62,-.62,-1.16),(0,-10,20),.24,'dao');bong(m,e,(-1.15,-.5,-.98),(0,-10,20),.2,'dao')
def xucxac(m,e,loc,rot,s,col,pip,vien=True,mat_=(5,3,6)):
    q=empty(loc,rot,s,e);box((0,0,0),(1,1,1),X('xx'+col,col,.18,sss=.15),q,bev=.15,seg=7);a=.21;D={1:[(0,0)],2:[(-a,a),(a,-a)],3:[(-.24,.24),(0,0),(.24,-.24)],4:[(-a,a),(a,a),(-a,-a),(a,-a)],5:[(-.24,.24),(.24,.24),(0,0),(-.24,-.24),(.24,-.24)],6:[(-.2,.26),(-.2,0),(-.2,-.26),(.2,.26),(.2,0),(.2,-.26)]}
    for ax,n in zip('yxz',mat_):
        for a_,b in D[n]:
            r_=.17 if n==1 else .088;l={'y':(a_,-.503,b),'x':(.503,a_,b),'z':(a_,b,.503)}[ax];ro={'y':(90,0,0),'x':(0,90,0),'z':(0,0,0)}[ax]
            torus(l,r_,.016,m['gold'],q,rot=ro);ball(l,{'y':(r_,.018,r_),'x':(.018,r_,r_),'z':(r_,r_,.018)}[ax],pip,q,seg=24)
def I_thach(m,e):
    xucxac(m,e,(-.40,0,-.30),(16,-12,-34),1.32,'#fff6e4',m['red'],mat_=(5,3,1));xucxac(m,e,(.78,.25,.58),(-22,28,18),.92,'#d40a16',m['gold'],mat_=(6,2,4));xucxac(m,e,(.86,-.6,-.78),(12,8,-20),.56,'#0f8a5c',m['gold'],mat_=(3,4,2));xu(m,e,(-1.22,-.7,-1.05),(64,-16,0),.27);xu(m,e,(.28,-.95,-1.14),(70,12,0),.2)
    for x,z,s in((-1.05,.86,.24),(1.42,-.18,.16),(-.18,1.18,.13)):sao(m,e,(x,-.4,z),s)
def nguoi(m,e,loc,s,kind):
    q=empty(loc,(0,0,0),s,e);ba=kind=='ba';sk=mat('danguoi'+kind,'#ffd3ae' if ba else '#ffd9b8',.5,sss=.35);T_=X('toc'+kind,'#e8e6ee' if ba else '#221410',.45);A=datvang('aong'+kind,'#7a1f8c' if ba else '#1c4fae','gam',.8,.8,plane='xz',rep=True,sheen=.7,emit=.12,off=(.25,.25))
    lathe([(.02,-1.32),(.74,-1.32),(.74,-1.18),(.66,-.92),(.46,-.68),(.2,-.52)],A,q,scale=(1,.72,1));lathe([(.185,-.62),(.225,-.60),(.205,-.40),(.17,-.40)],X('co'+kind,'#5a1068' if ba else '#123a86'),q);torus((0,0,-.41),.185,.014,m['gold'],q)
    tube([(0,-.20,-.52),(.13,-.38,-.66),(.24,-.50,-.90),(.26,-.545,-1.28)],.015,m['gold'],q);[ball((x,y,z),.034,m['gold'],q,seg=14) for x,y,z in((.13,-.40,-.68),(.21,-.485,-.84),(.25,-.54,-1.04))]
    ball((0,0,0),(.5,.47,.5),sk,q);ball((0,-.47,-.08),(.055,.05,.045),sk,q,seg=20)
    for x in(-1,1):
        ball((x*.49,0,-.05),(.07,.09,.12),sk,q,seg=20)
        if ba:tube([((x*.17+d)*1,-.485+.02*abs(d),-.0+z) for d,z in((-.07,-.02),(0,.03),(.07,-.02))],.018,m['black'],q);torus((x*.17,-.51,.0),.125,.017,m['gold'],q,rot=(90,0,0));ball((x*.50,-.05,-.20),.045,m['jade'],q,seg=16);tube([(x*.10,-.47,.20),(x*.20,-.455,.21),(x*.28,-.40,.18)],.017,T_,q)
        else:
            ball((x*.17,-.44,.02),(.09,.05,.105),m['white'],q,seg=24);ball((x*.16,-.485,.0),(.055,.02,.065),m['black'],q,seg=20);ball((x*.16-.02,-.505,.03),(.018,.008,.02),mat('sang','#ffffff',.2,emit=1),q,seg=10);tube([(x*.08,-.475,.21),(x*.18,-.46,.20),(x*.28,-.40,.14)],.022,T_,q)
        ball((x*.31,-.385,-.16),(.085,.04,.055),mat('ma2','#ff9a90',.5,sss=.3),q,rot=(0,0,x*35),seg=20)
    if ba:
        tube([(-.04,-.51,.01),(.04,-.51,.01)],.015,m['gold'],q);ball((0,-.42,-.22),(.12,.07,.075),m['mouth'],q,seg=24);ball((0,-.465,-.195),(.085,.03,.025),m['white'],q,seg=16)
        for i in range(9):a=R(20+140*i/8);tube([(.50*math.cos(a),-.06,.50*math.sin(a)-.02),(.40*math.cos(a),-.30,.44*math.sin(a)+.02),(.09*math.cos(a),-.34,.44)],.062,T_,q)
        ball((0,.08,.10),(.525,.47,.48),T_,q)
        for i in range(5):z=.40+.05*i;torus((0,.05,z),.40-.045*i,.05,X('khanba','#7a1f8c',.5,sheen=.6),q,rot=(-16,0,0))
        torus((0,.05,.38),.43,.015,m['gold'],q,rot=(-16,0,0));ball((0,.40,.0),.24,T_,q)
    else:
        tube([(-.09,-.455,-.26),(-.03,-.475,-.225),(.03,-.475,-.25),(.10,-.45,-.225)],.02,m['mouth'],q);ball((.40,-.36,.20),(.045,.03,.075),mat('tear','#8fd8ff',.05,coat=1,emit=.15),q,seg=20)
        ball((0,.08,.12),(.53,.49,.47),T_,q)
        for i in range(11):x=-.42+.084*i;tube([(x*.7,.05,.56-.12*x*x),(x*.95,-.32,.50-.5*x*x),(x*1.02+.05,-.455+.5*x*x,.29-.25*x*x)],.075,T_,q,taper=[1,1,.25])
    return q
    q=empty(loc,(0,0,0),s,e);P=rrect(1.1,.78,.26,8);flat(P,.12,X('bn'+c,c),q,bev=.06);tube([(x*.88,-.13,z*.84) for x,z in P[::3]],.012,m['gold'],q,cyclic=True);flat([(-.13*k,.12),(.16*k,.12),(-.10*k,-.24)],.10,X('bn'+c,c),q,loc=(-.12*k,0,-.42),bev=.03);text(t,FP,.60,.03,.016,m['gold'] if t!='…' else m['white'],q,loc=(0,-.14,.0))
def I_hohang(m,e):
    nguoi(m,e,(.70,.15,-.18),1.0,'chau');nguoi(m,e,(-.60,-.15,-.10),1.12,'ba')
    q=empty((-.38,-.35,1.03),(0,-4,0),1,e);flat(rrect(1.55,.62,.22,8),.10,X('bnd','#d40a16'),q,bev=.055);tube([(x,-.115,z) for x,z in rrect(1.44,.52,.18,3)],.012,m['gold'],q,cyclic=True);flat([(-.12,.1),(.16,.1),(-.06,-.22)],.09,X('bnd','#d40a16'),q,loc=(-.1,0,-.35),bev=.03);text('CƯỚI?',FP,.42,.03,.014,m['gold'],q,loc=(0,-.13,-.015))
    q=empty((.98,-.25,.70),(0,5,0),1,e);flat(rrect(.72,.40,.17,8),.09,X('bnx','#1c4fae'),q,bev=.04);flat([(-.06,.1),(.12,.1),(-.02,-.16)],.08,X('bnx','#1c4fae'),q,loc=(-.02,0,-.23),bev=.02);[ball((x,-.10,0),(.05,.03,.05),m['white'],q,seg=16) for x in(-.18,0,.18)]
def I_chiso(m,e):
    q=empty((0,0,-.42),(0,0,0),1,e);cung=lambda r0,r1,a0,a1:[(r1*math.cos(R(a0+(a1-a0)*k/14)),r1*math.sin(R(a0+(a1-a0)*k/14))) for k in range(15)]+[(r0*math.cos(R(a1+(a0-a1)*k/14)),r0*math.sin(R(a1+(a0-a1)*k/14))) for k in range(15)]
    flat(cung(.02,1.52,184,-4),.16,m['red'],q,loc=(0,.1,0),bev=.06);flat(cung(.02,.62,180,0),.05,mat('matso','#fff3da',.45),q,loc=(0,-.02,0),bev=.02)
    for i,c in enumerate(('#0f8a5c','#7cc142','#ffc12a','#ff7a1c','#d40a16')):flat(cung(.74,1.32,178.5-36*i,181.5-36*(i+1)),.14,X('cs%d'%i,c,.18),q,loc=(0,-.06,0),bev=.03)
    tube([(1.44*math.cos(R(a)),-.05,1.44*math.sin(R(a))) for a in range(184,-5,-9)],.045,m['gold'],q);tube([(.68*math.cos(R(a)),-.08,.68*math.sin(R(a))) for a in range(180,-1,-9)],.024,m['gold'],q)
    for i in range(21):a=R(9*i);l=.10 if i%4==0 else .055;tube([(1.24*math.cos(a),-.17,1.24*math.sin(a)),((1.24-l)*math.cos(a),-.17,(1.24-l)*math.sin(a))],.011,m['white'],q,res=3)
    for i in range(13):a=R(15*i);ball((1.50*math.cos(a),-.03,1.50*math.sin(a)),.036,den_bong(),q,seg=14)
    n=empty((0,-.24,0),(0,40,0),1,q);flat([(-.085,-.18),(.085,-.18),(.10,0),(.018,1.10),(-.018,1.10),(-.10,0)],.05,m['deep'],n,bev=.02);tube([(0,-.05,.1),(0,-.05,1.02)],.012,m['gold'],n)
    cyl((0,-.26,0),.23,.16,m['gold'],q,rot=(90,0,0),bev=.05);torus((0,-.345,0),.165,.014,m['goldr'],q,rot=(90,0,0));ball((0,-.35,0),(.125,.07,.125),m['ruby'],q)
    lathe([(.02,-.36),(1.42,-.36),(1.47,-.30),(1.42,-.22),(1.24,-.18),(1.2,-.08),(.02,-.06)],m['red'],q,scale=(1,.36,1),loc=(0,.02,0));torus((0,.02,-.29),1.46,.035,m['gold'],q,sc=(1,.36,1));torus((0,.02,-.13),1.22,.022,m['gold'],q,sc=(1,.36,1));text('NO · LƯỜI · LÌ',FP,.15,.01,.004,m['gold'],q,loc=(0,-.53,-.26)) if False else [bong(m,q,(x,-.52,-.25),r=.12) for x in(-.7,0,.7)]
def not_(m,e,loc,s,r=0,doi=False):
    n=empty(loc,(0,r,0),s,e);ball((0,0,0),(.21,.13,.155),m['gold'],n,rot=(0,-20,0))
    if doi:ball((.52,0,.08),(.21,.13,.155),m['gold'],n,rot=(0,-20,0));tube([(.17,0,.04),(.17,0,.72)],.034,m['gold'],n);tube([(.69,0,.12),(.69,0,.82)],.034,m['gold'],n);flat([(.15,.62),(.71,.72),(.71,.86),(.15,.76)],.07,m['gold'],n,bev=.02)
    else:tube([(.17,0,.04),(.17,0,.70)],.034,m['gold'],n);flat(smooth([(.15,.74),(.24,.60),(.42,.50),(.44,.28),(.38,.40),(.15,.46)],2),.04,m['gold'],n,bev=.02)
def I_ve(m,e):
    q=empty((-.18,0,-.05),(0,-24,-26),1.06,e);G=datvang('loa','#cf0a14','gam',1.2,.85,plane='xz',rep=True,off=(.1,.2),rough=.3,coat=.7,emit=.12,cuon=.8)
    o=lathe([(.23,-.62),(.28,-.2),(.40,.35),(.62,.82),(.93,1.10),(1.0,1.16)],G,q,loc=(-.3,0,0));o.rotation_euler=(0,R(90),0);o=lathe([(.98,1.17),(.86,1.06),(.58,.80),(.36,.36),(.02,.2)],mat('longloa','#ffb11f',.3,.6,emit=.12,emitcol='#ff9a1a'),q,loc=(-.3,0,0));o.rotation_euler=(0,R(90),0)
    torus((.87,0,0),1.0,.065,m['gold'],q,rot=(0,90,0));torus((.80,0,0),.95,.02,m['gold'],q,rot=(0,90,0))
    for x,r_ in((-.52,.30),(-.02,.375)):torus((x,0,0),r_,.03,m['gold'],q,rot=(0,90,0))
    cyl((-1.02,0,0),.32,.26,m['gold'],q,rot=(0,90,0),bev=.07);cyl((-1.18,0,0),.26,.16,m['deep'],q,rot=(0,90,0),bev=.05);tube([(-.62,0,-.22),(-.70,-.02,-.86),(-.34,0,-.92),(-.20,0,-.34)],.085,m['deep'],q);[torus((-.665,0,-.60+.09*k),.092,.016,m['gold'],q) for k in range(3)]
    tua(m,q,(-.52,-.33,-.05),.42,'gold',10)
    not_(m,e,(.80,-.6,.98),.70,8,True);not_(m,e,(1.30,-.5,.22),.62,-6);sao(m,e,(.42,-.5,1.38),.15);sao(m,e,(1.52,-.5,.98),.12)
def su(name,file='menlam',w=1,h=.5,off=(0,0),cuon=1):
    """sứ trắng vẽ men lam"""
    k=datvang(name,'#fbfdff',file,w,h,plane='xz',rep=True,off=off,cuon=cuon,rough=.08,coat=1,gold=('#163fa6','#3a74e6'));nt=k.node_tree;I=nt.nodes['Principled BSDF'].inputs
    for n in('Metallic','Roughness'):
        for l in list(I[n].links):nt.links.remove(l)
    for n in nt.nodes:
        if n.type=='VALTORGB' and len(n.color_ramp.elements)==4:n.color_ramp.elements[2].color=srgb('#2a5fd0')
    I['Metallic'].default_value=0;I['Roughness'].default_value=.09;return k
def I_batlac(m,e):
    B=X('cob','#1b46ad',.12);C=X('china','#fbfdff',.08,coat=1);q0=empty((0,0,-.12),(0,0,0),1,e);S1=su('sudia',w=3.3,h=.34,off=(0,.02),cuon=1.05)
    lathe([(.02,-.22),(.72,-.22),(.78,-.16),(1.36,.05),(1.42,.12),(1.30,.10),(.76,-.06),(.02,-.07)],C,q0,loc=(0,0,-.76));torus((0,0,-.645),1.40,.028,B,q0);torus((0,0,-.70),1.18,.014,B,q0)
    for i in range(18):a=R(20*i);ball((1.13*math.cos(a),1.13*math.sin(a),-.735),(.05,.05,.012),B,q0,seg=12)
    q=empty((-.26,.25,.34),(0,-26,0),1.06,e);S2=su('subat',w=3.2,h=.95,off=(0,.18),cuon=1.0);lathe([(1.02,-.6),(1.04,-.52),(1.0,-.1),(.80,.32),(.46,.56),(.02,.62)],S2,q);torus((0,0,-.585),1.03,.034,B,q);lathe([(.40,.50),(.43,.72),(.36,.74),(.34,.58)],C,q);torus((0,0,.72),.395,.03,B,q)
    for x,y,r_,c,p,k in((.38,-.62,22,'#fff6e4',m['red'],(5,3,4)),(.93,-.36,-22,'#d40a16',m['gold'],(3,6,1)),(.02,-.86,52,'#ffb824',m['deep'],(2,4,6))):xucxac(m,e,(x,y,-.62),(0,0,r_),.44,c,p,mat_=k)
def I_loto(m,e):
    q=empty((-.18,.1,.14),(0,-8,-12),1.04,e);G=X('goloto','#fff4dc',.42,coat=.2);flat(rrect(2.16,2.16,.10),.10,m['red'],q,bev=.03);flat(rrect(1.98,1.98,.05),.05,G,q,loc=(0,-.06,0),bev=.01);tube([(x,-.105,z) for x,z in rrect(2.06,2.06,.07,3)],.018,m['gold'],q,cyclic=True)
    N=[[3,None,27,41],[None,16,None,48],[8,19,33,None],[None,12,29,55]];D={27,16,41,8,33}
    for i in range(4):
        for j in range(4):
            v=N[j][i];p=(-.72+.48*i,-.095,.72-.48*j);c=X('ld','#d40a16') if v in D else mat('oso','#fffdf4',.4) if v else X('ltr','#ffcf5a',.35);flat(rrect(.42,.42,.05),.035,c,q,loc=p,bev=.012)
            if v:text(str(v),FP,.26,.01,.003,m['gold'] if v in D else m['deep'],q,loc=(p[0],p[1]-.035,p[2]))
            else:bong(m,q,(p[0],p[1]-.04,p[2]),r=.13)
    for x,y,z,c,t,r_ in((.86,-.70,-.72,'#d40a16','27',.40),(.08,-.85,-.98,'#0f8a5c','16',.36),(1.26,-.5,.08,'#ffb21c','8',.34),(-.74,-.8,-1.10,'#1c4fae','41',.27)):
        b=empty((x,y,z),(0,8,0),r_,e);ball((0,0,0),1,X('bi'+c,c,.12,coat=1),b);torus((0,-.80,0),.60,.045,m['gold'],b,rot=(90,0,0));ball((0,-.62,0),(.60,.36,.60),mat('mattrang','#fffdf4',.3),b);text(t,FP,.72,.02,.006,m['deep'],b,loc=(0,-1.0,0))
def I_banquan(m,e):
    q=empty((0,0,.06),(-34,0,-12),1.0,e);W=go('gokhay','#a85c26','#6e3410',1.5,coat=.6);DK=X('long','#57250b',.5,coat=.2);flat(rrect(3.05,1.72,.80,16),.30,W,q,bev=.07);tube([(x,-.225,z) for x,z in rrect(2.84,1.51,.70,6)],.022,m['gold'],q,cyclic=True);flat(rrect(3.0,1.66,.78,16),.10,m['deep'],q,loc=(0,.24,0),bev=.05)
    J=[X('s%d'%i,c,.03,coat=1,sss=.35) for i,c in enumerate(('#e8101f','#12b06a','#2a6ef0','#ffb81c','#ff6fa0'))];rnd=random.Random(4)
    def hoc(x,z,a,b,n,qn=None):
        ball((x,-.19,z),(a,.05,b),DK,q,seg=40);torus((x,-.215,z),1,.055,m['goldr'],q,rot=(90,0,0),sc=(a*1.02,b*1.02,.3))
        for i in range(n):t=2*math.pi*i/max(1,n)+x;k=.0 if n==1 else .50;ball((x+a*k*math.cos(t),-.285,z+b*k*math.sin(t)),.088,J[rnd.randrange(5)],q,seg=24)
        if qn is not None:ball((x,-.31,z),(.18,.13,.27),J[qn],q);torus((x,-.27,z),1,.09,m['gold'],q,rot=(90,0,0),sc=(.20,.29,.3))
    for i in range(5):
        for j in range(2):hoc(-.78+.39*i,.34-.68*j,.165,.25,(3,5,4,2,5,4,3,5,1,4)[i*2+j])
    hoc(-1.22,0,.20,.46,0,0);hoc(1.22,0,.20,.46,0,1)
    for x,z,c in((-1.02,-1.05,2),(-.72,-1.18,3),(1.14,-1.0,4)):ball((x,-1.1,z+.12),.115,J[c],e,seg=32)
def trong_cai(m,e,mon=True):
    G=datvang('tangtrong','#c40712','gam',1.35,1.35,plane='xz',rep=True,off=(.25,.42),rough=.26,coat=.8,emit=.12,cuon=1.03)
    lathe([(.02,-.78),(.80,-.78),(.98,-.42),(1.06,0),(.98,.42),(.80,.78),(.02,.78)],G,e,loc=(0,0,-.26));cyl((0,0,.52),.84,.07,mat('datrong','#ffe9c4',.55,sss=.2),e,bev=.03);cyl((0,0,.565),.40,.012,m['red'],e,bev=.004);torus((0,0,.57),.42,.012,m['gold'],e);torus((0,0,.57),.33,.008,m['gold'],e)
    for z,s_ in((.46,1),(-.98,-1)):
        torus((0,0,z),.855,.055,m['gold'],e)
        for i in range(30):a=R(12*i);r_=.905;ball((r_*math.cos(a),r_*math.sin(a),z-s_*.13),.034,m['gold'],e,seg=12)
    for a in(-140,-40):p=(1.07*math.cos(R(a)),1.07*math.sin(R(a)),-.18);ball(p,(.07,.07,.07),m['gold'],e,seg=20);torus((p[0]*1.06,p[1]*1.06,-.32),.13,.028,m['gold'],e,rot=(90,0,a+90))
def I_nhip(m,e):
    trong_cai(m,e);s=empty((0,-1.07,-.26),(0,0,0),1,e);cyl((0,0,0),.33,.05,m['gold'],s,rot=(90,0,0),bev=.02);cyl((0,-.025,0),.28,.03,m['deep'],s,rot=(90,0,0),bev=.006);bong(m,s,(0,-.07,0),r=.25)
    lathe([(.62,-1.36),(.92,-1.36),(.96,-1.28),(.80,-1.18),(.80,-1.08),(.70,-1.06)],go('de','#7a3216','#4a1808',2,axis='Z'),e);torus((0,0,-1.27),.94,.025,m['gold'],e)
    for s_ in(-1,1):
        q=empty((s_*.32,-.30,1.0),(18,s_*48,0),1,e);cyl((0,0,.46),.06,1.35,go('dui','#e3a457','#b3722c',4,axis='Z'),q,bev=.02);ball((0,0,-.30),(.155,.155,.17),m['red'],q);torus((0,0,-.14),.075,.028,m['gold'],q);cyl((0,0,1.08),.075,.14,m['gold'],q,bev=.02);tube([(0,0,1.16),(s_*.05,0,1.25),(s_*.16,-.02,1.16),(s_*.20,-.02,.98)],.016,m['red'],q)
    not_(m,e,(1.15,-.5,.55),.42,8);not_(m,e,(-1.42,-.5,.5),.38,-8,True)
def longden(m,e,loc,s=1,c='#d8101a',chu=None,k=16):
    q=empty(loc,(0,0,0),s,e);P=datvang('vaiden'+c,c,'gam',1.3,1.3,plane='xz',rep=True,off=(.25,.25),rough=.5,coat=.1,sheen=.6,cuon=1.0,emit=.2);I=P.node_tree.nodes['Principled BSDF'].inputs
    prof=[(.40,.82),(.72,.66),(.96,.36),(1.04,.05),(.98,-.26),(.76,-.56),(.40,-.80)];lathe(prof,P,q)
    for i in range(k):a=2*math.pi*i/k;tube([(1.012*r_*math.cos(a),1.012*r_*math.sin(a),z) for r_,z in prof],.017,m['goldr'],q,res=4)
    for z,s_ in((.84,1),(-.82,-1)):cyl((0,0,z),.43,.13,m['red'],q,bev=.03);torus((0,0,z+.06),.42,.03,m['gold'],q);torus((0,0,z-.06),.42,.03,m['gold'],q);[ball((.43*math.cos(R(24*i)),.43*math.sin(R(24*i)),z),.024,m['gold'],q,seg=10) for i in range(15)]
    lathe([(.42,.90),(.30,1.0),(.10,1.06),(.06,1.12)],m['gold'],q);torus((0,0,1.18),.07,.02,m['gold'],q,rot=(90,0,0));tua(m,q,(0,0,-1.02),.72,'red',18)
    for i in range(6):a=R(60*i+30);p=(.42*math.cos(a),.42*math.sin(a));tube([(p[0],p[1],-.86),(p[0]*1.05,p[1]*1.05,-1.0)],.010,m['gold'],q);ball((p[0]*1.05,p[1]*1.05,-1.04),.04,m['jade'],q,seg=14);[tube([(p[0]*1.05+.012*j,p[1]*1.05,-1.07),(p[0]*1.08+.02*j,p[1]*1.08,-1.36)],.010,m['red'],q,res=2) for j in(-1,0,1)]
    return q
def I_dovui(m,e):
    q=longden(m,e,(0,0,.32),1.06);tube([(0,0,1.25),(0,0,1.75)],.02,m['gold'],q);cyl((0,-1.03,.03),.50,.05,m['deep'],q,rot=(90,0,0),bev=.02);torus((0,-1.06,.03),.50,.03,m['gold'],q,rot=(90,0,0));text('?',FP,1.0,.05,.03,m['gold'],q,loc=(0,-1.13,.05));[sao(m,e,(x,-.6,z),s) for x,z,s in((-1.18,1.0,.2),(1.22,-.42,.17),(1.12,1.05,.12))]
def qua_chuoi(m,e):
    Y=X('chuoi','#8fc43a',.35,sss=.1)
    for i in range(9):
        a=R(-88+22*i);d=Vector((math.sin(a),-math.cos(a)*.75,0));p=[tuple(d*.45+Vector((0,0,-.50))),tuple(d*.92+Vector((0,0,-.44))),tuple(d*1.18+Vector((0,0,-.18))),tuple(d*1.22+Vector((0,0,.12)))];tube(p,.155,Y,e,taper=[.7,1,.92,.35]);ball(tuple(d*1.22+Vector((0,0,.16))),(.045,.045,.05),mat('nuom','#3a2a12',.7),e,seg=12)
def I_nguqua(m,e):
    q=empty((0,0,.02),(0,0,0),1.0,e);C=X('china','#fbfdff',.08,coat=1);B=X('cob','#1b46ad',.12);S1=su('sumam',w=2.2,h=.44,off=(0,.02),cuon=.7);lathe([(.62,-1.36),(.70,-1.34),(.56,-1.08),(.60,-.92),(1.16,-.72),(1.24,-.62),(1.14,-.62),(.5,-.80),(.02,-.82)],S1,q);torus((0,0,-.62),1.22,.03,B,q);torus((0,0,-1.34),.67,.024,B,q);qua_chuoi(m,q)
    P=mat('buoi2','#a9cf3f',.42,sss=.1,coat=.3,bump=(75,.22));ball((0,.12,.42),(.62,.60,.68),P,q);cyl((0,.12,1.10),.045,.14,m['bark'],q);lacay(m,q,(.02,.05,1.10),(0,58,0),.50);lacay(m,q,(-.02,.05,1.10),(0,-62,0),.42);cyl((0,-.47,.46),.23,.03,m['red'],q,rot=(98,0,0),bev=.01);text('LỘC',FP,.17,.01,.004,m['gold'],q,loc=(0,-.50,.45))
    O=mat('cam3','#ff7f0a',.36,coat=.35,bump=(85,.22));
    for x,y,z,r_ in((-.62,-.52,-.12,.31),(.60,-.56,-.12,.31),(-.0,-.80,-.18,.30),(.92,.05,.12,.27)):ball((x,y,z),r_,O,q);ball((x+.02,y-.05,z+r_*.96),(.05,.05,.03),m['leaf'],q,seg=12)
    TL=X('tlong','#e01a5c',.35);ball((-.82,-.05,.32),(.31,.31,.40),TL,q)
    for k in range(18):a=R(40*k+(k//9)*20);z=.32+(-.16 if k<9 else .12);r_=.30 if k<9 else .285;lacay(m,q,(-.82+r_*math.cos(a),-.05+r_*math.sin(a),z),(0,0,math.degrees(a)+90),.20) if math.sin(a)<.3 else None
    for k in range(5):tube([(-.82,-.05,.68),(-.82+.10*math.cos(R(72*k)),-.05+.1*math.sin(R(72*k)),.86)],.022,m['leaf'],q,taper=[1,.3])
    NH=X('nho','#6a1a5c',.15,sss=.3);rnd=random.Random(1)
    for k in range(16):t=k/16;w=.20*(1-t*.75);a=2.4*k;ball((.62+w*math.cos(a),-.36+w*.6*math.sin(a),.52-.42*t),.092,NH,q,seg=20)
    ball((.80,.30,.58),.27,X('tao','#d40a16',.18,sss=.1),q);bong(m,q,(-.36,-.80,.16),(-10,0,0),.16)
def phaohoa(m,e,loc,r,cs,n=16,s=1):
    for i in range(n):
        a=R(360*i/n);k=i%2;r1=r*(1 if k else .74);c=cs[i%len(cs)];M_=mat('ph'+c,c,.35,emit=1.1);d=(math.sin(a),0,math.cos(a));tube([(loc[0]+d[0]*r*.26,loc[1],loc[2]+d[2]*r*.26),(loc[0]+d[0]*r1*.7,loc[1],loc[2]+d[2]*r1*.7),(loc[0]+d[0]*r1*.93,loc[1],loc[2]+d[2]*r1*.93-.03)],.036*s,M_,e,taper=[.35,.9,1.15]);ball((loc[0]+d[0]*r1*1.12,loc[1],loc[2]+d[2]*r1*1.12-.04),.052*s,M_,e,seg=14)
    ball(loc,.10*s,mat('phg','#fff6cf',.3,emit=2.2),e,seg=20)
    for i in range(8):a=R(45*i+22);ball((loc[0]+r*.46*math.sin(a),loc[1]-.05,loc[2]+r*.46*math.cos(a)),.032*s,mat('phg','#fff6cf',.3,emit=2.2),e,seg=12)
def ten_lua(m,e,loc,rot,s,c,p):
    q=empty(loc,rot,s,e);G=datvang('tl'+c,c,'gam',.72,.72,plane='xz',rep=True,off=(.25,.25),rough=.32,coat=.6,cuon=.32,emit=.15);cyl((0,0,0),.32,1.3,G,q,bev=.02);lathe([(.40,.62),(.40,.68),(.16,1.10),(.012,1.30)],m['gold'],q);[torus((0,0,z),.325,.03,m['gold'],q) for z in(-.62,.60,-.50)];cyl((0,.30,-.9),.035,1.8,go('cui','#d9a05a','#a56b2c',4,axis='Z'),q,bev=.01);tube([(0,0,-.66),(.05,0,-.80),(-.03,-.03,-.92)],.02,mat('ngoi','#8a6a4a',.8),q)
def I_phao(m,e):
    phaohoa(m,e,(.52,.35,.62),.92,('#ffcf3f','#ff4d6d','#ffe9a0','#ff8a2a'),20);phaohoa(m,e,(-.92,.4,.98),.42,('#4ad6b0','#c9fff0'),12,.7);phaohoa(m,e,(1.24,.3,-.66),.36,('#ff86c0','#ffd0e6'),12,.65)
    ten_lua(m,e,(-.62,-.3,-.42),(0,20,0),.92,'#cf0a14',0);ten_lua(m,e,(.10,-.1,-.74),(0,6,0),.68,'#0f7a52',0)
def I_but(m,e):
    q=empty((-.05,.1,.12),(0,-3,-8),1.12,e);G=datvang('giaydieu','#d30a15','may',1.9,2.4,col2='#a8050e',k=.32,emit=.05);h=1.12;flat([(0,h),(h,0),(0,-h),(-h,0)],.05,m['gold'],q,bev=.012);k=1.03;flat([(0,k),(k,0),(0,-k),(-k,0)],.05,G,q,loc=(0,-.02,0),bev=.008);k=.93;tube([(0,-.06,k),(k,-.06,0),(0,-.06,-k),(-k,-.06,0)],.010,m['gold'],q,cyclic=True) if False else [tube([(a*k,-.055,b*k),(c*k,-.055,d*k)],.010,m['gold'],q) for a,b,c,d in((0,1,1,0),(1,0,0,-1),(0,-1,-1,0),(-1,0,0,1))]
    MU=mat('muc','#120608',.16,coat=.8);text('PHÚC',FP,.62,.012,.004,MU,q,loc=(0,-.06,.0));bong(m,q,(0,-.09,.56),r=.15);bong(m,q,(0,-.09,-.56),r=.15,kind='dao');buttre(m,e,(.40,-.8,-.42),(0,30,0),1.12)
    lathe([(.02,-.16),(.50,-.16),(.56,-.08),(.55,.10),(.47,.12),(.42,.0),(.02,-.02)],mat('nghien','#2a2226',.35,coat=.5,bump=(30,.2)),e,loc=(-.82,-.55,-1.12));cyl((-.82,-.55,-1.10),.42,.03,MU,e,bev=.004);torus((-.82,-.55,-1.0),.51,.022,m['gold'],e)
    box((-1.18,-.95,-1.18),(.20,.14,.46),MU,e,rot=(0,62,12),bev=.03) if False else None;bong(m,e,(1.12,-.6,-1.08),r=.22)
# ---------- hình mới, trước đây phải mượn hình khác ----------
def I_hen(m,e):
    q=empty((.10,0,.02),(0,0,-10),1.04,e);cyl((0,0,0),1.06,.46,m['red'],q,rot=(90,0,0),bev=.14,verts=128);torus((0,-.22,0),1.0,.085,m['gold'],q,rot=(90,0,0));cyl((0,-.21,0),.93,.05,mat('matso','#fff3da',.45),q,rot=(90,0,0),bev=.01,verts=96);torus((0,-.245,0),.80,.008,m['goldr'],q,rot=(90,0,0))
    for i in range(12):
        a=R(30*i);p=(.80*math.sin(a),-.26,.80*math.cos(a))
        if i%3==0:text(('12','3','6','9')[i//3],FP,.27,.02,.006,m['deep'],q,loc=(.70*math.sin(a),-.26,.70*math.cos(a)))
        else:ball(p,(.036,.02,.036),m['gold'],q,seg=14)
    bong(m,q,(0,-.27,-.30),r=.15)
    for a,l,w in((-28,.42,.055),(12,.62,.040)):n=empty((0,-.32,0),(0,a,0),1,q);flat([(-w,-.10),(w,-.10),(w*1.25,l*.55),(0,l),(-w*1.25,l*.55)],.025,m['deep'],n,bev=.012)
    cyl((0,-.34,0),.09,.08,m['gold'],q,rot=(90,0,0),bev=.03);ball((0,-.39,0),.05,m['ruby'],q,seg=20)
    for s in(-1,1):
        b=empty((s*.60,0,1.05),(0,s*30,0),1,q);lathe([(.40,-.08),(.42,-.02),(.36,.16),(.20,.28),(.02,.31)],m['gold'],b);torus((0,0,-.06),.405,.03,m['goldr'],b);ball((0,0,.34),.06,m['ruby'],b,seg=18);cyl((0,0,-.12),.05,.2,m['goldd'],b)
        l=empty((s*.62,0,-.98),(0,-s*28,0),1,q);lathe([(.12,.16),(.10,-.12),(.15,-.24),(.02,-.28)],m['gold'],l)
    cyl((0,0,1.22),.05,.34,m['gold'],q,bev=.02);ball((0,0,1.42),.12,m['red'],q,seg=28)
    baolixi(m,e,(-.98,-.75,-.62),(0,-14,-10),.86,i=0);xu(m,e,(.98,-.75,-1.08),(66,16,0),.26);xu(m,e,(1.34,-.6,-.80),(66,-10,0),.19)
def I_tv(m,e):
    q=empty((0,0,.02),(0,0,-10),1.0,e);W=go('govotv','#8a3a1a','#5a200c',2,coat=.7);box((0,0,0),(2.75,.55,1.95),W,q,bev=.16,seg=6);box((0,-.27,0),(2.56,.06,1.78),m['gold'],q,bev=.03);box((-.24,-.31,0),(1.96,.05,1.58),mat('den2','#120408',.3),q,bev=.02)
    S=mat('manhinh','#a30612',.12,coat=1,emit=.5,emitcol='#c90a18');flat(rrect(1.84,1.46,.16,8),.04,S,q,loc=(-.24,-.34,0),bev=.02)
    s=empty((-.24,-.44,0),(0,0,0),1,q)
    for i in range(16):
        a=R(22.5*i);p=[(.22*math.sin(a-.05),.22*math.cos(a-.05)),(.22*math.sin(a+.05),.22*math.cos(a+.05)),(.80*math.sin(a+.10)*(1.12 if abs(math.sin(a))>.5 else .86),.66*math.cos(a+.10)),(.80*math.sin(a-.10)*(1.12 if abs(math.sin(a))>.5 else .86),.66*math.cos(a-.10))];flat(p,.008,mat('tia','#ff5a2a',.4,emit=.7),s,bev=.001)
    baolixi(m,s,(0,-.10,.02),(0,-6,0),.80,i=3,day=False);rnd=random.Random(3)
    for i in range(22):
        x=rnd.uniform(-.82,.82);z=rnd.uniform(-.6,.62)
        if abs(x)>.46:box((x,-.06,z),(.075,.012,.04),mat('gv%d'%(i%4),('#ffd23f','#4ad6b0','#ff86b0','#fff3da')[i%4],.4,emit=.4),s,rot=(rnd.uniform(-40,40),rnd.uniform(0,90),0),bev=.003,seg=1)
    for z in(.52,.14):cyl((1.02,-.32,z),.155,.12,m['gold'],q,rot=(90,0,0),bev=.03);box((1.02,-.40,z),(.035,.05,.24),m['goldd'],q,rot=(0,30 if z>.3 else -40,0),bev=.01)
    for k in range(5):box((1.02,-.305,-.18-.10*k),(.34,.04,.04),m['goldd'],q,bev=.012)
    for s_ in(-1,1):cyl((s_*.85,0,-1.10),.09,.34,m['gold'],q,rot=(0,-s_*12,0),bev=.03,r2=.13);tube([(s_*.06,0,.98),(s_*.62,0,1.62)],.028,m['gold'],q);ball((s_*.64,0,1.65),.075,m['ruby'],q,seg=20)
    ball((0,0,1.0),(.24,.18,.13),m['red'],q);bong(m,e,(-1.24,-.55,-.98),r=.27);bong(m,e,(-.88,-.65,-1.12),r=.18,kind='dao')
def I_so(m,e):
    q=empty((-.04,0,.04),(0,-9,-22),1.06,e);G=datvang('biaso','#c40712','gam',1.0,1.0,rep=True,emit=.12,off=(.25,.1));flat(rrect(1.74,2.28,.07),.09,m['deep'],q,loc=(0,.24,0),bev=.02);
    for k in range(9):box((.02,.20-.045*k,0),(1.62,.034,2.12),mat('giayso%d'%(k%2),('#fff3d8','#f0d7a6')[k%2],.6),q,bev=.006,seg=1)
    flat(rrect(1.74,2.28,.07),.09,G,q,loc=(0,-.24,0),bev=.02);cyl((-.86,0,0),.27,2.28,m['deep'],q,bev=.03) if False else box((-.86,0,0),(.14,.56,2.28),m['deep'],q,bev=.05)
    for z in(-.8,-.4,0,.4,.8):tube([(-.95,-.20,z),(-.94,-.31,z),(-.60,-.305,z)],.014,m['gold'],q)
    for x,z in((1,1),(1,-1)):flat([(x*.84,z*1.10),(x*.84,z*.76),(x*.50,z*1.10)],.03,m['gold'],q,loc=(0,-.30,0),bev=.015)
    flat(rrect(.86,1.14,.04),.03,m['gold'],q,loc=(.10,-.30,.10),bev=.01);flat(rrect(.78,1.06,.03),.03,mat('nhan','#fff3da',.5),q,loc=(.10,-.32,.10),bev=.006);text('SỔ',FP,.44,.02,.008,m['deep'],q,loc=(.10,-.36,.36));text('LỘC',FP,.40,.02,.008,m['red'],q,loc=(.10,-.36,-.10))
    for z in(.0,):tube([(.86,-.24,z),(1.02,-.1,z-.05),(.90,-.30,z-.30)],.018,m['red'],q)
    buttre(m,e,(.86,-.85,-.52),(0,26,0),1.02);[xu(m,e,(x,-.95,z),(74,t,0),r_) for x,z,t,r_ in((-.92,-1.14,8,.27),(-.40,-1.24,-10,.22),(-1.28,-.86,0,.19))]
def I_gt(m,e):
    phaohoa(m,e,(-.72,.5,.92),.62,('#ffcf3f','#ff4d6d','#ffe9a0'),16,.85);phaohoa(m,e,(.88,.5,1.0),.48,('#4ad6b0','#fff0b0'),14,.75);phaohoa(m,e,(1.24,.5,.10),.32,('#ff86c0','#ffd0e6'),12,.6)
    q=empty((0,0,-.62),(0,0,0),1,e);W=go('thapgo','#a3141a','#7a0a10',2,axis='Z')
    lathe([(.02,-.72),(1.20,-.72),(1.24,-.66),(1.16,-.58),(.02,-.56)],m['deep'],q,scale=(1,.6,1));torus((0,0,-.65),1.22,.03,m['gold'],q,sc=(1,.6,1));box((0,0,-.02),(1.46,.62,1.14),m['red'],q,bev=.05)
    for x in(-.66,.66):cyl((x,-.32,-.02),.075,1.12,m['gold'],q,bev=.02)
    def mai(z,w):
        P=[(-w,-.02),(-w*1.10,.13),(-w*1.02,.12),(-w*.62,.30),(w*.62,.30),(w*1.02,.12),(w*1.10,.13),(w,-.02)];flat(P,.86,X('ngoi','#0f7a52',.25),q,loc=(0,0,z),bev=.03);tube([(-w*1.12,-.46,z+.16),(-w*.98,-.46,z+.02),(0,-.46,z-.01),(w*.98,-.46,z+.02),(w*1.12,-.46,z+.16)],.032,m['gold'],q);[tube([(w*.15*k,-.45,z+.03),(w*.11*k,-.45,z+.29)],.018,m['jade'],q,res=4) for k in range(-6,7)]
    mai(.58,1.16);box((0,0,1.02),(.92,.5,.30),m['red'],q,bev=.03);mai(1.18,.80);lathe([(.10,1.46),(.13,1.54),(.05,1.62),(.07,1.70),(.004,1.86)],m['gold'],q)
    c=empty((0,-.36,-.0),(0,0,0),1,q);cyl((0,0,0),.47,.08,m['gold'],c,rot=(90,0,0),bev=.03,verts=96);cyl((0,-.035,0),.395,.04,mat('matso2','#fff3da',.4,emit=.35,emitcol='#ffe6b0'),c,rot=(90,0,0),bev=.008,verts=80)
    for i in range(12):a=R(30*i);box((.32*math.sin(a),-.07,.32*math.cos(a)),(.022,.02,.085 if i%3==0 else .045),m['deep'],c,rot=(0,30*i,0),bev=.004,seg=1)
    for a,l in((-3,.20),(3,.30)):n=empty((0,-.085,0),(0,a,0),1,c);flat([(-.026,-.05),(.026,-.05),(0,l)],.015,m['red'],n,bev=.008)
    ball((0,-.10,0),.036,m['gold'],c,seg=16);[longden(m,q,(s*1.0,-.42,.20),.21,k=10) for s in(-1,1)]
def I_gui(m,e):
    q=empty((0,0,0),(0,13,0),1,e);baolixi(m,q,(0,-.05,0),(0,0,-6),1.42,i=1);LV=mat('longvu','#fffaf0',.55,sss=.2,emit=.06,emitcol='#ffeedd')
    for s in(-1,1):
        w=empty((s*.70,.12,.20),(0,s*4,0),1,q)
        for r_,(n,l0) in enumerate(((7,.98),(6,.72),(5,.46))):
            for i in range(n):a=R(-12+100*i/n);l=l0*(1-.10*abs(i-n*.45));p=(s*math.cos(a)*l*.5,-.06*r_,math.sin(a)*l*.5);ball(p,(l*.54,.045,.105+.01*r_),LV if r_<2 else mat('longvang','#ffd98a',.45,emit=.05),w,rot=(0,-s*math.degrees(a),0),seg=28)
    flat(tim(.23),.06,m['red'],e,loc=(1.12,-.4,1.12),bev=.04);flat(tim(.15),.05,m['red'],e,loc=(1.44,-.4,.74),bev=.03);sao(m,e,(-1.12,-.4,1.12),.18);sao(m,e,(-1.05,-.4,-1.0),.13);bong(m,e,(.78,-.5,-1.12),r=.24);bong(m,e,(.42,-.6,-1.26),r=.16,kind='dao')
def I_xin(m,e):
    q=empty((0,.1,-1.48),(0,0,0),.98,e);de(m,q,mood='thuong',body_on=False,cam_bao=False)
    e=empty((0,-.05,.66),(0,0,0),1.12,e);TB=datvang('ao','#cf0913','gam',.95,.95,plane='xz',rep=True,rough=.44,coat=.12,sheen=.8,emit=.12);lathe([(.02,-2.05),(.98,-2.05),(1.0,-1.95),(.86,-1.45),(.62,-1.05),(.3,-.85)],TB,e,scale=(1,.55,1),loc=(0,.15,0));torus((0,.15,-2.0),.99,.035,m['gold'],e,sc=(1,.55,1))
    for s in(-1,1):
        TA=datvang('tayao','#cf0913','gam',.62,.62,plane='xz',rep=True,off=(.3,.1),rough=.44,sheen=.8,emit=.12);tube([(s*1.0,-.55,-1.45),(s*.86,-.95,-1.16),(s*.62,-1.25,-.98)],.20,TA,e);torus((s*.60,-1.27,-.97),.2,.04,m['gold'],e,rot=(60,s*50,0));longxoan([((s*.50,-1.34,-.92),.16)],mat('longA','#ffffff',.8),e);[ball((s*(.36+.10*k),-1.48,-.84+.02*k),(.085,.13,.09),m['hoof'],e) for k in(0,1)]
    baolixi(m,e,(0,-1.42,-.92),(-52,0,0),.62,i=0,day=False);flat(tim(.2),.05,m['red'],e,loc=(1.18,-.6,.62),bev=.035);flat(tim(.13),.05,m['red'],e,loc=(1.36,-.6,.28),bev=.025)
def I_tam(m,e):
    q=empty((-.18,.1,-2.18),(0,0,0),1.02,e);de(m,q,mood='cool',body_on=False,cam_bao=False)
    b=empty((.92,-.8,.88),(0,6,0),1,e);flat(rrect(1.06,.72,.26,8),.10,X('bnk','#fff3da',.35),b,bev=.055);tube([(x,-.115,z) for x,z in rrect(.96,.62,.22,3)],.013,m['gold'],b,cyclic=True);flat([(-.18,.1),(.10,.1),(-.20,-.26)],.09,X('bnk','#fff3da',.35),b,loc=(-.12,0,-.38),bev=.03);text('HAHA',FP,.33,.016,.003,m['red'],b,loc=(0,-.13,0))
def I_giat(m,e):
    for i,(x,z,r_,k,s) in enumerate(((-.92,.66,-24,1,.62),(.92,.72,22,2,.62),(-1.05,-.52,-14,4,.60),(1.06,-.44,16,3,.60))):baolixi(m,e,(x,.1,z),(0,r_,0),s,i=k,day=False)
    baolixi(m,e,(0,-.25,0),(0,-7,0),1.42,i=0);SET=mat('set','#ffd21f',.22,.3,coat=.6,emit=.35,emitcol='#ffb400');flat([(.10,.62),(-.36,-.06),(-.04,-.06),(-.18,-.66),(.38,.12),(.04,.12),(.24,.62)],.10,m['deep'],e,loc=(.62,-.62,-.72),bev=.07);flat([(.10,.62),(-.36,-.06),(-.04,-.06),(-.18,-.66),(.38,.12),(.04,.12),(.24,.62)],.10,SET,e,loc=(.62,-.72,-.72),bev=.03);xu(m,e,(-.86,-.8,-1.08),(68,-10,0),.24);xu(m,e,(-.42,-.9,-1.22),(68,10,0),.19)
if __name__=='__main__':
    Z=float(os.environ.get('Z','1'));Q=int(os.environ.get('Q','40'));import traceback
    names=sys.argv[1:] or [k[2:] for k in globals() if k.startswith('I_')]
    for n in names:
        t=time.time();s=reset();m=M2();studio(1.0);e=empty()
        try:globals()['I_'+n](m,e)
        except Exception:traceback.print_exc();print('HONG',n,flush=True);continue
        cam((0,-11,2.6),(0,0,.0),84);render(f'/tmp/art3d/a/i-{n}.png',int(720*Z),int(720*Z),Q);print('DONE',n,round(time.time()-t,1),flush=True)
