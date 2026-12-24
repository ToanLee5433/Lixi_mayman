import sys; sys.path.insert(0,'/tmp/bl')
from costume import *
import random
which=sys.argv[1]; res=float(sys.argv[2]); samples=int(sys.argv[3]); only=sys.argv[4] if len(sys.argv)>4 else 'all'
rnd=random.Random(which)
# don vi met. San z=0, nguoi dung tai y=0, may anh y=-7 cao 1.35
def img(name,path,rough=.6,scale=None,emit=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=NT(m); b=t.n['Principled BSDF']; im=t.add('ShaderNodeTexImage',image=bpy.data.images.load(path)); b.inputs['Roughness'].default_value=rough
    if scale:
        co=t.add('ShaderNodeTexCoord'); mp=t.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; t.link(co.outputs['Object'],mp.inputs[0]); t.link(mp.outputs[0],im.inputs[0])
    t.link(im.outputs[0],b.inputs['Base Color'])
    if emit: t.link(im.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit
    return m
def noisy(name,a,b_,sc=4,rough=.7,stretch=(1,1,1),bump=.15,metal=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=NT(m); b=t.n['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    co=t.add('ShaderNodeTexCoord'); mp=t.add('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; n=t.add('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=6
    t.link(co.outputs['Object'],mp.inputs[0]); t.link(mp.outputs[0],n.inputs[0]); r=t.add('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.32; r.color_ramp.elements[1].position=.68
    r.color_ramp.elements[0].color=(*srgb(a),1); r.color_ramp.elements[1].color=(*srgb(b_),1); t.link(n.outputs[0],r.inputs[0]); t.link(r.outputs[0],b.inputs['Base Color'])
    bu=t.add('ShaderNodeBump'); bu.inputs['Strength'].default_value=bump; t.link(n.outputs[0],bu.inputs['Height']); t.link(bu.outputs[0],b.inputs['Normal']); return m
def glow(name,col,e,base=None):
    m=simple(name,base or col,.6); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(*srgb(col),1); b.inputs['Emission Strength'].default_value=e; return m
def box(x,y,z,w,d,h,m,bev=.01,rz=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z+h/2),rotation=(0,0,rz)); o=bpy.context.object; o.scale=(w,d,h); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(m)
    if bev: q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=2
    return o
def cyl(x,y,z,r,h,m,r2=None,n=32):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=h,location=(x,y,z+h/2)); o=bpy.context.object; o.data.materials.append(m)
    return o
def lathe(x,y,z,prof,m,s=1):
    rows=[[(x+r*s*math.cos(a),y+r*s*math.sin(a),z+h*s) for a in np.linspace(0,2*math.pi,40,endpoint=False)] for r,h in prof]
    o=grid_mesh('l',rows,m,closed=True); o.modifiers.new('n','EDGE_SPLIT').split_angle=1; return o
def plane(x,y,z,w,h,m,ry=0):
    me=bpy.data.meshes.new('p'); me.from_pydata([(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[],[(0,1,2,3)]); u=me.uv_layers.new()
    for i,c in enumerate(((0,0),(1,0),(1,1),(0,1))): u.data[i].uv=c
    o=bpy.data.objects.new('p',me); S.collection.objects.link(o); o.location=(x,y,z); me.materials.append(m); o.rotation_euler=(0,ry,0); return o
def ground(m,s=40):
    bpy.ops.mesh.primitive_plane_add(size=s,location=(0,8,0)); bpy.context.object.data.materials.append(m)
gold=simple('vang','#f0b040',.28,1); black=simple('den','#160b08',.5)
def lantern(x,y,z,s=1,col='#d3160f',e=1.1,kind='tron',cord=2):
    m=glow('ld'+col,col,e*.5,col); 
    if kind=='tron': pr=[(.06,-.17),(.13,-.15),(.19,-.08),(.205,0),(.19,.08),(.13,.15),(.06,.17)]
    elif kind=='dai': pr=[(.05,-.26),(.11,-.22),(.14,-.1),(.145,0),(.14,.1),(.11,.22),(.05,.26)]
    else: pr=[(.05,-.2),(.09,-.17),(.2,.03),(.19,.1),(.12,.16),(.06,.18)]
    # khia mui
    n=48; rows=[]
    zz=np.linspace(pr[0][1],pr[-1][1],16); rr=P([p[1] for p in pr],[p[0] for p in pr])(zz)
    for r,h in zip(rr,zz): rows.append([(x+s*r*(1-.035*abs(math.cos(j*math.pi/n*8)))*math.cos(2*math.pi*j/n),y+s*r*(1-.035*abs(math.cos(j*math.pi/n*8)))*math.sin(2*math.pi*j/n),z+s*h) for j in range(n)])
    grid_mesh('ld',rows,m,closed=True)
    for h in(pr[0][1]-.02,pr[-1][1]): cyl(x,y,z+s*h,.07*s,.025*s,gold)
    tube('day',[(x,y,z+s*.18),(x,y,z+s*.18+cord)],.004,black)
    ts=simple('tua','#c0140c',.7); 
    for i in range(12): a=i*math.tau/12; tube('tua',[(x,y,z-s*(abs(pr[0][1])+.02)),(x+s*.02*math.cos(a),y+s*.02*math.sin(a),z-s*(abs(pr[0][1])+.12)),(x+s*.03*math.cos(a),y+s*.03*math.sin(a),z-s*(abs(pr[0][1])+.28))],.0035*s,ts,4)
_pet={}
def petal_mesh(kind):
    if kind in _pet: return _pet[kind]
    col={'dao':('#ff7fa6','#ffc3d4'),'mai':('#ffc414','#ffdf45'),'dodao':('#f0436c','#ff9db4'),'trang':('#fff2ee','#ffd9e0')}[kind]
    m=bpy.data.materials.new('ph'+kind); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; t=NT(m); at=t.add('ShaderNodeAttribute',attribute_name='k'); mx=t.add('ShaderNodeMix',data_type='RGBA'); t.link(at.outputs['Fac'],mx.inputs['Factor']); mx.inputs[6].default_value=(*srgb(col[0]),1); mx.inputs[7].default_value=(*srgb(col[1]),1); t.link(mx.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.55; b.inputs['Subsurface Weight'].default_value=.0; t.link(mx.outputs[2],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.12
    ns=simple('nhuy'+kind,'#ffb300' if kind!='mai' else '#c2490a',.5)
    V=[];F=[];K=[];MI=[]
    for lay in range(2 if kind!='mai' else 1):
        for i in range(5):
            a=i*math.tau/5+lay*.63; b0=len(V); nu,nv=6,5; sc=1-.25*lay
            for u in range(nu):
                for v in range(nv):
                    r=.08+.95*u/(nu-1); w=(v/(nv-1)-.5)*1.0*math.sin(min(1,u/(nu-1)*.78+.12)*math.pi)**.7*(1.05); 
                    rr=r*(1-(.08 if v==2 and u==nu-1 else 0)); h=.35*r*r*(.6+.9*lay)+.28*w*w*1.6
                    V.append((sc*(rr*math.cos(a)-w*math.sin(a)),sc*(rr*math.sin(a)+w*math.cos(a)),h+.02*lay)); K.append(u/(nu-1))
            for u in range(nu-1):
                for v in range(nv-1): F.append((b0+u*nv+v,b0+(u+1)*nv+v,b0+(u+1)*nv+v+1,b0+u*nv+v+1)); MI.append(0)
    for i in range(9):
        a=i*math.tau/9; r=.3 if i else 0; x,y,z=r*math.cos(a),r*math.sin(a),.3; b0=len(V)
        for dx,dy,dz in((.06,0,0),(0,.06,0),(-.06,0,0),(0,-.06,0),(0,0,.07),(0,0,-.3)): V.append((x+dx,y+dy,z+dz)); K.append(0)
        for q in((0,1,4),(1,2,4),(2,3,4),(3,0,4),(1,0,5),(2,1,5),(3,2,5),(0,3,5)): F.append(tuple(b0+k for k in q)); MI.append(1)
    me=bpy.data.meshes.new('hoa'+kind); me.from_pydata(V,[],F); at=me.attributes.new('k','FLOAT','POINT'); at.data.foreach_set('value',K); me.materials.append(m); me.materials.append(ns); me.polygons.foreach_set('material_index',MI); me.polygons.foreach_set('use_smooth',[True]*len(F)); _pet[kind]=me; return me
def hoa(kind,p,s,d=None):
    o=bpy.data.objects.new('h',petal_mesh(kind)); S.collection.objects.link(o); o.location=p; o.scale=(s,)*3
    v=Vector(d or (rnd.gauss(0,1),rnd.gauss(-1.3,.7),rnd.gauss(.4,.8))); o.rotation_euler=v.to_track_quat('Z','Y').to_euler(); o.rotation_euler.rotate_axis('Z',rnd.random()*6); return o
def leafm(p,s,m,d):
    me=_pet.get('la')
    if not me:
        me=bpy.data.meshes.new('la'); me.from_pydata([(0,0,0),(.22,.4,.05),(0,1,0),(-.22,.4,.05),(0,.4,-.02)],[],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)]); me.materials.append(m); _pet['la']=me
    o=bpy.data.objects.new('l',me); S.collection.objects.link(o); o.location=p; o.scale=(s,)*3; o.rotation_euler=Vector(d).to_track_quat('Y','Z').to_euler()
def tree(x,y,z,h,kind,dens=1,fs=.042,spread=1,up=1,start=None,bark='#3d241a',dep=4,w=.045,maxn=1800):
    mt=noisy('bk',bark,'#6b4632',18,.85); la=simple('lanon','#6f9a35',.5); cu=bpy.data.curves.new('t','CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=2; cu.materials.append(mt); o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); cnt=[0]
    def go(p,d,l,r,k):
        n=max(4,int(l/.07)); pts=[p.copy()]
        for i in range(n):
            d=(d+Vector((rnd.gauss(0,.16),rnd.gauss(0,.14),rnd.gauss(.03*up,.1)))).normalized(); p=p+d*(l/n); pts.append(p.copy())
            f=(i+1)/n
            if k>0 and f>.25 and rnd.random()<(.42 if k>1 else .34):
                sd=(d*.7+Vector((rnd.gauss(0,.75)*spread,rnd.gauss(0,.55),rnd.gauss(.18*up,.45)))).normalized(); go(p.copy(),sd,l*rnd.uniform(.4,.62),r*(1-f*.5)*.55,k-1)
            if k<=2:
                for _ in range(2 if k<2 else 1):
                    if cnt[0]<maxn and rnd.random()<.62*dens: cnt[0]+=1; hoa(kind,p+Vector([rnd.gauss(0,.025) for _ in range(3)]),fs*rnd.uniform(.6,1.15))
                if rnd.random()<.12: leafm(p,fs*1.9,la,(d+Vector([rnd.gauss(0,.5) for _ in range(3)])))
        sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1)
        for i,q in enumerate(pts): sp.points[i].co=(*q,1); sp.points[i].radius=r*(1-.65*i/len(pts))
    go(Vector((x,y,z)),Vector(start or (0,0,1)),h,w,dep); print('hoa',cnt[0])
sm=None
_b={}
def ball(p,r,mat,sc=(1,1,1)):
    if mat.name not in _b:
        bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=24,v_segments=14,radius=1); me=bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(mat); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); _b[mat.name]=me
    o=bpy.data.objects.new('b',_b[mat.name]); S.collection.objects.link(o); o.location=p; o.scale=[r*q for q in sc]; return o
def pot(x,y,s=1,blue=True):
    m=noisy('gom','#f4efe4','#2a5aa8',9,.18,bump=0) if blue else noisy('datn','#a4502c','#7d3517',5,.7)
    if blue: m.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.6
    lathe(x,y,0,[(.0,.02),(.19,0),(.21,.05),(.26,.18),(.29,.34),(.27,.46),(.24,.5),(.27,.54),(.27,.57),(.23,.57),(.21,.5),(0,.49)],m,s)
    cyl(x,y,.49*s,.2*s,.02,noisy('dat','#2c1a10','#47301f',20))
def kumquat(x,y,h=1.5,r=.42,n=230):
    pot(x,y,.8); g=simple('laq','#2d6b25',.45); q=simple('quat','#ff8a0a',.35,Coat_Weight=.3); tube('t',[(x,y,.4),(x,y,h)],.03,simple('go','#5b3a22'))
    for i in range(n*4):
        t=rnd.random()**.8; a=rnd.random()*6.28; rr=r*(1-t)**.75*rnd.uniform(.8,1.02)+.03; p=Vector((x+rr*math.cos(a),y+rr*math.sin(a),.62+t*(h-.4)))
        leafm(p,.085,g,(math.cos(a)+rnd.gauss(0,.4),math.sin(a)+rnd.gauss(0,.4),rnd.gauss(.1,.5)))
        if i%4==0: ball(tuple(p+Vector((math.cos(a),math.sin(a),0))*.02),.033,q)
def banhchung(x,y,z,s=.3,rz=0):
    g=noisy('ladong','#2d5a22','#4c7f33',7,.5,(1,6,1)); box(x,y,z,s,s,s*.33,g,.02,rz); l=simple('lat','#e8d59a',.6)
    for k in(-.22,.22):
        for q in(0,1):
            o=box(x,y,z-.002,s*1.02 if q else .012,.012 if q else s*1.02,s*.33+.006,l,0,rz); c,sn=math.cos(rz),math.sin(rz); dx,dy=(0,k*s) if q else (k*s,0); o.location.x+=dx*c-dy*sn; o.location.y+=dx*sn+dy*c
def tray(x,y,z,s=1):
    # mam ngu qua
    lathe(x,y,z,[(0,.0),(.13,0),(.1,.05),(.07,.1),(.12,.13),(.3,.17),(.33,.2),(.3,.2),(0,.17)],simple('dong','#c8862a',.25,1),s)
    ba=simple('chuoi','#7da32c',.45)
    for i in range(9): a=-.95+i*.24; tube('ch',[(x+s*.26*math.sin(a)*.6,y-s*.05,z+s*.2),(x+s*.33*math.sin(a),y-s*.17,z+s*.27),(x+s*.36*math.sin(a),y-s*.13,z+s*.42)],[.028*s,.04*s,.012*s],ba,8)
    ball((x,y-.02*s,z+.4*s),.15*s,simple('buoi','#c9c23a',.5),(1,1,1.12))
    for dx,dz,r,c in((-.2,.3,.085,'#e0401c'),(.2,.3,.085,'#ff8a14'),(-.13,.43,.07,'#ff8a14'),(.16,.44,.07,'#d92a1a'),(.27,.24,.06,'#ff8a14'),(-.28,.24,.06,'#ffb01e')): ball((x+dx*s,y-.08*s,z+dz*s),r*s,simple('q'+c,c,.35,Coat_Weight=.2))
def bui(x,y,z,r,kind,fs=.15,n=170,sq=.8):
    ball((x,y,z),r*.86,simple('loi'+kind,{'mai':'#5f7a22','dao':'#c9587c','dodao':'#a8345a'}.get(kind,'#6d7a3a'),.9),(1,1,sq))
    for i in range(n):
        a=rnd.random()*6.28; b=math.acos(rnd.uniform(-.5,1)); d=(math.sin(b)*math.cos(a),math.sin(b)*math.sin(a),math.cos(b)); hoa(kind,(x+r*d[0],y+r*d[1],z+r*sq*d[2]),fs*rnd.uniform(.7,1.2),d)
def roof(y,z,w,m,d=1.4,x=0,tilt=.55):
    # ngoi am duong
    n=int(w/.13)
    for i in range(n):
        xx=x-w/2+(i+.5)*w/n; tube('ng',[(xx,y,z),(xx,y+d*math.cos(tilt),z+d*math.sin(tilt))],.05,m,8)
    b=box(x,y+d*math.cos(tilt)/2,z+d*math.sin(tilt)/2-.1,w,d,.05,m,0); b.rotation_euler=(tilt,0,0)
def area(l,e,sz,col,aim=(0,0,1.2)):
    d=bpy.data.lights.new('l','AREA'); d.energy=e; d.size=sz; d.color=col; o=bpy.data.objects.new('l',d); S.collection.objects.link(o); o.location=l; o.rotation_euler=(Vector(aim)-Vector(l)).to_track_quat('-Z','Y').to_euler()
def sky(top,hor,e):
    world(hor,e); t=NT(S.world); co=t.add('ShaderNodeTexCoord'); se=t.add('ShaderNodeSeparateXYZ'); t.link(co.outputs['Generated'],se.inputs[0]); r=t.add('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.0; r.color_ramp.elements[1].position=.3
    r.color_ramp.elements[0].color=(*srgb(hor),1); r.color_ramp.elements[1].color=(*srgb(top),1); t.link(se.outputs['Z'],r.inputs[0]); t.link(r.outputs[0],t.n['Background'].inputs[0])
def world(col,e): S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; b=S.world.node_tree.nodes['Background']; b.inputs[0].default_value=(*srgb(col),1); b.inputs[1].default_value=e
def cam(f=2.6,focus=7.6):
    c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(c); S.camera=c; c.location=(0,-7,1.32); c.rotation_euler=(math.radians(90.5),0,0); c.data.lens=47; c.data.sensor_fit='VERTICAL'; c.data.sensor_height=24
    c.data.dof.use_dof=True; c.data.dof.focus_distance=focus; c.data.dof.aperture_fstop=f; S.render.resolution_x=int(1080*res); S.render.resolution_y=int(1350*res)
wood=noisy('go','#4a2413','#7a4122',5,.4,(1,1,.12)); wood2=noisy('go2','#2e130a','#54290f',5,.35,(.12,1,1))
if which=='phong':
    ground(img('gach','/tmp/bl/tile.png',.25,1.6)); box(0,2.3,0,9,.1,5,wood,0)
    for x in np.arange(-3,3.1,.75): box(x,2.22,0,.07,.08,5,wood2)
    box(0,2.2,2.72,9,.1,.12,wood2)
    # sap tho
    box(0,1.75,.92,1.9,.62,.09,wood2); box(0,1.8,.68,1.75,.5,.24,wood); box(0,1.75,.62,1.9,.6,.05,wood2)
    for x in(-.85,.85): box(x,1.55,0,.13,.13,.65,wood2,.03)
    for i in range(5): box(-.68+i*.34,1.54,.71,.28,.03,.17,gold,.03)
    plane(0,2.16,2.5,1.75,.45,img('hp','/tmp/bl/hp1.png',.4)); 
    for x,t in((-1.12,'cd1'),(1.12,'cd2')): plane(x,2.14,1.72,.32,1.5,img(t,f'/tmp/bl/{t}.png',.5)); 
    brass=simple('dg','#d08a2c',.2,1)
    lathe(0,1.7,1.01,[(.0,0),(.1,0),(.07,.04),(.13,.12),(.15,.2),(.12,.25),(.14,.27),(.11,.27),(0,.24)],brass)
    for i in(-1,0,1): tube('huong',[(i*.025,1.7,1.24),(i*.045,1.7,1.52)],.004,simple('h','#bb3333',.6)); ball((i*.045,1.7,1.52),.008,glow('hh','#ff6a20',14))
    for s in(-1,1):
        lathe(s*.36,1.68,1.01,[(.07,0),(.03,.04),(.025,.18),(.06,.21),(.05,.22),(0,.22)],brass); cyl(s*.36,1.68,1.23,.022,.14,simple('nen','#d8201a')); ball((s*.36,1.68,1.4),.016,glow('lua','#ffb040',45),(1,1,2))
    tray(-.64,1.68,1.01,.62); banhchung(.6,1.7,1.01,.26,.1); banhchung(.64,1.7,1.1,.24,-.25)
    pot(-1.4,1.0,.95); tree(-1.4,1.0,.5,1.4,'dao',1,.045,1.1); pot(1.4,1.0,.95); tree(1.4,1.0,.5,1.35,'mai',1,.045,1.1)
    for x,z in((-1.05,2.72),(1.05,2.72)): lantern(x,.7,z,1.05)
    area((-3,-3,3.5),260,2,(1,.82,.62)); area((3,-3,2),90,2.5,(1,.7,.5)); area((0,.4,3.6),90,1.5,(1,.7,.4),(0,2,1)); world('#5a3424',.5); cam(3.2,8)
elif which=='pho':
    ground(noisy('da','#4b3a33','#77604f',3,.32)); wv=noisy('tuong','#d99a34','#e8b04e',2,.85); wv2=noisy('tuong2','#c9772d','#dc9040',2,.85); ng=noisy('ngoi','#6e2f1c','#98482b',6,.75); 
    for s in(-1,1):
        for i in range(5):
            y=.8+i*2.1; x=s*(2.75-.12*i); box(x+s*.5,y+1,0,1.3,2.05,2.45,wv if (i+s)%2 else wv2,.01)
            fx=x-s*.17
            box(fx,y+.95,0,.06,.85,1.75,wood2); box(fx-s*.02,y+.95,.75,.05,.7,.85,glow('cua','#ffb050',2.6)); 
            for k in(-.2,.2): box(fx-s*.05,y+.95+k,.7,.04,.04,.95,wood2)
            for r in range(16): tube('ng',[(fx-s*.42,y+r*.135,2.32),(fx+s*.6,y+r*.135,2.8)],.05,ng,6)
            lantern(fx-s*.42,y+.3,1.95,.75,rnd.choice(['#d3160f','#f09a12','#e0508a','#2a9a6a']),1.8,rnd.choice(['tron','dai','to']),.2); lantern(fx-s*.42,y+1.4,1.95,.75,rnd.choice(['#d3160f','#f09a12','#3a78d0']),1.8,rnd.choice(['tron','dai','to']),.2)
    for i in range(6):
        x=-3+i*1.2; h=2.3+.35*(i%3); box(x,13,0,1.18,.6,h,wv if i%2 else wv2,0); [box(x+q,12.66,zz,.26,.06,hh,glow('cua2','#ff9a3a',1.1)) for q in(-.28,.28) for zz,hh in((1.45,.5),(.1,.85))]; roof(12.2,h,1.2,ng,1.2,x)
    for j in range(7):
        y=.9+j*1.5; n=6
        tube('d',[(-2.3,y,3.0),(0,y,2.62),(2.3,y,3.0)],.006,black)
        for i in range(n):
            x=-1.95+i*3.9/(n-1); lantern(x,y+rnd.uniform(-.1,.1),2.32+.11*x*x*.7+rnd.uniform(-.06,.06),rnd.uniform(.72,.95),rnd.choice(['#d3160f','#d3160f','#f09a12','#e8559a','#2a9a6a','#3a78d0','#8a48b8']),1.9,rnd.choice(['tron','dai','to']),.1)
    pot(-1.75,.9,.85,False); tree(-1.75,.9,.42,1.0,'dao',1,.042,1,maxn=700); kumquat(1.72,.9,1.45,.38,120)
    area((-3,-3,3.5),170,2,(1,.75,.5)); area((0,9,5),700,4,(1,.55,.25),(0,2,1)); sky('#0c1136','#4a2a5a',.9); cam(2.0,7.8)
elif which=='vuon':
    ground(noisy('co','#4f7a2e','#8fae4a',9,.9,bump=.5)); sky('#5aaee8','#ffe2dc',1.2)
    for i in range(9):
        s=-1 if i%2 else 1; y=.7+i*.95; x=s*rnd.uniform(1.45,2.0)*(1+y*.13); tree(x,y,0,1.75+y*.07,'dodao' if i%3 else 'dao',.75,.052+.005*y,1.25,w=.06,start=(-s*.12,0,1),maxn=2600)
    for i in range(5): tree(-3+i*1.5,9+rnd.random(),0,2.3,'dao',1,.1,1.5,w=.07,maxn=700)
    for i in range(26): bui(-6.6+i*.53,rnd.uniform(10.5,12.5),rnd.uniform(1.5,2.5),rnd.uniform(.6,.95),['dao','dodao','dao'][i%3])
    for i in range(24): tube('tx',[(-8+i*.7,10.4,0),(-8+i*.7+rnd.uniform(-.3,.3),10.6,1.5)],.06,simple('txa','#5b3a30',.9))
    path=noisy('duong','#c7a784','#e3caa6',6,.9)
    grid_mesh('dg',[[(x*(.75+.0*y)+.25*math.sin(y*.5),y,.012) for x in(-1,1)] for y in np.linspace(-6,13,40)],path)
    for i in range(420): hoa('dao',(rnd.uniform(-2.6,2.6),rnd.uniform(-2,7),.02),.03,(0,0,1))
    for i in range(46): hoa('dao',(rnd.uniform(-1.8,1.8),rnd.uniform(-1.4,4),rnd.uniform(.4,2.7)),.026)
    for x,y,z in((-1.15,.75,2.05),(1.25,1.1,2.2),(-1.5,2.4,2.0),(1.6,3,1.95)): lantern(x,y,z,.7,'#d3160f',.8,'tron',.35)
    area((-4,6,6),1300,3,(1,.8,.62)); area((-3,-4,4),380,3,(1,.88,.78)); cam(1.8,7.8)
elif which=='san':
    ground(noisy('gachs','#9a5136','#bf7550',5,.85)); sky('#5fa8e0','#e8f3f6',1.0); wv=noisy('tuong','#e6c98d','#f3dfae',2,.9); ng=noisy('ngoi','#7a3420','#a9532f',6,.8)
    box(0,3.6,0,6.4,.2,2.2,wv,0); roof(2.7,2.12,7,ng,1.9)
    for x in(-2.4,-.8,.8,2.4): cyl(x,2.75,0,.075,2.15,wood2); cyl(x,2.75,0,.12,.12,simple('dak','#9a9288',.8))
    for x in(-1.6,0,1.6):
        box(x,3.46,0,1.1,.06,1.85,wood)
        for k in range(-2,3): box(x+k*.2,3.4,.15,.035,.05,1.6,wood2)
    for x,t in((-.8,'cd1'),(.8,'cd2')): plane(x,2.65,1.25,.2,1.05,img(t,f'/tmp/bl/{t}.png',.6))
    plane(0,2.62,2.0,1.15,.29,img('hp','/tmp/bl/hp2.png',.4))
    for x in(-1.6,1.6): lantern(x,2.55,1.62,.8,'#d3160f',.7,'tron',.35)
    # noi banh chung
    px,py=-1.2,.95
    for a in range(3): cyl(px+.24*math.cos(a*2.1+.5),py+.24*math.sin(a*2.1+.5),0,.075,.2,simple('ga','#7a3a24',.9))
    lathe(px,py,.2,[(0,0),(.28,0),(.33,.06),(.34,.42),(.36,.44),(.33,.45),(0,.44)],simple('nhom','#8d8a86',.35,.9)); cyl(px,py,.64,.35,.03,simple('nap','#a5a19b',.3,.9)); ball((px,py,.69),.03,black)
    for i in range(16): a=rnd.random()*6.28; r=rnd.uniform(0,.2); ball((px+r*math.cos(a),py-.12+r*math.sin(a)*.6,.06+rnd.random()*.06),rnd.uniform(.03,.055),glow('lua','#ff7a18',16),(1,1,2))
    for i in range(6): tube('cui',[(px-.5+i*.05,py-.5-rnd.random()*.1,.04),(px+.05*i-.1,py-.02,.06)],.028,wood)
    box(1.35,.95,.0,.95,.6,.36,wood)
    for i,(x,y,z,r) in enumerate(((1.08,.9,.36,.05),(1.4,.9,.36,-.1),(1.66,1.0,.36,.2),(1.22,.9,.46,.2),(1.52,.92,.46,-.2),(1.36,.9,.56,.1))): banhchung(x,y,z,.28,r)
    pot(-2.0,1.9,.9,False); tree(-2.0,1.9,.45,1.35,'dao',1,.05,1.1,maxn=1000); pot(1.95,1.95,.9,False); tree(1.95,1.95,.45,1.3,'mai',1,.05,1.1,maxn=1000)
    bl=noisy('lachuoi','#5f9a35','#8cc04c',3,.5)
    for s in(-1,1):
        for i in range(6):
            a=i*1.05; bx,by=s*3.1,4.4; tube('tc',[(bx,by,0),(bx,by,2.3)],.11,bl)
            rows=[]
            for t in np.linspace(0,1,14):
                w=.26*math.sin(math.pi*min(1,t*.93+.05))**.6; cx=t*1.35; cz=2.2+1.1*t-1.25*t*t; rows.append([(bx+cx*math.cos(a)-w*u*math.sin(a),by+cx*math.sin(a)+w*u*math.cos(a),cz-.12*abs(u)) for u in(-1,-.5,0,.5,1)])
            grid_mesh('lc',rows,bl)
    area((-5,-3,6),1500,2,(1,.86,.66)); area((3,-4,3),120,3,(1,.85,.75)); cam(3.5,8)
elif which=='cho':
    ground(noisy('duong','#6d6258','#94877a',3,.8)); sky('#3f97dd','#ffe2b8',1.1)
    aw=[('#d4201c','#fff4e0'),('#12704a','#fff4e0'),('#e08a12','#fff4e0'),('#1d4f91','#fff4e0')]; k=0
    for s in(-1,1):
        for i in range(5):
            y=1.2+i*1.75; x=s*(1.78+.1*i); c1,c2=aw[k%4]; k+=1
            m1=simple(c1,c1,.8); m2=simple(c2,c2,.8)
            for r in range(10):
                yy=y-.8+r*.17; grid_mesh('bat',[[(x-s*.75,yy,1.92),(x-s*.75,yy+.17,1.92)],[(x-s*.78,yy,2.06),(x-s*.78,yy+.17,2.06)],[(x+s*.6,yy,2.6),(x+s*.6,yy+.17,2.6)]],m1 if r%2 else m2,thick=.01,smooth=False)
            for yy in(y-.75,y+.8): tube('cot',[(x-s*.74,yy,0),(x-s*.74,yy,2.05)],.022,wood2)
            box(x,y,0,.9,1.5,.42,wood); box(x+s*.3,y,.42,.4,1.5,.25,wood)
            kind=['mai','dao','cuc','dodao'][(i+(s>0))%4]
            for q in range(5):
                yy=y-.6+q*.3
                for lx,lz in((x-s*.22,.42),(x+s*.28,.67)):
                    lathe(lx,yy,lz,[(0,0),(.08,0),(.11,.17),(.12,.18),(.1,.18),(0,.16)],simple('chau','#a34a26',.7))
                    kk=rnd.choice(['mai','dao','trang','dodao']) if kind=='cuc' else kind
                    for z in range(30):
                        a=rnd.random()*6.28; b=math.acos(rnd.uniform(.0,1)); rr=.16; d=(math.sin(b)*math.cos(a),math.sin(b)*math.sin(a),math.cos(b)); hoa(kk,(lx+rr*d[0],yy+rr*d[1],lz+.26+rr*d[2]),.062,d)
            lantern(x-s*.72,y,1.7,.6,'#d3160f',.9,'tron',.12)
    for j in range(5):
        y=2+j*2; tube('d',[(-2.2,y,2.75),(0,y,2.45),(2.2,y,2.75)],.006,black)
        for i in range(15):
            x=-1.9+i*.27; z=2.45+.075*x*x; grid_mesh('co',[[(x-.09,y,z),(x+.09,y,z)],[(x-.004,y,z-.24),(x+.004,y,z-.24)]],simple('co'+str(i%4),['#d4201c','#ffc629','#12704a','#ff86a8'][i%4],.7))
    for i in range(24): bui(-6+i*.5,rnd.uniform(11,12.6),rnd.uniform(.3,1.0),rnd.uniform(.45,.7),['mai','dao','mai','dodao'][i%4],.12)
    for s in(-1,1):
        for i in range(3): bui(s*(1.5+.18*i),.1+i*.35,.32+.2*i,.27,['mai','dodao','dao'][i] if s>0 else ['dodao','mai','trang'][i],.055,190); lathe(s*(1.5+.18*i),.1+i*.35,0,[(0,0),(.13,0),(.18,.25+.2*i),(0,.25+.2*i)],simple('chau','#a34a26',.7))
    for i in range(5): x=-4.4+i*2.2; box(x,15,0,2.1,.6,2.6+.4*(i%2),noisy('nh'+str(i),['#e6b35c','#d98a4a','#ecd3a0'][i%3],'#f3dcb0',1,.9),0); roof(14.2,2.5+.4*(i%2),2.2,noisy('ngoi','#7a3420','#a9532f',6,.8),1.2,x)
    area((4,7,6),1500,3,(1,.75,.45)); area((-3,-4,4),330,3,(1,.88,.74)); cam(2.0,7.8)
elif which=='phaohoa':
    w=noisy('nuoc','#050a1c','#0a1636',2,.12,(1,.25,1),.25); ground(w,80); sky('#060b2a','#3a2458',.8)
    box(0,-1.4,0,9,10,.12,noisy('da','#54443c','#7d685a',4,.6)); 
    for x in np.arange(-3,3.1,.5): lathe(x,3.3,.12,[(.05,0),(.09,.08),(.05,.2),(.08,.38),(.06,.5),(.07,.52),(0,.52)],simple('lc','#b9a591',.7))
    box(0,3.3,.64,7,.2,.08,simple('lc2','#cdb9a4',.7))
    for i in range(46):
        x=rnd.uniform(-9,9); h=rnd.uniform(.5,2.3)*(1.2-abs(x)/14); box(x,24+rnd.random()*3,0,rnd.uniform(.5,1.1),.5,h,simple('nhaxa','#141832',.9),0)
        for q in range(int(h*16)): plane(round(x/.11)*.11+rnd.randint(-3,3)*.11,23.6,.15+.11*rnd.randint(0,max(1,int((h-.25)/.11))),.045,.055,glow('cs'+str(q%2),['#ffb050','#ffe0a0'][q%2],2.2))
    cols=['#ffd060','#ff5a4a','#ff8ad0','#7ad0ff','#ffe9b0','#7dffb0']
    for i,(x,z,r) in enumerate(((-2.6,7.0,1.9),(2.5,7.5,2.1),(.1,8.6,1.7),(-4.3,4.9,1.1),(4.3,5.2,1.2),(-.9,5.6,1.0),(1.5,5.1,.8))):
        m=glow('ph'+str(i),cols[i%6],7); m2=glow('pt'+str(i),'#ffffff',40)
        for k in range(170):
            a=rnd.random()*6.28; b=math.acos(rnd.uniform(-1,1)); d=Vector((math.sin(b)*math.cos(a),math.sin(b)*math.sin(a),math.cos(b))); R=r*rnd.uniform(.75,1); c=Vector((x,22,z)); L=[c+d*R*t+Vector((0,0,-.22*R*t*t)) for t in(.35,.55,.75,.9,1)]
            tube('tia',[tuple(q) for q in L],[.002,.004,.007,.010,.016],m,3)
    for s in(-1,1):
        pot(s*1.7,1.0,.95); 
        for o in list(S.objects)[-2:]: o.location.z+=.12
        tree(s*1.7,1.0,.6,1.3,'dao' if s<0 else 'mai',1,.046,1.1,maxn=1300)
    for i in range(7): lantern(-2.1+i*.7,2.2,2.72+.04*(i-3)**2,.8,'#d3160f' if i%2 else '#f09a12',3)
    for i in range(9): x=rnd.uniform(-3,3); y=rnd.uniform(5,14); lathe(x,y,.02,[(0,0),(.1,0),(.16,.07),(.13,.07),(0,.03)],glow('hd','#ff8ab0',2)); ball((x,y,.13),.035,glow('hdl','#ffc060',40))
    area((-3,-3,3.5),210,2,(1,.8,.6)); area((3,3,4),130,2,(1,.6,.4)); cam(2.6,7.8)
elif which=='studio':
    ground(simple('san','#8a0d0c',.22)); bpy.context.object.location.y=8
    R=[[(x,2.6 if a>1 else 2.6,z) for x in(-5,5)] for a,z in((0,0),(1,5))]; grid_mesh('ph',R,noisy('nhung','#8f0c0c','#b01512',3,.8,bump=.05))
    for i in range(70): x=-3.6+i*.105; tube('nep',[(x,2.56,0),(x,2.56,5)],.05,simple('rem','#a01210',.6,Sheen_Weight=.6),6) if abs(x)>1.55 else None
    # vong nguyet
    rows=[[(r*math.cos(a),y,1.72+r*math.sin(a)) for a in np.linspace(0,2*math.pi,120,endpoint=False)] for r,y in((1.2,2.4),(1.2,2.3),(1.28,2.27),(1.36,2.3),(1.36,2.4))]; grid_mesh('vn',rows,gold,closed=True)
    bpy.ops.mesh.primitive_circle_add(vertices=120,radius=1.21,fill_type='NGON',location=(0,2.42,1.72),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(noisy('trang','#f6d79a','#fbe8bf',2,.6,bump=.02))
    # quat giay trang tri
    def fan(x,y,z,r,c):
        rows=[[(x+q*math.cos(a),y+(.03 if j%2 else 0),z+q*math.sin(a)) for j,a in enumerate(np.linspace(0,2*math.pi,72,endpoint=False))] for q in(r*.12,r)]; grid_mesh('q',rows,simple('q'+c,c,.65),closed=True,smooth=False); ball((x,y,z),r*.13,gold,(1,.4,1))
    for s in(-1,1):
        fan(s*1.45,2.2,2.72,.42,'#d8241c'); fan(s*1.05,2.12,2.98,.3,'#f2b63a'); fan(s*1.82,2.12,2.3,.3,'#f2b63a'); fan(s*1.75,2.05,2.95,.24,'#f4d9b0')
        lantern(s*1.3,1.3,2.35,1.0); lantern(s*1.68,1.0,1.95,.8)
        pot(s*1.38,1.2,1); tree(s*1.38,1.2,.5,1.35,'mai' if s>0 else 'dao',1,.047,1.05,maxn=1500)
    for i in range(3): box(0,2.0-i*.0,0,2.9-i*.3,.7,.12*(i+1),simple('buc','#6b0a0a',.35),.02)
    for s in(-1,1): banhchung(s*.98,1.9,.36,.3,.2*s); banhchung(s*.98,1.9,.46,.26,-.2*s)
    area((-3,-3.5,3.6),300,2,(1,.86,.7)); area((3,-3,2.4),110,2.5,(1,.76,.6)); area((0,1.2,4),160,1.5,(1,.8,.5),(0,2.4,1.6)); world('#6a201a',.45); cam(4,8.6)
if which=='truoc':
    world('#7a4a38',.6); S.render.film_transparent=True
    for i in range(15):
        x=-1.5+i*.215; bui(x,rnd.uniform(-.1,.12),-.36+.13*abs(x)**1.3+rnd.uniform(-.03,.03),.17,['dao','mai','dodao','dao','mai'][i%5],.052,120)
    for s in(-1,1): tree(s*1.5,-.1,-.5,.95,'dao' if s<0 else 'mai',1,.05,1,start=(-s*.22,0,1),dep=3,w=.025,maxn=420)
    la=simple('lanon','#3f7a2a',.5)
    for i in range(90): leafm((rnd.uniform(-1.45,1.45),rnd.uniform(-.15,.1),rnd.uniform(-.32,-.16)),.11,la,(rnd.gauss(0,1),-.3,rnd.gauss(.7,.4)))
    q=simple('quat','#ff8a0a',.35,Coat_Weight=.3)
    for i in range(16): ball((rnd.choice((-1,1))*rnd.uniform(.25,1.3),-.24,rnd.uniform(-.34,-.2)),.04,q)
    area((-3,-4,3),260,2,(1,.86,.7),(0,0,0)); area((3,-3,2),110,2,(1,.75,.6),(0,0,0)); cam(8,7)
S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.cycles.max_bounces=5; S.cycles.sample_clamp_indirect=4
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=float(sys.argv[5]) if len(sys.argv)>5 else 0
S.render.filepath=f'/tmp/bl/out/s_{which}.png'; print('objs',len(S.objects),time.time()-T0); bpy.ops.render.render(write_still=True); print('xong',which,time.time()-T0)
