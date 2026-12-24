# PNG dựng từ Blender -> webp cắt gọn trong art/3d
from PIL import Image,ImageFilter
import glob,os,sys
A='/tmp/w/b3/a/';O='/home/user/Lixi_mayman/art/3d/';os.makedirs(O,exist_ok=True)
def box(i,t=10):return i.split()[-1].point(lambda v:255 if v>t else 0).getbbox()
def save(i,n,q=84):i.save(O+n+'.webp',quality=q,method=6,alpha_quality=80);print(n,i.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def fit(i,w):return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
def L(n):return Image.open(A+n+'.png').convert('RGBA')
have=lambda n:os.path.exists(A+n+'.png') and os.path.getmtime(A+n+'.png')>float(os.environ.get('SAU','0'))
if have('nen'):save(fit(L('nen').convert('RGB'),1600),'nen',70);save(fit(L('may'),1440),'may',66)
if have('trong'):save(L('trong').crop(box(L('trong'))).resize((720,720),Image.LANCZOS),'trong',62)
for g,w in((('de-cool','de-vui'),740),(tuple('dau-'+m for m in('cool','vui','soc','nghi','thuong','buon')),300),(('canh-mai',),640),(('canh-dao',),640),(('den',),200),(('chu',),1080),(('kim',),180),(('num',),240),(('khung',),760),(('bao-0','bao-1','bao-2','bao-3'),360),(('ve-0','ve-1','ve-2'),400)):
    g=[n for n in g if have(n)]
    if not g:continue
    bs=[box(L(n)) for n in g];b=(min(x[0] for x in bs),min(x[1] for x in bs),max(x[2] for x in bs),max(x[3] for x in bs))
    for n in g:save(fit(L(n).crop(b),w),n,74)
for p in sorted(glob.glob(A+'i-*.png')):
    n=os.path.basename(p)[:-4]
    if not have(n):continue
    i=L(n);i=i.crop(box(i));s=max(i.size);q=Image.new('RGBA',(s,s));q.paste(i,((s-i.width)//2,(s-i.height)//2));save(q.resize((300,300),Image.LANCZOS),n,72)
print(sum(os.path.getsize(f) for f in glob.glob(O+'*'))//1024,'KB tổng')
