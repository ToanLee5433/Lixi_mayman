import json,os
from PIL import Image
O='/tmp/bl/out/'; D='/home/user/Lixi_mayman/art/anh/'; os.makedirs(D+'nho',exist_ok=True)
def sv(im,n,q=84): im.save(D+n+'.webp',quality=q,method=6,alpha_quality=90)
names=list(json.load(open('/tmp/bl/costumes.json')))
SK=Image.open(O+'de.png')
for n in names:
    f=Image.open(O+n+'.png'); sv(f,n); sv(Image.open(O+n+'_back.png'),n+'-sau')
    k=f.width/720
    h=O+n+'_hand.png'
    if os.path.exists(h):
        hi=Image.open(h)
        if hi.size!=f.size: print('lech co',n); hi=hi.resize(f.size)
        sv(hi,n+'-tay')
    t=Image.open(O+n+'_back.png').convert('RGBA'); t.alpha_composite(f); kid=n[:3] in('gai','tra'); w=int((440 if kid else 560)*k); x=(f.width-w)//2; t.crop((x,int(-10*k),x+w,int(-10*k)+w)).resize((176,176),Image.LANCZOS).save(D+'nho/'+n+'.webp',quality=80,method=6)
for n in('phong','studio','pho','vuon','san','cho','phaohoa'):
    p='/tmp/bl/fin/s_'+n+'.png'
    if not os.path.exists(p) or (n in open('/tmp/bl/fin.log').read().split())==False: p='/tmp/bl/s_'+n+'.png'; print('tam',n)
    im=Image.open(p).convert('RGB').resize((1080,1350),Image.LANCZOS); im.save(D+'canh-'+n+'.webp',quality=84,method=6); im.resize((200,250),Image.LANCZOS).save(D+'nho/canh-'+n+'.webp',quality=80,method=6)
sv(Image.open('/tmp/bl/fin/s_truoc.png'),'canh-truoc'); sv(SK,'de')
for n in os.listdir(O):
    if n.startswith(('man-','dong-')): sv(Image.open(O+n),n[:-4])
