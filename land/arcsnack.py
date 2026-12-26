"""The snack bar of the arcade: counter, machines on the back counter, shelves of prizes, a glass case, lamps. Guests stand at x < 8 and look along +x."""
from arcfood import *
X0=8.35; Z0,Z1=-20.9,-28.6; WHITE='#ece8f2'; BODY='#1f1b3a'; ST='#c3c8d0'
def feet(k,w,d,h=.03): [k.turn([(.016,0),(.018,.006),(.012,h)],a*(w/2-.04),0,b*(d/2-.04),'rubber','#17171b',10,cap=False) for a in (-1,1) for b in (-1,1)]
def steelbox(k,w,h,d,x=0,y=0,z=0,bev=.008,col=ST): k.box(w,h,d,x,y,z,'arcsteel',col,bev,cut=.5)
def popcornmachine(k):
    feet(k,.60,.46); red='#b3141f'; k.box(.64,.17,.50,0,.03,0,'gloss',red,.012); steelbox(k,.60,.015,.46,0,.20,0,.002); k.box(.50,.10,.006,0,.065,.251,'gloss','#8c0f18',.003); pr(k,'popsign',.42,.095,0,.115,.2555); k.box(.10,.012,.02,-.22,.175,.262,'chrome','#dfe3e8',.004)
    for g in (-1,1):
        for s in (-1,1): k.box(.026,.60,.026,g*.293,.215,s*.225,'chrome','#e3c069',.004)
        k.quad((g*.300,.225,-.212),(g*.300,.225,.212),(g*.300,.80,.212),(g*.300,.80,-.212),'glass',n=(g,0,0)); k.box(.012,.012,.42,g*.296,.50,0,'chrome','#e3c069',.002)
    [k.quad((-.28,.225,s*.231),(.28,.225,s*.231),(.28,.80,s*.231),(-.28,.80,s*.231),'glass',n=(0,0,s)) for s in (-1,1)]; [k.box(.014,.05,.012,g*.03,.48,.238,'chrome','#e3c069',.004) for g in (-1,1)]; k.box(.004,.57,.006,0,.222,.232,'chrome','#e3c069',.001)
    k.box(.68,.05,.54,0,.81,0,'gloss',red,.014); k.shape([(-.32,0),(.32,0),(.27,.10),(.12,.155),(-.12,.155),(-.27,.10)],.46,0,.86,0,'gloss',red,.014); pr(k,'popsign',.40,.105,0,.925,.2315,lit=True); k.tube([V(-.335,.862,.272),V(.335,.862,.272)],.008,'chrome','#e3c069',7); k.tube([V(-.335,.812,.272),V(.335,.812,.272)],.005,G,AMBER,6); ball(k,0,1.035,0,.028,'chrome','#e3c069',16)
    k.turn([(.08,0),(.105,.012),(.115,.05),(.115,.115),(.120,.118),(.120,.124),(0,.126)],0,.57,0,'arcsteel',ST,28,cap=False); k.tube([V(0,.69,0),V(0,.81,0)],.012,'chrome','#dfe3e8',8); k.tube([V(-.115,.63,0),V(-.20,.66,0),V(-.285,.66,0)],.008,'chrome','#dfe3e8',7); [k.shape([(-.05,0),(.05,0),(.05,.004),(-.05,.004)],.10,g*.055,.688,0,'arcsteel',ST,.001,rz=g*.12) for g in (-1,1)]; ball(k,-.20,.66,.0,.012,'gloss',BLACK,9); k.tube([V(-.10,.79,.12),V(.10,.79,.12)],.010,G,'#ffe0a0',7)
    g=np.random.default_rng(4); n=170 if k.lod==0 else 26
    for i in range(n): u,v=g.uniform(-.265,.265),g.uniform(-.195,.195); top=.055+.13*math.exp(-((u+.03)**2+v*v)/.022); kernel(k,u,.222+top*(1-g.random()**3*.9),v,1.5 if k.lod==0 else 2.9,i,6)
    with k.at(.17,.285,.11,.5,-.9): k.turn([(.012,-.10),(.014,0),(.040,.03),(.055,.09),(.053,.09),(.036,.03),(0,.02)],0,0,0,'arcsteel',ST,16,cap=False)
    lamp(k,0,.55,0,3.2,.08,'#ffd890'); lamp(k,0,.50,.48,3.0,.08,'#ffd9a0')
