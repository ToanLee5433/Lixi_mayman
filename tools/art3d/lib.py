import bpy, math, random, sys
from mathutils import Vector, Matrix
R=math.radians
def reset():
    _c.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.use_denoising=True; s.cycles.max_bounces=5;s.render.use_persistent_data=True
    s.view_settings.view_transform='Khronos PBR Neutral'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    return s
def srgb(h):
    h=h.lstrip('#'); f=lambda c:c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
    return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
_m={}
def mat(name,col='#ffffff',rough=.35,metal=0,sss=0,coat=0,emit=0,emitcol=None,trans=0,sheen=0,bump=None):
    if name in bpy.data.materials: return bpy.data.materials[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; I=b.inputs
    I['Base Color'].default_value=srgb(col); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal
    if sss: I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.25,.12,.08); I['Subsurface Scale'].default_value=.25
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.08
    if emit: I['Emission Color'].default_value=srgb(emitcol or col); I['Emission Strength'].default_value=emit
    if trans: I['Transmission Weight'].default_value=trans
    if sheen: I['Sheen Weight'].default_value=sheen; I['Sheen Roughness'].default_value=.4
    if bump:
        nt=m.node_tree; n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=bump[0]
        c=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'],n.inputs['Vector'])
        u=nt.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=bump[1]; u.inputs['Distance'].default_value=.02
        nt.links.new(n.outputs['Fac'],u.inputs['Height']); nt.links.new(u.outputs['Normal'],I['Normal'])
    return m
