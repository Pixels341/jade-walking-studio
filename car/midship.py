import sys
"""Red mid-engined two-seater of the eighties: pop-up lamps, glass roof panels, flying buttresses, wing on three feet.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.20; R=.300; YF,YR=-AX,AX
H=V(.345,.225,.335); WC=V(.345,-.040,.722); WT=math.radians(22)
wide=pch([-1.95,-1.6,-1.2,-.8,0,.7,1.2,1.6,1.9],[.800,.828,.846,.840,.838,.842,.850,.840,.818])
crest_z=pch([-2.05,-1.9,-1.6,-1.2,-.75,-.3,.2,.6,1.0,1.4,1.7,1.95],[.585,.622,.690,.768,.852,.872,.888,.902,.914,.922,.926,.926])
mid_z=pch([-2.05,-1.9,-1.6,-1.2,-.85,-.3,.3,.7,1.0,1.5,1.95],[.600,.640,.712,.794,.866,.872,.885,.905,.922,.934,.938])
sill=pch([-2.05,-1.1,-.9,.9,1.1,2.0],[.185,.180,.165,.165,.185,.27])
crest_x=lambda y:wide(y)-pch([-2.0,-1.3,-.7,0,.8,1.3,2.0],[.100,.090,.072,.062,.064,.072,.084])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.4)
F6=(.93,.78,.55,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.060,zb),(w-.022,zb+.022),(w-.010,.330),(w,.470),(w-.002,.600),(w-.012,zc-.120),(lerp(w-.016,xc,.34),zc-.034),(xc+.008,zc-.001))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.170,.225,.300,.385,.455,.525,.580,.618]; FY=[-1.990,-2.022,-2.030,-2.062,-2.084,-2.074,-2.040,-1.965]; FB=[.13,.13,.13,.135,.14,.145,.15,.15]
RZ=[.265,.320,.410,.500,.560,.690,.830,.928]; RY=[1.940,1.988,2.006,2.004,1.950,1.930,1.912,1.892]; RB=[.09,.09,.09,.09,.085,.075,.07,.07]
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/.70; s=1 if front else -1; P=[V(x*(1 if i<5 else 1-.008*(i-4)),yc[i]+s*bow[i]*k**2.3,z[i]-(.004*k**2 if i>5 else 0)) for i in range(8)]
    ys=({0:-1.64,.26:-1.62,.50:-1.57,.70:-1.48} if front else {0:1.60,.26:1.60,.50:1.58,.70:1.54})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.775,.812,.822,.828,.830,.822,.804,.768]; ys=[-1.755,-1.785,-1.795,-1.810,-1.815,-1.805,-1.785,-1.735]; z=[.170,.225,.300,.385,.455,.530,.592,.642]; sp=-1.36
    else: xs=[.775,.820,.836,.838,.826,.816,.800,.764]; ys=[1.780,1.835,1.855,1.855,1.805,1.795,1.785,1.770]; z=[.265,.320,.410,.500,.560,.690,.830,.918]; sp=1.44
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.26,.50,.70)]+[corner_col(True)]+[side_col(y) for y in (-1.50,-1.20,-.90,-.60,-.25,.10,.45,.75,1.0,1.20,1.46)]+[corner_col(False)]+[end_col(x,False) for x in (.70,.50,.26,0)]
    return net(cols)
ZP=.470; SK=.292                                            # height of the pinstripe, top of the skirt
def push(A):
    x,y,z=A.T; s=smooth((x-.60)/.08); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.22)/.10); o+=a*(.012*(1-smooth((r-.352)/.050))+.008*np.exp(-((r-.42)/.05)**2))
    f=smooth((y+.86)/.05)*(1-smooth((y-.80)/.05)); o+=f*.022*np.clip((SK+.006-z)/.010,0,1); sh=smooth((y+.86)/.2)*(1-smooth((y-.80)/.2)); o+=sh*.006*np.where(z>.690,np.clip(1-(z-.690)/.05,0,1),np.clip(1-(.690-z)/.20,0,1))
    a=np.abs(x); zz=z+smooth((z-.58)/.04)*smooth((y+1.94)/.25)*(1-smooth((y+.90)/.12))*(.010*(1-smooth((a-.235)/.022))); return np.stack([x+o*s,y,zz],1)
#          belt x, belt z, edge y, x, z, centre y, z
ST=[(.742,.846,-.745,.724,.872,-.880,.874),(.750,.852,-.610,.700,.948,-.735,.950),(.758,.860,-.390,.656,1.064,-.500,1.074),(.764,.870,-.170,.612,1.166,-.260,1.186),(.767,.876,-.030,.590,1.212,-.100,1.236),(.768,.884,.170,.580,1.232,.150,1.262),(.768,.892,.420,.578,1.232,.420,1.264),(.766,.900,.640,.580,1.212,.640,1.242),(.762,.906,.860,.592,1.140,.860,1.158),(.754,.912,1.100,.612,1.060,1.100,1.070),(.742,.918,1.340,.634,.982,1.340,.990),(.732,.922,1.500,.648,.934,1.500,.938)]
G=House(ST,.030,.012,2.6,.017)
YW=.752; IN=.050                                            # where the roof ends; width of the trim on the buttresses
DO=Outline(np.concatenate([crom([(-.738,.862),(-.746,.72),(-.742,.52),(-.728,.370),(-.690,.306)],5),crom([(-.62,.300),(-.10,.300),(.400,.302),(.470,.330),(.496,.420),(.504,.62),(.506,.80),(.500,.900)],5),[(.462,1.168)],crom([(.430,1.186),(.20,1.190),(.020,1.176),(-.110,1.136),(-.300,1.050),(-.520,.946),(-.690,.872)],5)]))
WIN=bend([(.0,.892),(.455,.904),(.422,1.150),(.20,1.158),(.035,1.146),(-.090,1.106),(-.290,1.014),(-.480,.920),(-.555,.880),(.0,.892)],.018)[:-1]
WQ=bend([(.70,.916),(.985,.924),(.800,1.060),(.690,1.140),(.640,1.156),(.508,1.158),(.546,.914),(.70,.916)],.014)[:-1]
VT=bend([(1.10,.930),(1.016,.928),(1.016,.968),(1.120,.976),(1.190,.932),(1.10,.930)],.010)[:-1]
HINGE=V(.800,-.738,0); GAP=.0026
CK=crom([(0,-.700),(.32,-.690),(.550,-.655),(.680,-.585),(.722,-.44),(.728,-.10),(.728,.40),(.715,.640),(.640,.725),(.34,.740),(0,.740)],6)
LP=bend([(.560,-1.880),(.404,-1.912),(.424,-1.606),(.706,-1.556),(.738,-1.700),(.728,-1.782),(.560,-1.880)],.016)[:-1]          # lamp lids seen from above
LH=V(0,-1.590,.700)                                         # the lids turn about this line
BAND=[(-.02,.812),(.748,.808),(.764,.796),(.772,.590),(.758,.576),(-.02,.576)]
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    for z in (SK-.004,SK+.006): m.split(lambda P:P[:,2]-z,m.where(lambda c:(c[:,0]>.62)&(np.abs(c[:,1])<.95)&(np.abs(c[:,2]-z)<.05)))
    m.split(lambda P:P[:,2]-.690,m.where(lambda c:(c[:,0]>.60)&(np.abs(c[:,1])<1.86)&(np.abs(c[:,2]-.690)<.05)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.350,.007,.05)
    front=lambda c:c[:,1]<-1.62; rear=lambda c:c[:,1]>1.60; side=lambda c:c[:,0]>.60; inw=V(0,1,0)
    # ---- front: slot between bumper and air dam, amber lamps in its ends
    sl=L['slot']=Outline([(-.02,.372),(.500,.374),(.566,.392),(.690,.394),(.712,.376),(.700,.318),(.560,.302),(-.02,.296)],(0,2)); pocket(m,sl,lambda c:front(c)&(c[:,2]<.44)&(c[:,2]>.24)&(c[:,0]<.76),inw,.055,'paint','shut',.010)
    # ---- tail: black band for the lamps
    bd=L['band']=Outline(BAND,(0,2)); bc=lambda c:rear(c)&(c[:,2]>.52)&(c[:,2]<.87)&(c[:,0]<.80); pocket(m,bd,bc,-inw,.012,'gloss','gloss',.004)
    # ---- pinstripe all the way round
    for w in (-.0062,-.0022,.0022,.0062): m.split(lambda P:P[:,2]-ZP-w,m.where(lambda c:np.abs(c[:,2]-ZP)<.03))
    m.paint([i for i in m.where(lambda c:(np.abs(np.abs(c[:,2]-ZP)-.0042)<.0019)) if m.M[i]=='paint'],'pin')
    # ---- shut lines
    fb=Curve(crom([(0,-1.948),(.22,-1.940),(.404,-1.912),(.560,-1.880),(.728,-1.782),(.800,-1.735)],6)); groove(m,fb,lambda c:(c[:,2]>.57)&(c[:,1]<-1.68)&(c[:,0]<.78),d=(0,0,1)); bn=Curve([(.404,-1.920),(.424,-1.606),(.700,-1.557),(.704,-1.30),(.706,-1.0),(.704,-.76)]); groove(m,bn,lambda c:(c[:,2]>.60)&(c[:,1]>-1.915)&(c[:,1]<-.765)&(c[:,0]<.76),d=(0,0,1))
    for y0,s in ((-1.690,-1),(1.660,1)): c_=Curve([(y0,.200),(y0,.420),(y0+s*.020,.560),(y0+s*.030,.640)],(1,2)); groove(m,c_,lambda c:side(c)&(np.abs(c[:,1]-y0)<.09)&(c[:,2]<(.590 if s<0 else .555))&(c[:,2]>.20))
    c_=Curve([(1.40,.556),(1.69,.556),(1.80,.552),(1.95,.548)],(1,2)); groove(m,c_,lambda c:(c[:,1]>1.685)&(c[:,1]<1.90)&(c[:,0]>.70)&(np.abs(c[:,2]-.553)<.06)); lid=Curve(crom([(0,1.700),(.40,1.700),(.500,1.690),(.520,1.660),(.520,1.40),(.520,1.02),(.500,.985),(.40,.975),(0,.975)],6)); groove(m,lid,lambda c:(c[:,2]>.86)&(c[:,1]>.94)&(c[:,1]<1.76)&(c[:,0]<.58),d=(0,0,1)); tl=Curve([(.565,1.40),(.590,1.60),(.600,1.75),(.606,1.93)]); groove(m,tl,lambda c:(c[:,2]>.89)&(c[:,1]>1.50)&(c[:,1]<1.90)&(c[:,0]<.68),d=(0,0,1))
    # ---- side air intake behind the door
    iv=L['iv']=Outline(bend([(.660,.836),(.590,.836),(.580,.560),(.716,.560),(.738,.836),(.660,.836)],.014)[:-1]); ic=lambda c:side(c)&(c[:,1]>.5)&(c[:,1]<.85)&(c[:,2]>.48)&(c[:,2]<.88); rim(m,iv,ic,0,.012,.005,'paint'); pocket(m,iv,ic,V(-1,0,0),.045,'paint','shut',.006)
    # ---- handle recess, side markers
    hr=Outline(bend([(.36,.795),(.300,.795),(.300,.742),(.420,.742),(.420,.795),(.36,.795)],.012)[:-1]); L['hr']=hr
    for y0,y1,mt in ((-1.700,-1.575,'amber'),(1.575,1.700,'red')): pass
    # ---- lamp lids: cut free, dark box below
    lidcut(m,L,LP,lambda c:(c[:,2]>.56)&(c[:,1]<-1.50)&(c[:,1]>-2.0)&(c[:,0]>.36))
    # ---- louvres in the engine cover
    L['lou']=[]
    for x0,x1,y0,y1 in ((.150,.440,1.080,1.250),(.150,.440,1.300,1.440)): o=Outline(bend([((x0+x1)/2,y0),(x0,y0),(x0,y1),(x1,y1),(x1,y0),((x0+x1)/2,y0)],.010)[:-1],(0,1)); pocket(m,o,lambda c:(c[:,2]>.86)&(c[:,1]>1.0)&(c[:,1]<1.55)&(c[:,0]<.5),V(0,0,-1),.016,'paint','shut',.003); L['lou'].append((x0,x1,y0,y1))
    # ---- body top under the glass; opening of the cabin
    s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.90)&(c[:,1]<1.0)&(c[:,0]<.80)); s,_=m.split(lambda P:P[:,0]-G.bx(np.clip(P[:,1],-.745,1.5))+.004,s); s,_=m.split(lambda P:-.862+.13*(np.abs(P[:,0])/.72)**2.6-P[:,1],s); s,_=m.split(lambda P:P[:,1]-.925,s); m.paint(s,'satin'); ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.76)&(c[:,1]>-.86)&(c[:,1]<.90)); hole,_=m.split(ck,s); m.drop(hole)
    # ---- glasshouse
    Q=G.mesh(); s,_=Q.split(lambda P:P[:,2]-(crest_z(P[:,1])-.004),[i for i,c in enumerate(Q.cen()) if c[2]<1.0 and c[0]>.60]); Q.drop(s); gl={}; L['panes']={}
    tpf=lambda c:c[:,0]<G.xe(c[:,1])+.004; Q.split(lambda P:P[:,1]-YW,Q.where(lambda c:np.abs(c[:,1]-YW)<.05)); s=Q.where(lambda c:(c[:,1]>YW)&tpf(c)); a,b=Q.split(lambda P:P[:,0]-G.xe(P[:,1])+IN,s); L['trim_in']=[(np.array(Q.P[u]),np.array(Q.P[v])) for u,v in Q.boundary(a) if abs(Q.P[u][0]-float(G.xe(Q.P[u][1]))+IN)<2e-3 and abs(Q.P[v][0]-float(G.xe(Q.P[v][1]))+IN)<2e-3]; Q.drop(a); Q.paint([i for i in b if len(Q.F[i])],'satin')
    # black round the windows: pillars, door frames, roof edge
    Q.split(lambda P:P[:,1]+.030,Q.where(lambda c:np.abs(c[:,1]+.03)<.05)); blk=lambda c:(c[:,1]<-.030)&(c[:,0]>.05); Q.paint(Q.where(lambda c:(c[:,1]<-.03)),'gloss'); qo=Outline([(-.9,.80),(.996,.80),(.996,.934),(.812,1.072),(.700,1.153),(.640,1.170),(.600,1.40),(-.9,1.40)]); s=Q.where(lambda c:G.side(c)&(c[:,1]>-.05)&(c[:,1]<1.05)); a,_=Q.split(qo,s); Q.paint(a,'gloss')
    vt=Outline(VT); a=cut(Q,vt,lambda c:G.side(c)&(c[:,1]>.95)&(c[:,1]<1.25)); Q.recess(a,lambda P:P+V(-.014,0,-.003),'satin','shut')
    # roof: glass panels either side of a bar
    rp=whole([(.0,-.004),(.30,.002),(.56,.012),(.60,.016),(.60,.520),(.56,.524),(.30,.528),(0,.530)],1); ro=Outline(rp,(0,1)); s=cut(Q,ro,lambda c:(c[:,1]>-.05)&(c[:,1]<.60)&(c[:,0]<.63)&(c[:,2]>1.12)); s,_=Q.split(lambda P:.050-P[:,0],s); s,_=Q.split(lambda P:P[:,0]-G.xe(P[:,1])+.030,s); N=Q.normals(s,1); g=Q.copy(s,m='tglass'); L['ttop']=g; L['ttop_rim']=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary(s)]; Q.drop(s)
    def pane(w,ax,cond,name,edgew=.014,mat='satin'):
        o=Outline(w,ax); i=cut(Q,lambda P:o(P)-edgew,cond); j,k=Q.split(o,i); Q.recess(k,lambda P:P+V(-.0012,0,-.0006),mat,mat); g=Q.copy(j,m='glass'); N=Q.normals(j,1); g.P=[p-n*.005 for p,n in zip(g.P,[N[a] for a in dict.fromkeys(a for f in j for a in Q.F[f])])]; Q.drop(j); gl[name]=g; L['panes'][name]=o; return o
    pane(WIN,(1,2),G.side,'door'); pane(WQ,(1,2),G.side,'quarter')
    ws=whole([(0,-.852),(.20,-.843),(.38,-.822),(.54,-.784),(.652,-.722),(.656,-.700),(.620,-.540),(.580,-.360),(.545,-.200),(.528,-.118),(.505,-.106),(.38,-.128),(.20,-.142),(0,-.148)]); pane(ws,(0,1),lambda c:(c[:,1]<-.03)&(c[:,2]>.85)&(c[:,0]<G.xe(c[:,1])+.02),'screen',.020)
    Q.paint([i for i in Q.where(lambda c:(c[:,1]<-.03)&(c[:,1]>-.092+.05*(c[:,0]/.55)**2)&(c[:,0]<.535)) if Q.M[i]=='gloss'],'paint')
    # ---- door
    s=m.where(lambda c:(c[:,0]>.60)&(c[:,1]>-.90)&(c[:,1]<.70)&(c[:,2]>.20)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); hc=cut(m,hr,lambda c:side(c)&(c[:,1]>.25)&(c[:,1]<.47)&(c[:,2]>.70)&(c[:,2]<.84)); m.recess(hc,lambda P:P+V(-.022,0,0),'paint','paint'); ins=[i for i in m.where(lambda c:(c[:,0]>.58)&(c[:,1]>-.90)&(c[:,1]<.70)&(DO(c)<-GAP)&(c[:,2]>.2))]; door=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,[i for i in rest if len(m.F[i])],DO,GAP); m.drop(ins); m.drop(strip)
    s=Q.where(lambda c:G.side(c)&(c[:,1]<.62)); ins,rest=Q.split(lambda P:DO(P)+GAP,s); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); door.merge(Q.copy(ins)); L['house_rims']=(edge(Q,ins,DO,-GAP),edge(Q,rest,DO,GAP)); Q.drop(ins); Q.drop(strip)
    L['door']=door; L['panes_glass']=gl; m.merge(Q.clean()); return m,{},L
def eight(hw,r0=.205):
    """flat silver alloy with eight drop-shaped holes"""
    q=Mesh(); tread(q,R,hw,r0); g='alloy'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.003,hw+.003),(r0-.010,hw-.001),(r0-.014,hw-.016),(r0-.020,hw-.026)],96,g)); q.merge(revolve([(r0-.020,hw-.070),(r0-.026,-hw+.02)],72,g))
    face=pch([0,.045,.060,.085,.150,r0-.020],[hw-.020,hw-.020,hw-.014,hw-.012,hw-.016,hw-.026]); rr=np.concatenate([np.linspace(.0005,.060,8),np.linspace(.070,r0-.020,15)]); a=np.arange(160)/160*2*math.pi; d=grid(np.array([[(float(face(r)),r*math.cos(t),r*math.sin(t)) for t in a] for r in rr]),g,closeu=True,flip=True)
    if np.cross(np.array(d.P[d.F[900][1]])-d.P[d.F[900][0]],np.array(d.P[d.F[900][2]])-d.P[d.F[900][0]])[0]<0: d.flip()
    for k in range(8):
        t=k/8*2*math.pi+.39; o=Outline([((.1330+.0385*math.cos(u))*math.cos(t)-(.0275*(1+.26*math.cos(u)))*math.sin(u)*math.sin(t),(.1330+.0385*math.cos(u))*math.sin(t)+(.0275*(1+.26*math.cos(u)))*math.sin(u)*math.cos(t)) for u in np.arange(28)/28*2*math.pi])
        i=cut(d,lambda P:o(P)-.0045,lambda c:np.hypot(c[:,1]-.133*math.cos(t),c[:,2]-.133*math.sin(t))<.075); j,kk=d.split(o,i); d.recess(kk,lambda P:P-V(1,0,0)*.004*np.clip(-(o(P)-.0045)/.0045,0,1)[:,None],g,g); e=[(np.array(d.P[a_]),np.array(d.P[b_])) for a_,b_ in d.boundary(j)]; d.drop(j)
        for a_,b_ in e: q.add([a_-V(.004,0,0),b_-V(.004,0,0),b_-V(.034,0,0),a_-V(.034,0,0)],[[0,1,2,3]],g)
    q.merge(d.clean()); q.merge(revolve([(.0005,hw-.010),(.024,hw-.010),(.0275,hw-.013),(.028,hw-.024)],36,g)); q.merge(revolve([(.0005,hw-.0088),(.016,hw-.0088),(.0172,hw-.0104)],28,'gloss'))
    for k in range(4): t=k/4*2*math.pi+.78; q.merge(revolve([(.0125,hw-.0168),(.0125,hw-.0120),(.0105,hw-.0118),(.0100,hw-.026)],18,'satin').moved(lambda A:A+V(0,.050*math.cos(t),.050*math.sin(t)))); q.merge(revolve([(.0005,hw-.011),(.0066,hw-.011),(.0078,hw-.016),(.0078,hw-.028)],6,'chrome').moved(lambda A:A+V(0,.050*math.cos(t),.050*math.sin(t))))
    brake(q,hw,r0,.128); return q
POP=math.radians(47)
def face(q,f,w,h):
    """one square ribbed lamp"""
    q.merge(grid(np.array([[f(x,z,o) for x,z in rrect((w-.026)*s,(h-.010)*s,.22)] for s,o in ((1,-.004),(1,.006),(.955,.008),(.93,.002))]),'gloss',closeu=True)); q.merge(grid(np.array([[f(x,z,o) for x,z in rrect((w-.026)*s,(h-.010)*s,.22)] for s,o in ((.93,.002),(.80,-.012),(.55,-.026),(.25,-.034),(.02,-.036))]),'chrome',closeu=True)); q.merge(grid(np.array([[f(x,z,o) for x,z in rrect((w-.026)*s,(h-.010)*s,.22)] for s,o in ((.945,.006),(.6,.010),(.02,.0115))]),'clear',closeu=True))
    q.merge(revolve([(.034,-.004),(.032,.006),(.020,.013),(.0005,.015)],26,'projector','y').moved(lambda A:A*V(1,-1,1)+f(0,0,-.024)).flip()); [q.merge(tube(np.array([f(x*w/2,-h*.40,.0095),f(x*w/2,h*.40,.0095)]),.0007,4,'chrome',cap=False)) for x in np.linspace(-.74,.74,9)]
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); gl=L['panes_glass']; fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); sd=lambda y,z,o=0:K.side(y,z,o); from controls import both,wiper; from scene import control
    # ---- pop-up lamps and the dark boxes they lie in
    control('popup',both(popups(L,LP,LH,POP,.436,.694,face)),LH,(-1,0,0),'popup',POP); 
    lidhole(q,L,LP,.445)
    # ---- front lamps in the slot, side markers, emblem, washers
    patch(q,lambda a,b,o:fr(a,b,-.018+o),.545,.690,.326,.382,'amber',0,.003); [q.merge(tube(np.array([fr(x,z,-.0145) for x in np.linspace(.549,.686,8)]),.0009,4,'shut',cap=False)) for z in (.340,.354,.368)]
    for y0,y1,mt in ((-1.655,-1.545,'amber'),(1.560,1.650,'red')): patch(q,lambda a,b,o:sd(a,b,o),y0,y1,.452,.488,mt,.003,.003); q.merge(tube(np.array([sd(y_,z_,.002) for y_,z_ in ((y0-.004,.448),(y1+.004,.448),(y1+.004,.492),(y0-.004,.492),(y0-.004,.448))]),.0030,6,'shut',cap=False))
    e=K.top(0,-1.880,.001); sh=[(-.022,.018),(0,.022),(.022,.018),(.020,-.004),(0,-.024),(-.020,-.004)]; n=unit(V(0,-.30,1)); M=np.stack([V(-1,0,0),np.cross(n,V(-1,0,0)),n],1); one.merge(prism(sh,(0,1,2),-.004,.0035,'chrome',.0015).moved(lambda A:A@M.T+e)); one.merge(prism([(a*.72,b*.72) for a,b in sh],(0,1,2),.003,.0046,'badge').moved(lambda A:A@M.T+e)); [one.merge(ell(K.top(x,-.985,.002),(.012,.016,.006),'satin',14,8)) for x in (-.26,.26)]
    # ---- air dam edge, skirt ends, mud flaps
    def lipp(p): return [(-.03,.250),(.008,.250),(.018,.238),(.020,.196),(.014,.168),(-.05,.166)]
    q.merge(lipsweep(L,lipp,'paint',-1.575,56)); 
    q.merge(prism([(1.530,.350),(1.556,.350),(1.572,.118),(1.560,.112),(1.548,.118)],(1,2,0),.665,.852,'paint',.002)); q.merge(prism([(1.5305,.345),(1.5290,.345),(1.5465,.120),(1.5480,.120)],(1,2,0),.668,.849,'satin'))
    # ---- side intake: slanting red slats
    for z in np.linspace(.590,.812,8): a,b=[lerp(.584,.594,(z-.56)/.276),lerp(.718,.736,(z-.56)/.276)]; y_=np.linspace(a+.001,b-.001,7); q.merge(grid(np.array([[sd(v,z-.012,-.004) for v in y_],[sd(v,z-.015,-.001) for v in y_],[sd(v,z-.008,-.006) for v in y_],[sd(v,z+.012,-.034) for v in y_],[sd(v,z+.008,-.036) for v in y_]]),'paint',closev=True)); q.merge(grid(np.array([[sd(v,z-.012,-.004) for v in y_],[sd(v,z-.015,-.001) for v in y_],[sd(v,z-.008,-.006) for v in y_],[sd(v,z+.012,-.034) for v in y_],[sd(v,z+.008,-.036) for v in y_]]),'paint',closev=True).flip())
    # ---- door handle: a flap in the recess
    P=np.array([[sd(y_,.779+dz,o) for dz,o in ((.013,-.004),(.010,.002),(-.006,.002),(-.012,-.003),(-.012,-.010),(.013,-.010))] for y_ in np.linspace(.306,.414,10)]); g=grid(P,'paint',closeu=True); g.F+=[list(range(6))[::-1],[54+i for i in range(6)]]; g.M+=['paint']*2; d.merge(g); d.merge(revolve([(.0005,.004),(.0075,.004),(.0085,0)],20,'steel').moved(lambda A:A+sd(.448,.768,0)))
    # ---- mirrors: square, red
    d.merge(box((.905,-.500,.962),(.176,.088,.106),'paint',.022,5,None,lambda A:np.stack([A[:,0],A[:,1]*(1-.28*(A[:,0]/.088)),A[:,2]*(1-.10*(A[:,0]/.088))+.03*A[:,0]],1))); d.merge(box((.905,-.4540,.962),(.146,.004,.080),'mirror',.002)); d.merge(box((.905,-.4565,.962),(.160,.006,.092),'satin',.003)); d.merge(tube([(.772,-.556,.898),(.805,-.545,.912),(.836,-.525,.930),(.860,-.512,.944)],[.036,.033,.030,.028],14,'paint',sq=(.7,1.2)))
    # ---- belt line
    for a,b,M_ in ((-.700,.495,d),(.510,1.010,q)): M_.merge(tube(np.array([G.at(y_,float(G.bz(y_))+.012,.002) for y_ in np.linspace(a,b,26)]),.0062,6,'satin',sq=(.8,1.4)))
    for z in np.linspace(.936,.966,4): q.merge(tube(np.array([G.at(y_,z,-.004) for y_ in np.linspace(1.020,1.178-(z-.936)*1.2,6)]),.0030,6,'satin',sq=(1.6,.9)))
    # ---- buttresses: inner walls; rear window between them
    zz=lambda x,y:float(K.top(x,y)[2])-.004; pt=[]
    for a,b in L['trim_in']:
        w=lambda p:V(p[0]+.004,p[1],min(p[2],zz(p[0],p[1]))) if p[1]>YW-.01 else p; A_,B_=w(a),w(b); f=[a,b,B_,A_]; n=np.cross(b-a,A_-a); f=f if n[0]<0 else f[::-1]
        if abs(a[0]-b[0])<.03 and a[2]-A_[2]>-1: q.add(f,[[0,1,2,3]],'paint')
    yb,zb=.930,zz(0,.930)+.006; xt=lambda s:float(G.xe(lerp(YW,yb,s)))-IN; zt=lambda x:float(G.skin().top(x,YW-.002)[2]); rw=lambda s,u,o=0:V(xt(s)*u,lerp(YW,yb,s)+o*.8,lerp(zt(xt(0)*u),zb,s)+o*.6); L['rw']=rw
    g=grid(np.array([[rw(s,u,-.004) for u in np.linspace(0,.965,18)] for s in np.linspace(.07,.95,10)]),'glass',flip=True); gl['back']=g
    fr_=[rw(.035,u,.001) for u in np.linspace(0,.975,16)]+[rw(s,.975,.001) for s in np.linspace(.08,.95,12)]+[rw(.965,u,.001) for u in np.linspace(.975,0,16)]; fr_[0][0]=fr_[-1][0]=0; q.merge(tube(np.array(fr_),.0125,8,'satin',cap=False,sq=(.8,1.3))); [q.merge(tube(np.array([rw(s,u,-.0045) for u in np.linspace(0,.93,8)]),.0006,4,'shut',cap=False)) for s in np.linspace(.25,.85,9)]
    # ---- roof panels: rim, bar
    for a,b in L['ttop_rim']:
        m_=(a+b)/2; f=[a,b,b-V(0,0,.010),a-V(0,0,.010)]; q.add(f,[[0,1,2,3]],'satin'); q.add(f,[[3,2,1,0]],'satin')
    # ---- engine cover: slats
    for x0,x1,y0,y1 in L['lou']:
        for y_ in np.arange(y0+.012,y1-.004,.0145): z=float(K.top((x0+x1)/2,y_)[2]); q.merge(box(((x0+x1)/2,y_,z-.0045),(x1-x0-.004,.0110,.0030),'paint',.0010,2,rx(.42)))
    # ---- tail: lamps in the black band
    on=lambda a,b,o:re(a,b,-.012+o); fr2=lambda x0,x1,z0,z1:q.merge(tube(np.array([on(x,z,.002) for x,z in dense([(x0,z0),(x1,z0),(x1,z1),(x0,z1),(x0,z0)],6)]),.0028,5,'shut',cap=False))
    patch(q,on,.452,.735,.682,.790,'ledred',0,.006,14,8,True); patch(q,on,.392,.444,.682,.790,'red',0,.006,6,8,True); patch(q,on,.185,.384,.682,.790,'smoke',0,.006,9,8,True); patch(q,on,.560,.738,.600,.664,'amber',0,.005,10,6,True); patch(q,on,.460,.552,.600,.664,'reverse',0,.005,7,6,True); [fr2(*a) for a in ((.388,.739,.678,.794),(.456,.742,.596,.668))]
    for z in np.linspace(.606,.658,6): q.merge(tube(np.array([on(x,z,.0015) for x in np.linspace(0,.450,16)]),.0024,5,'satin'))
    for z in (.700,.718,.736,.754,.772): q.merge(tube(np.array([on(x,z,.0062) for x in np.linspace(.456,.731,9)]),.0007,4,'red',cap=False))
    import tag; tag.put(one,re,.722,.318,'tag_b',-.004,.012,True); tag.put(one,fr,.352,.300,'tag_f',.003,.03)
    # ---- wing on three feet
    xs=np.linspace(0,.740,44); rows=[]
    for x in xs:
        e=smooth((x-.60)/.14); y0=1.700-.02*(x/.74)**2; c=.215*(1-.10*e); zt_=1.052-.004*(x/.74)**2-.010*e; rows.append([(x,y0,zt_-.024),(x,y0+.020,zt_-.012),(x,y0+c*.45,zt_-.002),(x,y0+c,zt_+.020),(x,y0+c+.004,zt_+.013),(x,y0+c*.55,zt_-.022),(x,y0+.030,zt_-.034)])
    g=grid(np.array(rows),'paint',closeu=True); k=7; g.F.append([len(rows)*k-k+i for i in range(k)]); g.M.append('paint'); q.merge(g)
    def foot(M_,x0,x1,y0,y1,sl):
        r=[]
        for t in np.linspace(0,1,8): z=lerp(float(K.top((x0+x1)/2,(y0+y1)/2)[2])-.006,1.028,t); f=1+.28*(1-t)**2.5; cx,hx=(x0+x1)/2,(x1-x0)/2*f; a,b=lerp(y0-sl,y0,t),y1; r.append([(cx+hx*sx,ay,z+(.012*(ay-y0)/.2 if t>.9 else 0)) for sx,ay in ((-.6,a),(.6,a),(1,a+.03),(1,b-.03),(.6,b),(-.6,b),(-1,b-.03),(-1,a+.03))])
        M_.merge(grid(np.array(r),'paint',closeu=True))
    foot(q,.655,.738,1.715,1.880,.090); foot(one,-.045,.045,1.735,1.850,.030)
    # ---- exhausts, lower panel
    for x in (-.300,-.200): one.merge(revolve([(.024,-.02),(.034,-.02),(.0345,.090),(.038,.096),(.0405,.088),(.0405,-.22)],30,'chrome','y').moved(lambda A:A+V(x,1.930,.232))); one.merge(revolve([(.0005,0),(.0345,0)],30,'shut','y').moved(lambda A:A+V(x,1.945,.232)).flip())
    q.merge(prism([(0,.215),(.70,.225),(.70,.310),(0,.310)],(0,2,1),1.70,1.90,'satin',.005))
    # ---- glass, wipers
    glass=Mesh(); [glass.merge(gl[k]) for k in ('screen','back','quarter')]; glass.merge(L['ttop'])
    for a,b_ in (((-.02,-.872),(.54,-.790)),((-.56,-.790),(-.04,-.872))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.010-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[max(K.top(abs(x_),y_)[2],G.skin().top(abs(x_),y_)[2])+.014 for x_,y_,_ in p]; wiper('wiper_1' if a[0]>-.1 else 'wiper_2',p+V(0,0,.004),(0,.86,.52),1.60)
    q.merge(box((.28,-.1,.178),(.56,3.0,.02),'liner',.004)); q.merge(box((.60,0,.170),(.40,1.56,.02),'liner',.004)); [well(q,y_,R,.360,.48,.838) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body()
    if part=='shell': O=[obj('body',m.clean(),True),obj('door_L',L['door'],loc=tuple(HINGE))]; g=Mesh(); [g.merge(x) for x in L['panes_glass'].values()]; g.merge(L['ttop']); g.merge(L['lid']); return O+[obj('windscreen',g,True)]
    q,one,glass=trim(L); O=[obj('body',m.clean(),True),obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.midship(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); [dd.merge(L[k]) for k in ('door','door_parts')]; dd.merge(L['panes_glass']['door']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.742,YF,.096),('wheel_FR',-.742,YF,.096),('wheel_RL',.746,YR,.100),('wheel_RR',-.746,YR,.100)):
        w=eight(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.128,mat='steel'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'badge':((.42,.010,.008),0,.25,.6,1,0),'pin':((.62,.62,.63),.6,.35,0,1,0),'tglass':((.012,.013,.015),0,.05,.5,.78,0),'smoke':((.030,.020,.022),0,.08,.6,1,0)}); scene.MATS['paint']=((.56,.006,.010),0,.28,1,1,0)
VIEWS={}
