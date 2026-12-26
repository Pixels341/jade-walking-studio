"""Body shell. Car frame: x to the driver's left, y backwards, z up (metres)."""
from geo import *
AX=1.46; R=.372          # axle distance from the middle, tyre radius
YF,YR=-AX,AX
# ---- main lines, measured from the side view
crest_z=pch([-2.30,-2.12,-2.0,-1.8,-1.46,-1.05,-.65,0,.6,1.0,1.46,1.85,2.15,2.36],[.80,.835,.870,.930,.978,1.004,1.020,1.034,1.048,1.070,1.098,1.104,1.090,1.070])
mid_z=pch([-2.30,-2.2,-2.0,-1.755,-1.494,-.943,-.8,.7,1.26,1.72,2.1,2.36],[.805,.838,.917,.985,1.028,1.071,1.074,1.078,1.158,1.142,1.112,1.090])
wide=pch([-2.1,-1.8,-1.46,-1.05,-.65,0,.6,1.0,1.46,1.85,2.1,2.3],[.895,.915,.930,.912,.898,.896,.904,.930,.950,.934,.905,.86])
sill=pch([-2.1,-1.2,-1.0,1.0,1.2,2.2],[.19,.165,.150,.150,.18,.225])
def crest_x(y): return wide(y)-pch([-2.1,-1.6,-.8,.6,1.2,2.2],[.085,.105,.125,.125,.14,.10])(y)
def top(x,y):
    c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.4)
# ---- control net
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y))
    pts=[(w-.060,zb),(w-.012,zb+.05),(w,.40),(w+.004,.58),(w+.002,.74),(w-.016,zc-.135),(w-.050,zc-.055),(xc+.012,zc-.006)]
    P=[V(a,y,b) for a,b in pts]
    for f in (.88,.72,.52,.30,.12,0): P.append(V(xc*f,y,float(top(xc*f,y))))
    return P
def end_col(x,front):
    if front:
        z=[.185,.265,.40,.55,.655,.735,.795,.828]; yc=[-2.285,-2.335,-2.30,-2.322,-2.318,-2.286,-2.245,-2.165]
        bow=[.05,.05,.065,.075,.085,.10,.11,.12]; k=abs(x)/.80
        P=[V(x*(1.0 if i<5 else 1-.012*(i-4)),yc[i]+bow[i]*k**2.1*1.55,z[i]+(.012*k if i>4 else 0)) for i in range(8)]
        ys={0:-1.86,.30:-1.84,.58:-1.79,.78:-1.70}[x]; 
    else:
        z=[.235,.33,.48,.63,.80,.885,.985,1.075]; yc=[2.23,2.345,2.42,2.436,2.432,2.392,2.362,2.335]
        bow=[.10,.09,.08,.075,.07,.07,.07,.075]; k=abs(x)/.80
        P=[V(x*(1 if i<5 else 1-.01*(i-4)),yc[i]-bow[i]*k**2.2,z[i]) for i in range(8)]
        ys={0:1.92,.30:1.90,.58:1.86,.78:1.78}[x]
    E=P[-1]
    for f in (.88,.72,.52,.30,.12,0):
        xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f)
        if x==0: xx=0
        P.append(V(xx,yy,float(top(xx,yy))))
    return P
def corner_col(front):
    if front:
        z=[.185,.265,.40,.55,.655,.735,.805,.848]; xs=[.850,.895,.905,.902,.897,.884,.862,.832]; ys=[-2.035,-2.075,-2.065,-2.055,-2.04,-2.02,-1.995,-1.955]; sp=-1.58
    else:
        z=[.235,.33,.48,.62,.79,.89,.99,1.082]; xs=[.825,.875,.900,.908,.905,.888,.862,.812]; ys=[2.02,2.10,2.17,2.20,2.205,2.185,2.165,2.13]; sp=1.66
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]
    for f in (.88,.72,.52,.30,.12,0):
        xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.30,.58,.78)]+[corner_col(True)]+[side_col(y) for y in (-1.78,-1.50,-1.18,-.80,-.40,0,.40,.78,1.12,1.44,1.72,1.94)]+[corner_col(False)]+[end_col(x,False) for x in (.78,.58,.30,0)]
    C=np.array(cols).transpose(1,0,2); nv,nu=C.shape[:2]            # levels, columns
    m=V(-1,1,1); C=np.concatenate([C[:,1:2]*m,C,C[:,-2:-1]*m],1); C=np.concatenate([2*C[:1]-C[1:2],C,C[-2:-1]*m],0)
    def basis(t): return np.array([(1-t)**3,3*t**3-6*t**2+4,-3*t**3+3*t**2+3*t+1,t**3])/6
    def params(n,dens):
        o=[]
        for i in range(n-1):
            k=dens[i]; o+=[(i,j/k) for j in range(k)]
        return o+[(n-2,1.)]
    L=np.linalg.norm(np.diff(C[4,1:-1],axis=0),axis=1); du=[max(6,int(round(l/.020))) for l in L]
    Lv=np.linalg.norm(np.diff(C[1:-1,11],axis=0),axis=1); dv=[max(3,int(round(l/.020))) for l in Lv]
    pu=params(nu,du); pv=params(nv,dv); Bu=np.zeros((len(pu),nu+2)); Bv=np.zeros((len(pv),nv+2))
    for r,(i,t) in enumerate(pu): Bu[r,i:i+4]=basis(t)
    for r,(i,t) in enumerate(pv): Bv[r,i:i+4]=basis(t)
    S=np.einsum('vi,uj,ijk->vuk',Bv,Bu,C); S[:,0,0]=S[:,-1,0]=0; S[-1,:,0]=0
    shell.rows=S[:4].copy(); q=grid(S,'paint',flip=False); return q
