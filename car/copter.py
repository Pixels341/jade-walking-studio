"""Light helicopter of today: round glass nose, open sides, four seats, landing skids, four blades, and a fan in a ring at the tail.
Frame: x to the pilot's left, y backwards, z up (metres); the skids stand on z = 0. Built as one half (x >= 0) and mirrored."""
import sys; from kit2 import *; from parts import ell; import scene; from scene import obj,control,controls,PLANES
from cabin import Plane,RIGHT,UP
from ride import rod,bolt,TAU
import tag
FLOOR=.50; H=V(.36,-.50,.86); STICK=V(.36,-.985,.52); GRIP=V(.36,-.845,1.075); LEVER=V(.615,-.36,.60); LGRIP=V(.615,-.745,.840); MAST=V(0,.10,3.02); FAN=V(0,6.42,1.76); SPAN=5.05; SKID=1.06
# ---------------------------------------------------------------- the skin
NOSE=-2.12; U=lambda y:np.sqrt(np.maximum(0,np.asarray(y,float)-NOSE)); ys=[NOSE,-2.10,-2.03,-1.86,-1.58,-1.20,-.75,-.20,.40,.90,1.30,1.70,2.15,2.70,4.0,6.05]
zt=lambda y,f=pch(U(ys),[.90,.975,1.135,1.36,1.62,1.855,2.010,2.085,2.085,2.060,2.030,1.995,1.955,1.925,1.900,1.880]):f(U(y)); zb=lambda y,f=pch(U(ys),[.90,.835,.730,.610,.500,.430,.405,.400,.410,.500,.735,1.080,1.360,1.500,1.590,1.650]):f(U(y))
wd=lambda y,f=pch(U(ys),[0,.120,.255,.425,.590,.715,.790,.815,.800,.735,.610,.450,.300,.215,.165,.112]):f(U(y)); boom=lambda y:smooth((y-1.0)/1.3)
def ring(y,n=72,grow=0):
    T,B,W=float(zt(y))+grow,float(zb(y))-grow,float(wd(y))+grow; k=float(boom(y)); c=lerp(lerp(B,T,.40),(B+T)/2,k); pu,pl,ps=lerp(.74,1,k),lerp(.52,1,k),lerp(.62,1,k); o=[]
    for t in np.linspace(-math.pi/2,math.pi/2,n):
        s,c_=math.sin(t),max(0,math.cos(t)); q=lerp(pl,ps,smooth((t+.5)/1.0)); o.append((W*c_**q,y,c+(T-c)*s**pu if s>=0 else c-(c-B)*(-s)**lerp(.62,1,k)))
    o[0]=(0,*o[0][1:]); o[-1]=(0,*o[-1][1:]); return o
YS=sorted({round(float(v),4) for v in [*(NOSE+np.linspace(.03,.98,30)**2),*np.arange(-1.14,1.72,.045),*np.arange(1.72,6.06,.12)]})
def half(rows,m,flip=False): return grid(np.array(rows),m,flip=flip)
def skin(): return half([ring(y) for y in YS],'paint',True)
def hem(m,ids,N,deep,mat,out):
    """the thickness of the skin round a hole"""
    e=m.boundary(ids); mp={}
    for a,b in e:
        if abs(m.P[a][0])<1e-5 and abs(m.P[b][0])<1e-5: continue
        for v in (a,b):
            if v not in mp: out.P+=[np.array(m.P[v]),m.P[v]-N[v]*deep]; mp[v]=len(out.P)-2
        out.F.append([mp[a],mp[b],mp[b]+1,mp[a]+1]); out.M.append(mat)
