import sys,time; sys.path.insert(0,'/tmp/bl')
from body import *
from mathutils import Vector
import warnings; warnings.filterwarnings('ignore')
T0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def srgb(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)
class NT:
    def __init__(s,m): s.t=m.node_tree; s.n=s.t.nodes; s.l=s.t.links
    def add(s,ty,**k):
        n=s.n.new(ty)
        for a,b in k.items(): setattr(n,a,b)
        return n
    def link(s,a,b): s.l.new(a,b)
def cloth_mat(name,col,rough=.42,sheen=.4,img=None,scale=(1,1),off=(0,0),gold='#f0b53a',weave=.02,metal=.75,box=False,coat=0,spec=.32):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=NT(m); b=t.n['Principled BSDF']
    b.inputs['Roughness'].default_value=rough; b.inputs['Specular IOR Level'].default_value=spec; b.inputs['Anisotropic'].default_value=.6; b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.4
    b.inputs['Sheen Tint'].default_value=(*[min(1,c*1.6+.12) for c in srgb(col)],1); b.inputs['Coat Weight'].default_value=coat
    base=(*srgb(col),1); b.inputs['Base Color'].default_value=base
    co=t.add('ShaderNodeAttribute',attribute_name='rest').outputs['Vector']
    # Soi det: van ngang mong keo dai, thay cho hat san lam vai giong nhua
    ma0=t.add('ShaderNodeMapping'); ma0.inputs['Scale'].default_value=(12,12,150); t.link(co,ma0.inputs['Vector'])
    noi=t.add('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value=1; noi.inputs['Detail'].default_value=3; t.link(ma0.outputs['Vector'],noi.inputs['Vector'])
    bu=t.add('ShaderNodeBump'); bu.inputs['Strength'].default_value=.11; bu.inputs['Distance'].default_value=weave; t.link(noi.outputs['Fac'],bu.inputs['Height']); t.link(bu.outputs['Normal'],b.inputs['Normal'])
    if img:
        im=t.add('ShaderNodeTexImage',image=bpy.data.images.load(img),extension='REPEAT' if box else 'CLIP')
        im.image.colorspace_settings.name='Non-Color'
        se=t.add('ShaderNodeSeparateXYZ'); t.link(co,se.inputs[0]); cm=t.add('ShaderNodeCombineXYZ')
        for i,o in enumerate(('X','Z')):
            ma=t.add('ShaderNodeMath',operation='MULTIPLY_ADD'); t.link(se.outputs[o],ma.inputs[0]); ma.inputs[1].default_value=scale[i]; ma.inputs[2].default_value=off[i]; t.link(ma.outputs[0],cm.inputs[i])
        t.link(cm.outputs[0],im.inputs['Vector'])
        fac=im.outputs['Color']
        if not box:
            fr=t.add('ShaderNodeMath',operation='LESS_THAN'); t.link(se.outputs['Y'],fr.inputs[0]); fr.inputs[1].default_value=.0
            mu=t.add('ShaderNodeMath',operation='MULTIPLY'); t.link(fac,mu.inputs[0]); t.link(fr.outputs[0],mu.inputs[1]); fac=mu.outputs[0]
        mx=t.add('ShaderNodeMix',data_type='RGBA'); t.link(fac,mx.inputs['Factor']); mx.inputs[6].default_value=base; mx.inputs[7].default_value=(*srgb(gold),1); t.link(mx.outputs[2],b.inputs['Base Color'])
        me=t.add('ShaderNodeMath',operation='MULTIPLY'); t.link(fac,me.inputs[0]); me.inputs[1].default_value=metal; t.link(me.outputs[0],b.inputs['Metallic'])
        b2=t.add('ShaderNodeBump'); b2.inputs['Strength'].default_value=.5; b2.inputs['Distance'].default_value=.03; t.link(fac,b2.inputs['Height']); t.link(bu.outputs['Normal'],b2.inputs['Normal']); t.link(b2.outputs['Normal'],b.inputs['Normal'])
    return m
def simple(name,col,rough=.5,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*srgb(col),1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def getco(o):
    n=len(o.data.vertices); c=np.zeros(n*3); o.data.vertices.foreach_get('co',c); return c.reshape(-1,3)
def setco(o,c): o.data.vertices.foreach_set('co',np.asarray(c).ravel()); o.data.update()
def rest(o,c=None):
    a=o.data.attributes.new('rest','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',(getco(o) if c is None else c).ravel())
def smooth(o): o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
def cut(o,pred):
    c=getco(o); k=pred(c); bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.flatnonzero(k)],context='VERTS')
    # le vai min hon
    for _ in range(12):
        bv=[v for v in bm.verts if v.is_boundary]; new={v:(v.co*2+sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary),Vector()))/4 for v in bv if sum(e.is_boundary for e in v.link_edges)==2}
        for v,q in new.items(): v.co=q
    bm.to_mesh(o.data); bm.free()
