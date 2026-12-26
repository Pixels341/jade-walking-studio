"""The back of the small hatchback: two doors side by side that swing open to the sides, long lamps in chrome frames, chrome handles, lamps and plate in the bumper, and the room for luggage behind the seats.
Half of everything is built (x >= 0); gate_L and gate_R are the two doors."""
from kit2 import *; from parts import ell
from trim3 import orient
def toward(g,c): return orient(g,c).flip()                                          # the middle face looks at c
GAP=.0026; HB=V(.684,1.704,.80); ZL=.984                                          # seam, hinge line, height of the chrome line
def fil(pts,n=9):
    """closed outline with true round corners: (a, b, radius) for each corner"""
    P=[np.array(p[:2],float) for p in pts]; o=[]
    for i,(x,z,r) in enumerate(pts):
        b=P[i]; u=P[i-1]-b; v=P[(i+1)%len(P)]-b; lu,lv=np.linalg.norm(u),np.linalg.norm(v); u/=lu; v/=lv; h=math.acos(float(np.clip(u@v,-1,1)))/2; k=min(r/math.tan(h),lu*.499,lv*.499); r=k*math.tan(h); m=unit(u+v); c=b+m*(r/math.sin(h)); a0=b+u*k-c; a1=b+v*k-c; w=math.acos(float(np.clip(a0@a1/(r*r),-1,1)))
        o+=[c+(a0*math.sin((1-s)*w)+a1*math.sin(s*w))/math.sin(w) for s in np.linspace(0,1,n)]
    return [tuple(q) for q in o]
EDGE=[*bend([(0,.612),(.30,.612),(.560,.612),(.652,.680),(.657,.72)],.055,6),*crom([(.664,.790),(.661,.860),(.647,.910),(.623,.938),(.613,.956),(.611,.978),(.598,.997),(.560,1.013),(.528,1.062),(.513,1.150),(.503,1.225),(.488,1.268),(.455,1.293),(.36,1.301),(.20,1.305),(0,1.306)],5)]
DG=Outline(EDGE,(0,2)); HOLE=Outline([(-.05,.612),*[tuple(p) for p in EDGE],(-.05,1.306)],(0,2))
WG=bend([(.25,1.008),(.044,1.008),(.042,1.266),(.25,1.271),(.450,1.256),(.466,1.15),(.486,1.009),(.25,1.008)],.034,5)[:-1]        # window of a door
LAMP=Outline(fil([(.609,.924,.056),(.616,.752,.058),(.208,.768,.050),(.204,.910,.066)],12),(0,2)); LC=(.522,.838)     # tail lamp, middle of its round part
BUMP=Outline(fil([(.626,.572,.026),(.636,.500,.028),(.284,.507,.018),(.280,.558,.026)],9),(0,2))              # long lamp in the bumper
NAME='PEPPERMINT'
def curve_y(x): return 1.738-.120*(np.abs(x)/.6)**2.5                               # where the bodywork passes under the glass
def foot(x): return 1.735-.135*(np.minimum(np.abs(x),.555)/.555)**2.5                  # the lower edge of the glasshouse, seen from above
def lipd(z): return lerp(.066,.047,float(smooth((z-.944)/.050)))                     # how deep the frame round the opening lies behind the outside
def fine(m,sd,cond,xs,zs):
    """smaller faces inside a shape, so that its round corners come out round"""
    ids,_=m.split(sd,m.where(cond))
    for k,V_ in ((0,xs),(2,zs)):
        for a in V_: i,o=m.split(lambda P:P[:,k]-a,ids); ids=i+o