WS=[(-2.5,.985),(-1.80,.950),(-1.42,.960),(-1.235,1.010),(-1.180,1.200),(-1.120,1.420),(-1.045,1.640),(-.985,1.800),(-.965,2.4),(-2.5,2.4)]
D1=crom([(-1.070,.640),(-1.095,.980),(-1.050,1.300),(-.965,1.600),(-.870,1.780),(-.760,1.835),(-.45,1.850),(-.16,1.850),(-.085,1.780),(-.070,1.45),(-.070,1.00),(-.075,.62),(-.130,.520),(-.50,.515),(-.92,.520)],7,True)
D2=crom([(.070,.62),(.065,1.00),(.065,1.45),(.080,1.780),(.150,1.850),(.45,1.845),(.68,1.810),(.790,1.700),(.845,1.45),(.870,1.10),(.860,.80),(.790,.62),(.660,.530),(.40,.515),(.130,.520)],7,True)
CHIN=crom([(.085,.600),(.090,.760),(.120,.820),(.260,.822),(.400,.812),(.440,.760),(.420,.660),(.330,.610),(.200,.590)],6,True); ROOF=crom([(.060,-.86),(.060,-.36),(.090,-.300),(.330,-.300),(.400,-.340),(.420,-.52),(.405,-.76),(.360,-.86),(.200,-.895)],6,True)
band=lambda P:np.interp(P[:,1],[-2.2,-1.6,-1.0,0,1.0,1.8,2.6,4.0,6.1],[.800,.800,.785,.800,.930,1.250,1.560,1.700,1.745])
def body():
    m=skin(); gl=Mesh(); side=lambda c:c[:,0]>.20; low=lambda P:P[:,2]-band(P); inn=Mesh(); hems=Mesh()
    a=m.where(lambda c:np.abs(c[:,2]-band(c))<.10); i,_=m.split(lambda P:np.abs(low(P)-.004)-.016,a); m.paint(i,'stripe'); i,_=m.split(lambda P:low(P)+.022,m.where(lambda c:c[:,2]<band(c)+.02)); m.paint(m.where(lambda c:c[:,2]<band(c)-.022),'cream'); a=m.where(lambda c:(c[:,2]<band(c)-.022)&(c[:,2]>band(c)-.07)); i,_=m.split(lambda P:-(low(P)+.034),a); m.paint([k for k in i if m.cen([k])[0][2]<band(m.cen([k]))[0]-.022],'gold')
    N=m.normals(list(range(len(m.F))),1); full=m.copy(range(len(m.F)))
    def hole(sd,cond,deep,mat,glass=None,frame=0,fmat='gloss'):
        if frame: f=cut(m,sd,cond,frame); m.paint(f,fmat)
        i=cut(m,sd,cond); K=m.normals([k for k,F in enumerate(m.F) if len(F)],1); hem(m,i,K,deep,mat,hems)
        if glass: g=m.copy(i,m=glass); q=[]; back={tuple(np.round(m.P[a],7)):K[a] for k in i for a in m.F[k]}; g.P=[p-back[tuple(np.round(p,7))]*.008 for p in g.P]; gl.merge(g)
        m.drop(i)
    ws=Outline(WS,(1,2)); post=lambda P:np.maximum(ws(P),.017-P[:,0]); hole(post,lambda c:c[:,1]<-.80,.028,'gloss','glass',.020)
    hole(Outline(CHIN,(0,2)),lambda c:(c[:,1]<-1.45)&(c[:,2]<.95),.028,'gloss','glass',.014); hole(Outline(ROOF,(0,1)),lambda c:c[:,2]>1.80,.028,'gloss','sun',.014)
    L={}; hole(Outline(D1,(1,2)),lambda c:side(c)&(c[:,1]<0),.034,'satin',None,.026,'satin'); hole(Outline(D2,(1,2)),lambda c:side(c)&(c[:,1]>0)&(c[:,1]<1.2),.034,'satin',None,.026,'satin')
    # seams, belly hatch, fuel cap
    for y in (1.62,2.30,3.70,5.05): groove(m,lambda P,y=y:P[:,1]-y,lambda c,y=y:np.abs(c[:,1]-y)<.08,.0045,.004,d=(0,0,0))
    m.clean()
    K=m.normals(list(range(len(m.F))),1); ids=m.where(lambda c:(c[:,1]>-1.98)&(c[:,1]<1.02)&(c[:,2]>.47)); q=m.copy(ids); mp={tuple(np.round(m.P[a],7)):K[a] for k in ids for a in m.F[k]}; q.P=[p-mp[tuple(np.round(p,7))]*.030 for p in q.P]; c=q.cen(); q.M=['plastic' if (z<.94 or y<-1.0) else 'lining' for _,y,z in c]; inn.merge(q.flip()); m.merge(hems)
    return m,gl,inn
