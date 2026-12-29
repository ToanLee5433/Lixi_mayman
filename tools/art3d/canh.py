# Cành mai, cành đào, đèn lồng, bao lì xì (mặt bốc thăm), vé cào, trống đồng, kim và khung vòng quay
from icons import *
from icons import _bao,_obj,bmesh
K=[(0,'#d98a1c'),(.12,'#fff0b0'),(.25,'#e39a24'),(.42,'#ffd667'),(.5,'#c9770f'),(.62,'#fff0b0'),(.75,'#e08f1e'),(.9,'#ffd667'),(1,'#d98a1c')]
def canh3(m,loc,rot,seed,kind,L,n,fs):
    """dáng cành theo cùng hạt giống với bản cũ, hoa rải đều không chồng cục, thêm lá non, nụ và rêu"""
    rnd=random.Random(seed);e=empty(loc,rot,1);tips=[];BK=go('vocay','#7a4a2c','#2e170d',3,rough=.75,coat=.05)
    def grow(p,d,l,r,dep):
        pts=[p];q=Vector(p);dd=Vector(d)
        for i in range(5):
            dd=(dd+Vector((rnd.uniform(-.3,.3),rnd.uniform(-.2,.2),rnd.uniform(-.28,.28)))).normalized();q=q+dd*l/5;pts.append(tuple(q))
            if i>0:tips.append((tuple(q),r))
            if dep and i in(1,2,3):
                s=rnd.choice((-1,1));nd=(dd+Vector((0,rnd.uniform(-.5,.2),s*rnd.uniform(.6,1.1)))).normalized();grow(tuple(q),nd,l*.5,r*.5,dep-1)
        fine=[];V_=[Vector(p) for p in pts]
        for a,b in zip(V_,V_[1:]):fine+=[a.lerp(b,k/8) for k in range(8)]
        fine.append(V_[-1]);N=len(fine);g=random.Random(N+int(l*99));quet([tuple(p+Vector((g.uniform(-1,1),0,g.uniform(-1,1)))*r*.16) for p in fine],[r*(1-.72*i/N)*(1+.16*math.sin(i*1.9)+g.uniform(-.08,.12)) for i in range(N)],BK,e,18)
    grow((0,0,0),(1,0,.1),L,.105,2);da=[];r2=random.Random(seed+1);T_=[p for p,_ in tips];r2.shuffle(T_)
    cand=T_+[tuple(Vector(p)+Vector((r2.uniform(-.45,.45),r2.uniform(-.1,.1),r2.uniform(-.45,.45)))) for p in T_*3]
    for p in cand:
        r=fs*r2.uniform(.72,1.2)
        if len(da)<n and all((p[0]-u[0])**2+(p[2]-u[2])**2>((r+w)*.68)**2 for u,w in da):
            da.append((p,r));bong(m,e,(p[0],p[1]-.10-r2.uniform(0,.12),p[2]),(r2.uniform(-28,24),r2.uniform(0,360),r2.uniform(-38,38)),r,kind)
    NU=mat('nu'+kind,'#ffc91f' if kind=='mai' else '#ff5f92',.4,sss=.3,coat=.3)
    for p,_ in tips:
        for k in range(2):
            a=r2.uniform(0,6.28);l=r2.uniform(.16,.34);q=(p[0]+l*math.cos(a),p[1]-.04,p[2]+l*math.sin(a))
            if r2.random()<.55:tube([p,((p[0]+q[0])/2+.02,q[1],(p[2]+q[2])/2),q],.012,BK,e,res=3);ball(q,(.058,.058,.078),NU,e,rot=(0,90-math.degrees(a),0),seg=16);ball((q[0]-.045*math.cos(a),q[1],q[2]-.045*math.sin(a)),(.042,.042,.045),m['leaf'],e,seg=12)
            elif r2.random()<(.75 if kind=='mai' else .45):lacay(m,e,(p[0],p[1]-.03,p[2]),(r2.uniform(-20,20),90-math.degrees(a),0),r2.uniform(.26,.42))
