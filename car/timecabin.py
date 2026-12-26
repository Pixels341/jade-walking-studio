"""The steel coupe's cabin after the user's picture: time circuits, keypad, coil box, bare boards and loose wire everywhere."""
from cabin2 import *
import scene
from scene import control,WHEELC
scene.MATS.update({'wirer':((.50,.012,.010),0,.42,0,1,0),'wirey':((.80,.48,.02),0,.42,0,1,0),'wirek':((.012,.012,.013),0,.45,0,1,0),'wirew':((.70,.69,.66),0,.5,0,1,0),'wireb':((.02,.07,.36),0,.42,0,1,0),'wireo':((.75,.20,.02),0,.42,0,1,0),
 'greybox':((.28,.29,.30),.2,.50,0,1,0),'tin':((.46,.47,.48),.9,.36,0,1,0),'copper':((.80,.46,.10),1,.26,0,1,0),'board':((.010,.028,.016),0,.45,0,1,0),'keyplate':((.17,.21,.16),0,.55,0,1,0),'key':((.60,.62,.58),0,.5,0,1,0),'labelred':((.46,.018,.018),0,.45,0,1,0),
 'thread':((.17,.17,.175),0,.8,0,1,0),'lit':((1,.42,.008),0,.35,0,1,.75),'switchr':((.9,.03,.02),0,.3,0,1,.35),'switchg':((.02,.26,.11),0,.3,0,1,.12),'conduit':((.40,.40,.38),.85,.38,0,1,0),'acrylic':((.80,.86,.90),0,.03,0,.12,0)})
scene.SWAP['stitch']='thread'
COLOURS=['wirer','wirer','wirer','wirey','wirey','wirek','wirek','wirew','wireo','wireb']
def frame(P):
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; n=np.cross(T[0],V(.3,.2,1)); N=[n/np.linalg.norm(n)]
    for t in T[1:]: n=N[-1]-t*(N[-1]@t); N.append(n/np.linalg.norm(n))
    N=np.array(N); return T,N,np.cross(T,N)
def bundle(out,path,n,spread,seed,r=.0019,loose=.0,turns=.7,cols=COLOURS,ties=()):
    """loose wires laid along a path; ties: places 0..1 where a white strap holds them together"""
    g=np.random.default_rng(seed); P=crom(path,7); T,N,B=frame(P); t=np.linspace(0,1,len(P)); pinch=np.ones(len(P))
    for c in ties: pinch=np.minimum(pinch,.45+.55*np.clip(np.abs(t-c)/.10,0,1)**1.3)
    for k in range(n):
        a=g.uniform(0,2*math.pi); ra=spread*math.sqrt(g.uniform(.08,1)); w=g.uniform(.5,1.2)*turns*2*math.pi; bow=1+loose*g.uniform(0,1.6)*np.sin(math.pi*t)**1.2; ang=a+w*t+.35*np.sin(t*9+a); rr=ra*pinch*bow
        X=P+N*(np.cos(ang)*rr)[:,None]+B*(np.sin(ang)*rr)[:,None]; X[:,2]-=loose*g.uniform(0,.018)*np.sin(math.pi*t); out.merge(tube(X,r*g.choice([.8,1,1,1.25]),5,cols[int(g.integers(len(cols)))],cap=False))
    for c in ties:
        i=int(c*(len(P)-1)); q=np.arange(17)/16*2*math.pi; R=spread*.62; out.merge(tube(np.array([P[i]+N[i]*math.cos(a)*R+B[i]*math.sin(a)*R for a in q]),.0016,5,'wirew',cap=False,sq=(1,1.8))); out.merge(box(P[i]+N[i]*(R+.002),(.005,.004,.004),'wirew',.001,1))
def hose(out,path,r,band=()):
    """ribbed metal conduit, with coloured bands"""
    P=C.resample(crom(path,10),.0021); k=np.arange(len(P))%3; out.merge(tube(P,np.where(k==0,r,np.where(k==1,r*.97,r*.84)),12,'conduit')); L=len(P)
    for a,b,m in band: i,j=int(a*L),int(b*L); out.merge(tube(P[i:j:4],r*1.05,14,m))