# ---------------------------------------------------------------- engine house, mast, exhaust
HY=[-.27,-.24,-.16,-.02,.16,.45,.80,1.20,1.55,1.85,2.02]
hz=pch(HY,[2.02,2.10,2.20,2.31,2.390,2.420,2.415,2.360,2.270,2.150,2.060]); hw=pch(HY,[.10,.20,.29,.36,.400,.410,.390,.335,.260,.180,.10])
def house(q):
    rows=[]; n=30
    for y in np.concatenate([np.linspace(-.27,-.02,14),np.linspace(.03,1.55,34),np.linspace(1.60,2.02,14)]):
        b=float(zt(y))-.13; t=float(hz(y)); w=float(hw(y)); R=[p for p in ring(y) if p[2]>1.5][::-1]; sk=lambda x:float(np.interp(x,[p[0] for p in R],[p[2] for p in R]))-.012; r=[(w*math.cos(a)**.60 if a<math.pi/2-1e-6 else 0,b+(t-b)*math.sin(a)**.66) for a in np.linspace(0,math.pi/2,n)]; rows.append([(x,y,max(z,sk(x))) for x,z in r])
    m=grid(np.array(rows),'paint'); K=Skin3(m)
    for o in (Outline(crom([(.10,2.170),(.11,2.300),(.28,2.335),(.48,2.335),(.51,2.190),(.48,2.160),(.15,2.150)],6,True),(1,2)),Outline(crom([(.95,2.150),(.96,2.270),(1.20,2.260),(1.36,2.215),(1.36,2.130),(1.05,2.120)],6,True),(1,2))):
        i=cut(m,o,lambda c:c[:,0]>.15); m.recess(i,lambda P:P-V(.030,0,0),'gloss','grille')
        for k in np.linspace(o.p[:,1].min()+.022,o.p[:,1].max()-.02,6):
            pts=[]
            for y in np.linspace(o.p[:,0].min()+.03,o.p[:,0].max()-.03,9):
                if o(np.array([[0,y,k]]))[0]<-.012: s=K.side(y,k); pts.append(s-V(.012,0,0))
            if len(pts)>2: q.merge(tube(np.array(pts),.0055,6,'satin',sq=(1.6,.6)))
    groove(m,lambda P:P[:,1]-.74,lambda c:np.abs(c[:,1]-.74)<.08,.0045,.004,d=(0,0,0)); m.clean(); q.merge(m)
