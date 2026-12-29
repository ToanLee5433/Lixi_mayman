# Hoa văn dát vàng: mỗi hình là mặt nạ trắng đen (trắng = vàng), dùng làm chất liệu cho Blender.
# Tự vẽ bằng mã, không lấy hình có sẵn.  python hoavan.py <thư mục xuất>
from PIL import Image,ImageDraw,ImageFont
import math,random,sys,os
OUT=sys.argv[1] if len(sys.argv)>1 and __name__=='__main__' else '/tmp/art3d/t'
F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'phudu-900.ttf')
S=2
class V:
    def __init__(s,w,h):s.w,s.h=w,h;s.i=Image.new('L',(w*S,h*S),0);s.d=ImageDraw.Draw(s.i)
    def poly(s,p,f=255):s.d.polygon([(x*S,y*S) for x,y in p],fill=f)
    def line(s,p,w,f=255):
        s.d.line([(x*S,y*S) for x,y in p],fill=f,width=max(1,round(w*S)),joint='curve')
        for x,y in(p[0],p[-1]):s.dot(x,y,w/2,f)
    def dot(s,x,y,r,f=255):s.d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=f)
    def ring(s,x,y,r,w,f=255):s.d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],outline=f,width=max(1,round(w*S)))
    def arc(s,x,y,r,a,b,w,f=255):s.line([(x+r*math.cos(math.radians(t)),y+r*math.sin(math.radians(t))) for t in [a+(b-a)*i/40 for i in range(41)]],w,f)
    def save(s,n):s.i.resize((s.w,s.h),Image.LANCZOS).save(f'{OUT}/{n}.png')
def taper(v,p,w0,w1):
    n=len(p)
    if n<2:return
    for i in range(n-1):v.line([p[i],p[i+1]],w0+(w1-w0)*i/(n-1))
def hoa(v,x,y,r,a0=0,kind='mai',day=True):
    """bông năm cánh: cánh vàng, gân và nhị khoét lại màu giấy"""
    for i in range(5):
        a=math.radians(a0+72*i);ux,uy=math.cos(a),math.sin(a)
        P=[]
        for k in range(41):
            t=k/40*2*math.pi;q=.5*r;lx=.56*r+q*math.cos(t)*1.0;ly=q*.94*math.sin(t)
            if kind=='dao' and abs(t-0)<.35 or kind=='dao' and abs(t-2*math.pi)<.35:lx-=.13*r*(1-min(abs(t),abs(t-2*math.pi))/.35)
            P.append((x+lx*ux-ly*uy,y+lx*uy+ly*ux))
        v.poly(P,255);v.line(P+[P[0]],.075*r,0)
    if day and r>16:
        for i in range(15):
            a=math.radians(a0+24*i+12);k=.56 if i%2 else .74;v.line([(x+.14*r*math.cos(a),y+.14*r*math.sin(a)),(x+k*r*math.cos(a),y+k*r*math.sin(a))],.035*r,0);v.dot(x+k*r*math.cos(a),y+k*r*math.sin(a),.05*r,0)
    v.dot(x,y,.2*r,0);v.dot(x,y,.13*r,255)
def nu(v,x,y,r,a):
    a=math.radians(a);v.dot(x,y,r);v.line([(x,y),(x-r*2.1*math.cos(a),y-r*2.1*math.sin(a))],r*.5);v.arc(x,y,r*1.45,math.degrees(a)+120,math.degrees(a)+240,r*.35)
def la(v,x,y,l,a):
    a=math.radians(a);ux,uy=math.cos(a),math.sin(a);P=[(x+l*t*ux-.2*l*math.sin(math.pi*t)*s*uy,y+l*t*uy+.2*l*math.sin(math.pi*t)*s*ux) for s in(1,-1) for t in([i/14 for i in range(15)] if s==1 else [1-i/14 for i in range(15)])];v.poly(P);v.line([(x,y),(x+l*.85*ux,y+l*.85*uy)],l*.045,0)
def CHUA(x,y,e=0):return y>800-e and abs(x-500)<215+e and y<1300
def canh(v,x,y,a,l,w,rnd,dep,kind,r0,ds):
    p=[(x,y)];n=9
    for i in range(n):
        a+=rnd.uniform(-15,15)
        if CHUA(x+l/n*math.cos(math.radians(a)),y+l/n*math.sin(math.radians(a))):break
        if x<150:a+=(-55-a)*.45
        elif x>850:a+=(-125-a)*.45
        x+=l/n*math.cos(math.radians(a));y+=l/n*math.sin(math.radians(a));p.append((x,y))
        if dep and i in(2,4,6):canh(v,x,y,a+rnd.choice((-1,1))*rnd.uniform(32,58),l*.46,w*.5,rnd,dep-1,kind,r0*.86,ds)
        elif i>1:ds.append((x+rnd.uniform(-8,8),y+rnd.uniform(-8,8),r0*rnd.uniform(.62,1.1),a))
    taper(v,p,w,w*.28);ds.append((x,y,r0*.9,a))
