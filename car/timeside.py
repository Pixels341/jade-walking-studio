"""The steel coupe's flanks after the user's pictures: wire loom over the wheel arches, sill conduit, corner boxes, lettered tyres, and what lets the wheels fold flat for flight."""
from cabin2 import *
from cabin import resample,text
from timecabin import bundle
from scene import control
import scene
scene.MATS.update({'slate':((.175,.180,.235),.15,.46,0,1,0),'hoverg':((.62,.70,.05),0,.42,0,1,.35),'lampv':((.42,.10,1.0),0,.4,0,1,.6)})
TILT=math.radians(84); OUT=(.905,.175)          # wheel in flight: how far it folds, and where its middle goes (outwards, height)
ANCHOR=(.640,.690); ARM=.36
def fit(car,L,q,one):
    K=L['skin']; sd=lambda y,z,o=.019:K.side(y,z,o); tp=lambda x,y,o=.018:K.top(x,y,o); YF,YR,R=car.YF,car.YR,car.R
    ar=lambda deg,r,o=.021:sd(YF-r*math.cos(math.radians(deg)),R+r*math.sin(math.radians(deg)),o); gh=lambda y,v,o=.020:car.side_at(np.array(float(y)),np.array(float(v)),-o)
    def frame(p):
        a,n=K.near(np.array(p,float)); n=n if n@(np.array(p)-V(0,0,.5))>0 else -n; n=unit(V(n[0],n[1],0)); return a,n,np.stack([n,np.cross(V(0,0,1),n),V(0,0,1)],1)
    # ---- the loom: black core, coloured wire, metal clamps
    front=[sd(-1.800,.545,.052),sd(-1.775,.625,.046),sd(-1.700,.690,.026),ar(48,.490),ar(66,.462),ar(90,.440),ar(114,.436),ar(138,.434),ar(162,.432),ar(182,.432),sd(-.800,.262,.022),sd(-.735,.234,.024),sd(-.640,.230,.024)]
    back=[sd(.470,.230,.024),sd(.575,.230,.024),sd(.690,.246,.024),sd(.768,.310,.022),sd(.796,.430),sd(.800,.560),sd(.800,.720),sd(.800,.840),tp(.838,.800),tp(.800,.800,.022),gh(.800,.16),gh(.800,.42),gh(.800,.70),gh(.805,.94,.018),V(float(car.E_(.84)[0])-.010,.840,float(car.E_(.84)[1])+.016)]
    for k,(P,picks) in enumerate(((front,(.16,.30,.43,.56,.69,.82,.93)),(back,(.07,.19,.32,.46,.60,.74,.88)))):
        c=resample(crom(P,8),.011); q.merge(tube(c,.0090,8,'rubber')); bundle(q,P,12,.0165,70+k,.0031,.10,1.7,('wirer','wirer','wireo','wirey','wirek','wirew','wireb'),picks[::2]); T=np.gradient(c,axis=0)
        for f in picks:
            i=int(f*(len(c)-1)); t=unit(T[i]); a,n=K.near(c[i]); n=c[i]-a; n=unit(n-t*(n@t)); b=np.cross(t,n); w=np.arange(21)/20*2*math.pi; q.merge(tube(np.array([c[i]+(n*math.cos(x)+b*math.sin(x))*.0195 for x in w]),.0030,6,'chrome',cap=False,sq=(.7,2.1))); q.merge(box(c[i]+n*.0245,(.012,.010,.007),'chrome',.002,2,np.stack([t,b,n],1))); q.merge(ell(c[i]+n*.0290,(.0040,.0040,.0025),'steel',8,5))
    # ---- ribbed conduit along the sill
    c=resample(np.array([sd(y,.230,.025) for y in np.linspace(-.655,.485,30)]),.0062); k=np.arange(len(c))%2; q.merge(tube(c,np.where(k==0,.0225,.0200),14,'pale'))
    for i,j,m,r in ((0,6,'gloss',.0245),(9,12,'chrome',.0250),(-7,None,'gloss',.0245),(-13,-9,'chrome',.0250)): q.merge(tube(c[i:j],r,16,m))
    # ---- boxes on the front corner, bolted plates on their faces
    for p,w,h,d in (((.93,-1.800,.470),.150,.120,.062),((.92,-2.000,.470),.128,.104,.058)):
        a,n,M=frame(p); c=a+n*(d/2-.012); at=lambda x,y,z:c+M@V(x,y,z); q.merge(box(c,(d,w,h),'slate',.006,3,M)); q.merge(box(at(0,0,-h/2-.012),(d*.72,w*.80,.030),'slate',.004,2,M))
        for s in (-1,1):
            y=s*w*.235; q.merge(box(at(d/2+.0015,y,.004),(.004,w*.40,h*.72),'tin',.0015,2,M)); [q.merge(ell(at(d/2+.0042,y+e*w*.155,.004+f*h*.29),(.0042,.0042,.0042),'steel',8,5)) for e in (-1,1) for f in (-1,0,1)]
        [q.merge(box(at(0,e*w*.30,h/2+.004),(d*.55,.020,.012),'gloss',.002,2,M)) for e in (-1,1)]
    a,n,M=frame((.93,-1.800,.470)); c=a+n*.019; q.merge(revolve([(.021,0),(.021,.014),(.017,.018),(.017,.040),(.0005,.041)],18,'chrome','z').moved(lambda A:A+c+V(0,.012,.060))); q.merge(revolve([(.017,0),(.017,.018),(.013,.022),(.013,.036),(.0005,.037)],16,'gloss','z').moved(lambda A:A+c+V(0,-.040,.060)))
    # ---- the thick black cable that loops into the wing
    g,n,M=frame((.93,-1.745,.735)); g=sd(-1.745,.728,0); q.merge(revolve([(.046,-.006),(.046,.006),(.040,.011),(.031,.011),(.027,.004),(.027,-.010)],34,'pale').moved(lambda A:A@M.T+g)); q.merge(revolve([(.028,.002),(.0005,.002)],24,'shut').moved(lambda A:A@M.T+g))
    s=c+V(0,-.040,.085); q.merge(tube(crom([s,s+V(.014,-.012,.055),s+V(.040,-.006,.118),s+V(.052,.032,.155),(s+g)/2+V(.058,.040,.100),g+n*.046+V(0,.004,.012),g+n*.006],9),.0135,12,'rubber')); q.merge(tube(crom([c+V(0,-.040,.078),s+V(0,0,.004)],3),.0170,14,'chrome'))
    # ---- light in the wheel arches when it flies
    glow=Mesh()
    for y0 in (YF,YR):
        w=np.radians(np.linspace(24,156,34)); glow.merge(grid(np.array([[V(x,y0+.3765*math.cos(b),R+.3765*math.sin(b)) for x in (.700,.722)] for b in w]),'lampv')); 
    from controls import both; control('l_arch',both(glow),(0,0,.7),(0,0,1),'lamp')
    # ---- struts the wheels hang on, folded away on the road; the app stretches them down to the wheel
    for n,y,s in (('FL',YF,1),('FR',YF,-1),('RL',YR,1),('RR',YR,-1)):
        S=Mesh(); H=ARM; S.merge(prism([(-.052,-H),(.052,-H),(.052,-.02),(.042,0),(-.042,0),(-.052,-.02)],(1,2,0),-.030,.030,'bumper',.008)); [S.merge(box((e*.0305,0,-H*.50),(.006,.062,H*.86),'gunmetal',.002,2)) for e in (-1,1)]
        for e in (-1,1): S.merge(box((e*.0335,0,-H*.50),(.003,.022,H*.62),'shut',.001,1)); [S.merge(revolve([(.0080,0),(.0080,.005),(.0005,.006)],12,'tin').moved(lambda A,e=e,z=z:A*V(e,1,1)+V(e*.0335,0,z))) for z in (-H*.16,-H*.84)]
        at=V(s*ANCHOR[0],y,ANCHOR[1]); control('strut_'+n,S.moved(lambda A:A+at),at,(0,0,-1),'strut',ARM)
