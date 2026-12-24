import sys,json; sys.path.insert(0,'/tmp/bl')
from costume import *
from mathutils.bvhtree import BVHTree
which=sys.argv[1]; res=float(sys.argv[2]) if len(sys.argv)>2 else .6; samples=int(sys.argv[3]) if len(sys.argv)>3 else 24
C=json.load(open('/tmp/bl/costumes.json'))[which]
B=json.loads(json.dumps(KID if C.get('kid') else WOMAN if C['sex']=='f' else MAN))
if C.get('kid') and C['kind']=='aodai':
    B['prof']=[(z,a*(.93 if -4<z<-1.3 else .94 if -1.3<=z<-.9 else 1),b,y) for z,a,b,y in B['prof']]; B['rs']=.36
if 'body' in C:   # chinh hinh: rong vai, rong eo, chieu cao than
    kw,kz=C['body']
    kn=max(kw,.7) if C.get('kid') else 1
    B['prof']=[(z*kz if z<0 else z,a*kw if z<-.29 else a*kn,b*kw if z<-.29 else b*kn,y) for z,a,b,y in B['prof']]
    B['sh']=(B['sh'][0]*kw,B['sh'][1],B['sh'][2]*kz); B['rs']*=kw
KW,KZ=C.get('body',(1,1))
POSE=C['pose']; K0=C['kind']
def arm(s):
    if POSE=='front': e,w=(1.95,.1,-3.75),(.78,-1.75,-4.75)
    elif POSE=='back': e,w=(1.86,.5,-3.7),(1.15,1.5,-5.0)
    elif POSE=='side': e,w=(2.15,.2,-3.8),(2.05,-.25,-6.3)
    if C.get('kid'): e=(e[0]*(1.0 if POSE=='front' else .9),e[1],e[2]*.98); w=(w[0]*(1 if POSE=='front' else .95),w[1],w[2]*(1 if POSE=='front' else .94))
    elif C['sex']=='m': e=(e[0]*1.17,e[1],e[2]*1.03); w=(w[0]*(1.0 if POSE=='front' else 1.2),w[1]*1.08,w[2]*1.03)
    f=lambda p:(s*p[0]*KW,p[1]*KW,p[2]*KZ)
    return [(s*B['sh'][0],B['sh'][1],B['sh'][2]),f(e),f(w)]
re_,rw=((.27,.22) if C.get('kid') and K0=='aodai' else (.35,.23) if C['sex']=='f' or C.get('kid') else (.44,.28)); re_*=KW; rw*=KW
def arms(p,off,wr,k=.12,offe=None):
    d=None
    for s in(1,-1):
        a,b,c=arm(s); e=smin(cone(p,a,b,B['rs']+off,re_+(offe or off)),cone(p,b,c,re_+(offe or off),wr),k)
        d=e if d is None else np.minimum(d,e)
    return d
def cuff(c):   # ghim cổ tay áo dài bé để ống tay không tuột lên khi mô phỏng vải
    if not(C.get('kid') and K0=='aodai'): return 0
    d=np.min([np.linalg.norm(c-np.array(arm(s)[2]),axis=1) for s in(1,-1)],0); return np.clip((.62-d)/.2,0,1)*(torso(c,B)>.12)
H=C.get('h',.095)
body=lambda p:smin(torso(p,B),arms(p,0,rw),.25)
v,f=surf(body,(-3.6,-2.8,-12),(3.6,2.4,1),.08); bo=mesh('body',v,f)
def wristcut(c,back=.02,only=None):
    k=np.zeros(len(c),bool)
    for s in(1,-1):
        a,b,w=[np.array(x) for x in arm(s)]; d=(w-b)/np.linalg.norm(w-b)
        q=c-w; t=q@d; r=np.linalg.norm(q-t[:,None]*d,axis=1)
        k|=(t>-back)&(r<.62*KW)&(t<.8)&(torso(c,B)>C.get('loose',.07)+.1 if POSE!='side' else True)
    return k
