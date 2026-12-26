"""The paint shop at the car park. Blender axes: x across, -y the front with the big door, z up, floor at 0. In the app that becomes x, z, y, turned to face the car park."""
import os,sys; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.join(HERE,'..','diner'))
import look; from look import *
from shell import quad,sheet,slab,bar,frame,reveal,pane
X,Y,H=5.6,6.2,4.3; XO,YO,TOP=5.8,6.4,4.95      # inside half sizes and height; outside
DOOR=(-2.55,2.55,0,3.2); PANELS=5; R_TABLE=2.86; WIN=[(-4.6,-1.4,2.62,3.52),(.6,3.8,2.62,3.52)]
PAINTS=['#e9e9e4','#0a0b0d','#a80d14','#0f3fa6','#0c5c33','#e3ab04','#e0689a','#4d1d93','#e05a00','#39c6ff','#5c6b3a','#ff2e88']
look.SIZE.update({'epoxy':2.6,'ribs':.8,'peg':.30})
look.MATS.update({'epoxy':('#ffffff',0,.14,'epoxy'),'table':('#2e3136',0,.20,None),'wallhi':('#e7e8ea',0,.45,'panel'),'walllo':('#26282d',0,.35,'panel'),'accent':('#c8427a',0,.38,'panel'),'roofin':('#17181b',0,.7,'panel'),'peg':('#3b3e44',0,.45,'peg'),
 'led':('#ffffff',0,.4,None,('#f4f8ff',14.)),'ledside':('#ffffff',0,.4,None,('#f4f8ff',9.)),'neonpink':('#ff7ab8',0,.4,None,('#ff2e88',5.5)),'neonaqua':('#5ff2ea',0,.4,None,('#2fe6dc',6.)),'housing':('#d9dbde',0,.35,'enamel'),
 'cabinet':('#a80d14',0,.2,'enamel'),'alloy':('#b9bcc2',1,.22,None),'gold':('#c49132',1,.24,None),'pink':('#d9568d',0,.3,None),'tyre':('#141416',0,.78,None),'yellow':('#e3ab04',0,.35,'enamel'),'bench':('#8a5a30',0,.4,'panel'),'cladding':('#34373d',.25,.42,'ribs'),'fascia':('#e6e6e2',0,.4,'panel'),'roof':('#4a4c50',0,.9,'concrete'),'duct':('#c3c6c9',1,.32,'brushed'),'alu':('#a9adb2',1,.34,'brushed'),'line':('#f0c21a',0,.35,None),'hose':('#c3202a',0,.5,None),**{'can%d'%i:(c,0,.22,None) for i,c in enumerate(PAINTS)}})
_was=look._tex
def _tex(kind):
    n=1024; y,x=np.mgrid[0:n,0:n]
    if kind=='epoxy':                           # poured floor with coloured flakes under a clear coat
        c=np.ones((n,n,3))*hexc('#7d8187')+(.010*noise(n,1,7,3)+.006*noise(n,40,300,4))[...,None]; r=np.random.default_rng(6)
        for k,(col,m) in enumerate((('#a9adb3',2600),('#4c5057',2400),('#d9dbde',900),('#b06a88',420))):
            P=(r.random((m,2))*n).astype(int); w=r.integers(1,4,(m,2))
            for (a,b),(i,j) in zip(P,w): c[np.ix_(np.arange(a,a+i)%n,np.arange(b,b+j)%n)]=hexc(col)
        s=np.clip(noise(n,30,400,16,1,.10)-2.5,0,1)+np.clip(noise(n,30,400,17,.10,1)-2.5,0,1); g=(image('epoxy colour',c),orm('epoxy shine',.115+.022*noise(n,2,16,5)+.20*np.clip(s,0,1)),normal('epoxy relief',.10*noise(n,2,14,8),.10))
    elif kind=='ribs': n=512; y,x=np.mgrid[0:n,0:n]; u=(x/n*5)%1; h=np.clip(np.minimum(u-.12,.62-u)*14,0,1); g=(None,orm('cladding shine',.42+.05*noise(n,2,30,3),.25),normal('cladding relief',22*h+.15*noise(n,3,40,4),.20))
    elif kind=='peg': n=512; y,x=np.mgrid[0:n,0:n]; k=n//8; d=np.hypot((x%k)-k/2,(y%k)-k/2); m=np.clip(d-6,0,1)[...,None]; g=(image('peg colour',hexc('#8f949c')*m+hexc('#101114')*(1-m)),orm('peg shine',.42+0*d),normal('peg relief',3*np.clip((d-5)/3,0,1),.4))
    else: return _was(kind)
    look._c[kind]=g; return g
