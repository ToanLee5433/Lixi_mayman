import sys,time;sys.path.insert(0,'/tmp/art3d')
from de import *
Z=float(__import__('os').environ.get('Z','1'));Q=int(__import__('os').environ.get('Q','64'))
def sang():studio(.92);area((0,-3,-.2),(0,0,1),3,45,'#ffb347')
def L_de(mood='cool'):
    s=reset();m=M2();sang();de(m,mood=mood);dong(m,64,1.85,.7,.40,3,-.8,-.42)
    for x,y,z,rx,ry,rz,k,i in((-1.62,-1.15,-.12,-8,-9,14,.52,0),(.40,-1.55,-.10,-12,24,-6,.56,0),(.98,-1.42,-.02,-8,-6,-8,.56,3),(1.38,-1.05,.02,-6,8,-14,.5,4),(-.86,-1.5,-.30,-60,-20,20,.42,1)):baolixi(m,None,(x,y,z),(rx,ry,rz),k,i=i)
    for x,y,z,rz,k in((-.38,-1.62,-.33,18,.62),(1.78,-1.3,-.34,-16,.52)):nen_vang(m,None,(x,y,z),(8,0,rz),k)
    for x,y,z,r,k in((-1.18,-1.55,-.36,.17,'mai'),(.02,-1.75,-.45,.14,'dao'),(1.46,-1.6,-.42,.16,'mai')):bong(m,None,(x,y,z),(-25,20,0),r,k)
    cam((0,-13,1.9),(.14,0,1.33),101);render(f'/tmp/art3d/a/de-{mood}.png',int(1600*Z),int(1600*Z),Q)
def L_dau(mood):
    s=reset();m=M2();sang();de(m,mood=mood,body_on=False)
    cam((0,-13,2.25),(0,0,2.10),150);render(f'/tmp/art3d/a/dau-{mood}.png',int(760*Z),int(760*Z),Q)
if __name__=='__main__':
    for a in sys.argv[1:]:
        t=time.time();f,_,x=a.partition(':');globals()['L_'+f](*([x] if x else []));print('DONE',a,round(time.time()-t,1),flush=True)