# ---- side details, as offsets outwards
ridge=lambda y:.327+(y+.915)/1.795*.075
def side_push(A):
    x,y,z=A.T; o=np.zeros(len(A)); s=smooth((x-.70)/.08)
    for c in (YF,YR):                                   # wheel-arch flares
        r=np.hypot(y-c,z-R); a=smooth((z-.24)/.10); o+=a*(.020*(1-smooth((r-.415)/.075))+.010*np.exp(-((r-.50)/.09)**2))
    zr=ridge(y); f=smooth((y+.98)/.22)*(1-smooth((y-.70)/.26)); up=np.clip((z-zr)/.20,0,1); dn=np.clip((zr-z)/.105,0,1)
    o+=f*np.where(z>zr,.040*(1-up)**2,.040-.068*dn)
    o-=f*.016*np.exp(-((z-.60)/.10)**2)                 # hollow above it
    g=smooth((y+1.0)/.2)*(1-smooth((y-1.0)/.2)); o+=g*.010*np.where(z>.765,np.clip(1-(z-.765)/.10,0,1),np.clip(1-(.765-z)/.05,0,1))
    o=np.where((z<.232)&(np.abs(y)<1.06),np.maximum(o,.0)+.012,o) if False else o
    return np.stack([x+o*s,y,z],1)
def dome(y): return pch([-2.2,-1.9,-1.4,-.85],[.27,.285,.315,.385])(y)
def top_push(A):
    x,y,z=A.T; a=np.abs(x); w=smooth((y+2.16)/.40)*(1-smooth((y+.80)/.06)); t=smooth((dome(y)+.055-a)/.055); n=smooth((z-.78)/.06)
    o=w*n*(.022*t-.006*smooth((a-dome(y))/.05)*(1-smooth((a-.62)/.12)))
    # deck: slight ducktail
    o+=n*.018*smooth((y-2.05)/.25)*(1-smooth((a-.70)/.12))
    return np.stack([x,y,z+o],1)
def rear_push(A):
    x,y,z=A.T; b=smooth((y-2.0)/.12); o=np.zeros(len(A))
    o+=.030*np.where(z<.835,np.clip(1-(.835-z)/.16,0,1),np.clip(1-(z-.835)/.028,0,1))*b      # ledge under the lamps
    return np.stack([x*(1+.0*o),y+o*smooth((y-2.1)/.12),z],1)
def nose_push(A):
    x,y,z=A.T; b=1-smooth((y+2.08)/.10); a=np.abs(x)
    o=.026*np.where(z<.655,np.clip(1-(.655-z)/.13,0,1),np.clip(1-(z-.655)/.03,0,1))*(1-smooth((a-.60)/.22)); return np.stack([x,y-o*b,z],1)