look._tex=_tex
# ---------------------------------------------------------------- neon letters, one stroke each. (width, strokes) on a height of 1
def arc(cx,cy,rx_,ry_,a0,a1,n=14): return [(cx+rx_*math.cos(math.radians(a)),cy+ry_*math.sin(math.radians(a))) for a in np.linspace(a0,a1,n)]
GLYPH={'P':(.56,[[(0,0),(0,1),(.28,1)]+arc(.28,.74,.26,.26,90,-90)+[(.0,.48)]]),'A':(.70,[[(0,0),(.33,1),(.37,1),(.70,0)],[(.13,.34),(.57,.34)]]),'I':(.06,[[(.03,0),(.03,1)]]),'N':(.60,[[(0,0),(0,1),(.60,0),(.60,1)]]),'T':(.62,[[(0,1),(.62,1)],[(.31,1),(.31,0)]]),'S':(.56,[arc(.28,.75,.26,.25,25,270)+arc(.28,.25,.27,.25,90,-155)[1:]]),'H':(.58,[[(0,0),(0,1)],[(.58,0),(.58,1)],[(0,.52),(.58,.52)]]),'O':(.74,[arc(.37,.5,.36,.5,90,450,34)]),'W':(.94,[[(0,1),(.24,0),(.47,.85),(.70,0),(.94,1)]]),'E':(.50,[[(.50,1),(0,1),(0,0),(.50,0)],[(0,.52),(.42,.52)]]),'L':(.48,[[(0,1),(0,0),(.48,0)]]),' ':(.38,[])}
def bent(P,c=.075):
    """glass cannot be folded: every sharp corner becomes a small bow"""
    P=[np.array(p,float) for p in P]; P=[p for i,p in enumerate(P) if not i or np.linalg.norm(p-P[i-1])>1e-6]; out=[P[0]]
    for a,b,d in zip(P[:-2],P[1:-1],P[2:]):
        u,v=a-b,d-b; lu,lv=np.linalg.norm(u),np.linalg.norm(v); u/=lu; v/=lv
        if u@v<-.93: out.append(b); continue
        k=min(c,lu*.45,lv*.45); out+=[(1-t)**2*(b+u*k)+2*t*(1-t)*b+t*t*(b+v*k) for t in np.linspace(0,1,7)]
    return out+[P[-1]]
def neon(text,x0,y,z0,h,m,face=-1,r=.013,gap=.24):
    """letters standing on z0, centred on x0, in front of the plane y; face: the side they look to"""
    W=sum(GLYPH[c][0]+gap for c in text)-gap; p,back=Pile(),Pile(); u=-W/2
    for c in text:
        w,S=GLYPH[c]
        for s in S:
            P=[(x0+(-face)*(u+a)*h,y+face*.055,z0+b*h) for a,b in bent(s)]; p+=tube(np.array(P,float),r,8,m)
            for a,b in (s[0],s[-1]): q=(x0+(-face)*(u+a)*h,z0+b*h); back+=tube([(q[0],y,q[1]),(q[0],y+face*.055,q[1])],r*.8,6,'black')
        u+=w+gap
    return p,back,W*h
