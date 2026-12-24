import sys; sys.path.insert(0,'/tmp/bl')
from costume import *
cream=simple('long','#fff1dc',.8,Sheen_Weight=.6); face=simple('mat','#ffe3c2',.6,Subsurface_Weight=.15,Subsurface_Scale=.1); pink=simple('hong','#ff9ea6',.6); horn=noisy=simple('sung','#c98a34',.45); dark=simple('den','#0c0807',.08,Coat_Weight=1); gold=simple('v','#f0b040',.22,1); red=simple('mieng','#7a1414',.6)
# dau + ma
v,f=nets(lambda p:smin(smin(cone(p,(0,.1,1.15),(0,.1,1.55),.98,.86),cone(p,(-.32,-.55,.55),(.32,-.55,.55),.5,.5),.35),cone(p,(0,-.35,.1),(0,-.3,.4),.3,.45),.3),(-1.5,-1.6,-.6),(1.5,1.5,2.8),.05); o=mesh('d',v,f,face); sub(o)
import random; r=random.Random(4)
for i in range(120):   # long xoan
    a=r.uniform(0,6.28); b=r.uniform(0,1.15); d=(math.sin(b)*math.cos(a),math.sin(b)*math.sin(a)*.95,math.cos(b)); p=(d[0]*1.0,.12+d[1]*1.0,1.42+d[2]*.98)
    if d[1]<-.55 and p[2]<2.05: continue
    ball(p,r.uniform(.17,.25),cream)
for s in(-1,1):
    for z in np.linspace(.35,1.7,7): ball((s*(.98-.05*abs(z-1)),.15,z),.24,cream); ball((s*.92,-.12,z*.9+.1),.19,cream)
    # sung cuon
    pts=[];R=[]
    for k in range(60):
        t=k/59; a=math.pi*1.12-t*math.pi*2.3; q=.62*(1-t*.52); pts.append((s*(1.08+q*math.cos(a)),.1-.55*t,2.02+q*math.sin(a))); R.append((.27*(1-t*.75))*(1+.1*math.sin(k*1.9)))
    tube('s',pts,R,horn,16)
    # tai
    e=ball((s*1.5,.05,1.0),.5,cream,(1,.32,.5)); e.rotation_euler=(0,s*.35,0); e=ball((s*1.52,-.09,.99),.37,pink,(1,.25,.45)); e.rotation_euler=(0,s*.35,0)
    ball((s*.66,-.93,.62),.17,pink,(1,.35,.75)); ball((s*.13,-1.12,.72),.05,simple('mui','#6b3020',.4),(1,.5,1.3))
    # kinh
    pr=[]
    for k in range(48):
        a=math.tau*k/48; x=.43*np.sign(math.cos(a))*abs(math.cos(a))**.6; z=.3*np.sign(math.sin(a))*abs(math.sin(a))**.6; pr.append((x+s*.5-(s*.05 if z<0 else 0),z+1.3))
    yy=lambda x:-1.12+.28*x*x
    c=[(x,yy(x),z) for x,z in pr]; m=mesh('k',[(s*.5,yy(.5)-.05,1.3)]+c,[(0,1+(k+1)%48,1+k) for k in range(48)],dark); so=m.modifiers.new('t','SOLIDIFY'); so.thickness=.05; tube('g',c+[c[0]],.032,gold)
    tube('cang',[(s*.9,yy(.9),1.38),(s*1.02,-.3,1.4),(s*1.02,.2,1.35)],.035,gold)
tube('cau',[(-.1,-1.13,1.36),(0,-1.17,1.4),(.1,-1.13,1.36)],.032,gold)
m=ball((0,-.98,.37),.21,red,(1.15,.4,.62)); ball((0,-1.05,.3),.12,simple('luoi','#ff6f74',.4),(1.1,.4,.5))
for i in range(5): tube('rau',[((i-2)*.07,-.72,.08),((i-2)*.06,-.82,-.18),((i-2)*.03+.02,-.74,-.45)],[.12,.1,.02],cream)
lights()
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-40,2.95-2.3); cam.rotation_euler=(math.pi/2,0,0); cam.data.sensor_fit='HORIZONTAL'; cam.data.sensor_width=24; cam.data.lens=24*40/4.4
S.render.resolution_x=660; S.render.resolution_y=690
render('/tmp/bl/out/de.png',32)
