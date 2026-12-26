"""Machines in the arcade that take a token: claw machines, vending machines, the jukebox, the photo booth, the change machine. What moves in them is made by the app: claws, animals on top of the heap,
the can that falls, the record, the curtain, the pictures. Each piece looks along its +z."""
from arcfood import *
CLAWS=((8.05,PINK,3),(9.15,CYAN,4),(10.25,AMBER,5)); VEND=(.35,1.35); JUKE=(-1.70,IB+.36); BOOTH=(6.90,IB+.62); CHANGE=(6.40,-1.05)
def coinslot(k,x,y,z,col=AMBER): k.box(.075,.110,.008,x,y,z,'arcsteel','#c3c8d0',.003); k.box(.008,.040,.004,x-.015,y+.050,z+.006,'dark','#ffffff',.0); k.turn([(.013,0),(.013,.006),(.010,.009),(0,.009)],x+.017,y+.070,z+.004,'chrome','#dfe3e8',14,rx=PI/2,cap=False); k.box(.034,.022,.004,x+.005,y+.012,z+.0055,'dark','#ffffff',.002); k.box(.020,.006,.004,x-.015,y+.095,z+.006,G,col,.001); [screw(k,x+a*.030,y+.055+b*.046,z+.0042,.004) for a in (-1,1) for b in (-1,1)]
def claw(k,x,n,c,seed):
    """a cabinet with a glass top; the chute is in front on the left, seen by the one who plays. Inside: x ±.36, z -.33 to .33, the floor .80 high"""
    with k.at(x,F0,-.95,PI):
        block(k,.92,.90,2.0); deep='#241f45'; k.box(.88,.10,.84,0,0,0,'dark','#ffffff',.0); k.box(.92,.70,.88,0,.06,0,'gloss',deep,.020,cut=.4); [pr(k,'clawside%d'%n,.46,.613,g*.4615,.405,-.02,g*PI/2) for g in (-1,1)]; [k.tube([V(g*.462,.075,.442),V(g*.462,.755,.442)],.008,'chrome','#dfe3e8',6) for g in (-1,1)]; [k.turn([(.028,0),(.030,.01),(.026,.022),(0,.024)],a*.40,-.0,b*.37,'rubber','#17171b',14,cap=False) for a in (-1,1) for b in (-1,1)]
        for g in (-1,1):       # corner posts with light in them
            for s in (-1,1): k.box(.050,1.02,.050,g*.435,.76,s*.415,'chrome','#cfd3d8',.010); k.box(.012,.94,.004,g*.435,.80,s*.4415,G,c,.002)
        k.box(.92,.035,.88,0,.755,0,'arcsteel','#c3c8d0',.006,cut=.4); k.box(.80,.012,.76,0,.785,0,'cloth','#d9ccf2',.0); k.box(.92,.26,.88,0,1.765,0,'gloss',deep,.020,cut=.4); pr(k,'claw%d'%n,.84,.224,0,1.895,.4415,lit=True); [k.box(.92,.014,.012,0,y,.440,'chrome','#dfe3e8',.003) for y in (1.772,2.010)]; [k.box(.84,.008,.006,0,y,.444,G,c,.002) for y in (1.785,2.003)]
        [k.quad((-.41,.80,s*.420),(.41,.80,s*.420),(.41,1.765,s*.420),(-.41,1.765,s*.420),'glass',n=(0,0,s)) for s in (-1,1)]; [k.quad((s*.440,.80,-.39),(s*.440,.80,.39),(s*.440,1.765,.39),(s*.440,1.765,-.39),'glass',n=(s,0,0)) for s in (-1,1)]
        k.quad((-.40,.80,-.405),(.40,.80,-.405),(.40,1.765,-.405),(-.40,1.765,-.405),'gloss','#39306e',n=(0,0,1)); prshape(k,'clawside%d'%n,[(-.30,0),(.30,0),(.30,.80),(-.30,.80)],0,.90,-.403)
        [k.tube([V(g*.385,1.735,-.36),V(g*.385,1.735,.36)],.009,'chrome','#dfe3e8',7) for g in (-1,1)]; k.quad((-.42,1.762,-.40),(.42,1.762,-.40),(.42,1.762,.40),(-.42,1.762,.40),'gloss','#1a1730',n=(0,-1,0)); [k.turn([(.030,0),(.026,-.012),(0,-.013)],a*.30,1.761,b*.27,G,'#fff4e4',14,cap=False) for a in (-1,1) for b in (-1,1)]
        # the chute: a clear box, the way down, the door
        u0,u1,v0,v1=-.405,-.175,.165,.395; k.box(u1-u0,.004,v1-v0,(u0+u1)/2,.798,(v0+v1)/2,'dark','#ffffff',.0); [k.quad(*q,'glass',n=n_) for q,n_ in ((((u0,.80,v0),(u1,.80,v0),(u1,1.02,v0),(u0,1.02,v0)),(0,0,1)),(((u1,.80,v0),(u1,.80,v1),(u1,1.02,v1),(u1,1.02,v0)),(1,0,0)))]; k.tube([V(u0,1.02,v0),V(u1,1.02,v0),V(u1,1.02,v1)],.006,'chrome','#dfe3e8',6)
        k.box(.30,.27,.014,-.27,.21,.437,'chrome','#cfd3d8',.010); k.box(.25,.22,.010,-.27,.235,.443,'dark','#ffffff',.006); k.box(.245,.205,.006,-.27,.243,.449,'glass'); k.box(.09,.018,.012,-.27,.250,.454,'gloss',c,.004); lamp(k,-.27,.33,.52,.8,.03,c)
        # the desk with the stick and the button
        k.shape([(-.425,.60),(-.425,.755),(-.60,.735),(-.625,.70),(-.60,.655)],.72,0,0,0,'gloss',deep,.014,ry=PI/2); k.tube([V(-.36,.735,.603),V(.36,.735,.603)],.006,'chrome','#dfe3e8',6); y=.748
        with k.at(-.17,.7475,.515,0,.115): k.turn([(.046,0),(.048,.004),(.042,.009),(.012,.010)],mat='chrome',col='#dfe3e8',n=26,cap=False); k.turn([(.034,.009),(.028,.018),(.013,.024),(.011,.024)],mat='rubber',col='#17171b',n=20,cap=False)
        with k.at(.08,.7475,.515,0,.115): k.turn([(.040,0),(.042,.004),(.038,.010),(.033,.012)],mat='chrome',col='#dfe3e8',n=26,cap=False)
        with k.at(.255,.7470,.515,0,.115): pr(k,'clawtips',.165,.0717,0,.0020,0,0,-PI/2)
        coinslot(k,.32,.42,.441,c); k.box(.16,.16,.006,.32,.17,.441,'arcsteel','#c3c8d0',.004); k.turn([(.012,0),(.012,.006),(0,.007)],.36,.25,.444,'chrome','#dfe3e8',12,rx=PI/2,cap=False)
        lamp(k,0,1.68,.0,8.,.1,'#fff0ff'); lamp(k,0,1.30,-.10,2.,.1,'#fff0ff'); lamp(k,0,1.5,.80,3.2,.1,c); lamp(k,0,2.02,.70,2.6,.1,c)
        # the heap below; the ones on top belong to the app
        r=np.random.default_rng(seed); P=[]
        for i in range(400):
            u,v=r.uniform(-.31,.33),r.uniform(-.31,.31)
            if u<-.08 and v>.07: continue
            if all((u-a)**2+(v-b)**2>.0165 for a,b,_ in P): P.append((u,v,i))
        k.fine=.58
        for j,(u,v,i) in enumerate(P[:20]): plush(k,int(r.integers(8)),u,.812+.02*r.random(),v,.86+.12*r.random(),r.random()*6.28,r.uniform(-.5,.9),r.uniform(-.7,.7))
        k.fine=1.
        place(k,'claw',-.06,0,.86,PI,n=n)