def sodafountain(k):
    """six flavours, ice in the middle"""
    feet(k,.84,.50); steelbox(k,.88,.06,.62,0,.025,.05); steelbox(k,.86,.44,.26,0,.08,-.12,.010); k.box(.90,.27,.46,0,.50,-.02,'gloss',BLACK,.022); k.box(.86,.012,.004,0,.525,.2115,G,CYAN,.001); k.box(.86,.012,.004,0,.742,.2115,G,PINK,.001)
    for i in range(6):
        u=-.355+i*.142; pr(k,'tap%d'%i,.122,.153,u,.637,.2125,lit=True); k.box(.126,.157,.003,u,.5585,.2095,'chrome','#dfe3e8',.001); k.turn([(.022,0),(.024,.004),(.024,.03),(.017,.036),(.017,.062)],u,.445,.115,'gloss','#22222a',16,cap=False); k.turn([(.011,-.018),(.013,0),(.013,.004)],u,.445,.115,'chrome','#dfe3e8',12); k.shape([(-.018,0),(.018,0),(.013,-.085),(-.013,-.085)],.008,u,.475,.152,'gloss','#2c2c36',.003,rx=-.18); k.tube([V(u,.505,.10),V(u,.53,.05)],.010,'chrome','#dfe3e8',7,near=True)
    k.box(.78,.022,.30,0,.083,.16,'chrome','#c4c8ce',.006); k.box(.75,.004,.27,0,.1035,.16,'dark','#ffffff',.0); [k.box(.75,.004,.006,0,.1055,.035+j*.019,'chrome','#cfd3d8',.001,near=True) for j in range(14)]; [k.box(.006,.004,.27,-.36+j*.12,.103,.16,'chrome','#cfd3d8',.001,near=True) for j in range(7)]; [screw(k,g*.41,.12,.0105+.0,.006) for g in (-1,1)]
    for i in range(3): k.turn([(.029,0),(.0405,.108),(.0425,.108),(.0425,.114)],-.355+i*.055,.105,.255-.02*(i%2),'cloth','#ffffff',16,near=True) if i==0 else None
    lamp(k,0,.40,.36,3.,.05,'#e8f0ff'); lamp(k,0,.70,.55,3.2,.1,PINK)
def hotdogroller(k):
    """the sausages on the rollers are made by the app, they turn"""
    feet(k,.60,.42); steelbox(k,.64,.12,.46,0,.03,0); k.box(.60,.075,.004,0,.052,.232,'gloss',BLACK,.002); pr(k,'dogsign',.24,.0515,-.15,.090,.2355); [k.turn([(.016,0),(.017,.003),(.013,.014),(0,.015)],.07+j*.07,.090,.234,'gloss','#26262e',14,rx=PI/2) for j in range(3)]; [k.box(.004,.008,.002,.07+j*.07,.096,.249,'gloss','#ffffff',.0,near=True) for j in range(3)]; k.box(.02,.012,.006,.262,.084,.234,G,'#ff3a3a',.002)
    k.box(.60,.02,.40,0,.150,0,'dark','#ffffff',.002); [k.rod(.0125,.0125,.56,-.28,.182,-.165+i*.041,'chrome','#dfe3e8',14,rz=-PI/2) for i in range(9)]; [k.box(.022,.055,.40,g*.292,.15,0,'arcsteel',ST,.004) for g in (-1,1)]
    s=[(-.20,.0),(-.20,.30),(-.13,.345),(.13,.345),(.20,.24),(.205,.10)]; [k.tube([V(g*.302,.165+b,a) for a,b in s],.007,'chrome','#dfe3e8',6) for g in (-1,1)]; [k.quad(*[(u,.165+b,a) for u,(a,b) in ((-.30,p),(.30,p),(.30,q),(-.30,q))],'glass',n=(0,.7,.7)) for p,q in zip(s[1:],s[2:])]; [k.shape([(-a,b) for a,b in s],.003,g*.300,.165,0,'glass','#ffffff',.0,ry=PI/2) for g in (-1,1)]; k.tube([V(-.28,.488,-.02),V(.28,.488,-.02)],.009,G,'#ffcf80',7); k.box(.58,.016,.05,0,.494,-.02,'arcsteel',ST,.003)
    with k.at(.20,.52,-.02): pr(k,'dogsign',.36,.077,-.20,.045,.012,lit=True); k.box(.38,.090,.018,-.20,0,.002,'gloss',BLACK,.004)
    lamp(k,0,.42,.0,2.6,.05,AMBER); lamp(k,0,.36,.42,2.2,.06,'#ffc890')