Q=int(os.environ.get('Q','40'));Z=float(os.environ.get('Z','1'));px=lambda v:int(v*Z);O='/tmp/art3d/a/'
def C_mai():s=reset();m=M2();studio(1.05);canh3(m,(-3.3,0,.9),(0,14,0),8,'mai',4.6,44,.39);cam((0,-16,0),(0,0,0),50,ortho=8);render(O+'canh-mai.png',px(1100),px(1100),Q)
def C_dao():s=reset();m=M2();studio(1.05);canh3(m,(-3.3,0,.9),(0,14,0),8,'dao',4.6,48,.39);cam((0,-16,0),(0,0,0),50,ortho=8);render(O+'canh-dao.png',px(1100),px(1100),Q)
def C_den():s=reset();m=M2();studio(.85);q=longden(m,None,(0,0,.42),1.0);tube([(0,0,1.2),(0,0,2.2)],.022,m['gold'],q);cam((0,-16,0),(0,0,-.05),50,ortho=4.6);render(O+'den.png',px(640),px(640),Q)
def C_bao():
    for i in range(4):s=reset();m=M2();studio(.98);_bao(m,i,None,F,False);cam((0,-12,0),(0,0,0),50,ortho=1.72);render(O+f'bao-{i}.png',px(560),px(560),Q)
def C_ve():
    for i,(c,c2) in enumerate((('#ffc02a','#f7961a'),('#ff8fb0','#ec5c8c'),('#1fa56c','#0b7348'))):
        s=reset();m=M2();studio(1);e=empty();B=datvang('nenve%d'%i,c,'ve',1.5,1.9,col2=c2,emit=.12,k=.95,gold=('#ffd35e','#fff6d0') if i!=0 else ('#fff0b0','#fffbe6'));P=[];a,b=.75,.95;n=11
        for x0,z0,x1,z1 in((-a,b,a,b),(a,b,a,-b),(a,-b,-a,-b),(-a,-b,-a,b)):
            if x0==x1:
                for k in range(n):
                    z=z0+(z1-z0)*(k+.5)/n;h=(z1-z0)/n
                    for j in range(9):P.append((x0-math.copysign(.034,x0)*math.sin(math.pi*j/8),z-h*.30+h*.60*j/8))
            else:P+=[(x0,z0),(x1,z1)]
        flat(P,.06,B,e,bev=.012);SV=vang('bac',[(.08,'#8d93a5'),(.14,'#f4f6fb'),(.18,'#b4bac9'),(.22,'#ffffff'),(.28,'#9aa0b2')],metal=.6,rough=.28,emit=.10)
        flat(rrect(1.20,.42,.07),.03,m['gold'],e,loc=(0,-.04,-.62),bev=.012);flat(rrect(1.12,.34,.05),.03,SV,e,loc=(0,-.06,-.62),bev=.008)
        cam((0,-12,0),(0,0,0),50,ortho=2.05);render(O+f've-{i}.png',px(640),px(640),Q)
def C_kim():
    s=reset();m=M2();studio(1.2);G=vang('vk',K,'quat');flat([(-.5,.62),(-.3,.86),(.3,.86),(.5,.62),(.44,.25),(0,-.8),(-.44,.25)],.25,G,None,bev=.09);tube([(x,-.225,z) for x,z in((-.40,.56),(-.25,.74),(.25,.74),(.40,.56),(.35,.24),(0,-.60),(-.35,.24))],.012,m['goldd'],None,cyclic=True) if False else None
    B=datvang('nenkim','#cf0a14','gam',.55,.55,rep=True,off=(.25,.25),emit=.1,rough=.3,coat=.7);flat([(-.31,.5),(-.18,.63),(.18,.63),(.31,.5),(.25,.22),(0,-.44),(-.25,.22)],.1,B,None,loc=(0,-.24,0),bev=.03)
    for a in range(9):t=R(40*a);ball((.215*math.sin(t),-.32,.32+.215*math.cos(t)),.024,m['gold'],None,seg=12)
    torus((0,-.31,.32),.17,.022,m['gold'],None,rot=(90,0,0));ball((0,-.32,.32),(.15,.09,.15),m['ruby'],None);ball((0,-.33,-.14),(.05,.04,.07),m['jade'],None,seg=20);cam((0,-12,0),(0,0,.03),50,ortho=2.1);render(O+'kim.png',px(420),px(420),Q)