skin=simple('skin','#e2ab86',.5,Subsurface_Weight=.12,Subsurface_Scale=.12)
gold=simple('gold','#f3b63c',.22,1); white=simple('white','#fff7ea',.6,Sheen_Weight=.3)
parts_back=[]; hands=[]
def collar(mt,z0,z1,a,b,yc,front,back,thick=.05,notch=0,trim=None):
    R=np.array(ring(z0,z1,a,b,yc,front,back))
    if notch: # khe hinh chu V phia truoc
        n=R.shape[1]
        for j in range(n):
            an=2*math.pi*j/n; dv=abs((an-1.5*math.pi)); 
            t=max(0,1-dv/.42); lo=R[0,j,2].copy(); R[:,j,2]=lo+(R[:,j,2]-lo)*(1-notch*t)
    # tach nua sau / nua truoc theo truc co
    n=R.shape[1]; mid=n//2
    fr=np.concatenate([R[:,mid:],R[:,:1]],1); bk=R[:,:mid+1]
    f_=grid_mesh('cof',fr,mt,thick=thick); b_=grid_mesh('cob',bk,mt,thick=thick); sub(f_); sub(b_)
    for o in(f_,b_): rest(o)
    parts_back.append(b_)
    if trim:
        parts_back.append(tube('tr',[tuple(p) for p in bk[-1]],.028,trim)); tube('tr',[tuple(p) for p in fr[-1]],.028,trim)
    return R
def front_bvh(o):
    dg=bpy.context.evaluated_depsgraph_get(); return BVHTree.FromObject(o,dg)
def proj(bvh,x,z,off):
    h=bvh.ray_cast(Vector((x,-9,z)),Vector((0,1,0)))
    return (x,(h[0].y if h[0] else 0)-off,z)
KU=KW if C.get('kid') else 1
def envelope(cx=0,cz=-4.62,y=-2.12):
    m=simple('lx','#c8130f',.38,Coat_Weight=.3); g=gold
    bpy.ops.mesh.primitive_cube_add(size=1,location=(cx,y,cz)); o=bpy.context.object; o.scale=(1.02,.07,1.62); o.data.materials.append(m)
    bpy.ops.object.transform_apply(location=False,scale=True); mo=o.modifiers.new('b','BEVEL'); mo.width=.035; mo.segments=3
    d=y-.045
    tube('v',[(cx-.42,d,cz-.7),(cx+.42,d,cz-.7),(cx+.42,d,cz+.7),(cx-.42,d,cz+.7),(cx-.42,d,cz-.7)],.0,g)
    for z in(-.72,.72): tube('v',[(cx-.42,d,cz+z),(cx+.42,d,cz+z)],.014,g)
    for x in(-.42,.42): tube('v',[(cx+x,d,cz-.72),(cx+x,d,cz+.72)],.014,g)
    for i in range(5):
        t=math.pi/2+i*math.tau/5; ball((cx+math.cos(t)*.155,d,cz+math.sin(t)*.155),.13,g,(1,.22,1))
    ball((cx,d-.03,cz),.05,m,(1,.5,1))
def hands_front(cz=-4.62,y=-2.12):
    # ban tay cam bao li xi: ngon cai phia truoc, bon ngon phia sau
    def hs(p):
        d=None
        for s in(1,-1):
            w=np.array(arm(s)[2])/KU; pal=np.array((s*.62,y+.3,cz-.12))
            q=cone(p,w-(0,0,.0),pal,.2,.25); 
            for i in range(4):
                z=cz+.12-i*.165; q=smin(q,cone(p,(s*.72,y+.28,z),(s*.3,y+.13,z+.03),.1,.085),.05)
            th=smin(cone(p,(s*.68,y+.2,cz+.08),(s*.56,y-.1,cz+.27),.13,.105),cone(p,(s*.56,y-.1,cz+.27),(s*.33,y-.13,cz+.4),.105,.085),.06)
            q=smin(q,th,.07); d=q if d is None else np.minimum(d,q)
        return d
    v,f=nets(hs,(-1.4,-3,-5.9),(1.4,-.9,-3.6),.035,.8); o=mesh('hand',v*KU,f,skin); sub(o); hands.append(o)
    nail=simple('nail','#f0bda3',.25)
    for s in(1,-1):
        n=ball(tuple(KU*q for q in(s*.35,y-.2,cz+.395)),.055*KU,nail,(1.25,.45,.85)); n.rotation_euler=(0,s*.5,0); hands.append(n)
