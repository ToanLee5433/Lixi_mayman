# Nền sơn mài: đỏ sâu, rắc vụn vàng lá, mây cuộn viền vàng ở chân
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, random, math
# Toạ độ vẽ theo khung 1920x1080, xuất ra lớn hơn Z lần cho màn hình nét
W,H,Z=1920,1080,1.5;OW,OH=int(W*Z),int(H*Z);rng=np.random.default_rng(7);rnd=random.Random(4)
q=4;y,x=np.mgrid[0:H//q,0:W//q].astype(np.float32);x=x*q/W;y=y*q/H
def g(cx,cy,s,a=1.0):return a*np.exp(-(((x-cx)*W/H)**2+(y-cy)**2)/(2*s*s))
lum=np.clip(.30+g(.72,.45,.42,.95)+g(.1,.05,.35,.35)-.35*np.clip((y-.72)/.28,0,1),0,1.25)
st=[(0,(48,3,8)),(.3,(110,5,14)),(.65,(178,13,22)),(1,(226,40,28)),(1.25,(246,92,44))]
im=np.stack([np.interp(lum,[s[0] for s in st],[s[1][c] for s in st]) for c in range(3)],-1)
im+=rng.normal(0,1.2,im.shape)
im=Image.fromarray(im.clip(0,255).astype('uint8')).resize((OW,OH),Image.BICUBIC)
# vân mài: vệt loang mờ
n=rng.normal(0,1,(27,48));n=np.asarray(Image.fromarray(((n-n.min())/(n.max()-n.min())*255).astype('uint8')).resize((OW,OH),Image.BICUBIC))
v=Image.new('RGB',(OW,OH),(58,2,8));im.paste(v,(0,0),Image.fromarray((np.abs(n.astype('int16')-128)<9).astype('uint8')*9).filter(ImageFilter.GaussianBlur(5*Z)))
# vụn vàng lá
fl=Image.new('RGBA',(OW,OH),(255,200,90,0));d=ImageDraw.Draw(fl)
for _ in range(620):
    a=rnd.random();cx=rnd.uniform(0,W);cy=rnd.betavariate(1.1,2.2)*H;r=rnd.uniform(1,3.2)*(2.2 if a>.95 else 1)
    p=[((cx+r*rnd.uniform(.4,1.3)*math.cos(t))*Z,(cy+r*rnd.uniform(.4,1.3)*math.sin(t))*Z) for t in(0,1.3,2.5,3.8,5)]
    d.polygon(p,fill=rnd.choice([(255,214,120),(240,160,50),(255,238,180)])+(rnd.randint(50,190),))
im.paste(fl,(0,0),fl)
# núi xa: ba lớp, sườn chuyển sắc, viền và vân núi bằng nét vàng mảnh
def nui(base,amp,seed,fill,alpha,edge,van):
    global im
    r0=random.Random(seed);ph=[(r0.uniform(1.2,2.2),r0.uniform(0,6),1),(r0.uniform(3.5,5),r0.uniform(0,6),.42),(r0.uniform(9,13),r0.uniform(0,6),.13)]
    f=lambda u:base-amp*(.5+sum(a*math.sin(w*u*2*math.pi/1.6+p) for w,p,a in ph)/2.4)
    L=Image.new('L',(OW,OH),0);d=ImageDraw.Draw(L);P=[(x*Z,f(x/W)*Z) for x in range(0,W+8,8)];d.polygon(P+[(OW,OH),(0,OH)],fill=255)
    t=np.clip((np.arange(OH)/Z-(base-amp))/(amp*1.7),0,1);A=Image.fromarray((np.asarray(L)*(alpha*(1-t*.75))[:,None]+rng.random((OH,OW))*(np.asarray(L)>0)).clip(0,255).astype('uint8'));im.paste(fill,(0,0),A)
    E=Image.new('L',(OW*2,OH*2),0);e=ImageDraw.Draw(E);e.line([(x*2,y*2) for x,y in P],fill=edge,width=5,joint='curve')
    for k in range(1,van):e.line([(x*2,(y+Z*(k*13+6*math.sin(i*.09+k)))*2) for i,(x,y) in enumerate(P)],fill=int(edge*(1-k/van)*.62),width=3,joint='curve')
    im.paste((255,196,104),(0,0),E.resize((OW,OH),Image.LANCZOS));return f
def chua(x,y,s,a):
    E=Image.new('L',(OW*2,OH*2),0);e=ImageDraw.Draw(E);q=lambda p:[((x+u*s)*Z*2,(y-v*s)*Z*2) for u,v in p]
    for i in range(4):
        w=30-6*i;b=26*i;e.polygon(q([(-w*.62,b),(w*.62,b),(w*.62,b+15),(-w*.62,b+15)]),fill=int(a*.55));e.polygon(q([(-w*1.15,b+17),(-w,b+14),(w,b+14),(w*1.15,b+17),(w*.5,b+26),(-w*.5,b+26)]),fill=a)
        for k in(-1,0,1):e.rectangle([*q([(k*w*.36-2.2,b+12)])[0],*q([(k*w*.36+2.2,b+3)])[0]],fill=0)
    e.line(q([(0,104),(0,128)]),fill=a,width=int(3*s*Z));im.paste((255,204,116),(0,0),E.resize((OW,OH),Image.LANCZOS))
f1=nui(700,120,5,(120,8,20),110,70,4);f2=nui(780,150,12,(98,5,16),170,105,5)
for u,s,a in((.115,.62,95),(.60,.50,80),(.945,.66,95)):chua(u*W,f2(u)+6,s,a)
# mây cuộn nhiều lớp
def cloud(base,rmin,rmax,top,bot,edge,seed,lw,front=False):
    global im
    s=3;L=Image.new('L',(W*s,H*s),0);d=ImageDraw.Draw(L);E=Image.new('L',(W*s,H*s),0);e=ImageDraw.Draw(E)
    r0=random.Random(seed);cs=[];cx=-60
    while cx<W+100:
        r=r0.uniform(rmin,rmax);cs.append((cx,base+r0.uniform(-26,26)+ (rmax-r)*.35,r));cx+=r*r0.uniform(1.0,1.35)
    order=cs[:];r0.shuffle(order)
    for cx,cy,r in order:
        bb=lambda k:[(cx-r*k)*s,(cy-r*k)*s,(cx+r*k)*s,(cy+r*k)*s]
        d.ellipse(bb(1),fill=255);d.rectangle([(cx-r)*s,cy*s,(cx+r)*s,max(H,cy+1)*s],fill=255)
        e.ellipse(bb(1),fill=0);e.rectangle([(cx-r)*s,cy*s,(cx+r)*s,max(H,cy+1)*s],fill=0)
        if r>rmin+(rmax-rmin)*.45:   # mây lớn: hai xoáy ốc chạm đình
            e.arc(bb(1),180,360,fill=255,width=int(lw*s*1.3));e.arc(bb(.88),180,360,fill=120,width=int(lw*s*.7))
            P=[];g_=-1 if int(cx)%2 else 1
            for i in range(120):
                t=i/119;q=r*.70*(1-t*.93);a_=math.radians(180 if g_>0 else 0)+g_*t*math.pi*4.6;P.append(((cx+g_*r*.10*t+q*math.cos(a_))*s,(cy-r*.02-r*.22*t+q*math.sin(a_)*.94)*s))
            e.line(P,fill=175,width=int(lw*s*.9),joint='curve')
        else:
            for k,a in((1,255),(.76,170),(.52,110),(.28,70)):e.arc(bb(k),180,360,fill=a,width=int(lw*s*(1.3 if k==1 else .8)))
    L=L.resize((OW,OH),Image.LANCZOS);E=E.resize((OW,OH),Image.LANCZOS)
    t=np.clip((np.arange(OH)/Z-(base-rmax))/(H-base+rmax),0,1)[:,None,None]
    col=np.broadcast_to(np.array(top)*(1-t)+np.array(bot)*t,(OH,OW,3)).astype('uint8')
    sh=L.filter(ImageFilter.GaussianBlur(22*Z)).point(lambda v:v*.55)
    if not front:im.paste((36,1,6),(0,round(-12*Z)),sh)
    if front:im=Image.fromarray(col);im.putalpha(L)
    else:im.paste(Image.fromarray(col),(0,0),L)
    xs=np.arange(OW)/OW;gl=np.stack([np.interp((xs*3)%1,[0,.3,.5,.8,1],c) for c in((214,255,226,255,214),(134,236,150,205,134),(40,176,48,104,40))],-1)
    im.paste(Image.fromarray(np.broadcast_to(gl[None],(OH,OW,3)).astype('uint8')).convert(im.mode),(0,0),E.point(lambda v:int(v*edge)))
cloud(850,80,140,(150,14,22),(110,6,14),.55,3,2)
cloud(940,95,165,(134,9,18),(90,4,11),.8,8,2.4)
im.save('/tmp/art3d/a/nen.png')
cloud(1040,110,190,(112,6,15),(66,3,9),1,5,3,True)
im.crop((0,int(820*Z),OW,OH)).save('/tmp/art3d/a/may.png')