def push(A): return nose_push(rear_push(top_push(side_push(A))))
LINES={}
# ---- driver's and passenger's door: outline seen from the side (y,z), hinge at the front edge
DOOR_F=crom([(-.60,1.035),(-.655,.99),(-.690,.90),(-.700,.75),(-.690,.55),(-.672,.38),(-.665,.262)],6)
DOOR_R=crom([(.705,1.045),(.745,.96),(.795,.82),(.805,.70),(.775,.52),(.715,.375),(.60,.300),(.40,.278),(0,.264),(-.4,.256),(-.665,.262)],6)
DOOR=np.concatenate([[(-.585,1.20)],DOOR_F,DOOR_R[::-1][1:],[(.69,1.20)]]); HINGE=V(.845,-.685,0); GAP=.0026
def door_sd(P):
    """distance to the door outline, negative inside"""
    q=np.asarray(P)[:,1:3]; best=np.full(len(q),9.); ins=np.zeros(len(q),bool)
    for p,r in zip(DOOR,np.roll(DOOR,-1,0)):
        d=r-p; t=np.clip(((q-p)@d)/(d@d),0,1); e=q-(p+t[:,None]*d); best=np.minimum(best,np.hypot(e[:,0],e[:,1]))
        if d[1]!=0: k=(p[1]>q[:,1])!=(r[1]>q[:,1]); ins^=k&(q[:,0]<(q[:,1]-p[1])/d[1]*d[0]+p[0])
    return np.where(ins,-best,best)
def rim(m,ids,off):
    """edges of a patch that run along the door outline"""
    e=m.boundary(ids); A=np.array([m.P[a] for a,b in e]); C=np.array([m.P[b] for a,b in e]); k=(np.abs(door_sd(A)-off)<8e-4)&(np.abs(door_sd(C)-off)<8e-4); return np.stack([A[k],C[k]],1)