K=C['kind']; loose=C.get('loose',.07)
if K in('aodai','nguthan'):
    man=K=='nguthan'
    def gar(p):
        z=p[...,2]/KZ; fl=np.clip(-4.0-z,0,99)*C.get('flare',.055)
        return smin(torso(p,B,loose*KW+fl),arms(p,.1*KW if not man else .13*KW,C.get('wrist',.4)*KW),.05 if C.get('kid') else .2)
    v,f=nets(gar,(-3.7,-3.0,-11.6*KZ),(3.7,2.6,.22),H); g=mesh('gar',v,f)
    sl=-4.75*KZ
    def pr(c):
        k=(c[:,2]>.0)|(c[:,2]<-11.3*KZ)|wristcut(c)
        k|=(c[:,2]<sl)&(np.abs(c[:,1]-.04)<.085)&(np.abs(c[:,0])>.7*KW)&(torso(c,B)<.75)&(arms(c,0,.3)>.3)
        return k
    cut(g,pr)
    simulate(g,bo,lambda c:np.maximum(np.clip((c[:,2]+.55)/.2,0,1)*(np.abs(c[:,0])<1.0*KW),cuff(c)),C.get('frames',18),C.get('shrink',-.035),C.get('bend',.05))
    mt=cloth_mat('vai',C['col'],C.get('rough',.5),C.get('sheen',.3),f"/tmp/bl/{C['img']}.png" if 'img' in C else None,C.get('is',(.141,.094)),C.get('io',(.5,1.0)),C.get('gold','#f0b53a'),box=C.get('box',False),metal=C.get('metal',.75))
    g.data.materials.append(mt)
    r=max(a for z,a,b,y in B['prof'][:2])*1.12
    so=g.modifiers.new('t','SOLIDIFY'); so.thickness=.03
    R=collar(mt,-.12,C.get('colh',.26 if C.get('kid') else .34),r,r*.98,.1,.16,.1,trim=gold if C.get('trim',1) else None)
    bv=front_bvh(g)
    bmat=gold
    if man:  # nam cuc khuy ben phai
        P5=[(0.0,-.02),(-.72,-.66),(-1.12,-1.5),(-1.3,-2.6),(-1.32,-3.8)]
        ed=[]
        for i in range(4):
            for t in np.linspace(0,1,7)[:-1]:
                x=P5[i][0]*(1-t)+P5[i+1][0]*t; z=P5[i][1]*(1-t)+P5[i+1][1]*t; ed.append(proj(bv,x*KW,z*KZ,.03))
        tube('vat',ed,.022,mt if not C.get('trim',1) else gold)
        for x,z in P5[1:]:
            p=proj(bv,x*KW,z*KZ,.07); ball(p,.085,bmat); 
        ball((.0,-.66*1.02+.1-.05,.12),.075,bmat)
    if C.get('pearl'):
        pm=simple('pearl','#fff3e2',.18,Coat_Weight=.6); n=34
        for i in range(n):
            t=math.pi*(i/(n-1)); x=math.cos(t)*.86*KW; z=-.18-math.sin(t)*1.15*KZ; p=proj(bv,x,z,.06); ball(p,.075+.02*math.sin(t),pm)
    if C.get('bodice'): pass
    tr=bo; cut(tr,lambda c:(c[:,2]>-4.7*KZ)|(torso(c,B)>.05)); tr.data.materials.append(simple('quan',C.get('quan','#fff6e6'),.45,Sheen_Weight=.3)); smooth(tr)
    if POSE=='front' :
        hands_front(-4.62*KZ/KU,-2.12*KW/KU)
        if C.get('prop','lixi')=='lixi': n0=set(S.objects); envelope(0,-4.62*KZ/KU,-2.12*KW/KU)
        for o in set(S.objects)-n0: o.location=o.location*KU; o.scale=o.scale*KU