def hexes():
    """six-sided light frames under the ceiling"""
    a=.93; E=set(); key=lambda p:(round(p[0],3),round(p[1],3))
    for i in range(-3,4):
        for j in range(-4,5):
            cx=1.5*a*i; cy=math.sqrt(3)*a*(j+.5*(i%2)); 
            if abs(cx)>4.3 or abs(cy)>5.3: continue
            V_=[(cx+a*math.cos(math.radians(60*k)),cy+a*math.sin(math.radians(60*k))) for k in range(6)]
            for k in range(6): E.add(tuple(sorted((key(V_[k]),key(V_[(k+1)%6])))))
    g,p=Pile(),Pile(); z=H-.16
    for (x0,y0),(x1,y1) in sorted(E):
        d=np.array([x1-x0,y1-y0]); L=np.hypot(*d); d/=L; n=np.array([-d[1],d[0]]); A=lambda s,t,zz:(x0+d[0]*s+n[0]*t,y0+d[1]*s+n[1]*t,zz); e=.035
        q=Mesh(); q.add([A(e,-.022,z),A(L-e,-.022,z),A(L-e,.022,z),A(e,.022,z)],[[3,2,1,0]],'led'); g+=q
        q=Mesh(); P=[A(s,t,zz) for zz in (z+.002,z+.045) for s,t in ((.01,-.028),(L-.01,-.028),(L-.01,.028),(.01,.028))]; q.add(P,[[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],'housing'); p+=q
    for x,y in ((-3.6,-4),(3.6,-4),(-3.6,0),(3.6,0),(-3.6,4),(3.6,4),(0,-4),(0,4)): p+=tube([(x,y,z+.04),(x,y,H)],.004,5,'chrome')
    return g,p
def can(c,r=.085,h=.19):
    p=Pile(); p+=[lathe([(0,0),(r,0),(r+.002,.006),(r,.010),(r,h-.010),(r+.003,h-.004),(r-.004,h),(r-.010,h-.004),(r-.014,h-.004)],'steel',22),lathe([(r+.0012,.030),(r+.0012,h-.030)],c,22),lathe([(r-.014,h-.004),(r-.020,h+.001),(0,h+.001)],'steel',22)]; return p
def cabinet(w,n,m='cabinet'):
    p=Pile(); d=.58; p+=[slab(0,w,-d,0,.13,.96,m,.006),slab(-.01,w+.01,-d-.015,.0,.96,1.0,'bench',.004)]; z=.16; hs=[.10]*2+[.14]*(n-3)+[.20]; k=.78/sum(hs)
    for h in hs[::-1]: h*=k; p+=[slab(.018,w-.018,-d-.016,-d,z+.006,z+h-.006,m,.004),slab(.05,w-.05,-d-.034,-d-.014,z+h-.036,z+h-.018,'chrome',.004)]; z+=h
    for x in (.08,w-.08):
        for y in (-d+.09,-.09): p+=[revolve([(.0,-.020),(.050,-.020),(.056,-.014),(.056,.014),(.050,.020),(0,.020)],18,'rubber','x').moved(lambda A:A+V(x,y,.057)),slab(x-.03,x+.03,y-.03,y+.03,.105,.13,'steel',.002)]
    return p
def tyre(R=.33,w=.21):
    r0=R*.64; return revolve([(r0,-w*.40),(r0+.012,-w*.47),(R*.84,-w*.50),(R*.95,-w*.44),(R,-w*.34),(R,-w*.12),(R-.008,-w*.11),(R-.008,-w*.07),(R,-w*.06),(R,w*.06),(R-.008,w*.07),(R-.008,w*.11),(R,w*.12),(R,w*.34),(R*.95,w*.44),(R*.84,w*.50),(r0+.012,w*.47),(r0,w*.40),(r0-.006,0)],40,'tyre','z',close=True)
def rims(names):
    """the wheels of the shop as meshes, outer face to +z, radius 1"""
    S=set(bpy.data.objects); old=set(bpy.data.materials); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE,'..','car','wheels.glb')); new=[o for o in bpy.data.objects if o not in S]; out={}
    for o in new:
        n=o.name[4:].split('.')[0]
        if n not in names or o.type!='MESH': continue
        me=o.data; P=np.array([o.matrix_world@v.co for v in me.vertices]); q=Mesh(); M=[me.materials[p.material_index].name.split('.')[0].split('|')[0] for p in me.polygons]
        q.add(np.stack([P[:,1],P[:,2],P[:,0]],1)/o['r0'],[list(p.vertices) for p in me.polygons],'alloy'); q.M=[{'lip':'chrome','bolt':'gold','dark':'black','cap':'black','pin':'pink','chrome':'chrome','paint':'cabinet','gloss':'black','steel':'chrome','satin':'black','gunmetal':'black'}.get(m,'alloy') for m in M]; out[n]=(q,o['hw']/o['r0'])
    for o in new: bpy.data.objects.remove(o,do_unlink=True)
    for m in [m for m in bpy.data.materials if m not in old]: bpy.data.materials.remove(m)
    return out
