# Chất liệu và đồ vật có chi tiết: giấy dát vàng, gấm, men lam, gỗ, vàng nhiều sắc.
from lib import *
from lib import _obj,bmesh
T='/tmp/art3d/t/'
def _anh(nt,file,rep=False):
    t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(T+file+'.png',check_existing=True);t.image.colorspace_settings.name='Non-Color';t.extension='REPEAT' if rep else 'CLIP';t.interpolation='Cubic';return t
def _math(nt,op,a,b=None,c=None):
    n=nt.nodes.new('ShaderNodeMath');n.operation=op
    for i,v in enumerate((a,b,c)):
        if v is None:continue
        if hasattr(v,'links'):nt.links.new(v,n.inputs[i])
        else:n.inputs[i].default_value=v
    return n.outputs[0]
def datvang(name,col,file,w,h,plane='xy',off=(0,0),rough=.42,coat=.35,rep=False,col2=None,gold=('#ffb52e','#fff0b8'),sheen=0,vai=0,k=1,cuon=0,emit=0):
    """nền màu + hoa văn vàng dập nổi theo mặt nạ. plane: hai trục của toạ độ vật ứng với ngang, dọc.
    col2: chuyển sắc xuống đáy; vai: vân sợi dệt; cuon: bán kính nếu quấn quanh trục z"""
    if name in bpy.data.materials:return bpy.data.materials[name]
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];I=b.inputs;N=nt.nodes.new;L=nt.links.new
    tc=N('ShaderNodeTexCoord');sp=N('ShaderNodeSeparateXYZ');L(tc.outputs['Object'],sp.inputs[0]);ax={'x':sp.outputs['X'],'y':sp.outputs['Y'],'z':sp.outputs['Z']}
    U=_math(nt,'MULTIPLY',_math(nt,'ARCTAN2',ax['y'],ax['x']),cuon) if cuon else ax[plane[0]]
    u=_math(nt,'MULTIPLY_ADD',U,1/w,.5+off[0]);v=_math(nt,'MULTIPLY_ADD',ax[plane[1]],1/h,.5+off[1])
    cb=N('ShaderNodeCombineXYZ');L(u,cb.inputs[0]);L(v,cb.inputs[1]);t=_anh(nt,file,rep);L(cb.outputs[0],t.inputs[0])
    M_=_math(nt,'MULTIPLY',t.outputs['Color'],k)
    # nền: chuyển sắc và loang nhẹ như giấy mỹ thuật
    r=N('ShaderNodeValToRGB');L(v,r.inputs[0]);r.color_ramp.elements[0].color=srgb(col2 or col);r.color_ramp.elements[1].color=srgb(col)
    ns=N('ShaderNodeTexNoise');ns.inputs['Scale'].default_value=9;L(tc.outputs['Object'],ns.inputs['Vector'])
    g=N('ShaderNodeValToRGB');gx=_math(nt,'FRACT',_math(nt,'MULTIPLY_ADD',_math(nt,'ADD',u,v),1.35,_math(nt,'MULTIPLY',ns.outputs['Fac'],.35)));L(gx,g.inputs[0])
    e=g.color_ramp.elements;e[0].color=srgb(gold[0]);e[1].color=srgb(gold[0]);q=e.new(.42);q.color=srgb(gold[1]);q=e.new(.62);q.color=srgb('#ffc94f')
    mx=N('ShaderNodeMix');mx.data_type='RGBA';L(M_,mx.inputs[0]);L(r.outputs[0],mx.inputs[6]);L(g.outputs[0],mx.inputs[7]);L(mx.outputs[2],I['Base Color'])
    L(_math(nt,'MULTIPLY',M_,.72),I['Metallic']);L(_math(nt,'MULTIPLY_ADD',M_,.24-rough,rough),I['Roughness']);I['Coat Weight'].default_value=coat;I['Coat Roughness'].default_value=.18
    if emit:L(g.outputs[0],I['Emission Color']);L(_math(nt,'MULTIPLY',M_,emit),I['Emission Strength'])
    if sheen:I['Sheen Weight'].default_value=sheen;I['Sheen Roughness'].default_value=.35
    f=N('ShaderNodeTexNoise');f.inputs['Scale'].default_value=220 if not vai else 90;L(tc.outputs['Object'],f.inputs['Vector']);H=_math(nt,'MULTIPLY_ADD',f.outputs['Fac'],.10,_math(nt,'MULTIPLY',M_,.9))
    if vai:
        wv=N('ShaderNodeTexWave');wv.inputs['Scale'].default_value=vai;wv.bands_direction='DIAGONAL';L(tc.outputs['Object'],wv.inputs['Vector']);H=_math(nt,'MULTIPLY_ADD',wv.outputs['Fac'],.07,H)
    bp=N('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=.012;L(H,bp.inputs['Height']);L(bp.outputs[0],I['Normal']);return m
def go(name,c1,c2,scale=2.2,rough=.4,coat=.35,axis='X'):
    """gỗ có vân"""
    if name in bpy.data.materials:return bpy.data.materials[name]
    m=mat(name,c1,rough,coat=coat);nt=m.node_tree;N=nt.nodes.new;L=nt.links.new;I=nt.nodes['Principled BSDF'].inputs;tc=N('ShaderNodeTexCoord');mp=N('ShaderNodeMapping');L(tc.outputs['Object'],mp.inputs[0]);mp.inputs['Scale'].default_value={'X':(.18,1,1),'Z':(1,1,.18),'Y':(1,.18,1)}[axis]
    w=N('ShaderNodeTexWave');w.wave_type='RINGS';w.rings_direction=axis;w.inputs['Scale'].default_value=scale;w.inputs['Distortion'].default_value=5;w.inputs['Detail'].default_value=3;L(mp.outputs[0],w.inputs[0]);r=N('ShaderNodeValToRGB');L(w.outputs['Fac'],r.inputs[0]);r.color_ramp.elements[0].color=srgb(c2);r.color_ramp.elements[1].color=srgb(c1);L(r.outputs[0],I['Base Color'])
    b=N('ShaderNodeBump');b.inputs['Strength'].default_value=.25;b.inputs['Distance'].default_value=.02;L(w.outputs['Fac'],b.inputs['Height']);L(b.outputs[0],I['Normal']);return m
def M2():
    m=M()
    m['gold']=mat('goldA','#ffc14a',.17,1,coat=.3);m['goldr']=mat('goldB','#f7ab30',.3,1);m['goldd']=mat('goldD','#b8690f',.42,1)
    m['red']=mat('redA','#c8070f',.26,coat=.8);m['ruby']=mat('ruby','#d4061a',.05,coat=1,sss=.15);m['jade']=mat('jade','#1d9a66',.16,coat=1,sss=.3)
    return m
BAO={0:('#cf0a14','#8f030b'),1:('#ff6d95','#d83467'),2:('#1f56c0','#0c2a78'),3:('#ff951c','#d9560a'),4:('#0f8a5c','#045238')}
def _bao(m,i=0,sign=None,font=None,day=True):
    """bao lì xì: thân giấy dập vàng, nắp lượn, triện vàng có ngọc, dây tua"""
    c1,c2=BAO[i];e=empty();B=datvang('bg%d'%i,c1,'bao-%d'%(i%4),1,1.5,col2=c2,emit=.20);C=datvang('ng%d'%i,c1,'nap',1,.52,off=(0,-.48/.52*.0+.0),col2=c1,emit=.20)
    flat(rrect(1,1.5,.075),.07,B,e,bev=.02)
    n=32;y0=.36;cv=[(.485*math.cos(R(180*k/n)),y0-.30*math.sin(R(180*k/n))**.8) for k in range(n+1)]
    f=flat([(-.485,.735),(.485,.735)]+cv,.022,C,e,loc=(0,-.062,0),bev=.011)
    # hoa văn nắp: toạ độ vật của nắp có tâm z=0, dời ảnh lên vùng nắp
    for k in C.node_tree.nodes:
        if k.type=='MATH' and k.operation=='MULTIPLY_ADD' and abs(k.inputs[1].default_value-1/.52)<1e-4:k.inputs[2].default_value=.5-.475/.52
    tube([(x,-.086,z) for x,z in cv[::4]],.0125,m['gold'],e);tube([(x*.93,-.083,z+.028) for x,z in cv[2:-2:4]],.005,m['gold'],e)
    s=empty((0,-.10,.10),(0,0,0),1,e)
    cyl((0,0,0),.165,.05,m['gold'],s,rot=(90,0,0),bev=.016);torus((0,-.028,0),.135,.010,m['goldr'],s,rot=(90,0,0));cyl((0,-.02,0),.118,.03,m['deep'],s,rot=(90,0,0),bev=.006)
    for k in range(24):a=R(15*k);ball((.15*math.sin(a),-.026,.15*math.cos(a)),.0085,m['gold'],s,seg=10)
    for k in range(5):t=R(72*k);ball((.054*math.sin(t),-.036,.054*math.cos(t)),(.034,.016,.044),m['gold'],s,rot=(0,72*k,0),seg=20)
    ball((0,-.05,0),.024,m['ruby'] if i!=0 else m['jade'],s,seg=20)
    if sign:text(sign,font,.27,.014,.008,m['gold'],e,loc=(0,-.07,-.40))
    if day:
        for s_ in(-1,1):tube([(s_*.02,-.115,-.05),(s_*.05,-.12,-.13),(0,-.125,-.17)],.008,m['gold'],e)
        ball((0,-.13,-.185),.026,m['jade' if i in(0,1,3) else 'ruby'],e,seg=20);cyl((0,-.128,-.222),.016,.03,m['gold'],e,bev=.005,verts=20)
        if not sign:
            for k in range(7):tube([(.002*(k-3),-.128,-.235),(.0065*(k-3),-.13,-.30),(.0075*(k-3),-.128,-.36)],.0048,m['gold'],e,res=3)
    return e
def baolixi(m,parent=None,loc=(0,0,0),rot=(0,0,0),scale=1,i=0,sign=None,font=None,day=True):return inst(f'bao{i}{sign}{day}',lambda:_bao(m,i,sign,font,day),loc,rot,scale,parent)
def _xu(m):
    """xu cổ lỗ vuông, bốn chữ nổi, gờ hai lớp"""
    e=empty();b=bpy
    cyl((0,0,0),.3,.05,m['goldr'],e,bev=.014)
    for s in(1,-1):
        torus((0,0,.026*s),.272,.026,m['gold'],e);torus((0,0,.026*s),.216,.007,m['gold'],e)
        k=.078;tube([(x,y,.034*s) for x,y in((-k,-k),(k,-k),(k,k),(-k,k))],.014,m['gold'],e,cyclic=True) if False else [box((x*k,y*k,.03*s),(.022 if x else .178,.022 if y else .178,.03),m['gold'],e,bev=.007,seg=3) for x,y in((1,0),(-1,0),(0,1),(0,-1))]
        box((0,0,.0245*s),(.135,.135,.012),m['deep'],e,bev=.002,seg=1)
        for a in range(4):
            q=empty((.147*math.cos(R(90*a)),.147*math.sin(R(90*a)),.029*s),(0,0,90*a-90),1,e)
            for y in(-.026,0,.026):box((0,y,0),(.074-.018*(y==0),.0115,.014),m['gold'],q,bev=.004,seg=2)
            box((0,0,0),(.0115,.07,.014),m['gold'],q,bev=.004,seg=2)
    return e
def xu(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3):return inst('xu',lambda:_xu(m),loc,rot,r/.3,parent)
def _bong(m,kind):
    """bông mai/đào: cánh cong có gân, đài, nhị đầu phấn"""
    e=empty();P={'mai':('#ffdb2e','#ffab00'),'dao':('#ffc3d6','#ff4f86')}[kind]
    k='canh'+kind
    if k not in bpy.data.materials:
        M_=mat(k,P[0],.42,sss=.35);nt=M_.node_tree;N=nt.nodes.new;L=nt.links.new;tc=N('ShaderNodeTexCoord');s=N('ShaderNodeVectorMath');s.operation='LENGTH';L(tc.outputs['Object'],s.inputs[0]);r=N('ShaderNodeValToRGB');L(s.outputs['Value'],r.inputs[0]);r.color_ramp.elements[0].position=.12;r.color_ramp.elements[0].color=srgb(P[1]);r.color_ramp.elements[1].position=.75;r.color_ramp.elements[1].color=srgb(P[0]);L(r.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color'])
        nt.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.22;L(r.outputs[0],nt.nodes['Principled BSDF'].inputs['Emission Color'])
    mt=bpy.data.materials[k]
    def canh(bm):
        A,B=24,14;V=[]
        for i in range(A+1):
            t=i/A;w=.46*(1-(1-t)**1.55*.86)*(max(0,1-((t-.62)/.385)**2)**.5 if t>.62 else 1)*(.96+.04*t);row=[]
            for j in range(B+1):
                u=2*j/B-1;x=u*w;z=t*1.02-(.10 if kind=='dao' else .025)*math.exp(-(u/.22)**2)*t**8;d=.10*u*u*w/.4+.17*t*t-.06*math.sin(math.pi*t)+.018*math.sin(u*9)*t+.02*math.cos(t*13+u*4)
                row.append(bm.verts.new((x,-d,z)))
            V.append(row)
        for i in range(A):
            for j in range(B):bm.faces.new((V[i][j],V[i][j+1],V[i+1][j+1],V[i+1][j]))
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.002);bmesh.ops.solidify(bm,geom=bm.faces[:],thickness=.022)
    for i in range(5):_obj(('canh',kind),canh,mt,e,(0,0,0),(0,72*i,9),1)
    cyl((0,.02,0),.11,.05,m['leaf'],e,rot=(90,0,0),bev=.02,verts=24);ball((0,-.05,0),(.085,.06,.085),mat('nhuy'+kind,'#f7b500' if kind=='dao' else '#e07a00',.5),e,seg=20)
    for i in range(16):
        a=R(22.5*i+(7 if i%2 else 0));l=.40 if i%2 else .27;p=(l*math.sin(a),-.20 if i%2 else -.24,l*math.cos(a));tube([(0,-.03,0),(p[0]*.6,-.17,p[2]*.6),p],.010,mat('chi'+kind,'#ffe9a0' if kind=='mai' else '#ffffff',.5),e,res=3);ball(p,.033,mat('phan','#ff9d00',.6),e,seg=10)
    return e
def bong(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3,kind='mai'):return inst('bong'+kind,lambda:_bong(m,kind),loc,rot,r,parent)
def _tim(m):
    e=empty()
    def f(bm):
        A,B=16,8;V=[[bm.verts.new(((2*j/B-1)*.2*math.sin(math.pi*max(.02,min(.985,i/A)))**.8,-.10*math.sin(math.pi*i/A)+.10*abs(2*j/B-1)*math.sin(math.pi*i/A),i/A)) for j in range(B+1)] for i in range(A+1)]
        for i in range(A):
            for j in range(B):bm.faces.new((V[i][j],V[i][j+1],V[i+1][j+1],V[i+1][j]))
        bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.001);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    _obj('laa',f,mat('la2','#4aa63c',.38,coat=.4),e,(0,0,0),(0,0,0),1);return e
def lacay(m,parent=None,loc=(0,0,0),rot=(0,0,0),r=.3):return inst('lacay',lambda:_tim(m),loc,rot,r,parent)
def tua(m,parent,loc,s=1,c='red',n=16):
    q=empty(loc,(0,0,0),s,parent);ball((0,0,0),.12,m['jade'],q);cyl((0,0,-.17),.105,.2,m['gold'],q,bev=.03);torus((0,0,-.12),.108,.016,m['goldr'],q);torus((0,0,-.22),.108,.016,m['goldr'],q)
    for i in range(n):
        a=R(360*i/n)
        for rr,l in((1,1),(.55,1.05)):tube([(.07*rr*math.cos(a),.07*rr*math.sin(a),-.25),(.125*rr*math.cos(a),.125*rr*math.sin(a),-.62*l),(.11*rr*math.cos(a+.3),.11*rr*math.sin(a+.3),-1.02*l)],.017,m[c],q,res=3)
