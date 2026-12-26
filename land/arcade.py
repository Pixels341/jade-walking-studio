"""The arcade Neon Alley beside the first road: outside, inside, the sliding door. Four bowling lanes, two pool tables, two air hockey tables, hoops, cabinets, a snack bar.
x right, y up, z towards the road; the front wall ends at z=0. src/venue/lot.js and src/venue/arcade/*.js have the same numbers. What moves (balls, pins, cues, the nets of the hoops, pictures) is made by the app."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from arckit import *; import homein,homekit,kit
from arcfurn import *; from arcsnack import snack; from arcmach import machines,PARTS; from arcwash import washrooms,walls,WASH,WPARTS,DOORW,DOORH; from arcfood import ALL,blob
# ---------------------------------------------------------------- pool and air hockey
def pooltable(k,x,z):
    """the cloth is .79 high; 2.24 x 1.12 between the cushions, like in pool.js"""
    X,Y=1.12,.56; o=.05; wood='#4a2415'; felt='#0c5a4a'; T=.79; CO=[(e*(X+.022),s*(Y+.022),.062,e,s) for e in (-1,1) for s in (-1,1)]; SI=[(0,s*(Y+.040),.058,0,s) for s in (-1,1)]
    with k.at(x,F0,z):
        block(k,2.62,1.50,.90); O=[]      # the cloth, with a bite taken out at every pocket
        def bite(cx,cy,r,p,q):
            a,b=math.atan2(p[1]-cy,p[0]-cx),math.atan2(q[1]-cy,q[0]-cx); m=math.atan2(-cy,-cx if abs(cx)>.01 else 0)
            while b-a>PI*2: b-=PI*2
            lo,hi=a,b; mid=lambda u:abs(math.atan2(math.sin((u[0]+u[1])/2-m),math.cos((u[0]+u[1])/2-m)))
            c=[(lo,hi),(lo,hi+2*PI),(lo,hi-2*PI)]; lo,hi=min(c,key=mid); return arc(cx,cy,r,lo,hi,9)
        W,V_=X+o,Y+o
        def cut(cx,cy,r,side):      # where the circle crosses the edge of the cloth
            return math.sqrt(max(0,r*r-side*side))
        dx=cut(0,0,.062,o-.022); ds=cut(0,0,.058,o-.040)
        for (sx,sy) in ((1,1),(-1,1),(-1,-1),(1,-1)):
            cx,cy=sx*(X+.022),sy*(Y+.022); A=(sx*W,cy-sy*dx); B=(cx-sx*dx,sy*V_); L=bite(cx,cy,.062,A,B); L=L if sx*sy>0 else bite(cx,cy,.062,B,A); O+=L
            if sx*sy>0: O+=bite(0,sy*(Y+.040),.058,(sx*ds,sy*V_),(-sx*ds,sy*V_))
        slab(k,O,T-.02,.02,'cloth',felt,.09)
        # cushions: rubber under cloth, slanted at the pockets
        for s in (-1,1):
            for e in (-1,1): k.shape([(e*.067,s*Y),(e*(X-.090),s*Y),(e*(X-.044),s*(Y+o)),(e*.055,s*(Y+o))],.030,0,T+.021,0,'cloth','#12735f',.006,rx=PI/2)
            k.shape([(s*X,-Y+.090),(s*X,Y-.090),(s*(X+o),Y-.044),(s*(X+o),-Y+.044)],.030,0,T+.021,0,'cloth','#12735f',.006,rx=PI/2)
        # rails of dark wood, corners and pockets in black
        for s in (-1,1):
            for e in (-1,1): k.box(X-.18,.062,.115,e*(X/2+.005),T-.016,s*(Y+o+.0575),'gloss',wood,.012,cut=.35)
            k.box(.115,.062,2*Y-.17,s*(X+o+.0575),T-.016,0,'gloss',wood,.012,cut=.35)
            for i in (-3,-2,-1,1,2,3): k.box(.020,.003,.020,i*X/4,T+.0455,s*(Y+o+.062),'gloss','#efe8d8',.001,ry=PI/4,near=True)
            for i in (-1,0,1): k.box(.020,.003,.020,s*(X+o+.062),T+.0455,i*Y/2,'gloss','#efe8d8',.001,ry=PI/4,near=True)
        for cx,cy,r,e,s in CO:
            a=math.atan2(s,e); L=[(e*(X-.095),s*(Y+o)),(e*(X-.095),s*(Y+o+.128)),(e*(X+o+.085),s*(Y+o+.128)),(e*(X+o+.128),s*(Y+o+.085)),(e*(X+o+.128),s*(Y-.095)),(e*(X+o),s*(Y-.095))]; q=[(cx+r*math.cos(a+t),cy+r*math.sin(a+t)) for t in np.linspace(-1.95,1.95,15)]; q=q if s*e>0 else q[::-1]; k.shape(L+q,.070,0,T+.017,0,'gloss','#17171b',.004,rx=PI/2)
        for cx,cy,r,e,s in SI: q=[(r*math.cos(t),cy+s*r*math.sin(t)) for t in np.linspace(.17,PI-.17,13)]; k.shape([(-.105,s*(Y+o)),(-.105,s*(Y+o+.128)),(.105,s*(Y+o+.128)),(.105,s*(Y+o)),*q],.070,0,T+.017,0,'gloss','#17171b',.004,rx=PI/2)
        for cx,cy,r,e,s in CO+SI: k.turn([(r+.004,-.16),(r+.004,.044)],cx,T,cy,'dark','#ffffff',18,cap=False) if False else None; n=18; t=np.linspace(0,2*PI,n+1); sheet(k,np.stack([np.stack([cx+(r+.002)*np.cos(t),0*t+h,cy+(r+.002)*np.sin(t)],1) for h in (T-.17,T-.004)]),'dark','#ffffff',round_=(cx,0,cy)) if False else k.turn([(0,-.125),(r+.004,-.125)],cx,T,cy,'dark','#ffffff',16,cap=False); a=[k.quad((cx+(r+.003)*math.cos(p),T-.125,cy+(r+.003)*math.sin(p)),(cx+(r+.003)*math.cos(q),T-.125,cy+(r+.003)*math.sin(q)),(cx+(r+.003)*math.cos(q),T-.006,cy+(r+.003)*math.sin(q)),(cx+(r+.003)*math.cos(p),T-.006,cy+(r+.003)*math.sin(p)),'dark','#ffffff',n=(-math.cos(p),0,-math.sin(p))) for p,q in zip(t,t[1:])]
        # body: apron, panels, legs, the box where the balls come back
        for s in (-1,1): k.box(2.44,.17,.05,0,T-.20,s*.66,'wood',wood,.008,cut=.4); k.box(.05,.17,1.30,s*1.20,T-.20,0,'wood',wood,.008,cut=.4)
        k.box(2.30,.12,1.22,0,T-.34,0,'wood','#2c160d',.01,cut=.5); k.box(2.46,.022,1.38,0,T-.21,0,'metal','#b48a45',.004,cut=.5)
        for a in (-1,1):
            for b in (-1,1): k.box(.17,.30,.17,a*.98,T-.62,b*.50,'wood',wood,.02); k.turn([(.055,.03),(.075,.05),(.06,.09),(.085,.16),(.085,.17)],a*.98,0,b*.50,'wood',wood,16); k.turn([(.045,0),(.05,.03)],a*.98,0,b*.50,'metal','#8d8f90',14); k.box(.12,.02,.12,a*.98,.155,b*.50,'metal','#b48a45',.004)
        k.box(.62,.19,.03,-.55,T-.40,.685,'wood',wood,.008); k.box(.54,.12,.02,-.55,T-.365,.70,'dark','#ffffff',.004)
        k.box(.025,.025,.025,1.05,T+.046,Y+.115,'gloss','#2c6fae',.003,near=True)
        # the lamp over it: a long box with a fringe of colour
        L=1.62-F0; [k.tube([V(e*.62,L+.20,0),V(e*.62,T1-F0,0)],.006,'metal',STEEL,6) for e in (-1,1)]; w,d=.86,.19; k.box(2*w,.05,2*d,0,L+.17,0,'gloss','#17171b',.012,cut=.4)
        for s in (-1,1): k.quad((-w,L+.17,s*d),(w,L+.17,s*d),(w+.03,L,s*(d+.05)),(-w-.03,L,s*(d+.05)),'gloss','#0d5b4c',n=(0,.3,s)); k.quad((s*w,L+.17,-d),(s*w,L+.17,d),(s*(w+.03),L,d+.05),(s*(w+.03),L,-d-.05),'gloss','#0d5b4c',n=(s,.3,0)); k.tube([V(-w-.03,L,s*(d+.05)),V(w+.03,L,s*(d+.05))],.007,G,(PINK,CYAN)[s>0],5)
        for i in (-1,0,1): k.quad((i*.56-.20,L+.045,-.09),(i*.56+.20,L+.045,-.09),(i*.56+.20,L+.045,.09),(i*.56-.20,L+.045,.09),G,'#fff0cf',n=(0,-1,0)); lamp(k,i*.56,L+.0,0,23.,.12,'#ffe9c6')
def hockeytable(k,x,z,a,b):
    X,Y=1.12,.555; T=.80
    with k.at(x,F0,z):
        block(k,2.52,1.42,.92); k.box(2*X+.02,.02,2*Y+.02,0,T-.021,0,'gloss','#eef3fa',.0,cut=.10,vary=0)
        for s in (-1,1):
            k.box(2*X+.16,.075,.075,0,T-.03,s*(Y+.039),'gloss','#1a1a24',.022,cut=.3); k.tube([V(-X,T+.047,s*(Y+.045)),V(X,T+.047,s*(Y+.045))],.005,G,(a,b)[s>0],5)
            for e in (-1,1): k.box(.075,.075,Y-.175,s*(X+.039),T-.03,e*(Y/2+.0875),'gloss','#1a1a24',.018); k.turn([(.055,0),(.055,.075)],s*(X+.045),T-.03,e*(Y+.045),'gloss','#1a1a24',16)
            k.box(.07,.028,.36,s*(X+.042),T+.018,0,'gloss','#1a1a24',.008); k.box(.05,.05,.35,s*(X+.05),T-.055,0,'dark','#ffffff',.0); k.box(.03,.10,.40,s*(X+.105),T-.13,0,'gloss',(a,b)[s>0],.01); k.box(.012,.07,.34,s*(X+.121),T-.115,0,'dark','#ffffff',.0)
        k.box(2*X+.14,.42,2*Y+.14,0,T-.46,0,'gloss','#17152b',.03,cut=.35)
        for s in (-1,1):
            k.tube([V(-X-.02,T-.44,s*(Y+.075)),V(X+.02,T-.44,s*(Y+.075))],.008,G,a,6); k.tube([V(s*(X+.075),T-.44,-Y),V(s*(X+.075),T-.44,Y)],.008,G,b,6)
            pr(k,'ice%d'%(0 if a==PINK else 1),2.28,.3955,0,T-.25,s*(Y+.0715),0 if s>0 else PI)
            lamp(k,0,.30,s*(Y+.22),7.,.1,a); lamp(k,s*(X+.24),.30,0,5.,.1,b)
        [k.box(.16,.34,.16,e*.92,0,g*.42,'gloss','#17152b',.02) for e in (-1,1) for g in (-1,1)]; [k.rod(.07,.075,.03,e*.92,0,g*.42,'metal',STEEL,16) for e in (-1,1) for g in (-1,1)]
        # posts at the sides carry the scoreboard; its numbers are drawn by the app
        for s in (-1,1): k.tube([V(0,T-.25,s*(Y+.10)),V(0,1.80,s*(Y+.10)),V(0,1.92,s*(Y+.02)),V(0,1.96,s*(Y-.12))],.020,'metal',STEEL,10); k.box(.10,.10,.05,0,T-.30,s*(Y+.09),'metal',STEEL,.008)
        k.box(.16,.25,.98,0,1.80,0,'gloss','#17171f',.02); [k.tube([V(g*.083,1.81,-.48),V(g*.083,2.04,-.48),V(g*.083,2.04,.48),V(g*.083,1.81,.48),V(g*.083,1.81,-.48)],.005,G,(a,b)[g>0],5) for g in (-1,1)]; lamp(k,0,1.72,0,13.,.15,'#e9f2ff'); [lamp(k,g*.62,2.55,0,12.,.15,'#dfeaff') for g in (-1,1)]
def hoops(k,x,z,i):
    """the player stands at (x,z) and throws towards +x; like in hoops.js"""
    a,b=((PINK,AMBER),(CYAN,LIME))[i]
    with k.at(x,F0,z,-PI/2):       # now -z is away from the player
        w=.60; block(k,1.24,2.42,3.2,0,0,-1.52)
        for s in (-1,1):
            k.box(.06,.98,2.34,s*w,0,-1.50,'gloss','#17152b',.012,cut=.4); k.tube([V(s*w,.98,-.34),V(s*w,1.0,-2.62)],.018,'metal',STEEL,8); [k.tube([V(s*w,.95,q),V(s*w,3.08,q)],.024,'metal',STEEL,10) for q in (-1.42,-2.64)]; k.tube([V(s*w,.98,-.36),V(s*w,3.08,-1.42)],.018,'metal',STEEL,8); k.tube([V(s*w,3.08,-1.42),V(s*w,3.08,-2.64)],.022,'metal',STEEL,8)
            k.tube([V(s*(w+.034),.16,-.40),V(s*(w+.034),.86,-.40),V(s*(w+.034),.86,-2.60)],.007,G,a,5); pr(k,'hoop%d'%i,1.18,.915,s*(w+.0315),.50,-1.62,s*PI/2)
            if k.lod==0:      # a net at the side
                for j in range(19): q=-.45-j*.12; lo=1.0; hi=min(3.05,1.0+(-q-.36)*1.95); k.tube([V(s*w,lo,q),V(s*w,hi,q)],.0022,'plain','#d8dbe6',3,cap=False)
                for j in range(16): h=1.1+j*.125; q0=-.36-(h-.98)/1.98; k.tube([V(s*w,h,min(-.36,q0)),V(s*w,h,-2.62)],.0022,'plain','#d8dbe6',3,cap=False)
        k.box(1.20,.90,.06,0,0,-.34,'gloss','#17152b',.012,cut=.4); k.box(1.22,.05,.10,0,.90,-.35,'rubber','#1c1c22',.012); [k.quad((-.42+j*.30,.16,-.3085),(-.26+j*.30,.16,-.3085),(-.12+j*.30,.72,-.3085),(-.28+j*.30,.72,-.3085),'gloss',(a,b)[j%2],n=(0,0,1)) for j in range(3)]
        t=np.linspace(0,1,8); sheet(k,np.stack([np.stack([np.linspace(-.57,.57,5),0*np.zeros(5)+.89+.12*q,0*np.zeros(5)-.36-2.24*q],1) for q in t]),'cloth','#202a55',1.,0,face=(0,9,0)); k.box(1.14,2.0,.05,0,1.0,-2.62,'plain','#1a1838',.0,cut=.4)
        k.box(.88,.70,.035,0,1.98-.0,-2.475,'gloss','#f1f3f6',.008,cut=.2); [k.box(p,q,.004,u,v,-2.456,'gloss',a,.001) for p,q,u,v in ((.36,.018,0,2.13),(.36,.018,0,2.40),(.018,.288,-.171,2.13),(.018,.288,.171,2.13),(.84,.016,0,2.0),(.84,.016,0,2.645),(.016,.66,-.415,2.0),(.016,.66,.415,2.0))]
        c=np.linspace(0,2*PI,33); k.tube(np.stack([.195*np.cos(c),0*c+2.06,-2.20+.195*np.sin(c)],1),.0095,'metal','#ff5a1e',8,cap=False); k.box(.12,.03,.12,0,2.045,-2.42,'metal','#ff5a1e',.004)
        k.box(1.26,.50,.10,0,2.80,-2.36,'gloss','#17171f',.02); k.tube([V(-.61,2.82,-2.30),V(-.61,3.28,-2.30),V(.61,3.28,-2.30),V(.61,2.82,-2.30),V(-.61,2.82,-2.30)],.008,G,b,6); lamp(k,0,2.62,-1.75,13.,.1,'#ffe9cf'); lamp(k,0,1.5,-1.3,5.,.1,a); lamp(k,0,.5,-.02,4.,.1,b)
        for j in (-1,0,1): ball(k,j*.19,.90+.088,-.475,.088,'gloss','#d8641c',14)
# ---------------------------------------------------------------- cabinets
def cabinet(k,x,z,ry,kind,i):
    a,b=HUE[kind]; body='#17152b'
    with k.at(x,F0,z,ry):
        block(k,.96,.84,1.95,0,0,-.02); side=[(.40,.0),(-.30,.0),(-.30,.80),(-.44,.86),(-.44,.955),(-.20,1.06),(-.05,1.62),(-.29,1.70),(-.29,1.93),(.40,1.93)]
        for s in (-1,1):
            k.shape(side,.030,s*.465,0,0,'gloss',body,.004,ry=PI/2); e=[V(s*.465,p[1],-p[0]) for p in side[1:]]; k.tube([V(s*.465,.0,.303)]+e[1:],.011,'gloss',a,6)
            prshape(k,'side_'+kind,[(s*a_*.985,.012+b_*.985) for a_,b_ in side],s*.4808,0,0,s*PI/2); [screw(k,s*.4812,y_,z_,.007,0,s*PI/2) for y_,z_ in ((.12,.24),(.12,-.34),(1.86,-.34))]
        k.box(.90,.80,.02,0,0,.285,'gloss',body,.004,cut=.3); k.box(.90,.02,.70,0,1.91,-.05,'gloss',body,.004); k.box(.90,1.9,.02,0,0,-.39,'plain',BLACK,.0,cut=.6)
        pr(k,'kick_'+kind,.87,.572,0,.405,.2962); k.box(.90,.05,.03,0,.0,.292,'chrome','#cfd3d8',.004); [k.box(.10,.004,.006,g*.30,.74+j*.012,.2965,'dark','#ffffff',.0,near=True) for g in (-1,1) for j in range(5)]
        # the coin door
        k.box(.40,.42,.015,0,.20,.298,'metal','#2b2c33',.006); [k.box(.10,.13,.012,g*.09,.42,.307,'metal','#17171b',.004) for g in (-1,1)]; [k.box(.026,.045,.008,g*.09,.475,.315,G,'#ff5a3a',.002) for g in (-1,1)]; [k.box(.006,.04,.012,g*.09,.435,.312,'metal',STEEL,.001,near=True) for g in (-1,1)]; k.box(.16,.07,.012,0,.25,.307,'dark','#ffffff',.004); k.rod(.013,.013,.012,.15,.36,.305,'metal',STEEL,12,rx=PI/2,near=True)
        # the control panel: a stick and three buttons for each of two
        with k.at(0,.955,.44,rx=.415):       # its surface goes up to the back
            k.box(.90,.02,.265,0,-.02,-.130,'gloss','#22203c',.004,cut=.3); pr(k,'panel_'+kind,.885,.258,0,.0008,-.130,0,-PI/2)
            for g in (-1,1):
                X0=g*.225; k.rod(.026,.026,.004,X0-.105,.001,-.125,'gloss',BLACK,16); k.rod(.006,.005,.062,X0-.105,.004,-.125,'metal',STEEL,8); ball(k,X0-.105,.080,-.125,.019,'gloss',('#ff2a3a','#ffd21f')[g>0],14)
                for j,(u,v) in enumerate(((.02,-.105),(.075,-.130),(.130,-.135))): k.rod(.0175,.0175,.005,X0+u,.001,v,'gloss',BLACK,16); k.rod(.0135,.0125,.012,X0+u,.004,v,'gloss',('#fff2d0',a,b)[j],16)
        k.box(.90,.075,.02,0,.87,.432,'gloss',body,.006)
        # the screen's frame; the picture itself comes from the app
        t=math.atan(.15/.56)
        with k.at(0,1.06,.20,rx=-t):
            for g in (-1,1): k.quad((g*.45,0,.0),(g*.45,.58,.0),(g*.355,.545,-.05),(g*.355,.03,-.05),'gloss',BLACK,n=(-g,0,.7))
            k.quad((-.45,0,0),(.45,0,0),(.355,.03,-.05),(-.355,.03,-.05),'gloss',BLACK,n=(0,1,.7)); k.quad((-.45,.58,0),(.45,.58,0),(.355,.545,-.05),(-.355,.545,-.05),'gloss',BLACK,n=(0,-1,.7)); k.quad((-.36,.02,-.052),(.36,.02,-.052),(.36,.555,-.052),(-.36,.555,-.052),'dark','#ffffff',n=(0,0,1))
        k.box(.90,.02,.25,0,1.66,.17,'gloss',body,.004); [k.turn([(.045,0),(.045,.004)],g*.28,1.655,.19,'dark','#ffffff',14,rx=PI,near=True) for g in (-1,1)]; k.box(.90,.025,.03,0,1.69,.285,'gloss',a,.006); k.box(.90,.025,.03,0,1.905,.285,'gloss',a,.006)
        lamp(k,0,1.32,.42,3.4,.12,a); lamp(k,0,1.80,.42,2.4,.12,b)
# ---------------------------------------------------------------- the bowling
def lanes(k):
    y=F0
    # the approach: maple with dots, then four lanes between gutters
    k_=len(k.c); x0,x1=-IX,-3.72; flat(k,x0,x1,FOUL,-5.4,y,'arclane','#d8a566',step=.30)
    for a in LANES:
        flat(k,a-HALF_,a+HALF_,FOUL-DECK,FOUL,y,'arclane','#e0b070',step=.26); k.box(1.054,.004,.03,a,y-.001,FOUL+.0,'plain','#1b1b1f',.0)
        if k.lod==0:
            for row,n,c in ((-1.9,7,'#3a2416'),(-.10+2.6,0,'')): [k.turn([(.0095,0),(0,.0006)],a+(i-3)*.133,y,FOUL-row,'plain',c,8,cap=False) for i in range(n)]
            for i in range(-3,4): z=FOUL-4.0-.62*(1-abs(i)/3)-.0; x=a+i*.133; k.raw([(x-.017,y+.0012,z+.15),(x+.017,y+.0012,z+.15),(x,y+.0012,z)],[(0,1,0)]*3,[[0,1,2]],[[0,0]]*3,'#5a1f14','plain')
            for s in (-1,1): [k.turn([(.0095,0),(0,.0006)],a+s*(.13+.133*i),y,FOUL-2.1-.0*i,'plain','#3a2416',8,cap=False) for i in range(3)]
        for s in (-1,1):       # gutters: half pipes, black and smooth
            t=np.linspace(0,PI,9); cx=a+s*(HALF_+GUT/2); Z=np.linspace(FOUL,FOUL-BACK,34 if k.lod==0 else 8); sheet(k,np.stack([np.stack([cx+GUT/2*np.cos(t),y-.09*np.sin(t),0*t+q],1) for q in Z]),'gloss','#23222e',1.,0,face=(0,9,0))
    edges=[(-IX,LANES[0]-HALF_-GUT)]+[(a+HALF_+GUT,b-HALF_-GUT) for a,b in zip(LANES,LANES[1:])]+[(LANES[3]+HALF_+GUT,-3.64)]
    for i,(a,b) in enumerate(edges):
        k.box(b-a,.035,DECK-.2,(a+b)/2,y-.018,FOUL-(DECK-.2)/2,'gloss','#191826',.008,cut=.45)
        if 0<i<4: [k.tube([V(q,y+.021,FOUL-.2),V(q,y+.021,FOUL-DECK+1.1)],.0065,G,(CYAN,PINK,VIOLET)[i-1],5) for q in ((a+b)/2,)]; [lamp(k,(a+b)/2,y+.16,FOUL-1.-q*2.2,3.2,.08,(CYAN,PINK,VIOLET)[i-1]) for q in range(8)]
        k.box(b-a,.74,BACK-DECK+.95,(a+b)/2,y+.0,FOUL-(DECK-.95+BACK)/2,'gloss','#2c2950',.006,cut=.5); k.box(b-a+.012,.030,BACK-DECK+.96,(a+b)/2,y+.725,FOUL-(DECK-.95+BACK)/2,'gloss','#d9b27a',.004,cut=.5); [k.tube([V((a+b)/2+q,y+.04,FOUL-DECK+.985),V((a+b)/2+q,y+.70,FOUL-DECK+.985)],.0055,G,(CYAN,PINK,VIOLET)[i%3],5) for q in (0,)]
    step(k,IX-3.64,BACK-.0,.55-y,(-IX-3.64)/2,y,FOUL-BACK/2)
    k.quad((-IX,y-.42,FOUL-BACK),(-3.64,y-.42,FOUL-BACK),(-3.64,.96,FOUL-BACK),(-IX,.96,FOUL-BACK),'cloth','#0c0c12',n=(0,0,1)); [k.quad((a-.76,y-.004,FOUL-DECK),(a+.76,y-.004,FOUL-DECK),(a+.76,y-.30,FOUL-DECK-.1),(a-.76,y-.30,FOUL-DECK-.1),'rubber','#101014',n=(0,.3,1)) for a in LANES]; k.quad((-IX,.985,FOUL-17.85),(-3.64,.985,FOUL-17.85),(-3.64,.985,FOUL-BACK),(-IX,.985,FOUL-BACK),'plain','#e8e6f0',n=(0,-1,0))
    for a in LANES: [lamp(k,a+q,.90,FOUL-18.15,2.6,.08,'#f4f2ff') for q in (-.33,.33)]; k.tube([V(a-.62,.955,FOUL-17.98),V(a+.62,.955,FOUL-17.98)],.016,G,'#f6f4ff',6)
    # over the pins: the masking panel; its picture is drawn by the app
    k.box(IX-3.64,1.62,.05,(-IX-3.64)/2,.95,FOUL-17.88,'plain','#14131c',.004,cut=.6); neon(k,[V(-IX+.05,.965,FOUL-17.835),V(-3.70,.965,FOUL-17.835)],CYAN,4.,off=(0,-.1,.22),each=.95); neon(k,[V(-IX+.05,2.60,FOUL-17.835),V(-3.70,2.60,FOUL-17.835)],PINK,7.,off=(0,.16,.25),each=1.2); k.box(IX-3.64,T1-2.62,.05,(-IX-3.64)/2,2.62,FOUL-17.90,'plain','#1b1836',.0,cut=.5)
    # overhead: a beam with the frames of the score screens
    k.box(IX-3.60,.16,.22,(-IX-3.60)/2,3.56,FOUL-1.6,'gloss',BLACK,.02,cut=.6); [k.tube([V(a,3.70,FOUL-1.6),V(a,T1,FOUL-1.6)],.016,'metal',STEEL,7) for a in (-11.4,-9.6,-7.7,-5.8,-4.)]
    for i,a in enumerate(LANES):
        with k.at(a,3.10,FOUL-1.5,rx=.16): k.box(1.62,.88,.07,0,-.44,-.03,'gloss',BLACK,.02,cut=.4); k.tube([V(-.80,-.43,.012),V(-.80,.43,.012),V(.80,.43,.012),V(.80,-.43,.012),V(-.80,-.43,.012)],.006,G,(CYAN,PINK)[i%2],5); lamp(k,0,-.15,.5,3.5,.2,'#b9c8ff')
    # ball returns between the lanes 1 and 2, 3 and 4; seats; a rack of balls, shoes, lockers
    ballreturn(k,0,-9.60); ballreturn(k,1,-5.80)
    for n,a in enumerate((-10.02,-6.35)): c=(PINK,CYAN)[n]; [bench(k,a+q,F0,-2.2,ry,w,c) for q,ry,w in ((-1.42,PI/2,2.0),(1.42,-PI/2,2.0))]; bench(k,a,F0,-1.02,PI,2.1,c); roundtable(k,a,-2.75,c); console(k,n,a)
    ballrack(k,-7.70,-4.5); shoeshelf(k,-8.18,-.47,PI); lockers(k,-IX+.24,-4.36,PI/2,5); lowwall(k)
    # upholstered panels along the outer wall
    for i in range(13): z=FOUL-.95-i*1.25; pad(k,.05,.82,1.17,-IX+.025,F0+.36,z,.022,.018,'arcvinyl',('#54204c','#1f4566','#3a2a6a')[i%3],('x',1),n=6,lean=True,tufts=[(a,b) for a in (-.5,.5) for b in (-.66,0,.66)],deep=.012); [blob(k,(-IX+.062,F0+.77+a*.205,z+b*.386),(.004,.008,.008),'chrome','#dfe3e8',8,low=4) for a in (-1,1) for b in (-1,0,1)] if k.lod==0 else None; k.box(.03,.86,.03,-IX+.02,F0+.34,z-.625,'chrome','#aeb4bc',.004)
# ---------------------------------------------------------------- the room
def inside(k):
    WL=(-10.6,-2.5); WR=(2.5,10.6); WY=(.70,3.0); holes=[(-WR[1],-WR[0],WY[0],WY[1]),(-WL[1],-WL[0],WY[0],WY[1]),(-1.05,1.05,F0,2.98)]
    wall_='#262244'; low='#19172e'
    k.wall(2*IX,T1-F0,0,F0,IF,'plain',wall_,[(a,b,c-F0,d-F0) for a,b,c,d in holes],step=.42,ry=PI,deep=.10); k.wall(2*IX,T1-F0,0,F0,IB,'plain',wall_,[(R['x']-DOORW/2,R['x']+DOORW/2,-.01,DOORH) for R in WASH],step=.42); [k.wall(D-.4,T1-F0,-g*IX,F0,-D/2,'plain',wall_,step=.42,ry=g*PI/2) for g in (-1,1)]
    flat(k,-IX,IX,IB,IF,T1,'plain','#17152a',False,.50); flat(k,-3.60,IX,IB,IF,F0,'arccarpet','#ffffff',step=.30); flat(k,-IX,-3.60,-5.4,IF,F0,'arccarpet','#ffffff',step=.30); k.box(8.1,.010,.05,-7.7,F0,-5.4,'metal',STEEL,.003,cut=.6); flat(k,-1.6,1.6,-2.0,IF,F0+.004,'rubber','#16161a',step=.5)
    for g in (-1,1): k.box(.05,.42,D-.6 if g>0 else 9.6,g*(IX-.025),F0,-D/2 if g>0 else -5.0,'gloss',low,.004,cut=.6)
    [k.box(b-a,.42,.05,(a+b)/2,F0,IB+.025,'gloss',low,.004,cut=.6) for a,b in ((-3.6,WASH[0]['x']-DOORW/2-.10),(WASH[0]['x']+DOORW/2+.10,WASH[1]['x']-DOORW/2-.10),(WASH[1]['x']+DOORW/2+.10,IX))]
    # ceiling: beams, a round duct, lines of light
    for z in (-3.,-9.,-15.,-21.,-27.): k.box(2*IX,.22,.24,0,T1-.22,z,'plain','#100f1c',.01,cut=.6)
    k.tube([V(.4,T1-.42,-1.2),V(.4,T1-.42,-28.8)],.20,'metal','#6f747d',20); [k.tube([V(.4,T1-.42,-2.-i*2.),V(.4,T1-.42,-2.05-i*2.)],.212,'metal','#8b9099',20) for i in range(14)]; [k.box(.46,.10,.30,.4,T1-.68,-4.-i*5.,'metal','#8b9099',.01) for i in range(5)]
    for i in range(6): z=-2.4-i*4.4; neon(k,[V(-2.8,T1-.10,z),V(-1.2,T1-.10,z-1.5),V(-2.8,T1-.10,z-3.0)],(PINK,VIOLET,CYAN)[i%3],9.,off=(0,-.22,0),each=1.4)
    for i in range(5): z=-3.6-i*5.3; neon(k,[V(9.6,T1-.10,z),V(9.6,T1-.10,z-3.6)],(CYAN,PINK,VIOLET)[i%3],11.,off=(0,-.25,0),each=1.3); neon(k,[V(5.4,T1-.10,z),V(5.4,T1-.10,z-3.6)],(VIOLET,CYAN,PINK)[i%3],9.,off=(0,-.25,0),each=1.3)
    for i in range(5):          # chevrons over the lanes
        z=-6.8-i*4.1; [neon(k,[V(-11.3,T1-.08,z),V(-7.7,T1-.08,z-2.0),V(-4.1,T1-.08,z)],(CYAN,VIOLET,PINK)[i%3],8.,off=(0,-.25,0),each=1.7)]
    for x in (-9.6,-5.8): [k.turn([(.07,0),(.075,.10),(.05,.12)],x+g*.9,T1-.14,-3.3,'metal',BLACK,16) for g in (-1,1)]; [k.turn([(.06,0),(0,.002)],x+g*.9,T1-.143,-3.3,G,'#fff0d8',16,cap=False) for g in (-1,1)]; [lamp(k,x+g*.9,T1-.40,-3.3,15.,.1,'#ffe2c4') for g in (-1,1)]; [lamp(k,x+g*.9,T1-.40,-7.7,14.,.1,'#ffe6cc') for g in (-1,1)]
    # neon on the walls: a wave along the lanes, pictures over the cabinets
    t=np.linspace(0,1,90 if k.lod==0 else 30); [neon(k,np.stack([0*t-IX+.05,2.05+.34*np.sin(t*17+o)+.12*q,-1.0-t*26.4],1),c,5.5,.016,off=(.25,0,0),each=1.9) for q,o,c in ((0,0,PINK),(1,.5,CYAN),(2,1.0,VIOLET))]
    neon(k,[V(IX-.06,2.55,-5.2),V(IX-.06,2.55,-13.6)],PINK,4.5,.014,off=(-.25,.1,0),each=1.5); neon(k,[V(IX-.06,2.66,-5.2),V(IX-.06,2.66,-13.6)],CYAN,4.5,.014,off=(-.25,.2,0),each=1.5); neon(k,[V(-3.4,3.75,IB+.06),V(IX-.2,3.75,IB+.06)],VIOLET,7.,.014,off=(0,0,.3),each=1.6)
    lanes(k); [pooltable(k,*p) for p in POOL]; hockeytable(k,*HOCKEY[0],PINK,CYAN); hockeytable(k,*HOCKEY[1],AMBER,VIOLET); [hoops(k,*p,i) for i,p in enumerate(HOOPS)]; [cabinet(k,x,z,ry,kd,i) for i,(x,z,ry,kd) in enumerate(CABS)]; k.box(.02,2.0,3.6,7.49,F0,-8.05,'gloss',low,.0)
    snack(k); machines(k); desk(k); pillars(k)
    for i,z in enumerate((-6.8,-11.,-15.3,-19.6)): highpair(k,-2.7,z,(CYAN,PINK)[i%2],(('#a82a76','#2378ae'),('#2378ae','#a82a76'))[i%2])
    for i,z in enumerate((-22.6,-25.4)):          # booths with a lamp over each table
        for x in (.1,4.3):
            c=(PINK,CYAN)[(i+(x>2))%2]; [bench(k,x+g*.98,F0,z,-g*PI/2,1.5,c) for g in (-1,1)]; boothtable(k,x,z,i*2+int(x)); k.turn([(.065,0),(.070,-.02),(.02,-.035)],x,T1,z,'chrome','#cfd3d8',18,cap=False); k.tube([V(x,T1,z),V(x,2.42,z)],.006,'rubber',BLACK,5); k.turn([(.215,-.012),(.220,-.004),(.205,.03),(.135,.13),(.060,.175),(.030,.190),(.028,.225),(.014,.24)],x,2.18,z,'gloss',('#d02878','#2378ae')[c==CYAN],34,cap=False); k.turn([(.208,-.010),(.130,.12),(.05,.165)],x,2.18,z,'gloss','#fff6ea',28,cap=False); k.turn([(.222,-.006),(.222,.002)],x,2.18,z,'chrome','#dfe3e8',34,cap=False); ball(k,x,2.235,z,.055,G,'#ffe9c0',16); lamp(k,x,2.12,z,15.,.06,'#ffdcb4')
    # frames of the washroom doors, the staff door, posters, bins, signs
    for i,R in enumerate(WASH): c=(PINK,'#3aa6d8')[i]; [k.box(.09,DOORH+.09,.05,R['x']+g*(DOORW/2+.045),F0,IB+.015,'gloss',c,.008,cut=.5) for g in (-1,1)]; k.box(DOORW+.18,.09,.05,R['x'],F0+DOORH,IB+.015,'gloss',c,.008,cut=.5); neon(k,[V(R['x']-DOORW/2-.10,F0+.05,IB+.045),V(R['x']-DOORW/2-.10,F0+DOORH+.10,IB+.045),V(R['x']+DOORW/2+.10,F0+DOORH+.10,IB+.045),V(R['x']+DOORW/2+.10,F0+.05,IB+.045)],(PINK,CYAN)[i],2.4,.009,off=(0,0,.28),each=1.1); pr(k,('wcW','wcM')[i],.34,.34,R['x'],F0+DOORH+.40,IB+.012); mark('door',R['x']-DOORW/2,IB-.10,y=F0,n=i,w=DOORW,h=DOORH)
    with k.at(-2.86,F0,IB): k.box(.98,2.16,.05,0,0,.015,'gloss',low,.008,cut=.5); k.box(.86,2.08,.045,0,0,.035,'gloss','#4a4570',.006,cut=.4); k.box(.80,.22,.004,0,.04,.058,'arcsteel','#c3c8d0',.001); pr(k,'employees',.36,.19,0,1.58,.0585); k.box(.05,.16,.012,.36,.96,.062,'arcsteel','#c3c8d0',.003); k.tube([V(.36,1.06,.07),V(.36,1.06,.115),V(.26,1.06,.118)],.010,'chrome','#dfe3e8',9)
    [poster(k,n_,x,1.86,z,ry,w) for n_,x,z,ry,w in (('post0',-1.80,IF-.002,PI,.66),('post1',1.80,IF-.002,PI,.66),('post4',IX-.002,-2.35,-PI/2,.72),('post1',IX-.002,-3.45,-PI/2,.72),('post5',IX-.002,-4.55,-PI/2,.72),('post4',2.44,IB+.002,0,.50),('post0',-IX+.002,-2.2,PI/2,.72))]
    [bin_(k,x,z,ry) for x,z,ry in ((-4.20,-.55,PI),(7.05,-20.35,-PI/2),(-.60,IB+.36,0))]; exitsign(k,0,3.32,IF-.002,PI); extinguisher(k,IX-.002,-5.45,-PI/2); [speaker(k,x,3.62,z,ry) for x,z,ry in ((-IX+.02,-4.4,PI/2),(IX-.02,-5.3,-PI/2),(IX-.02,-19.9,-PI/2),(-3.0,IB+.02,0))]; spots(k,1.0,-3.2,-19.6,9,(PINK,'#ffe6cc',CYAN,'#ffe6cc')); spots(k,6.25,-3.0,-19.6,9,('#ffe6cc',VIOLET,'#ffe6cc',PINK))
    # the wall of records, between the cabinets and the hoops; the names are written by the app
    with k.at(IX,0,-14.42,-PI/2): k.box(1.86,1.50,.045,0,1.06,.022,'gloss','#141226',.016,cut=.4); pr(k,'board',1.70,.2125,0,2.43,.0462,lit=True); o=[(a_,1.81+b_) for a_,b_ in rrect(1.88,1.52,.05)]; k.tube([V(a_,b_,.046) for a_,b_ in [*o,o[0]]],.010,G,AMBER,6,cap=False); lamp(k,0,1.8,.55,6.,.15,'#ffd9a0'); mark('board',IX-.047,-14.42,y=1.69,a=-PI/2,w=1.72,h=1.16)
    plant(k,-.0-1.75,F0,-.75,1.1,'#2a2745'); plant(k,1.75,F0,-.75,1.1,'#2a2745'); plant(k,IX-.45,F0,-20.0,1.1,'#2a2745'); plant(k,2.3,F0,IB+.45,1.1,'#2a2745')
    lamp(k,0,3.3,-1.3,34.,.2,'#ffe9d6'); lamp(k,8.4,3.2,-2.6,22.,.2,'#ffd9ea'); lamp(k,5.2,3.5,-20.4,20.,.2,'#d8c9ff'); lamp(k,1.2,3.4,-28.2,20.,.2,'#ffd6c0'); lamp(k,10.2,3.3,-26.8,14.,.2,'#ffe6d0'); lamp(k,10.2,3.3,-22.8,14.,.2,'#ffe6d0')
    # window frames from inside
    for a,b in (WL,WR): framing(k,a,b,WY,-.12)
def framing(k,a,b,wy,z,n=5):
    for y in (wy[0],wy[1]-.06): k.box(b-a,.06,.08,(a+b)/2,y,z,'metal','#20212a',.006,cut=.7)
    for i in range(n+1): k.box(.06,wy[1]-wy[0],.08,a+.03+(b-a-.06)*i/n,wy[0],z,'metal','#20212a',.006,cut=.7)
# ---------------------------------------------------------------- from outside
def outside(k):
    D=DO        # the washrooms are behind the hall
    WL=(-10.6,-2.5); WR=(2.5,10.6); WY=(.70,3.0); dark='#1b1930'; body='#2b2850'
    holes=[(*WL,*WY),(*WR,*WY),(-1.05,1.05,F0,2.98)]
    k.wall(2*H,TOP_,0,0,0,'plaster',body,holes,step=.40,deep=.14); k.wall(2*H,TOP_,0,0,-D,'brickred','#5a3a44',[(3.2,4.3,.15,2.3)],step=.9,ry=PI); [k.wall(D,TOP_,g*H,0,-D/2,'brickred','#5a3a44',step=.8,ry=g*PI/2) for g in (-1,1)]
    with k.at(-3.75,.15,-D,PI): k.box(1.06,2.12,.06,0,0,.0,'metal','#4a4d58',.008); k.box(.05,.16,.06,.40,1.0,.04,'metal',STEEL,.01)
    # the foot of the front in dark tiles, a band of light, corner pillars
    for a,b in ((-H,-1.35),(1.35,H)):
        n=round((b-a)/.62)
        for i in range(n): 
            for j in range(2): x=a+(i+.5)*(b-a)/n; k.box((b-a)/n-.012,.27,.03,x,.06+j*.285,.015,'gloss',('#23203f','#2b2750')[(i+j)%2],.006)
        k.box(b-a,.05,.12,(a+b)/2,.645,.03,'metal',STEEL,.008,cut=.7)
    for g in (-1,1): k.box(.62,TOP_+.35,.55,g*(H-.31),0,.02,'plaster',dark,.02,cut=.45); [k.tube([V(g*(H-.31)+q,.3,.315),V(g*(H-.31)+q,TOP_+.2,.315)],.014,G,(PINK,CYAN)[q>0],7) for q in (-.18,.18)]; [lamp(k,g*(H-.31),.8+i*1.2,.62,6.,.1,(PINK,VIOLET,CYAN,VIOLET)[i]) for i in range(4)]
    for a,b in (WL,WR): framing(k,a,b,WY,-.05); k.quad((a,WY[0],-.07),(b,WY[0],-.07),(b,WY[1],-.07),(a,WY[1],-.07),'glass','#ffffff',n=(0,0,1)); k.tube([V(a-.12,WY[0]-.10,.05),V(a-.12,WY[1]+.10,.05),V(b+.12,WY[1]+.10,.05),V(b+.12,WY[0]-.10,.05),V(a-.12,WY[0]-.10,.05)],.013,G,(CYAN,PINK)[a>0],7); [lamp(k,a+(i+.5)*(b-a)/5,WY[1]+.10,.40,5.,.1,(CYAN,PINK)[a>0]) for i in range(5)]
    # the canopy over the door, with bulbs underneath, and the tall sign over it
    k.box(6.2,.30,1.9,0,3.22,.95,'gloss',dark,.03,cut=.5); k.box(6.3,.06,2.0,0,3.50,.96,'metal',STEEL,.01,cut=.6); neon(k,[V(-3.13,3.30,.0),V(-3.13,3.30,1.93),V(3.13,3.30,1.93),V(3.13,3.30,.0)],PINK,5.,.018,off=(0,-.05,.22),each=1.1); neon(k,[V(-3.13,3.42,.0),V(-3.13,3.42,1.93),V(3.13,3.42,1.93),V(3.13,3.42,.0)],CYAN,0,.018)
    for i in range(9):
        for j in range(3): x=-2.72+i*.68; z=.36+j*.60; k.turn([(.045,0),(.05,.01),(.03,.02)],x,3.20,z,'metal',BRASS,10,near=True); bulb(k,x,3.17,z,.95,.12); (lamp(k,x,3.06,z,5.5,.05,'#ffcf8a') if (i+j)%2==0 else None)
    k.box(9.4,1.55,.30,0,3.58,.16,'gloss','#141226',.04,cut=.5); k.box(9.6,.07,.40,0,3.54,.18,'metal',STEEL,.01,cut=.6); k.box(9.6,.07,.40,0,5.12,.18,'metal',STEEL,.01,cut=.6)
    for i in range(48): t=i/48*(2*9.2+2*1.36); p=(-4.6+t,5.03) if t<9.2 else (4.6,5.03-(t-9.2)) if t<10.56 else (4.6-(t-10.56),3.67) if t<19.76 else (-4.6,3.67+(t-19.76)); bulb(k,p[0],p[1],.335,.85,.1)
    # a giant pin and a ball on the roof
    pin=[(0,0),(.24,0),(.262,.02),(.358,.19),(.496,.57),(.573,.857),(.605,1.143),(.58,1.49),(.47,1.84),(.314,2.19),(.25,2.38),(.228,2.54),(.237,2.76),(.266,2.98),(.306,3.21),(.323,3.43),(.30,3.61),(.215,3.745),(.11,3.798),(0,3.81)]; s=.70
    with k.at(6.6,TOP_-.05,-.9,rz=-.14,k=s): k.turn(pin,mat='gloss',col='#f6f2ea',n=36,cap=False); [k.turn([(r-.002,h-.06),(r+.012,h),(r-.004,h+.06)],mat='gloss',col='#d61f3a',n=36,cap=False) for r,h in ((.262,2.30),(.232,2.52))]
    with k.at(5.45,TOP_+.52,-.75): a=np.linspace(-PI/2,PI/2,17); k.turn([(.55*max(0,math.cos(t)),.55*math.sin(t)) for t in a],mat='gloss',col='#5a2ad0',n=34,cap=False); [ball(k,.13*p,.40+.06*q,.36+.02*q,.055,'dark','#ffffff',8) for p,q in ((-1,0),(1,0),(0,-2))]
    lamp(k,6.1,TOP_+1.2,.9,16.,.2,'#ffd9f0'); lamp(k,5.2,TOP_+.6,.6,7.,.2,CYAN)
    # the edge of the roof, the roof, machines on it
    [k.box(2*H if i==0 else .24,.16,.30 if i==0 else D,x,TOP_-.02,z,'metal','#3a3d49',.012,cut=.8) for i,x,z in ((0,0,-.05),(1,-H+.06,-D/2),(1,H-.06,-D/2))]; k.box(2*H,.16,.24,0,TOP_-.02,-D+.06,'metal','#3a3d49',.012,cut=.8); neon(k,[V(-H+.6,TOP_+.20,.06),V(-4.9,TOP_+.20,.06)],VIOLET,3.,.016,off=(0,.1,.2),each=1.6); neon(k,[V(4.9,TOP_-.20,.06),V(H-.65,TOP_-.20,.06)],VIOLET,3.,.016,off=(0,-.1,.25),each=1.6)
    flat(k,-H,H,-D,0,TOP_-.45,'plain','#3d3c44',step=1.4); [k.quad((g*(H-.1),TOP_-.45,0),(g*(H-.1),TOP_-.45,-D),(g*(H-.1),TOP_,-D),(g*(H-.1),TOP_,0),'plain','#4a4854',n=(-g,0,0)) for g in (-1,1)]; [k.quad((-H,TOP_-.45,z),(H,TOP_-.45,z),(H,TOP_,z),(-H,TOP_,z),'plain','#4a4854',n=(0,0,n)) for z,n in ((-.12,-1),(-D+.12,1))]
    for x,z in ((-6.5,-9.),(3.2,-14.),(-4.5,-21.)): k.box(2.2,1.05,1.5,x,TOP_-.40,z,'metal','#9a9fa8',.03,cut=.7); k.turn([(.46,0),(.46,.06),(.08,.08)],x+.4,TOP_+.65,z,'metal','#6a6f78',24); [k.box(1.9,.05,.02,x,TOP_-.20+i*.13,z+.76,'metal','#7a7f88',.004) for i in range(6)]
    # a rack for bikes, benches, tubs, paving
    for g in (-1,1):
        k.turn([(.30,0),(.33,.05),(.36,.46),(.39,.48),(.39,.53),(.34,.53),(.32,.45),(0,.45)],g*2.0,.10,.70,'gloss','#23203f',26,cap=False); plant(k,g*2.0,.33,.70,1.25,'#23203f')
        with k.at(g*6.5,.10,.85): block(k,2.2,.55,.55); k.box(2.2,.07,.50,0,.40,0,'wood','#8a5a34',.012,cut=.5); [k.box(.10,.40,.44,q*.85,0,0,'gloss','#23203f',.012) for q in (-1,1)]; k.tube([V(-1.05,.385,.245),V(1.05,.385,.245)],.007,G,(PINK,CYAN)[g>0],5); lamp(k,0,.25,.45,2.5,.1,(PINK,CYAN)[g>0])
    flat(k,-H,H,0,1.6,.10,'paving','#a7a3ae',step=.5); flat(k,-3.2,3.2,1.6,7.6,.10,'paving','#a7a3ae',step=.6); k.box(2.3,.05,.70,0,.10,.42,'rubber','#1c1b22',.004)
def door(k):
    """one half of the sliding door; x=0 is its middle"""
    w=1.05; h=2.20; [k.box(.07,h,.045,g*(w/2-.035),0,0,'metal','#20212a',.006,cut=.6) for g in (-1,1)]; [k.box(w-.14,q,.045,0,y,0,'metal','#20212a',.006) for y,q in ((0,.14),(h-.08,.08),(1.0,.05))]; k.quad((-w/2+.07,.14,0),(w/2-.07,.14,0),(w/2-.07,h-.08,0),(-w/2+.07,h-.08,0),'glass',n=(0,0,1)); k.box(.30,.16,.004,0,1.32,.004,'gloss',PINK,.001); k.box(.30,.16,.004,0,1.32,-.004,'gloss',PINK,.001)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True)
    homekit.INDOORS.update(('arcadein','arcwash',*PARTS,*WPARTS)); L_={}
    def one(name,fn,**kw): home(name,fn,**kw); L_[name]=list(LAMPS); LAMPS.clear()
    one('arcadein',inside,seed=5,floor=False,reach=1.6,soft=(.30,.035)); one('arcwash',washrooms,seed=7,floor=False,reach=1.0,soft=(.30,.05)); IB_=list(BULBS); BULBS.clear(); BLOCKS+=walls(); BLOCKS[:]=[b for i,b in enumerate(BLOCKS) if b not in BLOCKS[:i]]
    one('arcade',outside,seed=6,reach=1.4); home('arcadedoor',door,seed=2); L_['arcadedoor']=L_['arcade']
    small=[(1.1,1.5,1.3,9.,.2,1.,.94,.86),(-1.3,1.3,.9,8.,.2,.86,.90,1.),(.2,1.9,-1.1,7.,.2,1.,.86,.94),(0,.7,1.7,5.,.2,1.,.95,.9)]      # the even light of the hall, for whatever is carried about
    for n_,f in {**ALL,**PARTS}.items(): home(n_,f,seed=3,floor=False,reach=.10,soft=(.45,.10)); L_[n_]=small
    for n_,f in WPARTS.items(): home(n_,f,seed=3,floor=False,reach=.4,soft=(.45,.12)); L_[n_]=[(x*1.3,y*1.1+.4,z*1.3,w*1.4,*o) for x,y,z,w,*o in small]
    BULBS_=list(BULBS); say('lamps',{n:len(l) for n,l in L_.items() if len(l)>4},'blocks',len(BLOCKS),'places',{a:len(b) for a,b in SPOTS.items()})
    J=homekit.JOBS; J[:]=[(n,o,L_[n],f,r,s) for n,o,l,f,r,s in J]; [say(n,l,'triangles',sum(len(v[2]) for v in p.values()),'corners',sum(len(v[0]) for v in p.values())) for n,o,*_ in J for l,p,_h in o]
    if os.environ.get('DRY'): sys.exit()
    finish(); T_=os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex')
    from arcpano import EYES
    [panorama(('arcadein',),e_,os.path.join(T_,'archall%d.webp'%i)) for i,e_ in enumerate(EYES)]
    write(A[0],textures=os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex'),more={'inside':dict(blocks=[b for b in BLOCKS if b[2]<.0]),'plan':dict(lanes=LANES,foul=FOUL,hockey=HOCKEY,pool=POOL,hoops=HOOPS,cabinets=[[x,z,round(ry,5),kd] for x,z,ry,kd in CABS],spots=SPOTS),'bulbs':BULBS})