def build():
    room,out,glass,oglass,glow,props=(Pile() for _ in range(6)); W=WIN
    # ---- floor, walls, ceiling
    n=9; xs=np.linspace(-X,X,n); ys=np.linspace(-Y,Y,n+1); room+=grid([[(x,y,0) for x in xs] for y in ys],'epoxy'); room+=quad((DOOR[0],-YO,0),(DOOR[1],-YO,0),(DOOR[1],-Y,0),(DOOR[0],-Y,0),'epoxy')
    room+=[sheet(1,-Y,(-X,X),(0,1.12),[DOOR],'walllo',1),sheet(1,-Y,(-X,X),(1.12,H),[DOOR],'wallhi',1),sheet(1,Y,(-X,X),(0,1.12),[],'walllo',-1),sheet(1,Y,(-X,X),(1.12,H),[],'accent',-1)]
    for s in (-1,1): room+=[sheet(0,s*X,(-Y,Y),(0,1.12),[],'walllo',-s),sheet(0,s*X,(-Y,Y),(1.12,H),W,'wallhi',-s)]
    room+=grid([[(x,y,H) for x in xs] for y in ys],'roofin',flip=True); room+=reveal(1,-Y,-YO,DOOR,'wallhi',False)
    for s in (-1,1):
        for w in W: room+=reveal(0,s*X,s*XO,w,'wallhi'); props+=frame(0,s*(X+.01),w,.05,.06,'black',2); glass+=pane(0,s*(X+.10),w)
    props+=[bar((-X+.02,-Y+.012,1.12),(DOOR[0]-.16,-Y+.012,1.12),.024,.05,'alu'),bar((DOOR[1]+.16,-Y+.012,1.12),(X-.02,-Y+.012,1.12),.024,.05,'alu'),bar((-X+.02,Y-.012,1.12),(X-.02,Y-.012,1.12),.024,.05,'alu')]+[bar((s*(X-.012),-Y+.02,1.12),(s*(X-.012),Y-.02,1.12),.024,.05,'alu') for s in (-1,1)]
    for a,b in (((-X,-Y),(DOOR[0]-.1,-Y)),((DOOR[1]+.1,-Y),(X,-Y)),((-X,Y),(X,Y))): props+=slab(a[0],b[0],min(a[1],a[1]*.998),max(a[1],a[1]*.998),0,.10,'black',.001)
    # ---- door: guide rails, spring shaft, and a black and yellow edge on both sides
    for s in (-1,1):
        x=s*(DOOR[1]+.045); props+=[bar((x,-Y+.05,0),(x,-Y+.05,3.18),.05,.05,'steel'),bar((x,-Y+.45,3.62),(x,-Y+3.75,3.62),.05,.05,'steel'),tube(crom([(x,-Y+.05,3.15),(x,-Y+.09,3.40),(x,-Y+.22,3.56),(x,-Y+.47,3.62)],5),.025,8,'steel'),tube([(x,-Y+3.7,3.62),(x,-Y+3.7,H)],.012,6,'steel')]
        for i in range(8): z=i*.16; props+=slab(min(s*(DOOR[1]+.09),s*(DOOR[1]+.21)),max(s*(DOOR[1]+.09),s*(DOOR[1]+.21)),-Y,-Y+.012,z,z+.16,'line' if i%2 else 'black',.001)
    props+=[tube([(-2.5,-Y+.14,3.92),(2.5,-Y+.14,3.92)],.035,16,'steel'),slab(-.22,.22,-Y+3.5,-Y+4.0,3.70,3.92,'black',.02)]
    # ---- light: hexagons above, tall bars in the corners and along the sides
    g,p=hexes(); glow+=g; props+=p
    def upright(x,y,dx,dy,z0=.35,z1=3.9):
        nx,ny=-dy,dx; q=Mesh(); q.add([(x+nx*.028+dx*.034,y+ny*.028+dy*.034,z0),(x-nx*.028+dx*.034,y-ny*.028+dy*.034,z0),(x-nx*.028+dx*.034,y-ny*.028+dy*.034,z1),(x+nx*.028+dx*.034,y+ny*.028+dy*.034,z1)],[[1,0,3,2]],'ledside'); glow.__iadd__(q); a=[x-abs(nx)*.045+min(0,dx*.032),y-abs(ny)*.045+min(0,dy*.032)]; b=[x+abs(nx)*.045+max(0,dx*.032),y+abs(ny)*.045+max(0,dy*.032)]; props.__iadd__(slab(a[0],b[0],a[1],b[1],z0-.03,z1+.03,'black',.003))
    for s in (-1,1):
        for y in (-5.55,-.4 if s<0 else 1.13,5.2): upright(s*X,y,-s,0)
        upright(s*3.2,-Y,0,1); 
    # ---- back wall: sign and paint
    a,b,w=neon('PAINT SHOP',0,Y,2.62,.62,'neonpink'); glow+=a; props+=b
    for z in (2.42,3.46): glow+=tube([(-w/2-.1,Y-.05,z),(w/2+.1,Y-.05,z)],.008,8,'neonaqua'); props+=[tube([(s*(w/2+.1),Y,z),(s*(w/2+.1),Y-.05,z)],.008,6,'black') for s in (-1,1)]
    r=np.random.default_rng(4); 
    for x0,x1 in ((-5.1,-1.9),(1.9,5.1)):
        for x in (x0,x1): props+=slab(x-.02,x+.02,Y-.32,Y-.02,.10,2.22,'black',.003)
        for k,z in enumerate((.28,.72,1.16,1.60,2.02)):
            props+=[slab(x0,x1,Y-.32,Y-.02,z-.03,z,'alu',.003)]; x=x0+.17; i=int(r.integers(0,12))
            if k==4: continue
            while x<x1-.10:
                big=r.random()<.35; rr,hh=(.105,.24) if big else (.078,.17); props+=can('can%d'%(i%12),rr,hh).at(x,Y-.17+.02*(r.random()-.5),z,r.random()*6); x+=2*rr+.045+.05*r.random(); i+=int(r.integers(1,5))
        for k in range(9): props+=lathe([(0,0),(.033,0),(.033,.14),(.024,.160),(.012,.166),(.012,.190),(0,.191)],'can%d'%int(r.integers(0,12)),16,(x0+.22+.34*k,Y-.17,2.02))                 # spray cans on the top board
    # mixing table in the middle of the back wall, with spray guns
    props+=[slab(-1.45,1.45,Y-.72,Y-.05,.88,.92,'steel',.004),slab(-1.40,1.40,Y-.68,Y-.08,.30,.33,'steel',.003)]+[tube([(x,y,0),(x,y,.88)],.022,10,'steel') for x in (-1.38,0,1.38) for y in (Y-.66,Y-.12)]
    for i,x in enumerate((-1.15,-.92,-.70,.62,.86,1.12)): props+=can('can%d'%((i*5+2)%12),.082,.18).at(x,Y-.30-.05*(i%2),.92,i)
    for i,x in enumerate((-1.1,-.75,-.4,.0,.4,.8,1.15)): props+=can('can%d'%((i*7+1)%12),.105,.24).at(x,Y-.36,.33,i)
    def gun():
        p=Pile(); p+=[tube([(0,-.02,0),(0,-.15,.005)],.017,12,'chrome'),tube([(0,-.15,.005),(0,-.175,.005)],.022,14,'chrome'),tube(crom([(0,-.015,-.005),(0,.0,-.06),(0,.018,-.15)],5),.014,10,'black'),tube(crom([(0,-.055,-.012),(0,-.045,-.05),(0,-.022,-.085)],5),.005,6,'chrome'),lathe([(0,.030),(.010,.030),(.032,.075),(.036,.080),(.036,.165),(.030,.172),(0,.174)],'can11',18,(0,-.085,0)),tube([(0,.018,-.15),(0,.020,-.175)],.008,8,'chrome')]; return p
    for x in (-.32,0,.32): props+=[gun().at(x,Y-.10,1.62),tube([(x,Y-.02,1.60),(x,Y-.09,1.60)],.006,6,'chrome')]
    props+=slab(-.55,.55,Y-.022,Y-.002,1.22,1.90,'black',.004)
    # ---- one side: tool cabinets, board with tools, vice, compressor, hose
    xl=-X; C=Pile(); u=0
    for w,n,m in ((.98,6,'cabinet'),(.98,7,'cabinet'),(.98,5,'cabinet')): C+=cabinet(w,n,m).at(u,0,0); u+=w+.03
    C+=slab(0,u-.03,-.018,-.002,1.20,2.22,'peg',.003); L=u-.03
    for i in range(9):                                                                     # spanners in a row, big to small
        h=.36-.024*i; x=.20+.105*i; z=2.10; C+=[slab(x-.010,x+.010,-.034,-.024,z-h,z-.02,'chrome',.003),revolve([(.012,-.006),(.024,-.006),(.024,.006),(.012,.006)],16,'chrome','y',close=True).moved(lambda A:A+V(x,-.029,z)),prism([(x-.024,z-h),(x-.022,z-h-.040),(x-.010,z-h-.040),(x-.010,z-h-.016),(x+.010,z-h-.016),(x+.010,z-h-.040),(x+.022,z-h-.040),(x+.024,z-h),(x,z-h+.020)],(0,2,1),-.034,-.024,'chrome',.001)]
    for i in range(6): x=1.32+.11*i; c=['can2','can5','can3','can4','can8','can7'][i]; C+=[tube([(x,-.03,2.10),(x,-.03,1.98)],.016,10,c),tube([(x,-.03,1.98),(x,-.03,1.98-.13-.02*i)],.0045,6,'chrome')]
    for i in range(3): x=2.15+.26*i; C+=[tube([(x,-.045,2.05),(x,-.045,1.72)],.015,10,'bench'),slab(x-.07,x+.07,-.072,-.020,2.02,2.075,'steel' if i<2 else 'rubber',.008)]
    for i in range(7): x=.25+.075*i; C+=revolve([(0,-.030),(.026-.002*i,-.030),(.026-.002*i,.03),(0,.03)],14,'chrome','x').moved(lambda A:A+V(x,-.04,1.42))
    C+=[slab(2.35,2.60,-.50,-.22,1.0,1.05,'iron',.006),slab(2.38,2.57,-.44,-.36,1.05,1.17,'iron',.008),slab(2.38,2.57,-.58,-.50,1.05,1.17,'iron',.008),tube([(2.475,-.44,1.09),(2.475,-.72,1.09)],.013,8,'chrome'),tube([(2.40,-.71,1.09),(2.55,-.71,1.09)],.006,6,'chrome')]
    C+=[slab(1.2,1.62,-.42,-.18,1.0,1.02,'steel',.002),slab(1.24,1.58,-.40,-.20,1.02,1.20,'yellow',.02),tube(crom([(1.30,-.30,1.20),(1.32,-.30,1.27),(1.50,-.30,1.27),(1.52,-.30,1.20)],4),.009,8,'black')]
    props+=C.at(xl+.03,-4.75,0,math.pi/2)
    # compressor
    c=Pile(); c+=[revolve([(0,-.62),(.12,-.60),(.20,-.53),(.22,-.46),(.22,.46),(.20,.53),(.12,.60),(0,.62)],30,'hose','y').moved(lambda A:A+V(0,0,.40)),slab(-.14,.14,-.34,.34,.62,.66,'black',.004),slab(-.12,.12,.02,.30,.66,.90,'black',.03),revolve([(0,-.13),(.10,-.13),(.12,-.11),(.12,.11),(.10,.13),(0,.13)],22,'steel','y').moved(lambda A:A+V(0,-.18,.79)),revolve([(0,-.02),(.15,-.02),(.16,0),(.15,.02),(0,.02)],26,'black','x').moved(lambda A:A+V(.17,.14,.80)),lathe([(0,0),(.030,0),(.030,.012),(.026,.018),(0,.018)],'chrome',18,(0,.42,.62))]+[tube([(sx*.12,sy*.42,.26),(sx*.17,sy*.42,.0)],.018,8,'black') for sx in (-1,1) for sy in (-1,1)]; props+=c.at(xl+.36,.95,0)
    # hose reel
    h=Pile(); h+=[revolve([(.05,-.09),(.25,-.09),(.25,-.082),(.05,-.082)],36,'cabinet','x',close=True),revolve([(.05,.082),(.25,.082),(.25,.09),(.05,.09)],36,'cabinet','x',close=True),revolve([(0,-.10),(.05,-.10),(.05,.10),(0,.10)],20,'black','x')]
    for i in range(3):
        for j in range(6): h+=revolve([(.10+.035*i+.013*math.cos(a),-.066+.026*j+.013*math.sin(a)) for a in np.arange(6)/6*6.283],26,'black','x',close=True)
    h+=tube(crom([(-.02,-.20,0),(-.02,-.22,-.25),(.03,-.20,-.62),(.07,-.10,-.80),(.09,.06,-.62),(.06,.10,-.40)],8),.012,8,'black'); props+=h.at(xl+.22,2.15,1.95); props+=slab(xl,xl+.12,2.02,2.28,1.9,2.0,'black',.004)
    # fire extinguisher and bin
    props+=[lathe([(0,0),(.068,0),(.075,.012),(.075,.40),(.060,.455),(.022,.48),(.022,.51),(0,.51)],'cabinet',22,(xl+.10,3.05,.55)),slab(xl+.06,xl+.14,3.0,3.10,1.06,1.10,'black',.006),tube(crom([(xl+.12,3.05,1.05),(xl+.20,3.05,1.02),(xl+.19,3.05,.80)],5),.009,7,'black'),lathe([(0,0),(.20,0),(.215,.02),(.235,.62),(.245,.63),(.245,.65),(.225,.65),(.205,.05),(0,.05)],'steel',30,(xl+.36,3.65,0))]
    # ---- the other side: wheels on the wall, stacks of tyres
    xr=X; RM=rims(['blossom','mesh','blades','star','deep','wire','turbine','disc','coupe','burgundy']); names=['blossom','mesh','star','wire','turbine','blades','disc','deep','coupe','burgundy']
    for k,n_ in enumerate(names):
        q,hw=RM[n_]; j,i=divmod(k,5); y=-3.5+i*.92+.0*j; z=1.90-.86*j+.02; s=.225
        if n_=='mesh': q.M=['gold' if m=='alloy' else m for m in q.M]
        if n_=='turbine': q.M=['black' if m=='alloy' else m for m in q.M]
        w=q.moved(lambda A:np.stack([xr-.17-(A[:,2]-hw)*s-.02,y-A[:,0]*s,z+A[:,1]*s],1)); props+=w; props+=[tyre(.335,.22).moved(lambda A:np.stack([xr-.17-A[:,2]+.11-.02,y-A[:,0],z+A[:,1]],1))] if j==9 else tube([(xr,y,z),(xr-.12,y,z)],.018,8,'black')
    for z in (1.04+.02,1.90+.02): props+=slab(xr-.035,xr-.001,-4.05,.75,z-.05,z+.05,'black',.003)
    for y,m_,names_ in ((1.75,4,'star'),(2.55,3,'deep')):
        for i in range(m_): props+=tyre().moved(lambda A:A+V(xr-.42+.012*((i*7)%3-1),y+.012*((i*5)%3-1),.106+.212*i))
        q,hw=RM[names_]; props+=q.moved(lambda A:np.stack([A[:,0]*.213+xr-.42,A[:,1]*.213+y,(A[:,2]-hw)*.213+.212*m_-.018],1))
    props+=[lathe([(0,.62),(.15,.62),(.17,.635),(.17,.66),(.15,.675),(0,.68)],'hose',26,(xr-.7,3.55,0)),tube([(xr-.7,3.55,.10),(xr-.7,3.55,.62)],.022,10,'chrome')]+[tube([(xr-.7,3.55,.11),(xr-.7+.24*math.cos(a),3.55+.24*math.sin(a),.05)],.014,8,'black') for a in np.arange(5)/5*6.283]
    # trolley jack
    props+=[slab(4.0,4.55,4.60,4.90,.05,.12,'cabinet',.02),tube([(4.05,4.75,.12),(3.62,4.75,.95)],.014,8,'black'),lathe([(0,.12),(.05,.12),(.055,.16),(0,.165)],'black',16,(4.45,4.75,0))]
    # ---- air duct and pipes
    d=Pile(); d+=tube([(-4.55,-5.2,3.78),(-4.55,5.9,3.78)],.20,26,'duct')
    for y in np.arange(-5,5.9,.62): d+=revolve([(.200,-.010),(.208,-.006),(.208,.006),(.200,.010)],26,'duct','y',close=True).moved(lambda A:A+V(-4.55,y,3.78))
    for y in (-3.4,-.6,2.2,5.0): d+=slab(-4.40,-4.32,y-.22,y+.22,3.66,3.78,'black',.004)
    props+=d; props+=[tube([(4.9,-5.9,4.02),(4.9,5.9,4.02)],.028,10,'cabinet'),tube([(5.15,-5.9,4.08),(5.15,5.9,4.08)],.018,8,'steel'),tube([(5.28,-5.9,4.08),(5.28,5.9,4.08)],.018,8,'steel')]
    # ---- lines on the floor and the edge of the turntable
    for s in (-1,1): props+=quad(*[(s*2.32+dx,y,.0025) for dx,y in ((-.045,-Y-.15),(.045,-Y-.15),(.045,-2.05),(-.045,-2.05))],'line')
    props+=grid([[(r_*math.cos(a),r_*math.sin(a),z) for a in np.linspace(0,2*math.pi,97)] for r_,z in ((R_TABLE+.09,.001),(R_TABLE+.085,.005),(R_TABLE+.008,.005))],'steel',flip=True)
    # ---- turntable, turned by itself in the app
    t=Pile(); rr=np.concatenate([[.02],np.linspace(.2,R_TABLE-.12,13)]); aa=np.linspace(0,2*math.pi,73); t+=grid([[(r_*math.cos(a),r_*math.sin(a),.006) for a in aa] for r_ in rr],'table',flip=True); t+=grid([[(r_*math.cos(a),r_*math.sin(a),z) for a in np.linspace(0,2*math.pi,97)] for r_,z in ((R_TABLE-.12,.006),(R_TABLE-.115,.009),(R_TABLE-.005,.009),(R_TABLE,.004))],'steel',flip=True)
    for i in range(24): a=i/24*2*math.pi; t+=lathe([(0,.0115),(.010,.0115),(.013,.009)][::-1],'chrome',10,((R_TABLE-.06)*math.cos(a),(R_TABLE-.06)*math.sin(a),0))
    # ---- one of the five parts of the door: hinge line at the origin, up along z, outside at -y
    ph=(DOOR[3]+.02)/PANELS; w=DOOR[1]-.0; D=Pile(); G=Pile(); fr=.055; n=5
    D+=[slab(-w,w,-.022,.022,.001,fr,'alu',.003),slab(-w,w,-.022,.022,ph-fr,ph-.001,'alu',.003)]; xs_=np.linspace(-w+fr/2,w-fr/2,n+1)
    for x in xs_: D+=slab(x-fr/2,x+fr/2,-.0215,.0215,fr-.002,ph-fr+.002,'alu',.002)
    for a,b in zip(xs_[:-1],xs_[1:]): G+=pane(1,0,(a+fr/2,b-fr/2,fr,ph-fr))
    for x in (-w+.12,0,w-.12): D+=slab(x-.03,x+.03,.022,.030,ph-.05,ph+.03,'steel',.002)
    # ---- outside: ribbed walls, white band, roof, sign, lamps, ramp
    out+=[sheet(1,-YO,(-XO,XO),(-.4,3.72),[DOOR],'cladding',-1,20),sheet(1,YO,(-XO,XO),(-.4,3.72),[],'cladding',1,20)]+[sheet(0,s*XO,(-YO,YO),(-.4,3.72),W,'cladding',s,20) for s in (-1,1)]
    o=.10; out+=[slab(-XO-o,XO+o,-YO-o,-YO+.3,3.72,TOP,'fascia',.01),slab(-XO-o,XO+o,YO-.3,YO+o,3.72,TOP,'fascia',.01),slab(-XO-o,-XO+.3,-YO+.3,YO-.3,3.72,TOP,'fascia',.01),slab(XO-.3,XO+o,-YO+.3,YO-.3,3.72,TOP,'fascia',.01),quad((-XO+.2,-YO+.2,TOP-.35),(XO-.2,-YO+.2,TOP-.35),(XO-.2,YO-.2,TOP-.35),(-XO+.2,YO-.2,TOP-.35),'roof')]
    out+=[slab(-XO-o-.02,XO+o+.02,-YO-o-.02,-YO+.32,TOP,TOP+.05,'black',.004),slab(-XO-o-.02,XO+o+.02,YO-.32,YO+o+.02,TOP,TOP+.05,'black',.004),slab(-XO-o-.02,-XO+.32,-YO+.32,YO-.32,TOP,TOP+.05,'black',.004),slab(XO-.32,XO+o+.02,-YO+.32,YO-.32,TOP,TOP+.05,'black',.004)]
    out+=frame(1,-YO-.01,DOOR,.16,.10,'black',0,False)
    for s in (-1,1):
        for w in W: out+=frame(0,s*(XO+.01),w,.06,.08,'black',2); oglass+=pane(0,s*(XO-.02),w)
        out+=[tube([(s*(XO+.05),YO-.25,3.7),(s*(XO+.05),YO-.25,-.2)],.04,10,'black'),slab(s*4.1-.10,s*4.1+.10,-YO-.24,-YO,2.45,2.62,'black',.01)]
    a,b,w=neon('PAINT SHOP',0,-YO-o,3.98,.66,'neonpink',-1,.020); LIT=Pile(); LIT+=a; out+=b
    for z in (3.86,4.76): LIT+=tube([(-w/2-.15,-YO-o-.05,z),(w/2+.15,-YO-o-.05,z)],.012,8,'neonaqua')
    for s in (-1,1): LIT+=quad((s*4.1-.08,-YO-.22,2.449),(s*4.1-.08,-YO-.03,2.449),(s*4.1+.08,-YO-.03,2.449),(s*4.1+.08,-YO-.22,2.449),'led')
    # ramp from the car park, and a paved strip round the house
    zf=-.006; y0,y1=-YO-.85,-YO; out+=[quad((-3.4,y0,zf),(3.4,y0,zf),(3.4,y1,0),(-3.4,y1,0),'concrete')]
    out+=[slab(-XO-.7,XO+.7,YO-.05,YO+.7,-.3,-.03,'concrete',.01)]+[slab(min(s*(XO-.05),s*(XO+.7)),max(s*(XO-.05),s*(XO+.7)),-YO-.0,YO-.05,-.3,-.03,'concrete',.01) for s in (-1,1)]+[slab(min(s*3.4,s*(XO+.7)),max(s*3.4,s*(XO+.7)),y0,y1+.01,-.3,-.03,'concrete',.01) for s in (-1,1)]
    return dict(room=room,out=out,panes=glass,oglass=oglass,lit=glow,sign=LIT,static=props,table=t,door=D,doorglass=G)
