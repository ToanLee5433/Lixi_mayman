# Dê Lộc bản chi tiết: lông xoăn, sừng có vành, áo dài gấm dệt vàng, khăn đóng, kính tráng gương.
import sys;sys.path.insert(0,'/tmp/art3d')
from chitiet import *
from chitiet import _obj,bmesh,_bao
F='/tmp/art3d/f.ttf'
def _sung(m):
    k='sungA'
    if k in bpy.data.materials:return bpy.data.materials[k]
    M_=mat(k,'#d98a2b',.32,coat=.6);nt=M_.node_tree;N=nt.nodes.new;L=nt.links.new;tc=N('ShaderNodeTexCoord');n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=2.2;L(tc.outputs['Object'],n.inputs[0]);r=N('ShaderNodeValToRGB');L(n.outputs['Fac'],r.inputs[0]);r.color_ramp.elements[0].position=.3;r.color_ramp.elements[0].color=srgb('#b9671a');r.color_ramp.elements[1].position=.72;r.color_ramp.elements[1].color=srgb('#eba53f');L(r.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']);return M_
def quet(pts,rad,m,parent,sides=28):
    """ống quét theo đường, bán kính đổi dày đặc: dùng cho sừng có vành"""
    me=bpy.data.meshes.new('q');bm=bmesh.new();P=[Vector(p) for p in pts];up=Vector((0,1,0));rows=[]
    for i,p in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();a=d.cross(up).normalized();b=d.cross(a).normalized()
        rows.append([bm.verts.new(p+(a*math.cos(2*math.pi*j/sides)*1.0+b*math.sin(2*math.pi*j/sides)*.92)*rad[i]) for j in range(sides)])
    for u,w in zip(rows,rows[1:]):
        for j in range(sides):bm.faces.new((u[j],u[(j+1)%sides],w[(j+1)%sides],w[j]))
    bm.faces.new(rows[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    for f in bm.faces:f.smooth=True
    bm.to_mesh(me);bm.free();o=bpy.data.objects.new('q',me);bpy.context.collection.objects.link(o);me.materials.append(m)
    if parent:o.parent=parent
    return o
def longxoan(pts,m,parent,vox=.02,it=2):
    """cụm lông: mỗi điểm một lọn, giữ khe giữa các lọn"""
    return fluff(pts,m,parent,vox=vox,it=it)
def lon(m,parent,p,r,n):
    """lọn xoắn ốc nổi trên lông"""
    e=empty(p,(0,0,0),r,parent);e.rotation_euler=Vector(n).to_track_quat('Z','Y').to_euler()
    q=[((1-.82*t)*.8*math.cos(t*10.5),(1-.82*t)*.8*math.sin(t*10.5),.12+.34*t) for t in [i/16 for i in range(17)]];tube(q,.23,m,e,taper=[.7+.3*math.sin(math.pi*min(1,i/9)) if i<9 else 1-.03*(i-9) for i in range(17)],res=5)
def de(m,parent=None,loc=(0,0,0),scale=1,rot=(0,0,0),font=F,mood='cool',body_on=True,cam_bao=True,hat=True):
    g=empty(loc,rot,scale,parent);rnd=random.Random(5)
    W=mat('longA','#ffffff',.8,sss=.3,sheen=.6,bump=(26,.3),emit=.10,emitcol='#fff4e6');SK=mat('daA','#fffaf2',.5,sss=.25,emit=.05,emitcol='#fff0e0');MZ=mat('mom','#ffdcc6',.42,sss=.3,coat=.15);H=_sung(m)
    if body_on:
        A=datvang('ao','#cf0913','gam',.95,.95,plane='xz',rep=True,rough=.44,coat=.12,sheen=.8,vai=40,col2=None,emit=.12);HV=datvang('gau','#8d0310','hoivan',.62,.17,plane='xz',rep=True,off=(0,.36),emit=.15,rough=.4)
        lathe([(.05,-.2),(.86,-.2),(.93,-.17),(.92,-.08),(.86,.1),(.81,.35),(.745,.65),(.63,.95),(.47,1.18),(.3,1.32)],A,g,scale=(1,.86,1))
        lathe([(.90,-.225),(.965,-.205),(.96,-.12),(.925,.015),(.875,.03)],HV,g,scale=(1,.86,1))
        for z,r,w in((-.215,.955,.026),(.028,.905,.018)):torus((0,0,z),r,w,m['gold'],g,sc=(1,.86,1))
        prof=[(-.2,.93),(-.1,.925),(.1,.86),(.35,.81),(.65,.745),(.95,.63),(1.18,.47),(1.32,.3)]
        rad=lambda z:next((r0+(r1-r0)*(z-z0)/(z1-z0) for (z0,r0),(z1,r1) in zip(prof,prof[1:]) if z0<=z<=z1),.8)
        P=lambda x,z,o=.012:(x,-.86*math.sqrt(max(.02,rad(z)**2-x*x))-o,z)
        # vạt chéo, nẹp đôi và khuy tết
        V_=[(-.02,1.20),(.13,1.08),(.25,.90),(.30,.66),(.31,.36),(.31,.06)]
        tube([P(x,z,.014) for x,z in V_],.026,m['gold'],g);tube([P(x-.055,z-.012,.012) for x,z in V_[1:]],.009,m['gold'],g)
        for x,z in((.17,1.02),(.275,.80),(.305,.56),(.31,.32)):
            p=P(x,z,.045);ball(p,.052,m['jade'],g,seg=24);torus(p,.052,.011,m['gold'],g,rot=(90,0,0))
            for s in(-1,1):tube([P(x+s*.05,z,.03),P(x+s*.11,z+.022,.03),P(x+s*.16,z,.03),P(x+s*.11,z-.022,.03),P(x+s*.05,z,.03)],.011,m['gold'],g)
        # cổ đứng
        lathe([(.36,1.2),(.42,1.22),(.41,1.40),(.36,1.42)],HV,g,scale=(1,.9,1));torus((0,0,1.415),.385,.02,m['gold'],g,sc=(1,.9,1))
        # ngọc bội
        p=P(-.40,.62,.03);torus((p[0],p[1]-.03,p[2]),.115,.035,m['jade'],g,rot=(80,0,-22));tube([P(-.36,.94,.02),P(-.39,.84,.03),(p[0],p[1]-.03,p[2]+.11)],.010,m['gold'],g);tua(m,g,(p[0],p[1]-.05,p[2]-.15),.27,'gold',10)
        for x in(-.36,.36):ball((x,-.4,-.3),(.25,.34,.17),m['hoof'],g);torus((x,-.4,-.2),.2,.03,m['gold'],g,sc=(1.1,1.4,1))
    h=empty((0,-.05,1.98),(0,0,0),1,g);h.name='DAU'
    ball((0,0,0),(.77,.69,.75),SK,h)
    # bờm lông quanh mặt: ba vòng lọn, lọn xoắn nằm trên
    c=[]
    for ring,(rr,yy,sz,n) in enumerate(((.72,-.12,.155,17),(.80,.12,.18,17),(.70,.38,.22,13))):
        for i in range(n):
            a=2*math.pi*(i+.5*(ring%2))/n;z=math.sin(a);x=math.cos(a)
            if ring==0 and z>.55:continue
            c.append(((x*rr*1.02,yy+rnd.uniform(-.03,.03),z*rr*.97-.02),sz*rnd.uniform(.88,1.1)))
    longxoan(c,W,h)
    for (x,y,z),r in c[:17]:
        if z<.35:lon(W,h,(x*1.02,y-r*.72,z),r*.62,(x*.55,-1,z*.45))
    # mõm
    ball((0,-.5,-.28),(.5,.4,.355),MZ,h);tube([(0,-.90,-.20),(0,-.915,-.27),(0,-.905,-.335)],.013,mat('nhan','#d98f7c',.5),h)
    for x in(-.13,.13):ball((x,-.885,-.165),(.055,.02,.026),mat('mui','#a84f48',.4),h,rot=(0,-28 if x>0 else 28,0),seg=20)
    for x in(-1,1):
        for k in range(3):ball((x*(.30+.055*k),-.80+.045*k,-.23-.055*(k%2)),.0105,mat('tannhang','#e09a80',.6),h,seg=8)
    if mood=='soc':ball((0,-.84,-.43),(.12,.09,.15),m['mouth'],h);ball((0,-.90,-.50),(.075,.04,.05),m['tongue'],h)
    elif mood=='nghi':tube([(-.14,-.885,-.40),(0,-.915,-.42),(.16,-.875,-.36)],.028,m['mouth'],h)
    elif mood=='thuong':tube([(-.18,-.87,-.36),(-.09,-.905,-.415),(0,-.91,-.375),(.09,-.905,-.415),(.18,-.87,-.36)],.026,m['mouth'],h)
    elif mood=='buon':tube([(-.16,-.885,-.46),(0,-.92,-.37),(.16,-.885,-.46)],.028,m['mouth'],h)
    else:
        ball((0,-.80,-.405),(.26,.12,.155),m['mouth'],h);ball((0,-.855,-.475),(.155,.08,.07),m['tongue'],h)
        ball((0,-.875,-.325),(.12,.045,.042),m['white'],h)
    LEN=mat('trong','#0c0610',.07 if mood=='cool' else .32,coat=1 if mood=='cool' else .12);nt=LEN.node_tree
    if not any(n.type=='VALTORGB' for n in nt.nodes):
        N=nt.nodes.new;tc=N('ShaderNodeTexCoord');sp=N('ShaderNodeSeparateXYZ');nt.links.new(tc.outputs['Object'],sp.inputs[0]);mr=N('ShaderNodeMapRange');mr.inputs[1].default_value=-.2;mr.inputs[2].default_value=.18;nt.links.new(sp.outputs['Y'],mr.inputs[0]);r=N('ShaderNodeValToRGB');nt.links.new(mr.outputs[0],r.inputs[0]);r.color_ramp.elements[0].color=srgb('#7a1530');r.color_ramp.elements[1].color=srgb('#07040c');e=r.color_ramp.elements.new(.55);e.color=srgb('#260a24');I=nt.nodes['Principled BSDF'].inputs;nt.links.new(r.outputs[0],I['Base Color']);nt.links.new(r.outputs[0],I['Emission Color']);I['Emission Strength'].default_value=.35
    gl=empty((0,0,0),(0,0,0),1,h)
    if mood!='cool':gl.location=(0,-.10,.29);gl.rotation_euler=(R(-17),0,R(-3))
    for s in(-1,1):
        if mood!='cool':
            E=lambda pts,w=.03:tube([((.29+x)*s,-.668+abs(x)*.10,.05+z) for x,z in pts],w,m['black'],h)
            if mood=='vui':E([(-.14,-.06),(-.08,.04),(0,.08),(.08,.04),(.14,-.06)],.034);E([(.10,.02),(.165,.045)],.018);E([(.13,-.03),(.195,-.02)],.018)
            elif mood=='buon':E([(-.13,.07),(-.05,-.01),(.05,-.05),(.14,-.05)]);tube([(.14*s,-.70,.33),(.29*s,-.69,.29),(.42*s,-.6,.21)],.026,m['hoof'],h)
            else:
                g0=1.22 if mood=='soc' else 1.12 if mood=='thuong' else 1;y0=.045
                ball((.27*s,-.60,y0),(.155*g0,.09,.175*g0),m['white'],h);d=(0,0) if mood!='nghi' else (.045,.05)
                k=.62 if mood=='soc' else 1.12 if mood=='thuong' else 1
                ball((.262*s+d[0],-.685,y0+d[1]),(.098*k,.03,.112*k),mat('mong','#5a2a10',.1,coat=1),h);ball((.262*s+d[0],-.702,y0+d[1]),(.066*k,.022,.078*k),m['black'],h)
                ball((.238*s+d[0]-.02,-.722,y0+d[1]+.05*k),(.032,.012,.034),mat('sang','#ffffff',.2,emit=1),h,seg=14);ball((.29*s+d[0]+.01,-.72,y0+d[1]-.05*k),(.015,.008,.016),mat('sang','#ffffff',.2,emit=1),h,seg=12)
                tube([((.27+x*g0)*s,-.665+abs(x)*.14,y0+.155*g0+z) for x,z in((-.14,-.07),(-.06,.0),(.05,.012),(.15,-.05),(.20,-.03))],.02,m['black'],h)
                if mood=='nghi':tube([(.14*s,-.70,.29+(.05 if s>0 else 0)),(.29*s,-.69,.32+(.08 if s>0 else 0)),(.42*s,-.6,.27+(.05 if s>0 else 0))],.028,m['hoof'],h)
                if mood=='thuong':tube([(.13*s,-.70,.335),(.27*s,-.69,.31),(.40*s,-.6,.24)],.024,m['hoof'],h)
            if mood=='buon':ball((.36*s,-.665,-.10),(.055,.038,.085),mat('tear','#8fd8ff',.03,coat=1,emit=.15),h);ball((.39*s,-.66,-.24),(.034,.024,.05),mat('tear','#8fd8ff',.03),h)
        ball((.52*s,-.5,-.17),(.145,.06,.105),mat('ma','#ff8f9c',.55,sss=.3),h,rot=(0,0,35*s))
        e=empty((.76*s,-.02,.02),(0,26*s,14*s),1,h);ball((.34*s,0,0),(.43,.1,.2),SK,e);ball((.37*s,-.068,0),(.32,.05,.125),m['pink'],e)
        for k in range(4):ball(((.04+.05*k)*s,-.085,.10-.055*k),(.085,.05,.085),W,e,seg=16)
        torus((.66*s,-.03,-.10),.055,.013,m['gold'],e,rot=(90,0,0))
        # sừng: xoắn ra ngoài, vành nổi thưa dần về ngọn
        N_=340;pts=[];rd=[]
        for i in range(N_):
            t=i/(N_-1);a=R(208-478*t);q=.44*(1-t*.66);pts.append((s*(.76+q*math.cos(a)+.10*t),.18-.50*t,.82+q*math.sin(a)))
            ph=(t**.88*24)%1;rg=.93+.12*ph**1.6*(1 if ph<.86 else (1-ph)/.14);rd.append(.205*(1-t)**.62*rg+.012)
        quet(pts,rd,H,h)
        for t in(.0,):pass
        i=30;d=(Vector(pts[i+2])-Vector(pts[i-2])).normalized();t_=torus(pts[i],.205,.036,m['gold'],h);t_.rotation_euler=d.to_track_quat('Z','Y').to_euler();i=45;d=(Vector(pts[i+2])-Vector(pts[i-2])).normalized();t_=torus(pts[i],.195,.018,m['gold'],h);t_.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        lens=smooth([(-.25,.12),(-.2,.17),(.2,.18),(.27,.13),(.28,.0),(.22,-.13),(.1,-.2),(-.04,-.2),(-.16,-.14),(-.24,-.02)])
        flat([(x*s,z) for x,z in lens],.03,LEN,gl,loc=(.31*s,-.775,.12),rot=(-6,0,14*s),bev=.03)
        q=empty((.31*s,-.80,.12),(-6,0,14*s),1,gl);tube([(x*s*1.09,.0,z*1.11) for x,z in lens[::3]],.027,m['gold'],q,cyclic=True)
        for k,(x,l) in enumerate(((-.10,.15),(-.045,.09))):tube([(x-.045,-.052,.06+l*.0),(x+l*.55,-.052,.06+l)],.011 if k else .02,mat('loe','#ffffff',.3,emit=.9),q)
        if mood=='cool':tube([(.62*s,-.64,.24),(.80*s,-.1,.2)],.03,m['gold'],h)
        else:tube([(.60*s,-.62,.2),(.72*s,-.2,.08)],.026,m['gold'],gl)
    tube([(-.075,-.825,.21),(0,-.86,.245),(.075,-.825,.21)],.03,m['gold'],gl);tube([(-.10,-.80,.27),(0,-.835,.30),(.10,-.80,.27)],.018,m['gold'],gl)
    # khăn đóng nhiều nếp, có mặt ngọc
    NV=mat('khan','#16337e',.5,sheen=.8,bump=(60,.25))
    for i in range(7):z=.40+.058*i;torus((0,.02,z),.70-.0085*i*i*.62-.004*i,.062,NV,h,rot=(-8,0,0))
    ball((0,.02,.62),(.50,.50,.19),NV,h)
    for z,r in((.375,.735),(.805,.485)):torus((0,.02,z),r,.02,m['gold'],h,rot=(-8,0,0))
    if mood=='cool' :
        j=empty((0,-.70,.66),(-14,0,0),.95,h);flat([(-.20,.0),(-.13,.07),(-.09,.17),(0,.27),(.09,.17),(.13,.07),(.20,0),(.10,-.07),(0,-.12),(-.10,-.07)],.035,m['gold'],j,bev=.016);ball((0,-.05,.05),(.065,.04,.08),m['ruby'],j,seg=28);torus((0,-.045,.05),.075,.011,m['goldr'],j,rot=(90,0,0),sc=(1,1.25,1))
    longxoan([((x,y,z),r) for x,y,z,r in((0,-.63,.37,.13),(-.13,-.60,.36,.11),(.13,-.60,.36,.11),(-.23,-.56,.33,.09),(.23,-.56,.33,.09),(.03,-.70,.30,.085),(-.08,-.69,.29,.075))],W,h,vox=.018)
    # râu: ba lọn thuôn xoắn
    for dx,l,w in((-.09,.30,.12),(.09,.30,.12),(0,.46,.15)):
        n=26;quet([(dx+.035*math.sin(i/n*7)*(i/n),-.60-.03*i/n,-.60-l*i/n) for i in range(n)],[w*(1-(i/n)**1.5)*(1+.07*math.sin(i*1.5))+.006 for i in range(n)],W,h,20)
    if body_on:
        longxoan([((.42*math.sin(R(a)),-.40*math.cos(R(a)),1.45+.02*(k%2)),.115) for k,a in enumerate(range(0,360,20))],W,g,vox=.02)
        TA=datvang('tayao','#cf0913','gam',.62,.62,plane='xz',rep=True,off=(.3,.1),rough=.44,coat=.12,sheen=.8,vai=40,emit=.12)
        def arm(s,el,ha):
            tube([(.36*s,-.04,.95),(.68*s,-.08,.86),el,ha],.23,TA,g,taper=[.95,1.05,1,1.04])
            d=(Vector(ha)-Vector(el)).normalized();q=empty(tuple(Vector(ha)+d*.0),(0,0,0),1,g);q.rotation_euler=d.to_track_quat('Z','Y').to_euler()
            lathe([(.235,-.09),(.262,-.08),(.275,.055),(.25,.07),(.19,.06)],mat('covang','#8d0310',.4,coat=.4),q);torus((0,0,-.085),.247,.018,m['gold'],q);torus((0,0,.06),.262,.022,m['gold'],q)
            for i in range(12):a=R(30*i);ball((.272*math.cos(a),.272*math.sin(a),-.012),.026,m['gold'],q,seg=12)
            longxoan([(tuple(Vector(ha)+d*.13+Vector((.11*math.cos(R(a)),.05*math.sin(R(a)),.05*math.sin(R(a))))),.12) for a in range(0,360,60)]+[(tuple(Vector(ha)+d*.24),.135)],W,g,vox=.02)
            for x in(-.085,.085):ball(tuple(Vector(ha)+d*.42+Vector((x,0,0))),(.092,.12,.145),m['hoof'],g)
            return Vector(ha)+d*.42
        arm(-1,(-1.08,-.15,.85),(-1.22,-.3,1.32));arm(1,(1.02,-.35,.72),(1.16,-.62,1.15))
        if cam_bao:
            for k,(i,rr) in enumerate(((4,-34),(3,-14),(0,8))):q=empty((1.2,-.75+.09*(2-k),1.4),(8,-rr,-8),1,g);baolixi(m,q,(0,0,.55),scale=.74,i=i,sign=None,font=font)
    return g
def nen_vang(m,parent=None,loc=(0,0,0),rot=(0,0,0),s=1):
    """nén vàng hình thuyền"""
    e=empty(loc,rot,s,parent);prof=[]
    def f(bm):
        A,B=28,14;rows=[]
        for i in range(A+1):
            u=2*i/A-1;w=.20*(1-abs(u)**3)**.5+.02;z=.20*abs(u)**2.2;h_=.17
            rows.append([bm.verts.new((u*.5,w*math.cos(2*math.pi*j/B),z+(h_*.55*math.sin(2*math.pi*j/B) if math.sin(2*math.pi*j/B)<0 else .05*math.sin(2*math.pi*j/B)))) for j in range(B)])
        for a,b in zip(rows,rows[1:]):
            for j in range(B):bm.faces.new((a[j],a[(j+1)%B],b[(j+1)%B],b[j]))
        bm.faces.new(rows[0]);bm.faces.new(rows[-1]);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    _obj('nenv',f,m['gold'],e,(0,0,0),(0,0,0),1);ball((0,0,.07),(.19,.13,.13),m['gold'],e,seg=32);return e
def dong(m,n=54,rx=1.75,ry=.7,h=.42,seed=3,cy=0,z=0):
    rnd=random.Random(seed)
    for i in range(n):
        a=rnd.uniform(0,6.28);q=math.sqrt(rnd.random());xu(m,None,(rx*q*math.cos(a),cy+ry*q*math.sin(a),z+h*(1-q)*rnd.uniform(.5,1)),(rnd.uniform(-50,60),rnd.uniform(-50,50),rnd.uniform(0,180)),rnd.uniform(.18,.29))
