import sys,time;sys.path.insert(0,'/tmp/w/b3')
from lib import *
F='/tmp/w/b3/f.ttf'
def L_de(mood='cool'):
    s=reset();m=M();studio(1);goat(m,font=F,mood=mood);pile(m,46,1.75,.7,.42,3,F,cx=0,cy=-.75,z=-.42,lix=5)
    area((0,-3,-.2),(0,0,1),3,60,'#ffb347');cam((0,-13,1.9),(.14,0,1.36),104);render(f'/tmp/w/b3/a/de-{mood}.png',1600,1600,72)
def L_dau(mood):
    s=reset();m=M();studio(1);goat(m,font=F,mood=mood);
    for o in list(bpy.data.objects):pass
    cam((0,-13,2.25),(0,0,2.13),62);s.render.resolution_x=560
    h=[o for o in bpy.data.objects if o.type=='EMPTY' and abs(o.location.z-1.98)<.001][0]
    def under(o):
        while o:
            if o==h:return True
            o=o.parent
        return False
    for o in bpy.data.objects:
        if o.type in('MESH','CURVE') and not under(o):o.hide_render=True
        if o.type=='EMPTY' and o.instance_type=='COLLECTION' and not under(o):o.hide_render=True
    bpy.context.scene.camera.data.lens=100;render(f'/tmp/w/b3/a/dau-{mood}.png',560,560,56)
def L_trong():
    s=reset();m=M();studio(1.35);m['vt']=vang('vt',[(0,'#d98a1c'),(.12,'#fff0b0'),(.25,'#e39a24'),(.42,'#ffd667'),(.5,'#c9770f'),(.62,'#fff0b0'),(.75,'#e08f1e'),(.9,'#ffd667'),(1,'#d98a1c')],'quat');drum(m,g='vt');cam((0,-20,0),(0,0,0),50,ortho=6.3);render('/tmp/w/b3/a/trong.png',1500,1500,48)
def L_nen():
    s=reset();m=M();world('#5a0a10','#240206',.8);box((0,6,3),(60,.2,34),mat('wall','#a00a15',.5,bump=(1.2,.12)));box((0,0,-.55),(60,14,.2),mat('floor','#86070f',.16,coat=.7))
    area((-5,-8,8),(1,0,1.5),4,800,'#fff4e4');area((3.2,4,2.6),(3.2,6,2.6),3.4,900,'#ff9a3a');area((-6,3,9),(-6,6,3),3,500,'#ff4a2a');area((3,4.4,.3),(3,0,-.5),4,260,'#ffb04a')
    cam((0,-15.5,2.6),(0,0,2.35),45);render('/tmp/w/b3/a/nen.png',1920,1080,60,False)
def L_canh(k):
    s=reset();m=M();studio(1)
    if k=='mai':branch(m,None,(-3.3,0,.9),(0,14,0),1,8,'mai',4.6,46,.3)
    else:branch(m,None,(-3.3,0,.9),(0,14,0),1,8,'petal',4.6,58,.33)
    cam((0,-16,0),(0,0,0),50,ortho=8);render(f'/tmp/w/b3/a/canh-{k}.png',1000,1000,48)
def L_den():
    s=reset();m=M();studio(.8);m['paper']=mat('pp','#d8101a',.35,emit=.42,emitcol='#ff2410');lantern(m,None,(0,0,.1),1);cam((0,-16,0),(0,0,-.05),50,ortho=4.6);render('/tmp/w/b3/a/den.png',560,560,40)
def L_chu():
    # mặt chữ vàng tươi có dải sáng gắt, viền đỏ thẫm nhám để mép chữ tách hẳn khỏi nền
    s=reset();m=M();studio(.8);TG=vang('tg',[(.24,'#f08a00'),(.36,'#ffae12'),(.47,'#ffc414'),(.485,'#fff2a0'),(.56,'#ffe04a'),(.66,'#ffd020'),(.72,'#fff0a0')],metal=.25,rough=.3,emit=.42);SD=mat('sd','#4a0009',.7,coat=0);SE=mat('se','#c30d18',.3,coat=.6)
    t='LÌ XÌ ĐÊ!'
    text(t,F,2,.16,.05,SD,None,(0,.16,0),(90,0,0),spacing=1.1,offset=.085);text(t,F,2,.2,.06,SE,None,(0,.02,0),(90,0,0),spacing=1.1,offset=.03);text(t,F,2,.2,.045,TG,None,(0,-.14,0),(90,0,0),spacing=1.1,offset=-.012);area((0,-7,7),(0,0,0),10,420,'#fff0c0')
    cam((0,-20,1.8),(0,0,0),50,ortho=7.9);render('/tmp/w/b3/a/chu.png',2000,826,64)