def wheel():
    q=Mesh(); rimmed(q,None,False); pad=crom([(.080,.036),(.044,.047),(-.044,.047),(-.080,.036),(-.090,-.002),(-.058,-.050),(.058,-.050),(.090,-.002)],6,True); rows=[[(x*s,y*s,z) for x,y in pad] for s,z in ((.98,-.034),(1.04,-.010),(1.02,.008),(.95,.0185),(.82,.0235),(.40,.0250),(.05,.0252))]; g=grid(np.array(rows),'leather',closeu=True); g.F.append([6*len(pad)+k for k in range(len(pad))]); g.M.append('leather'); q.merge(g)
    def arm(a,b,w0,w1,h):
        d=unit(V(*b,0)-V(*a,0)); n=V(-d[1],d[0],0); L=[]
        for t in np.linspace(0,1,9): p=lerp(V(*a,0),V(*b,0),t); w=lerp(w0,w1,smooth(t)); z=.012*(1-t)-.003; L.append([p+n*w*math.copysign(abs(math.cos(c))**.6,math.cos(c))+V(0,0,z+h*math.copysign(abs(math.sin(c))**.7,math.sin(c))) for c in np.arange(18)/18*2*math.pi])
        q.merge(grid(np.array(L),'leather',closeu=True))
    for s in (-1,1): arm((s*.060,.000),(s*.180,-.018),.031,.021,.0125)
    arm((0,-.030),(0,-.180),.036,.024,.0125)
    q.M=['leather' if m=='stitch' else m for m in q.M]
    for x,m in ((-.052,'switchg'),(.030,'switchr'),(.053,'switchr')): q.merge(box((x,.006,.0245),(.0185,.0300,.005),'gloss',.002)); WHEELC.append(({-.052:'cruise',.030:'hazard_2',.053:'horn'}[x],box((x,.006,.0272),(.0135,.0245,.007),m,.002,2,rx(.12)),(x,.006,.026)))
    q.merge(tube([(0,0,-.02),(0,0,-.07)],[.052,.045],24,'plastic')); return q