if __name__=='__main__':
    import time; bpy.ops.wm.read_factory_settings(use_empty=True); from mathutils import Vector; import scene2; a=sys.argv[sys.argv.index('--')+1:]; T=time.time(); N={k:obj(k,p) for k,p in build().items()}; print('BUILT %.1f'%(time.time()-T))
    for k,o in N.items(): o.data.calc_loop_triangles(); print('  ',k,len(o.data.loop_triangles))
    ph=(DOOR[3]+.02)/PANELS
    for i in range(PANELS):
        for k in ('door','doorglass'): c=N[k] if i==0 else N[k].copy(); (bpy.context.scene.collection.objects.link(c) if i else None); c.location=(0,-Y+.05,i*ph)
        if 'open' in a: N['door'].hide_render=N['doorglass'].hide_render=True
    scene2.light('night' in a); scene2.setup(int(a[2]) if len(a)>2 and a[2].isdigit() else 40)
    if 'day' in a: 
        s=bpy.data.objects.get('sun'); s.rotation_euler=Vector((-.62,-.42,.66)).to_track_quat('Z','Y').to_euler() if s else None
    V_={'in1':((4.6,-5.4,2.0),(-1.4,1.6,1.3),19),'in2':((-4.4,4.9,1.9),(2.2,-2,1.2),19),'in3':((0,-5.2,1.6),(0,6,1.7),20),'left':((2.2,-1.0,1.6),(-5.6,-1.2,1.4),22),'right':((-2.2,.5,1.6),(5.6,-.6,1.3),22),'out':((7.5,-14.5,2.2),(-.4,-5,1.9),30),'top':((-3,-18,12),(0,0,1),32),'back':((0,2.4,1.5),(0,6.2,1.5),20)}
    for v in a[1].split(','): scene2.shoot(os.path.join(a[0],'S-'+v+'.png'),V_[v]); print('SHOT',v,'%.1f'%(time.time()-T),flush=True)