def static(q,one):
    """q: things on both sides, one: things that are there once"""
    # exhaust: two pipes that turn outwards
    p=crom([(.12,1.62,2.17),(.17,1.86,2.225),(.215,2.02,2.260),(.265,2.16,2.300)],8); q.merge(tube(p,.062,24,'burnt',cap=False)); q.merge(tube(p,.056,24,'shut',cap=False).flip()); q.merge(tube(np.array([p[-1],p[-1]+(p[-1]-p[-2])*.15]),.0655,24,'burnt',cap=False))
    # mast with its swash plate and the rods to the blades
    one.merge(revolve([(.150,2.34),(.165,2.36),(.150,2.45),(.095,2.50),(.062,2.53),(.060,3.00)],36,'satin','z').moved(lambda A:A+V(0,MAST[1],0))); one.merge(revolve([(.060,2.640),(.150,2.640),(.158,2.652),(.158,2.676),(.150,2.688),(.060,2.688)],36,'alloy','z').moved(lambda A:A+V(0,MAST[1],0)))
    for k in range(3): a=k/3*TAU+.4; one.merge(rod((.135*math.cos(a),MAST[1]+.135*math.sin(a),2.44),(.135*math.cos(a),MAST[1]+.135*math.sin(a),2.65),.010,'steel',10))
    # skids: tubes with an upturned nose, two bent cross tubes, steps
    run=crom([(SKID,-2.02,.300),(SKID,-1.93,.185),(SKID,-1.78,.085),(SKID,-1.55,.045),(SKID,-1.0,.040),(SKID,.4,.040),(SKID,1.50,.040),(SKID,1.62,.046)],8); q.merge(tube(run,.040,18,'satin')); q.merge(box((SKID,-.25,.007),(.030,2.40,.014),'steel',.004,2))
    for y in (-.92,.98):
        z0=float(zb(y))+.03; c=crom([(0,y,z0),(.30,y,z0-.004),(.56,y,z0-.030),(.80,y,z0-.120),(.98,y,.150),(SKID,y,.062)],8); q.merge(tube(c,.030,16,'satin',sq=(1,1.45))); q.merge(tube(np.array([(SKID,y-.075,.040),(SKID,y+.075,.040)]),.047,18,'gunmetal')); q.merge(box((.34,y,z0-.012),(.10,.13,.050),'gunmetal',.012,3))
    for y0,y1 in ((-.80,-.42),(.20,.58)):
        q.merge(box((.955,(y0+y1)/2,.290),(.130,y1-y0,.018),'gunmetal',.006,2)); [q.merge(box((.955,y,.3005),(.112,.012,.005),'steel',.0015,1)) for y in np.linspace(y0+.03,y1-.03,8)]
        for y in (y0+.05,y1-.05): q.merge(tube(crom([(.60,y,.445),(.74,y,.385),(.90,y,.282),(SKID-.01,y,.070)],6),.0105,10,'satin'))
    # tail plane with end plates
    def foil(c,ch,th,m='paint',n=22,up=False):
        o=[]
        for t in np.arange(n)/n*TAU: x=.5+.5*math.cos(t); h=th*(2.6*(math.sqrt(x)-x)*.62+.0)*(1 if math.sin(t)>=0 else -1); o.append((h,(x-.30)*ch) if up else ((x-.30)*ch,h))
        return o
    sec=lambda x,ch,th:[(x,5.02+a,1.765+b) for a,b in foil(0,ch,th)]; g=grid(np.array([sec(x,.40,.052) for x in (0,.10,.4,.7,.93,.955)]),'paint',closeu=True,flip=True); q.merge(g); q.merge(tube(np.array([(.0,4.985,1.765),(.955,4.985,1.765)]),.006,6,'steel'))
    pl=lambda z,ch,o,th:[(.965+a,5.02+o+b,z) for a,b in foil(0,ch,th,up=True)]; q.merge(grid(np.array([pl(1.50,.20,.10,.004),pl(1.515,.24,.09,.022),pl(1.62,.36,.03,.034),pl(1.77,.44,0,.038),pl(1.95,.36,.06,.034),pl(2.07,.24,.13,.022),pl(2.085,.20,.14,.004)]),'cream',closeu=True))
    # the ring round the fan, swept up into the fin
    out=lambda a:.575+.012*math.cos(2*a); rows=[]; A=np.arange(84)/84*TAU
    for a in A:
        d=V(0,math.cos(a),math.sin(a)); r0,r1=.425,out(a); prof=[(r0+.050,.126),(r0+.012,.112),(r0,.080),(r0,0),(r0,-.080),(r0+.012,-.112),(r0+.050,-.126),(lerp(r0,r1,.55),-.112),(r1-.035,-.070),(r1-.006,-.030),(r1,0),(r1-.006,.030),(r1-.035,.070),(lerp(r0,r1,.55),.112)]; rows.append([FAN+d*r+V(x,0,0) for r,x in prof])
    g=grid(np.array(rows),'paint',closeu=True,closev=True); n=14; g.M=['satin' if (i%n) in (1,2,3,4) else 'paint' for i in range(len(g.F))]; one.merge(orient_(g))
    fin=lambda z,ch,y,th:[(a,y+b,z) for a,b in foil(0,ch,th,up=True)]; one.merge(grid(np.array([fin(2.18,.66,6.52,.090),fin(2.30,.62,6.58,.074),fin(2.55,.52,6.70,.056),fin(2.80,.42,6.83,.042),fin(2.94,.34,6.90,.028),fin(2.975,.26,6.94,.006)]),'paint',closeu=True)); one.merge(grid(np.array([fin(.985,.18,6.72,.006),fin(1.00,.24,6.69,.030),fin(1.10,.36,6.62,.050),fin(1.32,.56,6.50,.070)]),'cream',closeu=True)); one.merge(tube(crom([(0,6.64,.995),(0,6.78,.960),(0,6.92,.985)],5),.011,8,'steel'))
    for k in range(3): a=k/3*TAU+.52; one.merge(rod(FAN+V(-.045,0,0),FAN+V(-.060,.435*math.cos(a),.435*math.sin(a)),.018,'satin',10))
    one.merge(revolve([(.0005,-.115),(.050,-.108),(.082,-.085),(.092,-.040),(.092,.010),(.0005,.012)],28,'satin').moved(lambda A:A+FAN))
    # lamps: two landing lamps in the chin, position lamps, beacon; aerials, air data tube, handles
    lamp(q,(.150,-1.880,.572),unit(V(0,-.86,-.52)),.050,'projector','gloss',36); one.merge(ell((.985,4.90,1.775),(.014,.030,.018),'navr',18,12)); one.merge(ell((-.985,4.90,1.775),(.014,.030,.018),'navg',18,12)); one.merge(ell((0,7.075,2.90),(.012,.022,.016),'navw',16,10))
    one.merge(revolve([(.050,0),(.050,.014),(.040,.018),(.0005,.018)],28,'satin','z').moved(lambda A:A+V(0,1.42,float(hz(1.42))-.004))); one.merge(ell((0,1.42,float(hz(1.42))+.030),(.032,.032,.040),'beacon',22,14))
    one.merge(fin_((0,2.75,1.93),.22,.13)); one.merge(fin_((0,3.60,1.905),.16,.09)); one.merge(tube(crom([(-.30,-1.93,.800),(-.31,-2.02,.795),(-.31,-2.20,.800),(-.31,-2.34,.800)],5),[*np.linspace(.013,.009,16)],10,'steel')); one.merge(tube(crom([(.0,.62,.40),(.0,.66,.33),(.0,.90,.25),(0,1.06,.24)],5),.007,8,'satin'))
    for y in (-.045,.965): x=float(ring(y,72)[40][0]); c=crom([(x-.012,y,1.02),(x+.030,y,1.05),(x+.036,y,1.18),(x+.024,y,1.33),(x-.016,y,1.37)],5); q.merge(tube(c,.0095,10,'satin'))
    tag.tag(one,V(0,1.600,.905),unit(V(0,.86,-.50)),'tag_b',.300,.060)