def slushmachine(k):
    """two clear tanks; the paddles that turn in them are made by the app"""
    feet(k,.52,.44); steelbox(k,.54,.24,.46,0,.03,-.02); k.box(.50,.13,.006,0,.075,.211,'gloss',BLACK,.002); pr(k,'slushsign',.44,.1257,0,.14,.2145,lit=True)
    for g,c in ((-1,'#ff4a94'),(1,'#3a9dff')):
        k.box(.235,.03,.40,g*.128,.27,-.01,'gloss',BLACK,.010); m=27 if k.lod==0 else 9; a=np.linspace(-PI/2-.95,PI/2+.95,m); R=.108; o=[(R*math.sin(t)*1.0,.120+R*math.cos(t)*1.05) for t in a]; k.shape([(u*.955,.302+(h-.007)*(.92 if h>.2 else 1)-.0) for u,h in o],.33,g*.128,0,-.010,'gloss',c,.010,vary=0)
        P=np.array([[(g*.128+u,.302+h,z) for u,h in o] for z in (-.19,.165)]); surf(k,P,'glass','#ffffff',(g*.128,.40,0)); k.shape([(u,.302+h) for u,h in o],.003,g*.128,0,.166,'glass','#ffffff',.0); k.shape([(u*1.02,.302+h*1.01) for u,h in o],.012,g*.128,0,-.196,'gloss',BLACK,.002)
        k.box(.20,.030,.30,g*.128,.527,-.02,'gloss',BLACK,.010); k.turn([(.022,0),(.026,.010),(.024,.022),(.010,.026)],g*.128,.305+.115,.166,'gloss',BLACK,16,rx=PI/2); k.box(.045,.06,.06,g*.128,.268,.200,'gloss',BLACK,.008); k.shape([(-.012,0),(.012,0),(.010,.085),(-.010,.085)],.010,g*.128,.31,.232,'gloss',c,.003,rx=.25); k.turn([(.010,-.03),(.012,0)],g*.128,.262,.215,'chrome','#dfe3e8',12)
    k.box(.46,.022,.17,0,.03,.265,'gloss',BLACK,.008); [k.box(.42,.004,.005,0,.0525,.205+j*.016,'chrome','#cfd3d8',.001,near=True) for j in range(8)]; lamp(k,0,.44,.50,3.,.08,'#ffb0dc'); lamp(k,0,.68,.10,2.,.08,'#a0d0ff')
def pretzelcase(k):
    """a warm glass case; the rack with pretzels turns, made by the app"""
    feet(k,.42,.42); k.box(.46,.13,.46,0,.03,0,'gloss','#7a3c14',.012); pr(k,'pretsign',.38,.0814,0,.095,.2325); steelbox(k,.44,.010,.44,0,.16,0,.002); [k.box(.018,.60,.018,g*.218,.165,s*.218,'chrome','#e3c069',.003) for g in (-1,1) for s in (-1,1)]
    for ry in (0,PI/2,PI,-PI/2):
        with k.at(0,0,0,ry): k.quad((-.21,.17,.222),(.21,.17,.222),(.21,.76,.222),(-.21,.76,.222),'glass',n=(0,0,1))
    k.box(.48,.10,.48,0,.765,0,'gloss','#7a3c14',.014); pr(k,'pretsign',.38,.0814,0,.815,.2425,lit=True); k.turn([(.05,0),(.052,.004),(.02,.010),(.008,.014),(.008,.02)],0,.17,0,'chrome','#dfe3e8',18,cap=False); k.turn([(.16,-.012),(.10,0)],0,.76,0,'chrome','#dfe3e8',22,cap=False); k.turn([(.030,-.02),(.034,-.004),(0,0)],0,.752,0,G,'#ffd890',14,cap=False); k.tube([V(.10,.42,.232),V(.10,.52,.232)],.007,'chrome','#e3c069',7); lamp(k,0,.70,0,2.4,.05,'#ffcf80'); lamp(k,0,.50,.44,2.,.06,'#ffcf90')
