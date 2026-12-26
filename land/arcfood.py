"""What is eaten, drunk and won in the arcade: hot dogs, pretzels, pizza, cans, bags, plush animals. Every piece stands on y=0, its front looks along +z."""
from arckit import *
BUN='#d9964a'; CRUST='#b8692a'; TOYS=('bear','bunny','cat','penguin','frog','star','duck','octopus'); FOODS=('hotdog','pretzel','pizza','nachos','fries','popcorn','cone'); DRINKS=('soda','slush','shake','coffee','water')
def blob(k,c,r,mat,col,n=16,rx=0,ry=0,rz=0,low=8,vary=.02,flatten=0.,noise=0.,seed=1):
    """an ellipsoid; r: its three radii; flatten: how much its underside is pressed flat; noise: a crumbly surface"""
    n=(max(6,int(round(n*getattr(k,'fine',1.)))) if k.lod==0 else low); m=max(4,n//2+1); a=np.linspace(-PI/2,PI/2,m); b=np.linspace(0,2*PI,n+1); A,B_=np.meshgrid(a,b,indexing='ij'); D=np.stack([np.cos(A)*np.sin(B_),np.sin(A),np.cos(A)*np.cos(B_)],-1); r=np.array(r if hasattr(r,'__len__') else (r,)*3,float); P=D*r
    if noise and k.lod==0: g=np.random.default_rng(seed); w=1+noise*g.standard_normal((m,n+1)); w[:,-1]=w[:,0]; w[0]=w[0,0]; w[-1]=w[-1,0]; P*=w[...,None]
    if flatten: P[...,1]=np.maximum(P[...,1],-r[1]*(1-flatten))
    N=D/r; N/=np.linalg.norm(N,axis=-1)[...,None]
    i=(np.arange(m-1)[:,None]*(n+1)+np.arange(n)).ravel(); F=np.r_[np.stack([i,i+1,i+n+2],1),np.stack([i,i+n+2,i+n+1],1)]
    with k.at(*c,ry,rx,rz): k.raw(P.reshape(-1,3),N.reshape(-1,3),F,np.stack([B_,A],-1).reshape(-1,2)*.1/SIZE.get(mat,1.),k.tint(col,vary),mat)
# ---------------------------------------------------------------- plush animals, about .2 high
def eye(k,x,y,z,r,ry=0,sleepy=False):
    blob(k,(x,y,z),(r,r*1.12,r*.55),'gloss','#120e14',10,ry=ry,low=5); blob(k,(x+r*.30,y+r*.42,z+r*.42),(r*.30,r*.30,r*.2),'gloss','#ffffff',6,low=4) if k.lod==0 else None
def seam(k,pts,col): k.tube([V(*p) for p in pts],.0011,'cloth',col,4,near=True)
def smile(k,y,z,w,col='#2a1a20'): k.tube([V(w*math.sin(a)*1.0,y-w*.55*math.cos(a),z-.10*abs(w*math.sin(a))) for a in np.linspace(-1.2,1.2,7)],.0014,'cloth',col,4,near=True)
def cheeks(k,x,y,z,col='#ff8fae'): [blob(k,(g*x,y,z),(.0085,.006,.004),'cloth',col,8,ry=g*.6,low=4) for g in (-1,1)]
def bowtie(k,y,z,col):
    [k.shape([(0,.004),(g*.026,.016),(g*.030,0),(g*.026,-.016),(0,-.004)],.010,0,y,z,'cloth',col,.003) for g in (-1,1)]; blob(k,(0,y,z+.003),(.007,.008,.008),'cloth',col,8,low=4)
def plush(k,kind,x=0,y=0,z=0,s=1.,ry=0,rx=0,rz=0,col=None):
    """one of TOYS"""
    name=TOYS[kind%len(TOYS)]
    with k.at(x,y,z,ry,rx,rz,s):
        if name in ('bear','cat','bunny'):
            A,B_,C_={'bear':('#c98a52','#f1d9b4','#e2304f'),'cat':('#8f8aa8','#efeaf6','#ffb340'),'bunny':('#f4c8da','#fff6fa','#7d45ff')}[name]; A=col or A
            blob(k,(0,.062,0),(.056,.062,.050),'cloth',A,22); blob(k,(0,.060,.017),(.039,.046,.039),'cloth',B_,18); blob(k,(0,.146,.004),(.054,.049,.048),'cloth',A,24)
            blob(k,(0,.133,.040),(.024,.0185,.018),'cloth',B_,14); blob(k,(0,.142,.0565),(.0075,.0052,.005),'gloss','#2a161a' if name!='bunny' else '#ff6f9c',9,low=5); [eye(k,g*.0215,.153,.0465,.0066,g*.4) for g in (-1,1)]; smile(k,.134,.0575,.0085); cheeks(k,.034,.137,.038)
            [blob(k,(g*.050,.078,.022),(.019,.034,.019),'cloth',A,13,rx=-.75,rz=g*.55) for g in (-1,1)]; [blob(k,(g*.034,.021,.046),(.0215,.021,.034),'cloth',A,14,ry=g*.32) for g in (-1,1)]; [blob(k,(g*.0445,.022,.0755),(.0135,.0135,.005),'cloth',B_,10,ry=g*.32) for g in (-1,1)]
            if name=='bear': [blob(k,(g*.040,.186,0),(.0185,.0185,.010),'cloth',A,13) for g in (-1,1)]; [blob(k,(g*.040,.186,.0065),(.011,.011,.006),'cloth',B_,9) for g in (-1,1)]
            if name=='bunny': [blob(k,(g*.022,.222,-.004),(.0135,.046,.0085),'cloth',A,13,rz=-g*.20) for g in (-1,1)]; [blob(k,(g*.022,.222,.003),(.0075,.036,.004),'cloth','#ff9dbd',9,rz=-g*.20) for g in (-1,1)]; blob(k,(0,.045,-.052),.018,'cloth',B_,11)
            if name=='cat': [k.shape([(-.017,0),(.017,0),(g*.007,.034)],.012,g*.032,.180,0,'cloth',A,.004,rz=-g*.25) for g in (-1,1)]; [k.shape([(-.010,.003),(.010,.003),(g*.005,.025)],.003,g*.032,.180,.0075,'cloth','#ff9dbd',.001,rz=-g*.25) for g in (-1,1)]; k.tube([V(0,.03,-.045),V(.02,.032,-.075),V(.05,.05,-.080),V(.055,.085,-.070),V(.045,.100,-.066)],.0088,'cloth',A,8); [k.tube([V(g*.018,.134+q,.050),V(g*.052,.137+q*2.2,.042)],.0008,'cloth','#ffffff',3,near=True) for g in (-1,1) for q in (-.004,.003)]
            bowtie(k,.103,.046,C_)
        elif name=='penguin':
            blob(k,(0,.080,0),(.058,.080,.052),'cloth',col or '#2a3358',24); blob(k,(0,.072,.017),(.044,.062,.040),'cloth','#f8f8fb',18); [blob(k,(g*.017,.122,.033),(.021,.024,.020),'cloth','#f8f8fb',12) for g in (-1,1)]; [eye(k,g*.018,.124,.0515,.0062,g*.3) for g in (-1,1)]; blob(k,(0,.110,.056),(.0115,.0062,.013),'cloth','#ffa726',10); [blob(k,(g*.058,.078,.004),(.010,.040,.020),'cloth',col or '#2a3358',12,rz=g*.38) for g in (-1,1)]; [blob(k,(g*.026,.008,.030),(.021,.009,.030),'cloth','#ffa726',12,ry=g*.25) for g in (-1,1)]; cheeks(k,.036,.106,.042); k.turn([(.047,.098),(.053,.100),(.055,.107),(.053,.114),(.046,.116)],mat='cloth',col='#e2304f',n=20,cap=False); k.box(.017,.045,.009,.022,.062,.050,'cloth','#e2304f',.003,rx=.10)
        elif name=='frog':
            A=col or '#66c24a'; blob(k,(0,.056,0),(.062,.056,.054),'cloth',A,22); blob(k,(0,.050,.019),(.045,.041,.040),'cloth','#e8f6c8',17); blob(k,(0,.122,.004),(.060,.040,.048),'cloth',A,22); [blob(k,(g*.031,.160,.010),(.0195,.0195,.0185),'cloth',A,14) for g in (-1,1)]; [blob(k,(g*.031,.161,.0205),(.0135,.0135,.010),'cloth','#ffffff',12) for g in (-1,1)]; [eye(k,g*.031,.161,.0295,.0062) for g in (-1,1)]; smile(k,.121,.0525,.027); cheeks(k,.043,.114,.034)
            [k.tube([V(g*.050,.070,.020),V(g*.066,.040,.034),V(g*.060,.012,.050)],.0125,'cloth',A,9) for g in (-1,1)]; [k.tube([V(g*.040,.030,-.004),V(g*.076,.044,.012),V(g*.070,.014,.034),V(g*.074,.009,.060)],.0145,'cloth',A,9) for g in (-1,1)]; [blob(k,(g*.072,.010,.058),(.017,.0095,.017),'cloth',A,10,low=4) for g in (-1,1)]; [blob(k,(g*.060,.012,.050),.0128,'cloth',A,9,low=4) for g in (-1,1)]; [blob(k,(g*(.060+q*.012),.008,.062-abs(q)*.006),(.0062,.006,.009),'cloth','#a8e07a',8) for g in (-1,1) for q in (-1,0,1)]
        elif name=='star':
            A=col or '#ffd23c'; n=60 if k.lod==0 else 20; m=9 if k.lod==0 else 4; t=np.linspace(0,2*PI,n+1); R=.060*(1+.36*np.cos(5*t)+.05*np.cos(10*t)); q=np.linspace(-PI/2,PI/2,m); P=np.stack([np.stack([R*np.sin(t)*math.cos(a)**.75,.088+R*np.cos(t)*math.cos(a)**.75,0*t+.032*math.sin(a)],1) for a in np.clip(q,-PI/2+1e-4,PI/2-1e-4)]); surf(k,P,'cloth',A,(0,.088,0)); [eye(k,g*.018,.096,.029,.0072) for g in (-1,1)]; smile(k,.084,.032,.014); cheeks(k,.032,.086,.026,'#ff9a5a')
        elif name=='duck':
            A=col or '#ffd83a'; blob(k,(0,.054,-.006),(.058,.052,.066),'cloth',A,22); blob(k,(0,.132,.018),(.044,.043,.042),'cloth',A,22); blob(k,(0,.124,.062),(.021,.0075,.021),'cloth','#ff8f1f',14); blob(k,(0,.117,.056),(.016,.005,.015),'cloth','#e87410',12); [eye(k,g*.020,.143,.0515,.0068,g*.35) for g in (-1,1)]; [blob(k,(g*.054,.064,-.008),(.013,.028,.040),'cloth','#ffca1f',13,rx=.35,rz=g*.18) for g in (-1,1)]; blob(k,(0,.082,-.066),(.018,.012,.024),'cloth',A,11,rx=.7); [blob(k,(g*.024,.007,.040),(.021,.008,.029),'cloth','#ff8f1f',12,ry=g*.2) for g in (-1,1)]; k.tube([V(0,.172,.010),V(.003,.192,.004),V(.012,.200,.006)],.0042,'cloth',A,6); bowtie(k,.094,.050,CYAN)
        else:
            A=col or '#b06af0'; blob(k,(0,.112,0),(.062,.066,.058),'cloth',A,24); [eye(k,g*.021,.112,.054,.0080,g*.35) for g in (-1,1)]; smile(k,.097,.0575,.010); cheeks(k,.038,.098,.044)
            for i in range(8): a=PI/8+i*PI/4; q=V(math.sin(a),0,math.cos(a)); k.tube([q*.034+V(0,.066,0),q*.052+V(0,.034,0),q*.074+V(0,.012,0),q*.094+V(0,.013,0),q*.100+V(0,.026,0)],.0135,'cloth',A,9); blob(k,q*.100+V(0,.026,0),.0137,'cloth',A,9,low=4); [blob(k,q*r_+V(0,h_,0),(.0048,.0035,.0048),'cloth','#e8c8ff',6,low=3) for r_,h_ in ((.066,.004),(.082,.003))] if k.lod==0 else None
        if name not in ('star',): k.box(.0145,.020,.0012,.030,.020,-.050,'cloth','#ffffff',.0,near=True)
# ---------------------------------------------------------------- to eat
def paper(k,w,d,h,col='#e2304f',check=True):
    """a paper boat"""
    o=lambda s,y:[(a*s,y,b*s) for a,b in [*rrect(w,d,.02,4),rrect(w,d,.02,4)[0]]]; P=np.array([o(.80,.0005),o(.80,.0015),o(1.0,h),o(1.012,h+.0008),o(1.0,h-.001),o(.785,.003)]); surf(k,P[:4],'cloth','#fbf7ee',(0,h*.4,0),vary=0); surf(k,P[3:],'cloth','#fffdf6',(0,h*6,0),vary=0); k.shape(rrect(w*.80,d*.80,.016,4),.002,0,.002,0,'cloth','#fffdf6',.0,rx=PI/2)
    if check and k.lod==0:
        n=int((w+d)*2/.013); L=np.array(rrect(w,d,.02,4)); L=np.r_[L,L[:1]]; D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; at=lambda q:V(np.interp(q%D[-1],D,L[:,0]),0,np.interp(q%D[-1],D,L[:,1]))
        for i in range(n):
            for j in range(3):
                if (i+j)%2: continue
                q0,q1=at(i*D[-1]/n),at((i+1)*D[-1]/n); f=lambda q,t:q*(.80+.20*t)*1.006+V(0,.0015+(h-.0015)*t,0); c=V((q0+q1)[0]/2,0,(q0+q1)[2]/2); k.quad(f(q0,.05+j*.31),f(q1,.05+j*.31),f(q1,.36+j*.31),f(q0,.36+j*.31),'cloth',col,n=c/np.linalg.norm(c))
def hotdog(k):
    """lies along x"""
    n=19 if k.lod==0 else 8; t=np.linspace(-1,1,n); m=15 if k.lod==0 else 7
    for g in (-1,1):       # the two halves of the bun
        a=np.linspace(-.35,PI+.15,m); R=np.sqrt(np.clip(1-np.abs(t)**5,.02,1)); P=np.stack([np.stack([t*.080,.026*R*0+.021+R*(.0215*np.sin(b)-.004),g*(.0125+R*.0215*np.cos(b)*1.0)],1) for b in a]); surf(k,P,'plaincloth',BUN,(0,.018,g*.012),vary=0)
    blob(k,(0,.012,0),(.078,.012,.026),'plaincloth','#f0cf94',18); P=[V(u,.0345+.0035*math.sin(u*28),0) for u in np.linspace(-.084,.084,15 if k.lod==0 else 6)]; k.tube(P,.0125,'gloss','#a8431f',14); [blob(k,(g*.084,.0345+.0035*math.sin(g*.084*28),0),.0125,'gloss','#8f3416',12) for g in (-1,1)]
    k.tube([V(u,.0475+.0035*math.sin(u*28)-abs(math.sin(u*105))*.0012,.0078*math.sin(u*105)) for u in np.linspace(-.070,.070,70 if k.lod==0 else 14)],.0027,'gloss','#f2c019',7); k.tube([V(u,.0470+.0035*math.sin(u*28),.0070*math.sin(u*105+1.9)) for u in np.linspace(-.066,.066,60 if k.lod==0 else 10)],.0020,'gloss','#c81a22',6,near=True)
def pretzel(k,fine=True):
    """lies flat, about .15 across, the bow away from the eater"""
    t=np.linspace(0,1,(64 if fine else 34) if k.lod==0 else 22); c=np.array([(-.030,.052),(-.012,.018),(.012,-.006),(.046,-.040),(.066,-.022),(.060,.020),(.030,.050),(0,.058)]); c=np.r_[c,(c[:-1]*V(-1,1,0)[:2])[::-1]]; s=np.linspace(0,1,len(c)); from mathutils import Vector
    def cat(u):
        q=u*(len(c)-1); i=min(int(q),len(c)-2); f=q-i; p=[c[max(0,i-1)],c[i],c[i+1],c[min(len(c)-1,i+2)]]; return .5*(2*p[1]+(p[2]-p[0])*f+(2*p[0]-5*p[1]+4*p[2]-p[3])*f*f+(3*p[1]-p[0]-3*p[2]+p[3])*f**3)
    P=np.array([cat(u) for u in t]); r=np.interp(t,[0,.12,.5,.88,1],[.0075,.0100,.0150,.0100,.0075]); y=.0115+.009*np.exp(-((t-.13)/.05)**2); P3=np.stack([P[:,0],y,-P[:,1]],1); m=(12 if fine else 8) if k.lod==0 else 7; T=np.gradient(P3,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; S_=np.cross(T,V(0,1,0)); S_/=np.linalg.norm(S_,axis=1)[:,None]; U_=np.cross(S_,T); a=np.linspace(0,2*PI,m+1)
    Q=np.stack([P3+(S_*math.cos(b)+U_*math.sin(b)*.86)*r[:,None] for b in a]); N=np.stack([S_*math.cos(b)+U_*math.sin(b) for b in a]); i=(np.arange(m)[:,None]*len(t)+np.arange(len(t)-1)).ravel(); F=np.r_[np.stack([i,i+1,i+len(t)+1],1),np.stack([i,i+len(t)+1,i+len(t)],1)]; q=Q.reshape(-1,3); nn=N.reshape(-1,3); f=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]); F=F if (f*nn[F[:,0]]).sum()>0 else F[:,::-1]; k.raw(q,nn,F,q[:,[0,2]]*4,'#a4531a','gloss')
    if k.lod==0:
        g=np.random.default_rng(3)
        for _ in range(70 if fine else 18): j=g.integers(4,60 if fine else 30); b=g.uniform(.5,2.6); p=P3[j]+(S_[j]*math.cos(b)+U_[j]*math.sin(b)*.86)*r[j]; w=.0016+.0010*g.random(); k.box(w,w,w,*(p-V(0,w/2,0)),'gloss','#fffdf4',.0003,ry=g.random()*3,vary=0)
