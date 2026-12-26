"""Four-wheeler for two: long wheelbase, raised second seat with a back rest, racks, winch, two lamps. Front is +z in the helper frame (ride.py)."""
import scene
from ride import *
from scene import obj
import dirtbike as D
W=.70; R=.300; TF=.455; TR=.440; RAKE=math.radians(28); AX=V(0,math.cos(RAKE),-math.sin(RAKE)); FW=V(0,math.sin(RAKE),math.cos(RAKE)); HEAD=V(0,.900,.330); H=V(0,1.045,.253)
VIEWS={'left':((5.4,-.0,1.1),(0,0,.58),70),'right':((-5.4,.3,1.1),(0,0,.58),70),'q1':((2.9,-3.1,1.55),(0,0,.55),62),'q2':((-2.6,3.0,1.45),(0,.05,.58),62),'over':((.9,2.1,2.4),(0,-.10,.70),46),'eng':((2.0,-.5,.75),(0,-.0,.45),46)}
def mats():
    scene.MATS.update({'paint':((.012,.095,.34),0,.30,.6,1,0),'stripe':((.80,.80,.78),0,.36,.5,1,0),'frame':((.018,.019,.021),.2,.42,.3,1,0),'gold':((.62,.40,.10),1,.26,0,1,0),'cases':((.17,.172,.178),.85,.44,0,1,0),'rim':((.030,.031,.034),.6,.34,.4,1,0),'seat':((.016,.016,.017),0,.72,0,1,0),'chain':((.24,.20,.13),1,.40,0,1,0),'titan':((.46,.43,.40),1,.33,0,1,0),'moulded':((.022,.022,.023),0,.78,0,1,0),'gauge2':((.02,.05,.10),0,.2,0,1,.3)}); scene.COATR['paint']=.14; scene.COATR['stripe']=.2
def wheel(front):
    hw=.095 if front else .125; r0=.158; q=Mesh(); c=26 if front else 24
    q.merge(knobby(R,hw,r0,[(-.13,.021,.016,0),(.13,.021,.016,.5),(-.47,.021,.015,.5),(.47,.021,.015,0),(-.84,.017,.015,0),(.84,.017,.015,.5)] if front else [(-.12,.030,.015,.12),(.12,.030,.015,.62),(-.45,.028,.015,.28),(.45,.028,.015,.78),(-.82,.024,.016,.44),(.82,.024,.016,.94)],c,.019 if front else .022,.34))
    # wheel with twelve windows, dished to the outside (+x)
    q.merge(revolve([(r0-.008,-hw*.72),(r0+.006,-hw*.84),(r0+.012,-hw*.84),(r0+.012,-hw*.80),(r0-.004,-hw*.62),(r0-.022,-hw*.30),(r0-.022,hw*.30),(r0-.004,hw*.62),(r0+.012,hw*.80),(r0+.012,hw*.84),(r0+.006,hw*.84),(r0-.010,hw*.70),(r0-.030,hw*.34),(r0-.030,-hw*.34)],60,'rim',close=True))
    x=hw*.30; q.merge(revolve([(.034,x+.030),(.060,x+.030),(.074,x+.014),(.074,x+.004),(.034,x+.014)],48,'rim',close=True)); q.merge(revolve([(.118,x-.004),(.132,x+.002),(.132,x-.008),(.118,x-.014)],48,'rim',close=True))
    for k in range(9):
        M=rx(k/9*TAU); q.merge(prism([(-.0135,.066),(.0135,.066),(.0190,.128),(-.0190,.128)],(1,2,0),x-.012,x+.010,'rim',.003).moved(lambda A,M=M:A@M.T))
    q.merge(revolve([(.0005,x+.050),(.024,x+.050),(.030,x+.042),(.031,x+.010)],30,'frame')); 
    for k in range(4): a=(k+.5)/4*TAU; q.merge(bolt((x+.028,.048*math.cos(a),.048*math.sin(a)),r=.0085,h=.012))
    q.merge(disc(.040,.098,-hw*.10,-hw*.10+.004,'steel',44,12)); q.merge(revolve([(.0005,-hw*.55),(.034,-hw*.55),(.040,-hw*.40),(.040,x)],26,'frame')); return q
