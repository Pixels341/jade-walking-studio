"""Dirt bike for two, after the picture: white plastics with black and gray print, black frame, bars and rims, silver fork,
flat gray engine, silver spring in the middle. Front is +z in the helper frame (ride.py)."""
import sys, scene
from ride import *
from panel import *
from scene import obj
W=.70; WF=.76; SHIFT=-.03; R=.345; HEAD=V(0,.955,.420); RAKE=math.radians(27); AX=V(0,math.cos(RAKE),-math.sin(RAKE)); FW=V(0,math.sin(RAKE),math.cos(RAKE)); NAME='MUDLARK'
scene.MATS.update({'paint':((.84,.84,.83),0,.30,.6,1,0),'stripe':((.013,.013,.014),0,.32,.5,1,0),'stripe2':((.135,.137,.142),0,.34,.5,1,0),'stripe3':((.40,.405,.41),0,.34,.5,1,0),'stripe4':((.60,.012,.012),0,.34,.5,1,0),'label':((.60,.012,.012),0,.40,.2,1,0),'mark':((.78,.78,.77),0,.42,0,1,0),
 'frame':((.014,.0145,.016),.2,.34,.4,1,0),'tank':((.017,.017,.018),0,.40,.15,1,0),'silver':((.70,.705,.72),.92,.26,.1,1,0),'cases':((.33,.325,.315),.80,.42,0,1,0),'covers':((.44,.435,.42),.80,.36,0,1,0),'rim':((.014,.0145,.016),.4,.30,.4,1,0),'seat':((.014,.014,.015),0,.74,0,1,0),'chain':((.20,.19,.17),1,.40,0,1,0),'heat':((.020,.020,.021),.4,.46,0,1,0)}); scene.COATR['paint']=.14
for n in ('stripe','stripe2','stripe3','stripe4'): scene.COATR[n]=.16
VIEWS={'left':((4.6,-.0,1.0),(0,0,.62),70),'right':((-4.6,.3,1.0),(0,0,.62),70),'q1':((2.9,-3.1,1.55),(0,0,.60),70),'q2':((-2.6,3.0,1.45),(0,.05,.62),70),'over':((.9,1.9,2.2),(0,-.15,.80),52),'eng':((1.9,-.7,.75),(0,-.02,.48),60),'photo':((2.45,-3.55,1.42),(.02,-.03,.60),62),'nose':((.5,-2.2,1.15),(0,-.55,.86),70),'engr':((-1.9,-.6,.70),(0,-.02,.48),60),'side':((2.3,.12,.95),(0,.12,.80),62)}
def ip(x,a,b): i=np.argsort(a); return np.interp(x,np.array(a,float)[i],np.array(b,float)[i])
def title(s,front,rear,high,m,side,chip='stripe4',bold=.30):
    """a word between two points (z,y) of a side. side 1: left, read from front to rear; -1: right, read from rear to front"""
    a,b=(front,rear) if side>0 else (rear,front); t=math.atan2(b[1]-a[1],abs(b[0]-a[0])); out=text(s,a,high,m,-side,t,.28,bold)
    if chip: w=wide(s,high); p=(a[0]-side*w*math.cos(t),a[1]+w*math.sin(t)); u=high*.62; c,k=math.cos(t),math.sin(t); out.append(([(p[0]-side*(x*c-y*k),p[1]+x*k+y*c) for x,y in ((0,0),(u,0),(u*1.28,u),(u*.28,u))],chip))
    return out
def wavy(r0,r1,x0,x1,m,n=168,waves=12,amp=.0045,holes=16,hr=.0052):
    a=np.arange(n)/n*TAU; f=lambda r,x,w:[(x,(r+w*math.cos(waves*t))*math.cos(t),(r+w*math.cos(waves*t))*math.sin(t)) for t in a]; q=grid(np.array([f(r0,x0,-amp*.7),f(r1,x0,amp),f(r1,x1,amp),f(r0,x1,-amp*.7),f(r0,x0,-amp*.7)]),m,closeu=True)
    for k in range(holes):
        for j,rr in enumerate(np.linspace(r0+.014,r1-.013,3)): t=(k+.33*j)/holes*TAU; q.merge(at(revolve([(.0005,-.0012),(hr,-.0012),(hr,x1-x0+.0012),(.0005,x1-x0+.0012)],10,'shut'),(x0,rr*math.cos(t),rr*math.sin(t))))
    return q
def wheel(front):
    hw=.047 if front else .066; r0=.272 if front else .246; q=Mesh(); rows=[(0,.011,.014,0),(-.42,.009,.012,.5),(.42,.009,.012,.5),(-.86,.008,.011,0),(.86,.008,.011,0)] if front else [(-.17,.013,.011,0),(.17,.013,.011,.5),(-.56,.013,.012,.5),(.56,.013,.012,0),(-.92,.010,.012,0),(.92,.010,.012,.5)]
    q.merge(knobby(R,hw,r0,rows,40 if front else 34,.014 if front else .017,.80)); q.merge(rimring(r0-.004,hw*.62)); q.merge(spokes(.034,r0-.012,.028,.006))
    q.merge(revolve([(.012,-.056),(.030,-.056),(.034,-.046),(.034,-.034),(.024,-.026),(.022,0),(.024,.026),(.034,.034),(.034,.046),(.030,.056),(.012,.056)],36,'frame',close=True))
    v=r0-.014; q.merge(rod((0,v,.0),(0,v-.030,.0),.0040,'steel',8)); q.merge(rod((0,v-.028,0),(0,v-.040,0),.0052,'rubber',8))
    if front: q.merge(wavy(.088,.146,.0595,.0635,'steel')); [q.merge(rod((.060,.030*math.cos(a),.030*math.sin(a)),(.0615,.092*math.cos(a+.40),.092*math.sin(a+.40)),.0055,'frame',8)) for a in np.arange(6)/6*TAU]
    else:
        q.merge(wavy(.072,.112,-.064,-.060,'steel',waves=10,holes=12)); [q.merge(rod((-.058,.030*math.cos(a),.030*math.sin(a)),(-.062,.078*math.cos(a+.35),.078*math.sin(a+.35)),.005,'frame',8)) for a in np.arange(6)/6*TAU]
        n=49; pts=[]
        for k in range(n*4): a=k/(n*4)*TAU; r=.106 if k%4 in (0,1) else .098; pts.append((r*math.cos(a),r*math.sin(a)))
        q.merge(prism(pts,(1,2,0),.060,.065,'steel')); q.merge(revolve([(.030,.056),(.070,.056),(.070,.0595),(.030,.0595)],40,'shut',close=True))
        for k in range(6): a=k/6*TAU; q.merge(bolt((.065,.082*math.cos(a),.082*math.sin(a)),r=.005))
    return q