def fin_(c,h,ch):
    r=[[(a*k,c[1]+(b-.3)*ch*k+(1-k)*.10+u*.06,c[2]+u*h) for a,b in ((0,0),(.010,.25),(.007,.7),(0,1),(-.007,.7),(-.010,.25))] for u,k in ((0,1),(.5,.86),(.95,.66),(1,.4))]; return grid(np.array(r),'satin',closeu=True)
def orient_(g):
    c=g.cen(); f=g.F[7]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[1]]); d=g.cen([7])[0]-FAN; d[0]=0; return g if (n@V(-1 if g.cen([7])[0][0]<0 else 1,0,0))>0 else g.flip()
# ---------------------------------------------------------------- the inside
def seat(x0,y0):
    import cabin2
    return cabin2.bucket(x0,1 if x0>0 else -1,V(x0,y0,H[2]),lean=13,floor=FLOOR,top_=.78,insert='greycloth',main='leather',ribs=.062,horizontal=False,name=None,wing='leather',belt='lap')
def inside(L):
    I=Mesh(); both=Mesh(); W=lambda y,z:float(np.interp(z,[p[2] for p in ring(y)],[p[0] for p in ring(y)]))-.030
    yy=np.linspace(-1.52,1.0,30); both.merge(grid(np.array([[(x*(W(y,FLOOR+.02)),y,FLOOR) for x in np.linspace(0,1,12)] for y in yy]),'mat',flip=False)); both.merge(grid(np.array([[(x*W(1.0,z),1.0,z) for x in np.linspace(0,1,14)] for z in np.linspace(FLOOR,float(zt(1.0))-.035,30)]),'greycloth',flip=False))
    for y in np.linspace(-1.30,.90,12): both.merge(box((.36,y,FLOOR+.001),(.62,.010,.006),'rubber',.002,1))
    both.merge(box((.62,-.02,FLOOR+.012),(.10,1.90,.022),'satin',.006,2)); pass
    # roof console with switches, grab handles
    r=Mesh(); z=float(zt(-.72))-.075; P=Plane((0,-.70,z),RIGHT,V(0,-1,.10)); r.merge(P.box(0,0,.30,.42,.050,'satin',.014,-.012))
    if P.n[2]>0: P.n=-P.n
    F=Plane((0,-.70,z-.0375),V(1,0,0),V(0,-1,.10)); F.n=np.cross(F.u,F.v); F=F if F.n[2]<0 else Plane((0,-.70,z-.0375),V(-1,0,0),V(0,-1,.10))
    for j,b in enumerate((-.13,-.055,.020)):
        for i,a in enumerate((-.105,-.063,-.021,.021,.063,.105)):
            if (i,j) in ((1,2),(4,2)): continue
            r.merge(F.box(a,b,.020,.036,.006,'button',.003,.003)); r.merge(rod(F.at(a,b,.004),F.at(a,b+.010*(1 if (i+j)%3 else -1),.022),.0036,'steel',8))
    r.merge(F.box(0,.135,.24,.060,.004,'gloss',.004,.002)); [r.merge(F.box(a,.135,.022,.030,.003,'lampy' if k in (1,4) else 'lampg',.003,.004)) for k,a in enumerate((-.090,-.054,-.018,.018,.054,.090))]
    control('dome',F.box(-.063,.020,.024,.040,.012,'gloss',.003,.006),F.at(-.063,.020,.006),-F.n,'push',.004); control('lights',F.box(.063,.020,.024,.040,.012,'stripe',.003,.006),F.at(.063,.020,.006),-F.n,'push',.004)
    lampz=float(zt(.25))-.045; r.merge(revolve([(.055,0),(.055,.012),(.046,.016)],30,'satin','z').moved(lambda A:A*V(1,1,-1)+V(0,.25,lampz)).flip()); L['one'].merge(r)
    control('lit_dome',revolve([(.0005,.022),(.024,.020),(.044,.012),(.046,.004)],28,'domelens','z').moved(lambda A:A*V(1,1,-1)+V(0,.25,lampz)).flip(),(0,.25,lampz),(0,0,-1),'lamp',0)
    # the panel: a stalk between the pilots' feet and a hood with three screens
    s=[(-1.60,.50),(-1.30,.50),(-1.235,.70),(-1.225,.90),(-1.60,.90)]; I.merge(prism(s,(1,2,0),-.165,.165,'satin',.018)); T=math.radians(20); f=V(0,math.cos(T),math.sin(T)); Q=Plane((0,-1.262,1.010),(-1,0,0),V(0,-math.sin(T),math.cos(T))); Q=Q if Q.n[1]>0 else Plane((0,-1.262,1.010),(1,0,0),V(0,-math.sin(T),math.cos(T))); L['Q']=Q
    X=np.linspace(-.555,.555,34); rows=[]
    for x in X:
        k=abs(x)/.555; y0=-1.262-.05*k**2; drop=.055*k**2.6; rows.append([(x,y0+.012,.900+.010*k),(x,y0-.026,.888+.02*k),(x,y0-.20,.905+.03*k),(x,y0-.33+.10*k,.965),(x,y0-.32+.10*k,1.02),(x,y0-.20,1.088-drop),(x,y0-.06,1.118-drop),(x,y0+.030,1.122-drop),(x,y0+.040,1.112-drop),(x,y0+.026,1.104-drop),(x,y0-.040,1.098-drop)])
    g=grid(np.array(rows),'leather',flip=False); I.merge(g); e=[[(1 if s>0 else -1)*.555*k if False else p[0],p[1],p[2]] for s in (1,) for k in (1,) for p in rows[-1]]; I.add(e,[list(range(len(e)))],'leather'); I.add([(-a,b,c) for a,b,c in e],[list(range(len(e)))[::-1]],'leather')
    I.merge(Q.box(0,0,1.060,.196,.012,'plastic',.006,-.010))
    for a,w,h,name in ((-.345 if Q.u[0]<0 else .345,.250,.166,'info'),(0,.258,.172,'screen'),(.345 if Q.u[0]<0 else -.345,.250,.166,'tuner')):
        I.merge(Q.box(a,.004,w+.026,h+.020,.012,'gloss',.007,.002)); I.add([Q.at(a-w/2,.004-h/2,.0088),Q.at(a+w/2,.004-h/2,.0088),Q.at(a+w/2,.004+h/2,.0088),Q.at(a-w/2,.004+h/2,.0088)],[[0,1,2,3]],name); PLANES[name]=(Q.at(a-w/2,.004-h/2),Q.u*w,Q.v*h); [I.merge(Q.box(a+(i-2)*.044,-h/2-.0005,.022,.0062,.004,'button',.0015,.0085)) for i in range(5)]
    for a in (-.170,.170): [I.merge(Q.box(a,b,.018,.018,.012,'button',.004,.004)) for b in (-.045,0,.045)]
    # middle stalk: radio, start button
    G=Plane((0,-1.228,.800),Q.u,V(0,-.06,1)); I.merge(G.box(0,0,.27,.150,.010,'gloss',.005,.002)); [I.merge(G.box(a,.040,.034,.016,.004,'button',.002,.008)) for a in (-.045,0,.045)]; I.merge(G.box(0,.0,.110,.026,.003,'dial',.002,.0075)); [I.merge(G.box(a,-.045,.034,.016,.004,'button',.002,.008)) for a in (-.045,0,.045)]
    control('start',G.turn([(.0005,.020),(.0120,.019),(.0135,.012),(.0135,.004)],-.100,.040,24,'red'),G.at(-.100,.040,.004),-G.n,'push',.004); control('radio',G.turn([(.0005,.020),(.0110,.019),(.0125,.012),(.0125,.004)],-.100,-.040,24,'steel'),G.at(-.100,-.040,.004),-G.n,'push',.004); control('volume',G.turn([(.0005,.026),(.0130,.025),(.0145,.018),(.0150,.004)],.100,.040,28,'steel'),G.at(.100,.040,.004),G.n,'turn',2.4); control('horn',G.turn([(.0005,.020),(.0110,.019),(.0125,.012),(.0125,.004)],.100,-.040,24,'stripe'),G.at(.100,-.040,.004),-G.n,'push',.004)
    # compass on the post, pedals
    I.merge(ell((0,-1.170,1.235),(.036,.034,.032),'gloss',22,14)); I.merge(rod((0,-1.190,1.12),(0,-1.176,1.21),.007,'satin',8))
    for x0 in (.36,-.36):
        I.merge(rod((x0-.17,-1.335,.60),(x0+.17,-1.335,.60),.012,'steel',10))
        for s_ in (-.10,.10): I.merge(rod((x0+s_,-1.335,.60),(x0+s_,-1.300,.555),.010,'steel',8)); I.merge(box((x0+s_,-1.300,.600),(.085,.016,.130),'rubber',.006,3,rx(-.42))); [I.merge(box(V(x0+s_,-1.291,.600)+rx(-.42)@V(0,0,z_),(.076,.004,.007),'steel',.0015,1,rx(-.42))) for z_ in (-.040,-.013,.013,.040)]
    for x0 in (.36,-.36): I.merge(seat(x0,H[1])); I.merge(box((x0,H[1]-.02,(FLOOR+H[2]-.20)/2),(.36,.36,H[2]-.20-FLOOR),'satin',.02,3))
    # the pilot's lever for going up and down sits in a boot; behind: a bench for two
    I.merge(revolve([(.050,0),(.048,.012),(.036,.030),(.030,.060),(.020,.075)],24,'rubber','z').moved(lambda A:A+LEVER-V(0,0,.09))); I.merge(revolve([(.075,0),(.070,.012),(.050,.028),(.040,.040),(.030,.048),(.022,.055)],28,'rubber','z').moved(lambda A:A+STICK-V(0,0,.018)))
    import cabin3; b=Mesh(); cabin3.bench(b,.62,.33,.83,.86,.60,FLOOR,'leather','greycloth'); both.merge(b); [both.merge(box((x,.93,1.50),(.21,.085,.17),'leather',.035,5)) for x in (.31,)]
    I.merge(both); I.merge(both.mirrored()); return I