def pizza(k):
    """a slice; its tip towards the eater"""
    o=[(0,.085),(-.052,-.062),(-.030,-.071),(0,-.074),(.030,-.071),(.052,-.062)]; k.shape([(a,b) for a,b in o],.007,0,.0045,0,'plaincloth','#e2ac62',.002,rx=PI/2,vary=0); k.shape([(a*.90,b*.93-.001) for a,b in o],.0028,0,.0094,0,'gloss','#c23a1c',.001,rx=PI/2,vary=0); k.shape([(a*.84,b*.88-.002) for a,b in o],.0034,0,.0114,0,'gloss','#f3bf4e',.0014,rx=PI/2,vary=0); k.tube([V(a,.0125,-.068-.006*math.cos(a*30)) for a in np.linspace(-.054,.054,9)],.0125,'plaincloth',CRUST,12); [blob(k,(g*.054,.0125,-.0665),.0125,'plaincloth',CRUST,10) for g in (-1,1)]
    for a,b,r in ((-.020,-.030,.0145),(.021,-.036,.014),(.002,.006,.0140),(-.004,.042,.0105)): k.turn([(r,0),(r*1.02,.0016),(r*.88,.0024),(r*.5,.0016),(0,.0014)],a,.0130,b,'gloss','#b3261a',16,cap=False)
    g=np.random.default_rng(2); [blob(k,(g.uniform(-.03,.03)*(1-(b+.05)/.15),.0140,b),(.0035,.0014,.0022),'cloth','#3f7a2a',6,ry=g.random()*3,low=3) for b in np.linspace(-.05,.055,11)] if k.lod==0 else None; [blob(k,(g.uniform(-.03,.03)*(1-(b+.05)/.15),.0132,b),(.0055,.0012,.0045),'gloss','#ffe9a8',7,low=3) for b in np.linspace(-.045,.06,9)] if k.lod==0 else None
