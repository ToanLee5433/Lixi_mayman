import numpy as np, bpy, bmesh, math
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator as P
from scipy.ndimage import gaussian_filter
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cone(p,a,b,ra,rb,flat=None):
    a=np.array(a,float);b=np.array(b,float);ab=b-a
    t=np.clip(((p-a)@ab)/(ab@ab),0,1); q=p-(a+t[...,None]*ab)
    return np.linalg.norm(q,axis=-1)-(ra+(rb-ra)*t)
# z, half width, half depth, y centre
MAN=dict(prof=[(.9,.62,.62,.12),(.1,.66,.66,.1),(-.3,.88,.7,.1),(-.65,1.4,.8,.07),(-1.0,1.72,.9,.04),(-1.5,1.78,1.05,-.02),(-2.4,1.72,1.18,-.08),(-3.6,1.55,1.08,-.05),(-4.6,1.48,1.02,-.05),(-5.8,1.62,1.1,0),(-6.8,1.7,1.12,.05),(-8,1.6,1,.05),(-12,1.3,.9,.05)],sh=(1.7,.08,-1.22),rs=.6)
WOMAN=dict(prof=[(.9,.5,.5,.12),(.1,.54,.54,.1),(-.28,.72,.58,.1),(-.6,1.12,.66,.07),(-.95,1.42,.74,.04),(-1.4,1.42,.88,-.02),(-2.2,1.4,1.12,-.12),(-3.1,1.2,.95,-.05),(-4.1,1.08,.8,0),(-5.3,1.42,.98,.03),(-6.3,1.6,1.08,.05),(-8,1.45,.95,.05),(-12,1.15,.8,.05)],sh=(1.38,.06,-1.12),rs=.46)
# Dang tre em: vai hep va xuoi, nguc bung gan bang nhau, bung hoi tron, khong that eo
KID=dict(prof=[(.9,.54,.54,.1),(.1,.57,.57,.08),(-.28,.74,.62,.08),(-.62,1.0,.7,.05),(-1.0,1.12,.8,.02),(-1.6,1.1,.9,0),(-2.6,1.02,.95,-.03),(-3.5,1.04,.96,-.04),(-4.5,1.24,.96,0),(-5.6,1.42,1.02,.03),(-6.8,1.44,1.02,.04),(-8,1.4,.95,.05),(-12,1.2,.85,.05)],sh=(1.24,.06,-1.18),rs=.42)
def torso(p,b,off=0):
    z=np.array([r[0] for r in b['prof']])[::-1]; A=np.array(b['prof'])[::-1]
    zz=np.clip(p[...,2],z[0],z[-1]); f=[P(z,A[:,i])(zz) for i in(1,2,3)]
    a,bb,yc=f; k=np.sqrt((p[...,0]/(a+off))**2+((p[...,1]-yc)/(bb+off))**2)+1e-6
    n=np.sqrt((p[...,0]/(a+off)**2)**2+((p[...,1]-yc)/(bb+off)**2)**2)+1e-6
    return k*(k-1)/n
def grid(lo,hi,h):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)]
    return np.stack(np.meshgrid(*ax,indexing='ij'),-1)
def surf(f,lo,hi,h,blur=1.0):
    p=grid(lo,hi,h); v=f(p)
    for i in range(3):
        q=[slice(None)]*3
        for e in(0,-1): q[i]=e; v[tuple(q)]=np.maximum(v[tuple(q)],h)
    if blur: v=gaussian_filter(v,blur)
    ve,fa,_,_=marching_cubes(v,0,spacing=(h,)*3); return ve+np.array(lo),fa
def mesh(name,v,f,mat=None,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(map(float,x)) for x in v],[],[tuple(map(int,x)) for x in f]); m.update()
    o=bpy.data.objects.new(name,m); bpy.context.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if mat: m.materials.append(mat)
    return o
def act(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def remesh(o,s):
    act(o); o.data.remesh_voxel_size=s; bpy.ops.object.voxel_remesh()
def sub(o,n=1):
    m=o.modifiers.new('s','SUBSURF'); m.levels=m.render_levels=n
def grid_mesh(name,rows,mat=None,closed=False,thick=0,smooth=True,mask=None):
    R=np.array(rows); n,m=R.shape[:2]; F=[]
    for i in range(n-1):
        for j in range(m if closed else m-1):
            k=(j+1)%m
            if mask is not None and mask[i,j]: continue
            F.append((i*m+j,i*m+k,(i+1)*m+k,(i+1)*m+j))
    o=mesh(name,R.reshape(-1,3),F,mat,smooth)
    if thick:
        s=o.modifiers.new('t','SOLIDIFY'); s.thickness=thick; s.offset=0
    return o
def nets(f,lo,hi,h,blur=1.0):
    p=grid(lo,hi,h); v=f(p)
    if blur: v=gaussian_filter(v,blur)
    ins=v<0; n=np.array(v.shape); acc=np.zeros((*(n-1),3)); cnt=np.zeros(n-1)
    ix=np.stack(np.meshgrid(*[np.arange(k) for k in n],indexing='ij'),-1).astype(float)
    quads=[]
    cid=np.full(n-1,-1)
    cr={}
    for a in range(3):
        s0=[slice(None)]*3; s1=[slice(None)]*3; s0[a]=slice(0,-1); s1[a]=slice(1,None)
        c=ins[tuple(s0)]!=ins[tuple(s1)]; I=np.argwhere(c)
        v0=v[tuple(I.T)]; J=I.copy(); J[:,a]+=1; v1=v[tuple(J.T)]
        pt=I.astype(float); pt[:,a]+=v0/(v0-v1)
        b,d=[(1,2),(2,0),(0,1)][a]
        for i,j in((0,0),(1,0),(1,1),(0,1)):
            K=I.copy(); K[:,b]-=i; K[:,d]-=j
            ok=((K>=0)&(K<n-1)).all(1)
            np.add.at(acc,tuple(K[ok].T),pt[ok]); np.add.at(cnt,tuple(K[ok].T),1)
        cr[a]=(I,v0<0,b,d)
    m=cnt>0; cid[m]=np.arange(m.sum()); V=acc[m]/cnt[m][:,None]*h+np.array(lo)
    for a,(I,neg,b,d) in cr.items():
        ids=[]
        ok=np.ones(len(I),bool); Ks=[]
        for i,j in((0,0),(1,0),(1,1),(0,1)):
            K=I.copy(); K[:,b]-=i; K[:,d]-=j; ok&=((K>=0)&(K<n-1)).all(1); Ks.append(K)
        q=np.stack([cid[tuple(K[ok].T)] for K in Ks],1); ne=neg[ok]
        q[~ne]=q[~ne][:,::-1]; quads.append(q)
    return V,np.concatenate(quads)
