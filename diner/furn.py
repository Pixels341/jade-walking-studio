"""Seats, tables, the long counter and what stands on them."""
from shell import *
STOOLS=[(-5.35+.74*i,0.) for i in range(12)]; CX0,CX1,CY0,CY1,CTOP=-6.4,5.6,.30,1.04,1.05
def one(q): p=Pile(); p+=q; return p
def put(q,o,ex,ey,k=1.):
    """a shape drawn flat (x right, y up, z out) stood up at o"""
    ex,ey=np.array(ex,float),np.array(ey,float); ez=np.cross(ex,ey); return q.moved(lambda A:np.array(o,float)+k*(A[:,0:1]*ex+A[:,1:2]*ey+A[:,2:3]*ez))
def pillow(w,h,T,m,n=0,bulge=.010,nu=0,nv=9,edge=.05):
    """upholstered pad: n upright rolls, rounded over at the edges"""
    nu=nu or max(12,n*5); U=np.concatenate([[-1],-1+edge/w*np.array([.12,.4,1.])*2,np.linspace(-1+2.*edge/w,1-2.*edge/w,nu+1)[1:-1],1-edge/w*np.array([1.,.4,.12])*2,[1]]); W=np.concatenate([[-1],-1+edge/h*np.array([.12,.4,1.])*2,np.linspace(-1+2.*edge/h,1-2.*edge/h,nv+1)[1:-1],1-edge/h*np.array([1.,.4,.12])*2,[1]])
    def z(u,v):
        a=min((1-abs(u))*w/2,edge)/edge; b=min((1-abs(v))*h/2,edge)/edge; r=math.sqrt(max(0,1-(1-a)**2))*math.sqrt(max(0,1-(1-b)**2)); c=0
        if n: c=bulge*(abs(math.sin(math.pi*(u+1)/2*n))**.55-1)*min(1,(1-abs(v))*h/2/.03)
        return T*r+c*r+.006*r*(1-u*u)*(1-v*v)
    return grid([[(u*w/2,v*h/2,z(u,v)) for u in U] for v in W],m)