def chip(k,x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1.,col='#eab049'):
    with k.at(x,y,z,ry,rx,rz,s):
        m=7 if k.lod==0 else 3; pts=[]; P=[]
        for i in range(m+1):
            for j in range(m+1-i): u,v=i/m,j/m; w=1-u-v; p=np.array([-.030,-.018])*u+np.array([.030,-.018])*v+np.array([0,.034])*w; P.append((p[0],.0065*(1-(p[0]/.03)**2)-.004*(p[1]/.03)**2,p[1])); pts.append((i,j))
        ix={q:n for n,q in enumerate(pts)}; F=[(ix[i,j],ix[i+1,j],ix[i,j+1]) for i in range(m) for j in range(m-i)]+[(ix[i+1,j],ix[i+1,j+1],ix[i,j+1]) for i in range(m) for j in range(m-1-i)]; P=np.array(P); a=np.array(F); f=np.cross(P[a[:,1]]-P[a[:,0]],P[a[:,2]]-P[a[:,0]]); a=a if f[:,1].sum()>0 else a[:,::-1]; N=np.stack([P[:,0]*10,0*P[:,0]+1,P[:,2]*5],1); N/=np.linalg.norm(N,axis=1)[:,None]; k.raw(P,N,a,P[:,[0,2]],k.tint(col,.05),'plaincloth'); k.raw(P-V(0,.0012,0),-N,a[:,::-1],P[:,[0,2]],k.tint('#d09030',.05),'plaincloth')
