"""The steel coupe's open engine deck after the user's picture: two louvred vents, the reactor between them, loose wire and boxes, green tubes in the quarter windows."""
from cabin2 import *
from timecabin import bundle,hose
from controls import both
from cabin import resample
from scene import control
import scene
scene.MATS.update({'vent':((.026,.027,.030),.25,.46,0,1,0),'pale':((.50,.51,.52),.25,.45,0,1,0),'tubeg':((.22,.85,.04),0,.28,0,1,.5),'ventglow':((1,.30,.04),0,.6,0,1,.4)})
XR=lambda y:lerp(.485,.520,(y-.835)/.865); Y0,Y1=.957,1.70
def fit(car,L,q,one):
    K=L['skin']; led=lambda x,y:float(K.top(abs(x),y)[2]); roof=lambda y,x,o=0:car.roof_at(y,min(1,abs(x)/float(car.E_(y)[0])),o); g=np.random.default_rng(21); D=lambda x,y,z=0:V(x,y,led(x,y)+z)
    # ---- walls of the bay and its frame
    ys=np.linspace(Y0,Y1,18); q.merge(grid(np.array([[V(XR(y)+.004,y,lerp(roof(y,XR(y))[2]-.002,led(XR(y),y)-.01,k)) for k in np.linspace(0,1,4)] for y in ys]),'satin'))
    for y,m in ((Y0,'bumper'),(Y1,'satin')): q.merge(grid(np.array([[V(x,y,lerp(roof(y,x)[2]-.002,led(x,y)-.01,k)) for x in np.linspace(0,XR(y)+.004,12)] for k in (0,1)]),m,flip=y>1.5))
    q.merge(tube(np.array([roof(y,XR(y),-.004) for y in ys]),.013,10,'satin',sq=(1,1.3))); q.merge(tube(np.array([roof(Y0,x,-.004) for x in np.linspace(0,XR(Y0),16)]),.013,10,'satin',cap=False))
    q.merge(tube(np.array([roof(y,XR(y)-.040,-.012)-V(0,0,.030) for y in np.linspace(Y0+.02,1.56,16)]),.015,14,'pale')); [q.merge(tube(np.array([roof(y+d,XR(y)-.040,-.012)-V(0,0,.030) for d in (-.012,.012)]),.0185,14,'gloss')) for y in (1.05,1.22,1.40)]
    # ---- the two vents over the tail
    x0,x1=.312,.776; A,B,C,E=V(1.50,.985),V(1.585,1.128),V(2.052,1.284),V(2.150,.972); xm=(x0+x1)/2; w=x1-x0
    for a,b in ((x0,x0+.014),(x1-.014,x1)): q.merge(prism([A,B,C,E],(1,2,0),a,b,'vent',.003))
    def plate(p,r,t=.012): d=r-p; n=V(-d[1],d[0])/np.linalg.norm(d)*t; q.merge(prism([p,r,r-n,p-n],(1,2,0),x0+.010,x1-.010,'vent'))
    plate(B,C); plate(E,A); plate(A,B); bk=lambda k,o:lerp(C,E,k)-V(o,0); q.merge(grid(np.array([[V(x,*bk(k,.150)) for x in np.linspace(x0+.012,x1-.012,3)] for k in (.21,.99)]),'shut'))
    lean=math.atan2(E[0]-C[0],C[1]-E[1])
    for k in np.linspace(.045,.955,6): c=bk(k,-.004); q.merge(box((xm,c[0],c[1]),(w+.030,.108,.0075),'vent',.0022,2,rx(-.34)))
    for x in (x0+.003,x1-.003,xm): q.merge(tube([V(x,*bk(0,-.006 if x!=xm else .020)),V(x,*bk(1,-.006 if x!=xm else .020))],.0070 if x!=xm else .0045,6,'vent'))
    for a,b in ((A,B),(B,C)): [q.merge(tube([V(x,*a),V(x,*b)],.0050,6,'gunmetal')) for x in (x0+.002,x1-.002)]
    for k in (.18,.50,.82): p=lerp(B,C,k); [q.merge(ell((x,p[0],p[1]+.001),(.006,.006,.003),'tin',10,6)) for x in (x0+.030,x1-.030)]
    gl=grid(np.array([[V(x,*bk(k,.146)) for x in np.linspace(x0+.02,x1-.02,3)] for k in (.25,.95)]),'ventglow',flip=True); control('l_vent',both(gl),(0,2.0,1.12),(0,1,0),'lamp')
    # pale boxes in front of the vents, ribbed ducts to the reactor
    for s in (-1,1):
        R=rx(.16)@rz(s*.10); c=V(s*.392,1.415,led(.39,1.415)+.080); one.merge(box(c,(.200,.150,.060),'pale',.006,3,R)); one.merge(box(c+R@V(0,0,.0335),(.150,.105,.010),'tin',.003,2,R)); [one.merge(box(c+R@V(-.055+.022*k,0,.041),(.008,.086,.006),'pale',.001,1,R)) for k in range(6)]
        P=resample(crom([V(s*.470,1.560,1.060),V(s*.330,1.590,1.075),V(s*.235,1.550,1.055),V(s*.170,1.490,1.020)],10),.0032); k=np.arange(len(P))%4; one.merge(tube(P,np.where(k<2,.034,.028),16,'rubber'))
        hose(one,[D(s*.455,1.02,.03),D(s*.440,1.13,.085),D(s*.330,1.22,.095),D(s*.215,1.31,.060)],.0165,((.20,.24,'wireo'),(.70,.74,'wirek')))
    # ---- the reactor
    Z=lambda pr,m,n=64:one.merge(revolve(pr,n,m,'z').moved(lambda A_:A_+V(0,1.405,z0))); z0=led(0,1.405)-.004; ring=lambda R_,r,z,m,n=60,k=14:one.merge(grid(np.array([[(math.cos(a)*(R_+r*math.cos(b)),1.405+math.sin(a)*(R_+r*math.cos(b)),z0+z+r*math.sin(b)) for b in np.arange(k)/k*2*math.pi] for a in np.arange(n)/n*2*math.pi]),m,closeu=True,closev=True))
    Z([(.212,0),(.212,.048),(.200,.058),(.192,.058),(.192,.080),(.120,.082)],'gunmetal'); ring(.166,.0245,.106,'gloss')
    for a in np.arange(56)/56*2*math.pi: d=V(math.cos(a),math.sin(a),0); one.merge(tube(np.array([V(0,1.405,z0+.106)+d*(.166+.0275*math.cos(b))+V(0,0,.0275*math.sin(b)) for b in np.linspace(-.5,math.pi+.5,13)]),.0046,5,'copper' if int(round(a/(2*math.pi)*56))%7 else 'gloss',cap=False))
    Z([(.128,.070),(.128,.150),(.118,.162),(.096,.164)],'gloss'); ring(.121,.0085,.158,'wireo'); Z([(.098,.160),(.098,.176),(.093,.180),(.090,.176)],'tin')
    for a in np.arange(12)/12*2*math.pi: p=V(math.cos(a)*.200,1.405+math.sin(a)*.200,z0+.056); one.merge(revolve([(.0075,0),(.0075,.008),(.0005,.009)],6,'tin','z').moved(lambda A_,p=p:A_+p))
    for a in np.arange(8)/8*2*math.pi+.2: d=V(math.cos(a),math.sin(a),0); one.merge(tube(crom([V(0,1.405,z0+.150)+d*.118,V(0,1.405,z0+.160)+d*.165,V(0,1.405,z0+.110)+d*.212,V(0,1.405,z0+.020)+d*.222],5),.0050,7,str(g.choice(['wirer','wirek','wirey','wireb','wirew'])),cap=False))
    cap=revolve([(.090,.172),(.089,.186),(.078,.196),(.050,.201),(.0005,.202)],56,'lampy','z').moved(lambda A_:A_+V(0,1.405,z0)); control('l_reactor',cap,(0,1.405,z0+.19),(0,0,1),'lamp')
    for k in range(3): a0=k*2*math.pi/3+.3; one.merge(prism([(r*math.cos(a),1.405+r*math.sin(a)) for r,A0 in ((.030,np.linspace(a0,a0+1.0,6)),(.070,np.linspace(a0+1.0,a0,8))) for a in A0],(0,1,2),z0+.186,z0+.2035,'gloss'))
    Z([(.020,.19),(.020,.216),(.016,.221),(.0005,.221)],'gloss',28)
    # ---- boxes, cans, boards and pipes in front of it
    one.merge(tube([V(-.420,1.000,led(.42,1.0)+.130),V(.420,1.000,led(.42,1.0)+.130)],.036,24,'tin')); [one.merge(tube([V(x-.012,1.000,led(.42,1.0)+.130),V(x+.012,1.000,led(.42,1.0)+.130)],.040,24,'gloss')) for x in (-.36,-.13,.13,.36)]; [one.merge(ell((s*.425,1.0,led(.42,1.0)+.130),(.018,.034,.034),'tin',20,10)) for s in (-1,1)]
    for x,y,s,m,h in ((-.235,1.115,(.200,.120,.090),'greybox',.045),(.250,1.110,(.170,.120,.110),'pale',.055),(.020,1.130,(.150,.100,.075),'bumper',.038),(-.400,1.245,(.110,.120,.080),'tin',.040),(.405,1.250,(.100,.110,.070),'greybox',.035)):
        c=D(x,y,h); one.merge(box(c,s,m,.005,3)); [one.merge(ell(c+V(a*(s[0]/2-.012),b*(s[1]/2-.012),s[2]/2),(.004,.004,.002),'tin',8,5)) for a in (-1,1) for b in (-1,1)]; one.merge(box(c+V(0,0,s[2]/2+.004),(s[0]*.62,s[1]*.60,.006),'board' if m!='tin' else 'gloss',.001,1))
        for k in range(14): a,b=g.uniform(-.27,.27)*s[0],g.uniform(-.25,.25)*s[1]; p=c+V(a,b,s[2]/2+.010); one.merge(box(p,(g.uniform(.008,.022),g.uniform(.006,.014),.008),str(g.choice(['gloss','gloss','tin','wireb','wirew'])),.001,1) if g.random()<.6 else revolve([(.0050,-.004),(.0050,.016),(.0005,.017)],10,str(g.choice(['tin','wireb','wireo','wirey'])),'z').moved(lambda A_,p=p:A_+p))
    for x,y,r,h,m in ((-.300,1.262,.028,.105,'tin'),(-.240,1.275,.022,.085,'wireb'),(.290,1.265,.028,.110,'tin'),(.232,1.280,.022,.080,'wirer'),(-.090,1.045,.024,.120,'tin'),(.120,1.050,.020,.115,'wireo'),(-.445,1.555,.024,.060,'tin'),(.0,1.630,.030,.070,'tin')):
        p=D(x,y,0); one.merge(revolve([(r,-.02),(r,h-.008),(r-.004,h),(.0005,h)],22,m,'z').moved(lambda A_,p=p:A_+p)); one.merge(revolve([(r+.002,h*.40),(r+.002,h*.52)],22,'gloss','z').moved(lambda A_,p=p:A_+p)); one.merge(revolve([(r*.4,h-.002),(r*.4,h+.010),(.0005,h+.011)],12,'gloss','z').moved(lambda A_,p=p:A_+p))
    one.merge(box(D(0,1.655,.030),(.300,.050,.050),'greybox',.005,3)); [one.merge(revolve([(.0075,0),(.0075,.010),(.0005,.011)],12,m,'z').moved(lambda A_,x=x:A_+D(x,1.655,.055))) for x,m in ((-.11,'wirer'),(-.07,'wirew'),(-.03,'wireb'),(.05,'wirer'),(.09,'wirew'))]
    # ---- loose wire
    W=[([(-.43,1.03,.10),(-.30,1.06,.20),(-.10,1.08,.17),(.08,1.14,.12)],12),([(.42,1.04,.12),(.30,1.03,.21),(.12,1.10,.16),(-.04,1.18,.10),(-.10,1.24,.08)],14),([(-.36,1.22,.10),(-.25,1.20,.17),(-.14,1.22,.13),(-.12,1.27,.08)],10),([(.40,1.26,.09),(.28,1.20,.18),(.15,1.21,.14),(.12,1.26,.08)],10),([(-.44,1.10,.06),(-.46,1.28,.10),(-.42,1.42,.17),(-.30,1.52,.10),(-.20,1.60,.05),(-.10,1.65,.07)],13),([(.44,1.10,.07),(.465,1.28,.11),(.42,1.44,.17),(.30,1.53,.11),(.20,1.60,.05),(.08,1.65,.07)],13),([(-.20,1.10,.13),(-.02,1.03,.20),(.18,1.08,.18),(.27,1.13,.14)],9),([(.0,1.17,.09),(.05,1.21,.13),(.02,1.24,.09)],8)]
    for k,(p,n) in enumerate(W): bundle(one,[D(x,y,z) for x,y,z in p],n,.0125,40+k,.0023,.9,1.0,ties=(.5,) if k%2 else ())
    # ---- pale pipe over the quarter and down the side to the bumper
    e=lambda y,o:V(float(car.E_(y)[0])+o*.6,y,float(car.E_(y)[1])+o); sd=lambda y,z,o=.017:K.side(y,z,o); tp=lambda x,y,o=.016:K.top(x,y,o); P=crom([e(.90,.012),e(1.10,.014),e(1.32,.014),e(1.50,.014),car.side_at(np.array(1.605),np.array(.58),-.018),car.side_at(np.array(1.660),np.array(.16),-.022),tp(.795,1.700),tp(.838,1.722),sd(1.738,.880,.018),sd(1.748,.800,.018),sd(1.752,.720),sd(1.750,.610,.020),sd(1.745,.500)],9); hose_=np.arange(len(P))
    q.merge(tube(P,.0165,14,'pale')); [q.merge(tube(P[i:i+3],.0195,14,m)) for i,m in ((3,'gloss'),(20,'gloss'),(37,'gloss'),(52,'wireo'),(62,'gloss'),(74,'gloss'))]
    # ---- green tubes behind the quarter glass
    tb=Mesh()
    for y,h in ((1.005,.86),(1.095,.84),(1.185,.82),(1.275,.78),(1.360,.72)):
        a=car.side_at(np.array(y-.020),np.array(.20),.034); b=car.side_at(np.array(y+.035),np.array(h),.034); tb.merge(tube(np.array([lerp(a,b,t) for t in (0,.04,.12,.5,.88,.96,1)]),[.007,.0125,.0165,.0170,.0165,.0125,.007],16,'tubeg')); q.merge(tube([lerp(a,b,-.07),lerp(a,b,.05)],.0135,14,'tin')); q.merge(tube([lerp(a,b,.95),lerp(a,b,1.06)],.0135,14,'tin'))
    control('l_tubes',both(tb),(0,1.18,1.05),(1,0,0),'lamp')
    q.merge(tube(np.array([car.side_at(np.array(y),np.array(np.clip((z-float(car.Bz(y)))/(float(car.E_(y)[1])-float(car.Bz(y))),0,1)),-.004) for y,z in np.r_[car.QWIN,car.QWIN[:1]]]),.0065,8,'pale',cap=False))