# the front fender: tip, over the wheel, and down behind it
FC=np.array([(1.120,.762),(1.02,.812),(.92,.845),(.75,.870),(.62,.858),(.55,.818),(.485,.715),(.452,.600)]); _c=crom([V(0,y,z) for z,y in FC],10); FB=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(_c,axis=0),axis=1))]); FL=FB[-1]
FHW=lambda b:ip(b,[0,.10,.21,.38,.52,.60,.72,FL],[.026,.060,.078,.088,.078,.068,.066,.060])
def fender(a,b):
    a,b=np.asarray(a,float),np.asarray(b,float); y,z=np.interp(b,FB,_c[:,1]),np.interp(b,FB,_c[:,2]); h=.004; ty,tz=np.interp(b+h,FB,_c[:,1])-np.interp(b-h,FB,_c[:,1]),np.interp(b+h,FB,_c[:,2])-np.interp(b-h,FB,_c[:,2]); l=np.hypot(ty,tz)+1e-9; ny,nz=-tz/l,ty/l; w=np.maximum(.02,FHW(b)); d=-.020*(np.abs(a)/w)**2.4+.006*np.clip(1-np.abs(a)/(.42*w),0,1)
    return np.stack([a,y+ny*d,z+nz*d],-1)
def front():
    q=Mesh(); axle=V(0,R,WF); low=lambda u,x:axle+AX*u+V(x,0,0); top=((HEAD-axle)@AX)+.060
    for s in (1,-1):
        x=.092*s; q.merge(rod(low(-.030,x),low(.055,x),.0275,'frame',26)); q.merge(rod(low(.05,x),low(.330,x),.0222,'steel',24)); q.merge(rod(low(.296,x),low(.330,x),.0315,'shut',26)); q.merge(rod(low(.325,x),low(.372,x),.0300,'silver',28)); q.merge(rod(low(.36,x),low(top+.012,x),.0272,'silver',28)); q.merge(rod(low(top+.008,x),low(top+.020,x),.021,'shut',18)); q.merge(rod(low(top+.018,x),low(top+.024,x),.010,'label',12))
        q.merge(box(tuple(low(.0,x)),(.046,.070,.060),'frame',.012,3,rx(-RAKE)))
        # guard round the lower leg, with the print
        rr=.0375; g=lambda a,b,x=x,s=s:np.stack([x+s*rr*np.sin(np.asarray(a)/rr),R+AX[1]*np.asarray(b)+FW[1]*rr*np.cos(np.asarray(a)/rr),WF+AX[2]*np.asarray(b)+FW[2]*rr*np.cos(np.asarray(a)/rr)],-1)
        out=rnd([(-.018,-.030),(.070,-.030),(.082,.020),(.080,.250),(.056,.330),(.004,.345),(-.020,.300)],.012); dec=checks((-.02,-.03),(.085,-.03),(.085,.045),(-.02,.030),5,4,'stripe')+[([(-.03,.052),(.09,.068),(.09,.076),(-.03,.060)],'stripe2')]+hatch((-.03,.245),(-.03,.36),(.09,.36),(.09,.215),7,'stripe',.8,.25)
        if s>0: dec+=text(NAME,(.048,.082),.034,'stripe',-1,math.pi/2,.2)
        else: dec+=text(NAME,(.014,.082),.034,'stripe',1,math.pi/2,.2)
        q.merge(panel(out,g,'paint',dec,.0035,.011,.002,.008,(s*.7,.3,.7)))
    q.merge(rod(axle-V(.125,0,0),axle+V(.125,0,0),.011,'steel')); q.merge(bolt((.125,R,WF),r=.015,h=.012)); q.merge(bolt((-.125,R,WF),r=.015,h=.012,s=-1))
    for u in (top-.225,top-.012): q.merge(box((0,0,0),(.252,.032,.074),'covers',.010,3).moved(lambda A,u=u:A@np.stack([V(1,0,0),AX,FW],0)+axle+AX*u-FW*.012)); [q.merge(at(rod(-FW*.004,FW*.012,.0045,'steel',8),axle+AX*(u+d)+V(s*.060,0,0)+FW*.022)) for s in (1,-1) for d in (-.008,.008)]
    q.merge(rod(axle+AX*(top-.26)-FW*.040,axle+AX*(top+.02)-FW*.040,.020,'cases'))
    # high bars, crossbar with its pad
    H=axle+AX*(top+.055)-FW*.012; b=[H+V(-.395,.135,-.080),H+V(-.27,.138,-.043),H+V(-.190,.128,-.014),H+V(-.090,.014,.0),H+V(-.05,.0,.0),H+V(0,.0,.0),H+V(.05,.0,.0),H+V(.090,.014,.0),H+V(.190,.128,-.014),H+V(.27,.138,-.043),H+V(.395,.135,-.080)]; q.merge(bar(b,.0118,'frame',16,6)); q.merge(rod(H+V(-.158,.090,-.004),H+V(.158,.090,-.004),.0064,'frame'))
    P=H+V(0,.090,-.004); pr=.0275; q.merge(tube(np.array([P+V(x,0,0) for x in (-.122,-.119,-.112,0,.112,.119,.122)]),[.020,.0255,pr,pr,pr,.0255,.020],26,'rubber')); f_=lambda a,b:np.stack([np.asarray(a),P[1]+(pr+.0012)*np.sin(np.asarray(b)/pr),P[2]+(pr+.0012)*np.cos(np.asarray(b)/pr)],-1)
    q.merge(panel(rnd([(-.105,-.012),(.105,-.012),(.105,.034),(-.105,.034)],.006),f_,'shut',[([(-.10,-.006),(.10,-.006),(.10,-.002),(-.10,-.002)],'mark'),([(-.10,.028),(.10,.028),(.10,.031),(-.10,.031)],'mark')]+text(NAME,(-wide(NAME,.017)/2+.003,.004),.017,'mark',1,0,.28,.34),.0014,.010,.0004,.004,(0,.3,1)))
    [q.merge(box(tuple(H+V(s*.038,-.012,0)),(.034,.062,.046),'covers',.007,3)) for s in (1,-1)]
    for s in (1,-1):
        a=H+V(s*.275,.1372,-.0448); e=H+V(s*.402,.1348,-.0815); d=(e-a)/np.linalg.norm(e-a); q.merge(rod(a,e,.0160,'rubber',20)); [q.merge(at(rod(-d*.0022,d*.0022,.0182,'rubber',20),a+(e-a)*k)) for k in np.linspace(.05,.96,12)]; q.merge(rod(a-d*.006,a+d*.003,.026,'rubber',24)); q.merge(rod(e-d*.004,e+d*.004,.0200,'rubber',20))
        p=H+V(s*.232,.139,-.033); q.merge(box(tuple(p+V(0,.002,.012)),(.034,.030,.040),'covers',.007,3)); q.merge(bar([p+V(0,.002,.034),p+V(s*.05,-.003,.057),p+V(s*.11,-.010,.054),p+V(s*.178,-.016,.036)],[.0078,.0068,.0058,.0070],'silver',10,6,(1.6,.7))); q.merge(at(ell_((0,0,0),(.0085,.0085,.0085),'silver',12,8,2),p+V(s*.182,-.0165,.034)))
        if s<0: q.merge(rod(p+V(.045,.012,.030),p+V(-.020,.012,.030),.0135,'covers',18)); q.merge(box(tuple(p+V(.020,.034,.028)),(.050,.026,.034),'frame',.005,2)); q.merge(rod(p+V(-.036,-.002,-.006),p+V(-.022,-.002,-.010),.024,'frame',20))
        q.merge(bar([p+V(-s*.010,.004,.040),p+V(-s*.055,.030,.085),p+V(-s*.120,-.010,.120),V(s*.060,1.00,.540),V(s*.040,.86,.500)] if s>0 else [p+V(.050,.012,.032),p+V(.090,.030,.075),V(-.070,1.120,.520),V(.050,1.02,.535),V(.098,.93,.505)],.0040,'rubber',8,8))
    # brake hose down the left leg, caliper
    q.merge(bar([V(.098,.93,.505),low(.50,.115)+FW*.030,low(.33,.128)+FW*.012,low(.16,.134)-FW*.012,V(.112,R+.115,WF-.085),V(.082,R+.105,WF-.098)],.0040,'rubber',8,8)); q.merge(box((.064,R+.088,WF-.108),(.054,.082,.050),'covers',.011,3,rx(-.75))); q.merge(box((.082,R+.040,WF-.060),(.018,.080,.030),'cases',.005,2,rx(-.75)))
    # speedometer behind the number plate
    c=V(0,1.115,.485); q.merge(box(tuple(c),(.105,.062,.034),'frame',.012,4,rx(.62))); g_=c+V(0,.0152,-.0109); q.merge(box(tuple(g_),(.088,.044,.002),'gauge2',.001,1,rx(.62))); up=V(0,.8139,.5810)*.044; o_=g_+V(.044,0,0)-up/2; scene.PLANES['gauge2']=((o_[0],-(o_[2]+SHIFT),o_[1]),(-.088,0,0),(0,-up[2],up[1])); q.merge(rod(c+V(0,-.022,-.008),H+V(0,.004,.02),.009,'frame'))
    # number plate with a slim lamp
    C=V(0,.962,.590); pl=lambda a,b:np.stack([np.asarray(a),C[1]+AX[1]*np.asarray(b)-FW[1]*(2.6*np.asarray(a)**2),C[2]+AX[2]*np.asarray(b)-FW[2]*(2.6*np.asarray(a)**2)],-1)
    out=rnd([(-.066,-.112),(.066,-.112),(.106,-.020),(.116,.045),(.082,.104),(-.082,.104),(-.116,.045),(-.106,-.020)],.016); dec=[([(-.13,.062),(.13,.062),(.13,.12),(-.13,.12)],'stripe2'),([(-.13,.070),(.13,.070),(.13,.074),(-.13,.074)],'paint')]
    for s in (1,-1): dec+=[([(s*.13,.052),(s*.034,.040),(s*.026,.016),(s*.13,.010)],'stripe'),([(s*.13,.003),(s*.040,.006),(s*.052,-.010),(s*.13,-.024)],'stripe3')]+[([(s*.13,.084+.007*k),(s*(.040+.012*k),.084+.007*k),(s*(.043+.012*k),.087+.007*k),(s*.13,.087+.007*k)],'stripe') for k in range(3)]
    dec+=text(NAME,(-wide(NAME,.021)/2+.002,-.062),.021,'stripe',1,0,.28)+[([(-.020,-.082),(.022,-.082),(.024,-.076),(-.018,-.076)],'stripe4')]; q.merge(panel(out,pl,'paint',dec,.004,.012,.004,.012,(0,.4,1)))
    n=9; xs=np.linspace(-.050,.050,n); strip=lambda h,d:[pl(xs,np.full(n,b))+FW*d for b in (-h,h)]; lo,hi=strip(.0130,.0065); lo+=AX*.026; hi+=AX*.026; q.merge(shell(list(hi),list(lo),'shut',.008,2,4,.002,(0,.3,1))); lo,hi=strip(.0072,.0100); lo+=AX*.026; hi+=AX*.026; q.merge(shell(list(hi),list(lo),'projector',.003,2,4,.0016,(0,.3,1)))
    for s in (1,-1): q.merge(ell_((0,0,0),(.007,.007,.005),'led_L' if s>0 else 'led_R',12,8,2).moved(lambda A,s=s:A+pl(s*.060,.026)+FW*.006)); q.merge(rod(low(top-.10,s*.080)+FW*.02,pl(s*.070,.010)-FW*.004,.006,'frame',10)); q.merge(at(ell_((0,0,0),(.024,.011,.014),'amber_L' if s>0 else 'amber_R'),V(s*.150,.905,.545))); q.merge(rod(V(s*.100,.905,.505),V(s*.136,.905,.538),.0052,'rubber',10))
    # fender
    bb=np.linspace(0,FL,26); w=FHW(bb); out=[(x,b) for x,b in zip(w,bb)]+[(-x,b) for x,b in zip(w[::-1],bb[::-1])]; dec=checks((-.08,.012),(.08,.012),(.11,.150),(-.11,.150),6,5,'stripe')+[([(-.02,.0),(.02,.0),(.02,.012),(-.02,.012)],'stripe')]
    for s in (1,-1): dec+=[([(s*.030,.150),(s*.10,.150),(s*.10,.40),(s*.070,.40)],'stripe2'),([(s*.022,.158),(s*.026,.158),(s*.066,.42),(s*.060,.42)],'stripe')]+[([(s*.10,.17+.03*k),(s*(.045+.006*k),.17+.03*k),(s*(.046+.006*k),.180+.03*k),(s*.10,.180+.03*k)],'stripe') for k in range(6)]
    q.merge(panel(out,fender,'paint',dec,.0042,.014,.005,.012,(0,1,.2))); [q.merge(rod(fender(s*.045,.44)-V(0,.004,0),low(top-.225,s*.045),.010,'frame',12)) for s in (1,-1)]
    return q
