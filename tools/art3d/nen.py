# Nền sơn mài: đỏ sâu, rắc vụn vàng lá, mây cuộn viền vàng ở chân
from PIL import Image,ImageDraw,ImageFilter
import numpy as np, random, math
W,H=1920,1080;rng=np.random.default_rng(7);rnd=random.Random(4)
q=4;y,x=np.mgrid[0:H//q,0:W//q].astype(np.float32);x=x*q/W;y=y*q/H
def g(cx,cy,s,a=1.0):return a*np.exp(-(((x-cx)*W/H)**2+(y-cy)**2)/(2*s*s))
lum=np.clip(.30+g(.72,.45,.42,.95)+g(.1,.05,.35,.35)-.35*np.clip((y-.72)/.28,0,1),0,1.25)
st=[(0,(48,3,8)),(.3,(110,5,14)),(.65,(178,13,22)),(1,(226,40,28)),(1.25,(246,92,44))]
im=np.stack([np.interp(lum,[s[0] for s in st],[s[1][c] for s in st]) for c in range(3)],-1)
im+=rng.normal(0,1.2,im.shape)
im=Image.fromarray(im.clip(0,255).astype('uint8')).resize((W,H),Image.BICUBIC)
# vân mài: vệt loang mờ
n=rng.normal(0,1,(27,48));n=np.asarray(Image.fromarray(((n-n.min())/(n.max()-n.min())*255).astype('uint8')).resize((W,H),Image.BICUBIC))
v=Image.new('RGB',(W,H),(58,2,8));im.paste(v,(0,0),Image.fromarray((np.abs(n.astype('int16')-128)<9).astype('uint8')*9).filter(ImageFilter.GaussianBlur(5)))
# vụn vàng lá
fl=Image.new('RGBA',(W,H),(255,200,90,0));d=ImageDraw.Draw(fl)
for _ in range(620):
    a=rnd.random();cx=rnd.uniform(0,W);cy=rnd.betavariate(1.1,2.2)*H;r=rnd.uniform(1,3.2)*(2.2 if a>.95 else 1)
    p=[(cx+r*rnd.uniform(.4,1.3)*math.cos(t),cy+r*rnd.uniform(.4,1.3)*math.sin(t)) for t in(0,1.3,2.5,3.8,5)]
    d.polygon(p,fill=rnd.choice([(255,214,120),(240,160,50),(255,238,180)])+(rnd.randint(50,190),))
im.paste(fl,(0,0),fl)
# mây cuộn nhiều lớp
def cloud(base,rmin,rmax,top,bot,edge,seed,lw,front=False):
    global im
    s=2;L=Image.new('L',(W*s,H*s),0);d=ImageDraw.Draw(L);E=Image.new('L',(W*s,H*s),0);e=ImageDraw.Draw(E)
    r0=random.Random(seed);cs=[];cx=-60
    while cx<W+100:
        r=r0.uniform(rmin,rmax);cs.append((cx,base+r0.uniform(-26,26)+ (rmax-r)*.35,r));cx+=r*r0.uniform(1.0,1.35)
    order=cs[:];r0.shuffle(order)
    for cx,cy,r in order:
        bb=lambda k:[(cx-r*k)*s,(cy-r*k)*s,(cx+r*k)*s,(cy+r*k)*s]
        d.ellipse(bb(1),fill=255);d.rectangle([(cx-r)*s,cy*s,(cx+r)*s,max(H,cy+1)*s],fill=255)
        e.ellipse(bb(1),fill=0);e.rectangle([(cx-r)*s,cy*s,(cx+r)*s,max(H,cy+1)*s],fill=0)
        for k,a in((1,255),(.76,170),(.52,110),(.28,70)):e.arc(bb(k),180,360,fill=a,width=int(lw*s*(1.3 if k==1 else .8)))
    L=L.resize((W,H),Image.LANCZOS);E=E.resize((W,H),Image.LANCZOS)
    t=np.clip((np.arange(H)-(base-rmax))/(H-base+rmax),0,1)[:,None,None]
    col=np.broadcast_to(np.array(top)*(1-t)+np.array(bot)*t,(H,W,3)).astype('uint8')
    sh=L.filter(ImageFilter.GaussianBlur(22)).point(lambda v:v*.55)
    if not front:im.paste((36,1,6),(0,-12),sh)
    if front:im=Image.fromarray(col);im.putalpha(L)
    else:im.paste(Image.fromarray(col),(0,0),L)
    xs=np.arange(W)/W;gl=np.stack([np.interp((xs*3)%1,[0,.3,.5,.8,1],c) for c in((214,255,226,255,214),(134,236,150,205,134),(40,176,48,104,40))],-1)
    im.paste(Image.fromarray(np.broadcast_to(gl[None],(H,W,3)).astype('uint8')).convert(im.mode),(0,0),E.point(lambda v:int(v*edge)))
cloud(850,80,140,(150,14,22),(110,6,14),.55,3,2)
cloud(940,95,165,(134,9,18),(90,4,11),.8,8,2.4)
im.save('/tmp/w/b3/a/nen.png')
cloud(1040,110,190,(112,6,15),(66,3,9),1,5,3,True)
im.crop((0,820,1920,1080)).save('/tmp/w/b3/a/may.png')