if K=='vest':
    shirt=simple('somi',C.get('shirt','#f7faff'),.6,Sheen_Weight=.2,Emission_Strength=.22,Emission_Color=(.8,.9,1,1))
    v,f=nets(lambda p:torso(p,B,.05),(-2.6,-2.2,-4.9*KZ),(2.6,2,.1),.09); v=v.copy(); sh=mesh('shirt',v,f,shirt); sub(sh)
    def gar(p):
        z=p[...,2]/KZ
        return smin(torso(p,B,.2*KW+np.clip(-5.2-z,0,9)*.05),arms(p,.13*KW,.38*KW,.12),.16)
    v,f=nets(gar,(-3.9,-3.1,-7.7*KZ),(3.9,2.8,.12),H); g=mesh('gar',v,f)
    zb=-3.55*KZ  # cuc tren
    def vee(z): return np.interp(z,[zb,-.1],[0.02,.92*KW])
    def pr(c):
        k=(c[:,2]>-.02)|wristcut(c)
        fr=c[:,1]<0
        k|=fr&(c[:,2]>zb)&(np.abs(c[:,0])<vee(c[:,2]))
        lo=c[:,2]<zb-.55; k|=fr&lo&(np.abs(c[:,0])<(zb-.55-c[:,2])**2*.075)
        k|=(c[:,2]<-7.35*KZ)
        return k
    cut(g,pr)
    simulate(g,bo,lambda c:np.clip((c[:,2]+1.2)/.3,0,1)*(np.abs(c[:,0])<1.6*KW),12,-.012,3,.3,40)
    mt=cloth_mat('vai',C['col'],.92,.25,weave=.03,spec=.12); g.data.materials.append(mt)
    so=g.modifiers.new('t','SOLIDIFY'); so.thickness=.07; so.offset=1
    bv=front_bvh(g); lap=cloth_mat('ve',C.get('lapel',C['col']),C.get('lrough',.85),C.get('lsheen',.2),spec=C.get('lspec',.12))
    bs=front_bvh(sh)
    for s in(1,-1):
        rows=[]; n=40
        for i in range(n):
            t=i/(n-1); z=-.16*KZ+(zb+.16*KZ)*t
            xi=float(vee(z))*1.0-.03
            # mep ngoai: rong dan len, co khac ve
            wd=np.interp(t,[0,.17,.24,.245,.34,1],[.42,.52,.55,.86,.92,.05])*KW
            row=[]
            for j in range(9):
                u=j/8; x=xi+wd*u; p=proj(bv,s*x,z-.12*u*(1-t),.045+.075*math.sin(math.pi*min(1,u*1.0))*(1-t*.6))
                q=proj(bs,s*x,z,.12)
                row.append((p[0],min(p[1],q[1]),p[2]))
            rows.append(row)
        # be tron mep trong ra sau
        l=grid_mesh('lap',rows,lap,thick=.05); rest(l); sub(l)
    for z in(zb-.12,zb-1.05*KZ):
        p=proj(bv,.0,z,.05); b=ball(p,.125*KW,simple('khuy',C.get('btn','#1c1310'),.3),(1,.35,1))
    # tui nguc va khan
    x0,z0=1.12*KW,-2.1*KZ
    grid_mesh('tui',[[proj(bv,x0+.62*KW*u-.0,z0+.1*u-.16*w,.045) for u in np.linspace(0,1,8)] for w in(0,.5,1)],lap,thick=.04)
    km=simple('khan',C.get('khan','#e8331f'),.35,Sheen_Weight=.4)
    for a,h in((.1,.3),(.27,.4),(.45,.3)):
        grid_mesh('kh',[[proj(bv,x0+a*KW+(u-.5)*.26*KW*(1-w)+.02,z0+.02+w*h*KW,.055) for u in np.linspace(0,1,5)] for w in np.linspace(0,.96,6)],km,thick=.03)
    for zz in(-5.35*KZ,):
        for s in(1,-1): grid_mesh('nap',[[proj(bv,s*(1.0+.62*u)*KW,zz-.3*w+.05*u,.05) for u in np.linspace(0,1,8)] for w in(0,.5,1)],lap,thick=.05)
    # co so mi: vong dung + hai canh gap
    r=max(a for z,a,b,y in B['prof'][:2])*1.07
    collar(shirt,-.15,.34,r,r*.97,.1,.2,.14,thick=.05,notch=.35)
    for s in(1,-1):
        rows=[]
        for i in range(14):
            t=i/13; an=-math.pi/2+s*(.05+t*1.75)
            top=(math.cos(an)*r*1.05,.1+math.sin(an)*r*1.03-.02,.31+.14*t-.16*(1-t)**2)
            ln=.62-.32*t; out=.16+.1*t
            tip=(top[0]*(1+out*.6)+s*.3*(1-t)**2,top[1]*(1+.22)-.06,top[2]-ln)
            rows.append([tuple(np.array(top)*(1-w)+np.array(tip)*w+np.array((0,-.05*math.sin(math.pi*w),0))) for w in np.linspace(0,1,6)])
        c_=grid_mesh('canh',rows,shirt,thick=.05); sub(c_,2)
    tm=cloth_mat('cavat',C.get('tie') or '#c01818',.3,.3,C.get('timg') and f"/tmp/bl/{C['timg']}.png",(1.1,1.1),(0,0),box=True,metal=.7)
    yk=.1-r-.12
    KN=.72 if C.get('kid') else 1
    if C.get('bow'):
        for s in(1,-1):
            rows=[[(s*(.07+.5*u)*KN,yk-.12-.1*math.sin(math.pi*u),-.17+(w-.5)*(.17+.34*u)*KN) for w in np.linspace(0,1,7)] for u in np.linspace(0,1,10)]
            o=grid_mesh('no',rows,tm,thick=.12); rest(o); sub(o,2)
        o=ball((0,yk-.22,-.17),.105*KN,tm,(1,.7,1.15)); rest(o)
    elif C.get('tie'):
        rows=[]
        for t in np.linspace(0,1,40):
            z=-.42+(zb+.1+.42)*t; w=(.13+.2*t)
            rows.append([proj(bs,x,z,.1+.05*(1-(x/w)**2)) for x in np.linspace(-w,w,9)])
        o=grid_mesh('cv',rows,tm,thick=.03); rest(o)
        rows=[[(x,yk-.08-.1*(1-(x/w)**2),z) for x in np.linspace(-w,w,9)] for z,w in((-.03,.2),(-.1,.215),(-.25,.17),(-.4,.12),(-.47,.1))]
        o=grid_mesh('nut',rows,tm,thick=.05); rest(o); sub(o,2)
    v,f=nets(lambda p:smin(torso(p+np.array((0,0,.0)),B)+np.clip(-6.9*KZ-p[...,2],0,9)*3,np.minimum(*[cone(p,(s*.86*KW,.08,-6.4*KZ),(s*.98*KW,.12,-13*KZ),.98*KW,.72*KW) for s in(1,-1)]),.1),(-2.6,-2.2,-11.8),(2.6,2.2,-4.6*KZ),.09); tr=mesh('quan',v,f); sub(tr); bo.hide_render=True; allhide=[bo]
    tr.data.materials.append(simple('quan',C.get('quan',C['col']),.8,Sheen_Weight=.3)); smooth(tr)
    if POSE=='front': hands_front(-4.62*KZ,-2.3*KW); envelope(0,-4.62*KZ,-2.3*KW)
lights(); camera(res,bottom=-8.2 if C.get('kid') else -10.6)
out=f'/tmp/bl/out/{which}'
allm=[o for o in S.objects if o.type in('MESH','CURVE') and not o.hide_render]
for o in parts_back: o.hide_render=True
render(out+'.png',samples)
# lop sau co: chi phan co phia sau, che boi phan truoc
for o in parts_back: o.hide_render=False
for o in allm:
    if o not in parts_back: o.is_holdout=False; o.hide_render=True
render(out+'_back.png',samples)
if hands:
    for o in allm: o.hide_render=False; o.is_holdout=o not in hands
    render(out+'_hand.png',16)