def stick():
    q=Mesh(); p=crom([STICK,STICK+V(0,.004,.10),STICK+V(0,-.012,.28),STICK+V(0,.060,.44),GRIP+V(0,.018,-.075)],8); q.merge(tube(p,.0125,14,'steel')); a=GRIP+V(0,.018,-.075); d=unit(V(0,-.16,1)); q.merge(tube(np.array([a,a+d*.012,a+d*.05,a+d*.10,a+d*.138,a+d*.150]),[.017,.0215,.0195,.0200,.0215,.016],20,'rubber',sq=(1.18,.92))); q.merge(box(a+d*.146+V(0,.006,0),(.052,.044,.032),'plastic',.011,4)); q.merge(ell(tuple(a+d*.166+V(.008,.010,0)),(.007,.007,.006),'red',14,8)); q.merge(ell(tuple(a+d*.166+V(-.010,.004,0)),(.008,.008,.005),'steel',14,8)); q.merge(box(a+d*.118+V(0,-.024,0),(.012,.012,.026),'red',.004,2)); return q
def lever():
    q=Mesh(); d=unit(LGRIP-LEVER); q.merge(tube(np.array([LEVER,lerp(LEVER,LGRIP,.5),LGRIP-d*.09]),.0135,14,'satin')); q.merge(tube(np.array([LGRIP-d*.095,LGRIP-d*.085,LGRIP+d*.060,LGRIP+d*.070]),[.016,.0195,.0195,.016],20,'rubber')); [q.merge(tube(np.array([LGRIP+d*k,LGRIP+d*(k+.004)]),.0208,20,'rubber')) for k in np.linspace(-.075,.045,9)]; q.merge(box(LGRIP+d*.094+V(0,0,.006),(.052,.060,.034),'plastic',.010,3)); [q.merge(ell(tuple(LGRIP+d*.094+V(x,0,.025)),(.006,.006,.005),m,12,8)) for x,m in ((-.012,'lampy'),(.012,'red'))]; return q