def vending(k,i):
    """0: cans and bottles, 1: bags and bars. Shelves behind glass: x -.41 to .19, the first .62 high, .21 apart"""
    c=('#b3141f','#1c4fb8')[i]; dark='#17171f'
    with k.at(VEND[i],F0,IB+.42):
        block(k,.92,.80,1.95); k.box(.84,.06,.70,0,0,0,'dark','#ffffff',.0)
        [k.box(.025,1.86,.76,g*.4475,.06,0,'gloss',c,.008) for g in (-1,1)]; k.box(.92,.17,.78,0,1.80,0,'gloss',c,.018,cut=.4); k.box(.90,1.86,.03,0,.06,-.37,'gloss',c,.004); k.box(.87,.50,.74,0,.06,0,'gloss',c,.010,cut=.4); k.box(.235,1.26,.74,.3275,.55,0,'gloss',c,.008); k.box(.64,.012,.70,-.115,1.79,0,'gloss',dark,.0); k.box(.012,1.24,.68,.206,.56,0,'gloss','#dfe3ee',.0); k.box(.012,1.24,.68,-.430,.56,0,'gloss','#dfe3ee',.0); k.box(.62,1.24,.012,-.112,.56,-.10,'gloss','#e6eaf4',.0)
        pr(k,'vend%d'%i,.62,.147,0,1.885,.3915,lit=True); [pr(k,'vendside%d'%i,.66,1.444,g*.4605,.96,.0,g*PI/2,each=.22) for g in (-1,1)]
        [k.tube([V(g*.452,.075,.384),V(g*.452,1.80,.384)],.008,'chrome','#dfe3e8',6) for g in (-1,1)]; k.box(.905,.012,.008,0,1.797,.386,'chrome','#dfe3e8',.003)
        for j in range(6):         # shelves with coils
            y=.575+j*.205; k.box(.62,.010,.44,-.112,y,.115,'arcsteel','#c3c8d0',.0); k.box(.62,.038,.008,-.112,y-.022,.338,'gloss','#f4f4f8',.001); m=6
            for q in range(m):
                u=-.112-.31+.62*(q+.5)/m; k.box(.026,.018,.001,u,y-.012,.3425,'gloss','#ffe27a',.0,near=True); t=np.linspace(0,1,34 if k.lod==0 else 2)
                if k.lod==0: a=t*2*PI*3.3; k.tube(np.stack([u+.036*np.cos(a),y+.047+.036*np.sin(a),.325-.29*t],1),.0016,'chrome','#cfd3d8',4,cap=False)
                it=(q+j*2)%6
                for d in range(2 if k.lod==0 else 1):
                    with k.at(u,y+.010,.268-d*.088):
                        if i==0:
                            if j==5 or (it==5 and j%2): k.turn([(.0285,0),(.030,.040),(.030,.05)],mat='gloss',col='#cfe8f6',n=14,cap=False); prwrap(k,'water',[(.0302,.050),(.0302,.100)],n=14); k.turn([(.030,.100),(.029,.125),(.018,.146),(.0125,.152),(.0145,.153),(.0145,.166),(0,.167)],mat='gloss',col='#cfe8f6',n=14,cap=False)
                            else: prwrap(k,'can%d'%it,[(.0300,0),(.0330,.012),(.0330,.104),(.0322,.108)],n=16); k.turn([(.0322,.108),(.0275,.118),(.0270,.1215),(.0258,.1175),(0,.1172)],mat='chrome',col='#dfe3e8',n=16,cap=False)
                        elif j%3==2:
                            with k.at(0,.0+.074,0,0,0,PI/2):
                                with k.at(0,0,0,0,PI/2): bar(k,it%4,.140,.052)
                        else:
                            with k.at(0,0,0,k=.90): bag(k,it,.098,.172)
        k.quad((-.43,.545,.372),(.205,.545,.372),(.205,1.79,.372),(-.43,1.79,.372),'glass',n=(0,0,1)); [k.box(.65,.022,.022,-.112,y,.370,'chrome','#cfd3d8',.004) for y in (.53,1.782)]; [k.box(.022,1.25,.022,x_,.54,.370,'chrome','#cfd3d8',.004) for x_ in (-.436,.212)]; [k.tube([V(g,.60,.350),V(g,1.77,.350)],.006,G,'#eef4ff',6) for g in (-.418,.195)]
        # the front below: the flap
        k.box(.60,.215,.012,-.10,.235,.372,'chrome','#cfd3d8',.010); k.box(.55,.165,.010,-.10,.260,.377,'dark','#ffffff',.004); k.box(.545,.155,.008,-.10,.262,.385,'gloss','#26262e',.005,rx=-.10); k.box(.18,.020,.010,-.10,.275,.398,'chrome','#dfe3e8',.004); k.box(.60,.03,.004,-.10,.468,.3725,'gloss','#f4f4f8',.001); [k.box(.70,.006,.006,-.02,.10+j*.022,.372,'dark','#ffffff',.0,near=True) for j in range(5)]
        # keys, slot, screen
        k.box(.185,.86,.012,.3275,.80,.376,'gloss',dark,.006); k.box(.145,.060,.006,.3275,1.56,.3835,'gloss','#06120e',.002); k.box(.120,.028,.002,.3275,1.576,.3870,G,LIME if i else '#5affd0',.0); pr(k,'keypad',.128,.176,.3275,1.42,.3835,lit=True); coinslot(k,.3275,1.13,.383); pr(k,'coin',.11,.055,.3275,1.09,.3835,lit=True); k.box(.085,.060,.030,.3275,.93,.385,'arcsteel','#c3c8d0',.006); k.box(.060,.035,.020,.3275,.942,.396,'dark','#ffffff',.004); k.turn([(.014,0),(.014,.008),(.010,.011),(0,.011)],.3275,.855,.382,'chrome','#dfe3e8',14,rx=PI/2,cap=False)
        lamp(k,-.112,1.70,.29,3.2,.06,'#eaf2ff'); lamp(k,-.112,1.20,.35,2.0,.06,'#eaf2ff'); lamp(k,-.112,.75,.35,1.4,.06,'#eaf2ff'); lamp(k,-.1,1.15,.85,6.5,.15,('#ffd0c8','#c4d6ff')[i]); lamp(k,0,1.90,.62,2.4,.08,('#ff9a8a','#8ab0ff')[i]); place(k,'vending',0,0,.98,PI,n=i)