def fit(car,L,q,one,O,obj,D,FL):
    hx=car.H[0]; a=.13; U=V(-math.cos(a),math.sin(a),0); g1='greyleather'; rg=np.random.default_rng(5); far=pch([-.80,-.60,-.02],[.893,.985,1.255])
    # ---- wide instrument pod with two big dials and four small ones
    PZ=.878; F0=-.300; ps=lambda t,w,h:(w*math.copysign(abs(math.sin(t))**.45,math.sin(t)),h*(math.copysign(abs(math.cos(t))**.55,math.cos(t)) if math.cos(t)>0 else .80*math.copysign(abs(math.cos(t))**.42,math.cos(t)))); TT=np.linspace(-math.pi,math.pi,89)
    hood=np.array([[(hx+ps(t,w,h)[0],y-.012*math.cos(t),PZ+ps(t,w,h)[1]) for t in TT] for w,h,y in ((.150,.042,-.53),(.172,.062,-.47),(.182,.074,-.38),(.186,.077,-.29),(.186,.077,-.245),(.183,.074,-.236),(.176,.068,-.236),(.173,.065,-.244),(.171,.063,F0+.001))]); one.merge(grid(hood,g1,flip=True)); one.merge(prism([(hx+ps(t,.173,.065)[0],PZ+ps(t,.173,.065)[1]) for t in TT[:-1]],(0,2,1),F0-.008,F0,'dial')); GP=Plane((hx,F0+.0008,PZ+.005),RIGHT,UP)
    dials(one,O,GP,obj,((.050,[str(k) for k in range(8)],4,'RPM x1000','needle_rpm',.86),(-.050,[str(20*k) for k in range(8)],4,'MPH','needle_speed',None)),.0440)
    for x,z,t,v in ((-.126,.026,'OIL',.55),(-.126,-.022,'TEMP',.45),(.126,.026,'VOLTS',.62),(.126,-.022,'FUEL',.7)):
        r=.0195; one.merge(GP.ring(x,z,r,r+.0016,.004,'satin',36)); one.merge(GP.text(t,x,z-r*.55,.0052,'ink',.0016))
        for k in range(9): c=math.radians(lerp(-70,70,k/8)); one.merge(box(GP.at(x+r*.84*math.sin(c),z+r*.84*math.cos(c)-.002,.0016),(.0008,.0040 if k%4==0 else .0024,.0006),'ink',.0002,1,GP.R@rz(-c)))
        c=math.radians(lerp(-70,70,v)); one.merge(prism([(-.0009,-.003),(.0009,-.003),(.0004,r*.80),(-.0004,r*.80)],(0,1,2),.0026,.0034,'needle').moved(lambda A:A@rz(-c).T@GP.R.T+GP.at(x,z-.002)))
    p=Plane(D(hx+.200,5.35,.004),RIGHT,UP); one.merge(p.turn([(.0165,-.004),(.0165,.004),(.0145,.0060)],0,0,30,'chrome')); Q=p.turn([(.0143,.0050),(.0005,.0056)],0,0,28,'button'); Q.merge(p.box(0,0,.0045,.020,.007,'steel',.001,.0070)); control('lights',Q,p.at(0,0,.005),p.n,'turn',.9)
    # ---- bare circuit boards along the windscreen, above the pod
    for x0,w,y0,s in ((.500,.215,-.600,1),(.275,.200,-.592,2)):
        g=np.random.default_rng(s); z0=float(far(y0))-.052; P=Plane((x0,y0,z0),RIGHT,V(0,-.45,1)); one.merge(P.box(0,0,w,.060,.004,'board',.001)); one.merge(P.box(0,-.032,w+.006,.010,.030,'satin',.002,-.010)); [one.merge(P.box(k*(w/2-.004),0,.007,.064,.018,'satin',.002)) for k in (-1,1)]
        for k in range(46):
            x,b=g.uniform(-w/2+.012,w/2-.012),g.uniform(-.024,.026); m=g.integers(6)
            if m<2: one.merge(P.box(x,b,g.uniform(.010,.024),g.uniform(.006,.010),.005,'gloss',.0008,.004,1))
            elif m==2: one.merge(P.turn([(.0036,0),(.0036,g.uniform(.007,.013)),(.0005,.0135)],x,b,10,g.choice(['wireb','tin','satin'])))
            elif m==3: one.merge(tube([P.at(x-.005,b,.004),P.at(x+.005,b,.004)],.0016,6,g.choice(['wirey','wireo','wirer'])))
            elif m==4: one.merge(P.box(x,b,.006,.006,.008,g.choice(['tin','wirew','satin']),.0008,.005,1))
            else: one.merge(tube(crom([P.at(x,b,.002),P.at(x+.006,b+.008,.016),P.at(x+g.uniform(-.03,.03),b-.004,.013),P.at(x+g.uniform(-.03,.03),b-.010,.002)],4),.0010,4,g.choice(['wirer','wirer','wirek','wirey']),cap=False))
    # ---- red speed figures in a grey box
    B=Plane((.139,-.360,.921),U,V(0,-.12,1)); one.merge(B.box(0,0,.078,.056,.110,'greybox',.004,-.055)); one.merge(B.box(.006,.002,.048,.034,.003,'gloss',.002,.0010)); one.add([B.at(-.014,-.011,.0032),B.at(.026,-.011,.0032),B.at(.026,.015,.0032),B.at(-.014,.015,.0032)],[[0,1,2,3]],'info'); PLANES['info']=(B.at(-.014,-.011),B.u*.040,B.v*.026); [one.merge(B.turn([(.0022,0),(.0022,.0016),(.0004,.002)],x,z,8,'tin')) for x in (-.034,.034) for z in (-.023,.023)]; control('l_speed',B.box(-.028,.006,.007,.005,.003,'lampr',.001,.001),B.at(-.028,.006),B.n,'lamp')
    # ---- time circuits: three rows of figures, each lower one a step nearer
    TC=Plane((-.004,-.250,.800),U,V(0,-.17,1)); q.merge(prism([(-.300,.790),(-.282,.770),(-.272,.560),(-.40,.55),(-.42,.79)],(1,2,0),0,.112,'bumper',.004)); one.merge(TC.box(0,.002,.224,.158,.050,'satin',.004,-.038)); PLANES['screen']=(TC.at(-.099,-.0765),TC.u*.198,TC.v*.153)
    for b,c,t in ((.051,0,'DESTINATION TIME'),(0,.009,'PRESENT TIME'),(-.051,.018,'LAST TIME DEPARTED')):
        one.merge(TC.box(0,b,.220,.0485,.034,'greybox',.0025,c-.017)); one.merge(TC.box(0,b+.0030,.206,.0320,.002,'gloss',.001,c+.0006)); one.add([TC.at(x,z,c+.0020) for x,z in ((-.099,b-.0105),(.099,b-.0105),(.099,b+.0165),(-.099,b+.0165))],[[0,1,2,3]],'screen')
        Q=TC.box(0,b-.0187,.088,.0078,.0022,'labelred',.0004,c+.0010,1); Q.merge(TC.text(t,0,b-.0189,.0062,'wirew',c+.0023)); control('row'+t[0].lower(),Q,TC.at(0,b-.0187,c),-TC.n,'push',.0009); [one.merge(TC.turn([(.0021,0),(.0021,.0014),(.0004,.0019)],x,b-.0185,8,'tin').moved(lambda A,c=c:A+TC.n*c)) for x in (-.103,.103)]
        for x,w,s in ((-.0795,.024,'MONTH'),(-.0375,.017,'DAY'),(.0060,.022,'YEAR'),(.0535,.020,'HOUR'),(.0850,.016,'MIN')): one.merge(TC.box(x,b+.0212,w,.0045,.0010,'labelred',.0003,c+.0005,1)); one.merge(TC.text(s,x,b+.0211,.0038,'wirew',c+.0012))
    # ---- tuner with two knobs, small boxes and a dark dome on the dash
    R_=Plane((-.012,-.288,.913),U,V(0,-.10,1)); one.merge(R_.box(0,0,.206,.050,.120,'satin',.004,-.060)); one.merge(R_.box(0,.002,.100,.030,.002,'gloss',.002,.0010)); one.add([R_.at(-.043,-.0010,.0024),R_.at(.043,-.0010,.0024),R_.at(.043,.0140,.0024),R_.at(-.043,.0140,.0024)],[[0,1,2,3]],'tuner'); PLANES['tuner']=(R_.at(-.043,-.0010),R_.u*.086,R_.v*.015); [control('preset%d'%(k+1),R_.box(-.036+.012*k,-.0085,.0092,.0062,.004,'button',.001,.003),R_.at(-.036+.012*k,-.0085,.003),-R_.n,'push',.0014) for k in range(7)]
    for s in (-1,1): Q=Mesh(); knob(Plane(R_.at(s*.078,0,.002),R_.u,R_.v),0,0,.0125,.015,Q); control('volume' if s<0 else 'station',Q,R_.at(s*.078,0,.002),R_.n,'turn',.5)
    for p,s,m in (((.030,-.350,.951),(.090,.075,.024),'greybox'),((-.050,-.345,.948),(.062,.060,.018),'tin'),((.022,-.352,.968),(.050,.045,.011),'greybox')): one.merge(box(p,s,m,.003,3,rz(a)))
    one.merge(revolve([(.036,-.012),(.036,.002),(.033,.005)],32,'tin','z').moved(lambda A:A+V(-.146,-.352,.905))); one.merge(ell((-.146,-.352,.910),(.031,.031,.036),'gloss',30,14))
    # ---- meter panel in front of the passenger
    M=Plane((-.335,-.312,.919),V(-1,-.06,0),V(0,-.14,1)); one.merge(M.box(0,0,.262,.108,.110,'bumper',.006,-.055)); [one.merge(M.turn([(.0030,0),(.0030,.0022),(.0004,.003)],x,z,8,'tin')) for x in (-.122,.122) for z in (-.045,.045)]
    one.merge(M.turn([(.0425,0),(.0425,.007),(.0385,.0095),(.0360,.008),(.0355,.002)],-.062,0,44,'gloss')); one.merge(M.turn([(.0358,.0024),(.0005,.0024)],-.062,0,40,'dial'))
    Q=Mesh()
    for k in range(21): c=math.radians(lerp(-58,58,k/20)); r=.027; Q.merge(box(M.at(-.062+r*math.sin(c),r*math.cos(c)-.006,.0030),(.0010,.0066 if k%5==0 else .0036,.0008),'lit',.0002,1,M.R@rz(-c)))
    control('n_rads',prism([(-.0009,-.004),(.0009,-.004),(.0004,.029),(-.0004,.029)],(0,1,2),.0036,.0044,'lit').moved(lambda A:A@M.R.T+M.at(-.062,-.008)),M.at(-.062,-.008),M.n,'needle',1.0); Q.merge(M.text('RADS',-.062,-.020,.0068,'lit',.0030)); control('l_rads',Q,M.at(-.062,0),M.n,'lamp')
    one.merge(M.box(.062,.002,.094,.084,.012,'gloss',.005,.002)); control('l_roent',M.box(.062,.004,.074,.058,.003,'lit',.002,.0080),M.at(.062,.004),M.n,'lamp')
    for k in range(13): c=math.radians(lerp(-48,48,k/12)); r=.043; one.merge(box(M.at(.062+r*math.sin(c),r*math.cos(c)-.026,.0100),(.0011,.0070 if k%3==0 else .0040,.0008),'satin',.0002,1,M.R@rz(-c)))
    control('n_roent',prism([(-.0010,0),(.0010,0),(.0004,.046),(-.0004,.046)],(0,1,2),.0104,.0110,'satin').moved(lambda A:A@M.R.T+M.at(.062,-.024)),M.at(.062,-.024),M.n,'needle',.80); one.merge(M.box(.062,-.024,.074,.007,.003,'satin',.001,.0095)); one.merge(M.text('ROENTGENS',.062,-.0085,.0062,'satin',.0100))
    # ---- keypad
    K=Plane((.030,-.250,.660),U,V(0,-.24,1)); one.merge(K.box(0,0,.096,.128,.014,'keyplate',.003)); nums=('7','8','9','4','5','6','1','2','3','*','0','#')
    for k,n in enumerate(nums): x=-.012+.0205*(k%3); z=.040-.0250*(k//3); Q=K.box(x,z,.0165,.0190,.010,'key',.002,.009); Q.merge(K.text(n,x,z,.0095,'satin',.0143)); control('key'+{'*':'star','#':'hash'}.get(n,n),Q,K.at(x,z,.009),-K.n,'push',.0035)
    for k,m in enumerate(('lampr','lampr','lampy','lampg')): control('l_key%d'%(k+1),K.turn([(.0032,0),(.0030,.003),(.0004,.0045)],-.036,.040-.025*k,10,m).moved(lambda A:A+K.n*.007),K.at(-.036,.040-.025*k,.007),K.n,'lamp')
    # ---- console, gear lever, the two-way time lever
    sec=pch([-.60,-.30,.10,.50,.92],[.585,.575,.575,.595,.600]); zc=lambda y:float(sec(y)); Yc=np.linspace(-.58,.90,36); T=np.array([[(0,y,sec(y)),(.066,y,sec(y)),(.082,y,sec(y)-.004),(.091,y,sec(y)-.016),(.094,y,sec(y)-.040),(.098,y,.50),(.106,y,.40),(.114,y,.32),(.124,y,FL)] for y in Yc]); g=grid(T,g1)
    for i in range(len(g.F)): g.M[i]=('bumper','bumper',g1,g1,g1,g1,g1,'carpet')[i%8]
    q.merge(g); one.merge(prism([(-.064,-.20),(.064,-.20),(.064,.010),(-.064,.010)],(0,1,2),.571,.5820,'satin',.002)); n0=len(one.M); shifter(one,-.100,zc(-.10)+.0075,.105); one.M[n0:]=['gloss' if m=='steel' else m for m in one.M[n0:]]
    z0=zc(.05)+.002; one.merge(box((-.018,.055,z0+.004),(.058,.075,.012),'satin',.003)); one.merge(box((-.018,.055,z0+.011),(.012,.056,.004),'shut',.001)); Q=tube(crom([(-.018,.060,z0+.004),(-.018,.048,z0+.070),(-.018,.030,z0+.150),(-.018,.024,z0+.176)],6),[.0095]*8+[.0135]*11,16,'leather'); Q.merge(tube([(-.018,.046,z0+.088),(-.050,.052,z0+.092),(-.078,.057,z0+.097)],[.0110,.0122,.0128],16,'leather')); Q.merge(ell((-.079,.0572,z0+.097),(.010,.0126,.0126),'leather',16,10)); Q.merge(ell((-.018,.0235,z0+.177),(.0135,.0135,.008),'leather',16,10)); F=Plane((.041,.055,z0+.001),RIGHT,V(0,-1,0)); one.merge(F.box(0,0,.036,.046,.008,'satin',.002)); one.merge(F.box(0,-.0155,.030,.0100,.0014,'labelred',.0004,.0045,1)); one.merge(F.text('FLIGHT',0,-.0157,.0072,'wirew',.0054)); control('flight',F.box(0,.0045,.024,.022,.010,'switchg',.003,.008),F.at(0,.0045,.008),-F.n,'push',.0045); control('timelever',Q,(-.018,.060,z0+.006),(1,0,0),'lever',.30)
    # ---- drive circuit box with the coils in a clear case
    y0=.292; zt=zc(.29)+.070; one.merge(box((0,y0,zt-.036),(.196,.205,.074),'greybox',.004)); S=Plane((.0985,y0,zt-.036),(0,1,0),UP)
    for x,w,t in ((-.042,.096,'TFC DRIVE CIRCUITS'),(.036,.022,'OFF'),(.076,.022,'ON')): one.merge(S.box(x,.024,w,.0115,.0012,'labelred',.0004,0,1)); one.merge(S.text(t,x,.0238,.0080,'wirew',.0008))
    for x in (.036,.076): one.merge(S.turn([(.0060,0),(.0060,.004),(.0040,.005)],x,-.002,14,'tin')); control('flux_off' if x<.05 else 'flux_on',tube([S.at(x,-.002,.004),S.at(x,-.002,.020)],[.0022,.0034],10,'tin'),S.at(x,-.002,.004),S.u,'flip',.45)
    for k,x in enumerate((-.070,-.042,-.014)): control('l_box%d'%(k+1),S.turn([(.0040,0),(.0038,.003),(.0004,.005)],x,-.004,12,('lampr','lampy','lampg')[k]),S.at(x,-.004),S.n,'lamp')
    cy=y0-.022; h=.088; one.merge(box((-.006,cy,zt+h/2+.001),(.132,.122,h),'acrylic',.003,2)); 
    for s in (-1,1):
        one.merge(box((-.006+s*.0615,cy,zt+h/2+.002),(.0030,.116,h-.006),'tin',.001,2))
        for yy,zz,r in ((-.036,.022,.0085),(.036,.022,.0085),(-.036,-.024,.0070),(.036,-.024,.0070)): one.merge(revolve([(.0005,.0018),(r,.0018),(r,-.0018),(.0005,-.0018)],18,'shut').moved(lambda A,s=s,yy=yy,zz=zz:A+V(-.006+s*.0615,cy+yy,zt+h/2+zz)))
    control('l_coil',tube([(-.066,cy,zt+h/2+.002),(.054,cy,zt+h/2+.002)],.0165,22,'lampy'),(-.006,cy,zt+h/2),(0,0,1),'lamp')
    for k in range(4):
        x=-.044+.0255*k
        for j in range(4): q_=np.arange(33)/32*2*math.pi; one.merge(tube(np.array([(x+(j-1.5)*.0036,cy+.0275*math.cos(b),zt+h/2+.002+.0275*math.sin(b)) for b in q_]),.0021,6,'copper',cap=False))
        one.merge(tube(crom([(x,cy+.024,zt+h/2-.012),(x+.004,cy+.034,zt+.018),(x-.003,cy+.044,zt+.008)],4),.0014,5,('wirer','wirew','wirey','wirer')[k],cap=False)); one.merge(ell((x+.010,cy+.046,zt+.007),(.0055,.0055,.0055),'wirer' if k%2 else 'tin',10,8))
    one.merge(box((-.026,cy-.030,zt+h+.0022),(.052,.034,.0010),'wirew',.0004,1)); one.merge(box((-.026,cy-.036,zt+h+.0028),(.052,.014,.0008),'labelred',.0003,1)); one.merge(text('DANGER',.0085,'wirew',(-.026,cy-.036,zt+h+.0036),RIGHT,V(0,-1,0)))
    p=Plane((.060,y0+.072,zt+.001),RIGHT,V(0,-1,0)); Q=p.turn([(.0190,0),(.0190,.008),(.0160,.012),(.0145,.026),(.0120,.029),(.0005,.029)],0,0,26,'gloss'); Q.merge(p.box(0,.0075,.0022,.010,.0012,'ink',.0004,.0292,1)); control('dimmer',Q,p.at(0,0),p.n,'turn',.6); p=Plane((-.010,y0+.072,zt+.001),RIGHT,V(0,-1,0)); one.merge(p.box(0,0,.050,.030,.010,'satin',.002)); control('steam',p.box(0,0,.030,.012,.010,'switchr',.002,.007),p.at(0,0,.007),-p.n,'push',.0045)
    one.merge(ell((0,.560,zc(.56)+.010),(.086,.140,.030),g1,52,16,4.2)); [one.merge(stitch(np.array([(s*.062,y,zc(.56)+.0392-.003*(abs(y-.56)/.12)**6) for y in np.linspace(.450,.670,22)]),UP)) for s in (-1,1)]
    # ---- conduit and wiring
    hose(one,[(.084,-.262,.640),(.103,-.205,.602),(.112,-.10,.584),(.113,.06,.580),(.113,.22,.580),(.111,.34,.588),(.098,.405,.604),(.070,.398,.622)],.0125,((.17,.20,'wireo'),(.62,.64,'wirek')))
    bundle(one,[(.052,-.262,.600),(.082,-.200,.606),(.093,-.10,.600),(.094,.04,.599),(.094,.14,.604),(.078,.200,.622)],15,.0095,11,.0018,.25,.8,ties=(.30,.72))
    bundle(one,[(.440,-.560,.925),(.545,-.500,.945),(.590,-.400,.925),(.603,-.305,.865),(.600,-.268,.780),(.592,-.262,.690),(.580,-.285,.600),(.545,-.350,.545),(.470,-.430,.560),(.430,-.440,.640)],19,.0165,12,.0021,.8,1.0,ties=(.42,.60))
    bundle(one,[(.560,-.545,.915),(.606,-.440,.915),(.612,-.320,.860),(.604,-.275,.740),(.585,-.262,.620),(.560,-.270,.520),(.530,-.315,.470),(.500,-.390,.500)],8,.0130,13,.0024,1.2,.5,['wirer','wirey','wirer','wirek'])
    bundle(one,[(-.245,-.385,.962),(-.180,-.400,.985),(-.090,-.400,.978),(-.010,-.390,.968)],10,.0080,14,.0016,.5,.8); bundle(one,[(-.300,-.350,.972),(-.390,-.345,.990),(-.470,-.335,.978),(-.550,-.310,.930),(-.592,-.282,.850),(-.596,-.270,.750),(-.570,-.278,.655),(-.490,-.320,.590),(-.360,-.345,.560),(-.200,-.320,.565),(-.125,-.280,.590)],16,.0150,15,.0021,.6,1.1,ties=(.42,.62,.80))
    bundle(one,[(-.105,-.330,.905),(-.137,-.285,.850),(-.140,-.262,.770),(-.136,-.252,.690),(-.116,-.235,.620),(-.088,-.185,.592)],13,.0110,16,.0021,.5,.7,ties=(.55,))
    bundle(one,[(.105,-.330,.900),(.127,-.275,.850),(.128,-.258,.770),(.118,-.258,.690),(.098,-.262,.630)],8,.0075,17,.0018,.5,.6,['wirer','wirer','wirek','wirer'])
    bundle(one,[(.620,-.640,.925),(.480,-.640,.950),(.330,-.632,.952),(.190,-.600,.940),(.110,-.520,.915),(.080,-.440,.910)],9,.0075,18,.0015,.7,1.0,['wirer','wirer','wirek','wirew'])
    return zc