def shakemixer(k):
    """three spindles for milkshakes, steel cups under them"""
    feet(k,.44,.26); k.box(.46,.05,.30,0,.03,0,'chrome','#cfd3d8',.014); k.box(.40,.40,.10,0,.07,-.09,'gloss','#7fd6c0',.03); k.box(.46,.13,.24,0,.42,-.01,'gloss','#7fd6c0',.045); k.box(.462,.012,.242,0,.45,-.01,'chrome','#dfe3e8',.005)
    for i in (-1,0,1): k.turn([(.020,0),(.022,.02),(.016,.028)],i*.145,.40,.045,'chrome','#dfe3e8',14,cap=False); k.rod(.0045,.0045,.16,i*.145,.25,.045,'chrome','#dfe3e8',7); k.turn([(.017,0),(.017,.004)],i*.145,.25,.045,'chrome','#dfe3e8',12); k.turn([(.034,0),(.036,.003),(.047,.165),(.050,.168),(.048,.170),(.034,.01),(0,.008)],i*.145,.082,.045,'arcsteel',ST,24,cap=False); k.turn([(.008,0),(.009,.010),(0,.012)],i*.145,.55,.02,'chrome','#e2304f',12)
def icecreammachine(k):
    """soft ice cream: three levers"""
    feet(k,.46,.46); steelbox(k,.50,.66,.48,0,.03,-.04,.014); k.box(.46,.30,.03,0,.36,.205,'gloss',WHITE,.012); [k.box(.09,.012,.004,g*.16,.62,.202,G,c,.002) for g,c in ((-1,LIME),(0,CYAN),(1,PINK))]
    for i,c in ((-1,'#f7e6c0'),(0,'#7a3c1e'),(1,'#ff9fc4')): k.box(.075,.13,.075,i*.135,.40,.235,'chrome','#cfd3d8',.014); k.turn([(.014,-.035),(.020,0)],i*.135,.40,.245,'chrome','#dfe3e8',12); k.tube([V(i*.135,.50,.268),V(i*.135,.55,.300)],.006,'chrome','#dfe3e8',7); blob(k,(i*.135,.560,.306),(.015,.018,.015),'gloss',BLACK,12)
    k.box(.42,.016,.18,0,.13,.27,'chrome','#c4c8ce',.005); [k.box(.38,.003,.005,0,.147,.205+j*.018,'dark','#ffffff',.0,near=True) for j in range(8)]; pr(k,'counter',.44,.05,0,.255,.2025,part=(.25,0,.75,1)); k.box(.30,.10,.30,0,.69,-.06,'arcsteel',ST,.01)
    for i in range(7): k.turn([(.004,0),(.026,.105),(.031,.108),(.032,.122),(.028,.123)],.155,.80+i*.030,-.05,'plaincloth','#d9964a',14,rx=PI,cap=False,near=i>0)
    k.box(.075,.012,.075,.155,.79,-.05,'chrome','#cfd3d8',.003); lamp(k,0,.50,.46,2.2,.06,'#f0f4ff')