def jukebox(k):
    """a round-topped jukebox; the turntable in its window belongs to the app: middle .0, 1.02 high, z .10"""
    W='#5a2712'
    with k.at(JUKE[0],F0,JUKE[1]):
        block(k,.95,.62,1.6); o=[(-.44,0),(.44,0),(.44,1.05),*arc(0,1.05,.44,0,PI,25)[1:]]; w=[(-.30,.80),(-.30,1.05),*arc(0,1.05,.30,PI,0,21)[1:-1],(.30,1.05),(.30,.80)]
        P=lambda r,z:[V(-r,.10,z),V(-r,1.05,z)]+[V(p[0],p[1],z) for p in arc(0,1.05,r,PI,0,25)]+[V(r,1.05,z),V(r,.10,z)]
        A_=np.array([[(*p[:2],z) for p in [(-.44,0),(-.44,1.05),*[tuple(q[:2]) for q in arc(0,1.05,.44,PI,0,29)],(.44,1.05),(.44,0)]] for z in (-.27,.20)]); surf(k,A_,'gloss',W,(0,.7,0)); k.shape([(p[0]*.99,p[1]*.995) for p in o],.02,0,0,-.262,'gloss',W,.002); k.shape([(p[0]*.975,p[1]*.985) for p in o],.02,0,0,-.13,'gloss','#1a0f14',.0); k.box(.88,.66,.20,0,.06,.10,'gloss',W,.010); k.box(.90,.075,.50,0,0,0,'gloss','#17120f',.008)
        # three arches of light, chrome between them
        for r,c,q,z in ((.412,AMBER,.024,.222),(.352,PINK,.019,.232)): k.tube(P(r,z),q,G,c,10)
        for r,z in ((.442,.214),(.383,.236),(.322,.242)): k.tube(P(r,z),.009,'chrome','#dfe3e8',8)
        [k.box(.058,.055,.030,g*.412,.36+j*.34,.226,'chrome','#dfe3e8',.010) for g in (-1,1) for j in range(2)]; [k.box(.050,.045,.028,g*.352,.54,.236,'chrome','#dfe3e8',.010) for g in (-1,1)]; k.shape([(-.045,0),(.045,0),(.030,.085),(0,.115),(-.030,.085)],.035,0,1.435,.225,'chrome','#dfe3e8',.008); blob(k,(0,1.470,.246),(.017,.020,.010),G,CYAN,12)
        # the window: its frame, glass, the mechanism behind
        k.quad((-.30,.80,-.10),(.30,.80,-.10),(.30,1.36,-.10),(-.30,1.36,-.10),'gloss','#3a1c5a',n=(0,0,1)); g_=[V(p[0],p[1],.205) for p in [(-.305,.80),(-.305,1.05),*[tuple(q[:2]) for q in arc(0,1.05,.305,PI,0,25)],(.305,1.05),(.305,.80),(-.305,.80)]]; k.tube(g_,.011,'chrome','#e3c98a',8); k.shape([(p[0],p[1]) for p in w],.003,0,0,.215,'glass','#ffffff',.0); k.box(.60,.02,.30,0,.80,.05,'gloss','#2a1420',.004); k.turn([(.145,0),(.150,.004),(.150,.012),(.140,.018),(0,.018)],0,.935,.02,'arcsteel','#c3c8d0',34,cap=False); k.turn([(.055,0),(.045,.03),(.030,.11)],0,.82,.02,'chrome','#dfe3e8',20)
        for j in range(26 if k.lod==0 else 6): u=(-.19-.0045*j) if j<13 else (.19+.0045*(j-13)); k.rod(.085,.085,.0022,u,.930,-.02,'gloss','#121216',22,rz=PI/2) if k.lod==0 else None
        [k.box(.075,.012,.13,g*.215,.83,-.02,'chrome','#cfd3d8',.003) for g in (-1,1)]; k.tube([V(.20,.83,.12),V(.20,.990,.12),V(.13,.998,.09),V(.075,.985,.055)],.0045,'chrome','#dfe3e8',7); pr(k,'jukehead',.42,.094,0,1.235,-.095,lit=True); lamp(k,0,1.24,.12,2.2,.05,'#ffd8b0'); lamp(k,0,.95,.16,1.2,.05,'#ffb0d8')
        # the list and the keys
        with k.at(0,.705,.255,0,-.42): k.box(.60,.18,.030,0,-.065,-.018,'chrome','#dfe3e8',.010); pr(k,'jukelist',.355,.1694,0,.026,-.0018); k.box(.58,.012,.040,0,-.078,-.004,'chrome','#cfd3d8',.004)
        [k.box(.030,.022,.026,-.255+(i%2)*.040,.655+(i//2)*.034,.268-(i//2)*.015,'gloss','#f7f3e8',.005,rx=-.42) for i in range(8)]; [k.box(.030,.022,.026,.215+(i%2)*.040,.655+(i//2)*.034,.268-(i//2)*.015,'gloss',('#ff5a8a','#f7f3e8')[i%2],.005,rx=-.42) for i in range(8)]
        # the loudspeaker: cloth behind a fan of ribs
        k.box(.62,.47,.012,0,.105,.206,'cloth','#a8632a',.0); f=[(-.31,.105),(.31,.105),(.31,.575),(-.31,.575),(-.31,.105)]; k.tube([V(a,b,.216) for a,b in f],.011,'chrome','#e3c98a',8); [k.tube([V(0,.105,.224),V(.30*math.sin(a)*min(1,.31/max(.31,abs(.47*math.tan(a))))*(1 if abs(a)<1.5 else 1),.105+min(.47,.30*abs(1/max(1e-3,math.tan(abs(a))))) if abs(a)>.58 else .575,.224)],.0065,'chrome','#e3c98a',7) for a in np.linspace(-1.25,1.25,11)]; k.turn([(.085,0),(.075,.018),(.03,.028),(0,.030)],0,.105,.214,'chrome','#e3c98a',26,rx=PI/2,cap=False)
        [k.turn([(.030,0),(.034,.02),(.024,.05)],a*.38,-.0,b*.20,'rubber','#17171b',14) for a in (-1,1) for b in (-1,1)]; coinslot(k,.375,.86,.205); [k.box(.0035,.46,.10,g*.4425,.30,.0,'chrome','#cfd3d8',.001) for g in (-1,1)]
        lamp(k,0,1.0,.80,8.,.1,'#ff9a6a'); lamp(k,0,1.62,.35,3.,.1,AMBER); lamp(k,0,.35,.60,3.,.1,PINK); place(k,'jukebox',0,0,.92,PI)
def photobooth(k):
    """the way in is on the right in front; the seat is in the middle, the lens on the left wall inside. The curtain belongs to the app: x .02 to .68 (seen from outside), z .47"""
    wh='#ece8f2'
    with k.at(BOOTH[0],F0,BOOTH[1]):
        b=len(homein.BLOCKS); block(k,.10,1.05,2.1,-.70,0,0); block(k,.06,1.05,2.1,.72,0,0); block(k,1.5,.08,2.1,0,0,-.49); block(k,.74,.12,2.1,-.38,0,.47); [q.append(1) for q in homein.BLOCKS[b:]]; b=len(homein.BLOCKS); block(k,.38,.40,.5,.42,0,-.20)
        k.box(1.52,.05,1.04,0,0,0,'arcsteel','#8d9098',.004,cut=.4); k.box(1.42,.006,.96,0,.05,0,'rubber','#26242e',.0); [k.box(.06,2.02,1.02,g*.72,.05,0,'gloss',wh,.012,cut=.4) for g in (-1,1)]; k.box(1.50,.12,1.04,0,2.00,0,'gloss',wh,.014,cut=.4); k.box(1.50,2.02,.05,0,.05,-.49,'gloss',wh,.01,cut=.4); k.box(.74,2.02,.05,-.38,.05,.48,'gloss',wh,.01,cut=.4); k.box(.05,2.02,.06,.705,.05,.48,'chrome','#cfd3d8',.006); k.box(.72,.16,.05,.35,1.86,.48,'gloss',wh,.01)
        k.box(1.46,.30,.10,0,1.82,.52,'gloss','#a81c5c',.022,cut=.4); pr(k,'photohead',1.34,.254,0,1.97,.5715,lit=True); o=[(a,b_) for a,b_ in rrect(1.44,.30,.03)]; k.tube([V(a,1.97+b_,.572) for a,b_ in [*o,o[0]]],.0085,G,PINK,6,cap=False); lamp(k,0,1.86,.86,5.5,.12,'#ff9ac8')
        # outside: examples, how to, the slot where the pictures come out
        k.box(.40,.60,.014,-.545+.02,1.10,.508,'gloss',BLACK,.006); pr(k,'photostrips',.36,.524,-.525,1.40,.5165,lit=True); pr(k,'photopanel',.22,.272,-.175,1.52,.5065,lit=True); k.box(.13,.30,.030,-.175,.98,.515,'arcsteel','#c3c8d0',.008); k.box(.066,.235,.020,-.175,1.012,.528,'dark','#ffffff',.004); k.box(.090,.016,.006,-.175,1.262,.532,G,'#7dff4a',.002); k.tube([V(-.225,.985,.545),V(-.125,.985,.545)],.005,'chrome','#dfe3e8',6); [k.box(.60,.010,.008,-.38,.20+j*.045,.507,'chrome',(PINK,CYAN,AMBER)[j%3],.003) for j in range(6)]
        [k.box(.012,1.60,.90,g*.7525,.20,0,'gloss',('#a81c5c','#2a6fb0')[g>0],.004) for g in (-1,1)]; pr(k,'photostrips',.62,.902,-.7600,1.02,0,-PI/2); k.tube([V(.02,1.845,.47),V(.70,1.845,.47)],.010,'chrome','#dfe3e8',9)
        # inside: a screen with a ring of light, the seat that turns, a curtain behind the head
        k.box(.05,1.90,.92,-.665,.06,0,'gloss','#d7cfe6',.004); k.box(.02,.52,.62,-.630,.86,-.05,'gloss',BLACK,.012); c=np.linspace(0,2*PI,41); k.tube(np.stack([0*c-.618,1.14+.20*np.cos(c),-.05+.20*np.sin(c)],1),.013,G,'#fff4ea',9,cap=False); k.turn([(.030,0),(.034,.004),(.030,.012),(.022,.014),(.020,.006),(0,.004)],-.622,1.14,-.05,'gloss','#0c0c14',22,rx=PI/2,ry=PI/2,cap=False)
        with k.at(-.618,.90,.18,PI/2): coinslot(k,.0,-.02,.0)
        for j,c_ in enumerate((LIME,PINK)): k.turn([(.024,0),(.024,.008),(.018,.014),(0,.015)],-.618,.93,-.16-j*.09,G,c_,18,rx=PI/2,ry=PI/2,cap=False)
        k.turn([(.115,0),(.120,.008),(.030,.022),(.026,.04),(.026,.40),(.10,.425)],.42,.05,-.20,'chrome','#dfe3e8',30); k.turn([(.155,.425),(.168,.434),(.170,.452),(.160,.476),(.10,.486),(0,.486)],.42,.05,-.20,'arcvinyl','#a82a76',34,cap=False); ring(k,.42,.05+.436,-.20,.166,.005,'chrome','#dfe3e8',36,6)
        m=46; q=np.linspace(0,1,m); surf(k,[np.stack([.675+.012*np.sin(q*70),0*q+h,-.44+.86*q],1) for h in (1.95,1.2,.12)],'cloth','#3a7fc0',(-1,0,0,0)); k.box(.30,.012,.30,.0,1.985,0,G,'#fff0e0',.004); lamp(k,0,1.80,0,9.,.12,'#ffeef2'); lamp(k,-.50,1.14,-.05,5.,.10,'#fff2ea'); lamp(k,.1,.9,.2,1.5,.1,'#ffeef2')
        place(k,'photo',.42,.0,-.20,-PI/2,h=.536); place(k,'photoin',.36,0,.95,PI)
def change(k):
    """coins for all machines"""
    with k.at(CHANGE[0],F0,CHANGE[1],PI):
        block(k,.62,.52,1.75); y='#c98a10'; k.box(.58,.08,.44,0,0,0,'dark','#ffffff',.0); k.box(.62,1.44,.48,0,.06,0,'gloss',y,.022,cut=.4); k.shape([(-.31,0),(.31,0),*[tuple(q[:2]) for q in arc(0,0,.31,0,PI,21)][1:-1]],.46,0,1.50,0,'gloss',y,.018); pr(k,'tokenhead',.50,.1355,0,1.575,.2325,lit=True); a=np.linspace(0,PI,25); k.tube([V(.30*math.cos(q),1.50+.30*math.sin(q),.236) for q in a],.009,G,AMBER,7); [k.tube([V(g*.300,.10,.243),V(g*.300,1.49,.243)],.008,'chrome','#e3c98a',7) for g in (-1,1)]
        [bulb(k,.262*math.cos(q),1.50+.262*math.sin(q),.236,.42,.1) for q in np.linspace(.12,PI-.12,13)]; k.box(.56,.38,.012,0,1.04,.238,'chrome','#cfd3d8',.006); pr(k,'tokenpanel',.53,.348,0,1.23,.2455,lit=True); k.box(.50,.28,.010,0,.70,.240,'arcsteel','#c3c8d0',.006); k.box(.12,.035,.014,-.14,.86,.244,'dark','#ffffff',.004); k.box(.13,.008,.010,-.14,.903,.249,G,LIME,.002); coinslot(k,.13,.80,.2455); k.turn([(.024,0),(.026,.006),(.020,.014),(0,.016)],.02,.79,.246,G,'#ff4a4a',18,rx=PI/2,cap=False)
        k.box(.36,.17,.020,0,.42,.240,'chrome','#cfd3d8',.010); k.box(.31,.12,.010,0,.445,.248,'dark','#ffffff',.004); P=np.array([[(u,.446-.0,.245),(u,.438,.29),(u,.445,.325),(u,.475,.335)] for u in np.linspace(-.15,.15,5)]); surf(k,P,'arcsteel','#c3c8d0',(0,.60,.28))
        r=np.random.default_rng(3)
        for j in range(11):
            with k.at(r.uniform(-.11,.11),.446+.003*(j%3),r.uniform(.268,.305),r.random()*6,r.uniform(-.25,.25),r.uniform(-.2,.2)): token(k)
        lamp(k,0,1.24,.55,3.4,.1,AMBER); lamp(k,0,1.60,.55,2.6,.1,'#ffd890'); lamp(k,0,.62,.45,1.,.05,'#ffe8b0'); place(k,'change',0,0,.80,PI)
def machines(k): [claw(k,x,n,c,s) for n,(x,c,s) in enumerate(CLAWS)]; vending(k,0); vending(k,1); jukebox(k); photobooth(k); change(k)
# ---------------------------------------------------------------- what the app moves
def gantry(k): k.box(.80,.030,.050,0,-.015,0,'chrome','#cfd3d8',.006); [k.box(.035,.050,.085,g*.385,-.025,0,'gloss',BLACK,.008) for g in (-1,1)]; [k.rod(.012,.012,.012,g*.385+.012,-.012,q,'rubber','#17171b',12,rz=PI/2) for g in (-1,1) for q in (-.028,.028)]
def trolley(k): k.box(.110,.055,.100,0,-.050,0,'gloss','#26243a',.012); k.turn([(.026,0),(.028,-.004),(.020,-.022),(.008,-.026)],0,-.049,0,'chrome','#dfe3e8',18,cap=False); k.box(.04,.010,.004,0,-.028,.051,G,LIME,.002); [screw(k,g*.040,-.025,.0505,.005) for g in (-1,1)]
def head(k): k.turn([(.006,.075),(.020,.070),(.034,.052),(.036,.0),(.030,-.018),(.018,-.026),(0,-.028)],mat='chrome',col='#dfe3e8',n=26,cap=False); ring(k,0,.030,0,.0355,.0035,'gloss',PINK,26,6); [k.box(.018,.022,.014,.032*math.sin(a),-.012,.032*math.cos(a),'gloss','#26243a',.004,ry=a) for a in (0,2*PI/3,4*PI/3)]
def prong(k): k.tube([V(0,0,0),V(0,-.010,.030),V(0,-.050,.060),V(0,-.095,.062),V(0,-.128,.040),V(0,-.142,.014)],.0052,'chrome','#dfe3e8',9); k.turn([(.009,-.007),(.009,.007)],0,0,0,'chrome','#cfd3d8',12,rz=PI/2); k.shape([(-.013,-.010),(.013,-.010),(.010,.016),(-.010,.016)],.004,0,-.134,.026,'chrome','#dfe3e8',.001,rx=-1.0)
def stick(k): k.turn([(.0055,0),(.0055,.075)],mat='chrome',col='#dfe3e8',n=10); blob(k,(0,.088,0),.0185,'gloss','#ff2a3a',20)
def button(k): k.turn([(.031,.004),(.031,.016),(.026,.021),(0,.022)],mat='gloss',col='#48e03a',n=26,cap=False)
def record(k):
    k.turn([(.0040,.0),(.0870,.0),(.0880,.0008),(.0870,.0016),(.0340,.0016)],mat='gloss',col='#101014',n=48,cap=False); [ring(k,0,.00165,0,r_,.00035,'gloss','#34343c',40,3) for r_ in np.linspace(.040,.082,9)] if k.lod==0 else None; k.turn([(.0340,.0017),(.0040,.0017)],mat='gloss',col=PINK,n=28,cap=False); [k.box(.030,.0003,.0022,0,.0018,q,'gloss','#ffffff',.0) for q in (-.018,-.013,.015,.020)]
def curtain(k): m=54 if k.lod==0 else 16; q=np.linspace(0,1,m); surf(k,[np.stack([q*.66,0*q+h,(.016+.012*w)*np.sin(q*52+.5*w)],1) for h,w in ((0,0),(-.35,.3),(-.8,.7),(-1.38,1.))],'cloth','#6a1f8c',(0,0,1,0),vary=0); [ring_(k,.03+i*.12,.004,0,.016) for i in range(6)]
def ring_(k,x,y,z,R): c=np.linspace(0,2*PI,17); k.tube(np.stack([0*c+x,y+R*np.cos(c),z+R*np.sin(c)],1),.0022,'chrome','#dfe3e8',5,cap=False)
def paddle(k):
    """turns in a slush tank; its axis is z"""
    k.rod(.007,.007,.31,0,0,-.17,'gloss','#ffffff',10,rx=PI/2); t=np.linspace(0,1,70 if k.lod==0 else 18); [k.tube(np.stack([.088*np.cos(t*9+o),.088*np.sin(t*9+o),-.155+.28*t],1),.0060,'gloss','#ffffff',6) for o in (0,PI)]; [k.tube([V(-.088*math.cos(a),-.088*math.sin(a),z),V(.088*math.cos(a),.088*math.sin(a),z)],.0045,'gloss','#ffffff',5) for z,a in ((-.155,0),(-.015,4.5),(.125,9.))]
def carousel(k): k.rod(.005,.005,.52,0,0,0,'chrome','#dfe3e8',8); [(ring(k,0,h,0,.105,.0035,'chrome','#dfe3e8',30,6),[k.tube([V(0,h,0),V(.105*math.cos(a),h,.105*math.sin(a))],.0025,'chrome','#dfe3e8',5) for a in (0,PI/2,PI,1.5*PI)]) for h in (.24,.47)]
def carousel_(k):
    carousel(k)
    for h in (.24,.47):
        for a in np.linspace(0,2*PI,6)[:-1]:
            with k.at(.112*math.sin(a+h),h-.075,.112*math.cos(a+h),a+h):
                with k.at(0,0,0,0,PI/2): pretzel(k,False)
def sausage(k): m=15 if k.lod==0 else 5; k.tube([V(u,0,0) for u in np.linspace(-.060,.060,m)],.0122,'gloss','#a2431c',14); [blob(k,(g*.060,0,0),.0122,'gloss','#8f3416',12,low=5) for g in (-1,1)]; [k.box(.004,.0014,.010,-.045+i*.018,.0112,0,'gloss','#5a200c',.0005,ry=.5,near=True) for i in range(6)]
PARTS={'ac_gantry':gantry,'ac_trolley':trolley,'ac_head':head,'ac_prong':prong,'ac_stick':stick,'ac_button':button,'ac_record':record,'ac_curtain':curtain,'ac_paddle':paddle,'ac_carousel':carousel_,'ac_sausage':sausage}
