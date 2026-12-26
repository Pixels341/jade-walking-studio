"""The race track: gantry, garages, grandstand with people, barriers, boards and lights."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
W_='#e9e9e4'; DK='#23262b'; GALV='#9aa0a4'; PINK='#d8447f'; NAVY='#1e2a4a'; ST='#5c6166'
def truss(k,a,b,w,h,n,col=GALV,r=.035):
    """a square lattice beam from a to b along x or y"""
    a,b=V(*a),V(*b); d=(b-a)/n; up=V(0,1,0) if abs(d[0])>abs(d[1]) else V(1,0,0); c=[up*h/2*i+V(0,0,1)*w/2*j for i,j in ((1,1),(1,-1),(-1,-1),(-1,1))]
    for q in c: k.tube([a+q,b+q],r,'metal',col,10)
    for i in range(n):
        p=a+d*i; e=a+d*(i+1)
        for j in range(4):
            u,v=c[j],c[(j+1)%4]; k.tube([p+u,e+v] if (i+j)%2 else [p+v,e+u],r*.55,'metal',col,6,mid=j%2==1); k.tube([p+u,p+v],r*.6,'metal',col,6,near=True)
def gantry(k):
    L=8.6
    for x in (-L,L):
        k.box(1.5,.5,1.5,x,-.1,0,'concrete','#b9b6ae',.03); truss(k,(x,.4,0),(x,6.1,0),.8,.8,6); [k.turn([(.04,0),(.04,.05)],x+i*.55,.4,j*.55,'metal',GALV,8,near=True) for i in (-1,1) for j in (-1,1)]
    truss(k,(-L,6.5,0),(L,6.5,0),.8,.8,17); k.box(12.6,1.25,.10,0,6.05,.52,'gloss',NAVY,.02); k.plate('JADE RACEWAY',10.4,1.02,0,6.68,.575); k.box(12.6,1.25,.10,0,6.05,-.52,'gloss',NAVY,.02); k.plate('SEE YOU NEXT LAP',10.4,1.02,0,6.68,-.575,PI)
    # housing of the five start lights; the lights themselves belong to the app
    k.box(4.6,1.30,.34,0,4.55,-.36,'gloss','#141518',.04); [k.bar((x,5.8,-.36),(x,6.15,-.36),.07,.07,'metal',GALV) for x in (-1.9,1.9)]
    for i in range(5):
        for j in range(2): k.turn([(.205,0),(.215,.03),(.215,.13),(.195,.14),(.19,.03)],-1.72+i*.86,4.88+j*.60,-.53,'gloss','#1c1d20',22,rx=-PI/2,near=True)
    [k.box(.5,.16,.5,x,6.95,0,'metal',ST,.02) for x in (-6.4,-2.1,2.1,6.4)]
def garage(k):
    """one box of the pit building, 6 m wide; the doors look to +z"""
    w,d,h=6.,9.,4.1; sh=k.r.random()
    for x in (-w/2,w/2): k.box(.36,h,d,x,0,0,'plaster','#dcdad2',.02)
    k.wall(w,h,0,0,-d/2,'plaster','#d2d0c8',ry=PI); k.box(w,.30,d+1.6,0,h,.8,'concrete','#bdbab2',.02); k.quad((-w/2,.02,-d/2),(w/2,.02,-d/2),(w/2,.02,d/2+.4),(-w/2,.02,d/2+.4),'concrete','#8d8f90',n=(0,1,0))
    for x,c in ((-w/2+.2,'#c9c7c0'),(w/2-.2,'#c9c7c0')): k.quad((x,0,d/2),(x,0,-d/2),(x,h,-d/2),(x,h,d/2),'plaster',c,n=(1 if x<0 else -1,0,0),shade=(1,.35,.35,.9))
    k.quad((-w/2+.2,0,-d/2+.1),(w/2-.2,0,-d/2+.1),(w/2-.2,h,-d/2+.1),(-w/2+.2,h,-d/2+.1),'plaster','#b9b7b0',n=(0,0,1),shade=(.42,.42,.36,.36))
    # roller door, rolled up; number board
    k.box(5.3,.42,.34,0,3.42,d/2-.10,'metal','#c3c6c8',.03); [k.box(5.2,.075,.05,0,3.02+i*.08,d/2-.12,'metal','#cfd2d4',.01,near=True) for i in range(5)]; [k.box(.12,3.45,.16,x,0,d/2-.10,'metal',ST,.01) for x in (-2.68,2.68)]
    k.box(w,.62,.14,0,3.62,d/2+.10,'gloss',PINK if False else NAVY,.02)
    # tool chests, shelf, tyre stack, lamp
    for x in (-1.9,-.95,0): k.box(.86,.92,.55,x,0,-d/2+.45,'gloss',('#b3262e','#22252a','#b3262e')[int((x+1.9)/.95)],.02); [k.box(.76,.02,.02,x,.14+j*.15,-d/2+.735,'chrome','#d0d4d6',.004,near=True) for j in range(5)]
    k.box(2.9,.05,.60,-.95,.93,-d/2+.45,'wood','#8a6a48',.01); k.box(2.8,1.0,.04,-.95,1.35,-d/2+.16,'wood','#a98a62',.01); [k.box(.05,.30+.18*k.r.random(),.03,-2.1+i*.22,1.55,-d/2+.20,'chrome','#aeb3b7',.005,near=True) for i in range(11)]
    for i in range(4): tyre(k,1.9,.02+i*.25,-d/2+.75)
    for i in range(3): tyre(k,2.35,.02+i*.25,-d/2+1.6)
    k.box(3.4,.06,.22,0,h-.10,1.0,'metal',W_,.01); k.quad((-1.65,h-.105,.92),(1.65,h-.105,.92),(1.65,h-.105,1.08),(-1.65,h-.105,1.08),'glow','#fff4dd',n=(0,-1,0)); k.box(.04,.012,8.6,-w/2+.35,.02,0,'paint','#d6b23a',0,near=True); k.box(.04,.012,8.6,w/2-.35,.02,0,'paint','#d6b23a',0,near=True)
    # the floor above: glass front, balcony
    H=h+.30; k.box(w,.16,d-2.2,0,H+2.9,-1.1,'concrete','#c5c2ba',.02); k.wall(w,2.9,0,H,-d/2,'plaster','#d9d7cf',holes=[(-1.8,-.4,.9,2.3),(.4,1.8,.9,2.3)],ry=PI,deep=.12); [k.window(1.4,1.4,x,H+.9,-d/2-.01,PI,'#3a3e44',1,1,'none',False,'metal') for x in (-1.1,1.1)]
    z=d/2-2.3; [k.box(.10,2.9,.14,x,H,z,'metal',DK,.01) for x in (-w/2+.05,-w/4,0,w/4,w/2-.05)]; k.box(w,.10,.14,0,H,z,'metal',DK,.01); k.box(w,.10,.14,0,H+2.80,z,'metal',DK,.01); k.quad((-w/2,H+.1,z),(w/2,H+.1,z),(w/2,H+2.8,z),(-w/2,H+2.8,z),'glass'); k.quad((-w/2,H,z-2.4),(w/2,H,z-2.4),(w/2,H+2.9,z-2.4),(-w/2,H+2.9,z-2.4),'room','#a39a88'); k.quad((-w/2,H+.02,z),(w/2,H+.02,z),(w/2,H+.02,z-2.4),(-w/2,H+.02,z-2.4),'room','#6a5a48',n=(0,1,0))
    for x in (-1.6,.2,1.9): k.box(.6,.72,.6,x,H,z-1.2,'wood','#6e5236',.02); k.box(.44,.5,.44,x+.62,H,z-1.0,'cloth','#7a2f3a',.03)
    y=H; zz=d/2+1.5; [k.rod(.025,.025,1.05,x,y,zz,'metal',GALV,10) for x in np.linspace(-w/2+.02,w/2-.02,5)]; [k.tube([(-w/2,y+q,zz),(w/2,y+q,zz)],.022 if q>1 else .012,'metal',GALV,8) for q in (.28,.54,.80,1.05)]
def tyre(k,x,y,z,col='#19191b',r=.33,w=.24): k.turn([(r*.58,0),(r*.92,0),(r,.03),(r,w-.03),(r*.92,w),(r*.58,w),(r*.55,w*.5)],x,y,z,'rubber',col,22,cap=False)
def tower(k):
    """race control: a glass room on a slim building with the timing board"""
    w=7.; k.box(w,11.2,6.4,0,0,0,'plaster','#dedcd4',.03); [k.box(.10,11.0,.06,x,.1,3.23,'metal',DK,.01) for x in (-3.3,-1.1,1.1,3.3)]
    for i in range(3): k.window(1.7,1.7,-2.2,1.0+i*3.3,3.21,0,'#33373d',2,1,'curtain' if i==1 else 'none',False,'metal'); k.window(1.7,1.7,2.2,1.0+i*3.3,3.21,0,'#33373d',2,1,'none',False,'metal')
    k.box(1.4,8.2,.30,0,1.4,3.28,'gloss','#101216',.03); [k.plate(t,1.24,.62,0,8.9-i*.98,3.44) for i,t in enumerate(['LAP','1  20','2  7','3  41','4  88','5  12','6  3','7  55'])]
    k.box(8.4,.28,7.8,0,11.2,.3,'concrete','#b7b4ac',.03); y=11.48; k.box(7.6,.75,7.,0,y,.3,'metal',DK,.02)
    for ry,L,zz in ((0,7.6,3.8),(PI,7.6,-3.2),(PI/2,7.,3.8),(-PI/2,7.,3.8)):
        with k.at(0,0,.3 if ry in(PI/2,-PI/2) else 0,ry):
            Z=zz; k.quad((-L/2,y+.75,Z),(L/2,y+.75,Z),(L/2+.25,y+3.1,Z+.25),(-L/2-.25,y+3.1,Z+.25),'glass'); [k.bar((x,y+.75,Z),(x*1.06,y+3.1,Z+.25),.09,.09,'metal',DK) for x in np.linspace(-L/2,L/2,5)]
    k.box(6.8,.02,6.2,0,y+.76,.3,'room','#5a5048'); k.box(4.6,.75,.7,0,y+.76,2.7,'dark','#26282c',.02); [k.box(.62,.40,.04,-1.8+i*.72,y+1.62,2.8,'gloss','#0c1830',.01,rx=-.2) for i in range(6)]; k.box(9.,.30,8.4,0,y+3.1,.35,'metal','#dfe1e2',.04); k.rod(.05,.03,5.2,2.4,y+3.4,-1.5,'metal',GALV,10); [k.rod(.012,.012,1.6,-2.2+i*.5,y+3.4,-1.8,'metal',GALV,6,near=True) for i in range(4)]
def pitwall(k):
    k.shape([(-.30,0),(.30,0),(.24,.18),(.12,.34),(.10,1.05),(-.10,1.05),(-.12,.34),(-.24,.18)],4.0,mat='concrete',col='#c9c6bd',bev=.02,ry=PI/2); [k.box(1.0,.34,.012,-1.5+i,.50,.118 if False else .115,'paint',(PINK,W_)[i%2],0) for i in range(4)]; [k.box(1.0,.34,.012,-1.5+i,.50,-.115,'paint',(W_,PINK)[i%2],0) for i in range(4)]
    k.rod(.04,.04,2.4,-1.98,1.02,0,'metal',GALV,10); mesh(k,4.,2.3,1.08)
def mesh(k,w,h,y):
    k.tube([(-w/2,y+h,0),(w/2,y+h,0)],.022,'metal',GALV,8); k.tube([(-w/2,y+.02,0),(w/2,y+.02,0)],.014,'metal',GALV,6)
    if k.lod==0:
        n=int((w+h)/.22)
        for i in range(n):
            for s in (-1,1):
                a=-w/2-h+i*.22; x0,x1=max(-w/2,a),min(w/2,a+h); 
                if x1-x0<.05: continue
                P=[(s*x0,y+x0-a,0),(s*x1,y+x1-a,0)]; k.bar(P[0],P[1],.008,.008,'metal','#aab0b4',bev=0)
    else: [k.bar((-w/2+i*w/8,y,0),(-w/2+i*w/8,y+h,0),.012,.012,'metal','#aab0b4',bev=0) for i in range(1,8)]; [k.bar((-w/2,y+i*h/5,0),(w/2,y+i*h/5,0),.012,.012,'metal','#aab0b4',bev=0) for i in range(1,5)]
def fence(k): [k.rod(.045,.045,3.6,x,-.15,0,'metal',GALV,10) for x in (-1.98,)]; mesh(k,4.,3.2,.12); k.tube([(-1.98,3.3,0),(-1.98,3.75,.45)],.03,'metal',GALV,8); [k.tube([(-2,3.45+i*.13,.12+i*.15),(2,3.45+i*.13,.12+i*.15)],.008,'metal',GALV,5) for i in range(3)]
def stand(k):
    """grandstand, 10 m wide: eleven steps, seats, roof; people look to +z"""
    w=10.; n=11; dy,dz=.42,.85
    for i in range(n):
        y,z=1.2+i*dy,4.2-i*dz; k.box(w,.14,dz+.05,0,y-.14,z,'concrete','#b7b4ab',.01); k.box(w,dy,.06,0,y-.14-dy+.10,z+dz/2,'concrete','#a5a29a',.005,mid=True)
        if i: seats(k,w,y,z,(NAVY,PINK)[i%4==2])
    for x in (-4.6,0,4.6):
        k.bar((x,0,4.4),(x,1.1,4.4),.22,.22,'concrete','#a9a69d'); k.bar((x,.92,4.6),(x,1.0+n*dy-.35,4.6-n*dz),.20,.34,'metal',ST); k.bar((x,0,-4.6),(x,9.6,-5.0),.24,.24,'metal',ST); k.bar((x,0,-.4),(x,3.0,-.4),.20,.20,'metal',ST); k.bar((x,9.4,-5.0),(x,10.4,5.0),.18,.30,'metal',ST); k.bar((x,7.0,-4.9),(x,9.9,-.2),.12,.12,'metal',ST)
    for i in range(11): k.box(w/11 if False else w+.1,.05,.96,0,9.72+i*.098,-5.0+i*1.0,'metal','#e2e4e5',.01,rx=-.098,mid=i%2==1 if False else False)
    k.box(w,.62,.08,0,10.35,5.42,'gloss',NAVY,.02); k.box(w,1.0,.08,0,.30,4.72,'gloss',W_,.02); k.box(w,.10,.10,0,1.28,4.70,'metal',GALV,.01); [k.tube([(-w/2,1.55+q,4.62),(w/2,1.55+q,4.62)],.022,'metal',GALV,8) for q in (0,.42)]; [k.rod(.022,.022,.75,x,1.24,4.62,'metal',GALV,8) for x in np.linspace(-4.9,4.9,7)]
    k.wall(w,4.6,0,1.0+n*dy-.4,-5.05,'panel','#cfd2d4',ry=PI); k.wall(w,1.8,0,1.0+n*dy-.4,-4.98,'panel','#aeb3b8')
    for x in (-5,5): k.shape([(-4.6,0),(4.4,0),(4.4,1.05),(-4.6,1.0+n*dy-.3)],.06,x,0,0,'panel','#c3c7ca',.005,ry=-PI/2)
def seats(k,w,y,z,col):
    m=18
    for i in range(m):
        x=-w/2+(i+.5)*w/m
        if abs(x)<.45: continue
        k.box(.44,.05,.40,x,y+.40,z-.02,'gloss',col,.02,cut=0); k.box(.44,.36,.05,x,y+.44,z-.24,'gloss',col,.02,rx=-.15,mid=True); k.box(.06,.40,.06,x,y,z-.1,'metal',ST,0,near=True)
SKIN=['#c99a7c','#8a5a40','#e0b294','#6e4630','#d3a184','#b07a58']; HAIR=['#2a1d14','#15110e','#8a5a2c','#c9a45c','#3a2418','#7a3a1e']
def ball(k,r,x,y,z,mat,col,sq=1.,n=16,shade=None): t=np.linspace(-PI/2,PI/2,8 if k.lod==0 else 5); k.turn([(max(1e-5,r*math.cos(a)),r*sq*math.sin(a)) for a in t],x,y,z,mat,col,n,cap=False,vary=0)
def fan(k,i,up):
    sh=['#d8447f','#f1efe8','#2f5fb0','#e0a326','#2b2f36','#3f8f5a'][i]; sk=SKIN[i]; tr=['#2a3346','#3a3f48','#4a5a7a','#22252a','#6a5a48','#2a3346'][i]
    k.turn([(.135,0),(.165,.10),(.17,.26),(.19,.40),(.15,.50),(.07,.555),(.055,.60)],0,.44,-.02,'cloth',sh,14,rx=-.10,cap=False,vary=0)
    for s in (-1,1):
        k.tube([(s*.09,.50,.0),(s*.11,.53,.24),(s*.12,.51,.44)],[.085,.078,.062],'cloth',tr,8); k.tube([(s*.12,.50,.44),(s*.12,.26,.46),(s*.12,.05,.42)],[.060,.052,.042],'cloth',tr,8); k.box(.09,.06,.24,s*.12,0,.48,'rubber','#ece9e2' if i%2 else '#1d1d1f',.02)
        if up: k.tube([(s*.19,.90,-.05),(s*.31,1.12,.02),(s*.25,1.36,.06)],[.058,.048,.036],'cloth',sh if i%2 else sk,8); ball(k,.045,s*.245,1.40,.065,'cloth',sk,1.2,8)
        else: k.tube([(s*.20,.89,-.05),(s*.26,.68,.02),(s*.13,.58,.25)],[.058,.048,.036],'cloth',sh if i%2 else sk,8); ball(k,.045,s*.12,.575,.28,'cloth',sk,.9,8)
    ball(k,.098,0,1.145,.0,'cloth',sk,1.22); ball(k,.108,0,1.175,-.020,'cloth',HAIR[i],1.12) if i!=3 else k.turn([(.105,0),(.108,.03),(.095,.09),(.03,.125),(0,.127)],0,1.17,-.004,'cloth',PINK,14)
    if i==3: k.box(.15,.012,.11,0,1.185,.115,'cloth',PINK,.004)
    if i==1 or i==4: k.box(.11,.10,.09,0,1.02,-.075,'cloth',HAIR[i],.03)
def tyrewall(k):
    for x in range(3):
        for z in range(2):
            for y in range(4): tyre(k,-.68+x*.68,y*.255,-.34+z*.68,'#1a1a1c' if (x+z)%3 else '#1f1f22')
    k.box(2.04,.62,.04,0,.20,.70,'rubber',W_,.01); k.box(1.02,.62,.045,.51,.20,.70,'rubber','#b3262e',.01)
def hoard(k,name): k.box(6.0,1.05,.08,0,.18,0,'gloss','#f0efe9',.02); k.plate(name,5.8,.92,0,.705,.043); [k.bar((x,0,-.05),(x,1.1,-.05),.07,.07,'metal',GALV) for x in (-2.6,0,2.6)]; [k.bar((x,0,-.75),(x,.95,-.08),.05,.05,'metal',GALV,near=True) for x in (-2.6,0,2.6)]
def brake(k,name): k.bar((0,0,0),(0,1.0,0),.07,.07,'metal',GALV); k.box(1.0,.82,.05,0,.72,.03,'gloss',W_,.01); k.plate(name,.92,.72,0,1.13,.058)
def marshal(k):
    k.box(2.6,.16,2.0,0,.0,0,'concrete','#b3b0a7',.02); [k.box(.09,2.35,.09,x,.16,z,'metal',ST,.01) for x in (-1.2,1.2) for z in (-.9,.9)]; k.box(2.9,.09,2.4,0,2.5,0,'metal','#e07a1f',.02,rx=.06); k.box(2.5,1.0,.05,0,.18,.92,'gloss','#e07a1f',.01); [k.box(.05,1.0,1.8,x,.18,0,'gloss','#e9e9e4',.01) for x in (-1.22,1.22)]; k.wall(2.4,2.3,0,.16,-.90,'panel','#c9cdd0'); k.plate('POST',.9,.32,0,.72,.948)
    k.rod(.014,.014,1.3,.9,1.0,1.02,'wood','#c9a878',8,rx=.25); k.box(.62,.42,.01,.58,1.86,1.24,'cloth','#e8c12e',0); k.turn([(.10,0),(.11,.42),(.05,.47),(.03,.52)],-.8,.18,-.5,'gloss','#c0272d',14)
def mast(k):
    k.box(1.3,.6,1.3,0,-.2,0,'concrete','#b3b0a7',.03); k.rod(.22,.10,19,0,.3,0,'metal',GALV,16); k.box(3.4,.14,.5,0,19.2,0,'metal',ST,.01); [(k.box(.62,.46,.26,-1.3+i*.65,19.32+j*.55,.12,'metal',DK,.02,rx=.45),k.quad((-1.56+i*.65,19.32+j*.55,.30),(-1.04+i*.65,19.32+j*.55,.30),(-1.04+i*.65,19.70+j*.55,.47 if False else .13),(-1.56+i*.65,19.70+j*.55,.13),'glow','#fff6e0',n=(0,-.4,1))) for i in range(5) for j in range(2)]
def tent(k):
    c=k.tint('#ecebe5',.02); [k.rod(.03,.03,2.3,x,0,z,'metal',GALV,10) for x in (-1.45,1.45) for z in (-1.45,1.45)]; top=(0,3.35,0); q=[(-1.6,2.3,-1.6),(1.6,2.3,-1.6),(1.6,2.3,1.6),(-1.6,2.3,1.6)]
    for i in range(4): a,b=V(*q[i]),V(*q[(i+1)%4]); m=np.cross(b-a,V(*top)-a); m=m if m[1]>0 else -m; m/=np.linalg.norm(m); k.raw([a,b,top],[m]*3,[[0,1,2]],[[0,0],[1,0],[.5,1]],c,'cloth'); k.quad(a,b,b-V(0,.28,0),a-V(0,.28,0),'cloth',PINK if i%2 else NAVY)
    k.box(2.2,.04,.8,0,.78,.6,'wood','#b8b2a4',.01); [k.box(.04,.78,.6,x,0,.6,'metal',GALV,.005) for x in (-1,1)]
def flagmast(k): k.rod(.05,.03,7.2,0,0,0,'metal',W_,12); k.turn([(.0,0),(.05,.03),(.05,.07),(0,.1)],0,7.2,0,'chrome','#d8b45a',12)
def all_():
    model('gantry',gantry,(0,1),1); model('garage',garage,(0,1),1); model('tower',tower,(0,1),1); model('pitwall',pitwall,(0,1),1); model('cfence',fence,(0,1),1); model('stand',stand,(0,1),1); model('tyrewall',tyrewall,(0,1),1); model('marshal',marshal,(0,1),1); model('mast',mast,(0,1),1); model('tent',tent,(0,1),1); model('flagmast',flagmast,(0,1),1)
    for i in range(6): model('fan%d'%i,lambda k,i=i:fan(k,i,False),(0,1),1); model('cheer%d'%i,lambda k,i=i:fan(k,i,True),(0,1),1) if i<4 else None
    for i,n in enumerate(['LAKESIDE TIRES','HERON FUEL','RADIO PINK 98.6','DINER  OPEN 24 H']): model('hoard%d'%i,lambda k,n=n:hoard(k,n),(0,1),1)
    for n in ('50','100','150'): model('brake'+n,lambda k,n=n:brake(k,n),(0,1),1)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0])
