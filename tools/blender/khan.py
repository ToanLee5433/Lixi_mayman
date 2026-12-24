import sys; sys.path.insert(0,'/tmp/bl')
from costume import *
# phu kien doi dau: tam = giua tran, be rong dau = 2 don vi (x -1..1)
def head(): 
    v,f=nets(lambda p:(np.sqrt((p[...,0]/1.0)**2+((p[...,1]-.1)/1.15)**2+((p[...,2]+.35)/1.45)**2)-1),(-1.3,-1.4,-2),(1.3,1.6,1.4),.06); o=mesh('h',v,f); o.is_holdout=True; return o
which=sys.argv[1]; col=sys.argv[2]; 
mt=cloth_mat('k',col,.5,.5); g=simple('g','#f0b53a',.25,1)
h=head()
if which=='dong':   # khan dong: cac lop khan quan cheo
    for i in range(6):
        z=.12+i*.13; r=1.04+.05*math.sin(i*.6)+i*.012
        for s in((1,-1) if i<6 else (1,)):
            pts=[]
            for k in range(40):
                a=math.tau*k/40; pts.append((r*math.cos(a),.1+r*1.13*math.sin(a),z+(.10*s*math.cos(a) if math.sin(a)<0 else 0)+.16*max(0,math.sin(a))-.10*max(0,-math.sin(a))+.05))
            o=tube('v',pts+[pts[0]],.095,mt,16); act(o); bpy.ops.object.convert(target='MESH'); rest(o)
    dk=simple('long','#140c0a',.9); o=ball((0,.12,.62),1,dk,(1.0,1.1,.42))
else:   # man: vanh khan tron xoe
    for i in range(9):
        r=1.03+i*.1; pts=[]
        for k in range(41):
            a=math.pi*(.015+.97*k/40); pts.append((r*math.cos(a),-.25+.1*i/9+.35*max(0,-math.sin(a)),-.12+r*1.0*math.sin(a)*1.02+.0))
        o=tube('v',pts,.075,mt if i%4!=3 else g,16); act(o); bpy.ops.object.convert(target='MESH'); rest(o)
lights()
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera=cam; cam.location=(0,-40,.5); cam.rotation_euler=(math.pi/2,0,0); cam.data.sensor_fit='HORIZONTAL'; cam.data.sensor_width=24; cam.data.lens=24*40/4.4
S.render.resolution_x=528; S.render.resolution_y=432
render(f'/tmp/bl/out/{sys.argv[3]}.png',24)
