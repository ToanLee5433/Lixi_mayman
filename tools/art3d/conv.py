# PNG dựng từ Blender -> webp cắt gọn trong art/3d (bản hình chi tiết).  python conv.py <thư mục png> <art/3d> [tên...]
# Cắt theo cùng khung giữa các hình đi cặp, giữ tỉ lệ khung cũ. Cỡ nhỏ nhất vừa đủ nét, sharp_yuv giữ mép đỏ vàng.
from PIL import Image,ImageFilter
import numpy as np,glob,os,sys
A,O=sys.argv[1].rstrip('/')+'/',sys.argv[2].rstrip('/')+'/';chon=sys.argv[3:]
def bb(i,t=10):return i.getchannel('A').point(lambda v:255 if v>t else 0).getbbox()
def save(i,n,q=70,aq=70):i.save(O+n+'.webp',quality=q,method=6,alpha_quality=aq,use_sharp_yuv=True);print(n,i.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def fit(i,w,net=40):
    i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    if i.mode!='RGBA':return i
    a=i.getchannel('A');i=i.convert('RGB').filter(ImageFilter.UnsharpMask(.7,net,2));i.putalpha(a)
    z=np.asarray(i).copy();z[z[...,3]<3]=0;return Image.fromarray(z)   # vùng trong suốt về 0 cho tệp nhẹ
def L(n):
    i=Image.open(A+n+'.png').convert('RGBA');return i.transpose(Image.FLIP_LEFT_RIGHT) if n=='canh-dao' else i   # cành đào treo góc phải
co=lambda n:os.path.exists(A+n+'.png') and (not chon or n in chon)
def mo(i,a,b=1.0):
    i=i.convert('RGBA');h=i.height;m=np.clip(1-(np.arange(h)/h-a)/(b-a),0,1)[:,None];i.putalpha(Image.fromarray((np.asarray(i.getchannel('A'))*m).astype('uint8')));return i
if co('nen'):
    n=L('nen').convert('RGB');save(mo(fit(n,1600),.82),'nen',64);save(mo(fit(n,2400),.82),'nen-lon',60);h=n.height;w=round(h*.62);x=round((n.width-w)*.72);save(mo(fit(n.crop((x,0,x+w,h)),900),.88),'nen-doc',64);save(mo(fit(L('may'),2100,0),.5),'may',46,55)
if co('trong'):
    t=L('trong');t=t.crop(bb(t));save(fit(t,720),'trong',46);save(fit(t,1200),'trong-lon',46)
D=('cool','vui','soc','nghi','thuong','buon')
for g,ws,q in((('de-cool','de-vui'),(740,1000,1400),62),(tuple('dau-'+m for m in D),(380,),70),(('canh-mai',),(640,960),68),(('canh-dao',),(640,960),68),(('den',),(220,),72),(('kim',),(200,),74),(('num',),(300,),74),(('khung',),(1000,),68),(('bao-0','bao-1','bao-2','bao-3'),(400,),70),(('ve-0','ve-1','ve-2'),(400,),68)):
    g=[n for n in g if co(n)]
    if not g:continue
    b=[bb(L(n)) for n in g];b=(min(x[0] for x in b),min(x[1] for x in b),max(x[2] for x in b),max(x[3] for x in b))
    for n in g:
        for w,k in zip(ws,('','-lon') if len(ws)==2 else ('','-vua','-lon')):save(fit(L(n).crop(b),w),n+k,q)
for n in('cay-mai','cay-dao'):
    if co(n):save(fit(L(n),900),n,62)
    if n=='cay-mai' and co(n):save(fit(L(n),360),'i-cay',60,60)
for p in sorted(glob.glob(A+'i-*.png')):
    n=os.path.basename(p)[:-4]
    if not co(n):continue
    i=L(n);i=i.crop(bb(i));s=max(i.size);q=Image.new('RGBA',(s,s));q.paste(i,((s-i.width)//2,(s-i.height)//2));save(fit(q,360),n,56,60)
    if n in('i-wheel','i-boc','i-cao'):save(fit(q,540),n+'-lon',58,60)