def nachos(k):
    paper(k,.17,.12,.034,'#ffb340'); g=np.random.default_rng(8)
    for i in range(26 if k.lod==0 else 9): a=g.random()*6.28; r=g.random()**.6; chip(k,-.018+.048*r*math.cos(a),.010+.030*(1-r)*g.random()+.006*g.random(),.040*r*math.sin(a),g.random()*6,g.uniform(-.6,.6),g.uniform(-.5,.5),.80+.25*g.random())
    k.turn([(.020,.004),(.025,.036),(.0265,.036),(.0265,.034)],.052,0,.018,'gloss','#fbf7ee',18,cap=False); k.turn([(.0245,.031),(.018,.0325),(.008,.0322),(0,.0326)],.052,0,.018,'gloss','#f7a81c',18,cap=False); [blob(k,(-.02+g.uniform(-.03,.03),.041+.004*g.random(),g.uniform(-.02,.02)),(.013,.004,.009),'gloss','#f7a81c',9,low=5) for _ in range(5)]; [k.turn([(.0055,0),(.0055,.0022),(.0022,.0022),(.0022,.0005)],-.02+g.uniform(-.03,.03),.045,g.uniform(-.02,.02),'gloss','#4f9a34',10,rx=g.uniform(-.4,.4),cap=False,near=True) for _ in range(6)]
