"""The barber shop beside the first road: outside, inside, the door, the turning pole and the chairs. src/venue/lot.js has the same numbers. x right, y up, z towards the road; the front wall ends at z=0."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from homein import *; import homein,homekit
H=4.6; D=7.6; F0=.15; T1=3.1; TOP_=4.3; IX=H-.2; IB=-D+.2; IF=-.2; GREEN='#16382f'; CREAM='#ece4d0'; REDL='#8e1b1f'; CHROME='#d9dde0'; DARK='#1c1a19'
WL=(-4.05,-.98); WR=(.98,4.05); WY=(.62,2.52)      # the shop windows
def outside(k):
    b='brickred'; c='#8a4a3c'
    k.wall(2*H,TOP_,0,0,-D,b,c,[(-2.9,-2.0,.15,2.2)],step=.6,ry=PI); [k.wall(D,TOP_,g*H,0,-D/2,b,c,[(-1.6,-.6,1.5,2.5)] if g>0 else [(.6,1.6,1.5,2.5)],step=.6,ry=g*PI/2,deep=.12) for g in (-1,1)]
    # the shopfront: painted wood between brick corners
    [pillar(k,.36,3.0,.24,g*(H-.18),0,-.12,b,c,sides='flr') for g in (-1,1)]; k.wall(2*H,.95,0,3.35,0,b,c,step=.6)
    for a,e in (WL,WR):
        m=(a+e)/2; w=e-a; k.box(w+.14,.52,.20,m,.10,-.12,'paint',GREEN,.006,cut=.6); n=4
        for i in range(n): x=a+(i+.5)*w/n; k.box(w/n-.16,.30,.02,x,.20,-.015,'paint','#1d4a3e',.008)
        k.box(w+.18,.05,.30,m,WY[0]-.03,-.08,'paint',CREAM,.008,cut=.6); k.box(w+.16,.07,.12,m,WY[1],-.10,'paint',GREEN,.006,cut=.6); [k.box(.08,WY[1]-WY[0],.12,x,WY[0],-.10,'paint',GREEN,.006,cut=.7) for x in (a+.01,e-.01)]
        k.quad((a,WY[0],-.10),(e,WY[0],-.10),(e,WY[1],-.10),(a,WY[1],-.10),'glass','#ffffff',n=(0,0,1)); k.box(w,.05,.06,m,2.02,-.10,'paint',GREEN,.004,cut=.7); [k.box(.035,.46,.05,a+w*i/4,2.06,-.10,'paint',GREEN,.004) for i in (1,2,3)]
    [k.box(.12,2.45,.22,g*.58,.10,-.11,'paint',GREEN,.006,cut=.6) for g in (-1,1)]; [k.box(.30,2.45,.16,g*.80,.10,-.12,'paint',GREEN,.006,cut=.6) for g in (-1,1)]; k.box(1.10,.09,.20,0,2.30,-.11,'paint',GREEN,.006); k.quad((-.52,2.39,-.10),(.52,2.39,-.10),(.52,2.55,-.10),(-.52,2.55,-.10),'glass',n=(0,0,1)); k.box(2*H-.70,.10,.22,0,2.55,-.11,'paint',GREEN,.006,cut=.6); k.box(1.04,.03,.24,0,.12,-.10,'metal','#8d8f90',.004)
    # the board above, a cornice and the edge of the roof
    k.box(2*H-.36,.66,.10,0,2.66,.02,'paint',GREEN,.010,cut=.5); [k.box(2*H-.30,.045,.05,0,y,.08,'paint','#c79a3c',.010,cut=.5) for y in (2.67,3.27)]; k.box(2*H-.1,.09,.20,0,3.32,.04,'paint',CREAM,.012,cut=.6)
    for i in range(18): k.box(.10,.12,.10,-H+.32+i*(2*H-.64)/17,3.98,.05,'paint',CREAM,.010,mid=True)
    k.box(2*H+.16,.12,.28,0,4.10,.02,'paint',CREAM,.016,cut=.6); k.box(2*H+.24,.06,.36,0,4.22,.03,'paint',CREAM,.012,cut=.6); [k.box(.10,.10,D,g*(H-.03),TOP_-.02,-D/2,'concrete','#b9b4a8',.01,cut=.8) for g in (-1,1)]; k.box(2*H,.10,.12,0,TOP_-.02,-D+.05,'concrete','#b9b4a8',.01,cut=.8)
    flat(k,-H,H,-D,0,TOP_-.35,'plain','#3a3a3a',step=1.2); [k.quad((g*(H-.08),TOP_-.35,0),(g*(H-.08),TOP_-.35,-D),(g*(H-.08),TOP_,-D),(g*(H-.08),TOP_,0),'plain','#6b655c',n=(-g,0,0)) for g in (-1,1)]; k.box(1.1,.62,.9,1.9,TOP_-.35,-4.9,'metal','#b4b8b8',.02); k.turn([(.34,0),(.34,.05),(.05,.06)],1.9,TOP_+.27,-4.9,'metal','#70767a',20); k.rod(.10,.10,.8,-2.6,TOP_-.35,-5.8,'metal','#8d8f90',14)
    # the awning in red, white and blue
    n=32; w=2*H-.5; e=w/n
    for i in range(n):
        x=-w/2+i*e; c_=['#a81f26','#f1ede2','#27437c','#f1ede2'][i%4]; P=[(x,2.62,.08),(x+e,2.62,.08),(x+e,2.28,.92),(x,2.28,.92)]; k.quad(*P,'cloth',c_,n=(0,1,.4)); k.quad(*[(a,b-.006,c) for a,b,c in P],'cloth',c_,n=(0,-1,-.4)); t=np.linspace(0,1,5); L=[(x+e*q,2.28-.13-.05*math.sin(PI*q),.925) for q in t]
        for a,b_ in zip(L,L[1:]): [k.quad((a[0],2.28,.922+.003*g),(b_[0],2.28,.922+.003*g),(b_[0],b_[1],.922+.003*g),(a[0],a[1],.922+.003*g),'cloth',c_,n=(0,0,g)) for g in (1,-1)]
    [k.tube([V(g*(w/2-.02),2.60,.06),V(g*(w/2-.02),2.27,.91)],.014,'metal','#d8d8d4',7) for g in (-1,1)]; k.tube([V(-w/2,2.27,.915),V(w/2,2.27,.915)],.014,'metal','#d8d8d4',7)
    # lamps with bent necks over the board
    for x in (-3.1,-1.05,1.05,3.1): k.tube([V(x,3.52,.0),V(x,3.62,.22),V(x,3.62,.44),V(x,3.50,.52)],.016,'metal',DARK,8); k.turn([(.16,-.03),(.15,-.02),(.05,.06),(.03,.10)],x,3.42,.54,'gloss',GREEN,18,cap=False,rx=-.35); k.turn([(.0,-.02),(.05,.0),(.05,.05)],x,3.40,.53,'glow','#ffe6b8',12,cap=False,vary=0); lamp(k,x,3.34,.50,16.,.05)
    lamp(k,-2.4,2.2,.5,5.,.1); lamp(k,2.4,2.2,.5,5.,.1)
    # the pole's housing beside the door, a bench, a tub with a bush, the number
    x=-.80; z=.10
    for y in (1.02,2.04): k.turn([(.085,0),(.095,.02),(.095,.09),(.06,.12)] if y>1.5 else [(.06,-.10),(.095,-.07),(.095,.02),(.085,.04)],x,y,z,'metal',CHROME,22); k.box(.07,.05,.14,x,y+(.03 if y>1.5 else -.05),z-.09,'metal',CHROME,.006)
    k.turn([(.075,0),(.09,.05),(.07,.12),(0,.155)],x,2.16,z,'glow','#fff6e2',18,cap=False,vary=0); k.turn([(.079,1.05),(.079,2.05)],x,0,z,'glass','#ffffff',22,cap=False); lamp(k,x,2.24,z+.14,7.,.05)
    with k.at(3.0,.10,.62): block(k,1.5,.5,.8); [k.box(1.5,.035,.10,0,.42,-.14+i*.125,'wood','#8a5a34',.006,cut=.7) for i in range(4)]; [k.box(1.5,.09,.03,0,.56+i*.14,-.20-.02*i,'wood','#8a5a34',.006,cut=.7) for i in range(2)]; [(k.box(.05,.42,.42,g*.62,0,.02,'metal',DARK,.006),k.box(.05,.42,.04,g*.62,.40,-.20,'metal',DARK,.006,rx=-.10)) for g in (-1,1)]
    k.turn([(.22,0),(.24,.05),(.27,.40),(.29,.42),(.29,.46),(.25,.46),(.24,.40),(0,.40)],1.15,.10,.50,'plaster','#3f4346',22,cap=False); plant(k,1.15,.30,.50,1.05,'#3f4346')
    # paving
    flat(k,-H,H,0,1.6,.10,'paving','#b5afa3',step=.6); flat(k,-1.5,1.5,1.6,5.6,.10,'paving','#b5afa3',step=.7); k.box(1.3,.05,.55,0,.10,.30,'rubber','#23211f',.004)
def inside(k):
    dz=[(-.55,.55,F0,2.42)]; holes=[(*WL,*WY),(*WR,*WY)]+dz; low='#1d4a3e'; w='#d8cfb6'
    face(k,'-z',IF,-IX,IX,F0,T1,holes,w); [casing(k,'-z',IF,h,.10,h[2]>.3,'#ece4d0') for h in holes]
    face(k,'+x',-IX,IB,IF,F0,T1,(),w); face(k,'-x',IX,IB,IF,F0,T1,[(-3.2,-2.2,1.5,2.5)],w,low); casing(k,'-x',IX,(-3.2,-2.2,1.5,2.5),.10); face(k,'+z',IB,-IX,IX,F0,T1,(),w,low); k.quad((IX+.1,1.5,-3.2),(IX+.1,1.5,-2.2),(IX+.1,2.5,-2.2),(IX+.1,2.5,-3.2),'glass',n=(-1,0,0))
    tiles(k,-IX,IX,IB,IF,F0,('#e8e4da','#23262a'),.40); flat(k,-IX,IX,IB,IF,T1,'plaster','#efe9db',False,.36)
    if k.lod==0:      # a pressed tin ceiling
        for i in range(12):
            for j in range(9): k.box(.56,.012,.62,-IX+.42+i*.725,T1-.014,IB+.42+j*.79,'plaster','#f1ecdf',.005); k.box(.20,.010,.22,-IX+.42+i*.725,T1-.022,IB+.42+j*.79,'plaster','#f4efe4',.004)
    # white tiles behind the stations, a shelf of marble, cabinets; the mirrors are drawn by the app: they really reflect
    for z in STATIONS:
        with k.at(-IX,F0,z,PI/2):
            k.box(1.62,2.62,.03,0,0,.012,'paint',WALNUT,.004,cut=.5); [k.box(.09,2.35,.09,g*.80,0,.05,'wood',WALNUT,.012,cut=.6) for g in (-1,1)]; k.box(1.86,.12,.16,0,2.35,.08,'wood',WALNUT,.016,cut=.6); k.box(1.94,.05,.20,0,2.47,.10,'wood',WALNUT,.012); k.box(1.30,.05,.03,0,.95,.035,'wood',WALNUT,.008); [k.box(.04,1.36,.03,g*.655,.97,.035,'wood',WALNUT,.008,cut=.6) for g in (-1,1)]
            k.box(1.70,.045,.46,0,.84,.25,'gloss','#e9e6df',.010,cut=.4); block(k,1.70,.46,.89,0,0,.25); k.box(1.60,.34,.40,0,.50,.23,'wood',WALNUT,.008,cut=.6); [k.box(.48,.26,.018,i*.52,.54,.436,'wood','#6b4127',.008) for i in (-1,0,1)]; [k.turn([(.008,0),(.008,.014),(.016,.022),(0,.032)],i*.52,.67,.445,'metal',BRASS,10,rx=PI/2,near=True) for i in (-1,0,1)]
            for g in (-1,1):      # round lamps beside the mirror
                for y in (1.35,1.70,2.05): k.turn([(.030,0),(.030,.03)],g*.735,y,.055,'metal',BRASS,12,rx=PI/2); k.turn([(.02,.028),(.036,.035),(.048,.065),(.043,.088),(.028,.108),(0,.115)],g*.735,y,.055,'glow','#ffe2b0',18,rx=PI/2,cap=False,vary=0)
                lamp(k,g*.70,1.70,.30,17.,.10)
            r=np.random.default_rng(int(-z*10))      # bottles, combs in a blue glass, clippers, a brush, a towel
            for i in range(6): x=-.72+i*.085; h=.13+.07*r.random(); c=['#2f6f8f','#b8862f','#7a2a26','#e6e0d0','#3a6a44','#1f1f22'][i]; k.turn([(.026,0),(.028,.01),(.028,h*.68),(.012,h*.80),(.012,h*.9)],x,.885,.13+.03*(i%2),'gloss',c,14); k.rod(.014,.014,.03,x,.885+h*.9,.13+.03*(i%2),'gloss',['#e8e4da','#1c1c1e'][i%2],10)
            k.turn([(.045,0),(.045,.17),(.041,.17),(.041,.01),(0,.01)],.62,.885,.14,'glass','#ffffff',18,cap=False); k.rod(.040,.040,.13,.62,.895,.14,'gloss','#2a7fb8',18); [k.box(.022,.19,.004,.605+i*.012,.90,.14+.012*i,'gloss',c,.001,rz=.12*(i-1)) for i,c in enumerate(('#16181a','#d8d4c8','#16181a'))]; k.rod(.047,.047,.02,.62,1.05,.14,'metal',CHROME,18,near=True)
            with k.at(.30,.885,.26,.5): k.box(.045,.035,.15,0,.0,0,'gloss','#17181a',.012); k.box(.042,.028,.03,0,.004,.085,'metal',CHROME,.004); k.tube([V(0,.02,-.07),V(.05,.01,-.14),V(.16,.006,-.12),V(.22,.006,-.02)],.004,'rubber','#111111',5,near=True)
            with k.at(.02,.885,.30,-.4): k.box(.19,.006,.012,0,.002,0,'metal',CHROME,.001,ry=.09); k.box(.19,.006,.012,0,.006,0,'metal',CHROME,.001,ry=-.09); [k.tube([V(.10+.022*math.cos(a),.006,.018*g+.018*math.sin(a)) for a in np.linspace(0,2*PI,13)],.004,'metal',CHROME,6,near=True) for g in (-1,1)]
            k.box(.26,.05,.18,-.12,.885,.17,'cloth',CREAM,.02); k.box(.25,.04,.17,-.12,.935,.17,'cloth','#a81f26',.016)
    # between them: framed prints, the license
    [painting(k,-IX+.02,1.75,z,.42,.52,PI/2,i%3) for i,z in enumerate((-2.80,-4.78))]
    for z in STATIONS:
        with k.at(-2.75,F0,z): block(k,.62,.62,1.1)
    # the wash basins at the back
    for x in (-1.85,-.55):
        with k.at(x,F0,IB+.02): k.box(.98,.92,.50,0,0,.25,'paint','#1d4a3e',.010,cut=.5); block(k,.98,.55,.95,0,0,.26); sheet_basin(k); k.tube([V(0,.95,.12),V(0,1.22,.12),V(0,1.30,.20),V(0,1.27,.30)],.014,'metal',CHROME,9); [k.rod(.022,.018,.05,g*.11,.95,.12,'metal',CHROME,10) for g in (-1,1)]
        with k.at(x,F0,IB+1.12,PI): block(k,.55,.62,.9); k.box(.10,.38,.10,0,0,0,'metal','#8d9194',.01); k.box(.56,.12,.54,0,.38,.02,'gloss',REDL,.045); k.box(.52,.58,.11,0,.48,-.27,'gloss',REDL,.045,rx=-.32); [k.box(.07,.05,.42,g*.30,.62,0,'gloss',DARK,.02) for g in (-1,1)]; [k.box(.04,.24,.05,g*.30,.40,.0,'metal',CHROME,.006) for g in (-1,1)]
    k.box(2.7,.035,.26,-1.2,F0+1.62,IB+.14,'wood',WALNUT,.008,cut=.6); [k.box(.03,.14,.20,-1.2+g*1.2,F0+1.49,IB+.11,'wood',WALNUT,.006) for g in (-1,1)]
    for i in range(16): h=.14+.08*k.r.random(); c=['#e6e0d0','#2f6f8f','#1f1f22','#b8862f','#7a2a26'][i%5]; k.turn([(.034,0),(.036,.012),(.036,h*.72),(.015,h*.85),(.015,h)],-2.45+i*.095,F0+1.655,IB+.13,'gloss',c,14)
    for i in range(3): [k.rod(.055,.055,.22,-.72+i*.13+(.065 if j else 0),F0+1.71+j*.10,IB+.02,'cloth',(CREAM,'#a81f26','#8aa4ae')[(i+j)%3],14,rx=PI/2) for j in range(2 if i<2 else 1)]
    # a door that leads to the back room, a clock, a coat stand
    with k.at(1.35,F0,IB): k.box(1.10,2.24,.05,0,0,.02,'paint',CREAM,.010,cut=.6); k.box(.90,2.10,.05,0,0,.045,'wood','#5a3520',.006,cut=.6); [k.box(.32,h,.02,g*.20,y,.072,'wood','#6b4127',.012) for g in (-1,1) for y,h in ((.18,.75),(1.08,.85))]; k.turn([(.012,0),(.012,.04),(.030,.055),(.026,.08),(0,.085)],.38,1.02,.07,'metal',BRASS,14,rx=PI/2)
    with k.at(0,2.62,IB+.02): k.turn([(.24,0),(.25,.03),(.225,.045),(.215,.03),(0,.03)],0,0,0,'metal',BRASS,30,rx=PI/2,cap=False); k.turn([(.214,.031),(0,.031)],0,0,0,'gloss','#f4f0e4',30,rx=PI/2,cap=False,vary=0); [k.box(.012,.035 if i%3 else .05,.004,.185*math.sin(i*PI/6),.185*math.cos(i*PI/6)-(.0175 if i%3 else .025),.034,'plain','#1a1816',.0,rz=-i*PI/6) for i in range(12)]; k.bar(V(0,0,.038),V(.09,.06,.038),.012,.003,'plain','#1a1816'); k.bar(V(0,0,.041),V(-.05,.145,.041),.009,.003,'plain','#1a1816')
    k.rod(.22,.20,.03,3.95,F0,-.62,'wood',WALNUT,20); k.rod(.022,.018,1.75,3.95,F0+.03,-.62,'wood',WALNUT,12); [k.tube([V(3.95,F0+1.62,-.62),V(3.95+.13*math.cos(a),F0+1.66,-.62+.13*math.sin(a)),V(3.95+.19*math.cos(a),F0+1.76,-.62+.19*math.sin(a))],.011,'wood',WALNUT,7) for a in np.arange(5)*2*PI/5]; block(k,.36,.36,1.8,3.95,F0,-.62)
    # waiting: chairs in a row, a low table with magazines, posters, a gum machine
    for i in range(4): waiting(k,IX-.38,F0,-3.55-i*.78,-PI/2)
    table(k,2.75,F0,-4.7,PI/2,1.10,.50,.42,WALNUT,t=.05)
    for i,c in enumerate(('#a81f26','#27437c','#d8b04a','#3a6a44','#e6e0d0')): k.box(.21,.006,.28,2.75+.12*(i%2-.5),F0+.42+.006*i,-5.02+i*.15,'gloss',c,.001,ry=.5*(i%3-1)+.1)
    [painting(k,IX-.02,1.72,z,.55,.70,-PI/2,i%3,'#1c1a19') for i,z in enumerate((-3.95,-4.75,-5.55))]
    # the counter with the register by the door
    with k.at(2.55,F0,-1.55,PI):
        block(k,1.70,.60,1.05); k.box(1.66,.98,.52,0,0,0,'wood',WALNUT,.010,cut=.45); [k.box(.46,.70,.02,i*.53,.14,.262,'wood','#6b4127',.012) for i in (-1,0,1)]; k.box(1.78,.05,.64,0,.98,0,'gloss','#26282a',.012,cut=.45); k.box(.34,.09,.30,-.45,1.03,-.04,'metal','#2a2c2e',.012); k.box(.30,.17,.05,-.45,1.10,-.10,'gloss','#17191b',.01,rx=-.35); [k.box(.035,.014,.03,-.55+i*.05,1.117,.03+j*.04,'gloss','#d8d4c8',.004,near=True) for i in range(5) for j in range(2)]; k.turn([(.08,0),(.085,.02),(.02,.05),(.02,.07),(0,.07)],.35,1.03,.10,'metal',BRASS,20); k.box(.20,.01,.27,.05,1.03,.05,'gloss','#f1ede2',.001,ry=.2)
        for i in range(7): k.rod(.012,.012,.10,.62+.03*math.cos(i*.9),1.04,-.05+.03*math.sin(i*.9),'gloss',('#a81f26','#f1ede2','#27437c')[i%3],8,rz=.2*math.cos(i*.9),rx=.2*math.sin(i*.9),near=True)
        k.turn([(.05,0),(.06,.10),(.055,.10),(.045,.01),(0,.01)],.62,1.03,-.05,'glass','#ffffff',16,cap=False)
    # round lamps from the ceiling and a fan
    for x,z in ((-1.9,-1.75),(-1.9,-3.8),(-1.9,-5.85),(1.7,-2.4),(1.7,-5.3)): k.rod(.06,.06,.03,x,T1-.03,z,'metal',BRASS,16); k.rod(.009,.009,.40,x,T1-.43,z,'metal',BRASS,7); k.turn([(0,-.17),(.045,-.165),(.09,-.145),(.13,-.105),(.15,-.05),(.15,.0),(.13,.045),(.09,.08),(.04,.10)],x,T1-.48,z,'glow','#fff0d2',30,cap=False,vary=0); lamp(k,x,T1-.78,z,62.,.12)
    plant(k,-4.05,F0,-.62,1.1); plant(k,IX-.35,F0,-6.95,1.1)
    k.box(.30,.62,.28,.35,F0,IB+.20,'metal','#b4b8b8',.02); block(k,.32,.3,.64,.35,F0,IB+.20)
    for i,c in enumerate(k.c):
        if c[0]=='paint': k.c[i]=('plain',*c[1:])
def sheet_basin(k): a=np.linspace(0,2*PI,25); out=lambda s,h:np.stack([.40*s*np.sign(np.cos(a))*abs(np.cos(a))**.6,0*a+h,.27+.19*s*np.sign(np.sin(a))*abs(np.sin(a))**.6],1); k.box(1.02,.04,.58,0,.915,.27,'gloss','#17191b',.012); sheet(k,np.stack([out(1.06,.958),out(1.,.962),out(.93,.935),out(.7,.86),out(.05,.84)]),'gloss','#22262a',1.,0,face=(0,1,0))
def waiting(k,x,y,z,ry):
    with k.at(x,y,z,ry): block(k,.62,.60,.84); [k.tube([V(g*.29,.0,.24),V(g*.29,.60,.24),V(g*.29,.62,.20),V(g*.29,.62,-.20),V(g*.29,.58,-.25),V(g*.29,0,-.27)],.014,'metal',CHROME,8) for g in (-1,1)]; k.box(.54,.10,.50,0,.36,.0,'gloss',REDL,.035); k.box(.54,.44,.09,0,.46,-.23,'gloss',REDL,.035,rx=-.16); [k.box(.05,.03,.36,g*.29,.625,0,'wood',WALNUT,.012) for g in (-1,1)]
STATIONS=(-1.80,-3.78,-5.76); homein.STATIONS=STATIONS
def door(k):
    """hangs at x=0, reaches to x=.98; z=0 is its middle"""
    w=.98; h=2.13; [k.box(.12,h,.045,x,0,0,'paint',GREEN,.006,cut=.6) for x in (.06,w-.06)]; k.box(w-.24,.30,.045,w/2,0,0,'paint',GREEN,.006); [k.box(w-.24,.12,.045,w/2,y,0,'paint',GREEN,.006) for y in (h-.12,)]; k.quad((.12,.30,0),(w-.12,.30,0),(w-.12,h-.12,0),(.12,h-.12,0),'glass',n=(0,0,1))
    for g in (-1,1): k.tube([V(w-.08,.95,.028*g),V(w-.08,.97,.075*g),V(w-.08,1.35,.075*g),V(w-.08,1.37,.028*g)],.012,'metal',BRASS,8); k.box(w-.26,.20,.004,w/2,.05,.025*g,'metal',BRASS,.002)
def pole(k):
    n=36 if k.lod==0 else 18; m=40 if k.lod==0 else 14; r=.062; a=np.linspace(0,2*PI,n+1); y=np.linspace(-.5,.5,m+1); P=[];N=[];C=[];F=[]
    for j in range(m):
        for i in range(n):
            u=(i/n*3+(j+.5)/m*3.2)%1.5; c=rgb('#b01820' if u<.36 else '#f4f1ea' if u<.75 else '#1f3f8a' if u<1.11 else '#f4f1ea'); q=len(P)
            for p,t in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)): P.append((r*math.sin(a[p]),y[t],r*math.cos(a[p]))); N.append((math.sin(a[p]),0,math.cos(a[p]))); C.append(c)
            F+=[[q,q+1,q+2],[q,q+2,q+3]]
    k.raw(P,N,F,np.zeros((len(P),2)),np.array(C),'gloss',1.)
def chair(k):
    """a barber chair that turns; looks to +z; the seat is .56 high"""
    k.turn([(.34,0),(.36,.012),(.35,.03),(.20,.05),(.10,.075),(.075,.11),(.075,.30),(.10,.33)],mat='metal',col=CHROME,n=36); L=REDL; k.box(.46,.06,.46,0,.33,0,'metal',CHROME,.012); k.box(.54,.13,.54,0,.40,.01,'gloss',L,.05); k.box(.56,.03,.56,0,.385,.01,'metal',CHROME,.01)
    with k.at(0,.50,-.25,rx=-.13): k.box(.52,.62,.11,0,.02,0,'gloss',L,.045); k.box(.54,.64,.03,0,.01,-.055,'metal',CHROME,.014); [k.box(.46,.006,.012,0,y,.056,'gloss','#6a1216',.002,near=True) for y in (.20,.40)]; [k.rod(.010,.010,.16,g*.08,.62,-.02,'metal',CHROME,8) for g in (-1,1)]; k.box(.27,.13,.08,0,.72,-.01,'gloss',L,.035)
    for g in (-1,1): k.box(.075,.05,.40,g*.335,.72,-.02,'gloss',L,.022); k.box(.05,.02,.44,g*.335,.705,-.02,'metal',CHROME,.006); k.box(.030,.26,.05,g*.335,.45,-.14,'metal',CHROME,.008); k.box(.030,.26,.05,g*.335,.45,.12,'metal',CHROME,.008); k.box(.05,.05,.34,g*.30,.42,0,'metal',CHROME,.01)
    [k.bar(V(g*.17,.40,.24),V(g*.17,.17,.52),.030,.018,'metal',CHROME) for g in (-1,1)]; k.box(.42,.022,.20,0,.15,.55,'metal',CHROME,.008,rx=.25); k.box(.38,.012,.16,0,.170,.55,'rubber','#1a1a1a',.004,rx=.25); [k.box(.36,.004,.010,0,.185,.50+i*.03,'metal',CHROME,.001,near=True,rx=.25) for i in range(4)]
    k.tube([V(-.10,.20,-.02),V(-.24,.21,-.10),V(-.40,.30,-.12)],.010,'metal',CHROME,8); ball(k,-.41,.31,-.12,.022,'gloss',DARK,10); k.box(.30,.17,.02,0,.22,.27,'gloss',L,.02,rx=.45)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); home('salonin',inside,seed=5,floor=False,reach=1.4,soft=(.40,.13)); home('salon',outside,seed=6,reach=1.2); home('salondoor',door,seed=2); model('barberpole',pole,bake=False); model('barberchair',chair,seed=3,reach=.5); finish()
    write(A[0],textures=None,more={'inside':dict(blocks=[b for b in BLOCKS]),'stations':list(STATIONS),'bulbs':BULBS})