def L_bao():
    for i,c in enumerate(('#d3121b','#ff6f95','#1c4fae','#f08a12')):
        s=reset();m=M();studio(.95);b=m['red'] if i==0 else mat('bao%d'%i,c,.34,coat=.6);e=empty((0,0,0));lixi(m,e,col=b,sign=' ',font=F);cam((0,-12,.0),(0,0,0),50,ortho=1.72);render(f'/tmp/w/b3/a/bao-{i}.png',420,420,36)
def L_khung():
    s=reset();m=M();studio(1.2);m['gold']=vang('vk',[(0,'#d98a1c'),(.12,'#fff0b0'),(.25,'#e39a24'),(.42,'#ffd667'),(.5,'#c9770f'),(.62,'#fff0b0'),(.75,'#e08f1e'),(.9,'#ffd667'),(1,'#d98a1c')],'quat');torus((0,0,0),1,.085,m['gold'],None,rot=(90,0,0));torus((0,-.03,0),.915,.018,m['goldr'],None,rot=(90,0,0));torus((0,.02,0),1.07,.05,m['red'],None,rot=(90,0,0))
    for i in range(24):
        a=R(15*i);cyl((math.sin(a),-.07,math.cos(a)),.04,.03,m['deep'],None,rot=(90,0,0),bev=.008,verts=24);ball((math.sin(a),-.085,math.cos(a)),.03,mat('bulb','#fff6d8',.3,emit=3.5,emitcol='#ffe2a0'),None,seg=16)
    cam((0,-12,0),(0,0,0),50,ortho=2.3);render('/tmp/w/b3/a/khung.png',1000,1000,40)
def L_kim():
    s=reset();m=M();studio(1.2);m['gold']=vang('vk',[(0,'#d98a1c'),(.12,'#fff0b0'),(.25,'#e39a24'),(.42,'#ffd667'),(.5,'#c9770f'),(.62,'#fff0b0'),(.75,'#e08f1e'),(.9,'#ffd667'),(1,'#d98a1c')],'quat');flat([(-.5,.62),(-.3,.86),(.3,.86),(.5,.62),(.44,.25),(0,-.8),(-.44,.25)],.25,m['gold'],None,bev=.09);flat([(-.3,.5),(-.18,.62),(.18,.62),(.3,.5),(.24,.22),(0,-.42),(-.24,.22)],.1,m['red'],None,loc=(0,-.24,0),bev=.04);flower(m,None,(0,-.36,.34),r=.2,kind='mai');cam((0,-12,0),(0,0,.03),50,ortho=2.1);render('/tmp/w/b3/a/kim.png',300,300,40)
def L_num():
    s=reset();m=M();studio(1.2);m['gold']=vang('vk',[(0,'#d98a1c'),(.12,'#fff0b0'),(.25,'#e39a24'),(.42,'#ffd667'),(.5,'#c9770f'),(.62,'#fff0b0'),(.75,'#e08f1e'),(.9,'#ffd667'),(1,'#d98a1c')],'quat');cyl((0,0,0),1,.3,m['gold'],None,rot=(90,0,0),bev=.1,verts=96);cyl((0,-.14,0),.84,.12,m['red'],None,rot=(90,0,0),bev=.04,verts=96);cam((0,-12,0),(0,0,0),50,ortho=2.1);render('/tmp/w/b3/a/num.png',420,420,36)
def L_ve():
    for i,c in enumerate(('#ffc12a','#ff86a8','#22a06b')):
        s=reset();m=M();studio(1);e=empty((0,0,0));p=[]
        flat(rrect(1.5,1.9,.12),.08,mat('v%d'%i,c,.35,coat=.5),e,bev=.03);tube([(x,-.075,z) for x,z in rrect(1.34,1.74,.08,4)],.012,m['deep'],e,cyclic=True)
        flat(rrect(1.12,.38,.07),.04,mat('sil','#d6d9e2',.22,.9),e,loc=(0,-.06,-.62),bev=.012)
        cam((0,-12,0),(0,0,0),50,ortho=2.05);render(f'/tmp/w/b3/a/ve-{i}.png',420,420,30)
for a in sys.argv[1:]:
    t=time.time();f,_,x=a.partition(':');globals()['L_'+f](*([x] if x else []));print('DONE',a,round(time.time()-t,1),flush=True)