def glasscase(k):
    """on the counter: pastries behind glass"""
    k.box(.92,.035,.40,0,0,0,'gloss',BLACK,.008); [k.quad((-.45,.035+q,g*.192),(.45,.035+q,g*.192),(.45,.365,g*.192),(-.45,.365,g*.192),'glass',n=(0,0,g)) for g,q in ((1,0),)]; [k.quad((g*.452,.035,-.19),(g*.452,.035,.19),(g*.452,.365,.19),(g*.452,.365,-.19),'glass',n=(g,0,0)) for g in (-1,1)]; k.box(.93,.012,.40,0,.365,0,'glass'); [k.tube([V(a,.035,b),V(a,.372,b)],.0055,'chrome','#dfe3e8',6) for a in (-.455,.455) for b in (-.195,.195)]; k.box(.90,.007,.33,0,.205,-.01,'glass'); k.tube([V(-.44,.36,.185),V(.44,.36,.185)],.005,G,'#ffe7c0',6)
    g=np.random.default_rng(11)
    for j,h in enumerate((.040,.215)):
        for i in range(6):
            u=-.36+i*.144; kind=(i+j*2)%3; plate(k,u,h,0,.062)
            if kind==0:        # a ring with icing
                c=('#ff8fc0','#7a3c1e','#8fd8ff','#ffe08a')[(i+j)%4]; a=np.linspace(0,2*PI,21 if k.lod==0 else 9); k.tube(np.stack([u+.029*np.cos(a),0*a+h+.024,.029*np.sin(a)],1),.0165,'plaincloth','#d9964a',11,cap=False); k.tube(np.stack([u+.029*np.cos(a),0*a+h+.0285,.029*np.sin(a)],1),.0145,'gloss',c,10,cap=False); [k.rod(.0010,.0010,.006,u+(.029+.008*g.uniform(-1,1))*math.cos(b),h+.0425,(.029+.008*g.uniform(-1,1))*math.sin(b),'gloss',(WHITE,CYAN,AMBER,LIME)[int(b*3)%4],4,rx=PI/2,ry=b*5,near=True) for b in np.linspace(0,6.1,17)]
            elif kind==1:      # a muffin
                k.turn([(.021,0),(.031,.034)],u,h+.008,0,'cloth',('#e2304f','#2a8fc0')[i%2],20,cap=False); blob(k,(u,h+.046,0),(.036,.024,.036),'plaincloth','#c98240',18,noise=.02,flatten=.6); [blob(k,(u+.024*math.cos(b),h+.062-.008*g.random(),.024*math.sin(b)),.0042,'gloss','#3a1c10',6,low=3) for b in np.linspace(0,5.6,8)] if k.lod==0 else None
            else:              # a big cookie, two of them
                for q in (0,1): k.turn([(.040,0),(.043,.004),(.040,.010),(.020,.013),(0,.0135)],u+.008*q,h+.008+q*.013,.005*q,'plaincloth','#c58a4a',22,cap=False); [blob(k,(u+.008*q+.027*math.cos(b*2.4)*math.sqrt(b/7),h+.0215+q*.013,.027*math.sin(b*2.4)*math.sqrt(b/7)),(.0045,.0028,.0045),'gloss','#2e160c',6,low=3) for b in range(8)] if k.lod==0 else None
    lamp(k,0,.30,.05,2.2,.04,'#ffe7c8')