def prep(m,L):
    """lamps, handle and plate bed, cut into the bodywork before the doors are"""
    K=L['skin']; rear=lambda c:c[:,1]>1.50; inw=V(0,1,0)
    fine(m,lambda P:LAMP(P)-.004,lambda c:rear(c)&(c[:,2]>.70)&(c[:,2]<.96)&(c[:,0]>.15)&(c[:,0]<.68),[*np.linspace(.206,.282,8),.31,.35,.40,.45,.50,*np.linspace(.536,.616,8)],[*np.linspace(.752,.812,7),.838,*np.linspace(.864,.924,7)]); fine(m,lambda P:BUMP(P)-.003,lambda c:rear(c)&(c[:,2]>.46)&(c[:,2]<.60)&(c[:,0]>.24)&(c[:,0]<.70),[.283,.291,.302,.32,.38,.44,.50,.56,.600,.612,.624,.634],np.linspace(.503,.569,9)); fine(m,lambda P:np.abs(DG(P))-.005,lambda c:rear(c)&(c[:,2]>.59)&(c[:,2]<.76)&(c[:,0]>.45)&(c[:,0]<.72),np.linspace(.53,.66,10),np.linspace(.612,.720,9))
    cl=lambda c:rear(c)&(c[:,2]>.70)&(c[:,2]<.96)&(c[:,0]>.17)&(c[:,0]<.66); rim(m,LAMP,cl,-.0155,0,.0065,'chrome'); s=lambda P:LAMP(P)+.0155; i=cut(m,s,cl); L['tailglass']=m.copy(i,m='redlens'); a,b=m.split(lambda P:s(P)+.0025,i); m.recess(a+b,lambda P:P-inw*.030*np.clip(-s(P)/.0025,.1,1)[:,None],'chrome','gloss')
    cb=lambda c:rear(c)&(c[:,2]>.46)&(c[:,2]<.60)&(c[:,0]>.24)&(c[:,0]<.70); rim(m,BUMP,cb,-.0055,0,.0035,'chrome'); t=lambda P:BUMP(P)+.0055; i=cut(m,t,cb); L['bumpglass']=m.copy(i,m='clear'); a,b=m.split(lambda P:t(P)+.0025,i); m.recess(a+b,lambda P:P-inw*.024*np.clip(-t(P)/.0025,.1,1)[:,None],'gloss','gloss')
    cup=Outline(bend([(.080,.897),(.116,.897),(.118,.846),(.080,.842),(.042,.846),(.044,.897),(.080,.897)],.020,5)[:-1],(0,2)); pocket(m,cup,lambda c:rear(c)&(c[:,2]>.80)&(c[:,2]<.94)&(c[:,0]<.17),-inw,.017,'paint','paint',.014,.05)
    bed=Outline(bend([(-.02,.563),(.166,.563),(.184,.548),(.180,.404),(-.02,.404)],.014),(0,2)); i=cut(m,bed,lambda c:rear(c)&(c[:,2]>.36)&(c[:,2]<.60)&(c[:,0]<.26)); m.recess(i,lambda P:np.stack([P[:,0],np.minimum(P[:,1],1.842-.018*(P[:,0]/.18)**2),P[:,2]],1),'paint','paint')
def yout(L):
    """depth of the outside of a door at a place seen from behind, over body and glass in one"""
    K,S=L['skin'],L['house']; memo={}
    def f(x,z):
        k=(round(float(x),4),round(float(z),4))
        if k not in memo: x_,z_=k; w=float(smooth((z_-.944)/.050)); a=K.rear(max(0,x_),min(z_,.944))[1]; b=S.rear(min(max(0,x_),.535 if z_<1.05 else .515),min(max(z_,.998),1.304))[1]; memo[k]=lerp(a,b,w)
        return memo[k]
    return f
def cut_gates(m,Q,L,G):
    """takes the doors out of body and glasshouse and opens the floor behind the seats"""
    L['house']=G.skin(); s=m.where(lambda c:(c[:,2]>.90)&(c[:,1]>1.05)&(c[:,1]<1.76)&(c[:,0]<.80)); s,_=m.split(lambda P:P[:,1]-curve_y(P[:,0]),s); s,_=m.split(lambda P:1.172-P[:,1],s); s,_=m.split(lambda P:P[:,0]-shelf(P[:,1],G),s); m.drop(s); s=m.where(lambda c:(c[:,2]>.93)&(c[:,1]>1.50)&(c[:,1]<curve_y(c[:,0])-1e-4)&(c[:,0]>.45)&(c[:,0]<.72)); s,_=m.split(lambda P:DG(P)-GAP,s); m.drop(s)
    s=m.where(lambda c:(c[:,1]>1.50)&(c[:,2]>.59)&(c[:,2]<1.01)&(c[:,0]<.72)&((c[:,2]<.90)|(c[:,1]>curve_y(c[:,0])-1e-4))); ins,rest=m.split(lambda P:DG(P)+GAP,s); strip,rest=m.split(lambda P:DG(P)-GAP,rest); g=m.copy(ins); L['gate_rims']=[edge(m,ins,DG,-GAP)]; L['hole_rims']=[edge(m,rest,DG,GAP)]; m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:(c[:,1]>1.20)&(c[:,2]>.95)&(c[:,2]<1.33)&(c[:,0]<.60)); ins,rest=Q.split(lambda P:DG(P)+GAP,s); strip,rest=Q.split(lambda P:DG(P)-GAP,rest); g.merge(Q.copy(ins)); L['gate_rims'].append(edge(Q,ins,DG,-GAP)); L['hole_rims'].append(edge(Q,rest,DG,GAP)); Q.drop(ins); Q.drop(strip); L['gate']=g; L['panes']['back']=HOLE
