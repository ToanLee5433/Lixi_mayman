# Chu thu phap (quoc ngu) cho cau doi, hoanh phi
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
import os,random
R='/home/user/Lixi_mayman/art/fonts/'
def ttf(n):
    p=f'/tmp/bl/{n}.ttf'
    if not os.path.exists(p):
        f=TTFont(R+n+'.woff2'); f.flavor=None; f.save(p)
    return p
def pair(base,size): return [(ImageFont.truetype(ttf(base%s),size),set(TTFont(ttf(base%s)).getBestCmap())) for s in('vietnamese','latin')]
def word(w,size,base='charm-%s-700-normal'):
    F=pair(base,size); im=Image.new('L',(size*12,size*2),0); d=ImageDraw.Draw(im); x=size*.6
    for ch in w:
        f=next((f for f,c in F if ord(ch) in c),F[1][0]); d.text((x,size*.3),ch,font=f,fill=255); x+=f.getlength(ch)
    return im.crop(im.getbbox())
def scroll(path,words,W=300,H=1500,bg=(150,14,12),fg=(248,190,70)):
    im=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(im)
    d.rectangle((14,14,W-15,H-15),outline=fg,width=5); d.rectangle((25,25,W-26,H-26),outline=fg,width=2)
    n=len(words); st=(H-90)/n
    for i,w in enumerate(words):
        g=word(w,150); k=min((W-80)/g.width,st*.72/g.height); g=g.resize((int(g.width*k),int(g.height*k)))
        im.paste(fg,((W-g.width)//2,int(45+st*(i+.5)-g.height/2)),g)
    im.save(path)
def wide(path,t,W=1400,H=360,bg=(60,16,8),fg=(250,195,80)):
    im=Image.new('RGB',(W,H),bg); d=ImageDraw.Draw(im); d.rectangle((14,14,W-15,H-15),outline=fg,width=8); d.rectangle((32,32,W-33,H-33),outline=fg,width=3)
    g=word(t,220); k=min((H-120)/g.height,(W-160)/g.width); g=g.resize((int(g.width*k),int(g.height*k))); im.paste(fg,((W-g.width)//2,(H-g.height)//2),g)
    im.save(path)
scroll('/tmp/bl/cd1.png','Ngày Xuân Hạnh Phúc Bình An Đến'.split()); scroll('/tmp/bl/cd2.png','Năm Mới Vinh Hoa Phú Quý Về'.split())
wide('/tmp/bl/hp1.png','Phúc Mãn Đường'); wide('/tmp/bl/hp2.png','Xuân Đoàn Viên',bg=(150,14,12))
im=Image.new('RGB',(700,700),(178,20,14)); g=word('Phúc',330); k=520/g.width; g=g.resize((520,int(g.height*k))); im.paste((250,195,80),(90,(700-g.height)//2),g); im.save('/tmp/bl/phuc.png')
# gach bong
T=512; t=Image.new('RGB',(T,T),(226,204,164)); d=ImageDraw.Draw(t)
for cx in(0,T):
    for cy in(0,T): d.ellipse((cx-190,cy-190,cx+190,cy+190),fill=(150,48,34)); d.ellipse((cx-130,cy-130,cx+130,cy+130),fill=(226,204,164)); d.ellipse((cx-70,cy-70,cx+70,cy+70),fill=(40,92,80))
import math
for a in range(8):
    x=T/2+math.cos(a*math.pi/4)*95; y=T/2+math.sin(a*math.pi/4)*95; d.ellipse((x-44,y-44,x+44,y+44),fill=(40,92,80) if a%2 else (196,120,44))
d.ellipse((T/2-52,T/2-52,T/2+52,T/2+52),fill=(150,48,34)); d.rectangle((0,0,T-1,T-1),outline=(120,96,70),width=4); t.save('/tmp/bl/tile.png')