def fry(k,x=0,y=0,z=0,L=.075,ry=0,rx=0,rz=0):
    with k.at(x,y,z,ry,rx,rz): k.box(.0072,L,.0072,0,0,0,'plaincloth','#efbf52',.0012,vary=.08)
def fries(k):
    """a carton full of them"""
    w=.078; F=[(-w/2*.72,0),(w/2*.72,0),(w/2,.070),(w/2*.5,.062),(0,.058),(-w/2*.5,.062),(-w/2,.070)]; B_=[(-w/2*.72,0),(w/2*.72,0),(w/2,.070),(w/2*.6,.092),(0,.100),(-w/2*.6,.092),(-w/2,.070)]
    k.shape(F,.0016,0,0,.0185,'cloth','#e2304f',.0,rx=.10,vary=0); k.shape(B_,.0016,0,0,-.0185,'cloth','#e2304f',.0,rx=-.10,vary=0); [k.quad((g*w/2*.72,0,-.0185),(g*w/2*.72,0,.0185),(g*w/2,.070,.026),(g*w/2,.070,-.026),'cloth','#c41f3c',n=(g,0,0)) for g in (-1,1)]; k.quad((-.028,.001,-.018),(.028,.001,-.018),(.028,.001,.018),(-.028,.001,.018),'cloth','#c41f3c',n=(0,1,0)); pr(k,'returnart',.050,.024,0,.030,.0225,0,.10); g=np.random.default_rng(5)
    for i in range(34 if k.lod==0 else 10): fry(k,g.uniform(-.027,.027),.018+.022*g.random(),g.uniform(-.016,.016),.062+.030*g.random(),g.random(),g.uniform(-.20,.20),g.uniform(-.24,.24))