def ell_(c,r,m,nu=22,nv=14,p=2.2):
    f=lambda t:math.copysign(abs(t)**(2/p),t); return grid(np.array([[(c[0]+r[0]*f(math.cos(t))*f(math.cos(a)),c[1]+r[1]*f(math.cos(t))*f(math.sin(a)),c[2]+r[2]*f(math.sin(t))) for a in np.arange(nu)/nu*TAU] for t in np.linspace(-math.pi/2,math.pi/2,nv)]),m,closeu=True)
def body():
    q=Mesh(); q.merge(rod(HEAD-AX*.115,HEAD+AX*.035,.034,'frame',28))
    # frame: one big tube under the tank, two down behind the engine, rails under the seat
    q.merge(bar([V(0,.890,.440),V(0,.870,.330),V(0,.838,.160),V(0,.815,.020)],[.026,.028,.028,.026],'frame',18,7)); q.merge(rod((-.066,.815,.015),(.066,.815,.015),.020,'frame'))
    both(q,bar([V(.060,.815,.020),V(.088,.765,-.075),V(.105,.660,-.130),V(.104,.520,-.120),V(.095,.400,-.090),V(.088,.325,-.070)],.0185,'frame',14,7)); both(q,bar([V(.020,.862,.395),V(.052,.745,.330),V(.068,.640,.225),V(.066,.548,.130)],.0105,'frame',12)); both(q,bar([V(.066,.800,.02),V(.080,.812,-.15),V(.084,.822,-.42),V(.072,.868,-.66),V(.046,.905,-.82)],.0125,'frame',12)); both(q,bar([V(.104,.600,-.132),V(.094,.690,-.34),V(.082,.812,-.56)],.0110,'frame',12)); q.merge(rod((-.10,.43,-.12),(.10,.43,-.12),.020,'steel')); q.merge(rod((-.09,.812,-.30),(.09,.812,-.30),.010,'frame'))
    # engine: cases, round covers, cylinder lying forward
    q.merge(loft([sec(-.100,.455,.070,.075,.5,32),sec(-.068,.450,.096,.104,.42,32),sec(.060,.445,.104,.108,.40,32),sec(.150,.450,.100,.098,.42,32),sec(.185,.458,.082,.080,.5,32)],'cases'))
    c=revolve([(.0005,.046),(.030,.046),(.046,.042),(.050,.036),(.078,.034),(.092,.026),(.097,.012),(.097,-.012)],52,'covers'); q.merge(at(c,(.094,.452,-.012))); q.merge(at(revolve([(.0005,.003),(.016,.003),(.018,0)],24,'cases'),(.140,.470,-.004)))
    D=text('125',(0,0),.020,'label',-1,0,.2,.34); w=wide('125',.020); q.merge(panel([(w*.62,-.006),(-w*.62,-.006),(-w*.62,.026),(w*.62,.026)],lambda a,b:np.stack([np.full(np.shape(a),.1412),.418+np.asarray(b),-.012+np.asarray(a)],-1),'covers',[([(z+w/2-.004,y) for z,y in P],m) for P,m in D],.002,.010,.0004,.003,(1,0,0)))
    for k in range(6): a=k/6*TAU+.3; q.merge(bolt((.118,.452+.090*math.cos(a),-.012+.090*math.sin(a)),r=.0055,h=.006))
    q.merge(at(revolve([(.0005,.030),(.034,.030),(.040,.024),(.042,-.01)],36,'covers'),(.094,.470,.112))); q.merge(at(revolve([(.0005,.0),(.008,.0)],12,'shut'),(.1245,.470,.112)))
    c=revolve([(.0005,.040),(.052,.040),(.064,.034),(.088,.030),(.098,.020),(.100,-.012)],52,'covers').mirrored(); q.merge(at(c,(-.094,.450,.000))); q.merge(at(revolve([(.0005,.034),(.040,.034),(.050,.026),(.052,-.01)],40,'covers').mirrored(),(-.094,.425,.098)))
    for k in range(8): a=k/8*TAU; q.merge(bolt((-.121,.450+.094*math.cos(a),.094*math.sin(a)),r=.0055,h=.006,s=-1))
    M=rx(-math.radians(8)); O=V(0,.475,.150); put=lambda g:g.moved(lambda A:A@M.T+O)
    q.merge(put(rod((0,0,0),(0,0,.120),.052,'cases',30))); [q.merge(put(box((0,0,.022+k*.0125),(.142-.001*k,.140-.001*k,.0050),'cases',.0024,2))) for k in range(7)]
    q.merge(put(box((0,0,.142),(.138,.136,.060),'covers',.012,4))); q.merge(put(box((0,0,.184),(.112,.112,.036),'covers',.012,4))); [q.merge(put(rod((0,s*.040,.176),(0,s*.040,.216),.024,'covers',24))) for s in (1,-1)]; [q.merge(put(rod((0,s*.040,.214),(0,s*.040,.222),.017,'cases',6))) for s in (1,-1)]
    q.merge(put(at(revolve([(.0005,.026),(.034,.026),(.040,.020),(.042,-.01)],36,'covers'),(.066,0,.146)))); [q.merge(put(bolt((.090,.030*math.cos(a),.146+.030*math.sin(a)),r=.004,h=.004))) for a in (.5,2.6,4.7)]
    # spark plug, intake, carburettor and the black filter with its red rim
    q.merge(put(rod((-.066,-.010,.150),(-.105,-.016,.160),.0095,'mark',12))); q.merge(put(bar([V(-.100,-.015,.159),V(-.128,.010,.150),V(-.110,.130,.090),V(-.040,.300,.040)],.0048,'rubber',8)))
    q.merge(bar([V(.012,.560,.285),V(.020,.622,.270),V(.034,.650,.215),V(.040,.655,.170)],[.021,.020,.019,.020],'silver',18,8)); q.merge(at(rod((0,0,-.005),(0,0,.005),.027,'covers',20),(.040,.655,.172)))
    q.merge(box((.042,.655,.128),(.052,.070,.064),'covers',.010,3)); q.merge(rod((.042,.690,.128),(.042,.728,.128),.021,'covers',20)); q.merge(rod((.042,.728,.128),(.042,.738,.128),.016,'frame',16)); q.merge(rod((.042,.622,.128),(.042,.590,.128),.020,'cases',18)); q.merge(rod((.066,.640,.128),(.082,.640,.128),.0085,'mark',10)); q.merge(bar([V(.042,.736,.128),V(.050,.800,.150),V(.040,.880,.300),V(.030,.93,.40)],.0036,'rubber',7)); q.merge(bar([V(.060,.615,.120),V(.090,.600,.100),V(.088,.700,.080),V(.070,.790,.100)],.0040,'mark',7))
    q.merge(rod((.044,.655,.100),(.062,.655,.060),.024,'rubber',20)); hx=[(-.052,-.034),(-.034,-.056),(.034,-.056),(.052,-.034),(.052,.034),(.034,.056),(-.034,.056),(-.052,.034)]; F_=V(.108,.652,.030); q.merge(prism([(F_[1]+b*1.12,F_[2]+a) for a,b in hx],(1,2,0),.070,.128,'shut',.006)); q.merge(prism([(F_[1]+b*1.20,F_[2]+a*1.10) for a,b in hx],(1,2,0),.110,.121,'label',.002)); [q.merge(box((.1295,F_[1]-.036+.018*k,F_[2]),(.004,.007,.066),'frame',.0016,1)) for k in range(5)]
    # exhaust: down out of the head, back along the right side and up to a slim muffler
    ex=[put(rod((0,-.05,.150),(0,-.052,.150),.01,'heat')).P[0]*0+V(-.010,.405,.318),V(-.022,.345,.340),V(-.070,.300,.305),V(-.128,.318,.215),V(-.146,.360,.090),V(-.150,.440,-.060),V(-.146,.545,-.190),V(-.128,.625,-.330)]; q.merge(bar(ex,[.019,.020,.020,.020,.020,.020,.021,.022],'heat',18,8)); q.merge(rod(V(-.010,.425,.312),V(-.012,.392,.322),.027,'steel',20))
    a,b=V(-.126,.618,-.31),V(-.116,.742,-.80); d=(b-a)/np.linalg.norm(b-a); q.merge(tube(np.array([a,a+d*.05,a+d*.085,b-d*.05,b-d*.02,b]),[.023,.034,.043,.043,.038,.028],28,'heat',sq=(1.0,1.0))); q.merge(tube(np.array([b-d*.002,b+d*.022]),[.018,.018],20,'steel')); [q.merge(rod(a+d*u,a+d*(u+.012),.0445,'steel',28)) for u in (.10,.44)]; q.merge(rod(a+d*.27+V(.0,.030,0),V(-.090,.812,-.560),.008,'frame'))
    q.merge(shell([V(-.170,.418,.030),V(-.174,.478,-.05),V(-.170,.555,-.14)],[V(-.168,.372,.030),V(-.174,.426,-.06),V(-.171,.505,-.150)],'covers',.0025,6,6,.008,(-1,0,0)))
    # skid plate with slots
    sk=lambda a,b:np.stack([np.asarray(a),ip(np.asarray(b),[-.12,.0,.16,.27,.36],[.318,.300,.292,.302,.352])+.34*np.clip(np.abs(np.asarray(a))-.070,0,1),np.asarray(b)],-1); q.merge(panel(rnd([(-.070,-.12),(.070,-.12),(.098,-.04),(.098,.24),(.062,.36),(-.062,.36),(-.098,.24),(-.098,-.04)],.02),sk,'frame',[(seg((s*(.022+.0*k),.10+.045*k),(s*.062,.085+.045*k),.010),'shut') for s in (1,-1) for k in range(4)],.004,.018,.002,.01,(0,-1,.2)))
    both(q,rod((.060,.300,.02),(.074,.360,.02),.008,'frame',10))
    # tank between the panels, cap with its hose
    q.merge(loft([sec(.430,.885,.040,.040,.6,40,.034),sec(.375,.905,.092,.070,.56,40,.078),sec(.270,.912,.122,.083,.54,40,.112),sec(.140,.896,.116,.080,.56,40,.108),sec(.040,.862,.086,.062,.60,40,.084)],'tank')); q.merge(at(revolve([(.0005,.026),(.026,.026),(.033,.021),(.034,0)],26,'frame','y'),(0,.990,.265))); [q.merge(box((.0325*math.cos(t),1.004,.265+.0325*math.sin(t)),(.005,.020,.005),'frame',.001,1)) for t in np.arange(12)/12*TAU]; q.merge(bar([V(0,1.014,.265),V(.002,1.050,.268),V(.004,1.082,.262)],.0036,'rubber',8)); q.merge(rod((.004,1.080,.262),(.005,1.106,.260),.0062,'silver',10))
    # what hangs under the tank: its belly on both sides of the frame, the coil, wires and the fuel hose
    both(q,loft([sec(.415,.800,.024,.050,.6,24,.018),sec(.375,.775,.034,.082,.55,24,.026),sec(.300,.770,.038,.090,.55,24,.030),sec(.200,.785,.036,.070,.55,24,.028),sec(.110,.800,.030,.045,.6,24,.022)],'tank').moved(lambda A:A+V(.082,0,0)))
    q.merge(box((.0,.735,-.010),(.110,.085,.100),'tank',.012,3)); q.merge(box((-.062,.700,.105),(.044,.052,.070),'frame',.008,3)); q.merge(rod((.080,.705,.255),(.080,.722,.255),.012,'covers',14)); q.merge(bar([V(.080,.705,.255),V(.078,.672,.235),V(.060,.668,.185),V(.046,.672,.150)],.0050,'rubber',8)); q.merge(bar([V(-.050,.690,.080),V(-.075,.630,.090),V(-.070,.575,.040),V(-.060,.545,.000)],.0055,'rubber',8)); q.merge(bar([V(.030,.860,.430),V(.060,.790,.400),V(.072,.700,.330),V(.060,.620,.265),V(.030,.585,.215)],.0060,'rubber',8)); q.merge(bar([V(.050,.800,.030),V(.086,.720,.020),V(.092,.600,-.050),V(.085,.545,-.075)],.0050,'rubber',8))
    S=[(.215,.972,.056,.022),(.150,.965,.070,.040),(.040,.925,.084,.052),(-.10,.902,.098,.056),(-.24,.905,.112,.058),(-.345,.922,.116,.060),(-.46,.938,.116,.058),(-.60,.948,.108,.054),(-.700,.950,.088,.044),(-.735,.946,.060,.028)]; q.merge(loft([sec(z,y-h,w,h,.50,44,w*.88) for z,y,w,h in S],'seat'))
    # printed panels
    X=lambda z,y:ip(z,[-.06,.10,.25,.35,.44,.51],[.118,.143,.166,.178,.178,.170])-1.0*np.clip(y-.82,0,1)**2-.5*np.clip(.80-y,0,1)**2; Y=lambda z,y:ip(z,[-.80,-.64,-.50,-.32,-.15,.0],[.092,.110,.126,.139,.136,.122])-.75*np.clip(y-.80,0,1)**2-.40*np.clip(.76-y,0,1)**2
    for s in (1,-1):
        f=lambda z,y,s=s:np.stack([s*X(np.asarray(z),np.asarray(y)),np.asarray(y)*1.,np.asarray(z)*1.],-1); g=lambda z,y,s=s:np.stack([s*Y(np.asarray(z),np.asarray(y)),np.asarray(y)*1.,np.asarray(z)*1.],-1)
        out=rnd([(.400,.985),(.470,.905),(.505,.850),(.475,.800),(.435,.770),(.425,.700),(.382,.695),(.375,.770),(.345,.812),(.250,.812),(.10,.800),(-.04,.800),(-.055,.835),(.05,.872),(.16,.905),(.29,.955),(.352,.888),(.382,.985)],[.008,.012,.012,.012,.012,.012,.012,.012,.02,.02,.02,.012,.012,.02,.03,.012,.010,.006])
        dec=[([(.52,.86),(.36,.852),(.10,.826),(-.06,.816),(-.06,.809),(.10,.816),(.36,.838),(.52,.842)],'stripe'),([(.350,.872),(.300,.960),(.16,.912),(.03,.872),(-.01,.846),(.12,.846),(.34,.864)],'stripe3')]+hatch((.386,.985),(.476,.908),(.505,.868),(.366,.868),8,'stripe',.80,.30)+hatch((.372,.700),(.372,.800),(.480,.800),(.440,.700),7,'stripe2',.70,.25)+title(NAME,(.322,.876),(.118,.856),.027,'stripe',s)
        q.merge(panel(out,f,'paint',dec,.0045,.013,.004,.012,(s,0,0)))
        out=rnd([(-.005,.842),(-.15,.838),(-.32,.852),(-.50,.885),(-.64,.918),(-.80,.938),(-.78,.918),(-.655,.872),(-.625,.800),(-.585,.752),(-.40,.690),(-.215,.628),(-.150,.625),(-.128,.655),(-.125,.735),(-.085,.790),(-.02,.812)],[.008,.03,.03,.03,.03,.004,.01,.02,.02,.02,.03,.02,.015,.02,.03,.03,.01])
        dec=[([(-.29,.856),(-.50,.892),(-.66,.926),(-.80,.945),(-.66,.876),(-.46,.822),(-.29,.796)],'stripe2'),([(-.27,.784),(-.46,.808),(-.66,.866),(-.66,.852),(-.45,.790),(-.27,.772)],'stripe')]+hatch((-.30,.850),(-.30,.800),(-.50,.832),(-.62,.915),6,'stripe',.55,.20)+checks((-.02,.786),(-.29,.780),(-.29,.856),(-.0,.850),10,3,'stripe')+[([(-.13,.752),(-.30,.752),(-.44,.770),(-.62,.822),(-.62,.810),(-.44,.752),(-.30,.734),(-.13,.734)],'stripe3')]+title(NAME,(-.205,.655),(-.375,.708),.025,'stripe',s)
        q.merge(panel(out,g,'paint',dec,.0045,.013,.004,.012,(s,0,0))); [q.merge(bolt((s*(float(Y(z,y))+.0005),y,z),r=.0065,h=.003,s=s)) for z,y in ((-.150,.648),(-.60,.775),(.0-.045,.822))]; q.merge(bolt((s*(float(X(.405,.722))+.0005),.722,.405),r=.0065,h=.003,s=s))
        # grab handles for the second one
        q.merge(bar([V(s*.100,.880,-.40),V(s*.144,.905,-.44),V(s*.150,.920,-.55),V(s*.120,.915,-.70),V(s*.080,.905,-.74)],.0088,'frame',12,7))
    # tail
    tw=lambda z:ip(z,[-1.03,-.98,-.86,-.72,-.60,-.52],[.020,.046,.082,.100,.092,.086]); ty=lambda z:ip(z,[-1.03,-.86,-.72,-.60,-.52],[.990,.955,.930,.905,.888]); tail=lambda a,b:np.stack([np.asarray(a)*1.,ty(np.asarray(b))-.020*(np.abs(np.asarray(a))/np.maximum(.02,tw(np.asarray(b))))**2.2+.005*np.clip(1-np.abs(np.asarray(a))/.03,0,1),np.asarray(b)*1.],-1)
    zz=np.linspace(-.52,-1.03,18); out=[(float(tw(z)),z) for z in zz]+[(-float(tw(z)),z) for z in zz[::-1]]; dec=[([(-.022,-.70),(.022,-.70),(.012,-.98),(-.012,-.98)],'stripe')]
    for s in (1,-1): dec+=[([(s*.034,-.70),(s*.11,-.70),(s*.11,-.80),(s*.024,-.97)],'stripe2'),([(s*.11,-.83),(s*.11,-.85),(s*.036,-.975),(s*.031,-.975)],'stripe')]
    q.merge(panel(out,tail,'paint',dec,.0045,.014,.005,.012,(0,1,0))); q.merge(shell([V(-.060,.878,-.56),V(0,.880,-.56),V(.060,.878,-.56)],[V(-.055,.935,-.90),V(0,.937,-.90),V(.055,.935,-.90)],'shut',.004,5,8,0,(0,-1,0)))
    # swingarm with its print, spring, axle
    both(q,loft([[(.092+dx*.5,y*.5+.430,-.10) for dx,y in [(p[0],p[1]) for p in sec(0,0,.026,.070,.5,20)]],[(.090+p[0]*.5,.402+p[1]*.55,-.38) for p in sec(0,0,.028,.066,.45,20)],[(.090+p[0]*.5,.355+p[1]*.55,-.66) for p in sec(0,0,.028,.056,.45,20)],[(.090+p[0]*.5,.345+p[1]*.55,-.745) for p in sec(0,0,.026,.046,.45,20)]],'silver')); q.merge(box((0,.405,-.235),(.150,.050,.050),'silver',.010,3))
    for s in (1,-1): my=lambda z:ip(z,[-.10,-.38,-.66,-.745],[.430,.402,.355,.345]); arm=lambda z,y,s=s:np.stack([np.full(np.shape(z),s*.1062),my(np.asarray(z))+np.asarray(y),np.asarray(z)*1.],-1); q.merge(panel(rnd([(-.20,-.024),(-.20,.024),(-.69,.022),(-.70,-.018)],.010),arm,'paint',hatch((-.42,-.03),(-.70,-.03),(-.70,.03),(-.46,.03),12,'stripe',.70,.35)+title(NAME,(-.225,-.011),(-.40,-.011),.022,'stripe',s),.0024,.013,.0016,.006,(s,0,0)))
    q.merge(rod((-.118,R,-W),(.118,R,-W),.011,'steel')); [q.merge(bolt((s*.116,R,-W),r=.016,h=.013,s=s)) for s in (1,-1)]; [q.merge(box((s*.112,R,-W+.004),(.008,.040,.070),'frame',.004,2)) for s in (1,-1)]; q.merge(box((-.074,R+.045,-W+.110),(.034,.060,.060),'covers',.009,3))
    q.merge(rod((0,.455,-.205),(0,.735,-.065),.013,'steel')); q.merge(rod((0,.640,-.112),(0,.745,-.060),.027,'covers',22)); q.merge(rod((0,.478,-.194),(0,.490,-.188),.044,'silver',26)); q.merge(rod((0,.690,-.088),(0,.702,-.082),.044,'silver',26)); q.merge(spring((0,.484,-.191),(0,.696,-.085),.038,.0066,6.2,'silver',10))
    n=60; ch=[]; f,rf=V(.0625,.398,-.060),.030; r_,rr=V(.0625,R,-W),.103
    for t in np.linspace(-math.pi/2,math.pi/2,9): ch.append(f+V(0,-rf*math.sin(-t)*1,rf*math.cos(t)))
    ch=[f+V(0,rf*math.sin(t),rf*math.cos(t)) for t in np.linspace(-1.35,1.75,10)]+[r_+V(0,rr*math.sin(t),rr*math.cos(t)) for t in np.linspace(1.75,2*math.pi-1.35,26)]; ch.append(ch[0]); ch=np.array(ch); Ln=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(ch,axis=0),axis=1))]); K=int(Ln[-1]/.0135)
    for k in range(K):
        u=(k+.5)/K*Ln[-1]; p=np.array([np.interp(u,Ln,ch[:,i]) for i in range(3)]); e=np.array([np.interp((u+.004)%Ln[-1],Ln,ch[:,i]) for i in range(3)])-p; a=math.atan2(-e[1],e[2]); q.merge(box((0,0,0),(.0105 if k%2 else .0075,.0092,.0130),'chain',.0016,1).moved(lambda A,a=a,p=p:A@rx(a).T+p))
    q.merge(revolve([(.012,-.004),(.028,-.004),(.028,.004),(.012,.004)],26,'steel',close=True).moved(lambda A:A+f)); q.merge(shell([V(.083,.435,.0),V(.085,.455,-.07),V(.082,.440,-.13)],[V(.083,.375,.0),V(.085,.350,-.07),V(.082,.375,-.13)],'frame',.004,6,5,.006,(1,0,0))); q.merge(box((.0625,.258,-.58),(.026,.075,.070),'frame',.008,2)); q.merge(rod((.0625,.290,-.58),(.088,.350,-.58),.007,'frame'))
    # foot pegs for two, pedals, kick lever
    for s in (1,-1):
        q.merge(rod((s*.095,.345,-.075),(s*.140,.345,-.075),.013,'frame')); q.merge(box((s*.185,.348,-.075),(.090,.016,.050),'frame',.003,2)); [q.merge(box((s*(.150+.0145*k),.359,-.075+z),(.005,.010,.006),'steel',.001,1)) for k in range(6) for z in (-.020,.020)]
        q.merge(bar([V(s*.100,.640,-.235),V(s*.112,.540,-.345),V(s*.125,.475,-.42)],.0100,'frame',10)); q.merge(box((s*.180,.480,-.425),(.095,.018,.036),'rubber',.005,2)); q.merge(rod((s*.120,.478,-.425),(s*.150,.480,-.425),.009,'steel'))
    q.merge(bar([V(.112,.360,.030),V(.140,.345,.070),V(.146,.355,.130)],.0060,'steel',9)); q.merge(rod((.142,.356,.132),(.184,.356,.132),.009,'rubber')); q.merge(bar([V(-.112,.335,-.05),V(-.156,.310,.030),V(-.164,.325,.110)],.0070,'steel',9)); q.merge(box((-.174,.330,.118),(.040,.012,.030),'steel',.003,2))
    q.merge(rod((-.110,.470,-.055),(-.152,.470,-.055),.012,'steel',16)); q.merge(bar([V(-.150,.470,-.055),V(-.170,.530,-.085),V(-.172,.600,-.120)],[.0095,.0080,.0085],'steel',12)); q.merge(rod((-.160,.606,-.123),(-.215,.612,-.120),.0085,'rubber',14))
    # tail lamp, signals, plate
    q.merge(loft([sec(-.955,.954,.040,.011,.6,24),sec(-.985,.957,.044,.012,.6,24),sec(-1.000,.958,.038,.010,.6,24)],'red')); q.merge(shell([V(-.034,.944,-.905),V(0,.946,-.908),V(.034,.944,-.905)],[V(-.026,.835,-.944),V(0,.835,-.948),V(.026,.835,-.944)],'shut',.004,4,6,0,(0,0,-1))); q.merge(shell([V(-.080,.836,-.9445),V(0,.836,-.9485),V(.080,.836,-.9445)],[V(-.080,.728,-.978),V(0,.728,-.982),V(.080,.728,-.978)],'shut',.004,4,5,0,(0,0,-1)))
    for s in (1,-1): q.merge(rod((s*.050,.890,-.930),(s*.105,.890,-.938),.0055,'rubber')); q.merge(ell_((s*.126,.890,-.940),(.024,.011,.014),'amber_L' if s>0 else 'amber_R'))
    return q