def prizes(k):
    """two shelves over the machines"""
    for j,h in enumerate((2.02,2.56)):
        k.box(.34,.030,7.2,IX-.19,h,-24.9,'gloss','#2a2745',.008,cut=.5); k.box(.012,.055,7.2,IX-.362,h-.013,-24.9,'chrome','#dfe3e8',.003,cut=.5); k.tube([V(IX-.360,h-.020,-28.45),V(IX-.360,h-.020,-21.35)],.006,G,(PINK,CYAN)[j],5); [lamp(k,IX-.62,h+.30,-22.2-i*1.35,3.6,.1,'#ffe6d6') for i in range(5)]
        for i in range(7): z=-21.55-i*1.115; k.shape([(0,0),(.26,0),(0,-.15)],.018,IX-.02,h,z,'chrome','#cfd3d8',.003,ry=PI)
        r=np.random.default_rng(20+j); z=-21.62; n=0
        while z>-28.25:
            y=h+.030; q=(n*5+j*3)%8
            if n%5==3:       # a pinball lamp with bubbles
                c=(PINK,CYAN,AMBER,LIME)[(n//5+j)%4]; k.turn([(.058,0),(.062,.006),(.045,.07),(.040,.085)],IX-.19,y,z,'chrome','#dfe3e8',24); k.turn([(.040,.085),(.058,.18),(.050,.30),(.034,.36)],IX-.19,y,z,'glass','#ffffff',22,cap=False); k.turn([(.036,.087),(.050,.18),(.043,.295),(.030,.35)],IX-.19,y,z,G,c,20); k.turn([(.035,.355),(.030,.385),(0,.39)],IX-.19,y,z,'chrome','#dfe3e8',22,cap=False); lamp(k,IX-.34,y+.22,z,1.6,.05,c); z-=.24
            elif n%5==4:     # a trophy pin
                k.box(.10,.035,.10,IX-.19,y,z,'gloss','#3a2414',.004); k.turn([(.0,0),(.024,0),(.034,.02),(.055,.09),(.050,.13),(.022,.205),(.022,.225),(.030,.262),(.028,.285),(.012,.302),(0,.304)],IX-.19,y+.035,z,'chrome',('#ffc84a','#dfe3e8')[j],24,cap=False); z-=.20
            else: k.fine=.72; plush(k,q,IX-.19,y,z,1.45+.12*r.random(),-PI/2+r.uniform(-.25,.25)); k.fine=1.; z-=.29
            n+=1
def snack(k):
    L=Z0-Z1; zc=(Z0+Z1)/2
    with k.at(0,F0,0):
        block(k,.72,L,1.12,X0,0,zc); block(k,IX-X0,.5,1.12,(IX+X0)/2,0,Z0-.25); k.box(.56,1.02,L-.04,X0+.02,0,zc,'gloss',BODY,.012,cut=.45); k.box(IX-X0-.3,1.02,.42,(IX+X0+.3)/2,0,Z0-.25,'gloss',BODY,.012,cut=.45); k.box(.50,.09,L-.10,X0+.02,0,zc,'arcsteel','#8d9098',.0,cut=.5)
        n=round(L/.55); e=L/n
        for i in range(n):
            z=Z1+(i+.5)*e; c=(PLUM_,TEAL_)[i%2]; pad(k,.040,.60,e-.085,X0-.262,.20,z,.018,.014,'arcvinyl',c,('x',-1),n=5,lean=True,tufts=((-.45,-.5),(-.45,.5),(.45,-.5),(.45,.5),(0,0)),deep=.010); [blob(k,(X0-.292,.50+a*.30*.5,z+b*(e-.085)*.25),(.004,.007,.007),'chrome','#dfe3e8',8,low=4) for a,b in ((-.9,-1),(-.9,1),(.9,-1),(.9,1),(0,0))]; k.box(.030,.86,.040,X0-.262,.12,z-e/2,'chrome','#dfe3e8',.006)
        k.box(.030,.86,.040,X0-.262,.12,Z0-.01,'chrome','#dfe3e8',.006); k.box(.020,.13,L,X0-.262,.855,zc,'gloss','#17142c',.003,cut=.5); [pr(k,'counter',1.05,.119,X0-.2735,.920,Z0-.68-i*1.27,-PI/2) for i in range(6)]
        pts=[(X0-.42,Z1-.03),(X0-.42,Z0+.10),(IX,Z0+.10),(IX,Z0-.52),(X0+.34,Z0-.52),(X0+.34,Z1-.03)]; o=[(a,b) for a,b in pts]; k.shape(o,.042,0,1.041,0,'gloss',WHITE,.004,rx=PI/2,vary=0); edge(k,[(X0-.42,Z1-.03),(X0-.42,Z0-0.0),(X0-.41,Z0+.06),(X0-.36,Z0+.10),(IX,Z0+.10)],1.0205,h=.041,closed=False)
        g=np.random.default_rng(3)
        if k.lod==0:         # flecks in the counter top
            for _ in range(900): a,b=(g.uniform(X0-.40,X0+.32),g.uniform(Z1,Z0-.52)) if g.random()<.72 else (g.uniform(X0-.36,IX-.05),g.uniform(Z0-.50,Z0+.08)); s=.004+.006*g.random(); t=g.random()*6; q=[(a+s*math.cos(t+u),1.0624,b+s*math.sin(t+u)*(.6+.4*g.random())) for u in (0,2.2,4.1)]; k.raw(q,[(0,1,0)]*3,[[0,2,1]],[[0,0]]*3,(PINK,'#5fb8d8','#a39ab8','#5a5470','#e8b04a')[g.integers(5)],'gloss')
        neon(k,[V(X0-.40,1.008,Z1),V(X0-.40,1.008,Z0+.02)],AMBER,4.2,.008,off=(-.25,-.15,0),each=1.2); neon(k,[V(X0-.25,.105,Z1),V(X0-.25,.105,Z0)],PINK,2.6,.007,off=(-.25,.05,0),each=1.4)
        k.tube([V(X0-.44,.21,Z1+.06),V(X0-.44,.21,Z0-.06)],.022,'chrome','#e3c98a',14); [k.tube([V(X0-.44,.21,Z1+.3+i*1.41),V(X0-.36,.17,Z1+.3+i*1.41),V(X0-.26,.17,Z1+.3+i*1.41)],.013,'chrome','#e3c98a',8) for i in range(6)]; [k.turn([(.028,0),(.030,.006),(.024,.018),(0,.022)],X0-.44,.21,z,'chrome','#e3c98a',14,rx=q,cap=False) for z,q in ((Z1+.06,-PI/2),(Z0-.06,PI/2))]
        # the wall behind: tiles; steel cupboards with a cooled one in the middle
        k.box(.03,1.10,7.7,IX-.015,.92,-24.9,'arctile','#d8dcf2',.0,cut=.5); [k.box(.034,.10,7.7,IX-.015,y,-24.9,'arctile',c,.0,cut=.5) for y,c in ((1.32,PINK),(1.42,'#3aa6d8'))]; k.box(.60,.82,7.4,IX-.31,.08,-24.9,'arcsteel','#a9afb8',.004,cut=.45); k.box(.52,.08,7.36,IX-.30,0,-24.9,'dark','#ffffff',.0,cut=.5); k.box(.66,.040,7.44,IX-.33,.900,-24.9,'arcsteel','#d4d8de',.008,cut=.45); block(k,.66,7.4,1.0,IX-.33,0,-24.9)
        for i in range(12):
            z=-21.2-.31-i*.6167; cool=3<=i<=7; k.box(.016,.74,.59,IX-.617,.12,z,'arcsteel' if not cool else 'gloss','#c3c8d0' if not cool else BLACK,.004); k.box(.020,.022,.34,IX-.637,.80,z,'chrome','#dfe3e8',.005)
            if cool:
                k.box(.006,.62,.49,IX-.6235,.16,z,'gloss','#c9e4f5',.0); [k.box(.02,.006,.48,IX-.632,.17+j*.20,z,'chrome','#cfd3d8',.001) for j in range(3)]
                if k.lod==0:
                    for j in range(3):
                        for q in range(6): c=(q+i+j)%6; h=.176+j*.20; u=z-.20+q*.080; prwrap(k,'can%d'%c,[(.0325,.0),(.0330,.004),(.0330,.104),(.0322,.108)],IX-.640,h,u,-PI/2-1.35,-PI/2+1.35,8,part=(.02,0,.48,1)); k.turn([(.0322,.108),(.0275,.116),(0,.117)],IX-.640,h,u,'chrome','#dfe3e8',12,cap=False)
                k.quad((IX-.682,.15,z-.25),(IX-.682,.15,z+.25),(IX-.682,.79,z+.25),(IX-.682,.79,z-.25),'glass',n=(-1,0,0)); [k.box(.066,.66,.022,IX-.650,.14,z+g_*.262,'gloss',BLACK,.003) for g_ in (-1,1)]; lamp(k,IX-.90,.50,z,1.7,.05,'#d5ecff')
        for z,f in ((-21.72,popcornmachine),(-22.72,sodafountain),(-23.72,hotdogroller),(-24.52,slushmachine),(-25.22,pretzelcase),(-25.84,shakemixer),(-26.52,icecreammachine)):
            with k.at(IX-.36,.940,z,-PI/2): f(k)
        for i in range(3):   # towers of cups, a microwave, bottles of syrup
            [k.turn([(.029,.0),(.0405,.108),(.0425,.108),(.0425,.114),(.040,.114)],IX-.30,.94+j*.020,-27.05-i*.095,'cloth','#ffffff',16,cap=False,near=0<j<11) for j in range(12)]
        with k.at(IX-.32,.94,-27.72,-PI/2): feet(k,.50,.36,.015); steelbox(k,.54,.30,.40,0,.012,0,.010); k.box(.38,.24,.008,-.065,.042,.202,'gloss',BLACK,.004); k.box(.30,.16,.003,-.075,.082,.2075,'gloss','#26262e',.001); k.box(.014,.22,.022,.135,.052,.214,'chrome','#dfe3e8',.005); pr(k,'keypad',.075,.105,.205,.115,.2035); k.box(.08,.03,.003,.205,.23,.2025,G,'#4affc0',.001)
        for i in range(6): c=('#c21f2e','#e8b50f','#7a3c1e','#3aa64a','#ff6fb0','#2a8fc0')[i]; k.turn([(.030,0),(.032,.004),(.032,.17),(.014,.215),(.013,.235)],IX-.12,.94,-28.12-.0-i*.072,'gloss',c,14,cap=False); k.turn([(.012,.235),(.014,.24),(.010,.262),(.003,.285),(0,.286)],IX-.12,.94,-28.12-i*.072,'gloss','#f4f1ea',10,cap=False)
        prizes(k)
        # on the counter
        with k.at(X0+.10,1.0625,-21.35,PI/2):
            k.box(.40,.10,.40,0,0,0,'gloss','#1c1c24',.014); k.box(.36,.070,.004,0,.014,.202,'gloss','#2c2c36',.003); k.box(.10,.12,.05,0,.10,-.02,'gloss','#1c1c24',.008)
            with k.at(0,.20,0,0,-.25): k.box(.38,.28,.024,0,-.02,0,'gloss',BLACK,.010); pr(k,'till',.35,.249,0,.12,.0128,lit=True)
            k.box(.16,.10,.02,0,.24,-.035,'gloss',BLACK,.006,rx=.2)
        with k.at(X0+.02,1.0625,-27.75,-PI/2): glasscase(k)
        [napkins(k,X0-.02,1.0625,z,-PI/2) for z in (-22.86,-25.55)]; [(bottle(k,X0-.03,1.0625,z+.10,'ketchup','#f4f4f4'),bottle(k,X0-.02,1.0625,z+.17,'mustard','#f4f4f4'),shaker(k,X0+.03,1.0625,z+.235,'#f7f7f7')) for z in (-22.86,-25.55)]
        k.turn([(.055,0),(.060,.006),(.060,.13),(.056,.13),(.054,.01),(0,.01)],X0+.05,1.0625,-24.15,'arcsteel',ST,20,cap=False); [k.tube([V(X0+.05+.030*math.cos(a)*q,1.075,-24.15+.030*math.sin(a)*q),V(X0+.05+.045*math.cos(a)*q,1.29,-24.15+.045*math.sin(a)*q)],.0032,'gloss',(PINK,CYAN,AMBER,'#ffffff')[i%4],5,near=i%3>0) for i,(a,q) in enumerate(zip(np.linspace(0,12,18),np.linspace(.3,1,18)))]
        for i,z in enumerate((-24.42,-26.95)): k.turn([(.10,0),(.13,.09),(.135,.095),(.125,.095),(.095,.01),(0,.01)],X0+.05,1.0625,z,'chrome','#dfe3e8',24,cap=False); r=np.random.default_rng(i); [blob(k,(X0+.05+.085*r.uniform(-1,1),1.10+.05*r.random(),z+.085*r.uniform(-1,1)),(.020,.014,.014),'gloss',('#ff3a5a','#ffd21f','#3ac94a','#2a8fff')[j%4],8,ry=r.random()*3,low=4) for j in range(30 if k.lod==0 else 7)]
    for i in range(5): stool(k,X0-.82,-22.2-i*1.35,('#a82a76','#2378ae')[i%2],PI/2,1.0625+.0)
    for i in range(4):
        z=-21.9-i*1.9; k.turn([(.065,0),(.070,-.02),(.02,-.035)],X0+.05,T1,z,'chrome','#cfd3d8',18,cap=False); k.tube([V(X0+.05,T1,z),V(X0+.05,2.52,z)],.006,'rubber',BLACK,5); k.turn([(.175,-.012),(.180,-.004),(.170,.02),(.120,.10),(.060,.150),(.030,.165),(.028,.20),(.016,.215)],X0+.05,2.32,z,'gloss',('#d02878','#2378ae')[i%2],30,cap=False); k.turn([(.170,-.010),(.110,.092),(.05,.140)],X0+.05,2.32,z,'gloss','#fff6ea',26,cap=False); k.turn([(.182,-.006),(.182,.002)],X0+.05,2.32,z,'chrome','#dfe3e8',30,cap=False); ball(k,X0+.05,2.372,z,.050,G,'#ffe9c0',16); lamp(k,X0+.05,2.27,z,15.,.06,'#ffdcaa')
    mark('snack',X0-.78,Z0-.75,y=F0,a=PI/2); mark('roller',IX-.36,-23.72,y=F0+.94); mark('slush',IX-.36,-24.52,y=F0+.94); mark('pretzels',IX-.36,-25.22,y=F0+.94); mark('popcorn',IX-.36,-21.72,y=F0+.94)
PLUM_='#8f1f63'; TEAL_='#1c6494'
from arcfurn import stool,plate,napkins,bottle,shaker