def kernel(k,x=0,y=0,z=0,s=1.,seed=0,n=7):
    g=np.random.default_rng(seed); [blob(k,V(x,y,z)+g.normal(size=3)*.0048*s,V(.0062,.0054,.0060)*s*(.8+.4*g.random()),'cloth',('#fff6dc','#fff0c0','#fffaf0')[j%3],n,low=4,vary=.03) for j in range((4 if n>6 else 3) if k.lod==0 else 1)]; blob(k,(x,y-.002,z),.0035*s,'cloth','#d79a34',5,low=3) if k.lod==0 and n>6 else None
def tub(k,full=True):
    P=[(.040,0),(.041,.002),(.058,.118)]; prwrap(k,'tub',P,n=30); k.turn([(.058,.118),(.0600,.1185),(.0600,.121),(.0570,.121),(.0395,.004),(0,.004)],mat='cloth',col='#fffaf0',n=30,cap=False)
    if full: g=np.random.default_rng(6); n=90 if k.lod==0 else 16; [kernel(k,.049*math.sqrt(q)*math.cos(i*2.4),.117+.030*(1-q)+.006*g.random(),.049*math.sqrt(q)*math.sin(i*2.4),1.05 if k.lod==0 else 2.2,i) for i,q in enumerate(np.linspace(.01,1,n))]
def cone(k):
    """soft ice cream; stands on its tip"""
    k.turn([(.004,0),(.007,.002),(.026,.105),(.031,.108),(.032,.122),(.028,.123)],mat='plaincloth',col='#d9964a',n=24,cap=False); [k.tube([V((.0072+(.0255-.0072)*q)*math.sin(a+g*q*2.6),.004+.100*q,(.0072+(.0255-.0072)*q)*math.cos(a+g*q*2.6)) for q in np.linspace(0,1,8)],.0011,'plaincloth','#b8732e',4,near=True) for a in np.linspace(0,2*PI,9)[:-1] for g in (-1,1)]
    n=130 if k.lod==0 else 36; t=np.linspace(0,1,n); a=t*2*PI*4.1; R=.0225*(1-t)**.75; k.tube(np.stack([R*np.cos(a),.126+.066*t,R*np.sin(a)],1),.0118 if k.lod==0 else .014,'gloss','#fff0dc',10); k.turn([(.026,.118),(.030,.124),(.022,.135),(.012,.165),(0,.178)],mat='gloss',col='#fff0dc',n=20,cap=False); blob(k,(0,.1965,0),(.0065,.012,.0065),'gloss','#fff0dc',9); g=np.random.default_rng(9)
    [k.rod(.0011,.0011,.007,*(V((.0225*(1-q)**.75+.0105)*math.sin(b),.126+.066*q,(.0225*(1-q)**.75+.0105)*math.cos(b))),'gloss',(PINK,CYAN,AMBER,LIME,'#ffffff')[i%5],5,rx=g.random()*3,rz=g.random()*3,near=True) for i,(q,b) in enumerate(zip(g.random(44)*.85,g.random(44)*6.28))]
# ---------------------------------------------------------------- to drink
def straw(k,x,y0,y1,z,col,bend=True): k.tube([V(x,y0,z),V(x*1.3,y1-.03,z)]+([V(x*1.6,y1-.012,z+.004),V(x*2.0,y1,z+.018)] if bend else [V(x*1.4,y1,z)]),.0034,'gloss',col,8); [k.tube([V(x*(1+.3*q),y0+(y1-.03-y0)*q,z),V(x*(1+.3*q),y0+(y1-.03-y0)*q+.004,z)],.0036,'gloss','#ffffff',8,near=True) for q in np.linspace(.62,.97,4)]
def soda(k): prwrap(k,'cup',[(.0290,0),(.0305,.003),(.0400,.108)],n=30); k.turn([(.028,.002),(0,.002)],mat='cloth',col='#ffffff',n=20,cap=False); k.turn([(.0415,.106),(.0425,.109),(.0425,.114),(.0395,.116),(.0385,.122),(.030,.124),(.008,.1235),(0,.1235)],mat='gloss',col='#f6f6f8',n=30,cap=False); [k.turn([(.004,0),(.003,.0015),(0,.0018)],.022*math.cos(a),.1238,.022*math.sin(a),'gloss','#f6f6f8',10,cap=False,near=True) for a in (.3,1.1,1.9)]; straw(k,-.007,.120,.190,0,'#ff3a5a')
def clear(k,fill,top,dome=False,straw_=None,ice=0,layer=None):
    """a see-through plastic cup; fill: colour inside, top: how high"""
    R=lambda h:.0275+.0125*h/.115; k.turn([(R(0)-.002,.002),(R(0)-.001,.003),(R(top)-.0016,top),(R(top)-.006,top+.0008),(0,top)],mat='gloss',col=fill,n=28,cap=False); k.turn([(R(0)-.002,0),(R(0),.001),(R(.115),.115)],mat='glass',col='#ffffff',n=26,cap=False); k.turn([(.0398,.112),(.0425,.113),(.0428,.117),(.0405,.118)],mat='gloss',col='#ffffff',n=30,cap=False); k.turn([(R(0)-.001,.0005),(0,.0005)],mat='gloss',col=fill,n=20,cap=False)
    if layer: k.turn([(R(h)-.0010,h) for h in np.linspace(layer[1],layer[2],3)],mat='gloss',col=layer[0],n=28,cap=False)
    if dome: k.turn([(.0405,.117),(.0395,.128),(.032,.144),(.018,.154),(.008,.156)],mat='glass',col='#ffffff',n=26,cap=False)
    else: k.turn([(.0405,.1165),(.039,.119),(0,.119)],mat='glass',col='#ffffff',n=26,cap=False)
    if straw_: straw(k,-.006,.03,.205,0,straw_)