def arch(z0,R_,yc,a0,a1,n=13): return [(z0+R_*math.sin(a),yc+R_*math.cos(a)) for a in np.linspace(a0,a1,n)]
def front():
    q=Mesh(); q.merge(rod(HEAD-AX*.24,H-AX*.02,.0165,'frame')); q.merge(rod(HEAD+AX*.02,HEAD+AX*.05,.026,'cases'))
    b=[H+V(-.400,.030,-.110),H+V(-.27,.040,-.062),H+V(-.16,.046,-.020),H+V(-.07,.004,0),H,H+V(.07,.004,0),H+V(.16,.046,-.020),H+V(.27,.040,-.062),H+V(.400,.030,-.110)]; q.merge(bar(b,.0115,'frame',14,6)); [q.merge(rod(H+V(s*.034,-.050,.004),H+V(s*.034,.018,0),.017,'cases')) for s in (1,-1)]
    for s in (1,-1):
        a=H+V(s*.280,.0395,-.0655); e=H+V(s*.405,.0296,-.1118); d=(e-a)/np.linalg.norm(e-a); q.merge(rod(a,e,.0168,'rubber',20)); [q.merge(at(rod(-d*.0016,d*.0016,.0183,'rubber',20),a+(e-a)*k)) for k in np.linspace(.04,.97,15)]; q.merge(rod(a-d*.006,a+d*.002,.024,'rubber',22)); q.merge(rod(e-d*.004,e+d*.004,.020,'rubber',20))
        p=H+V(s*.236,.042,-.048); q.merge(box(tuple(p+V(0,.004,.014)),(.046,.034,.044),'frame',.007,3)); q.merge(bar([p+V(0,.002,.034),p+V(s*.05,-.006,.050),p+V(s*.11,-.014,.036),p+V(s*.175,-.020,.010)],[.0075,.0065,.0055,.0068],'steel',10,6,(1.5,.7))); q.merge(bar([p+V(0,0,.02),p+V(-s*.04,-.02,.09),V(s*.06,.93,.44),V(s*.04,.80,.44)],.0042,'shut',7,8))
        q.merge(box(tuple(p+V(-s*.010,.026,.004)),(.012,.008,.010),'red' if s<0 else 'amber',.002,1))
    # pod with the display over the bars
    c=H+V(0,.040,.050); q.merge(loft([sec(c[2]-.045,c[1]-.012,.070,.028,.6,30),sec(c[2]-.010,c[1]+.006,.085,.036,.55,30),sec(c[2]+.040,c[1]-.004,.080,.036,.55,30),sec(c[2]+.075,c[1]-.020,.052,.024,.6,30)],'moulded')); q.merge(box(tuple(c+V(0,.0340,-.034)),(.100,.056,.004),'gauge2',.002,2,rx(1.05))); up=V(0,.4976,.8674)*.056; o_=c+V(.05,.0340,-.034)-up/2; scene.PLANES['gauge2']=((o_[0],-o_[2],o_[1]),(-.100,0,0),(0,-up[2],up[1])); return q