# ---------------------------------------------------------------- what turns
def rotor():
    q=Mesh(); q.merge(revolve([(.0005,.150),(.050,.146),(.074,.120),(.086,.085),(.140,.050),(.150,.030),(.150,-.030),(.130,-.055),(.062,-.075)],40,'gunmetal','z')); th=lambda x:2.6*(math.sqrt(x)-x)*.62
    for k in range(4):
        b=Mesh(); b.merge(box((.225,0,0),(.24,.105,.060),'gunmetal',.018,3)); b.merge(box((.370,0,.002),(.12,.130,.044),'alloy',.012,3)); [b.merge(revolve([(.0005,.034),(.013,.034),(.013,-.030),(.0005,-.030)],12,'steel','z').moved(lambda A,y=y:A+V(.375,y,0))) for y in (-.036,.036)]; b.merge(rod((.16,-.085,-.350),(.20,-.085,-.010),.009,'steel',10)); b.merge(box((.200,-.070,-.004),(.05,.07,.030),'alloy',.008,2))
        rows=[]; R=[.40,.47,.56,.70,1.0,1.6,2.4,3.2,4.0,4.55,4.555,4.80,4.805,SPAN-.03,SPAN]
        for r in R:
            ch=lerp(.13,.275,smooth((r-.42)/.30))*(1 if r<4.6 else lerp(1,.62,smooth((r-4.6)/.45))); t=.030*(1 if r<SPAN-.01 else .2); tw=math.radians(8-7*r/SPAN); dz=-.115*(r/SPAN)**2.2+.02; o=[]
            for a in np.arange(18)/18*TAU: x=.5+.5*math.cos(a); y=(x-.27)*ch; z=th(x)*t*(1 if math.sin(a)>=0 else -.7)*1.2; o.append((r,y*math.cos(tw)-z*math.sin(tw)+(0 if r<4.6 else .10*smooth((r-4.6)/.45)),z*math.cos(tw)+y*-math.sin(tw)*-1*-1+dz))
            rows.append(o)
        g=grid(np.array(rows),'blade',closeu=True,flip=False); g.M=['tip' if 9<=i//18<11 else 'blade' for i in range(len(g.F))]; g.F.append([(len(R)-1)*18+i for i in range(18)]); g.M.append('blade'); b.merge(g); q.merge(b.moved(lambda A,M=rz(k/4*TAU):A@M.T))
    return q
def fan():
    q=Mesh(); q.merge(revolve([(.0005,.075),(.040,.070),(.072,.050),(.084,.020),(.084,-.030)],30,'alloy'))
    for k in range(10):
        rows=[]
        for r in np.linspace(.075,.415,7):
            tw=lerp(.95,.42,(r-.075)/.34); ch=lerp(.070,.092,(r-.075)/.34); o=[]
            for a in np.arange(12)/12*TAU: u=(.5*math.cos(a))*ch; w=.0062*math.sin(a); o.append((u*math.sin(tw)+w*math.cos(tw),u*math.cos(tw)-w*math.sin(tw),r))
            rows.append(o)
        g=grid(np.array(rows),'blade',closeu=True); g.F.append([6*12+i for i in range(12)]); g.M.append('tip'); q.merge(g.moved(lambda A,M=rx(k/10*TAU+(.09 if k%2 else 0)):A@M.T))
    return q
def flat(o):
    import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); return o