def slush(k): clear(k,'#ff3d86',.112,True,'#1fd0ff',layer=('#3aa0ff',.004,.050)); blob(k,(0,.116,0),(.034,.026,.034),'gloss','#ff5c9a',22,noise=.025,flatten=.4); g=np.random.default_rng(4); [k.box(.004,.004,.004,.026*math.cos(a),.124+.010*g.random(),.026*math.sin(a),'gloss','#ffc4dc',.0006,ry=a,rx=a,near=True) for a in np.linspace(0,6.28,16)]
def shake(k):
    k.turn([(.034,0),(.036,.003),(.030,.010),(.010,.018),(.010,.026),(.022,.040),(.027,.075),(.036,.165),(.0385,.172)],mat='glass',col='#ffffff',n=28,cap=False); k.turn([(.004,.028),(.019,.041),(.0245,.075),(.0330,.158),(.020,.162),(0,.162)],mat='gloss',col='#ff9fc4',n=28,cap=False); k.turn([(.034,0),(.035,.0025),(.028,.009),(0,.012)],mat='gloss',col='#d8e6ee',n=24,cap=False)
    t=np.linspace(0,1,70 if k.lod==0 else 20); a=t*2*PI*2.8; k.tube(np.stack([.021*(1-t)**.8*np.cos(a),.166+.036*t,.021*(1-t)**.8*np.sin(a)],1),.0112,'gloss','#fffaf2',9); blob(k,(0,.168,0),(.026,.014,.026),'gloss','#fffaf2',16); blob(k,(0,.214,0),.0085,'gloss','#c8102a',14); k.tube([V(0,.221,0),V(.004,.236,.002),V(.012,.244,.004)],.0009,'gloss','#3f7a2a',4,near=True); straw(k,-.013,.06,.262,-.012,'#ff3a5a',False); g=np.random.default_rng(1); [k.rod(.0010,.0010,.006,.020*math.cos(b),.178+.012*g.random(),.020*math.sin(b),'gloss',(PINK,CYAN,AMBER,LIME)[i%4],5,rx=b,rz=b*2,near=True) for i,b in enumerate(np.linspace(0,6.1,16))]
def coffee(k): clear(k,'#9a6236',.104,False,'#1a1a20',layer=('#e8cfae',.070,.103)); g=np.random.default_rng(2); [k.box(.015,.015,.015,.017*math.cos(a),.094+.004*g.random(),.017*math.sin(a),'gloss','#d9b48e',.003,ry=a,rx=.3,rz=.3) for a in (.3,1.9,3.4,5.0)]; pr(k,'returnart',.040,.019,0,.056,.0342,0,-.105)
def waterbottle(k): k.turn([(.026,0),(.0305,.003),(.031,.010),(.029,.030),(.031,.040),(.031,.052)],mat='gloss',col='#cfe8f6',n=24); prwrap(k,'water',[(.0312,.052),(.0312,.102)],n=24); k.turn([(.031,.102),(.029,.112),(.031,.122),(.030,.136),(.020,.158),(.0125,.166),(.0125,.172)],mat='gloss',col='#cfe8f6',n=24,cap=False); k.turn([(.0145,.170),(.0148,.171),(.0148,.184),(.0135,.186),(0,.186)],mat='gloss',col='#1f7fd0',n=20,cap=False); [k.box(.0012,.013,.0016,.0148*math.sin(a),.171,.0148*math.cos(a),'gloss','#1a6ab0',.0,ry=a,near=True) for a in np.linspace(0,6.28,17)[:-1]]
def can(k,i): k.turn([(.022,.0015),(.0245,0),(.0262,.003),(.0322,.012)],mat='chrome',col='#dfe3e8',n=26,cap=True); prwrap(k,'can%d'%i,[(.0322,.012),(.0330,.016),(.0330,.104),(.0322,.108)],n=28); k.turn([(.0322,.108),(.0275,.118),(.0282,.1205),(.0270,.1215),(.0258,.1175),(0,.1172)],mat='chrome',col='#dfe3e8',n=26,cap=False); k.shape([(.008*math.cos(a)*.8,.011*math.sin(a)) for a in np.linspace(0,2*PI,11)[:-1]],.0012,0,.1188,.002,'chrome','#c4c8ce',.0,rx=PI/2,near=True); k.shape([(.0075*math.cos(a)*.9,.010*math.sin(a)) for a in np.linspace(0,2*PI,11)[:-1]],.0004,0,.1177,.014,'dark','#ffffff',.0,rx=PI/2,near=True)
def bag(k,i,w=.125,h=.172):
    """a bag of something crunchy, standing up"""
    a,b=(13,15) if k.lod==0 else (5,6); U,W=np.meshgrid(np.linspace(-1,1,a),np.linspace(-1,1,b)); puff=.024*np.clip(1-U**4,0,1)**.8*np.clip(1-np.abs(W)**5,0,1)*(1+.05*np.sin(U*7+W*5)); narrow=1-.055*np.clip(1-np.abs(W)**5,0,1)
    for g in (-1,1):
        P=np.stack([U*w/2*narrow,(W+1)*h/2,g*(puff+.0006)],-1); N=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); N/=np.linalg.norm(N,axis=-1)[...,None]+1e-12; N=N if N[...,2].sum()*g>0 else -N; j=(np.arange(b-1)[:,None]*a+np.arange(a-1)).ravel(); F=np.r_[np.stack([j,j+1,j+a+1],1),np.stack([j,j+a+1,j+a],1)]; F=F if g>0 else F[:,::-1]; k.raw(P.reshape(-1,3),N.reshape(-1,3),F,puv('bag%d'%i,(g*U.ravel()+1)/2,(W.ravel()+1)/2),'#ffffff','print')