def canhhoa(v,x,y,a,l,seed,kind='mai',r0=44,w=16,dep=2):
    # thử nhiều dáng, lấy dáng nhiều hoa nhất mà không đè vùng con số
    def diem(sd):
        ds=[];canh(V(8,8),x,y,a,l,w,random.Random(sd),dep,kind,r0,ds);k=[d for d in ds if d[2]>r0*.66 and not CHUA(d[0],d[1],d[2]*.8) and 95<d[0]<905 and d[1]>560];o=[]
        for d in k:
            if all((d[0]-u[0])**2+(d[1]-u[1])**2>(r0*1.6)**2 for u in o):o.append(d)
        return len(o)
    seed=max(range(seed*100,seed*100+160),key=diem)
    rnd=random.Random(seed);ds=[];canh(v,x,y,a,l,w,rnd,dep,kind,r0,ds);rnd.shuffle(ds);da=[]
    for X,Y,r,A in ds:
        if not CHUA(X,Y,r*.8) and all((X-u)**2+(Y-t)**2>((r+q)*.8)**2 for u,t,q in da):
            da.append((X,Y,r));v.dot(X,Y,r*1.12,0) if r>r0*.66 else None
            if r>r0*.66:hoa(v,X,Y,r,rnd.uniform(0,72),kind)
            elif rnd.random()<.6:nu(v,X,Y,r*.3,A)
            else:la(v,X,Y,r*1.3,A+rnd.uniform(-60,60))
def may(v,x,y,s,flip=1,w=None):
    """cụm mây cuộn kiểu chạm đình: ba xoáy và một đuôi dài"""
    w=w or 9.5*s
    def xoay(cx,cy,r,a0,n=1.6,d=1):
        P=[];N=70
        for i in range(N+1):
            t=i/N;q=r*(1-t*.86);a=math.radians(a0+d*360*n*t);P.append((x+flip*(cx+q*math.cos(a))*s,y+(cy+q*math.sin(a))*s))
        return P
    H=[(-62,0,40,180),(0,-26,56,190),(66,2,38,200)]
    for cx,cy,r,a in H:v.poly([(x+flip*(cx+(r+2)*math.cos(t/20*math.pi))*s,y+(cy+(r+2)*math.sin(t/20*math.pi))*s) for t in range(41)],0)
    for cx,cy,r,a in H:v.line(xoay(cx,cy,r,a),w)
    for k,(yy,l) in enumerate(((44,150),(60,96))):
        v.line([(x+flip*(-108+k*34+l*2*t/20)*s,y+(yy+7*math.sin(t/20*math.pi*2))*s) for t in range(21)],w*.85)
def khungvien(v,x0,y0,x1,y1,w=6,g=26):
    """viền hồi văn: hai đường chỉ, góc gập chữ triện"""
    for o,q in((0,w),(w*2.1,w*.45)):
        k=g*1.5
        p=[(x0+o+k,y0+o),(x1-o-k,y0+o),(x1-o-k,y0+o+k),(x1-o,y0+o+k),(x1-o,y1-o-k),(x1-o-k,y1-o-k),(x1-o-k,y1-o),(x0+o+k,y1-o),(x0+o+k,y1-o-k),(x0+o,y1-o-k),(x0+o,y0+o+k),(x0+o+k,y0+o+k)]
        v.line(p+[p[0]],q)
def dongxu(v,x,y,r):
    v.dot(x,y,r*1.06,0);v.ring(x,y,r,r*.12);v.ring(x,y,r*.8,r*.04);q=r*.27;v.d.rectangle([(x-q)*S,(y-q)*S,(x+q)*S,(y+q)*S],outline=255,width=round(r*.1*S))
    for i in range(4):
        a=math.radians(90*i);ux,uy=math.cos(a),math.sin(a);X,Y=x+.55*r*ux,y+.55*r*uy
        for k in(-1,0,1):v.line([(X-uy*k*r*.13-ux*r*.1,Y+ux*k*r*.13-uy*r*.1),(X-uy*k*r*.13+ux*r*.1,Y+ux*k*r*.13+uy*r*.1)],r*.055)
