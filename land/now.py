"""Things along the road and in the car park today, and what other times share with it: poles, fences, crates, barrels."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
GALV='#b9c0c4'; DARK='#3a3f44'
def bolts(k,r,n,y,size=.012,x=0,z=0):
    for i in range(n): a=i*2*PI/n+.3; k.turn([(size,0),(size,size*.9),(size*.6,size*1.2)],x+r*math.cos(a),y,z+r*math.sin(a),'metal','#8e9498',6,near=True)
def lamp(k):
    k.turn([(.19,0),(.19,.02),(.17,.032)],mat='metal',col=GALV,n=24); bolts(k,.155,4,.032,.016); k.turn([(.105,.03),(.105,.05),(.092,.10),(.090,1.0),(.078,1.02),(.050,5.55)],mat='metal',col=GALV,n=24)
    k.box(.085,.30,.012,0,.55,.090,'metal','#aab1b5',.004); k.turn([(.008,0),(.008,.005)],0,.80,.097,'metal','#555b60',8,rx=PI/2,near=True); k.turn([(.082,0),(.082,.03)],0,1.55,0,'metal','#d9c43a',24); k.box(.07,.09,.004,0,1.72,.078,'metal','#e8ebe8',.002,near=True)
    t=np.linspace(0,1,14); k.tube(np.stack([1.02*t**1.3,5.45+.52*np.sin(t*PI/2),0*t],1),.036-.008*t,'metal',GALV,14); k.turn([(.058,0),(.062,.02),(.062,.10),(.054,.12)],0,5.42,0,'metal','#9aa1a6',20)
    with k.at(1.34,5.985,0):
        k.shape([(-.38,-.035),(.34,-.045),(.40,-.02),(.38,.012),(.10,.058),(-.30,.050),(-.40,.02)],.25,mat='metal',col='#8d9499',bev=.014); k.box(.56,.012,.20,0,-.052,0,'metal','#d4d8d8',.004)
        for i in range(9): k.box(.16,.030,.007,.02,.040,-.095+i*.0238,'metal','#7f868b',.002,near=True)
        k.turn([(.030,0),(.030,.04),(.024,.055),(.010,.062)],-.24,.05,0,'rubber','#26282b',14,near=True)
def cone(k):
    k.shape([(-.20,-.155),(-.155,-.20),(.155,-.20),(.20,-.155),(.20,.155),(.155,.20),(-.155,.20),(-.20,.155)],.034,0,.017,0,'rubber','#26262a',.006,rx=PI/2); [k.box(.05,.012,.05,x*.16,.0,z*.16,'rubber','#1b1b1d',near=True) for x in (-1,1) for z in (-1,1)]
    k.turn([(.152,.033),(.150,.045),(.138,.052),(.1185,.225)],mat='gloss',col='#e8540f',n=32,cap=False); k.turn([(.1195,.225),(.0845,.400)],mat='paint',col='#f4f3ee',n=32,cap=False); k.turn([(.0835,.400),(.0650,.485)],mat='gloss',col='#e8540f',n=32,cap=False); k.turn([(.066,.485),(.0445,.590)],mat='paint',col='#f4f3ee',n=32,cap=False); k.turn([(.0435,.590),(.028,.672),(.026,.685),(.020,.690),(.018,.67)],mat='gloss',col='#e8540f',n=32,cap=False)
def post(k):
    k.shape([(-.060,-.05),(0,-.062),(.060,-.05),(.052,.045),(0,.058),(-.052,.045)],1.02,0,.41,0,'paint','#f2f2ee',.006,rx=PI/2,vary=0); k.shape([(-.0615,-.0515),(0,-.0635),(.0615,-.0515),(.0535,.0465),(0,.0595),(-.0535,.0465)],.20,0,.76,0,'rubber','#1c1d20',.002,rx=PI/2,vary=0)
    for s in (1,-1): k.box(.045,.13,.010,0,.695,s*.058,'gloss','#f07a1a',.004); [k.box(.036,.004,.003,0,.71+.022*i,s*.0635,'gloss','#ffa04a',.001,near=True) for i in range(5)]
    k.box(.13,.05,.13,0,-.03,0,'concrete','#b0aca2',near=True)
def bend(k,s):
    k.rod(.038,.038,1.72,0,-.2,0,'metal',GALV,16); k.turn([(.040,0),(.034,.02),(0,.024)],0,1.52,0,'rubber','#202225',14,near=True)
    c=.045; o=[(-.36+c,-.36),(.36-c,-.36),(.36,-.36+c),(.36,.36-c),(.36-c,.36),(-.36+c,.36),(-.36,.36-c),(-.36,-.36+c)]; k.shape(o,.012,0,1.32,.052,'gloss','#f0c01c',.003,vary=0)
    for a in (0,PI/2,PI,3*PI/2): 
        with k.at(0,1.32,.0585,rz=a): k.box(.60,.018,.003,0,-.345,0,'rubber','#17181b',.001)
    k.shape([(s*x,y) for x,y in ((-.21,-.30),(-.03,-.30),(.21,0),(-.03,.30),(-.21,.30),(.03,0))],.004,0,1.32,.0600,'rubber','#17181b',.001,vary=0)
    for y in (1.10,1.52): k.box(.50,.035,.022,0,y,.035,'metal','#9aa0a4',.003); k.turn([(.047,0),(.047,.03)],0,y+.002,0,'metal','#8f959a',14); [k.box(.012,.020,.05,x*.05,y+.007,.0,'metal','#7a8085',near=True) for x in (-1,1)]
def kerb(k): k.shape([(-.075,-.17),(.075,-.17),(.075,.018),(.052,.048),(-.060,.050),(-.075,.040)],.992,mat='concrete',col='#d6d2c6',bev=.006,vary=.05)
def rail_(k):
    P=[(-.155,.0),(-.150,.022),(-.105,.075),(-.075,.080),(-.045,.030),(0,.012),(.045,.030),(.075,.080),(.105,.075),(.150,.022),(.155,.0)]; n=len(P); q=np.array(P)
    X=np.linspace(-2.02,2.02,2); A=np.array([[x,.62+a,.075+b] for x in X for a,b in q]); d=np.gradient(q,axis=0); N=np.stack([0*d[:,0],-d[:,1],d[:,0]],1); N/=np.linalg.norm(N,axis=1)[:,None]; F=[[i,i+1,n+i+1] for i in range(n-1)]+[[i,n+i+1,n+i] for i in range(n-1)]; F=[f[::-1] for f in F]; f=np.array(F); c=np.cross(A[f[0][1]]-A[f[0][0]],A[f[0][2]]-A[f[0][0]]); F=f if c[2]>0 else f[:,::-1]; uv=A[:,[0,1]]/1.2; k.raw(A,np.tile(N,(2,1)),F,uv,GALV,'metal'); k.raw(A-np.array([0,0,.004]),-np.tile(N,(2,1)),np.asarray(F)[:,::-1],uv,'#9aa1a6','metal')
    for x in (-1,1): k.shape([(-.05,-.075),(.05,-.075),(.05,-.065),(.006,-.065),(.006,.065),(.05,.065),(.05,.075),(-.05,.075),(-.05,.065),(-.006,.065),(-.006,-.065),(-.05,-.065)],1.5,x,.05,-.02,'metal','#a5acb0',.002,rx=PI/2); k.box(.12,.30,.06,x,.47,.035,'wood','#8a7a64'); [k.turn([(.016,0),(.016,.008),(.008,.013)],x+e*.03,.62,.088,'metal','#7f868b',6,rx=PI/2,near=True) for e in (-1,1)]
    k.box(.05,.10,.004,0,.60,.112,'gloss','#e8541a',near=True)
def bench(k):
    for x in (-.72,.72):
        k.tube([V(x,0,.27),V(x,.24,.24),V(x,.42,.22),V(x,.43,-.16),V(x,.55,-.22),V(x,.86,-.31)],.022,'metal',DARK,10); k.tube([V(x,.24,.24),V(x,.10,-.05),V(x,0,-.26)],.020,'metal',DARK,10); k.tube([V(x,.42,.20),V(x,.63,.22),V(x,.66,.16),V(x,.66,-.20)],.016,'metal',DARK,10); [k.turn([(.045,0),(.045,.012),(.022,.02)],x,0,z,'metal',DARK,14) for z in (.27,-.26)]
    for i in range(5): k.box(1.72,.030,.072,0,.435,.20-i*.083,'wood','#b07c4a',.007)
    for i in range(4): k.box(1.72,.072,.028,0,.54+i*.088,-.222-i*.024,'wood','#b07c4a',.007,rx=-.26)
    for x in (-.72,.72): [k.turn([(.010,0),(.007,.006)],x,.4655,.20-i*.083,'metal','#d0d4d6',8,near=True) for i in range(5)]
def bin_(k):
    n=18; k.turn([(.20,.05),(.225,.09),(.225,.78),(.205,.80),(.205,.10)],mat='metal',col='#4b5a50',n=28); 
    for i in range(n): a=i*2*PI/n; k.box(.052,.66,.016,.236*math.sin(a),.10,.236*math.cos(a),'wood','#9a7450',.004,ry=a) if k.lod<2 else None
    k.turn([(.245,.0),(.245,.05),(.22,.055)],mat='metal',col=DARK,n=28); k.turn([(.252,0),(.252,.035)],0,.77,0,'metal',DARK,28); [k.rod(.012,.012,.20,.20*math.sin(a),.80,.20*math.cos(a),'metal',DARK,8) for a in (0,PI/2,PI,3*PI/2)]; k.turn([(.26,0),(.262,.02),(.20,.09),(.06,.13),(0,.135)],0,.99,0,'metal',DARK,28); k.turn([(.19,0),(.10,.02),(0,.03)],0,.70,0,'rubber','#1d1f21',18,near=True)
def table(k):
    for i in range(5): k.box(1.9,.040,.138,0,.72,-.29+i*.145,'wood','#a8794c',.006)
    for z in (-.72,.72): [k.box(1.9,.040,.128,0,.42,z+e*.069,'wood','#a8794c',.006) for e in (-1,1)]
    for x in (-.62,.62):
        k.box(.045,.09,.76,x,.63,0,'wood','#8f6640'); k.box(.045,.09,1.72,x,.33,0,'wood','#8f6640'); [k.bar(V(x+.045,.70,e*.20),V(x+.045,0,e*.70),.045,.10,'wood','#8f6640',(1,0,0)) for e in (-1,1)]; k.bar(V(x,.36,0),V(x*.1,.66,0),.04,.08,'wood','#8f6640')
        [k.turn([(.012,0),(.008,.007)],x,.76,-.29+i*.145,'metal','#9a9ea0',8,near=True) for i in range(5)]
def shelter(k):
    for x in (-1.55,0,1.55): k.box(.07,2.38,.07,x,0,-.62,'metal',DARK,.008); k.box(.12,.02,.14,x,0,-.62,'metal',DARK,.004); k.bar(V(x,2.32,-.66),V(x,2.50,.72),.05,.08,'metal',DARK)
    for x in (-1.55,1.55): k.box(.06,2.42,.06,x,0,.18,'metal',DARK,.008)
    k.box(3.42,.05,1.52,0,2.41,.03,'metal','#5c6368',.01,rx=-.125); k.box(3.46,.11,.05,0,2.46,.78,'metal','#2f6f8f',.008); k.box(3.46,.02,.03,0,2.44,.795,'glow','#f6f2e4',.002)
    for a,b in ((-1.51,-.04),(.04,1.51)): k.quad((a,.28,-.62),(b,.28,-.62),(b,2.12,-.62),(a,2.12,-.62),'glass'); k.box(b-a,.035,.045,(a+b)/2,.25,-.62,'metal',DARK); k.box(b-a,.035,.045,(a+b)/2,2.12,-.62,'metal',DARK)
    for x in (-1.55,1.55): k.quad((x,.28,-.58),(x,.28,.15),(x,2.12,.15),(x,2.12,-.58),'glass'); k.box(.045,.035,.74,x,.25,-.21,'metal',DARK); k.box(.045,.035,.74,x,2.12,-.21,'metal',DARK)
    for i in range(3): k.box(2.2,.028,.105,-.35,.45,-.42+i*.118,'wood','#b07c4a',.006)
    for x in (-1.2,.5): k.tube([V(x,.44,-.14),V(x,.40,-.40),V(x,.40,-.60)],.02,'metal',DARK,8); k.tube([V(x,.42,-.35),V(x,0,-.35)],.022,'metal',DARK,8)
    k.box(.62,.92,.05,1.02,1.0,-.585,'metal','#e9ebe8',.006); k.plate('TIMETABLE',.54,.085,1.02,1.84,-.557); [k.box(.50,.008,.002,1.02,1.08+i*.047,-.558,'rubber','#6a7076',0,near=True) for i in range(14)]
    k.box(3.5,.10,1.9,0,-.09,.05,'paving','#c9c4b8',.01,cut=.8)
def pole(k,arms=2,pot=True,L=9.2):
    k.tube([V(0,-.7,0),V(0,3,0),V(.01,L*.7,0),V(0,L,0)],[.165,.150,.125,.105],'wood','#7a6550',14); k.turn([(.107,0),(.06,.03),(0,.035)],0,L-.005,0,'metal','#6f7478',12,near=True)
    for i in range(arms):
        y=L-.55-i*.75; k.box(2.35,.115,.095,0,y,.15,'wood','#86705a',.008); [k.bar(V(e*.70,y+.01,.20),V(e*.10,y-.52,.12),.035,.008,'metal','#8b9196') for e in (-1,1)]
        for x in (-1.05,-.42,.42,1.05): k.rod(.011,.011,.10,x,y+.115,.15,'metal','#6f7478',8,near=True); k.turn([(.030,0),(.046,.012),(.050,.035),(.030,.045),(.030,.055),(.044,.065),(.044,.085),(.022,.105),(.026,.125),(0,.135)],x,y+.17,.15,'gloss','#9fc7bb' if i else '#6b4436',14)
    if pot:
        k.turn([(.20,0),(.215,.02),(.215,.72),(.225,.73),(.225,.77),(.12,.82),(0,.83)],0,L-3.3,.42,'metal','#8f979b',24); [k.box(.02,.55,.05,.225*math.sin(a),L-3.22,.42+.225*math.cos(a),'metal','#838b90',near=True) for a in np.linspace(0,2*PI,17)[:-1]]; [k.box(.30,.05,.30,0,L-3.3+q,.24,'metal','#6f7579') for q in (.12,.58)]
        for x in (-.10,.10): k.turn([(.03,0),(.045,.02),(.03,.04),(.045,.06),(.03,.08),(.02,.13)],x,L-2.48,.42,'gloss','#7d5444',12); k.tube([V(x,L-2.36,.42),V(x*3,L-1.9,.35),V(x*4,L-.45-.75*(arms-1),.15)],.006,'rubber','#1d1d1f',5,near=True)
    [k.tube([V(e*.17,1.9+i*.42+(.21 if e>0 else 0),0),V(e*.30,1.9+i*.42+(.21 if e>0 else 0),0),V(e*.30,1.95+i*.42+(.21 if e>0 else 0),0)],.009,'metal','#7a8084',6,near=True) for i in range(9) for e in (-1,1)]; k.box(.10,.14,.004,0,1.75,.150,'metal','#d9c43a',.001,near=True)
def fence2(k,style='rail'):
    """two metres of fence; the post stands at the start"""
    if style=='rail': k.box(.13,1.32,.11,-1,-.16,0,'wood','#8f7a60',.012); k.box(.14,.02,.12,-1,1.155,0,'wood','#8f7a60',.006,near=True); [k.box(2.02,.105,.045,0,.30+i*.36,.075,'wood','#9a856a',.007,rz=.012*(-1)**i,vary=.08) for i in range(3)]
    if style=='split': k.tube([V(-1,-.2,0),V(-1.02,.5,.01),V(-1,1.16,0)],[.085,.080,.070],'wood','#80694e',8); [k.tube([V(-1.12,.38+i*.42,.02),V(-.3,.41+i*.42+.02*i,.035),V(.4,.37+i*.42,.01),V(1.1,.40+i*.42,.03)],[.045,.055,.052,.042],'wood','#8a7358',6) for i in range(2)]
    if style=='picket':
        k.box(.10,1.14,.10,-1,-.1,0,'paint','#f1eee4',.008); k.turn([(.055,0),(.05,.02),(.03,.035),(.045,.06),(.03,.095),(0,.11)],-1,1.04,0,'paint','#f1eee4',12); [k.box(1.92,.075,.035,0,y,-.03,'paint','#f1eee4') for y in (.22,.72)]
        for i in range(13): k.shape([(-.036,0),(.036,0),(.036,.88),(0,.955),(-.036,.88)],.020,-.86+i*.150,.06,.0,'paint','#f1eee4',.003)
def crate(k,s=.62,label=None):
    n=5; w=s/n
    for ax in range(3):
        for g in (-1,1):
            with k.at(0,s/2,0,*((0,PI/2*(1-g),0) if ax==0 else (PI/2 if g>0 else -PI/2,PI/2,0) if ax==1 else (g*PI/2,0,0))):
                [k.box(w-.006,s-.02,.016,-s/2+(i+.5)*w,-s/2+.01,s/2-.030,'wood','#b08d5e',.003,vary=.09) for i in range(n)]
                if ax!=2 or True: [k.box(s-.0,.075,.020,0,q,s/2-.016,'wood','#a07d50',.004) for q in (-s/2,s/2-.075)]; k.bar(V(-s/2+.05,-s/2+.08,s/2-.012),V(s/2-.05,s/2-.08,s/2-.012),.020,.07,'wood','#a07d50',(0,0,1)) if ax<2 else None
                [k.turn([(.006,0),(.004,.003)],x*(s/2-.04),y*(s/2-.037),s/2-.006,'metal','#5a5e62',6,rx=PI/2,near=True) for x in (-1,0,1) for y in (-1,1)]
def barrel(k,steel=False,col='#8a5f3a'):
    if steel: k.turn([(.285,0),(.292,.01),(.290,.02),(.286,.28),(.296,.295),(.286,.31),(.286,.57),(.296,.585),(.286,.60),(.290,.86),(.294,.875),(.286,.885)],mat='rust',col='#ffffff' if col is None else col,n=36); k.turn([(.27,0),(.27,-.012),(0,-.012)][::-1],0,.885,0,'rust',col,28); k.turn([(.03,0),(.03,.012),(.022,.016)],.16,.873,0,'metal','#8b8f92',12,near=True); return
    h=.92; n=20; t=np.linspace(0,1,7); R=.27+.075*np.sin(t*PI)
    for i in range(n if k.lod<1 else 1):
        if k.lod: k.turn(list(zip(R,t*h)),mat='wood',col=col,n=14); break
        a=i*2*PI/n; w=2*PI/n; c=k.tint(col,.09); aa=np.array([a+.006,a+w/2,a+w-.006]); P=np.array([[r*math.sin(q),y*h,r*math.cos(q)] for r,y in zip(R,t) for q in aa]); N=np.array([[math.sin(q),0,math.cos(q)] for y in t for q in aa]); F=[]; [F.extend([[j*3+e,j*3+e+1,j*3+e+4],[j*3+e,j*3+e+4,j*3+e+3]]) for j in range(6) for e in (0,1)]; o=k.r.random(2)*5; k.raw(P,N,F,np.array([[y*h/1.6+o[0],e*.05/1.6+o[1]] for y in t for e in range(3)]),c,'wood')
    for y in (.07,.24,.68,.85): r=.27+.075*math.sin(y*PI); k.turn([(r+.004,0),(r+.008,.004),(r+.008,.042),(r+.003,.046)],0,y*h-.02,0,'metal','#54585b',30,cap=False)
    k.turn([(0,h-.03),(.262,h-.03)],mat='wood',col='#7d5a3a',n=24,cap=False); k.turn([(.262,h-.03),(.270,h)],mat='wood',col=col,n=24,cap=False)
def flat_things():
    def manhole(k): k.turn([(.36,0),(.355,.012),(.30,.012),(.298,.006),(.290,.006),(.288,.014),(0,.014)],mat='metal',col='#6a6d6f',n=40); [k.box(.03,.006,.075,x*.075,.013,z*.10+(.05 if x%2 else 0),'metal','#7a7d7f',.002,ry=.785 if (x+z)%2 else -.785,near=True) for x in range(-3,4) for z in range(-2,3) if math.hypot(x*.075,z*.10+(.05 if x%2 else 0))<.25]
    def drain(k): [k.box(.62,.016,.03,0,0,z,'metal','#5c6063') for z in (-.20,.20)]; [k.box(.03,.016,.40,x,0,0,'metal','#5c6063') for x in (-.30,.30)]; [k.box(.016,.012,.38,-.26+i*.04,.002,0,'metal','#63676a',.002) for i in range(14)]; k.quad((-.29,-.004,-.19),(.29,-.004,-.19),(.29,-.004,.19),(-.29,-.004,.19),'dark',n=(0,1,0))
    model('manhole',manhole,(0,1),1,False); model('drain',drain,(0,1),1,False)
def stop(k): k.shape([(-.09,0),(.09,0),(.075,.085),(.045,.10),(-.045,.10),(-.075,.085)],1.75,mat='concrete',col='#d8d4c8',bev=.008,ry=PI/2); [k.turn([(.016,0),(.012,.004)],x,.099,0,'metal','#777c80',10,near=True) for x in (-.62,.62)]; [k.box(.16,.05,.002,x,.03,.0845,'paint','#e0b020',0,rx=-.17,near=True) for x in (-.5,0,.5)]
def planter(k):
    for z in (-1,1): [k.box(1.62,.13,.045,0,.03+i*.138,z*.34,'wood','#8f6f4e',.006) for i in range(4)]
    for x in (-1,1): [k.box(.045,.13,.64,x*.80,.03+i*.138,0,'wood','#8f6f4e',.006) for i in range(4)]; [k.box(.07,.60,.07,x*.76,0,z*.30,'wood','#7d5f42',.006) for z in (-1,1)]
    k.quad((-.78,.52,-.32),(.78,.52,-.32),(.78,.52,.32),(-.78,.52,.32),'soil','#b0a090',n=(0,1,0))
def parkingsign(k): k.rod(.03,.03,2.5,0,-.1,0,'metal',GALV,14); k.shape([(-.24,-.30),(.24,-.30),(.27,-.27),(.27,.27),(.24,.30),(-.24,.30),(-.27,.27),(-.27,-.27)],.010,0,2.05,.040,'gloss','#1d5aa8',.003,vary=0); k.plate('P',.46,.36,0,2.08,.0465); k.box(.52,.14,.010,0,1.60,.040,'gloss','#f2f2ee',.003); k.plate('FREE PARKING',.48,.085,0,1.67,.0465); [k.turn([(.036,0),(.036,.028)],0,y,0,'metal','#8f959a',14,near=True) for y in (1.88,2.24)]
def hydrant(k):
    k.turn([(.15,0),(.15,.03),(.10,.04),(.095,.08),(.092,.46),(.115,.47),(.115,.50),(.10,.515),(.095,.56),(.06,.62),(.028,.635),(.028,.67),(0,.675)],mat='gloss',col='#b8261d',n=28); [k.turn([(.055,0),(.055,.05),(.045,.055),(.045,.075),(.02,.08),(.02,.10)],0,.40,0,'gloss','#c9c3b4',16,rz=-e*PI/2) for e in (-1,1)]; k.turn([(.070,0),(.070,.06),(.058,.065),(.058,.085),(.022,.09),(.022,.112)],0,.34,.075,'gloss','#c9c3b4',18,rx=PI/2); bolts(k,.128,6,.03,.012); bolts(k,.107,8,.50,.009)
def boardmap(k):
    for x in (-.80,.80): k.box(.10,2.05,.10,x,-.1,0,'wood','#7d6248',.01)
    k.box(1.72,1.05,.05,0,.78,0,'wood','#8f7355',.008); k.box(1.56,.90,.012,0,.855,.028,'paint','#e8e2cf',.004); k.plate('LAKE  PARK',1.40,.20,0,1.62,.036); [k.shingles(2.0,.42,0,2.05 if False else 1.98,g*.0,.55,ry=0 if g>0 else PI,col='#6d5a46') if False else None for g in (1,)]; k.box(2.05,.03,.36,0,1.98,.12,'wood','#6d5a46',.006,rx=.5); k.box(2.05,.03,.36,0,1.98,-.12,'wood','#6d5a46',.006,rx=-.5)
    import random; t=np.linspace(0,2*PI,60); a=np.stack([.40*np.cos(t)+.06*np.cos(3*t),1.18+.20*np.sin(t)+.03*np.sin(2*t),0*t+.0362],1); k.raw(np.r_[a,[[0,1.18,.0362]]],np.tile(V(0,0,1),(61,1)),[[60,i,(i+1)%60] for i in range(60)],a[:,:2].tolist()+[[0,0]],'#6fa3b8','rubber'); k.tube(np.stack([.58*np.cos(t)+.05*np.sin(4*t),1.17+.265*np.sin(t),0*t+.037],1),.007,'rubber','#8a4a30',4)
def all_():
    model('lamp',lamp,(0,1),1); model('cone',cone,(0,1),1); model('post',post,(0,1),1); model('bendR',lambda k:bend(k,1),(0,1),1); model('bendL',lambda k:bend(k,-1),(0,1),1); model('kerb',kerb,(0,1),1,False); model('barrier',rail_,(0,1),1); model('bench',bench,(0,1),1); model('bin',bin_,(0,1),1); model('table',table,(0,1),1); model('shelter',shelter,(0,1),1); model('pole',pole,(0,1),1); model('pole1',lambda k:pole(k,1,False,8.4),(0,1),2); flat_things(); model('stop',stop,(0,1),1); model('planter',planter,(0,1),1); model('parking',parkingsign,(0,1),1); model('hydrant',hydrant,(0,1),1); model('lakemap',boardmap,(0,1),1)
    for s in ('rail','split','picket'): model('fence_'+s,lambda k,s=s:fence2(k,s),(0,1),3)
    model('crate',crate,(0,1),1); model('crate2',lambda k:crate(k,.46),(0,1),2); model('barrel',barrel,(0,1),1); model('drum',lambda k:barrel(k,True,'#a87858'),(0,1),1); model('drumblue',lambda k:barrel(k,True,'#7fa0c0'),(0,1),2)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0])