def shelf(y,G): return np.minimum(.618,G.bx(np.clip(y,-.6,1.6))-.036)
def quad(q,a,b,c,d,mat):
    if np.linalg.norm(np.cross(b-a,d-a))+np.linalg.norm(np.cross(c-b,d-b))>1e-9: q.add([a,b,c,d],[[0,1,2,3],[3,2,1,0]],mat)
def ring_(q,pts,r,mat,n=8,sq=(1,1)): q.merge(tube(np.vstack([pts,pts[:1]]),r,n,mat,cap=False,sq=sq))
def lens(K,sd,x0,x1,z0,z1,nx,nz,deep,parts,h):
    """what lies behind a lamp glass: one smooth sheet, cut into fields. parts: (shape, material), the first that fits counts"""
    g=toward(grid(np.array([[K.rear(x,z,-deep) for x in np.linspace(x0,x1,nx)] for z in np.linspace(z0,z1,nz)]),'gloss'),(.4,3,.8)); _,o=g.split(sd,range(len(g.F))); g.drop(o); left=[i for i,f in enumerate(g.F) if len(f)]
    for f,mat in parts: i,left=g.split(f,left); g.paint(i,mat)
    g=g.clean(); P=g.arr(); g.P=[p for p in P+V(0,1,0)*h(P)[:,None]]; return g
def tail(L):
    """tail lamp: a round lamp with a yellow middle, two bent fields next to it, then a dark one with a small white strip"""
    K=L['skin']; q=Mesh(); r=lambda P:np.hypot(P[:,0]-LC[0],P[:,2]-LC[1]); band=lambda a,b:(lambda P:np.maximum(a-r(P),r(P)-b)); inner=lambda f:(lambda P:np.maximum(f(P),P[:,0]-LC[0]-.030)); strip=lambda P:np.maximum(np.abs(P[:,0]-.2455)-.0075,np.abs(P[:,2]-.838)-.031)
    F=[(band(-1,.0265),'amber'),(band(.0265,.0315),'gloss'),(band(.0315,.0660),'tailglow'),(inner(band(.0660,.0735)),'gloss'),(inner(band(.0735,.1120)),'tailglow'),(inner(band(.1120,.1195)),'gloss'),(inner(band(.1195,.1590)),'red'),(inner(band(.1590,.1665)),'gloss'),(strip,'reverse'),(lambda P:0*P[:,0]-1,'redlens2')]
    up=lambda d,a,b,t:t*np.sqrt(np.clip(1-((d-(a+b)/2)/((b-a)/2))**2,0,1))*((d>a)&(d<b))
    def h(P): d=r(P); i=P[:,0]<LC[0]+.030; return .010*np.sqrt(np.clip(1-(d/.0265)**2,0,1))+up(d,.0315,.0660,.011)+i*(up(d,.0735,.1120,.010)+up(d,.1195,.1590,.010))+.007*(strip(P)<-.0005)
    q.merge(lens(K,lambda P:LAMP(P)+.0172,.203,.617,.748,.926,150,66,.0185,F,h)); g=L['tailglass']; i,_=g.split(lambda P:strip(P)-.002,range(len(g.F))); g.paint(i,'clear'); q.merge(g); return q