def simulate(o,bo,pin,frames=18,shrink=-.03,bend=.05,mass=.15,stiff=15):
    rest(o); c=getco(o); vg=o.vertex_groups.new(name='pin'); w=pin(c)
    for i in np.flatnonzero(w>0): vg.add([int(i)],float(w[i]),'REPLACE')
    setco(o,c*.1); b0=getco(bo); setco(bo,b0*.1)
    bo.modifiers.new('c','COLLISION'); bo.collision.thickness_outer=.001; bo.collision.cloth_friction=8; bo.collision.use_culling=False
    m=o.modifiers.new('cl','CLOTH'); s=m.settings; s.quality=6; s.mass=mass
    s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff/3; s.bending_stiffness=bend; s.air_damping=2; s.tension_damping=s.compression_damping=5
    s.shrink_min=shrink; s.vertex_group_mass='pin'; m.collision_settings.distance_min=.003; m.collision_settings.collision_quality=2
    S.frame_end=frames; m.point_cache.frame_end=frames
    for fr in range(1,frames+1): S.frame_set(fr)
    act(o); bpy.ops.object.modifier_apply(modifier='cl'); setco(o,getco(o)*10); bo.modifiers.clear(); setco(bo,b0); smooth(o); sub(o)
    print('sim',round(time.time()-T0,1),len(o.data.vertices))
def tube(name,pts,r,mat,res=10):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=1; cu.bevel_resolution=res//2; cu.use_fill_caps=True
    sp=cu.splines.new('NURBS'); sp.points.add(len(pts)-1); sp.use_endpoint_u=True; sp.order_u=3
    for i,p in enumerate(pts): sp.points[i].co=(*p,1); sp.points[i].radius=r[i] if hasattr(r,'__len__') else r
    o=bpy.data.objects.new(name,cu); S.collection.objects.link(o); cu.materials.append(mat); return o
def ball(p,r,mat,sc=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=p,radius=r); o=bpy.context.object; o.scale=sc; o.data.materials.append(mat); smooth(o); return o
def ring(z0,z1,a,b,yc,front,back,n=96,rows=8,open_=0,lean=0,flare=.03):
    """Vong co: cao phia sau, ha phia truoc"""
    R=[]
    for i in range(rows):
        t=i/(rows-1); L=[]
        for j in range(n):
            an=2*math.pi*j/n; c=math.cos(an); s=math.sin(an)   # s<0 = truoc
            top=z1+back*max(0,s)-front*max(0,-s)**2; bot=z0+back*.6*max(0,s)-front*max(0,-s)**2
            k=1+flare*t
            L.append((a*c*k,yc+b*s*k+lean*t,bot+(top-bot)*t))
        R.append(L)
    return R
def lights():
    def area(l,e,sz,col,aim=(0,0,-3)):
        d=bpy.data.lights.new('l','AREA'); d.energy=e; d.size=sz; d.color=col; o=bpy.data.objects.new('l',d); S.collection.objects.link(o); o.location=l
        o.rotation_euler=(Vector(aim)-Vector(l)).to_track_quat('-Z','Y').to_euler()
    area((-10,-16,8),3600,11,(1,.88,.74)); area((12,-13,1),900,10,(1,.75,.62)); area((8,10,8),2000,7,(1,.7,.45)); area((-8,10,6),1600,7,(1,.7,.45))
    S.world=bpy.data.worlds.new('w'); S.world.use_nodes=True; S.world.node_tree.nodes['Background'].inputs[0].default_value=(.34,.22,.18,1); S.world.node_tree.nodes['Background'].inputs[1].default_value=.8
# Khung hinh: 1 don vi = PX diem anh; goc (0,0) = chan co, luon o cung vi tri trong moi anh
PX=100
def camera(res=1.0,x=3.6,top=1.0,bottom=-10.6):
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera=cam
    h=top-bottom; w=2*x; D=70
    cam.location=(0,-D,(top+bottom)/2); cam.rotation_euler=(math.radians(90),0,0); cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=24
    cam.data.lens=24*D/h
    S.render.resolution_x=int(w*PX*res); S.render.resolution_y=int(h*PX*res)
def render(path,samples=40):
    S.render.engine='CYCLES'; S.cycles.samples=samples; S.cycles.use_denoising=True; S.render.film_transparent=True; S.cycles.max_bounces=5
    S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'
    S.render.image_settings.color_mode='RGBA'; S.render.filepath=path; bpy.ops.render.render(write_still=True); print('render',path,round(time.time()-T0,1))