def body():
    q=Mesh(); P=lambda x,zy:[V(x,y,z) for z,y in zy]
    # frame, skid plate, footwells
    both(q,bar([V(.150,.420,.900),V(.160,.260,.560),V(.170,.235,.10),V(.170,.240,-.36),V(.150,.360,-.700),V(.140,.520,-.900)],.0165,'frame',12)); both(q,bar([V(.150,.440,.880),V(.150,.640,.520),V(.120,.760,.300),V(.130,.700,.00),V(.140,.720,-.50),V(.140,.640,-.920)],.0150,'frame',12)); q.merge(prism([(.86,.330),(.60,.215),(-.50,.215),(-.80,.330),(-.80,.340),(-.50,.227),(.60,.227),(.86,.342)],(2,1,0),-.170,.170,'cases'))
    for z in (.50,.05,-.40): q.merge(rod((-.17,.236,z),(.17,.236,z),.014,'frame'))
    for s in (1,-1):
        q.merge(box((s*.335,.318,.010),(.270,.020,.740),'moulded',.008,3)); [q.merge(box((s*.335,.331,z),(.240,.008,.014),'moulded',.003,1)) for z in np.linspace(-.32,.34,16)]; q.merge(bar([V(s*.465,.322,.360),V(s*.478,.330,.300),V(s*.478,.330,-.300),V(s*.465,.322,-.350)],.0130,'frame',10,6)); [q.merge(rod((s*.15,.285,z),(s*.465,.315,z),.012,'frame')) for z in (.24,-.22)]
        # foot pegs: the rider's on the floor, the passenger's raised behind it
        q.merge(box((s*.335,.352,.130),(.170,.026,.052),'steel',.004,2)); [q.merge(box((s*(.265+.0195*k),.367,.130+z),(.005,.010,.006),'steel',.001,1)) for k in range(8) for z in (-.020,.020)]; q.merge(box((s*.345,.385,-.235),(.190,.110,.170),'moulded',.020,4)); q.merge(box((s*.345,.443,-.235),(.160,.010,.130),'rubber',.004,2))
    # engine and belt housing
    q.merge(loft([sec(-.300,.420,.120,.120,.45,32),sec(-.20,.420,.140,.150,.40,32),sec(.12,.415,.140,.150,.40,32),sec(.25,.405,.110,.120,.45,32)],'cases')); 
    c=revolve([(.0005,.030),(.070,.030),(.085,.024),(.100,.020),(.108,0),(.108,-.05)],44,'cases'); q.merge(at(c,(.148,.410,.060))); q.merge(at(c,(.148,.400,-.150))); [q.merge(bolt((.172,.410+.092*math.cos(a),.060+.092*math.sin(a)),r=.006,h=.006)) for a in np.arange(8)/8*TAU]; q.merge(at(c.mirrored(),(-.146,.405,.02)))
    M=rx(.45); O=V(0,.520,.100); [q.merge(box((0,.012+k*.016,0),(.150,.006,.150),'cases',.0028,2).moved(lambda A,k=k:A@M.T+O)) for k in range(7)]; q.merge(rod(O,O+M@V(0,.13,0),.058,'cases',30)); q.merge(box((0,.150,0),(.145,.075,.150),'cases',.016,4).moved(lambda A:A@M.T+O))
    q.merge(bar([V(-.02,.640,.255),V(-.08,.600,.330),V(-.150,.480,.300),V(-.185,.440,.100),V(-.185,.470,-.200),V(-.170,.540,-.500)],.021,'titan',16,8)); a,b=V(-.175,.550,-.52),V(-.185,.600,-.985); d=(b-a)/np.linalg.norm(b-a); q.merge(tube(np.array([a,a+d*.04,a+d*.07,b-d*.05,b-d*.02,b]),[.024,.050,.062,.062,.054,.036],28,'titan')); q.merge(tube(np.array([b-d*.004,b+d*.030]),[.026,.025],20,'shut'))
    # suspension: double arms, springs, drive shafts
    for s in (1,-1):
        for z0,x1,y1 in ((W,TF-.085,R),(-W,TR-.105,R)):
            for y,k in ((-.055,0),(.075,1)):
                q.merge(rod((s*.140,.345+.12*k,z0+.150),(s*x1,y1+y,z0+.012),.0120,'frame')); q.merge(rod((s*.140,.345+.12*k,z0-.150),(s*x1,y1+y,z0-.012),.0120,'frame'))
            q.merge(rod((s*x1,y1-.075,z0),(s*x1,y1+.095,z0),.021,'cases')); q.merge(rod((s*.09,.380,z0),(s*x1,y1,z0),.013,'steel')); q.merge(revolve([(.0005,0),(.030,0),(.026,.02),(.032,.026),(.024,.045),(.030,.052),(.020,.075),(.0005,.078)],20,'rubber').moved(lambda A,z0=z0,s=s:A*V(s,1,1)+V(s*.110,.375,z0)) if s>0 else revolve([(.0005,0),(.030,0),(.026,.02),(.032,.026),(.024,.045),(.030,.052),(.020,.075),(.0005,.078)],20,'rubber').mirrored().moved(lambda A,z0=z0:A+V(-.110,.375,z0)))
            t=(s*.165,.690,z0-.03*(1 if z0>0 else -1)); b_=(s*(x1-.09),y1+.045,z0); q.merge(rod(b_,t,.014,'steel')); q.merge(rod(lerp(V(*b_),V(*t),.52),t,.026,'gold',22)); q.merge(spring(lerp(V(*b_),V(*t),.10),lerp(V(*b_),V(*t),.86),.038,.0068,6.5,'stripe'))
    q.merge(box((0,.385,W),(.170,.140,.200),'cases',.030,4)); q.merge(box((0,.385,-W),(.180,.150,.220),'cases',.030,4)); q.merge(rod((0,.330,-.55),(0,.330,.58),.020,'steel'))
    # tie rods
    [q.merge(rod((s*.05,.420,W-.120),(s*(TF-.100),.330,W-.085),.0085,'steel')) for s in (1,-1)]
    # hood, nose and tank cover
    q.merge(loft([sec(.150,.790,.080,.070,.55,44,.110),sec(.230,.812,.110,.082,.52,44,.140),sec(.330,.815,.135,.085,.50,44,.165),sec(.480,.790,.160,.080,.48,44,.185),sec(.700,.752,.180,.070,.46,44,.195),sec(.860,.705,.178,.066,.46,44,.188),sec(.965,.655,.150,.060,.50,44,.160),sec(1.005,.625,.110,.042,.55,44,.120)],'paint'))
    q.merge(shell([V(-.075,.888,.290),V(-.090,.858,.500),V(-.095,.812,.700),V(-.085,.762,.870)],[V(.075,.888,.290),V(.090,.858,.500),V(.095,.812,.700),V(.085,.762,.870)],'moulded',.004,7,9,.010,(0,1,.1)))
    for s in (1,-1):
        # front fenders: a broad plate over the wheel with a rolled edge, and an inner wall down to the frame
        A=arch(W,.405,.360,1.05,-1.18); i=[V(s*(.155 if z<.95 else .13),y+.045*max(0,math.cos((z-W)*2.2)),z) for z,y in A]; m=[V(s*.575,y-.006,z) for z,y in A]; q.merge(shell(i,m,'paint',.005,3,12,.014,(s*.25,1,0))); q.merge(shell(m,[V(s*.592,y-.040,W+(z-W)*.985) for z,y in A],'paint',.005,3,4,.003,(s,0,0)))
        # flare in dark plastic below the edge
        q.merge(shell([V(s*.590,y-.030,W+(z-W)*.985) for z,y in A],[V(s*.612,y-.062,W+(z-W)*.965) for z,y in A],'moulded',.005,3,4,.004,(s,.3,0)))
        # leg shield between fender and seat
        q.merge(shell([V(s*.155,.800,.300),V(s*.150,.790,.10),V(s*.150,.790,-.10),V(s*.160,.800,-.32)],[V(s*.180,.520,.330),V(s*.185,.480,.10),V(s*.188,.480,-.10),V(s*.200,.520,-.34)],'paint',.005,7,10,.014,(s,0,0))); q.merge(shell([V(s*.178,.690,.180),V(s*.180,.690,.02),V(s*.182,.700,-.16)],[V(s*.196,.610,.210),V(s*.200,.600,.02),V(s*.200,.620,-.20)],'stripe',.003,7,5,.004,(s,0,0)))
        q.merge(shell([V(s*.170,.690,.335),V(s*.330,.690,.335),V(s*.560,.640,.345)],[V(s*.200,.340,.350),V(s*.330,.330,.360),V(s*.470,.330,.365)],'moulded',.005,6,8,.010,(0,0,-1)))
        # rear fenders
        A=arch(-W,.415,.370,1.16,-1.10); i=[V(s*.150,y+.050*max(0,math.cos((z+W)*2.2)),z) for z,y in A]; m=[V(s*.575,y-.004,z) for z,y in A]; q.merge(shell(i,m,'paint',.005,3,12,.014,(s*.25,1,0))); q.merge(shell(m,[V(s*.592,y-.040,-W+(z+W)*.985) for z,y in A],'paint',.005,3,4,.003,(s,0,0))); q.merge(shell([V(s*.590,y-.030,-W+(z+W)*.985) for z,y in A],[V(s*.612,y-.062,-W+(z+W)*.965) for z,y in A],'moulded',.005,3,4,.004,(s,.3,0)))
        q.merge(shell([V(s*.190,.560,-.318),V(s*.330,.560,-.318),V(s*.560,.545,-.325)],[V(s*.200,.335,-.335),V(s*.330,.330,-.345),V(s*.470,.330,-.350)],'moulded',.005,6,8,.008,(0,0,1)))
        # lamps: headlight, signal, tail light
        q.merge(loft([[(s*.262+p[0],p[1],p[2]) for p in sec(.885,.645,.092,.060,.62,32)],[(s*.262+p[0],p[1],p[2]) for p in sec(1.028,.636,.090,.058,.62,32)],[(s*.262+p[0],p[1],p[2]) for p in sec(1.050,.634,.082,.051,.62,32)]],'moulded')); q.merge(loft([[(s*.262+p[0],p[1],p[2]) for p in sec(1.044,.634,.073,.043,.62,32)],[(s*.262+p[0],p[1],p[2]) for p in sec(1.059,.634,.064,.037,.62,32)]],'projector'))
        q.merge(D.ell_((s*.420,.622,1.030),(.036,.018,.024),'amber_L' if s>0 else 'amber_R')); q.merge(loft([[(s*.330+p[0],p[1],p[2]) for p in sec(-1.060,.600,.075,.026,.6,28)],[(s*.330+p[0],p[1],p[2]) for p in sec(-1.086,.600,.068,.022,.6,28)]][::-1],'red')); q.merge(D.ell_((s*.465,.600,-1.060),(.036,.018,.022),'amber_L' if s>0 else 'amber_R'))
        q.merge(box((s*.33,.600,-1.040),(.190,.066,.040),'moulded',.012,3))
    # racks front and back, bumper with winch
    for z0,z1,y,w in ((.480,.960,.905,.330),(-.760,-1.090,.850,.400)):
        q.merge(bar([V(-w,y,z0),V(-w,y,z1),V(w,y,z1),V(w,y,z0)],.0125,'frame',12,1) if False else Mesh()); 
        for x in (-w,w): q.merge(rod((x,y,z0),(x,y,z1),.0125,'frame'))
        for z in np.linspace(z0,z1,5 if z0>0 else 4): q.merge(rod((-w,y,z),(w,y,z),.0125 if z in (z0,z1) else .0095,'frame'))
        for x in (-w*.33,w*.33): q.merge(rod((x,y,z0),(x,y,z1),.0095,'frame'))
        for x in (-w*.75,w*.75): q.merge(rod((x*.70,.700,lerp(z0,z1,.25)),(x,y,lerp(z0,z1,.25)),.0110,'frame')); q.merge(rod((x*.70,.660,lerp(z0,z1,.80)),(x,y,lerp(z0,z1,.80)),.0110,'frame'))
        q.merge(bar([V(-w,y,z1),V(-w*.96,y+.035,z1+(.01 if z1>0 else -.01)),V(w*.96,y+.035,z1+(.01 if z1>0 else -.01)),V(w,y,z1)],.0110,'frame',10,1))
    both(q,bar([V(.120,.280,.860),V(.140,.330,1.040),V(.170,.460,1.085),V(.190,.560,1.060),V(.165,.660,1.000)],.0160,'frame',12)); [q.merge(rod((-x,y,z),(x,y,z),.0160,'frame')) for x,y,z in ((.150,.360,1.062),(.180,.505,1.082))]; q.merge(rod((-.075,.425,.985),(.075,.425,.985),.034,'steel',24)); q.merge(box((0,.425,.965),(.210,.090,.070),'cases',.012,3)); q.merge(box((0,.425,1.075),(.120,.050,.014),'steel',.004,2)); q.merge(at(revolve([(.012,-.004),(.018,0),(.012,.004)],18,'red',close=True),(0,.405,1.095)))
    q.merge(shell([V(-.165,.600,1.010),V(0,.605,1.030),V(.165,.600,1.010)],[V(-.150,.470,1.000),V(0,.470,1.020),V(.150,.470,1.000)],'moulded',.005,6,6,.006,(0,0,1))); [q.merge(rod((-.140,y,1.024),(.140,y,1.024),.004,'cases',8)) for y in (.500,.525,.550,.575)]
    # seat for two with a back rest
    S=[(.205,.868,.070,.030),(.120,.862,.098,.046),(.000,.848,.128,.060),(-.150,.838,.155,.068),(-.270,.846,.162,.074),(-.325,.880,.165,.094),(-.380,.920,.168,.108),(-.500,.928,.172,.108),(-.640,.934,.168,.106),(-.705,.930,.150,.090),(-.730,.915,.120,.060)]; q.merge(loft([sec(z,y-h,w,h,.46,44,w*.94) for z,y,w,h in S],'seat'))
    for z in (.03,-.07,-.17,-.44,-.53,-.62):
        w,y,h=[float(np.interp(-z,[-a[0] for a in S],[a[k] for a in S])) for k in (2,1,3)]; q.merge(tube(np.array(sec(z,y-h,w+.0012,h+.0012,.46,44,w*.94+.0012)[0:23]),.0022,6,'stitch'))
    q.merge(loft([[(p[0],p[2]+1.115,p[1]-.770) for p in sec(z,0,.150,t,.45,40)] for z,t in ((-.115,.016),(-.095,.030),(0,.036),(.085,.030),(.110,.016))],'seat')); [q.merge(bar([V(s*.095,.800,-.735),V(s*.100,.900,-.800),V(s*.100,1.110,-.805)],.0125,'frame',12)) for s in (1,-1)]
    for s in (1,-1): q.merge(bar([V(s*.150,.840,-.350),V(s*.215,.900,-.375),V(s*.225,.935,-.470),V(s*.225,.935,-.600),V(s*.205,.880,-.700),V(s*.150,.800,-.740)],.0115,'frame',12,7)); q.merge(bar([V(s*.2255,.935,-.480),V(s*.2255,.935,-.590)],.0165,'rubber',14))
    q.merge(box((0,.600,-1.030),(.300,.120,.030),'moulded',.010,3)); q.merge(shell([V(-.150,.700,-.800),V(-.150,.690,-.95),V(-.150,.650,-1.050)],[V(.150,.700,-.800),V(.150,.690,-.95),V(.150,.650,-1.050)],'paint',.005,6,8,.010,(0,1,-.2))); q.merge(rod((0,.330,-.90),(0,.330,-1.04),.016,'frame')); q.merge(D.ell_((0,.352,-1.045),(.022,.022,.022),'steel')); 
    return q
def build(part='all'):
    import bpy; mats(); O=[fix(obj('body',world(body())))]; w=lambda p:(p[0],-p[2],p[1]); O.append(fix(obj('steering',world(front()),loc=w(HEAD))))
    for n,x,z,f in (('wheel_FL',TF,W,True),('wheel_FR',-TF,W,True),('wheel_RL',TR,-W,False),('wheel_RR',-TR,-W,False)):
        q=wheel(f); q=q if x>0 else q.mirrored(); O.append(fix(obj(n,world(at(q,(x,R,z))),angle=35,loc=(x,-z,R))))
    q=Mesh(); P=[V(-.1,.545,-1.0475),V(.1,.545,-1.0475),V(.1,.6436,-1.0475),V(-.1,.6436,-1.0475)]; q.add(P,[[0,1,2,3]],'tag_b'); scene.PLANES['tag_b']=((.1,1.0475,.545),(-.2,0,0),(0,0,.0986)); O.append(obj('plate',world(q))); return O