def bumplamp(L):
    K=L['skin']; q=Mesh(); a=lambda P:np.maximum(P[:,0]-.392,.300-P[:,0]); c=lambda P:np.maximum(P[:,0]-.480,.398-P[:,0]); e=lambda P:.486-P[:,0]; wave=lambda P:.0022*np.cos(P[:,2]*2*math.pi/.0125)
    q.merge(lens(K,lambda P:BUMP(P)+.0066,.278,.638,.498,.574,110,34,.013,[(a,'amber'),(c,'redlens2'),(e,'tailglow'),(lambda P:0*P[:,0]-1,'gloss')],lambda P:wave(P)*((P[:,0]>.300)))); b=L['bumpglass']; i,_=b.split(lambda P:.395-P[:,0],range(len(b.F))); b.paint(i,'redlens'); q.merge(b); return q
def text_on(q,C_,f,word,x0,step,z,size=.031):
    for i,t in enumerate(word): q.merge(C_.text(t,size,'chrome',tuple(f(x0-i*step,z)),(-1,0,0),(0,0,1),depth=.0030))
def doors(L,G,mint):
    """the two doors, ready to hang: the half that is the same on both, and what only one of them has"""
    import cabin as C_
    K,S=L['skin'],L['house']; Y=yout(L); g=Mesh(); g.merge(L['gate']); g.merge(L['panes_glass']['back']); re=lambda x,z,o=0:K.rear(abs(x),z,o)*V(1 if x>=0 else -1,1,1); wi=lambda x,z,o=0:V(x,S.rear(x,z)[1]+o,z)
    # ---- the inside: one sheet of grey trim, with the window and a pocket
    w=lambda z:float(smooth((z-.944)/.050)); thick=lambda z:lerp(.054,.034,w(z)); X=np.linspace(0,.672,58); Z=np.linspace(.604,1.312,64); I=toward(grid(np.array([[V(x,Y(x,z)-thick(z),z) for x in X] for z in Z]),'greyleather'),(.25,-3,.9)); every=range(len(I.F)); _,o=I.split(lambda P:DG(P)+.0125,every); I.drop(o)
    win=Outline(WG,(0,2)); i=cut(I,lambda P:win(P)-.004,lambda c:c[:,2]>.98); E=[(np.array(I.P[a]),np.array(I.P[b])) for a,b in I.boundary(i)]; I.drop(i)
    for a,b in E: f=lambda p:V(p[0],S.rear(float(np.clip(p[0],0,.52)),float(p[2]))[1]-.004,p[2]); quad(g,a,b,f(b),f(a),'satin')
    e=np.array([V(p[0],Y(*p)-thick(p[1])-.001,p[1]) for p in WG[::2]]); ring_(g,e,.0065,'satin',8,(.8,1.5))
    pk=Outline(bend([(.36,.905),(.520,.905),(.536,.700),(.36,.690),(.150,.690),(.150,.880),(.36,.905)],.040,5)[:-1],(0,2)); rim(I,pk,lambda c:(c[:,2]>.64)&(c[:,2]<.95),-.012,0,.006,'greyleather'); pk2=lambda P:pk(P)+.012; i=cut(I,pk2,lambda c:(c[:,2]>.64)&(c[:,2]<.95)); I.recess(i,lambda P:P+V(0,.014,0)*np.clip(-pk2(P)/.008,.1,1)[:,None],'satin','carpet')
    B=[(np.array(I.P[a]),np.array(I.P[b])) for a,b in I.boundary([k for k,f in enumerate(I.F) if len(f)])]; B=[e for e in B if max(abs(DG(np.array(e))+.0125))<2e-3]; A0=np.array([e[0] for e in B]); D0=np.array([e[1]-e[0] for e in B]); xz=V(1,0,1); l=np.maximum(1e-12,((D0*xz)**2).sum(1)); g.merge(I.clean())
    def near(p): t=np.clip((((p-A0)*xz)*D0).sum(1)/l,0,1); c=A0+D0*t[:,None]; return c[np.argmin((((c-p)*xz)**2).sum(1))]
    for R_,top in zip(L['gate_rims'],(0,1)):
        for a,b in R_:
            c,d=near(a),near(b); m1,m2=lerp(a,c,.62)*V(1,0,1)+V(0,lerp(a[1],c[1],.62),0),lerp(b,d,.62); m1=lerp(a,c,.62); quad(g,a,b,m2,m1,'gloss' if top else 'paint'); quad(g,m1,m2,d,c,'rubber')
    xs=np.linspace(0,.616,64); dk=lambda x,y:float(K.top(x,y)[2]); band=grid(np.array([[V(x,curve_y(x)+.003,dk(x,curve_y(x)+.003)-.0002) for x in xs],[V(x,lerp(curve_y(x),foot(x),.5),dk(x,lerp(curve_y(x),foot(x),.5))) for x in xs],[V(x,foot(x)+.0015,dk(x,foot(x))) for x in xs],[V(x,foot(x)+.0010,.975) for x in xs],[V(x,foot(x)-.0005,.9945) for x in xs]]),'paint'); toward(band,(.2,3,2.2)); _,o=band.split(lambda P:DG(P)+GAP,range(len(band.F))); band.drop(o); g.merge(band.clean())
    # ---- lamp, handle with its lock, chrome line, wiper, thin wires in the window
    g.merge(tail(L)); hz=.869; p=lambda x,o:re(x,hz,0)+V(0,o,0); T=np.linspace(.010,.152,15); g.merge(tube(np.array([p(x,.024+.004*math.sin(math.pi*(x-.010)/.142)) for x in T]),.0052+.0036*np.sin(np.linspace(.35,math.pi-.35,15)),12,'chrome',sq=(1.25,.85)))
    for x in (.030,.132): g.merge(tube([p(x,-.004),p(x,.012),p(x,.024)],[.0085,.0070,.0065],10,'chrome'))
    g.merge(revolve([(.0005,.004),(.0085,.004),(.0100,.002),(.0100,-.01)],22,'chrome','y').moved(lambda A:A+re(.080,.857,-.012))); g.merge(box(re(.080,.857,-.0070),(.0016,.002,.009),'shut',.0004,1))
    ln=[V(x,foot(x)+.0055,ZL) for x in np.linspace(.0040,.5880,40)]+[V(.5985,1.6050,ZL),V(.6055,1.5995,ZL)]; g.merge(tube(np.array(ln),.0078,8,'chrome',sq=(1.25,.75)))
    g.merge(tube(np.array([wi(.052,.997,.010),wi(.070,1.004,.020),wi(.150,1.016,.021),wi(.250,1.024,.018)]),[.011,.0085,.0060,.0045],8,'satin')); g.merge(revolve([(.0005,.016),(.012,.016),(.014,.012),(.0145,-.006)],20,'gloss','y').moved(lambda A:A+wi(.052,.998,.006))); g.merge(tube(np.array([wi(x,1.0185+.012*(x-.06),.0075) for x in np.linspace(.062,.392,14)]),.0040,6,'rubber')); g.merge(tube(np.array([wi(x,1.0215+.012*(x-.06),.0125) for x in np.linspace(.100,.360,12)]),.0032,6,'satin'))
    for z in np.linspace(1.050,1.236,10): xs=[x for x in np.linspace(.05,.482,40) if win(np.array([[x,0,z]]))[0]<-.012]; g.merge(tube(np.array([wi(x,z,-.0068) for x in np.linspace(xs[0],xs[-1],12)]),.00055,3,'wire',cap=False))
    # ---- what shows only while it stands open: catch, strap, two hinges
    c=V(.0045,Y(.004,.80)-.030,.80); g.merge(box(c,(.004,.030,.080),'steel',.002)); g.merge(box(c+V(-.0004,.002,0),(.004,.014,.034),'shut',.002)); g.merge(tube(np.array([V(x,Y(x,.940)-.052-.016*math.sin(math.pi*(x-.06)/.14)**.5,.940) for x in np.linspace(.060,.200,12)]),.0075,8,'satin',sq=(.8,1.3)))
    for z in (.700,.888): x=float(np.interp(z,[.70,.888],[.655,.654])); y=Y(x-.02,z); g.merge(box((x-.028,y-.052,z),(.060,.016,.040),'satin',.005)); g.merge(revolve([(.0005,.026),(.0085,.026),(.0090,.024),(.0090,-.024),(.0085,-.026),(.0005,-.026)],16,'satin','z').moved(lambda A:A+V(x-.002,y-.056,z)))
    a,b=Mesh(),Mesh(); on=lambda x,z:re(x,z,.0004); text_on(a,C_,on,NAME[:5],.0265+4*.0470,.0470,.7230); text_on(b,C_,on,NAME[5:],-.0265,.0470,.7230)
    zs=np.linspace(.618,1.300,40); fl=np.array([[V(x,Y(0,z)-thick(z)-o,z) for z in zs] for x,o in ((.012,.0005),(.008,.0035),(-.014,.0045),(-.016,.0030))]); f=grid(fl,'rubber'); a.merge(f); a.merge(f.copy(range(len(f.F))).flip())      # flap of the left door behind the gap in the middle
    p_=re(.500,.690,.0005); u=re(.485,.690)-re(.515,.690); n=np.cross(unit(u),(0,0,1)); mint(a,p_,u,(0,0,1),.052,'chrome',.004,'gloss'); out=[]
    for s,extra in ((1,a),(-1,b)): h=Mesh(); h.merge(g if s>0 else g.mirrored()); h.M=[t+('_L' if s>0 else '_R') if t in ('amber','led','ledred') else t for t in h.M]; h.merge(extra); out.append(h)
    return out
