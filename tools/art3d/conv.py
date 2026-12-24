# PNG dựng từ Blender -> webp cắt gọn trong art/3d.
# Hình lớn có thêm cỡ -vua, -lon để trang chọn theo màn hình (srcset). sharp_yuv giữ mép đỏ/vàng không bị lem màu.
from PIL import Image,ImageFilter
import numpy as np
import glob,os
A='/tmp/w/b3/a/';O='/home/user/Lixi_mayman/art/3d/';os.makedirs(O,exist_ok=True)
def box(i,t=10):return i.split()[-1].point(lambda v:255 if v>t else 0).getbbox()
def save(i,n,q=80):i.save(O+n+'.webp',quality=q,method=6,alpha_quality=80,use_sharp_yuv=True);print(n,i.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def fit(i,w,net=45):
    i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
    if i.mode!='RGBA':return i
    a=i.getchannel('A');i=i.convert('RGB').filter(ImageFilter.UnsharpMask(.8,net,2));i.putalpha(a);return i
def L(n):return Image.open(A+n+'.png').convert('RGBA')
have=lambda n:os.path.exists(A+n+'.png') and os.path.getmtime(A+n+'.png')>float(os.environ.get('SAU','0'))
def mo(i,a,b=1.0):  # mờ dần xuống đáy, nướng sẵn vào ảnh để khỏi cần mask
    i=i.convert('RGBA');h=i.height;m=np.clip(1-(np.arange(h)/h-a)/(b-a),0,1)[:,None]
    i.putalpha(Image.fromarray((np.asarray(i.getchannel('A'))*m).astype('uint8')));return i
if have('nen'):
    n=L('nen');save(mo(fit(n.convert('RGB'),1600),.82),'nen',68);save(mo(fit(n.convert('RGB'),2400),.82),'nen-lon',66)
    h=n.height;w=round(h*.62);x=round((n.width-w)*.72);save(mo(fit(n.convert('RGB').crop((x,0,x+w,h)),900),.88),'nen-doc',68)
    save(mo(fit(L('may'),2100,0),.5),'may',62)
if have('trong'):
    t=L('trong').crop(box(L('trong')));[save(fit(t,s),'trong'+k,q) for s,k,q in((720,'',60),(1200,'-lon',58))]
for g,ws,q in((('de-cool','de-vui'),(740,1000,1400),73),(tuple('dau-'+m for m in('cool','vui','soc','nghi','thuong','buon')),(380,),76),(('canh-mai',),(640,960),76),(('canh-dao',),(640,960),76),(('den',),(220,),78),(('chu',),(1200,),76),(('kim',),(200,),78),(('num',),(300,),78),(('khung',),(1000,),76),(('bao-0','bao-1','bao-2','bao-3'),(380,),78),(('ve-0','ve-1','ve-2'),(400,),78)):
    g=[n for n in g if have(n)]
    if not g:continue
    bs=[box(L(n)) for n in g];b=(min(x[0] for x in bs),min(x[1] for x in bs),max(x[2] for x in bs),max(x[3] for x in bs))
    for n in g:
        for w,k in zip(ws,('','-lon') if len(ws)==2 else ('','-vua','-lon')):save(fit(L(n).crop(b),w),n+k,q)
for p in sorted(glob.glob(A+'i-*.png')):
    n=os.path.basename(p)[:-4]
    if not have(n):continue
    i=L(n);i=i.crop(box(i));s=max(i.size);q=Image.new('RGBA',(s,s));q.paste(i,((s-i.width)//2,(s-i.height)//2));save(fit(q,360),n,68)
    if n in('i-wheel','i-boc','i-cao'):save(fit(q,540),n+'-lon',70)
print(sum(os.path.getsize(f) for f in glob.glob(O+'*'))//1024,'KB tổng')