def build(part='all'):
    scene.CONTROLS.clear(); L={'one':Mesh()}; m,gl,inn=body(); q=Mesh(); house(q); static(q,L['one']); I=inside(L) if part!='shell' else Mesh(); I.merge(inn); I.merge(inn.mirrored())
    O=[obj('body',m,True),obj('windscreen',gl,True)]
    p=obj('trim',q,True); o=obj('extra',L['one']); O+=[p,flat(o)]
    if I.P: O.append(obj('interior',I.clean()))
    O+=[obj('steering',stick(),loc=tuple(STICK)),flat(obj('lever',lever(),loc=tuple(LEVER)))]; control('rotor',rotor().moved(lambda A:A+MAST),MAST,(0,0,1),'rotor',1); control('fan',fan().moved(lambda A:A+FAN),FAN,(1,0,0),'rotor',1); O+=[flat(x) if x.name in ('c_rotor','c_fan') else x for x in controls()]
    for n,x,y in (('wheel_FL',SKID,-1.1),('wheel_FR',-SKID,-1.1),('wheel_RL',SKID,1.1),('wheel_RR',-SKID,1.1)): O.append(obj(n,ell((x,y,.040),(.008,.008,.008),'satin',6,4),loc=(x,y,.040)))
    return O
def swing(o,s,a): pass
scene.MATS.update({'paint':((.50,.020,.012),0,.30,1,1,0),'cream':((.74,.70,.60),0,.32,1,1,0),'gold':((.62,.36,.08),.6,.30,.6,1,0),'stripe':((.035,.012,.010),0,.32,1,1,0),'sun':((.10,.16,.13),0,.05,0,.52,0),'glass':((.52,.60,.62),0,.03,0,.15,0),'lining':((.33,.32,.30),0,.9,0,1,0),'mat':((.030,.030,.031),0,.85,0,1,0),'burnt':((.17,.13,.105),.9,.42,0,1,0),
 'blade':((.028,.029,.031),0,.50,0,1,0),'tip':((.82,.50,.03),0,.45,0,1,0),'navr':((1,.02,.01),0,.2,0,1,.8),'navg':((.02,1,.14),0,.2,0,1,.8),'navw':((1,1,1),0,.2,0,1,.8),'beacon':((1,.03,.015),0,.2,0,1,.6)})
VIEWS={'q1':((6.2,-6.6,2.6),(0,1.6,1.35),42),'q2':((5.6,9.6,3.2),(0,1.6,1.5),42),'left':((13,1.9,1.7),(0,1.9,1.6),52),'front':((0,-9,1.6),(0,0,1.4),60),'nose':((2.6,-4.4,1.7),(0,-1.0,1.15),52),'door':((3.4,-.4,1.65),(0,-.35,1.15),45),'pil':((.36,.12,1.62),(.18,-2.2,1.02),20),'in':((-1.5,-.2,1.55),(.36,-.75,.95),30),'tail':((2.6,8.4,2.3),(0,6.2,1.8),60),'under':((3.2,-3.2,-.9),(0,.2,.6),42),'top':((2.6,3.6,4.6),(0,.3,2.3),48),'roof':((.55,.6,1.25),(0,-1.0,1.95),24),'edge':((-.55,-.35,1.45),(.45,-1.06,1.62),40),'edge2':((1.6,-2.0,2.1),(.45,-1.0,1.75),60)}