def bao():
    W,H=1000,1500
    # 0 mai, 1 đào: cành vươn từ hai góc dưới, chừa giữa cho con số
    for n,k,sd in((0,'mai',5),(1,'dao',9)):
        v=V(W,H);canhhoa(v,150,1400,-88,760,sd,k,74,26);canhhoa(v,866,1400,-94,560,sd+3,k,66,22)
        may(v,300,1366,1.15);may(v,716,1372,1.1,-1);v.d.rectangle([0,0,72*S,H*S],fill=0);v.d.rectangle([928*S,0,W*S,H*S],fill=0);khungvien(v,44,44,956,1456,10);v.save(f'bao-{n}')
    v=V(W,H)   # 2 vân mây sóng nước
    for r in range(3):
        for c in range(-1,9):
            x=c*140+(70 if r%2 else 0);y=1470-r*0+ -70*(2-r)
            for q in(82,64,46,28,12):
                if q==82:v.dot(x,y,q+4,0)
                v.arc(x,y,q,180,360,8)
    for x,y,s,f in((190,1130,1.0,1),(820,1160,.95,-1),(170,880,.7,-1),(850,900,.72,1),(500,770,.62,1)):may(v,x,y,s,f)
    v.d.rectangle([0,1440*S,W*S,H*S],fill=0);v.d.rectangle([0,0,60*S,H*S],fill=0);v.d.rectangle([940*S,0,W*S,H*S],fill=0)
    khungvien(v,44,44,956,1456,10);v.save('bao-2')
    v=V(W,H)   # 3 xu cổ và cánh hoa rơi
    rnd=random.Random(3);da=[(500,1100,250)]
    for t in range(900):
        r=rnd.choice((82,64,48,34));x=rnd.uniform(110,890);y=1400-rnd.random()**1.5*760
        if y+r<1420 and 80<x-r and x+r<920 and all((x-u)**2+(y-w)**2>(r+q+9)**2 for u,w,q in da):da.append((x,y,r));dongxu(v,x,y,r) if r>40 else hoa(v,x,y,r,rnd.uniform(0,72))
    khungvien(v,44,44,956,1456,10);v.save('bao-3')
    v=V(W,520)  # nắp: hai cụm mây và hoa giữa
    may(v,215,150,.95);may(v,785,150,.95,-1);hoa(v,500,118,58,-90)
    for s in(-1,1):la(v,500+s*70,118,92,90-s*90);nu(v,500+s*196,112,11,90-s*90)
    v.save('nap')
def gam():
    """gấm áo dài: thọ tròn, hoa và mây xen kẽ, lặp liền mép"""
    W=1024;v=V(W,W)
    def tho(x,y,r):
        v.ring(x,y,r,r*.075);v.ring(x,y,r*.84,r*.035)
        for s in(-1,1):
            for k in(.16,.4,.62):
                h=math.sqrt(max(0,.7**2-k*k))*r;v.line([(x+s*k*r,y-h),(x+s*k*r,y-.13*r)],r*.065);v.line([(x+s*k*r,y+h),(x+s*k*r,y+.13*r)],r*.065)
        v.line([(x-.7*r,y),(x+.7*r,y)],r*.075)
        for q in(-.36,.36):v.line([(x-.4*r,y+q*r),(x+.4*r,y+q*r)],r*.065)
        v.line([(x,y-.7*r),(x,y+.7*r)],r*.065)
    for dx in(-W,0,W):
        for dy in(-W,0,W):
            tho(256+dx,256+dy,150);tho(768+dx,768+dy,150);may(v,768+dx,236+dy,1.15);may(v,256+dx,748+dy,1.15,-1)
            for x,y in((512,512),(0,0)):hoa(v,x+dx,y+dy,62,20)
            for x,y in((512,0),(0,512)):hoa(v,x+dx,y+dy,44,50);
            for x,y in((512,256),(512,768),(0,256),(0,768)):v.dot(x+dx,y+dy,9);[v.dot(x+dx+u*22,y+dy+w*22,5) for u,w in((1,0),(-1,0),(0,1),(0,-1))]
    v.save('gam')
def soi():
    """vải dệt/khăn: hồi văn chạy dải"""
    W=1024;v=V(W,256);v.line([(-9,22),(W+9,22)],9);v.line([(-9,234),(W+9,234)],9)
    for i in range(-1,9):
        x=i*128;v.line([(x+14,196),(x+14,62),(x+104,62),(x+104,160),(x+50,160),(x+50,104),(x+74,104)],10);v.line([(x+14,196),(x+142,196)],10)
    v.save('hoivan')
