# Hoa van theu: ve o do phan giai cao, mot kenh xam
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import math,random
def blossom(d,x,y,r,a,fill=255):
    for i in range(5):
        t=a+i*math.tau/5; cx=x+math.cos(t)*r*.55; cy=y+math.sin(t)*r*.55
        d.ellipse((cx-r*.46,cy-r*.46,cx+r*.46,cy+r*.46),fill=fill)
    for i in range(5):
        t=a+i*math.tau/5+.63; d.line((x+math.cos(t)*r*.25,y+math.sin(t)*r*.25,x+math.cos(t)*r*1.0,y+math.sin(t)*r*1.0),fill=0,width=max(2,int(r*.07)))
        t=a+i*math.tau/5; d.line((x,y,x+math.cos(t)*r*.5,y+math.sin(t)*r*.5),fill=60,width=max(1,int(r*.05)))
    d.ellipse((x-r*.16,y-r*.16,x+r*.16,y+r*.16),fill=0); d.ellipse((x-r*.1,y-r*.1,x+r*.1,y+r*.1),fill=fill)
def leaf(d,x,y,l,a,fill=230):
    P=[]
    for s in(1,-1):
        for i in range(9):
            t=i/8 if s>0 else 1-i/8; w=math.sin(t*math.pi)*l*.24*s
            P.append((x+math.cos(a)*l*t-math.sin(a)*w,y+math.sin(a)*l*t+math.cos(a)*w))
    d.polygon(P,fill=fill); d.line((x,y,x+math.cos(a)*l,y+math.sin(a)*l),fill=0,width=max(1,int(l*.04)))
def branch(d,rnd,x,y,a,l,w,dep,sz):
    n=int(l/12)
    for i in range(n):
        a+=rnd.uniform(-.13,.13); nx=x+math.cos(a)*12; ny=y+math.sin(a)*12
        ww=max(2,w*(1-i/n*.6)); d.line((x,y,nx,ny),fill=215,width=int(ww)); d.ellipse((nx-ww/2,ny-ww/2,nx+ww/2,ny+ww/2),fill=215); x,y=nx,ny
        if dep and rnd.random()<.13: branch(d,rnd,x,y,a+rnd.choice((-1,1))*rnd.uniform(.5,1),l*.45,w*.55,dep-1,sz)
        if rnd.random()<.12: leaf(d,x,y,sz*rnd.uniform(.7,1.1),a+rnd.choice((-1,1))*rnd.uniform(.5,1.2))
        if rnd.random()<.085: blossom(d,x+rnd.uniform(-14,14),y+rnd.uniform(-14,14),sz*rnd.uniform(.55,1.05),rnd.random()*6)
    blossom(d,x,y,sz*.6,rnd.random()*6)
def bough(path,seed,sz=44):
    W,H=1400,2100; im=Image.new('L',(W,H),0); d=ImageDraw.Draw(im); r=random.Random(seed)
    branch(d,r,430,H,-1.3,980,17,2,sz); branch(d,r,1010,H,-1.8,640,13,1,sz)
    for i in range(14): blossom(d,r.uniform(330,1070),H-abs(r.gauss(0,520)),sz*r.uniform(.3,.55),r.random()*6)
    e=Image.new('L',(W,H),0); q=ImageDraw.Draw(e); branch(q,r,1010,330,2.35,520,11,1,sz*.85)
    for i in range(8): blossom(q,r.uniform(460,980),r.uniform(330,900),sz*r.uniform(.25,.5),r.random()*6)
    ImageChops.lighter(im,e).save(path)
def gam(path,kind='tho'):
    # gam hoa tron lap lai
    N=512; im=Image.new('L',(N,N),0); d=ImageDraw.Draw(im)
    def med(x,y):
        R=104; d.ellipse((x-R,y-R,x+R,y+R),outline=255,width=9); d.ellipse((x-R+17,y-R+17,x+R-17,y+R-17),outline=200,width=4)
        if kind=='tho':
            r=58
            d.arc((x-r,y-r,x+r,y+r),0,360,fill=255,width=9)
            for k in range(-2,3): d.line((x-30+abs(k)*5,y+k*21,x+30-abs(k)*5,y+k*21),fill=255,width=9)
            for s in(-1,1): d.line((x+s*28,y-42,x+s*28,y-12),fill=255,width=9); d.line((x+s*28,y+12,x+s*28,y+42),fill=255,width=9)
            d.line((x,y-52,x,y+52),fill=255,width=9)
        else: blossom(d,x,y,62,-.3)
        for i in range(12):
            t=i*math.tau/12; d.ellipse((x+math.cos(t)*74-7,y+math.sin(t)*74-7,x+math.cos(t)*74+7,y+math.sin(t)*74+7),fill=230) if kind!='tho' else None
    for x in(0,N):
        for y in(0,N): med(x,y)
    med(N//2,N//2)
    def cloud(x,y):
        for dx,dy,r in((-26,4,17),(0,-8,23),(27,5,16)): d.arc((x+dx-r,y+dy-r,x+dx+r,y+dy+r),150,400,fill=210,width=6)
        d.line((x-44,y+20,x+46,y+20),fill=210,width=6)
    cloud(N//2,20 if 0 else 0+N//2-N//2+2+0); cloud(N//2,N-2); cloud(4,N//2); cloud(N-4,N//2)
    im.save(path)
if __name__=='__main__':
    for i in range(4): bough(f'/tmp/bl/bough{i}.png',i+3)
    gam('/tmp/bl/gam_tho.png'); gam('/tmp/bl/gam_mai.png','mai')
    import subprocess; subprocess.run('cd /tmp/bl; python3 sheet.py m.png bough0 bough1 bough2 bough3 gam_tho gam_mai',shell=True)