def vang(name,stops,mode='doc',metal=.55,rough=.24,emit=.12):
    """vàng có dải sáng tối, để mặt phẳng không bị một màu mù tạt"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];I=b.inputs
    N=nt.nodes.new;L=nt.links.new;tc=N('ShaderNodeTexCoord');r=N('ShaderNodeValToRGB');r.color_ramp.interpolation='EASE'
    sp=N('ShaderNodeSeparateXYZ');L(tc.outputs['Window'],sp.inputs[0])
    if mode=='doc':L(sp.outputs['Y'],r.inputs[0])
    else:
        x=N('ShaderNodeMath');y=N('ShaderNodeMath');t=N('ShaderNodeMath');q=N('ShaderNodeMath')
        for n,o in((x,'X'),(y,'Y')):n.operation='SUBTRACT';n.inputs[1].default_value=.5;L(sp.outputs[o],n.inputs[0])
        t.operation='ARCTAN2';L(y.outputs[0],t.inputs[0]);L(x.outputs[0],t.inputs[1]);q.operation='MULTIPLY_ADD';q.inputs[1].default_value=1/(2*math.pi);q.inputs[2].default_value=.5;L(t.outputs[0],q.inputs[0]);L(q.outputs[0],r.inputs[0])
    e=r.color_ramp.elements;e[0].position,e[0].color=stops[0][0],srgb(stops[0][1]);e[1].position,e[1].color=stops[-1][0],srgb(stops[-1][1])
    for p,c in stops[1:-1]:e.new(p).color=srgb(c)
    L(r.outputs[0],I['Base Color']);L(r.outputs[0],I['Emission Color']);I['Emission Strength'].default_value=emit
    I['Metallic'].default_value=metal;I['Roughness'].default_value=rough;I['Coat Weight'].default_value=.4;return m
def M():
    return dict(
    red=mat('red','#c30811',.3,coat=.7), deep=mat('deep','#7d040c',.38,coat=.4), gold=mat('gold','#ffc552',.2,1), goldr=mat('goldr','#fbb63a',.33,1),
    wool=mat('wool','#fffaf2',.75,sss=.35,sheen=.5,bump=(14,.35)), skin=mat('skin','#fffaf3',.5,sss=.2), pink=mat('pink','#ff9aa8',.5,sss=.3), muz=mat('muz','#ffe3d0',.45,sss=.3),
    horn=mat('horn','#d9923a',.38,coat=.4), hoof=mat('hoof','#4a2418',.35,coat=.4), black=mat('black','#0b0708',.08,coat=1), mouth=mat('mouth','#7a0d18',.4), tongue=mat('tongue','#ff6f83',.35,sss=.3), white=mat('white','#ffffff',.25,coat=.5),
    silk=mat('silk','#b9060f',.42,sheen=.6), navy=mat('navy','#17357c',.45,sheen=.4), paper=mat('paper','#ff3a30',.4,emit=1.6,emitcol='#ff2a10'),
    petal=mat('petal','#ff7fa6',.5,sss=.4), petal2=mat('petal2','#ffb2c8',.5,sss=.4), mai=mat('mai','#ffc917',.45,sss=.3), bark=mat('bark','#4a2618',.8,bump=(20,.8)), leaf=mat('leaf','#2f7d3a',.45), dong=mat('dong','#2c6a2c',.5,bump=(8,.5)), cream=mat('cream','#fff1d0',.45), lac=mat('lac','#ffe9b0',.5,emit=5,emitcol='#ffb64a'))
def link(o,parent=None,m=None,smooth=True):
    if m: o.data.materials.append(m)
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    if parent:o.parent=parent
    return o
def empty(loc=(0,0,0),rot=(0,0,0),scale=1,parent=None):
    o=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(o); o.location=loc;o.rotation_euler=[R(a) for a in rot];o.scale=(scale,)*3 if not hasattr(scale,'__len__') else scale
    if parent:o.parent=parent
    return o
import bmesh
_c={}
def _obj(key,build,m,parent,loc,rot,sc,bev=0,seg=4,lim=False):
    k=(key,m.name)
    if k not in _c:
        me=bpy.data.meshes.new('m');bm=bmesh.new();build(bm)
        if bev:
            es=[e for e in bm.edges if not lim or (len(e.link_faces)==2 and e.calc_face_angle(0)>R(40))]
            bmesh.ops.bevel(bm,geom=es,offset=bev,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
        for f in bm.faces:f.smooth=True
        if bev:
            for e in bm.edges:
                if len(e.link_faces)==2 and e.calc_face_angle(0)>R(40):e.smooth=False
        bm.to_mesh(me);bm.free();me.materials.append(m);_c[k]=me
    o=bpy.data.objects.new('o',_c[k]);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=[R(q) for q in rot]
    o.scale=(sc,)*3 if not hasattr(sc,'__len__') else sc
    if parent:o.parent=parent
    return o
def ball(loc,s,m,parent=None,rot=(0,0,0),seg=48):
    return _obj(('b',seg),lambda bm:bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=seg//2,radius=1),m,parent,loc,rot,s)
def cyl(loc,r,h,m,parent=None,rot=(0,0,0),bev=.03,verts=64,r2=None):
    return _obj(('c',r,h,bev,verts,r2),lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,segments=verts,radius1=r,radius2=r if r2 is None else r2,depth=h),m,parent,loc,rot,1,bev,4,True)
def box(loc,s,m,parent=None,rot=(0,0,0),bev=.05,seg=5):
    def f(bm):
        bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=s,verts=bm.verts)
    return _obj(('x',tuple(s),bev),f,m,parent,loc,rot,1,bev,seg)
def torus(loc,R1,r,m,parent=None,rot=(0,0,0),sc=1):
    def f(bm):
        A,B=96,16;v=[[bm.verts.new(((R1+r*math.cos(2*math.pi*j/B))*math.cos(2*math.pi*i/A),(R1+r*math.cos(2*math.pi*j/B))*math.sin(2*math.pi*i/A),r*math.sin(2*math.pi*j/B))) for j in range(B)] for i in range(A)]
        for i in range(A):
            for j in range(B):bm.faces.new((v[i][j],v[(i+1)%A][j],v[(i+1)%A][(j+1)%B],v[i][(j+1)%B]))
    return _obj(('t',R1,r),f,m,parent,loc,rot,sc)
def tube(pts,r,m,parent=None,taper=None,cyclic=False,res=10):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=1;c.bevel_resolution=res;c.use_fill_caps=True;c.resolution_u=12
    s=c.splines.new('NURBS' if False else 'BEZIER');s.bezier_points.add(len(pts)-1);s.use_cyclic_u=cyclic
    for i,p in enumerate(pts):
        q=s.bezier_points[i];q.co=p;q.handle_left_type=q.handle_right_type='AUTO';q.radius=(taper[i] if taper else 1)*r
    o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);return link(o,parent,m)
def flat(verts2d,th,m,parent=None,loc=(0,0,0),rot=(0,0,0),bev=.03):
    """extruded 2d outline (x,z), facing -Y"""
    c=bpy.data.curves.new('f','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=th/2;c.bevel_depth=bev;c.bevel_resolution=4
    s=c.splines.new('POLY');s.points.add(len(verts2d)-1);s.use_cyclic_u=True
    for i,(x,z) in enumerate(verts2d):s.points[i].co=(x,z,0,1)
    o=bpy.data.objects.new('f',c);bpy.context.collection.objects.link(o)
    o.rotation_euler=(Matrix.Rotation(R(rot[2]),4,'Z')@Matrix.Rotation(R(rot[1]),4,'Y')@Matrix.Rotation(R(90+rot[0]),4,'X')).to_euler();o.location=loc
    return link(o,parent,m)
def text(t,font,size,ext,bev,m,parent=None,loc=(0,0,0),rot=(90,0,0),align='CENTER',spacing=1,offset=0):
    c=bpy.data.curves.new('tx','FONT');c.body=t;c.font=bpy.data.fonts.load(font,check_existing=True);c.size=size;c.extrude=ext;c.bevel_depth=bev;c.bevel_resolution=5;c.align_x=align;c.align_y='CENTER';c.space_character=spacing;c.offset=offset
    o=bpy.data.objects.new('tx',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=[R(a) for a in rot];return link(o,parent,m)
def lathe(prof,m,parent=None,loc=(0,0,0),scale=(1,1,1),seg=96):
    import bmesh
    me=bpy.data.meshes.new('l');vs=[];fs=[];n=len(prof)
    for i in range(seg):
        a=2*math.pi*i/seg;vs+=[(r*math.cos(a),r*math.sin(a),z) for r,z in prof]
    for i in range(seg):
        for j in range(n-1):
            k=(i+1)%seg;fs.append((i*n+j,k*n+j,k*n+j+1,i*n+j+1))
    me.from_pydata(vs,[],fs);o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);o.location=loc;o.scale=scale
    b=o.modifiers.new('s','SUBSURF');b.levels=b.render_levels=2
    return link(o,parent,m)
def wrap(o,target,off=.012):
    if o.type=='CURVE':
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');o=bpy.context.object
    w=o.modifiers.new('w','SHRINKWRAP');w.target=target;w.wrap_method='PROJECT';w.use_negative_direction=True;w.use_positive_direction=True;w.project_limit=2;w.use_project_y=True;w.use_project_z=False;w.wrap_mode='ABOVE_SURFACE';w.offset=off
    return o
def smooth(p,n=3):
    for _ in range(n):p=[q for a,b in zip(p,p[1:]+p[:1]) for q in((a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25),(a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75))]
    return p
def rrect(w,h,r,n=8):
    p=[]
    for cx,cz,a in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n+1):
            t=R(a+90*i/n);p.append((cx+r*math.cos(t),cz+r*math.sin(t)))
    return p
def fluff(balls,m,parent=None,vox=.05,it=6):
    me=bpy.data.meshes.new('f');bm=bmesh.new()
    for l,r in balls:bmesh.ops.create_icosphere(bm,subdivisions=3,radius=r,matrix=Matrix.Translation(l))
    bm.to_mesh(me);bm.free();o=bpy.data.objects.new('f',me);bpy.context.collection.objects.link(o);o.data.materials.append(m)
    r=o.modifiers.new('r','REMESH');r.mode='VOXEL';r.voxel_size=vox;r.use_smooth_shade=True
    s=o.modifiers.new('s','SMOOTH');s.iterations=it;s.factor=.5
    if parent:o.parent=parent
    return o
def area(loc,to,size,power,col='#ffffff',shape=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size;l.color=srgb(col)[:3];o=bpy.data.objects.new('a',l);bpy.context.collection.objects.link(o)
    o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def point(loc,power,col,rad=.2):
    l=bpy.data.lights.new('p','POINT');l.energy=power;l.color=srgb(col)[:3];l.shadow_soft_size=rad;o=bpy.data.objects.new('p',l);bpy.context.collection.objects.link(o);o.location=loc;return o
def cam(loc,to,lens=50,ortho=None,dof=None,fstop=2.8):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.lens=lens
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    if dof:c.dof.use_dof=True;c.dof.focus_distance=dof;c.dof.aperture_fstop=fstop
    bpy.context.scene.camera=o;return o
def world(top,bot,strength=1):
    nt=bpy.context.scene.world.node_tree;nt.nodes.clear();N=nt.nodes.new
    o=N('ShaderNodeOutputWorld');b=N('ShaderNodeBackground');r=N('ShaderNodeValToRGB');s=N('ShaderNodeSeparateXYZ');c=N('ShaderNodeTexCoord');m=N('ShaderNodeMapRange');m.inputs[1].default_value=-1
    nt.links.new(c.outputs['Generated'],s.inputs[0]);nt.links.new(s.outputs['Z'],m.inputs[0]);nt.links.new(m.outputs[0],r.inputs[0]);nt.links.new(r.outputs[0],b.inputs[0]);nt.links.new(b.outputs[0],o.inputs[0])
    r.color_ramp.elements[0].color=srgb(bot);r.color_ramp.elements[1].color=srgb(top);b.inputs[1].default_value=strength
def studio(k=1):
    """bright softbox set with rim lights: reads as a glossy product render"""
    world('#fff4ea','#6b3a2c',.55*k)
    area((-4,-6,6),(0,0,1),4,390*k,'#fffaf2');area((5,-5,3),(0,0,1),3,150*k,'#fff0e2');area((0,-14,1),(0,0,.5),12,90*k,'#fff3dc');area((4,5,5),(0,0,1.4),3,600*k,'#ffb34d');area((-5,4,4),(0,0,1.4),3,450*k,'#ff6a4a')
def render(path,w,h,samples=64,alpha=True):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=samples;s.render.film_transparent=alpha;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA' if alpha else 'RGB';s.render.filepath=path;bpy.ops.render.render(write_still=True)

def proto(key,build):
    """build once in a hidden collection, then instance it"""
    n='P_'+key
    if n not in bpy.data.collections:
        col=bpy.data.collections.new(n);root=bpy.context.scene.collection
        before=set(bpy.data.objects);build()
        for o in [o for o in bpy.data.objects if o not in before]:
            for c in list(o.users_collection):c.objects.unlink(o)
            col.objects.link(o)
    return bpy.data.collections[n]
def inst(key,build,loc,rot,sc,parent=None):
    c=proto(key,build);e=empty(loc,rot,sc,parent);e.instance_type='COLLECTION';e.instance_collection=c;return e
# ---------- props ----------
def _lixi(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,col='red',sign='LỘC',font=None):
    e=empty(loc,rot,scale,parent)
    body=m[col] if isinstance(col,str) else col
    flat(rrect(1,1.5,.09),.09,body,e,bev=.025)
    n=24;pts=[(-.47,.71),(.47,.71)]+[(.47*math.cos(R(180*i/n)),.42-.34*math.sin(R(180*i/n))) for i in range(n+1)]
    flat(pts,.03,m['deep'] if col=='red' else body,e,loc=(0,-.075,0),bev=.012)
    tube([(-.47,-.1,.42)]+[(-.47*math.cos(R(180*i/12)),-.1,.42-.34*math.sin(R(180*i/12))) for i in range(1,12)]+[(.47,-.1,.42)],.014,m['gold'],e)
    cyl((0,-.12,.09),.17,.06,m['gold'],e,rot=(90,0,0),bev=.02)
    if font:
        for i in range(5):
            t=R(72*i);ball((.07*math.sin(t),-.155,.09+.07*math.cos(t)),(.04,.014,.052),m['deep'],e,rot=(0,72*i,0),seg=16)
        text(sign,font,.27,.012,.008,m['gold'],e,loc=(0,-.075,-.38))
    tube([(x,-.07,z) for x,z in rrect(.88,1.38,.07,4)],.009,m['gold'],e,cyclic=True)
    return e
def _coin(m,parent=None,loc=(0,0,0),rot=(90,0,0),r=.3):
    e=empty(loc,rot,r/.3,parent);cyl((0,0,0),.3,.07,m['goldr'],e,bev=.02);torus((0,0,.035),.255,.022,m['gold'],e);torus((0,0,-.035),.255,.022,m['gold'],e)
    for z in(.045,-.045):
        torus((0,0,z),.1,.016,m['gold'],e)
        for a in range(4):ball((.17*math.cos(R(a*90+45)),.17*math.sin(R(a*90+45)),z),(.03,.03,.012),m['gold'],e,seg=16)
    return e
def _flower(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3,kind='petal'):
    e=empty(loc,rot,r,parent)
    for i in range(5):
        a=R(72*i);ball((.52*math.sin(a),0,.52*math.cos(a)),(.4,.1,.5),m[kind if i%2 else ('petal2' if kind=='petal' else kind)],e,rot=(14,math.degrees(a),0),seg=20)
    ball((0,-.12,0),.17,m['mai'] if kind=='petal' else m['goldr'],e,seg=16)
    for i in range(9):
        a=R(40*i);ball((.32*math.sin(a),-.22,.32*math.cos(a)),.045,m['goldr'],e,seg=10)
    return e
def lixi(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,col='red',sign='LỘC',font=None):
    return inst('lx'+(col if isinstance(col,str) else col.name)+sign,lambda:_lixi(m,col=col,sign=sign,font=font),loc,rot,scale,parent)
def coin(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3):return inst('coin',lambda:_coin(m,rot=(0,0,0)),loc,rot,r/.3,parent)
def flower(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3,kind='petal'):return inst('fl'+kind,lambda:_flower(m,r=1,kind=kind),loc,rot,r,parent)
def lantern(m,parent=None,loc=(0,0,0),scale=1,rot=(0,0,0),kind='paper',ribs=14):
    e=empty(loc,rot,scale,parent);pm=m[kind]
    ball((0,0,0),(1,1,.82),pm,e)
    for i in range(ribs):
        a=R(180*i/ribs);torus((0,0,0),1.003,.016,m['goldr'],e,rot=(90,0,math.degrees(a)),sc=(1,.82,1))
    for z in(.76,-.76):cyl((0,0,z),.42,.16,m['gold'],e,bev=.04)
    tube([(0,0,.8),(0,0,2.2)],.025,m['gold'],e)
    ball((0,0,-.95),.12,m['gold'],e);cyl((0,0,-1.12),.1,.22,m['gold'],e)
    for i in range(14):
        a=R(360*i/14);tube([(.07*math.cos(a),.07*math.sin(a),-1.2),(.12*math.cos(a),.12*math.sin(a),-1.7),(.1*math.cos(a),.1*math.sin(a),-2.1)],.022,m['red'],e,res=4)
    return e
def chung(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1):
    e=empty(loc,rot,scale,parent);box((0,0,0),(1,1,.42),m['dong'],e,bev=.07)
    for d in(-.22,.22):
        box((d,0,0),(.05,1.03,.45),m['cream'],e,bev=.015);box((0,d,0),(1.03,.05,.45),m['cream'],e,bev=.015)
    return e
def goat(m,parent=None,loc=(0,0,0),scale=1,rot=(0,0,0),font=None,pose='cheer',hold=True,mood='cool',body_on=True):
    g=empty(loc,rot,scale,parent)
    # body, red ao dai
    body=lathe([(.05,-.2),(.8,-.2),(.9,-.17),(.9,-.1),(.84,.1),(.8,.35),(.74,.65),(.62,.95),(.46,1.18),(.3,1.3)],m['silk'],g,scale=(1,.86,1))
    torus((0,0,-.17),.885,.06,m['gold'],g,sc=(1,.86,1));torus((0,0,.0),.865,.018,m['gold'],g,sc=(1,.86,1))
    front=lambda x,z:-(.86*(.82-.18*max(0,z-.3)))*math.sqrt(max(.05,1-(x/.85)**2))
    def med(x,z,r):
        for q in(r,r*.78):tube([(x+q*math.cos(R(t)),-1,z+q*math.sin(R(t))) for t in range(0,360,30)],.013,m['gold'],g,cyclic=True)
        for k in range(5):
            t=R(72*k+90);p=[(x+r*.55*math.cos(t+d)*l,-1,z+r*.55*math.sin(t+d)*l) for d,l in((0,.25),(-.5,.8),(0,1.05),(.5,.8))];tube(p,.012,m['gold'],g,cyclic=True)
    meds=[]
    from bpy import context as C
    before=set(bpy.data.objects)
    med(-.42,.5,.2);med(.42,.42,.17)
    tube([(0,-1,1.13),(.14,-1,1.03),(.2,-1,.8),(.2,-1,.4),(.2,-1,-.12)],.016,m['gold'],g)
    new=[o for o in bpy.data.objects if o not in before]
    
    for o in new:
        # drape each vertex on the robe front
        for sp in o.data.splines:
            for p in sp.bezier_points:
                x,_,z=p.co;prof=[(-.2,.9),(-.1,.9),(.1,.84),(.35,.8),(.65,.74),(.95,.62),(1.18,.46),(1.3,.3)]
                rad=next((r0+(r1-r0)*(z-z0)/(z1-z0) for (z0,r0),(z1,r1) in zip(prof,prof[1:]) if z0<=z<=z1),.8)
                p.co=(x,-.86*math.sqrt(max(.02,rad*rad-x*x))-.012,z)
    for z in(1.03,.84,.64):
        rad={1.03:.56,.84:.67,.64:.74}[z];x=.17;ball((x,-.86*math.sqrt(rad*rad-x*x)-.02,z),.045,m['gold'],g,seg=16)
    # feet
    for x in(-.36,.36):ball((x,-.35,-.3),(.24,.32,.17),m['hoof'],g)
    # head
    h=empty((0,-.05,1.98),(0,0,0),1,g)
    ball((0,0,0),(.78,.7,.76),m['skin'],h);fluff([((.68*math.cos(R(a)),.12+.1*abs(math.sin(R(a))),.66*math.sin(R(a))-.05),.17) for a in list(range(-60,31,18))+list(range(150,241,18))],m['wool'],h,vox=.03,it=4)
    ball((0,-.5,-.28),(.5,.4,.36),m['muz'],h)
    for x in(-.13,.13):ball((x,-.885,-.17),(.05,.018,.022),mat('mui','#b8615a',.5),h,rot=(0,-28 if x>0 else 28,0),seg=16)
    # grin
    if mood=='soc':ball((0,-.84,-.43),(.12,.09,.15),m['mouth'],h)
    elif mood=='nghi':tube([(-.14,-.885,-.40),(0,-.915,-.42),(.16,-.875,-.36)],.03,m['mouth'],h)
    elif mood=='thuong':tube([(-.18,-.87,-.35),(0,-.915,-.44),(.18,-.87,-.35)],.03,m['mouth'],h)
    elif mood=='buon':tube([(-.16,-.885,-.46),(0,-.92,-.37),(.16,-.885,-.46)],.03,m['mouth'],h)
    else:ball((0,-.80,-.40),(.25,.12,.15),m['mouth'],h);ball((0,-.86,-.47),(.15,.08,.07),m['tongue'],h);ball((0,-.885,-.315),(.09,.05,.05),m['white'],h)
    gl=empty((0,0,0),(0,0,0),1,h)
    if mood!='cool':gl.location=(0,-.16,.40);gl.rotation_euler=(R(-14),0,R(-5))
    for s in(-1,1):
        if mood!='cool':
            E=lambda pts,w=.032:tube([((.29+x)*s,-.665+abs(x)*.10,.05+z) for x,z in pts],w,m['black'],h)
            if mood in('vui','cuoi'):E([(-.13,-.05),(-.07,.04),(0,.075),(.07,.04),(.13,-.05)])
            elif mood=='thuong':E([(-.13,.04),(-.07,-.03),(0,-.055),(.07,-.03),(.13,.04)])
            elif mood=='buon':E([(-.13,.07),(-.05,-.01),(.05,-.05),(.14,-.05)])
            else:
                g0=1.25 if mood=='soc' else 1;ball((.27*s,-.6,.06),(.15*g0,.09,.17*g0),m['white'],h);ball((.25*s+(0 if mood=='soc' else .05),-.69,.05 if mood=='soc' else .11),(.06,.03,.07) if mood=='soc' else (.085,.03,.095),m['black'],h);ball((.23*s+.02,-.72,.1 if mood=='soc' else .15),(.025,.012,.025),m['white'],h,seg=12)
                if mood=='nghi':tube([((.14)*s,-.70,.30+(.05 if s>0 else 0)),(.29*s,-.69,.33+(.09 if s>0 else 0)),(.42*s,-.6,.28+(.06 if s>0 else 0))],.03,m['hoof'],h)
            if mood=='buon':ball((.36*s,-.655,-.09),(.05,.035,.08),mat('tear','#bfe9ff',.05,coat=1,sss=.2),h)
        ball((.52*s,-.5,-.17),(.15,.07,.11),m['pink'],h,rot=(0,0,35*s))
        # ear
        e=empty((.72*s,0,.02),(0,24*s,14*s),1,h);ball((.34*s,0,0),(.42,.1,.2),m['skin'],e);ball((.36*s,-.065,0),(.32,.06,.13),m['pink'],e)
        # horn: ridged spiral
        pts=[];tp=[];N=90
        for i in range(N):
            t=i/(N-1);a=R(205-470*t);q=.44*(1-t*.72)
            pts.append((s*(.80+q*math.cos(a)),.16-.42*t,.83+q*math.sin(a)));tp.append((1-t*.68)*(1+.06*math.sin(i*1.25)))
        tube(pts,.2,m['horn'],h,taper=tp)
        # glasses
        flat([(x*s,z) for x,z in smooth([(-.25,.12),(-.2,.17),(.2,.18),(.27,.13),(.28,.0),(.22,-.13),(.1,-.2),(-.04,-.2),(-.16,-.14),(-.24,-.02)])],.07,m['black'],gl,loc=(.31*s,-.735,.12),rot=(-6,0,14*s),bev=.045)
        tube([(.31*s+(x*s)*math.cos(R(14)), -.80+abs(x+.27)*.23, .12+z) for x,z in [(-.3,.17),(.0,.225),(.32,.2)]],.032,m['gold'],gl)
        if mood=='cool':tube([(.62*s,-.62,.24),(.78*s,-.1,.2)],.03,m['gold'],h)
    tube([(-.07,-.80,.24),(0,-.83,.27),(.07,-.80,.24)],.035,m['gold'],gl)
    # turban
    for i,(z,r) in enumerate(((.44,.68),(.56,.62),(.67,.53))):torus((0,.0,z),r,.105,m['navy'],h,rot=(-7,0,0))
    torus((0,0,.50),.725,.022,m['gold'],h,rot=(-7,0,0));torus((0,0,.62),.65,.02,m['gold'],h,rot=(-7,0,0))
    ball((0,0,.6),(.5,.5,.18),m['navy'],h)
    # wool tuft, cheeks and beard
    fluff([((x,y,z),r) for x,y,z,r in((0,-.62,.42,.17),(-.18,-.58,.44,.14),(.18,-.58,.44,.14),(-.07,-.68,.33,.12),(.1,-.68,.35,.11))],m['wool'],h,vox=.025,it=4)
    fluff([((0,-.6,-.68),.17),((-.12,-.56,-.6),.13),((.12,-.56,-.6),.13),((0,-.62,-.84),.12),((.03,-.64,-.96),.07)],m['wool'],h,vox=.022,it=5)
    fluff([((.42*math.sin(R(a)),-.42*math.cos(R(a)),1.33+.03*(k%2)),.17) for k,a in enumerate(range(0,360,30))],m['wool'],g,vox=.03,it=3)
    # arms
    def arm(s,elbow,hand):
        tube([(.34*s,-.04,.93),(.68*s,-.08,.86),elbow,hand],.23,m['silk'],g,taper=[.95,1.05,1,.98])
        d=(Vector(hand)-Vector(elbow)).normalized();c=Vector(hand)+d*.02
        t=torus(c,.225,.045,m['gold'],g);t.rotation_euler=d.to_track_quat('Z','Y').to_euler()
        f=Vector(hand)+d*.2;fluff([(tuple(Vector(hand)+d*.1),.2),(tuple(Vector(hand)+d*.22),.17)],m['wool'],g,vox=.03,it=3)
        for q in(-.085,.085):ball(tuple(Vector(hand)+d*.4+Vector((q,0,0))),(.09,.12,.14),m['hoof'],g)
        return Vector(hand)+d*.42
    if pose=='cheer':
        a=arm(-1,(-1.08,-.15,.85),(-1.22,-.3,1.32));b=arm(1,(1.02,-.35,.72),(1.16,-.62,1.15))
        if hold:
            for i,(c,rr) in enumerate((('green',-34),('gold2',-14),('red',8))):
                col={'green':mat('lxg','#0e7a52',.35,coat=.5),'gold2':mat('lxy','#ffb21c',.35,coat=.5),'red':m['red']}[c]
                q=empty((1.2,-.75+.09*(2-i),1.4),(8,-rr,-8),1,g);lixi(m,q,(0,0,.55),scale=.72,col=col,font=font)
    return g

def drum(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,g='gold',base='deep'):
    """Đông Sơn bronze drum face, facing -Y, radius 3"""
    e=empty(loc,rot,scale,parent);G=m[g]
    if base:cyl((0,.12,0),3.05,.16,m[base],e,rot=(90,0,0),bev=.05,verts=160)
    for r,w in((3.02,.07),(2.82,.025),(2.72,.025),(2.2,.03),(2.1,.03),(1.62,.03),(1.52,.03),(1.02,.03),(.94,.02)):torus((0,0,0),r,w,G,e,rot=(90,0,0))
    st=[]
    for i in range(28):
        a=R(360*i/28);q=.88 if i%2==0 else .34;st.append((q*math.sin(a),q*math.cos(a)))
    flat(st,.06,G,e,bev=.02)
    n=72
    for i in range(n):
        a=R(360*i/n);ball((2.96*0+2.77*math.sin(a),0,2.77*math.cos(a)),.035,G,e,seg=8) if False else None
        x=2.92;ball((x*math.sin(a),-.02,x*math.cos(a)),.035,G,e,seg=10)
    for i in range(36):
        a=R(10*i)
        torus((1.57*math.sin(a),0,1.57*math.cos(a)),.028,.012,G,e,rot=(90,0,0)) if False else ball((1.27*math.sin(a),0,1.27*math.cos(a)),.04,G,e,seg=10)
    lac=[(-.62,.02),(-.3,.07),(-.16,.2),(.02,.3),(.0,.12),(.2,.09),(.32,.16),(.42,.12),(.72,.05),(.4,.03),(.28,-.02),(.05,-.09),(-.1,-.22),(-.3,-.24),(-.2,-.08),(-.34,-.05),(-.66,-.08)]
    for i in range(12):
        a=30*i;q=empty((2.46*math.sin(R(a)),0,2.46*math.cos(R(a))),(0,a,0),.78,e);flat(lac,.04,G,q,bev=.012)
    for i in range(16):
        a=22.5*i;q=empty((1.86*math.sin(R(a)),0,1.86*math.cos(R(a))),(0,a,0),1,e)
        for k in(.17,.10):flat([(-k,-k),(k,-k),(0,k)],.03,G,q,bev=.008) if k>.12 else ball((0,-.03,-.05),.04,m['deep'],q,seg=8)
    return e
def branch(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,seed=1,kind='petal',L=4,n=26,fs=.24):
    rnd=random.Random(seed);e=empty(loc,rot,scale,parent);tips=[]
    def grow(p,d,l,r,depth):
        pts=[p];q=Vector(p);dd=Vector(d)
        for i in range(5):
            dd=(dd+Vector((rnd.uniform(-.3,.3),rnd.uniform(-.2,.2),rnd.uniform(-.28,.28)))).normalized();q=q+dd*l/5;pts.append(tuple(q))
            if i>0:tips.append((tuple(q),r))
            if depth and i in(1,2,3) :
                s=rnd.choice((-1,1));nd=(dd+Vector((0,rnd.uniform(-.5,.2),s*rnd.uniform(.6,1.1)))).normalized();grow(tuple(q),nd,l*.5,r*.5,depth-1)
        tube(pts,r,m['bark'],e,taper=[1,.85,.7,.55,.42,.25],res=5)
    grow((0,0,0),(1,0,.1),L,.085,2)
    for p,r in rnd.sample(tips,min(n,len(tips))):
        flower(m,e,tuple(Vector(p)+Vector((0,-.08,0))),(rnd.uniform(-35,35),rnd.uniform(0,360),rnd.uniform(-45,45)),fs*rnd.uniform(.7,1.2),kind)
    for p,r in rnd.sample(tips,min(n,len(tips))):ball(tuple(Vector(p)+Vector((rnd.uniform(-.1,.1),-.05,rnd.uniform(-.1,.1)))),(.05,.05,.07),m[kind],e,seg=12)
    for p,r in rnd.sample(tips,min(n//2,len(tips))):ball(tuple(Vector(p)+Vector((.05,0,.1))),(.035,.015,.13),m['leaf'],e,rot=(0,rnd.uniform(-60,60),0),seg=12)
    return e
def pile(m,n=70,rx=4,ry=1.2,h=.8,seed=3,font=None,cx=0,cy=0,z=0,lix=8):
    rnd=random.Random(seed)
    for i in range(n):
        a=rnd.uniform(0,6.28);q=math.sqrt(rnd.random());x=rx*q*math.cos(a);y=ry*q*math.sin(a);zz=h*(1-q)*rnd.uniform(.5,1)
        coin(m,None,(cx+x,cy+y,z+zz),(rnd.uniform(-50,50),rnd.uniform(-50,50),rnd.uniform(0,180)),rnd.uniform(.17,.3))
    for i in range(lix):
        x=rnd.uniform(-rx*.9,rx*.9);lixi(m,None,(cx+x,cy-ry*rnd.uniform(.2,.9),z+.2+h*.6*(1-abs(x)/rx)),(rnd.uniform(-50,-15),rnd.uniform(-60,60),rnd.uniform(-30,30)),rnd.uniform(.45,.65),font=font)
def house(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,wall='#f6b32c',w=4,h=2.4,lit=0,floors=1):
    e=empty(loc,rot,scale,parent);W=mat('wl'+wall,wall,.7,bump=(3,.15));T=mat('tile','#b4462a',.6);D=mat('wood','#5a2f1a',.5,bump=(10,.3));G=mat('win'+str(lit),'#ffd98a',.4,emit=lit,emitcol='#ffb347') if lit else mat('win0','#3a1d10',.5)
    for f in range(floors):
        z=f*h;box((0,0,z+h/2),(w,2.2,h),W,e,bev=.06);n=3
        for i in range(n):
            x=(i-1)*w/3.1;hh=h*.68
            box((x,-1.1,z+hh/2+.05+(.35 if f else 0)*0),(w/4.2,.1,hh),D,e,bev=.03)
            for k in(-1,1):box((x+k*w/17,-1.17,z+hh/2+.1),(w/9.5,.05,hh*.84),G,e,bev=.02)
        box((0,-1.16,z+h-.12),(w*1.02,.1,.12),D,e,bev=.03)
        if f<floors-1 or True:
            for s in((-1,) if f<floors-1 else (-1,1)):
                L=1.0 if f<floors-1 else 1.75;ang=32;q=empty((0,(-1.1 if f<floors-1 else 0),z+h+(.1 if f<floors-1 else .95)),(ang if s<0 else -ang,0,0),1,e)
                box((0,s*L/2,-.04),(w*1.14,L,.09),T,q,bev=.02)
                for i in range(int(w*1.14/.22)):
                    x=-w*.57+.11+i*.22;cyl((x,s*L/2,.03),.075,L*1.03,T,q,rot=(90,0,0),bev=.015,verts=16)
    box((0,0,floors*h+.98),(w*1.18,.24,.2),T,e,bev=.06)
    return e