def bar(k,i,L=.150,w=.042):
    """a chocolate bar in its wrapper, lying flat, along x"""
    a,b=(15,7) if k.lod==0 else (5,4); U,W=np.meshgrid(np.linspace(-1,1,a),np.linspace(-1,1,b))
    for g in (-1,1): h=.0080*np.clip(1-np.abs(U)**10,0,1)*np.clip(1-W**6,0,1); P=np.stack([U*L/2,.0085+g*h,-W*w/2],-1); N=np.cross(np.gradient(P,axis=1),np.gradient(P,axis=0)); N/=np.linalg.norm(N,axis=-1)[...,None]+1e-12; N=N if N[...,1].sum()*g>0 else -N; j=(np.arange(b-1)[:,None]*a+np.arange(a-1)).ravel(); F=np.r_[np.stack([j,j+1,j+a+1],1),np.stack([j,j+a+1,j+a],1)]; F=F if g>0 else F[:,::-1]; k.raw(P.reshape(-1,3),N.reshape(-1,3),F,puv('bar%d'%i,(U.ravel()+1)/2,(W.ravel()+1)/2),'#ffffff','print')
def token(k): k.turn([(.0125,0),(.0130,.0004),(.0130,.0018),(.0125,.0022),(.0108,.0022),(.0104,.0018),(0,.0018)],mat='chrome',col='#ffc84a',n=28,cap=True); k.shape([((.0078 if i%2==0 else .0034)*math.sin(i*PI/5),(.0078 if i%2==0 else .0034)*math.cos(i*PI/5)) for i in range(10)],.0006,0,.0020,0,'chrome','#ffe08a',.0,rx=PI/2)
def tray(k):
    """what is ordered comes on this"""
    k.shape(rrect(.36,.26,.035,5),.004,0,.004,0,'gloss','#26233f',.001,rx=PI/2); edge(k,rrect(.36,.26,.035,5),.002,[(0,0),(.007,.004),(.012,.016),(.009,.018),(.003,.007),(0,.004)],'gloss','#26233f',smooth=True); k.shape(rrect(.32,.22,.02,4),.0008,0,.0066,0,'cloth','#fbf7ee',.0,rx=PI/2,vary=0); pr(k,'napkin',.09,.112,.105,.0074,.0,0,-PI/2)
ALL={**{'af_'+n:f for n,f in dict(hotdog=hotdog,pretzel=pretzel,pizza=pizza,nachos=nachos,fries=fries,popcorn=tub,cone=cone,soda=soda,slush=slush,shake=shake,coffee=coffee,water=waterbottle,tray=tray,token=token).items()},'af_chip':lambda k:chip(k),'af_fry':lambda k:fry(k),'af_kernel':lambda k:kernel(k,0,.006,0,1.2),'af_boat':lambda k:paper(k,.19,.11,.026),**{'af_can%d'%i:(lambda k,i=i:can(k,i)) for i in range(6)},**{'af_bag%d'%i:(lambda k,i=i:bag(k,i)) for i in range(6)},**{'af_bar%d'%i:(lambda k,i=i:bar(k,i)) for i in range(4)},**{'at_%d'%i:(lambda k,i=i:plush(k,i)) for i in range(8)}}