def wheel(w,hw,s,r0=.212,R=.328):
    """white lettering on the outside of the tyre, and the bright dish on the inside. s: 1 on the left of the car"""
    b=-s*(hw-.018); q=Mesh(); q.merge(revolve([(r0-.034,b),(r0-.040,b+s*.022),(.128,b+s*.030),(.092,b+s*.014),(.056,b+s*.014)],52,'hoverg')); q.merge(revolve([(.058,b+s*.020),(.056,b+s*.006),(.044,b-s*.004),(.0005,b-s*.004)],32,'gunmetal'))
    for k in range(5): a=k/5*2*math.pi; q.merge(revolve([(.0060,0),(.0060,.006),(.0005,.007)],8,'steel').moved(lambda A,a=a:A*V(-s,1,1)+V(b-s*.000,.150*math.cos(a),.150*math.sin(a))))
    r=V(0,s,0); u=V(0,0,1); word='JADE GT'; step=.128
    for turn in (0,math.pi):
        for i,ch in enumerate(word):
            if ch==' ': continue
            a=turn+(i-(len(word)-1)/2)*step; q.merge(text(ch,.043,'wirew',V(s*(hw+.0096),0,0)+.270*(r*math.sin(a)+u*math.cos(a)),r*math.cos(a)-u*math.sin(a),r*math.sin(a)+u*math.cos(a)))
    w.merge(q); return w
