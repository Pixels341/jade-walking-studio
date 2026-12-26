import sys
"""Gold two-seat robot taxi of today: one-box wedge, thin light bars across the whole width, butterfly doors, closed wheel covers, no steering wheel and no pedals.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.36; R=.356; YF,YR=-AX,AX
H=V(.375,.115,.405); WC=V(.375,-.290,.800); WT=math.radians(23); AUTO=True
wide=pch([-2.10,-1.85,-1.36,-.90,-.40,.20,.80,1.36,1.80,2.12],[.800,.862,.922,.914,.908,.910,.922,.934,.900,.838])
crest_z=pch([-2.10,-1.90,-1.65,-1.36,-1.0,-.6,0,.6,1.0,1.36,1.75,2.12],[.655,.716,.782,.838,.872,.888,.900,.912,.924,.936,.930,.905])
mid_z=pch([-2.10,-1.90,-1.65,-1.40,-1.15,-.9,-.4,.4,1.2,1.6,1.9,2.12],[.690,.765,.846,.906,.950,.970,.960,.960,.970,.968,.950,.925])
sill=pch([-2.10,-1.2,-1.0,1.0,1.2,2.12],[.200,.205,.205,.205,.205,.255])
crest_x=lambda y:wide(y)-pch([-2.10,-1.6,-1.0,0,.8,1.36,1.8,2.12],[.120,.112,.100,.094,.104,.122,.116,.096])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.3)
F6=(.90,.74,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); c=float(crest_z(y)); s=float(sill(y)); P=[V(w*a,y,s+(c-s)*b) for a,b in zip((.952,.982,.996,1.0,.997,.984,.955,.905),(0,.13,.27,.42,.57,.73,.88,.985))]; E=P[-1]; z0=E[2]-float(top(E[0],y))
    for f in F6: x=E[0]*f; P.append(V(x,y,float(top(x,y))+z0*f**4))
    return P
FZ=[.200,.290,.385,.470,.545,.605,.648,.690]; FY=[-1.985,-2.040,-2.066,-2.080,-2.092,-2.098,-2.088,-2.040]; FB=[.17,.18,.19,.20,.205,.21,.21,.205]
RZ=[.255,.350,.460,.580,.700,.800,.876,.925]; RY=[2.030,2.092,2.120,2.134,2.144,2.150,2.142,2.095]; RB=[.13,.13,.13,.13,.13,.13,.13,.125]; RX=.765
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/(.74 if front else RX); s=1 if front else -1; P=[V(x*(1 if i<6 else 1-.012*(i-5)),yc[i]+s*bow[i]*k**2.3,z[i]) for i in range(8)]
    ys=({0:-1.74,.28:-1.72,.54:-1.66,.74:-1.57} if front else {0:1.92,.29:1.91,.56:1.87,RX:1.80})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.800,.842,.862,.872,.876,.868,.848,.806]; ys=[-1.735,-1.775,-1.790,-1.795,-1.795,-1.785,-1.765,-1.725]; z=[.202,.290,.385,.470,.550,.625,.690,.748]; sp=-1.46
    else: xs=[.800,.838,.852,.860,.862,.852,.826,.768]; ys=[1.830,1.880,1.905,1.918,1.924,1.918,1.900,1.862]; z=[.250,.350,.460,.580,.700,.800,.876,.922]; sp=1.62
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.28,.54,.74)]+[corner_col(True)]+[side_col(y) for y in (-1.56,-1.36,-1.08,-.74,-.36,.04,.42,.78,1.08,1.36,1.60)]+[corner_col(False)]+[end_col(x,False) for x in (RX,.56,.29,0)]
    return net(cols)
def push(A):
    """arches swell a little, a soft fold runs along the side, the bonnet falls off from two creases to the lamps"""
    x,y,z=A.T; s=smooth((x-.58)/.12); a=smooth((z-.22)/.12); o=a*.030*(1-smooth((np.hypot(y-YF,z-R)-.37)/.22))+a*.030*(1-smooth((np.hypot(y-YR,z-R)-.37)/.26))
    d=smooth((y+1.05)/.20)*(1-smooth((y-.90)/.20)); zr=.420+.05*(y+.9); o=o+d*.014*np.where(z>zr,np.clip(1-(z-zr)/.22,0,1)**1.5,np.clip(1-(zr-z)/.06,0,1)); x=x+o*s
    h=np.interp(y,[-2.1,-1.6,-1.1],[.640,.660,.690]); b=np.abs(x); w=smooth((z-.70)/.05)*smooth((y+2.02)/.20)*(1-smooth((y+1.02)/.10)); z=z+w*.012*np.exp(-((b-h)/.075)**2); return np.stack([x,y,z],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.772,.872,-1.050,.742,.905,-1.215,.944),(.790,.880,-.880,.716,.995,-1.040,1.034),(.802,.888,-.660,.682,1.092,-.800,1.128),(.810,.894,-.400,.648,1.176,-.520,1.210),(.814,.900,-.120,.624,1.224,-.200,1.264),(.816,.906,.160,.612,1.240,.110,1.284),(.816,.912,.460,.607,1.233,.440,1.277),(.812,.918,.800,.607,1.197,.820,1.238),(.804,.926,1.140,.615,1.138,1.180,1.176),(.788,.930,1.460,.632,1.060,1.510,1.094),(.764,.926,1.720,.655,.985,1.780,1.012),(.738,.914,1.890,.674,.926,1.945,.952)]
G=House(ST,.055,.020)
WIN=crom([(-.800,.950),(-.700,1.000),(-.500,1.080),(-.280,1.143),(-.050,1.180),(.160,1.191),(.400,1.186),(.448,1.172),(.462,1.085),(.470,.968),(.455,.950),(.10,.942),(-.40,.938)],4,True)      # door glass
WQ=crom([(.585,.968),(.575,1.080),(.570,1.158),(.588,1.171),(.740,1.150),(.920,1.105),(1.090,1.048),(1.225,.992),(1.215,.976),(1.080,.966),(.840,.960)],4,True)
FRAME=crom([(-1.010,.905),(-.860,.972),(-.660,1.060),(-.440,1.136),(-.200,1.186),(.060,1.215),(.320,1.216),(.600,1.200),(.840,1.158),(1.060,1.092),(1.250,1.015),(1.345,.962),(1.300,.944),(1.00,.940),(.40,.926),(-.30,.915),(-.80,.900)],5,True)      # black band all round the side windows
DO=Outline(np.concatenate([crom([(-.930,.905),(-.922,.800),(-.905,.620),(-.880,.440),(-.846,.330)],5),crom([(-.780,.302),(-.100,.295),(.460,.298),(.532,.326),(.566,.430),(.578,.620),(.574,.800),(.558,.930),(.540,1.080),(.531,1.190)],5),crom([(.508,1.2215),(.250,1.2265),(-.020,1.214),(-.250,1.172),(-.480,1.104),(-.700,1.016),(-.862,.938)],5)])); HINGE=V(.838,-.900,.800); GAP=.0026
AXIS=unit(V(math.cos(math.radians(38)),.0,-math.sin(math.radians(38)))); OPEN=math.radians(74)       # butterfly door: the axis lies between a gullwing's and an ordinary one
CK=crom([(0,-1.080),(.32,-1.066),(.56,-1.022),(.700,-.945),(.752,-.810),(.770,-.45),(.774,0),(.772,.38),(.754,.64),(.680,.735),(.34,.762),(0,.768)],6)
LOW=pch([-2.12,-1.78,-1.02,-.94,.94,1.02,1.72,2.16],[.452,.440,.300,.286,.286,.300,.470,.500])      # everything under this line is black
BARZ=lambda a:.6060+.072*smooth((a-.42)/.75)      # height of the front light bar, over the angle round the nose
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    for k in (.012,-.004): m.split(lambda P:P[:,2]-(.420+.05*(P[:,1]+.9))-k,m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.1)&(c[:,1]<1.1)&(np.abs(c[:,2]-.45)<.15)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.392,.008,.05)
    side=lambda c:c[:,0]>.60; inw=V(0,1,0); rear=lambda c:c[:,1]>1.80
    # ---- black lower part, a little further in
    i,_=m.split(lambda P:P[:,2]-LOW(P[:,1]),m.where(lambda c:c[:,2]<.62)); N=m.normals(i,2); used=sorted({v for f in i for v in m.F[f]}); n=np.array([N[v] for v in used]); m.recess(i,lambda P:P-n*.012,'satin','satin')
    # ---- pocket of the light bar, front and rear: found by angle round the car, seen from its middle
    ang=lambda P,s:np.arctan2(np.abs(P[:,0]),s*P[:,1]-1.0)
    fr=lambda P:np.maximum(np.abs(P[:,2]-BARZ(ang(P,-1)))-.0150,(ang(P,-1)-1.30)*.6); c_=lambda c:(c[:,1]<-1.30)&(c[:,2]>.55)&(c[:,2]<.73); i=cut(m,fr,c_); L['bar_f']=1; N=m.normals(i,2); used=sorted({v for f in i for v in m.F[f]}); n=np.array([N[v] for v in used]); m.recess(i,lambda P:P-n*.016,'gloss','gloss')
    rr=lambda P:np.maximum(np.abs(P[:,2]-.846)-.0135,(ang(P,1)-1.12)*.6); c_=lambda c:(c[:,1]>1.40)&(c[:,2]>.80)&(c[:,2]<.90); i=cut(m,rr,c_); N=m.normals(i,2); used=sorted({v for f in i for v in m.F[f]}); n=np.array([N[v] for v in used]); m.recess(i,lambda P:P-n*.014,'gloss','gloss')
    # ---- pocket for the lamps in the black bumper, and for the rear plate
    o=Outline(bend([(.500,.330),(.520,.392),(.738,.402),(.765,.340),(.740,.322),(.500,.330)],.012)[:-1],(0,2)); pocket(m,o,lambda c:(c[:,1]<-1.60)&(c[:,2]<.44)&(c[:,2]>.28)&(c[:,0]>.44)&(c[:,0]<.82),inw,.050,'gloss','shut',.010)
    o=Outline(bend([(-.02,.468),(.186,.468),(.200,.296),(-.02,.296)],.014),(0,2)); pocket(m,o,lambda c:rear(c)&(c[:,2]<.50)&(c[:,2]>.26)&(c[:,0]<.26),-inw,.030,'satin','satin',.010)
    # ---- shut lines: bonnet, boot, bumpers
    bn=Curve(crom([(0,-1.990),(.28,-1.968),(.50,-1.900),(.640,-1.790),(.700,-1.640),(.716,-1.40),(.722,-1.12)],6)); groove(m,bn,lambda c:(c[:,2]>.70)&(c[:,1]<-1.08)&(c[:,0]<.78),d=(0,0,1))
    lid=Curve([(.690,.905),(.60,.905),(-.1,.905)],(0,2)); groove(m,lid,lambda c:rear(c)&(c[:,2]>.885)&(c[:,2]<.925)&(c[:,1]>1.98)&(c[:,0]<.72),.0045,.007,d=(0,1,0))
    for yy,s in ((-1.700,-1),(1.725,1)): bu=Curve([(yy,.40),(yy+s*.006,.60),(yy+s*.02,.86)],(1,2)); groove(m,bu,lambda c:side(c)&(np.abs(c[:,1]-yy)<.10)&(c[:,2]>(.50 if s>0 else .455))&(c[:,2]<(.83 if s>0 else .60)))
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-1.30)&(c[:,1]<1.96)&(c[:,0]<.84)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-1.05,1.89))+.004,s); s,_=m.split(lambda P:-1.236+.170*(np.abs(P[:,0])/.74)**2.4-P[:,1],s); s,_=m.split(lambda P:P[:,1]-1.925+.055*(np.abs(P[:,0])/.67)**2.4,s); m.paint(s,'satin')
    cko=Outline(whole([tuple(p) for p in CK],1),(0,1)); s=m.where(lambda c:(c[:,2]>.78)&(c[:,1]>-1.20)&(c[:,1]<.95)); hole,_=m.split(cko,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.0 and c[0]>.62]); Q.drop(s); gl={}; L['panes']={}
    b=Outline(FRAME); i=cut(Q,b,G.side); Q.paint(i,'gloss')
    def pane(w,ax,cond,name,edgew=.012,mat='gloss',see='glass'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0010,0,-.0008),mat,mat); g=Q.copy(j,m=see); N=Q.normals(j,1); g.P=[p-n*.004 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(WQ,(1,2),G.side,'quarter',see='tglass')
    ws=L['ws']=whole([(0,-1.196),(.20,-1.188),(.40,-1.160),(.56,-1.112),(.672,-1.040),(.690,-1.000),(.668,-.830),(.632,-.600),(.592,-.370),(.560,-.220),(.530,-.196),(.38,-.220),(.20,-.240),(0,-.246)]); pane(ws,(0,1),lambda c:(c[:,1]<-.05)&(c[:,2]>.86)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.034)
    lid=Curve(crom([(.652,1.96),(.640,1.80),(.612,1.50),(.585,1.22),(.560,1.03),(.525,.985),(.38,.966),(.20,.958),(0,.955)],6)); groove(Q,lid,lambda c:(c[:,1]>.90)&(c[:,0]<G.xe(c[:,1])+.02),.0050,.006,d=(0,0,1))
    # ---- doors
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-1.05)&(c[:,1]<.78)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.78)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def cover(hw,r0=.300):
    """closed cover: a big flat gold disc with a dished ring round its hub"""
    q=Mesh(); tread(q,R,hw,r0); q.merge(revolve([(r0-.004,hw-.040),(r0+.006,hw-.012),(r0+.010,hw+.004),(r0+.004,hw+.012),(r0-.010,hw+.0155),(r0-.050,hw+.0165),(.190,hw+.0145),(.142,hw+.0085),(.126,hw+.0045),(.120,hw+.0040),(.114,hw+.0075),(.100,hw+.0110),(.050,hw+.0122),(.0005,hw+.0125)],112,'cover'))
    q.merge(revolve([(.0385,hw+.0105),(.0370,hw+.0140),(.0350,hw+.0128)],48,'gloss')); q.merge(revolve([(r0-.0005,hw+.0140),(r0-.0040,hw+.0163),(r0-.0075,hw+.0150)],96,'gloss')); q.merge(revolve([(.001,hw-.060),(r0-.002,hw-.060)],48,'liner')); q.merge(revolve([(r0-.004,hw-.040),(r0-.010,hw-.060),(r0-.014,-hw+.02)],72,'satin')); brake(q,hw,r0,.150); return q
def ring_path(K,z,yc,a1,rear=False,n=90,off=0,a0=0):
    """points round the nose or tail: z is a height or a function of the angle; returns path and outward directions"""
    o=[]; s=1 if rear else -1
    for a in np.linspace(a0,a1,n):
        d=V(math.sin(a),s*math.cos(a),0); h=K.hit(V(0,s*1.0,z(a) if callable(z) else z)+d*3,-d); o.append((h[0],unit(h[1]*(1 if h[1]@d>0 else -1))))
    P=np.array([p for p,_ in o]); N=np.array([n_ for _,n_ in o]); N[:,2]=0; N/=np.linalg.norm(N,axis=1)[:,None]
    if a0==0: P[0][0]=0; N[0]=V(0,s,0)
    return P+N*off,N
def trim(L):
    import tag; from controls import wiper; orient=__import__('trim3').orient
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o)
    # ---- the light bars: bright line in a black groove under a clear strip
    A=1.285; P,N=ring_path(K,BARZ,0,A); n=len(P); taper=lambda t:1-.55*smooth((t-.80)/.20)
    lit=lambda i,t:[(-.015,-.0062*taper(t)),(-.0062,-.0062*taper(t)),(-.0045,0),(-.0062,.0062*taper(t)),(-.015,.0062*taper(t))]; cutn=int(n*.80); q.merge(sweep(P[:cutn+1],N[:cutn+1],lambda i,t:lit(i,t*.8),'led')); q.merge(sweep(P[cutn:],N[cutn:],lambda i,t:lit(i,.8+.2*t),'amber'))
    q.merge(orient(grid(np.array([[p+n_*o+V(0,0,b*taper(i/(n-1))) for b,o in ((-.0142,-.0022),(-.008,.0004),(0,.0012),(.008,.0004),(.0142,-.0022))] for i,(p,n_) in enumerate(zip(P,N))]),'clear'),(0,-1.0,.6)))
    A=1.10; P,N=ring_path(K,.846,0,A,True); lit=lambda i,t:[(-.013,-.0056*taper(t)),(-.0052,-.0056*taper(t)),(-.0036,0),(-.0052,.0056*taper(t)),(-.013,.0056*taper(t))]; n=len(P); c1=int(n*.55); c2=int(n*.80)
    q.merge(sweep(P[:c1+1],N[:c1+1],lambda i,t:lit(i,t*.55),'tailglow')); q.merge(sweep(P[c1:c2+1],N[c1:c2+1],lambda i,t:lit(i,.55+.25*t),'red')); q.merge(sweep(P[c2:],N[c2:],lambda i,t:lit(i,.8+.2*t),'ledred'))
    q.merge(orient(grid(np.array([[p+n_*o+V(0,0,b*taper(i/(n-1))) for b,o in ((-.0128,-.0022),(0,.0010),(.0128,-.0022))] for i,(p,n_) in enumerate(zip(P,N))]),'clear'),(0,1.0,.846)))
    # ---- lamps low in the black bumper, splitter, skirts, diffuser
    for x in (.570,.640,.708): c=np.array(fr(x,.362,-.026)); lamp(q,c,V(.16,-.98,0),.0205,'projector','gloss')
    q.merge(orient(grid(np.array([[fr(x,z,-.0095) for x in np.linspace(.505,.752,14)] for z in np.linspace(.330,.396,5)]),'clear'),(.6,-1,.36)))
    lipp=lambda p:[(-.05,.246),(.002,.246),(.014,.232),(.034,.212),(.044,.198),(.040,.182),(.018,.172),(-.06,.170)]; q.merge(lipsweep(L,lipp,'satin',-1.62))
    y=np.linspace(-.935,.935,62); X=np.array([float(K.side(max(-.86,min(.86,a)),.262)[0]) for a in y]); e=np.minimum(smooth((y+.935)/.09),smooth((.935-y)/.09)); rows=[[(x-.034,a,.262),(x-.002,a,.258),(x+.012+.010*k,a,.232),(x+.016+.010*k,a,.196),(x+.004,a,.174),(x-.060,a,.172)] for x,a,k in zip(X,y,e)]; g=grid(np.array(rows),'satin',closeu=True,flip=True); n6=6; g.F+=[list(range(n6)),[len(rows)*n6-n6+i for i in range(n6)][::-1]]; g.M+=['satin']*2; q.merge(g)
    q.merge(prism([(0,.215),(.50,.220),(.60,.250),(.62,.305),(0,.305)],(0,2,1),1.82,2.035,'satin',.006))
    for x in (.16,.33,.50): fin(q,[(V(x,1.86,.290),V(x,1.88,.196)),(V(x,2.04,.310),V(x,2.045,.214))],'gloss',.010)
    q.merge(orient(grid(np.array([[re(x,z,-.0075) for x in np.linspace(.300,.560,12)] for z in np.linspace(.410,.432,4)]),'reverse'),(.4,1,.42))); q.merge(orient(grid(np.array([[re(x,z,-.0075) for x in np.linspace(.610,.720,8)] for z in np.linspace(.410,.432,4)]),'reflex'),(.6,1,.42)))
    tag.put(one,lambda x,z,o=0:re(x,z,-.026),.382,.300,'tag_b',.004,.008,True); tag.put(one,lambda x,z,o=0:fr(x,z,-.012),.352,.284,'tag_f',.004,.030)
    # ---- small camera pods: under the roof edge, on the wings, over the screen; charging flap; seam of the door handle that is not there
    for yy in (.506,): d.merge(ell(tuple(G.at(yy,1.06,.001)),(.004,.011,.017),'gloss',18,10)); d.merge(revolve([(.0005,.0026),(.0050,.0018),(.0060,-.001)],18,'projector').moved(lambda A:A+np.array(G.at(yy,1.064,.0035))))
    c=np.array(K.side(-1.200,.690)); q.merge(ell(tuple(c),(.012,.026,.012),'gloss',22,12)); q.merge(ell(tuple(c+V(.006,.018,0)),(.006,.008,.007),'projector',14,10))
    S_=G.skin(); tp=lambda x,y_,o=0:V(x,y_,S_.top(abs(x),y_)[2]+o); one.merge(box(tuple(tp(0,-.268,-.012)),(.20,.050,.018),'gloss',.006,3)); [one.merge(ell(tuple(tp(x,-.292,-.004)),(.009,.008,.009),'projector',14,10)) for x in (-.05,0,.05)]
    for y0,y1,z0,z1 in ((1.690,1.800,.700,.790),): o=np.array([K.side(a,b,.0008) for a,b in crom([(y0,z0),(y1,z0+.004),(y1+.012,z1),(y0+.004,z1)],8,True)]); q.merge(tube(np.concatenate([o,o[:1]]),.0014,4,'shut',cap=False))
    d.merge(tube(np.array([G.at(y_,float(np.interp(y_,[-.86,.55],[.912,.930])),.002) for y_ in np.linspace(-.850,.530,40)]),.0045,6,'gloss',sq=(.8,1.3)))
    # ---- one wide wiper lying across the foot of the screen
    p=np.array([(lerp(.60,-.56,s),-1.205+.150*(abs(lerp(.60,-.56,s))/.70)**2.4,0) for s in np.linspace(0,1,22)]); p[:,2]=[max(K.top(abs(x_),y_)[2],S_.top(abs(x_),y_)[2])+.012 for x_,y_,_ in p]; wiper('wiper_1',p+V(0,0,.003),(0,.90,.44),1.75)
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','quarter')]
    q.merge(box((.30,0,.205),(.60,3.3,.02),'liner',.004)); q.merge(box((.64,0,.196),(.42,1.74,.02),'liner',.004)); [well(q,y_,R,.400,.52,.895) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; return O+[obj('windscreen',g,True)]+wheels(obj)
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.pod(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    return O+wheels(obj)+controls()
def wheels(obj):
    O=[]
    for n,x,y,wd in (('wheel_FL',.800,YF,.106),('wheel_FR',-.800,YF,.106),('wheel_RL',.806,YR,.112),('wheel_RR',-.806,YR,.112)):
        w=cover(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.150,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O
def swing(o,s,a): o.rotation_mode='AXIS_ANGLE'; o.rotation_axis_angle=(a,s*AXIS[0]*s,s*AXIS[1],s*AXIS[2]) if s>0 else (a,AXIS[0],-AXIS[1],-AXIS[2])
import scene
scene.MATS.update({'tglass':((.010,.011,.012),0,.05,.5,.80,0),'tailglow':((.52,.006,.008),0,.16,1,1,.10),'reflex':((.42,.010,.010),0,.25,.6,1,0),'cover':((.50,.325,.150),.60,.42,0,1,0)}); scene.MATS['paint']=((.52,.340,.158),.60,.40,.12,1,0); scene.COATR['paint']=.30; scene.MATS['glass']=((.10,.12,.13),0,.03,0,.46,0)
VIEWS={'photo':((-3.4,-5.4,1.95),(.05,-.35,.72),62),'photol':((3.4,-5.4,1.95),(.05,-.35,.72),62),'fcr':((2.4,-4.0,.95),(.55,-1.8,.50),80),'back':((0,9,1.0),(0,0,.62),112),'q2h':((3.2,5.2,2.1),(0,.2,.62),62)}