def build():
    m=shell(); allf=lambda:[i for i in range(len(m.F)) if m.F[i]]
    # creases first, so they run along edges
    s=m.where(lambda c:(c[:,0]>.7)&(np.abs(c[:,1])<1.15)&(c[:,2]<.6)); m.split(lambda P:P[:,2]-ridge(P[:,1]),s)
    s=m.where(lambda c:(c[:,0]>.7)&(np.abs(c[:,1])<1.15)&(c[:,2]<.9)&(c[:,2]>.6)); m.split(lambda P:P[:,2]-.765,s)
    m.split(lambda P:P[:,2]-.835,m.where(lambda c:(c[:,1]>1.95)&(c[:,2]>.7)&(c[:,2]<.95)))
    m.split(lambda P:P[:,2]-.655,m.where(lambda c:(c[:,1]<-1.95)&(c[:,2]>.5)&(c[:,2]<.8)))
    m.split(lambda P:np.abs(P[:,0])-dome(P[:,1]),m.where(lambda c:(c[:,2]>.8)&(c[:,1]<-.75)&(c[:,1]>-2.15)&(c[:,0]<.5)))
    m.split(lambda P:np.abs(P[:,0])-dome(P[:,1])-.055,m.where(lambda c:(c[:,2]>.8)&(c[:,1]<-.75)&(c[:,1]>-2.15)&(c[:,0]<.55)))
    m.P=[p for p in push(m.arr())]
    A=m.arr(); side=lambda c:c[:,0]>.62; surf={'front':A[(A[:,1]<-1.80)&(A[:,2]<.835)][:,[0,2,1]],'rear':A[(A[:,1]>1.95)&(A[:,2]<1.08)][:,[0,2,1]],'side':A[(A[:,0]>.60)&(np.abs(A[:,1])<2.1)&(A[:,2]<crest_z(A[:,1])-.01)][:,[1,2,0]],'top':A[(A[:,2]>.80)&(A[:,0]<.80)]}
    base=shell.rows
    # ---- wheel openings
    for yc in (YF,YR):
        s=m.where(lambda c:(c[:,0]>.55)&(np.hypot(c[:,1]-yc,c[:,2]-R)<.52)&(c[:,2]<.95)); i,_=m.split(lambda P:np.hypot(P[:,1]-yc,P[:,2]-R)-.412,s)
        e=[ (a,b) for a,b in m.boundary(i) if abs(math.hypot(m.P[a][1]-yc,m.P[a][2]-R)-.412)<2e-3 and abs(math.hypot(m.P[b][1]-yc,m.P[b][2]-R)-.412)<2e-3]
        m.drop(i); mp={}
        for a,b in e:                                    # rolled lip then dark liner
            for v in (a,b):
                if v not in mp:
                    p=m.P[v]; d=V(0,yc-p[1],R-p[2]); d/=np.linalg.norm(d); m.P.append(p+V(-.010,0,0)+d*.010); m.P.append(p+V(-.045,0,0)+d*.010); mp[v]=(len(m.P)-2,len(m.P)-1)
            for k,mt in ((0,'paint'),(1,'liner')):
                A,B=(a,b) if k==0 else (mp[a][0],mp[b][0]); m.F.append([B,A,mp[a][k],mp[b][k]][::-1]); m.M.append(mt)
    F=lambda c:(c[:,1]<-1.86); 
    # ---- stripes
    st=[(.043,.255)]
    for a,b in st:
        s=m.where(lambda c:(c[:,0]<.4)); s,_=m.split(lambda P:P[:,0]-b,s); s,_=m.split(lambda P:a-P[:,0],s); m.paint(m.where(lambda c:~((c[:,1]>2.0)&(c[:,2]<.835)),s),'stripe')
    # ---- front openings (seen from the front: x,z)
    fr=m.where(F); front={}
    def fcut(name,polys):
        ids=[]
        for p in polys: ids+=m.poly(p,(0,2),m.where(F))
        m.paint(ids,'cut:'+name)              # later cuts split these faces, so remember them by tag
    fcut('upper',[[(-.01,.782),(.468,.782),(.60,.682),(-.01,.672)]])
    fcut('lamp',[[(.482,.780),(.872,.802),(.862,.735),(.835,.712),(.614,.682)]])
    fcut('lower',[[(-.01,.527),(.45,.527),(.50,.505),(.605,.400),(.605,.296),(-.01,.284)]])
    fcut('lowband',[[(.605,.400),(.80,.418),(.845,.322),(.605,.296)]])
    fcut('slot',[[(.80,.418),(.792,.552),(.856,.580),(.885,.36),(.845,.322)]])
    fcut('slit',[[(.548,.556),(.792,.552),(.800,.520),(.600,.532)],[(.548,.556),(.856,.580),(.792,.552)]])
    for n in ('upper','lamp','lower','lowband','slot','slit'): front[n]=[i for i,t in enumerate(m.M) if t=='cut:'+n and m.F[i]]
    # ---- lamp glass keeps the body surface
    lines={}; parts={'lampglass':m.copy(front['lamp'],m='lens')}
    back=lambda d:(lambda P:P+np.stack([-.25*d*smooth((P[:,0]-.5)/.4),np.full(len(P),d),0*P[:,0]],1))
    m.recessn(front['upper'],.055,'gloss','grille')
    lo=[i for k in ('lower','lowband','slot','slit') for i in front[k]]
    hid=set(front['slit']); m.recessn(front['slit'],.028,'gloss','grille'); big=[i for i in lo if i not in hid]; m.recessn(big,.070,'gloss','grille')
    m.recessn(front['lamp'],.060,'gloss','lampbowl')
    # ---- tail
    B=lambda c:c[:,1]>1.98
    tl=m.poly([(.365,.992),(.80,1.012),(.875,1.002),(.905,.94),(.880,.872),(.84,.866),(.392,.872)],(0,2),m.where(B)); parts['tailglass']=m.copy(tl,m='redlens')
    fwd=lambda d:(lambda P:P+np.stack([-.25*d*smooth((P[:,0]-.5)/.4),np.full(len(P),-d),0*P[:,0]],1))
    m.recessn(tl,.040,'gloss','tailbowl')
    pl=m.poly([(-.01,.742),(.345,.742),(.415,.560),(-.01,.560)],(0,2),m.where(B)); m.recess(pl,lambda P:P+np.stack([0*P[:,0],-.030*smooth((.742-P[:,2])/.05)-.004,0*P[:,0]],1),'paint','paint')
    d=m.where(lambda c:(c[:,1]>1.80)&(c[:,2]<.60)); d,_=m.split(lambda P:P[:,2]-(.530-.62*np.maximum(0,2.395-P[:,1])),d); m.recess(d,lambda P:P+np.stack([-.012*smooth((P[:,0]-.6)/.2),np.full(len(P),-.014),0*P[:,0]],1),'satin','satin')
    # ---- side lamps
    def quad(ps): return m.poly(ps,(1,2),m.where(side))
    a=quad([(-1.925,.565),(-1.868,.565),(-1.905,.392),(-1.955,.392)]); m.recess(a,lambda P:P+V(.004,0,0),'amber','amber')
    a=quad([(1.832,.640),(1.872,.640),(1.932,.488),(1.905,.488)]); m.recess(a,lambda P:P+V(.004,0,0),'red','red')
    # ---- cockpit
    ck=crom([(0,-.835),(.30,-.825),(.56,-.785),(.715,-.70),(.752,-.55),(.756,-.2),(.752,.3),(.735,.62),(.690,.80),(.60,.865),(.30,.875),(0,.875)],6)
    LINES['cockpit']=ck
    T=lambda c:c[:,2]>.90
    s=m.where(lambda c:(c[:,2]>.90)&(c[:,1]>-1.0)&(c[:,1]<1.05))
    def sd(P,c=ck):
        q=P[:,:2]; best=np.full(len(q),9.); sg=np.ones(len(q))
        for p,r in zip(c[:-1],c[1:]):
            d=r-p; t=np.clip(((q-p)@d)/(d@d),0,1); e=q-(p+t[:,None]*d); D=np.hypot(e[:,0],e[:,1]); k=D<best-1e-9; best=np.where(k,D,best); sg=np.where(k,np.sign(d[0]*(q[:,1]-p[1])-d[1]*(q[:,0]-p[0])),sg)
        return -best*sg
    hole,rest=m.split(sd,s); m.drop(hole); band,_=m.split(lambda P:sd(P)-.022,rest); m.recess(band,lambda P:P+V(0,0,.004),'satin','satin')
    # ---- soft-top cover panel behind the seats
    tc=[(0,.93),(.30,.925),(.55,.905),(.66,.93),(.672,1.02),(.655,1.25),(.60,1.52),(.52,1.665),(.30,1.70),(0,1.71)]; tcv=crom(tc,5); s=m.where(lambda c:(c[:,2]>.95)&(c[:,1]>.86)&(c[:,1]<1.85)&(c[:,0]<.8))
    b,_=m.split(lambda P:np.abs(sd(P,tcv))-.013,s); m.recess(b,lambda P:P+V(0,0,-.010),'satin','satin')
    ins=m.where(lambda c:(c[:,2]>.95)&(sd(c,tcv)<-.012),[i for i in m.where(lambda c:(c[:,2]>.95)&(c[:,1]>.86)&(c[:,1]<1.85)&(c[:,0]<.8))])
    # ---- hood vent
    v=m.poly([(-.01,-1.455),(.205,-1.44),(.262,-1.285),(.235,-1.225),(-.01,-1.225)],(0,1),m.where(lambda c:(c[:,2]>.9)&(c[:,1]<-1.1)&(c[:,1]>-1.6))); m.recess(v,lambda P:P+V(0,0,-.028),'gloss','grille')
    # ---- shut lines
    gap=lambda n:(lambda P:P-V(0,0,0)-n(P))
    inx=lambda P:np.stack([np.full(len(P),.009),0*P[:,0],0*P[:,0]],1); inz=lambda P:np.stack([0*P[:,0],0*P[:,0],np.full(len(P),.009)],1)
    def shut(curve,ax,cond,n,w=.0055):
        ids=m.line(curve,ax,w,m.where(cond)); m.recess(ids,gap(n),'shut','shut')
    sideup=lambda c:(c[:,0]>.70)
    s=m.where(lambda c:(c[:,0]>.70)&(np.abs(c[:,1])<1.1)&(c[:,2]>.20)); ins,rest=m.split(lambda P:door_sd(P)+GAP,s); strip,rest=m.split(lambda P:door_sd(P)-GAP,rest)
    door=m.copy(ins); lines['door']=door; lines['door_rim']=rim(m,ins,-GAP); lines['body_rim']=rim(m,rest,GAP); m.drop(ins); m.drop(strip)
    hood=crom([(0,-2.085),(.25,-2.062),(.47,-1.985),(.62,-1.86),(.70,-1.68),(.735,-1.40),(.748,-1.05),(.742,-.80)],6); shut(hood,(0,1),lambda c:(c[:,2]>.78)&(c[:,1]<-.7),inz)
    fas=crom([(-1.80,.945),(-1.835,.88),(-1.895,.76),(-1.930,.655),(-1.925,.602),(-1.895,.590),(-1.83,.590)],6); shut(fas,(1,2),lambda c:(c[:,0]>.70)&(c[:,1]<-1.7),inx)
    deck=crom([(.655,1.74),(.700,1.95),(.715,2.10),(.700,2.24)],6); shut(deck,(0,1),lambda c:(c[:,2]>1.0)&(c[:,1]>1.6),inz)
    sl=crom([(-1.03,.236),(-.5,.232),(.3,.232),(1.03,.240)],8); shut(sl,(1,2),lambda c:(c[:,0]>.70)&(c[:,2]<.4),lambda P:np.stack([np.full(len(P),.006),0*P[:,0],0*P[:,0]],1),.007)
    rb=crom([(1.79,.650),(1.95,.658),(2.02,.690),(2.10,.765),(2.17,.845)],6); shut(rb,(1,2),lambda c:(c[:,0]>.70)&(c[:,1]>1.7),inx)
    lines['rows']=base; lines['surf']=surf; return m.clean(),parts,lines