def su():
    """hoạ tiết men lam: dây hoa quanh bát"""
    W=2048;v=V(W,512)
    for x in range(0,W,256):
        for dx in(-W,0,W):
            hoa(v,x+128+dx,256,82,-90,'dao')
            P=[(x+dx+i*4,256+88*math.sin(i/64*2*math.pi)) for i in range(65)];v.line(P,8)
            for s in(-1,1):
                la(v,x+dx+24,256+s*16,96,s*42);la(v,x+dx+236,256+s*18,84,180-s*40)
    for y in(18,494):v.line([(0,y),(W,y)],12)
    for y in(50,462):v.line([(0,y),(W,y)],5)
    v.save('menlam')
def ve():
    W,H=1000,1267
    v=V(W,H);cx,cy=500,430
    for i in range(48):
        a=math.radians(7.5*i)
        if i%2==0:v.poly([(cx+150*math.cos(a-.03),cy+150*math.sin(a-.03)),(cx+900*math.cos(a-.045),cy+900*math.sin(a-.045)),(cx+900*math.cos(a+.045),cy+900*math.sin(a+.045)),(cx+150*math.cos(a+.03),cy+150*math.sin(a+.03))],70)
    khungvien(v,52,52,948,1215,8,30)
    for x,y,f in((190,880,1),(810,880,-1)):may(v,x,y,.72,f)
    for x,y in((150,150),(850,150)):v.dot(x,y,70,0);hoa(v,x,y,56,-90)
    v.save('ve')
def cuon():
    """tranh cuốn/giấy điều: nền mây chìm"""
    v=V(800,1100)
    for r in range(8):
        for c in range(4):may(v,60+c*230+(115 if r%2 else 0),80+r*145,.72,1 if r%2 else -1)
    v.save('may')
def trong():
    """mặt trống đồng: chim Lạc, người múa đội lông chim, nhà sàn, vòng tiếp tuyến"""
    W=2400;v=V(W,W);c=W/2;U=c/3.0
    P=lambda r,a:(c+r*U*math.sin(math.radians(a)),c-r*U*math.cos(math.radians(a)))
    def dat(r,a,pts):  # đặt hình phẳng (x tiếp tuyến, y hướng ra) lên vành
        ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a));return [(c+(x*ca+(r+y)*sa)*U,c-(-x*sa+(r+y)*ca)*U) for x,y in pts]
    # vành ngoài: răng cưa
    for i in range(96):a=360/96*i;v.poly([P(2.72,a-1.5),P(2.72,a+1.5),P(2.60,a)])
    # chim Lạc mỏ dài, cánh xoè, lông đuôi tách sợi
    for i in range(12):
        a=30*i
        v.poly(dat(2.34,a,[(-.60,.02),(-.34,.075),(-.26,.10),(-.16,.05),(-.02,.075),(.16,.05),(.34,.03),(.34,-.03),(.12,-.075),(-.06,-.07),(-.2,-.01),(-.30,.025)]))
        v.poly(dat(2.34,a,[(-.10,.05),(-.02,.24),(.12,.215),(.20,.17),(.12,.05)]));v.poly(dat(2.34,a,[(-.06,-.05),(.04,-.215),(.16,-.18),(.21,-.13),(.12,-.05)]))
        for k in range(4):v.line(dat(2.34,a,[(-.03+.045*k,.06),(.02+.045*k,.20-.012*k)]),5,0);v.line(dat(2.34,a,[(.0+.045*k,-.06),(.055+.04*k,-.18+.01*k)]),5,0)
        for k in(-1,0,1):v.line(dat(2.34,a,[(.32,.012*k),(.58,.055*k)]),11)
        v.poly(dat(2.34,a,[(-.28,.09),(-.18,.10),(-.06,.17),(-.20,.13)]));x,y=dat(2.34,a,[(-.275,.062)])[0];v.dot(x,y,9,0);v.dot(x,y,4)
        x,y=dat(2.34,a+15,[(0,0)])[0];v.ring(x,y,30,8);v.dot(x,y,9)
    # người múa xen nhà sàn
    for i in range(16):
        a=22.5*i;D=lambda p,w=13:v.line(dat(1.76,a,p),w)
        if i%4==0:
            v.poly(dat(1.70,a,[(-.30,.13),(-.24,.10),(.24,.10),(.30,.13),(.20,.30),(0,.22),(-.20,.30)]));v.poly(dat(1.70,a,[(-.17,-.07),(.17,-.07),(.19,.10),(-.19,.10)]));v.poly(dat(1.70,a,[(-.05,-.05),(.05,-.05),(.05,.07),(-.05,.07)]),0)
            for x in(-.14,0,.14):v.line(dat(1.70,a,[(x,-.20),(x,-.07)]),12)
            v.line(dat(1.70,a,[(-.20,-.20),(.20,-.20)]),9)
        else:
            x,y=dat(1.76,a,[(0,.09)])[0];v.dot(x,y,17)
            for k in range(4):D([(0,.10),(-.06-.045*k,.26-.03*k)],8)
            v.poly(dat(1.76,a,[(-.045,.06),(.045,.06),(.07,-.09),(-.07,-.09)]));D([(.04,.04),(.13,.0),(.16,.10)]);D([(-.04,.04),(-.13,-.02),(-.10,-.10)]);D([(.04,-.08),(.09,-.17),(.06,-.25)]);D([(-.04,-.08),(-.05,-.18),(-.11,-.25)]);D([(.165,-.10),(.165,.24)],7)
    # vòng tròn chấm giữa nối tiếp tuyến
    N=28
    for i in range(N):
        a=360/N*i;x,y=P(1.22,a);v.ring(x,y,36,8);v.dot(x,y,11);x1,y1=P(1.22+.09,a+1.6);x2,y2=P(1.22-.09,a+360/N-1.6);v.line([(x1,y1),(x2,y2)],7)
    for r in(2.05,1.52,1.40,1.05):v.ring(c,c,r*U,7)
    for i in range(14):
        a=360/14*(i+.5)
        for k in(0,1,2):v.line([P(.60+.09*k,a-6+1.3*k),P(.50+.09*k,a),P(.60+.09*k,a+6-1.3*k)],8)
    v.save('trong')