def stand(): q=rod((.095,.285,-.110),(.150,.235,-.360),.0105,'frame'); q.merge(rod((.150,.235,-.360),(.158,.230,-.400),.017,'frame',14)); return q
def build(part='all'):
    scene.MATS['gauge2']=((.02,.05,.10),0,.2,0,1,.3); mv=lambda q:world(at(q,(0,0,SHIFT))); O=[fix(obj('body',mv(body())))]
    w=lambda p:(p[0],-(p[2]+SHIFT),p[1]); O.append(fix(obj('steering',mv(front()),loc=w(HEAD)))); O.append(fix(obj('stand',mv(stand()),loc=w((.095,.285,-.110)))))
    for n,z,f in (('wheel_FL',WF+SHIFT,True),('wheel_RL',-W+SHIFT,False)): O.append(fix(obj(n,world(at(wheel(f),(0,R,z))),angle=35,loc=(0,-z,R))))
    import bpy; tag=__import__('tag'); q=Mesh(); u=lambda a,b:V(a,.790+b*.985,-.9635-b*-.17+0*a); 
    P=[V(-.089,.738,-.9845),V(.089,.738,-.9845),V(.089,.828,-.9580),V(-.089,.828,-.9580)]; q.add(P,[[0,1,2,3]],'tag_b'); scene.PLANES['tag_b']=((.089,.9845-SHIFT,.738),(-.178,0,0),(0,-.0265,.090)); o=obj('plate',mv(q)); O.append(o)
    for n,z in (('wheel_FR',WF+SHIFT),('wheel_RR',-W+SHIFT)): e=bpy.data.objects.new(n,None); e.location=(0,-z,R); bpy.context.scene.collection.objects.link(e); O.append(e)
    return O