def C_khung():
    s=reset();m=M2();studio(1.2);G=vang('vk',K,'quat');torus((0,0,0),1,.085,G,None,rot=(90,0,0));torus((0,-.03,0),.915,.018,m['gold'],None,rot=(90,0,0));torus((0,.02,0),1.07,.05,m['red'],None,rot=(90,0,0));torus((0,-.02,0),1.115,.010,m['gold'],None,rot=(90,0,0))
    for i in range(24):
        a=R(15*i);p=(math.sin(a),math.cos(a));cyl((p[0],-.075,p[1]),.047,.03,m['gold'],None,rot=(90,0,0),bev=.008,verts=32);cyl((p[0],-.082,p[1]),.037,.03,m['deep'],None,rot=(90,0,0),bev=.006,verts=24);ball((p[0],-.095,p[1]),.030,den_bong(),None,seg=18)
        a=R(15*i+7.5)
        for k in range(5):t=R(72*k);ball((math.sin(a)+.019*math.sin(t),-.088,math.cos(a)+.019*math.cos(t)),(.013,.007,.015),m['deep'],None,rot=(0,72*k,0),seg=10)
    cam((0,-12,0),(0,0,0),50,ortho=2.3);render(O+'khung.png',px(1100),px(1100),Q)
def C_num():
    s=reset();m=M2();studio(1.2);G=vang('vk',K,'quat');cyl((0,0,0),1,.3,G,None,rot=(90,0,0),bev=.1,verts=128);cyl((0,-.14,0),.84,.12,m['red'],None,rot=(90,0,0),bev=.04,verts=96);torus((0,-.20,0),.76,.014,m['gold'],None,rot=(90,0,0))
    for i in range(36):a=R(10*i);ball((.92*math.sin(a),-.155,.92*math.cos(a)),.024,m['gold'],None,seg=12)
    cam((0,-12,0),(0,0,0),50,ortho=2.1);render(O+'num.png',px(480),px(480),Q)
def C_trong():
    s=reset();m=M2();studio(1.25);G=vang('vt',K,'quat');B=datvang('mattrong','#7d040c','trong',6,6,plane='xy',emit=.16,rough=.36,coat=.5,gold=('#e8a02c','#fff0b4'))
    cyl((0,.12,0),3.05,.16,G,None,rot=(90,0,0),bev=.05,verts=160);e=empty();me=flat([(3.0*math.cos(R(2*i)),3.0*math.sin(R(2*i))) for i in range(180)],.02,B,e,loc=(0,.02,0),bev=.004);B2=B
    for n in B.node_tree.nodes:pass
    for r_,w in((3.02,.075),(2.76,.03),(2.10,.032),(1.46,.032),(.98,.032)):torus((0,0,0),r_,w,G,None,rot=(90,0,0))
    st=[];[st.append(((.90 if i%2==0 else .34)*math.sin(R(360*i/28)),(.90 if i%2==0 else .34)*math.cos(R(360*i/28)))) for i in range(28)];flat(st,.06,G,None,bev=.022);ball((0,-.05,0),(.26,.10,.26),G,None)
    for i in range(84):a=R(360/84*i);ball((2.885*math.sin(a),-.01,2.885*math.cos(a)),.045,G,None,seg=12)
    cam((0,-20,0),(0,0,0),50,ortho=6.3);render(O+'trong.png',px(1500),px(1500),Q)
if __name__=='__main__':
    for n in sys.argv[1:]:t=time.time();globals()['C_'+n]();print('DONE',n,round(time.time()-t,1),flush=True)