def cyl(r,z0,z1,m,at=(0,0),n=20,b=.002): return lathe([(0,z0),(r-b,z0),(r,z0+b),(r,z1-b),(r-b,z1),(0,z1)],m,n,(*at,0))
def hrod(p,q,r,m,n=12): return tube([p,((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2),q],r,n,m)
def stool():
    p=Pile(); p+=lathe([(0,0),(.198,0),(.205,.006),(.203,.014),(.17,.024),(.11,.036),(.075,.052),(.058,.075),(.052,.10),(.052,.16),(.058,.165),(.058,.180),(.052,.185),(.050,.60),(.056,.606),(.056,.625),(.050,.632),(.050,.665),(.09,.690),(.150,.702),(.176,.706)],'chrome',36)
    B=[(.176,.700),(.186,.704)]+[(.186+.004*abs(math.sin(math.pi*i/8*4)),.704+.044*i/8) for i in range(1,8)]+[(.186,.748),(.176,.752)]; p+=lathe(B,'chromed',44)
    p+=lathe([(.178,.750),(.187,.757),(.190,.768),(.186,.781),(.174,.791),(.150,.797),(.10,.800),(.05,.800),(0,.799)],'red',44); p+=revolve([(.1865+.0035*math.cos(a),.758+.0035*math.sin(a)) for a in np.arange(8)/8*6.283],44,'white','z',close=True); return p
def bench(w=1.20,double=False):
    """one seat of a booth: looks along +x, back plane at x=0, y from 0 (aisle end) to w (wall)"""
    p=Pile(); d=.44
    p+=[slab(.02,d-.06,.03,w,0,.09,'black'),slab(0,d-.02,.02,w,.09,.36,'ered',.006)]
    for z in (.13,.17,.21): p+=[bar((d-.018,.05,z),(d-.018,w-.02,z),.006,.012,'chrome',.002),bar((.04,.018,z),(d-.06,.018,z),.006,.012,'chrome',.002)]
    p+=[slab(-.0,d,.012,w,.36,.40,'white',.010)]; p+=put(pillow(d-.02,w-.03,.085,'red',0,nu=10,nv=16,edge=.055),(d/2+.012,.012+w/2,.392),(1,0,0),(0,1,0))
    # leaning back rest with upright rolls
    a=math.radians(9); ex=(0,1,0); ey=(-math.sin(a),0,math.cos(a)); p+=put(pillow(w-.06,.56,.075,'red',9,.013,nv=12,edge=.045),(.052,.012+w/2,.745),ex,ey); p+=put(pillow(w-.03,.115,.085,'white',0,nu=16,edge=.05),(.012,.012+w/2,1.045),ex,ey)
    prof=[(-.02,.09),(.16,.09),(.145,.45),(.085,.70),(.035,1.0),(.030,1.085),(.0,1.105),(-.02,1.105)]; p+=[prism(prof,(0,2,1),0,.032,'white',.008)]
    e=[(.16,.10),(.145,.45),(.085,.70),(.035,1.0),(.028,1.085),(-.005,1.108)]; p+=[tube([(x+.002,.004,z) for x,z in crom(e,5)],.007,8,'chrome')]; p+=[slab(-.02,.045,.02,w,.40,1.075,'white',.01)]; return p
def table(w=.62,L=1.14):
    """booth table: middle of the wall end at the origin, reaching out to y=+L"""
    p=Pile(); R=[(-w/2,0.02)]+[(w/2,0.02)]+[(w/2-.09+.09*math.cos(a),L-.09+.09*math.sin(a)) for a in np.linspace(0,math.pi/2,8)]+[(-w/2+.09-.09*math.sin(a),L-.09+.09*math.cos(a)) for a in np.linspace(0,math.pi/2,8)]
    p+=[prism(R,(0,1,2),.716,.7495,'formica',.0015)]; A=np.array(R[1:]+R[:1]); C=np.array([0,L/2])
    for k,z in enumerate((.7215,.7328,.7441)):
        out=[]; 
        for x,y in A: v=np.array([x,y]); out.append((x+math.copysign(.0008,x),y+(.0008 if y>L/2 else 0),z))
        p+=[tube(out,.0058,8,'chrome')]
    p+=[slab(-w/2+.06,w/2-.06,.10,L-.15,.695,.716,'black')]
    y=L*.60; p+=[lathe([(0,0),(.215,0),(.222,.006),(.21,.016),(.13,.030),(.07,.048),(.042,.075),(.038,.10),(.038,.62),(.060,.66),(.10,.69),(.10,.697)],'chrome',32,(0,y,0))]; return p
def napkins():
    p=Pile(); w,d,h=.105,.085,.135; pr=rounded(w,d,.018,5); p+=[prism(pr,(0,1,2),.004,h,'chrome',.008),prism(rounded(w+.01,d+.01,.02,5),(0,1,2),0,.007,'chrome',.002)]
    for s in (-1,1): p+=[pic('napkin',(-s*w*.36,s*(d/2+.0008),.036),(s*w*.72,0,0),(0,0,.076),'print') if s<0 else pic('napkin',(w*.36,d/2+.0008,.036),(-w*.72,0,0),(0,0,.076),'print')]
    for s in (-1,1): p+=[slab(s*(w/2)-.001,s*(w/2)+.001,-.022,.022,.035,.115,'dark',.0004),slab(s*(w/2)-.003,s*(w/2)+.003,-.018,.018,.04,.11,'paper',.0008)]
    return p
def bottle(kind):
    p=Pile(); m='plasticred' if kind=='ketchup' else 'plasticyel'; p+=[lathe([(0,0),(.026,0),(.030,.004),(.030,.118),(.028,.128),(.021,.137),(.021,.146)],m,24),lathe([(.0235,.142),(.0235,.156),(.017,.162),(.010,.170),(.0045,.200),(.003,.202),(0,.202)],m,20)]
    X_,Y_,W_,H_=RECT[kind]; n=24; g=Mesh(); a=[2*math.pi*i/n-math.pi/2 for i in range(n+1)]; g.add([(.0304*math.cos(t),.0304*math.sin(t),z) for z in (.030,.105) for t in a],[[i,i+1,i+n+2,i+n+1] for i in range(n)],'print'); g.uv={i:[((X_+1+(W_-2)*((u*2)%n/n if u<n or c else 1))/2048,1-(Y_+(H_-1 if lo else 1))/2048) for u,lo,c in ((i,1,1),(i+1,1,0),(i+1,0,0),(i,0,1))] for i in range(n)}
    for i in range(n):      # the label twice round
        a0=(i*2%n)/n; b0=a0+2/n; g.uv[i]=[((X_+1+(W_-2)*t)/2048,1-(Y_+q)/2048) for t,q in ((a0,H_-2),(b0,H_-2),(b0,2),(a0,2))]
    p+=g; return p
def shaker(m):
    p=Pile(); p+=[lathe([(0,.002),(.016,.002),(.0175,.05),(.0165,.056),(0,.056)],m,14),lathe([(0,0),(.019,0),(.0205,.003),(.0205,.050),(.018,.062)],'ware',14),lathe([(.0195,.060),(.0195,.074),(.016,.082),(.008,.087),(0,.088)],'chrome',18)]; return p
def sugar():
    p=Pile(); p+=[lathe([(0,.004),(.030,.004),(.030,.085),(0,.088)],'salt',18),lathe([(0,0),(.032,0),(.035,.004),(.035,.105),(.030,.122)],'ware',18),lathe([(.033,.118),(.034,.122),(.034,.130),(.026,.142),(.010,.150),(.0,.151)],'chrome',22)]; p+=[tube([(.008,0,.146),(.018,0,.158),(.026,0,.164)],.0055,10,'chrome')]; return p
def menu(standing=True):
    p=Pile(); w,h=.13,.195
    if standing:
        for s in (-1,1): p+=[pic('card' if s<0 else 'cardback',(-w/2*(-s if s>0 else 1) if s<0 else w/2,s*.028,.0),(w if s<0 else -w,0,0),(0,-s*.026,h),'print')]
        for s in (-1,1): p+=[pic('cardback' if s<0 else 'card',(w/2 if s<0 else -w/2,s*.0272,.0),(-w if s<0 else w,0,0),(0,-s*.026,h),'print')]
    else: p+=[slab(-w/2,w/2,-h/2,h/2,0,.004,'paper',.0008),pic('card',(-w/2,-h/2,.0043),(w,0,0),(0,h,0),'print')]
    return p
def ashtray(): return one(lathe([(0,0),(.052,0),(.058,.006),(.060,.026),(.055,.028),(.050,.012),(0,.009)],'ware',24))
def caddy(x,y,z,a=0,full=True):
    """the group of things in the middle of a table"""
    g=Pile(); g+=napkins().at(0,0,0); g+=bottle('ketchup').at(-.105,.012,0,.4); g+=bottle('mustard').at(.105,-.006,0,-.7); g+=shaker('salt').at(-.048,-.078,0); g+=shaker('pepper').at(.0,-.082,0)
    if full: g+=sugar().at(.058,-.086,0,.8)
    return g.at(x,y,z,a)
def wallbox():
    """little song selector on the wall of a booth; looks to +y"""
    p=Pile(); w,h=.215,.200; q=[(-w/2,0),(w/2,0),(w/2,h*.72)]+[(w/2*math.cos(a)*1.,h*.72+h*.28*math.sin(a)) for a in np.linspace(.12,math.pi-.12,14)]+[(-w/2,h*.72)]; p+=[prism(q,(0,2,1),0,.075,'chrome',.012)]
    p+=[pic('wallbox',(.075,.0768,.045),(-.150,0,0),(0,0,.125),'printlit'),slab(-.09,.09,.074,.082,.012,.034,'chromed',.003)]
    for i in range(8): p+=[box(((i-3.5)*.021,.085,.023),(.015,.012,.014),'plasticred' if i%2 else 'china',.003,2)]
    return p
def counter():
    """body, top with ribbed chrome edge, foot rail and the shelves on the staff side"""
    p=Pile(); r=.20; a0,a1,b0,b1=CX0,CX1,CY0,CY1
    def outline(g,rr): x0,x1,y0,y1=a0+g,a1-g,b0+g,b1-g; n=8; q=[(x0+rr-rr*math.sin(t),y0+rr-rr*math.cos(t)) for t in np.linspace(math.pi/2,0,n)]+[(x1-rr+rr*math.sin(t),y0+rr-rr*math.cos(t)) for t in np.linspace(0,math.pi/2,n)]+[(x1,y1),(x0,y1)]; return q
    top=outline(0,r); xs=np.linspace(a0+r,a1-r,13)[1:-1]; k=[i for i,q in enumerate(top) if abs(q[0]-(a0+r))<1e-6][0]; top=top[:k+1]+[(x,b0) for x in xs]+top[k+1:]
    p+=[prism(top,(0,1,2),CTOP-.042,CTOP,'formica',.002)]
    edge=[q for q in top if q[1]<b1-1e-6]; edge=[(edge[0][0],b1)]+edge+[(edge[-1][0],b1)]
    for z in (CTOP-.036,CTOP-.0245,CTOP-.013,CTOP-.0035 if False else CTOP-.0045): p+=[tube([(x,y,z) for x,y in edge],.0062,8,'chrome')]
    p+=[bar((a0+.03,b1+.002,CTOP-.021),(a1-.03,b1+.002,CTOP-.021),.006,.040,'steel',.002)]
    # front skin: red enamel, a pressed steel field and chrome bands, all bent round the corners
    def wrap(g,rr,z0,z1,m):
        q=outline(g,rr)[:-2]; q=[(q[0][0],b1-.03)]+q+[(q[-1][0],b1-.03)]; L=[]
        for i,(x,y) in enumerate(q):
            L.append((x,y))
            if i+1<len(q) and abs(q[i+1][0]-x)>1:
                for t in np.linspace(0,1,13)[1:-1]: L.append((x+(q[i+1][0]-x)*t,y))
        return grid([[(x,y,z) for x,y in L] for z in (z0,z1)],m)
    p+=[wrap(.20,.10,0,.115,'black'),wrap(.155,.12,.115,.30,'ered'),wrap(.155,.12,.30,.80,'quilt'),wrap(.155,.12,.80,1.01,'ered')]
    for z,h in ((.120,.02),(.30,.022),(.80,.022),(.905,.012),(.87,.012),(.94,.012)):
        q=outline(.150,.122)[:-2]; q=[(q[0][0],b1-.03)]+q+[(q[-1][0],b1-.03)]; p+=[tube([(x,y,z) for x,y in q],h/2,8,'chrome')]
    # foot rail
    q=outline(.045,.16)[:-2]; q=[(x,y,.205) for x,y in q]; p+=[tube(q,.021,14,'chrome')]
    for x in [a0+.35+i*(a1-a0-.7)/9 for i in range(10)]: p+=[tube([(x,.345,.205),(x,.40,.20),(x,.46,.175)],.011,10,'chrome'),lathe([(0,0),(.028,0),(.028,.004),(.014,.010)],'chrome',14).moved(lambda A,x=x:A@rx(math.pi/2).T+V(x,.456,.176))]
    # staff side: steel posts, two shelves, a rail for towels
    x0,x1,y1=a0+.17,a1-.17,b1-.04; p+=[slab(x0,x1,.47,.48,.06,1.0,'steel',.001),slab(x0,x1,.48,y1,.08,.11,'steel',.004),slab(x0,x1,.48,y1-.04,.52,.545,'steel',.004),slab(x0,x1,.50,y1-.06,0,.08,'black')]
    for i in range(8): x=x0+.012+i*(x1-x0-.024)/7; p+=[slab(x-.012,x+.012,.48,y1,.11,1.008,'steel',.002)]
    return p
def stack(n,r=.105,m='china',g=.0085):
    p=Pile()
    for i in range(n): p+=lathe([(0,.004),(r*.55,0),(r*.60,.004),(r*.95,.016),(r,.019),(r*.985,.0215),(r*.62,.009),(0,.008)],m,28,(0,0,i*g))
    p+=lathe([(r*.955,.0165),(r*1.002,.0192),(r*.985,.0221),(r*.93,.0185)],'chinared',28,(0,0,(n-1)*g)); return p
def mug(m='china',fill=None):
    p=Pile(); p+=lathe([(0,0),(.030,0),(.033,.003),(.036,.012),(.041,.045),(.0425,.082),(.0405,.0845),(.0385,.082),(.036,.045),(.031,.014),(0,.010)],m,26)
    p+=[tube(crom([(.039,0,.070),(.055,0,.073),(.068,0,.058),(.066,0,.036),(.052,0,.022),(.037,0,.024)],4),.0052,10,m,sq=(1,1.5))]
    if fill: p+=lathe([(0,.068),(.0372,.068)],fill,26)
    return p
def tumbler(h=.125,r=.034,m='ware',flare=1.0): return one(lathe([(0,.006),(r*.72,.006),(r*.74,.0),(r*.80,.0),(r*.86,h*.4),(r*flare,h-.002),(r*flare-.001,h),(r*flare-.003,h-.002),(r*.82,h*.4),(r*.76,.008),(0,.008)],m,20))
def under():
    """dishes and boxes on the counter's shelves"""
    p=Pile(); r=np.random.default_rng(4); x0,x1=CX0+.3,CX1-.3
    for i in range(20):
        x=x0+(x1-x0)*(i+.5)/20; k=i%5
        if k==0: p+=[stack(14).at(x-.12,.68,.545),stack(9,.075).at(x+.09,.70,.545)]
        elif k==1:
            for a in range(3):
                for b in range(2): p+=mug().at(x-.12+a*.11,.62+b*.12,.545,r.random()*6)
        elif k==2: p+=[slab(x-.17,x+.17,.55,.86,.545,.67,'steel',.006),slab(x-.155,x+.155,.565,.845,.655,.672,'paper',.003)]
        elif k==3:
            for a in range(4):
                for b in range(3): p+=tumbler().at(x-.13+a*.085,.58+b*.085,.545)
        else: p+=[slab(x-.13,x+.13,.56,.82,.545,.76,'cork',.003),slab(x-.03,x+.03,.558,.822,.545,.7605,'paper',.001)]
        if k in (0,3): p+=[slab(x-.18,x+.18,.55,.88,.11,.36,'wood',.006),slab(x-.165,x+.165,.565,.865,.33,.362,'dark',.001)]
        if k in (1,): p+=[lathe([(0,0),(.13,0),(.145,.02),(.16,.30),(.165,.31),(.155,.31),(.14,.03),(0,.02)],'steel',26,(x,.70,.11))]
        if k==4: p+=[slab(x-.15,x+.15,.56,.86,.11,.33,'ecream',.02)]
    return p
def build():
    s=Pile(); b=Pile(); t=Pile(); c=Pile(); w=Pile(); small=Pile()
    for x,y in STOOLS: s+=stool().at(x,y,0)
    B=bench()
    for c0 in BOOTHS:
        for sx in (-1,1):
            q=B.at(0,0,0) if sx<0 else B.at(0,0,0,0)
            if sx>0: m=Pile(); m.q=q.q.moved(lambda A:A*V(-1,1,1)).flip(); m.uv={}; q=m
            # the open end looks to the aisle: turn the bench round so y grows towards the wall
            m=Pile(); m.q=q.q.moved(lambda A:A*V(1,-1,1)+V(c0+sx*.862,-Y+1.235,0)).flip(); b+=m
        t+=table().at(c0,-Y+.004,0); small+=caddy(c0,-Y+.20,.7495,math.pi/2 if False else 0); small+=wallbox().at(c0,-Y+.004,.765,0) if False else Pile(); small+=menu(True).at(c0-.20,-Y+.34,.7495,.25); small+=ashtray().at(c0+.19,-Y+.36,.7495) 
    for i,c0 in enumerate(BOOTHS): w+=wallbox().at(c0+.40 if False else c0,-Y+.016,.765)
    # move the caddies off the wall boxes
    c+=counter(); c+=under()
    r=np.random.default_rng(7)
    for i in range(6):
        x=-5.35+.37+1.48*i; small+=caddy(x,.80,CTOP,math.pi+r.normal()*.05)
        small+=menu(True).at(x+.33,.74,CTOP,.2+r.normal()*.2); small+=ashtray().at(x-.30,.70,CTOP)
    small+=menu(False).at(-3.0,.52,CTOP,.3); small+=menu(False).at(.9,.50,CTOP,-.2)
    return dict(stools=s,booths=b,tables=t,counter=c,small=small,wallbox=w)