def mobao(out):
    """hoa văn vàng nổi trong suốt cho bao ở màn mở quà: bao-hoa.webp (túi) và nap-hoa.webp (nắp), khung 300x400"""
    global CHUA
    import numpy as np
    from PIL import ImageFilter
    cu=CHUA;CHUA=lambda x,y,e=0:abs(x-450)<150+e and y>820 or (x-450)**2+(y-576)**2<(205+e)**2 or y<470
    def dat(v,n,w):
        m=v.i.resize((v.w,v.h),Image.LANCZOS);h=np.asarray(m.filter(ImageFilter.GaussianBlur(2.2))).astype(float)/255;gy,gx=np.gradient(h);L=np.clip(.5-(gx*.7+gy*1.0)*3.2,0,1)
        y,x=np.mgrid[0:v.h,0:v.w];b=(np.sin((x/v.w*1.1+y/v.h)*2*math.pi*1.15)+1)/2;c=np.stack([np.interp(b,[0,.5,1],k) for k in((226,250,255),(150,196,236),(38,84,158))],-1);c=c*(.62+.76*L[...,None])
        a=np.asarray(m).astype(float);sh=np.asarray(m.filter(ImageFilter.GaussianBlur(3)).transform(m.size,Image.AFFINE,(1,0,-1,0,1,-4))).astype(float)*.42;A=a+(255-a)/255*sh;rgb=np.where(A[...,None]>0,(c*(a/255)[...,None]+np.array([50,0,6])*((255-a)/255*sh/255)[...,None])/np.maximum(A[...,None]/255,1e-3),0)
        i=Image.fromarray(np.dstack([rgb,A]).clip(0,255).astype('uint8'),'RGBA').resize((w,round(w*v.h/v.w)),Image.LANCZOS);i.save(f'{out}/{n}.webp',quality=58,method=6,alpha_quality=50);print(n,os.path.getsize(f'{out}/{n}.webp')//1024,'KB')
    v=V(900,1200);canhhoa(v,120,1120,-84,620,4,'mai',62,22);canhhoa(v,780,1120,-96,620,7,'mai',62,22);may(v,262,1090,1.05);may(v,640,1094,1.05,-1);v.d.rectangle([0,0,50*S,1200*S],fill=0);v.d.rectangle([850*S,0,900*S,1200*S],fill=0)
    k=[(36,300),(36,1120),(72,1120),(72,1160),(828,1160),(828,1120),(864,1120),(864,300)];v.line(k,7);v.line([(50,330),(50,1106),(86,1106),(86,1146),(814,1146),(814,1106),(850,1106),(850,330)],3)
    CHUA=cu;dat(v,'bao-hoa',640)
    v=V(900,1200);hoa(v,450,150,72,-90)
    for s in(-1,1):la(v,450+s*86,150,104,90-s*90);nu(v,450+s*226,142,12,90-s*90);may(v,450+s*232,226,.86,-s)
    may(v,450,342,.72);v.line([(60,44),(840,44)],6);v.line([(84,58),(816,58)],3);dat(v,'nap-hoa',640)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for f in(bao,gam,soi,su,ve,cuon,trong):f()
    if len(sys.argv)>2:mobao(sys.argv[2])
