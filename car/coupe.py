import sys
"""Stainless wedge coupe with roof-hinged doors. Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit import *
AX=1.25; R=.328; YF,YR=-AX,AX
H=V(.365,.290,.350); WC=V(.365,.030,.748); WT=math.radians(20)
wide=pch([-2.05,-1.7,-1.25,-.8,0,.8,1.25,1.7,2.05],[.872,.890,.904,.904,.906,.916,.926,.912,.886])
crest_z=pch([-2.1,-1.7,-1.25,-.8,-.4,.2,.8,1.25,1.7,2.1],[.762,.802,.843,.876,.892,.902,.914,.930,.946,.956])
mid_z=pch([-2.1,-1.7,-1.25,-.8,0,.9,1.4,1.8,2.06],[.786,.828,.872,.906,.920,.940,.955,.975,.984])
sill=pch([-2.1,-1.2,-1.0,1.0,1.2,2.1],[.225,.190,.175,.175,.19,.28])
crest_x=lambda y:wide(y)-pch([-2.1,-1.3,-.8,.8,1.3,2.1],[.070,.082,.090,.092,.090,.080])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.2)
F6=(.955,.80,.56,.30,.12,0); STRIP=(.598,.646)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.090,zb),(w-.040,zb+.018),(w-.020,.380),(w,.590),(w,.652),(lerp(w-.004,xc,.45),lerp(.660,zc,.55)),(xc+.010,zc-.022),(xc-.004,zc+.001))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.225,.262,.390,.430,.590,.640,.756,.788]; FY=[-1.985,-2.045,-2.062,-2.128,-2.134,-2.100,-2.078,-2.044]
RZ=[.300,.345,.400,.640,.700,.735,.930,.984]; RY=[1.990,2.060,2.112,2.134,2.124,2.096,2.066,2.030]
def end_col(x,front):
    z,yc,bow=(FZ,FY,.105) if front else (RZ,RY,.070); k=abs(x)/.80; s=1 if front else -1; P=[V(x*(1 if i<6 else 1-.010*(i-5)),yc[i]+s*bow*k**2.2,z[i]-(.012*k**2 if i>5 else 0)) for i in range(8)]
    ys=({0:-1.72,.30:-1.71,.58:-1.68,.80:-1.60} if front else {0:1.72,.30:1.71,.58:1.68,.80:1.60})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.800,.858,.868,.884,.888,.876,.846,.808]; y0=[-1.88,-1.945,-1.955,-1.985,-1.985,-1.965,-1.955,-1.925]; z=[.225,.262,.390,.430,.590,.645,.750,.778]; sp=-1.45
    else: xs=[.800,.860,.892,.900,.896,.886,.850,.806]; y0=[1.90,1.965,2.005,2.015,2.010,1.990,1.970,1.945]; z=[.300,.345,.400,.640,.700,.740,.918,.956]; sp=1.45
    P=[V(a,b,c) for a,b,c in zip(xs,y0,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.30,.58,.80)]+[corner_col(True)]+[side_col(y) for y in (-1.72,-1.42,-1.10,-.76,-.38,0,.38,.76,1.10,1.42,1.74)]+[corner_col(False)]+[end_col(x,False) for x in (.80,.58,.30,0)]
    return net(cols)
def push(A):
    x,y,z=A.T; s=smooth((x-.66)/.08); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.24)/.08); o+=a*.017*(1-smooth((r-.384)/.040))
    return np.stack([x+o*s,y,z],1)
# ---------------------------------------------------------------- glasshouse: a belt line, a roof edge and a centre line
Bx=pch([-.62,-.3,.2,.8,1.4,2.02],[.742,.762,.772,.776,.758,.716]); Bz=lambda y:crest_z(y)-.012
_ex=pch([0,.4,.78,1.3,2.02],[.560,.566,.572,.590,.622]); _ez=pch([0,.35,.78,1.15,1.55,2.02],[1.236,1.250,1.241,1.176,1.080,.925]); _cz=pch([-.02,.35,.78,1.15,1.55,2.02],[1.262,1.284,1.276,1.206,1.110,.955]); PB,PT=V(.722,-.62,.872),V(.560,0,1.236)
def E_(y):
    y=np.asarray(y,float); t=np.clip((y+.62)/.62,0,1); return np.where(y<0,PB[0]+(PT[0]-PB[0])*t,_ex(np.maximum(y,0))),np.where(y<0,PB[2]+(PT[2]-PB[2])*t+.012*np.sin(math.pi*t),_ez(np.maximum(y,0)))
def side_at(y,v,off=0):
    ex,ez=E_(y); bx,bz=Bx(y),Bz(y); h=np.clip((ez-bz)/.33,0,1); x=bx+(ex-bx)*v+.022*h*np.sin(math.pi*v); z=bz+(ez-bz)*v; return np.stack(np.broadcast_arrays(x-off*.90,y,z-off*.30),-1)
def roof_at(y,u,off=0): ex,ez=E_(y); c=_cz(y); return np.stack(np.broadcast_arrays(ex*u*(1-off*.6),y,c+(ez-c)*np.abs(u)**2.3-off),-1)
def screen_at(s,u,off=0):
    y=-.62+.62*s; ex,ez=E_(np.minimum(y,-1e-9)); yc=-.800+.780*s; zc=.898+.364*s+.020*np.sin(math.pi*s); return np.stack(np.broadcast_arrays(ex*u,yc+(y-yc)*np.abs(u)**2.6+off*.42,zc+(ez-zc)*np.abs(u)**2.4-off*.9),-1)
ys=np.concatenate([np.linspace(-.62,0,24),np.linspace(0,.78,28)[1:],np.linspace(.78,2.02,44)[1:]]); ry=ys[ys>=-1e-9]; vs=np.linspace(-.10,1,18); us=np.linspace(0,1,26)
def house(off=0):
    S=side_at(ys[None,:],vs[:,None],off); Q=grid(S,'paint',flip=False); T=grid(roof_at(ry[None,:],us[:,None],off),'paint',flip=True); W=grid(screen_at(np.linspace(0,1,20)[:,None],us[None,:],off),'glass'); return Q,T,W
DO=Outline([(-.500,.905),(.048,1.222),(.060,1.45),(.738,1.45),(.738,1.10),(.734,.92),(.728,.72),(.716,.58),(.690,.42),(.650,.292),(.40,.284),(-.10,.280),(-.440,.284),(-.492,.42),(-.522,.60),(-.532,.78),(-.530,.875)]); HINGE=V(.215,.10,1.262); GAP=.0028; TB=.215
WIN=crom([(-.300,.934),(-.12,1.035),(.055,1.136),(.110,1.158),(.36,1.176),(.625,1.176),(.668,1.150),(.672,1.04),(.668,.955),(.640,.938),(.30,.932),(-.02,.928),(-.255,.922)],4,True)
QWIN=crom([(.930,1.120),(.945,1.140),(1.05,1.128),(1.24,1.092),(1.42,1.040),(1.530,.992),(1.520,.968),(1.44,.962),(1.20,.956),(.96,.950),(.930,.968)],4,True)
CK=crom([(0,-.735),(.35,-.715),(.58,-.655),(.675,-.560),(.700,-.40),(.708,.1),(.708,.60),(.690,.82),(.61,.885),(.30,.90),(0,.90)],6)
def body():
    import scene,tex; scene.MATS['paint']=((.50,.505,.51),1,.40,0,1,0); scene.BRUSH.add('paint'); tex.TILE['paint']=.24
    m,S=shell(); L={'rows':S[:4].copy()}; P0=lambda z:(lambda P:P[:,2]-z)
    for z in (*STRIP,): m.split(P0(z),m.where(lambda c:np.abs(c[:,2]-z)<.06))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    front=lambda c:c[:,1]<-1.80; rear=lambda c:c[:,1]>1.82; side=lambda c:c[:,0]>.60
    # ---- dark parts: bumpers, rub strip, sills
    def dark(sd,cond,mat): i=cut(m,sd,cond); m.paint(i,mat); return i
    fb=Outline([(-2.3,.20),(-1.48,.20),(-1.55,.44),(-1.60,.598),(-1.625,.646),(-1.86,.646),(-2.04,.632),(-2.3,.632)]); dark(fb,lambda c:(c[:,1]<-1.40)&(c[:,2]<.68),'bumper'); rb=Outline([(2.3,.20),(1.52,.20),(1.58,.42),(1.67,.598),(1.69,.646),(1.88,.700),(2.02,.722),(2.3,.722)]); dark(rb,lambda c:(c[:,1]>1.45)&(c[:,2]<.76),'bumper')
    lo=lambda P:P[:,2]-(.405); i=[a for a in m.where(lambda c:((c[:,1]<-1.45)|(c[:,1]>1.5))&(c[:,2]<.45)) ]; i,_=m.split(lo,i); m.paint(i,'satin')
    st=m.where(lambda c:(c[:,0]>.70)&(c[:,2]>STRIP[0])&(c[:,2]<STRIP[1])&(np.abs(c[:,1])<1.70)); m.recess([a for a in st if m.M[a]=='paint'],lambda P:P+V(.007,0,0),'bumper','bumper')
    s=m.where(lambda c:(c[:,0]>.60)&(c[:,2]<.32)&(np.abs(c[:,1])<1.35)); s,_=m.split(P0(.264),s); m.recess(s,lambda P:P+V(-.012,0,0),'satin','satin')
    for y in (YF,YR): arch(m,y,R,.374,.008,.05)
    # ---- lamp and grille panel, tail panel, chin intake
    def fcut(p,depth,cond,sg,bottom='gloss',wall='gloss'):
        o=Outline(p,(0,2)); i=cut(m,o,cond); m.recess(i,lambda P:P+V(0,sg*depth,0),wall,bottom); return o
    FP=[(-.02,.757),(.800,.746),(.822,.730),(.826,.654),(.806,.642),(-.02,.646)]; L['fp']=fcut(FP,.034,lambda c:front(c)&(c[:,2]>.6)&(c[:,2]<.78),1); L['tp']=fcut([(-.02,.932),(.800,.918),(.832,.900),(.850,.760),(.832,.738),(-.02,.738)],.024,lambda c:rear(c)&(c[:,2]>.7)&(c[:,2]<.96),-1); fcut([(-.02,.372),(.52,.372),(.500,.300),(-.02,.296)],.040,lambda c:front(c)&(c[:,2]<.40),1,'grille','satin')
    ax=(0,2)
    # ---- bonnet, side markers
    bn=Curve(crom([(0,-2.018),(.40,-2.000),(.655,-1.955),(.700,-1.90),(.722,-1.60),(.745,-1.20),(.750,-.82)],6)); groove(m,bn,lambda c:(c[:,2]>.70)&(c[:,1]<-.80)&(c[:,0]<.79),d=(0,0,1)); [m.recess(m.poly(p,(0,1),m.where(lambda c:(c[:,2]>.75)&(c[:,1]<-.8)&(c[:,1]>-2.0))),lambda P:P+V(0,0,-.0015),'paint','paint') for p in ()]
    for y0,y1,z0,z1,mt in ((-1.600,-1.500,.606,.638,'amber'),(1.515,1.660,.606,.638,'red')):
        i=cut(m,Outline([(y0,z0),(y1,z0),(y1,z1),(y0,z1)]),lambda c:side(c)&(c[:,2]>.59)&(c[:,2]<.66)&(np.abs(c[:,1])>1.3)); m.recess(i,lambda P:P+V(.006,0,0),mt,mt)
    # ---- inside ledges: under the glass, and the cover over the engine
    s=m.where(lambda c:(c[:,2]>.85)&(c[:,1]>-.86)&(c[:,1]<1.80)&(c[:,0]<Bx(c[:,1])-.004)); s,_=m.split(lambda P:P[:,0]-Bx(P[:,1])+.012,s); m.paint(s,'satin')
    # ---- cockpit opening
    ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.95)&(c[:,1]<1.05)); hole,_=m.split(ck,s); m.drop(hole)
    # ---- glasshouse
    Q,T,W=house(0); Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),range(len(Q.F))); s=Q.where(lambda c:c[:,2]<crest_z(c[:,1])-.004); Q.drop(s); outer=Mesh(); gl=Mesh()
    def pane(w,edgew=.016):
        o=Outline(w); i=cut(Q,lambda P:o(P)-edgew,lambda c:np.ones(len(c),bool)); j,_=Q.split(o,i); k=[a for a in i if a not in set(j)]; k=[a for a in Q.where(lambda c:(o(c)>0)&(o(c)<edgew)) ]; Q.recess(k,lambda P:P+V(-.0015,0,-.0005),'gloss','gloss'); g=Q.copy(j,off=lambda A:A+V(-.006,0,-.002),m='glass'); Q.drop(j); return g
    gd=pane(WIN); gq=pane(QWIN); vent_=Outline([(.785,1.150),(.905,1.150),(.905,.955),(.785,.948)]); i=cut(Q,vent_,lambda c:(c[:,1]>.7)&(c[:,1]<1.0)); Q.recess(i,lambda P:P+V(-.012,0,-.004),'gloss','gloss')
    # rear screen under the louvres
    rw=Outline([(-.02,.957),(.490,.957),(.520,1.70),(-.02,1.70)],(0,1)); i=cut(T,rw,lambda c:(c[:,1]>.7)&(c[:,1]<1.8)); T.drop(i)
    # split off the door
    for M_ in (Q,T): M_.clean()
    if True: T.split(lambda P:TB-P[:,0],T.where(lambda c:(c[:,1]<.80)&(c[:,0]<.30)))
    inQ,rQ=Q.split(lambda P:DO(P)+GAP,Q.where(lambda c:(c[:,1]>-.62)&(c[:,1]<.85))); sQ,rQ=Q.split(lambda P:DO(P)-GAP,rQ)
    dT=T.where(lambda c:(c[:,0]>TB)&(c[:,1]<.85)); sT=lambda P:np.maximum(np.maximum(.050-P[:,1],P[:,1]-.738),TB+.002-P[:,0]); inT,rT=T.split(lambda P:sT(P)+GAP,dT); stT,rT=T.split(lambda P:sT(P)-GAP,rT)
    door=Mesh(); door.merge(Q.copy(inQ)); door.merge(T.copy(inT)); L['house_rims']=(edge(Q,inQ,DO,-GAP),edge(Q,rQ,DO,GAP),edge(T,inT,lambda P:sT(P),-GAP),edge(T,rT,lambda P:sT(P),GAP)); [Q.drop(a) for a in (inQ,sQ)]; [T.drop(a) for a in (inT,stT)]
    s=m.where(lambda c:(c[:,0]>.60)&(c[:,1]>-.75)&(c[:,1]<.95)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); door.merge(m.copy(ins)); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    L['door']=door; L['door_glass']=gd; L['glass']=gq; L['screen']=W; m.merge(Q.clean()); m.merge(T.clean()); return m,{},L
def turbine(hw,r0=.212):
    """polished rim round thirty slim turbine blades"""
    q=Mesh(); tread(q,R,hw,r0); q.merge(revolve([(r0-.002,hw-.012),(r0+.005,hw-.001),(r0-.002,hw+.004),(r0-.012,hw+.001),(r0-.018,hw-.010),(r0-.024,hw-.030),(r0-.030,-hw+.02)],72,'alloy')); n=30
    for k in range(n):
        P=[]
        for t in np.linspace(0,1,6): r=lerp(.052,r0-.012,t); w=lerp(.0026,.0062,t); f=lerp(hw-.012,hw-.006,t)+.006*math.sin(math.pi*t); sk=.010*t; P.append([(f-.040,-w+sk+.006,r),(f-.004,-w+sk,r),(f,-w*.5+sk,r),(f,w*.5+sk,r),(f-.004,w+sk,r),(f-.040,w+sk+.006,r)])
        q.merge(grid(np.array(P),'alloy',closeu=True,flip=True).moved(lambda A:A@rx(k/n*2*math.pi).T))
    q.merge(revolve([(.050,hw-.052),(r0-.026,hw-.050)],60,'satin').flip()); q.merge(revolve([(.0005,hw+.004),(.026,hw+.004),(.032,hw+.001),(.034,hw-.006),(.054,hw-.008),(.060,hw-.014),(.061,hw-.050)],44,'gloss')); q.merge(revolve([(.0005,hw+.0055),(.0125,hw+.0055),(.0135,hw+.004)],24,'steel'))
    for k in range(4): q.merge(revolve([(.0005,.009),(.0070,.009),(.0082,.0),(.0082,-.01)],6,'steel').moved(lambda A:(A+V(hw-.006,0,.044))@rx(k/4*2*math.pi+.785).T))
    brake(q,hw,r0,.140); return q
def shellwall(edges,step,mat,out,outward,c=(.10,.75)):
    """closes the thickness between the outer skin and the lining along a cut"""
    for a,b in edges:
        p,r=a+step(a),b+step(b); f=[a,b,r,p]; n=np.cross(b-a,p-a); mid=(a+b)/2; d=V(0,mid[1]-c[0],mid[2]-c[1])
        if abs(mid[0]-TB)<.006: d=V(-1,0,0)
        if (n@d>0)!=outward: f=f[::-1]
        out.add(f,[[0,1,2,3]],mat)
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o)
    # ---- four square lamps: ribbed glass over a bright bowl
    for x0,x1 in ((.490,.632),(.650,.792)):
        z0,z1=.657,.739; c=fr((x0+x1)/2,(z0+z1)/2); tilt=(fr(x1,.70)[1]-fr(x0,.70)[1])/(x1-x0); yy=lambda x,o:fr((x0+x1)/2,.70)[1]+tilt*(x-(x0+x1)/2)-o; w=x1-x0; h=z1-z0
        def rect(s,o,r=.010): return [V((x0+x1)/2+a*(w/2)*s,yy((x0+x1)/2+a*(w/2)*s,o),(z0+z1)/2+b*(h/2)*s) for a,b in [(math.copysign(abs(math.cos(t))**.28,math.cos(t)),math.copysign(abs(math.sin(t))**.28,math.sin(t))) for t in np.arange(40)/40*2*math.pi]]
        q.merge(grid(np.array([rect(1.0,-.030),rect(1.0,-.002),rect(.985,.0015),rect(.955,-.001),rect(.93,-.006)]),'gloss',closeu=True,flip=True)); b=grid(np.array([rect(.93,-.006),rect(.84,-.018),rect(.62,-.028),rect(.30,-.032),rect(.02,-.033)]),'chrome',closeu=True,flip=True); q.merge(b); cx=(x0+x1)/2; lamp(q,(cx,yy(cx,-.026),(z0+z1)/2),(tilt,-1,0),.024,'projector','chrome',28,.4)
        q.merge(grid(np.array([rect(.955,-.0045),rect(.5,-.0025),rect(.01,-.0020)]),'clear',closeu=True,flip=True)); [q.merge(tube(np.array([V(lerp(x0,x1,t),yy(lerp(x0,x1,t),-.0035),z0+.005),V(lerp(x0,x1,t),yy(lerp(x0,x1,t),-.0035),z1-.005)]),.0007,4,'chrome',cap=False)) for t in np.linspace(.12,.88,8)]
    # ---- grille slats, emblem
    for z in np.linspace(.660,.744,7): q.merge(tube(np.array([fr(x,z,-.012) for x in np.linspace(0,.474,24)]),.0042,6,'bumper',sq=(1,1.0)))
    one.merge(prism([(-.030,-.010),(.030,-.010),(.036,.010),(-.036,.010)],(0,2,1),0,.006,'steel',.002).moved(lambda A:A+V(0,fr(0,.702,.002)[1],.702)))
    # ---- indicators in the bumper, soft crease, chin lip
    ind=np.array([[fr(x,z,.004) for x in np.linspace(.560,.735,12)] for z in (.512,.516,.546,.550)]); q.merge(grid(ind,'amber',flip=False)); rim_=[*ind[0],*ind[1:-1,-1],*ind[-1][::-1],*ind[1:-1,0][::-1]]; q.merge(tube(np.array(rim_+[rim_[0]]),.0032,6,'gloss',cap=False)); q.merge(tube(np.array([fr(x,.470,.000) for x in np.linspace(0,.84,40)]),.0045,6,'shut'))
    row=L['rows'][0]; row=row[(row[:,1]<-1.58)&(row[:,0]>=0)]; base=row[np.linspace(0,len(row)-1,50).astype(int)]; T=np.gradient(base,axis=0); N=np.stack([T[:,1],-T[:,0],0*T[:,0]],1); N/=np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; N=np.where(((N*V(.5,-1,0)).sum(1)<0)[:,None],-N,N); N[0]=V(0,-1,0)
    lip=grid(np.array([[p*V(1,1,0)+n*a+V(0,0,z) for a,z in ((-.04,.262),(.004,.256),(.030,.206),(.036,.190),(.028,.180),(-.06,.182))] for p,n in zip(base,N)]),'satin',closeu=True); k=len(lip.P); lip.F.append([k-6+i for i in range(6)]); lip.M.append('satin'); q.merge(lip)
    # ---- tail lamps: amber, red and white blocks in a dark frame
    def block(x0,x1,z0,z1,mt):
        P=np.array([[re(x,z,-.013) for x in np.linspace(x0,x1,7)] for z in np.linspace(z0,z1,5)]); P[1:-1,1:-1,1]+=.005; q.merge(grid(P,mt,flip=True)); [q.merge(tube(np.array([re(x,z,-.0105) for x in np.linspace(x0+.004,x1-.004,5)]),.0010,4,'shut',cap=False)) for z in np.linspace(z0,z1,5)[1:-1]]
    for z0,z1,cols in ((.834,.908,((.712,.808,'amber'),(.612,.704,'ledred'),(.512,.604,'ledred'),(.436,.504,'red'))),(.752,.826,((.712,.808,'amber'),(.612,.704,'ledred'),(.512,.604,'red'),(.436,.504,'reverse')))):
        for x0,x1,mt in cols: block(x0,x1,z0,z1,mt)
    for x in np.arange(.215,.42,.034): q.merge(tube(np.array([re(x,z,-.018) for z in np.linspace(.752,.908,5)]),.0035,5,'satin'))
    for z in np.arange(.765,.91,.028): q.merge(tube(np.array([re(x,z,-.018) for x in np.linspace(.205,.420,7)]),.0035,5,'satin'))
    import tag; tag.put(one,re,.829,.292,'tag_b',-.010,.012,True); tag.put(one,fr,.500,.304,'tag_f'); one.merge(tube(np.array([re(-.17,.905,-.004),re(.17,.905,-.004)]),.006,8,'satin')); q.merge(tube(np.array([re(x,.520,.000) for x in np.linspace(0,.86,40)]),.0045,6,'shut')); [q.merge(box(re(x,.440,.000),(.085,.012,.012),'shut',.003)) for x in np.arange(.05,.60,.105)]
    # ---- exhausts
    q.merge(revolve([(.026,-.02),(.036,-.02),(.0365,.085),(.0405,.091),(.0435,.082),(.0435,-.22)],30,'chrome','y').moved(lambda A:A+V(.560,2.005,.325))); q.merge(revolve([(.0005,0),(.0365,0)],30,'shut','y').moved(lambda A:A+V(.560,2.020,.325)).flip()); q.merge(prism([(0,.235),(.76,.235),(.76,.320),(0,.320)],(0,2,1),1.76,1.90,'satin',.004))
    import timerear; timerear.fit(sys.modules[__name__],L,q,one); import timeside; timeside.fit(sys.modules[__name__],L,q,one)
    # ---- windscreen and quarter glass
    glass=L['screen']; glass.merge(L['glass']); sc=lambda s,u,o=0:screen_at(np.array(s,float),np.array(u,float),o); path=np.concatenate([[sc(0,u,-.001) for u in np.linspace(0,1,24)],[sc(s,1,-.001) for s in np.linspace(.03,1,22)],[sc(1,u,-.001) for u in np.linspace(.97,0,24)]]); path[0][0]=path[-1][0]=0; q.merge(tube(path,.0115,8,'gloss',cap=False,sq=(1,1)))
    band=np.array([[sc(s,u,.004) for u in np.linspace(0,1,24)] for s in (.0,.035,.07)]); q.merge(grid(band,'gloss')); band=np.array([[sc(s,u,.004) for u in np.linspace(0,1,24)] for s in (.92,.96,1.)]); q.merge(grid(band,'gloss'))
    for a,b_ in (((.05,-.812),(.56,-.742)),((-.50,-.755),(-.02,-.815))): p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.020-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[K.top(abs(x),y)[2]+.016 for x,y,_ in p]; from controls import wiper; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.005),(0,.88,.475),1.60)
    # ---- mirrors, handles (on the doors)
    d.merge(box((.905,-.300,.972),(.150,.085,.092),'bumper',.018,4,None,lambda A:np.stack([A[:,0],A[:,1]*(1-.25*(A[:,0]/.075)),A[:,2]*(1-.12*(A[:,0]/.075))],1))); d.merge(box((.905,-.2560,.972),(.126,.004,.070),'mirror',.002)); d.merge(tube([(.765,-.335,.925),(.800,-.325,.935),(.850,-.310,.952)],[.030,.027,.024],12,'bumper',sq=(.6,1.1)))
    P=np.array([[K.side(y,z,.0015) for y in np.linspace(.470,.610,10)] for z in (.560,.574,.588)]); d.merge(grid(P,'shut')); P=np.array([[K.side(y,.5745+dz,o) for dz,o in ((-.009,.002),(-.008,.012),(0,.0145),(.008,.012),(.009,.002))] for y in np.linspace(.484,.596,10)]); d.merge(grid(P,'gloss')); d.merge(revolve([(.0005,.004),(.0075,.004),(.0085,0)],20,'steel').moved(lambda A:A+K.side(.648,.690,.0)))
    # ---- below: floor pan and wheel wells
    q.merge(box((.28,-.1,.185),(.56,3.2,.02),'liner',.004)); q.merge(box((.62,0,.172),(.42,1.66,.02),'liner',.004)); [well(q,y,R,.386,.50,.880) for y in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj; import timeside
    m,parts,L=body(); q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin2; O+=cabin2.coupe(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_glass','door_parts')]; O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.792,YF,.100),('wheel_FR',-.792,YF,.100),('wheel_RL',.790,YR,.118),('wheel_RR',-.790,YR,.118)):
        w=turbine(wd); w=timeside.wheel(w if x>0 else w.mirrored(),wd,1 if x>0 else -1); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.140,mat='steel'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    from scene import controls; return O+controls()
def swing(o,s,a): o.rotation_euler.y=-s*a