def trim(L,q,one,G):
    """what stays on the car: lamps and plate in the bumper, the chrome line on to the side windows, the frame round the opening"""
    import tag
    K=L['skin']; Y=yout(L); q.merge(bumplamp(L)); bed=lambda x,z,o=0:V(x,1.842-.018*(x/.18)**2+o,z); tag.put(one,bed,.4780,.268,'tag_b',.003,.008,True); one.merge(box((0,1.856,.5560),(.150,.020,.007),'gloss',.002))
    w=lambda z:float(smooth((z-.944)/.050)); P=np.array(dense(EDGE,2)); T=np.gradient(P,axis=0); N=np.stack([-T[:,1],T[:,0]],1); N/=np.linalg.norm(N,axis=1)[:,None]; N[0]=(0,1); N[-1]=(0,-1); Yp=np.array([Y(*p) for p in P]); at=lambda e,o:np.array([V(max(0,x+n[0]*e),y-o(z),z+n[1]*e) for (x,z),n,y in zip(P,N,Yp)])
    for R_ in L['hole_rims'][:1]:
        for a,b in R_: f=lambda p:V(p[0],Y(p[0],p[2])-lipd(p[2]),p[2]); quad(q,a,b,f(b),f(a),'paint')
    rows=[at(0,lipd),at(.010,lambda z:lipd(z)+.001),at(.026,lambda z:lipd(z)+.001),at(.028,lambda z:lipd(z)+.004),at(.028,lambda z:lerp(.112,.062,w(z)))]
    for i,m_ in enumerate(('paint','satin','satin','greyleather')): f=grid(np.array(rows[i:i+2]),m_); q.merge(f); q.merge(f.copy(range(len(f.F))).flip())
    i=q.where(lambda c:(c[:,1]>1.2)&(c[:,2]>.945)&(np.abs(DG(c))<.032)); [q.M.__setitem__(k,'gloss') for k in i if q.M[k]=='paint']
    q.merge(tube(at(.015,lambda z:lipd(z)-.0045),.0078,7,'rubber',cap=False)); L['frame']=rows[-1]
    for z in (.700,.888): q.merge(box((.634,Y(.64,z)-.058,z),(.030,.022,.044),'satin',.005))
    side=[G.at(y,lerp(float(G.bz(y))+.014,ZL,float(smooth((y-1.44)/.10))),.003) for y in np.linspace(.974,1.577,26)]; q.merge(tube(np.array(side),.0066,8,'chrome',sq=(.9,1.2)))
def cargo(L,q,G):
    """floor, side trim and the backs of the rear seats"""
    K=L['skin']; F=L['frame']; zf=.640; yb=1.178; R=F[(F[:,0]>.05)]; o=np.argsort(R[:,2]); lo=[p for p in F if p[2]<.975]; Zs=np.array([p[2] for p in lo]); k0=int(np.argmin(Zs+np.array([0 if p[0]<.5 else 1 for p in lo])*0)); side=np.array([p for p in lo if p[2]>=zf-.0005]); xi=lambda z:float(np.interp(z,side[:,2],side[:,0])); yi=lambda z:float(np.interp(z,side[:,2],side[:,1])); ytop=lambda y:float(shelf(np.array([y]),G)[0])
    zt=.952; Zg=np.concatenate([np.linspace(zf,.76,12),np.linspace(.775,zt,14)]); Tg=np.linspace(0,1,44)
    def wall(z,t):
        y=lerp(yb,yi(z),t); far=min(xi(z),.640); free=max(float(smooth((y-1.622)/.060)),float(smooth((z-.700)/.055))); x=lerp(.496,lerp(min(.606,far),far,float(smooth((t-.75)/.25))),free); k=float(smooth((z-.89)/.06)); return V(lerp(x,min(ytop(y),x) if t<.98 else x,k),y,z)
    W=toward(grid(np.array([[wall(z,t) for t in Tg] for z in Zg]),'greycloth'),(-3,1.4,.9)); pk=Outline(bend([(1.42,.900),(1.560,.900),(1.565,.775),(1.42,.770),(1.270,.770),(1.270,.900),(1.42,.900)],.026,5)[:-1],(1,2)); every=lambda c:c[:,0]>0; rim(W,pk,every,-.010,0,.006,'greyleather'); pin=lambda P:pk(P)+.010; i=cut(W,pin,every); W.recess(i,lambda P:P+V(.034,0,0)*np.clip(-pin(P)/.008,.1,1)[:,None],'satin','carpet'); q.merge(W)
    top=[wall(zt,t) for t in Tg]; up=[V(p[0]+.012,p[1],K.top(min(p[0]+.012,.70),p[1])[2]-.001) for p in top]; g=grid(np.array([top,up]),'greyleather'); q.merge(g); q.merge(g.copy(range(len(g.F))).flip())
    fl=[V(wall(zf,t)[0],wall(zf,t)[1],zf) for t in Tg]; g=toward(grid(np.array([[V(p[0]*u,lerp(yb,lerp(yi(zf)+.0,float(np.interp(p[0]*u,[r[0] for r in F[:len(F)//3]],[r[1] for r in F[:len(F)//3]])),1),t),zf) for u in np.linspace(0,1.0,12)] for p,t in zip(fl,Tg)]),'carpet'),(0,1.4,9)); q.merge(g)
    s=[V(x,float(np.interp(x,[r[0] for r in F[:len(F)//3]],[r[1] for r in F[:len(F)//3]])),zf) for x in np.linspace(0,.555,24)]; q.merge(toward(grid(np.array([[p+V(0,a,b) for p in s] for a,b in ((-.075,.0005),(-.073,.0045),(-.004,.0045),(.004,.0010))]),'greyleather'),(0,1.7,9)))
    for a in (-.058,-.040,-.022): q.merge(tube(np.array([p+V(0,a,.0050) for p in s[:-1]]),.0016,5,'bumper',cap=False))
    # ---- backs of the seats, in two halves, with straps; a lamp and a hook on the side
    q.merge(box((.300,1.186,.800),(.602,.030,.330),'greycloth',.004,3)); q.merge(box((.300,1.1705,.962),(.602,.030,.018),'greyleather',.004,3)); q.merge(box((.0,1.2005,.800),(.006,.004,.322),'shut',.001,1)); q.merge(box((.300,1.2015,.900),(.050,.006,.030),'satin',.003)); q.merge(tube(np.array([(x,1.205+.008*math.sin(math.pi*(x-.27)/.06),.872) for x in np.linspace(.27,.33,9)]),.0035,6,'red2',sq=(.6,1.6)))
    p=wall(.925,.84); q.merge(box(p+V(-.004,0,0),(.010,.050,.020),'gloss',.003)); q.merge(box(p+V(-.0085,0,0),(.004,.042,.014),'white',.002)); p=wall(.735,.90); q.merge(tube(np.array([p+V(-.002,0,.012),p+V(-.022,0,.006),p+V(-.024,0,-.010),p+V(-.010,0,-.014)]),.0040,7,'satin'))
