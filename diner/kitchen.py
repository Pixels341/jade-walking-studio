"""Everything along the back wall: refrigerator, sink, coffee, shakes, soda, toast, pies, grill, fryer, dishes, menu boards."""
from furn import *
F=2.44; W=Y-.012; TOP=.92           # front edge of the work top, the wall, its height
def knob(x,y,z,m='black',r=.020,d=.022): return one([lathe([(0,0),(r,0),(r,d*.7),(r*.86,d),(0,d)],m,16).moved(lambda A:A@rx(math.pi/2).T+V(x,y,z)),box((x,y-d-.001,z+r*.45),(.003,.003,r*.8),'white',.0005,1)])
def panel(x0,x1,z0,z1,m='steel',y=F+.03,handle='bar'):
    p=Pile(); p+=slab(x0+.004,x1-.004,y-.020,y,z0+.004,z1-.004,m,.004)
    if handle=='bar': xm=(x0+x1)/2; w=min(.16,(x1-x0)*.4); z=z1-.055; p+=[tube([(xm-w/2,y-.045,z),(xm,y-.047,z),(xm+w/2,y-.045,z)],.007,10,'chrome'),hrod((xm-w/2,y-.045,z),(xm-w/2,y-.018,z),.006,'chrome',8),hrod((xm+w/2,y-.045,z),(xm+w/2,y-.018,z),.006,'chrome',8)]
    return p
def base(x0,x1,kinds):
    """steel cabinets with doors or drawers, and a top with a turned-up back"""
    p=Pile(); p+=[slab(x0,x1,F+.03,W,.10,TOP-.03,'steel',.003),slab(x0+.02,x1-.02,F+.09,W,0,.10,'black'),slab(x0-.005,x1+.005,F-.012,W,TOP-.03,TOP,'steel',.007),slab(x0-.005,x1+.005,W-.022,W,TOP,TOP+.10,'steel',.005)]
    n=len(kinds); w=(x1-x0)/n
    for i,k in enumerate(kinds):
        a,b=x0+i*w,x0+(i+1)*w
        if k=='d': p+=panel(a,b,.11,TOP-.035)
        elif k=='3': 
            for j in range(3): p+=panel(a,b,.11+j*.258,.11+(j+1)*.258)
        elif k=='v':
            p+=slab(a+.01,b-.01,F+.008,F+.03,.12,TOP-.045,'steel',.003)
            for j in range(9): p+=slab(a+.05,b-.05,F+.002,F+.012,.20+j*.045,.222+j*.045,'dark',.002)
        elif k=='o': pass
    return p
def fridge():
    p=Pile(); x0,x1,z1=-8.18,-7.22,2.02; m='ecream'; p+=[slab(x0,x1,F+.02,W,.10,z1,m,.03),slab(x0+.04,x1-.04,F+.10,W-.05,0,.10,'black')]
    xm=(x0+x1)/2
    for a,b,s in ((x0,xm,1),(xm,x1,-1)):
        for z0,zt in ((.16,1.02),(1.04,1.96)):
            p+=[prism(rounded(b-a-.012,zt-z0,.045,6,((a+b)/2,(z0+zt)/2)),(0,2,1),F-.045,F+.018,m,.014),prism(rounded(b-a-.03,zt-z0-.018,.04,5,((a+b)/2,(z0+zt)/2)),(0,2,1),F+.010,F+.026,'rubber')]
            hx=b-.055 if s>0 else a+.055; zm=(z0+zt)/2+(.10 if z0<1 else -.10); p+=[box((hx,F-.062,zm),(.035,.030,.13),'chrome',.010,3),tube(crom([(hx,F-.075,zm+.045),(hx-s*.02,F-.095,zm+.04),(hx-s*.075,F-.100,zm+.03),(hx-s*.12,F-.096,zm+.02)],4),.009,12,'chrome',sq=(1.2,.8))]
            ex=a+.02 if s>0 else b-.02
            for z in (z0+.12,zt-.12): p+=[box((ex,F-.055,z),(.030,.022,.085),'chrome',.007,2)]
    p+=[slab(xm-.10,xm+.10,F-.050,F-.046,1.90,1.935,'chrome',.002)] if False else Pile(); p+=[slab(x0+.02,x1-.02,F+.05,W-.02,z1,z1+.16,'steel',.01)]
    for i in range(12): p+=[slab(x0+.08+i*.07,x0+.12+i*.07,F+.045,F+.052,z1+.03,z1+.13,'dark',.001)]
    for x in (x0+.06,x1-.06): p+=[cyl(.03,0,.10,'chrome',(x,F+.07),14)]
    return p
def sink():
    p=Pile(); a,b=-7.12,-6.06; p+=base(a,b,'dd') if False else Pile(); x0,x1=a,b
    # work top as a frame round two bowls
    bowls=[(-7.04,-6.62),(-6.56,-6.14)]; y0,y1=F+.09,W-.12
    p+=[slab(x0,x1,F+.03,W,.10,.60,'steel',.003),slab(x0+.02,x1-.02,F+.09,W,0,.10,'black'),slab(x0,x1,F+.03,F+.045,.60,TOP-.03,'steel',.002),slab(x0-.005,x1+.005,W-.022,W,TOP,TOP+.22,'steel',.005)]; p+=panel(x0,(x0+x1)/2,.11,TOP-.04); p+=panel((x0+x1)/2,x1,.11,TOP-.04)
    p+=[slab(x0-.005,x1+.005,F-.012,y0,TOP-.03,TOP,'steel',.006),slab(x0-.005,x1+.005,y1,W,TOP-.03,TOP,'steel',.006)]
    for u,v in ((x0-.005,bowls[0][0]),(bowls[0][1],bowls[1][0]),(bowls[1][1],x1+.005)): p+=slab(u,v,y0-.001,y1+.001,TOP-.03,TOP,'steel',.0)
    for u,v in bowls:
        R0=rounded(v-u,y1-y0,.05,5,((u+v)/2,(y0+y1)/2)); R1=rounded(v-u-.05,y1-y0-.05,.06,5,((u+v)/2,(y0+y1)/2)); R2=rounded(v-u-.14,y1-y0-.14,.05,5,((u+v)/2,(y0+y1)/2)); q=grid([[(x,y,z) for x,y in L] for L,z in ((R0,TOP),(R0,TOP-.01),(R1,TOP-.24),(R2,TOP-.265))],'steel',closeu=True,flip=True); q.F.append([3*len(R0)+i for i in range(len(R0))]); q.M.append('steel'); p+=q
        p+=lathe([(0,.0),(.035,0),(.045,.004),(.045,.006)],'chrome',20,((u+v)/2,(y0+y1)/2,TOP-.264)); 
        for s in range(4): t=(s+1)*(v-u)/5; 
    # tap with a long swinging spout
    c=(x0+x1)/2; yb=W-.055; p+=[box((c,yb,TOP+.020),(.26,.05,.035),'chrome',.012,3),tube(crom([(c,yb,TOP+.03),(c,yb,TOP+.20),(c,yb-.02,TOP+.29),(c,yb-.10,TOP+.335),(c,yb-.19,TOP+.30),(c,yb-.21,TOP+.235)],5),.0125,14,'chrome'),lathe([(0,0),(.016,0),(.018,.02),(.015,.024)],'chrome',14,(c,yb-.212,TOP+.215))]
    for s,m in ((-1,'plasticred'),(1,'eaqua')): p+=[lathe([(.014,0),(.016,.03),(.012,.045),(0,.047)],'chrome',14,(c+s*.10,yb,TOP+.035)),tube([(c+s*.10,yb,TOP+.075),(c+s*.10,yb-.03,TOP+.080),(c+s*.10,yb-.07,TOP+.082)],.007,10,'chrome'),lathe([(0,0),(.006,0),(.006,.002),(0,.002)],m,10,(c+s*.10,yb,TOP+.083))]
    # rack of clean plates and glasses upside down
    for i in range(7): p+=lathe([(0,0),(.105,.012),(.11,.018),(.105,.020),(0,.006)],'china',24).moved(lambda A,i=i:A@ry(math.radians(78)).T+V(x0-.0+1.12+.0+i*.032 if False else -6.0+i*.034,W-.22,TOP+.125))
    p+=[tube(crom([(-6.06,W-.33+t*.22,TOP+.03) for t in (0,.5,1)],2),.004,6,'chrome')]
    for y in (W-.32,W-.12):
        for z in (.018,.075): p+=hrod((-6.05,y,TOP+z),(-5.76,y,TOP+z),.0035,'chrome',8)
    p+=[box((x0+.09,W-.20,TOP+.025),(.10,.065,.045),'plasticyel',.012,2)]
    # towel on the door
    p+=grid([[(x,F-.018-.004*math.sin(x*90),z) for x in np.linspace(-6.50,-6.28,14)] for z in np.linspace(.50,.80,4)],'paper'); p+=grid([[(x,F-.036-.004*math.sin(x*90),z) for x in np.linspace(-6.50,-6.28,14)] for z in np.linspace(.46,.82,4)],'paper'); return p
def urn():
    """twin coffee urn with sight glasses and taps"""
    p=Pile(); x=-5.30; y=W-.24; z=TOP; p+=[prism(rounded(.86,.40,.05,5,(x,y)),(0,1,2),z+.05,z+.10,'chrome',.008)]
    for sx in (-1,1):
        for sy in (-1,1): p+=lathe([(.018,0),(.014,.012),(.018,.05)],'chrome',12,(x+sx*.36,y+sy*.15,z))
    for s in (-1,1):
        c=x+s*.215; p+=[lathe([(.175,.10),(.182,.105),(.182,.125),(.172,.135),(.172,.50),(.178,.505),(.178,.525),(.165,.535)],'steel',36,(c,y,z)),lathe([(.182,.108),(.186,.112),(.186,.122),(.182,.126)],'chrome',36,(c,y,z)),lathe([(.166,.533),(.162,.55),(.12,.60),(.06,.625),(.022,.632),(.018,.645),(.028,.658),(.026,.672),(0,.680)],'chrome',36,(c,y,z))]
        f=y-.176; p+=[tube([(c+.085,f+.012,z+.17),(c+.085,f-.018,z+.17),(c+.085,f-.020,z+.19)],.008,8,'chrome'),tube([(c+.085,f-.020,z+.18),(c+.085,f-.020,z+.30),(c+.085,f-.020,z+.46)],.0085,10,'ware'),tube([(c+.085,f-.020,z+.185),(c+.085,f-.020,z+.28),(c+.085,f-.020,z+(.40 if s<0 else .33))],.0055,8,'coffee'),tube([(c+.085,f-.020,z+.45),(c+.085,f-.018,z+.47),(c+.085,f+.012,z+.47)],.008,8,'chrome')]
        # tap
        t=z+.19; p+=[tube([(c,f+.01,t),(c,f-.03,t),(c,f-.055,t)],.013,12,'chrome'),lathe([(.0,-.035),(.010,-.035),(.014,-.01),(.014,.018),(.008,.024),(.007,.040)],'chrome',14,(c,f-.055,t)),box((c,f-.060,t+.065),(.016,.016,.055),'black',.006,2)]
    p+=[pic('coffee',(x-.085,y-.182,z+.40),(.17,0,0),(0,0,.053),'print')] if False else Pile()
    for s in (-1,1): p+=[lathe([(0,0),(.040,0),(.042,.004),(0,.006)],'chrome',24).moved(lambda A,s=s:A@rx(math.pi/2).T+V(x+s*.215-.075,y-.150-.006,z+.36)) if False else Pile()]
    p+=[slab(x-.26,x+.26,F+.02,F+.13,z,z+.022,'chrome',.004)]+[slab(x-.245+i*.0325,x-.225+i*.0325,F+.03,F+.12,z+.021,z+.0235,'dark',.0006) for i in range(15)]
    p+=[slab(x-.16,x+.16,W-.02,W-.008,z+.72,z+.82,'black',.003),pic('coffee',(x-.155,W-.0205,z+.722),(.31,0,0),(0,0,.096),'print')]
    return p
def pots():
    """glass coffee pots on a warmer"""
    p=Pile(); x=-4.70; y=W-.22; z=TOP; p+=[prism(rounded(.40,.26,.03,4,(x,y)),(0,1,2),z,z+.07,'chrome',.008)]; p+=[knob(x+s*.09,y-.131,z+.035,'black',.014,.018) for s in (-1,1)]
    for s,m in ((-1,'coffee'),(1,'coffee')):
        c=(x+s*.10,y,z+.072); p+=[cyl(.075,z+.07,z+.074,'iron',c[:2],24),lathe([(0,.003),(.066,.003),(.080,.030),(.080,.060),(.060,.10),(0,.10)],m,26,c),lathe([(0,0),(.068,0),(.083,.028),(.083,.062),(.062,.104),(.044,.128),(.046,.150),(.054,.160)],'ware',26,c),lathe([(.046,.128),(.049,.130),(.049,.142),(.046,.144)],'chrome',24,c),tube(crom([(c[0],y-.05,c[2]+.136),(c[0],y-.09,c[2]+.142),(c[0],y-.125,c[2]+.115),(c[0],y-.115,c[2]+.05)],4),.0085,10,'black' if s<0 else 'plasticred')]
    return p
def mixer():
    """three-spindle shake mixer with steel cups"""
    p=Pile(); x=-3.95; y=W-.20; z=TOP; p+=[prism(rounded(.50,.27,.05,5,(x,y)),(0,1,2),z,z+.035,'chrome',.008),prism(rounded(.46,.11,.045,5,(x,y+.085)),(0,1,2),z+.035,z+.36,'eaqua',.01),prism(rounded(.48,.25,.06,6,(x,y+.01)),(0,1,2),z+.34,z+.46,'eaqua',.030),prism(rounded(.485,.255,.06,6,(x,y+.01)),(0,1,2),z+.375,z+.390,'chrome',.003)]
    p+=[pic('mixer',(x-.10,y-.1165,z+.397),(.20,0,0),(0,0,.045),'print')]
    for i in (-1,0,1):
        c=x+i*.155; p+=[lathe([(.0,.0),(.014,.0),(.020,.02),(.020,.05)],'chrome',14,(c,y-.045,z+.30)),hrod((c,y-.045,z+.30),(c,y-.045,z+.10),.003,'chrome',6),lathe([(0,0),(.013,.001),(.013,.004),(0,.006)],'chrome',12,(c,y-.045,z+.098))]
        p+=[lathe([(0,0),(.038,0),(.041,.004),(.050,.15),(.053,.155),(.050,.158),(.046,.15),(.038,.01),(0,.008)],'steel',24,(c,y-.045,z+.050)),lathe([(0,0),(.034,0),(.036,.012),(.030,.015)],'chrome',20,(c,y-.045,z+.035)),knob(c,y-.120,z+.363,'white' if False else 'black',.010,.014)]
    return p
def fountain():
    """soda fountain: chrome tower with four taps and a drip tray"""
    p=Pile(); x=-3.02; y=W-.17; z=TOP; w=.62; p+=[prism(rounded(w,.20,.05,6,(x,y)),(0,1,2),z,z+.44,'steel',.012),prism(rounded(w+.02,.22,.055,6,(x,y)),(0,1,2),z+.40,z+.45,'chrome',.012),prism(rounded(w+.02,.22,.055,6,(x,y)),(0,1,2),z,z+.03,'chrome',.008)]
    for zz in (.055,.070,.085): p+=[tube([(px,py,z+zz) for px,py in rounded(w+.004,.204,.05,6,(x,y))+rounded(w+.004,.204,.05,6,(x,y))[:1]],.004,6,'chrome')]
    p+=[pic('syrup',(x-.25,y-.1008,z+.265),(.50,0,0),(0,0,.12) if False else (0,0,.115),'printlit')]
    for i in range(4):
        c=x-.1875+i*.125; f=y-.10; t=z+.225; p+=[lathe([(0,0),(.022,0),(.022,.004),(.012,.008)],'chrome',16).moved(lambda A,c=c,f=f,t=t:A@rx(math.pi/2).T+V(c,f,t)),tube(crom([(c,f,t),(c,f-.045,t),(c,f-.065,t-.012),(c,f-.068,t-.055)],4),.0095,12,'chrome'),tube([(c,f-.045,t+.005),(c,f-.052,t+.03),(c,f-.062,t+.055)],.0045,8,'chrome'),lathe([(0,-.013),(.009,-.011),(.013,0),(.009,.011),(0,.013)],['plasticred','plasticyel','cherry','wood'][i],14,(c,f-.064,t+.064))]
    p+=[slab(x-.30,x+.30,F+.03,y-.105,z,z+.028,'chrome',.004)]+[slab(x-.285+i*.0305,x-.268+i*.0305,F+.045,y-.12,z+.027,z+.0295,'dark',.0006) for i in range(19)]
    # glasses beside it, straws
    for a in range(3):
        for b in range(3): p+=tumbler(.15,.036,flare=1.05).at(x-.52+a*.082,W-.30+b*.085,z)
    p+=[lathe([(0,.0),(.040,0),(.040,.18),(.043,.185)],'ware',20,(x+.40,W-.16,z)),lathe([(0,0),(.046,0),(.046,.012),(.040,.016)],'chrome',20,(x+.40,W-.16,z)),lathe([(.0415,.180),(.045,.184),(.030,.205),(.010,.212),(.012,.225),(0,.235)],'chrome',20,(x+.40,W-.16,z))]
    r=np.random.default_rng(3)
    for i in range(26): a=r.random()*6.28; q=.030*math.sqrt(r.random()); p+=tube([(x+.40+q*math.cos(a),W-.16+q*math.sin(a),z+.008+.0*i),(x+.40+q*math.cos(a+.3),W-.16+q*math.sin(a+.3),z+.09),(x+.40+q*1.05*math.cos(a+.5),W-.16+q*math.sin(a+.5),z+.176)],.0027,5,['straw','plasticred'][i%2])
    return p
def toaster():
    p=Pile(); x=-2.02; y=W-.21; z=TOP; p+=[prism(rounded(.30,.20,.05,6,(x,y)),(0,1,2),z+.018,z+.20,'chrome',.022),prism(rounded(.31,.21,.055,6,(x,y)),(0,1,2),z+.006,z+.030,'black',.006)]
    for s in (-1,1): p+=[slab(x-.105,x+.105,y+s*.040-.014,y+s*.040+.014,z+.1995,z+.2010,'dark',.0004),prism(rounded(.10,.10,.022,4,(x,z+.195)),(0,2,1),y+s*.040-.006,y+s*.040+.006,'crust',.003)]
    p+=[slab(x-.158,x-.150,y-.012,y+.012,z+.05,z+.17,'dark',.001),box((x-.170,y,z+.150),(.030,.034,.016),'black',.005,2),knob(x+.09,y-.10,z+.06,'black',.012,.014)]
    # loaf and jam
    p+=[prism(rounded(.12,.115,.03,5,(x+.34,z+.062)),(0,2,1),y-.13,y+.10,'bun',.012)]
    for i,m in enumerate(('cherry','apple','plasticyel')): c=(x-.34+i*.075,W-.14); p+=[lathe([(0,.002),(.026,.002),(.026,.055),(0,.055)],m,16,(*c,z)),lathe([(0,0),(.029,0),(.030,.004),(.030,.060),(.025,.068)],'ware',16,(*c,z)),lathe([(.027,.064),(.028,.066),(.028,.080),(.024,.083),(0,.083)],'chrome',18,(*c,z))]
    return p
def pie(kind='apple',cut=0,r=.115):
    """a pie in its tin, with a piece missing if wanted"""
    p=Pile(); n=48; a0=cut; A=[a0+(2*math.pi-a0)*i/n for i in range(n+1)]; full=cut==0
    p+=lathe([(0,0),(r*.74,0),(r,.030),(r*1.06,.031),(r*1.06,.033),(r*.99,.0325),(r*.72,.004),(0,.004)],'steel',40)
    P=[(r*.985,.031),(r*1.045,.034),(r*1.05,.042),(r*1.0,.048),(r*.94,.046),(r*.80,.052),(r*.5,.060),(r*.2,.062),(.0005,.062)]
    def ring(k,q,a): w=1+.018*math.sin(a*26)*(k<5); return (q[0]*w*math.cos(a),q[0]*w*math.sin(a),q[1]+(.0025*math.sin(a*26) if 1<=k<=4 else 0))
    p+=grid([[ring(k,q,a) for a in A] for k,q in enumerate(P)],'crust')
    if not full:
        for a,f in ((A[0],1),(A[-1],-1)):
            L=[(q[0]*math.cos(a),q[0]*math.sin(a),q[1]) for q in P[::-1]]; B=[(math.hypot(x,y)*.0+min(math.hypot(x,y),r*.97)*math.cos(a),min(math.hypot(x,y),r*.97)*math.sin(a),max(.005,.005+(math.hypot(x,y)/r-.72)*.095)) for x,y,z in L]; M=[(b[0],b[1],z-.007) for b,(x,y,z) in zip(B,L)]; p+=grid([B,M],'cherry' if kind=='cherry' else 'apple',flip=f<0); p+=grid([M,L],'crust',flip=f<0)
    if kind=='cherry':
        for i in range(7): p+=lathe([(0,0),(.009,.001),(.0085,.004),(0,.006)],'cherry',10,(.055*math.cos(i*.9+a0+.35),.055*math.sin(i*.9+a0+.35),.0575)) if i<6 else Pile()
    else:
        for i in range(5):
            a=a0+.4+i*(6.28-a0)/5.6; p+=slab(-.022,.022,-.0022,.0022,.0575,.0605,'apple',.0008).moved(lambda A,a=a:A@rz(a).T+V(.055*math.cos(a),.055*math.sin(a),0))
    return p
def dome(r=.15,h=.17): return one([lathe([(r,0),(r+.003,.003),(r,h*.45),(r*.86,h*.72),(r*.55,h*.92),(r*.2,h*.99),(.012,h)],'ware',36),lathe([(.012,h),(.008,h+.012),(.016,h+.022),(.014,h+.034),(0,h+.038)],'chrome',16)])
def stand(h=.12,r=.16): return one(lathe([(0,0),(.075,0),(.078,.005),(.03,.018),(.014,.04),(.014,h-.03),(.05,h-.008),(r,h-.004),(r+.004,h),(r+.004,h+.010),(r,h+.004),(0,h)],'china',36))
def donut(m='bun',ice='pink'):
    p=Pile(); p+=revolve([(.030+.0165*math.cos(a),.0165+.0165*math.sin(a)*.95) for a in np.arange(14)/14*6.283],24,m,'z',close=True)
    if ice: p+=grid([[((.030+.0175*math.cos(a)*(1+.0*b))*math.cos(b),(.030+.0175*math.cos(a))*math.sin(b),.0168+.0170*math.sin(a)-(.002*math.sin(7*b) if j in(0,8) else 0)) for b in np.arange(28)/28*6.283] for j,a in enumerate(np.linspace(-.05,math.pi+.05,9))],ice,closeu=True)
    return p
def piecase():
    """glass case with three shelves of pies and cakes"""
    p=Pile(); x0,x1=-1.52,-.36; y0,y1=F+.12,W-.05; z=TOP; h=.62; p+=[slab(x0,x1,y0,y1,z,z+.05,'chrome',.006),slab(x0,x1,y0,y1,z+h-.03,z+h,'chrome',.006)]
    for x in (x0+.010,x1-.010):
        for y in (y0+.010,y1-.010): p+=slab(x-.010,x+.010,y-.010,y+.010,z+.04,z+h-.02,'chrome',.002)
    g=Pile(); H1=(x0,x1,z+.05,z+h-.03); g+=pane(1,y0+.006,H1); g+=pane(0,x0+.006,(y0,y1,z+.05,z+h-.03)); g+=pane(0,x1-.006,(y0,y1,z+.05,z+h-.03)); p+=slab(x0+.02,x1-.02,y1-.008,y1-.004,z+.05,z+h-.03,'steel',.0)
    r=np.random.default_rng(9)
    for k,zz in enumerate((.055,.235,.415)):
        if k: g+=slab(x0+.015,x1-.015,y0+.02,y1-.01,z+zz-.012,z+zz-.006,'glass',.0); 
        if k: p+=[bar((x0+.012,y0+.02,z+zz-.009),(x1-.012,y0+.02,z+zz-.009),.006,.012,'chrome',.002)]
        for i in range(4):
            c=(x0+.165+i*.277,(y0+y1)/2+.01,z+zz-(.0055 if k else 0)); t=(i+k*2)%4
            if t==0: p+=pie('apple',0).at(*c,r.random()*6)
            elif t==1: p+=pie('cherry',1.1).at(*c,-1.9-.2*r.random())
            elif t==2:
                p+=lathe([(0,0),(.12,0),(.125,.006),(.118,.007),(0,.004)],'china',30,c); p+=[donut('bun',['pink','cola','cream'][j%3]).at(c[0]+.062*math.cos(j*1.2566),c[1]+.062*math.sin(j*1.2566),c[2]+.005,j) for j in range(5)]
            else: p+=[lathe([(0,0),(.12,0),(.125,.006),(.118,.007),(0,.004)],'china',30,c),lathe([(.088,.005),(.090,.007),(.092,.03),(.090,.068),(.082,.077),(.05,.079),(0,.079)],'cream' if k!=1 else 'cola',36,c)]+[lathe([(0,0),(.010,0),(.009,.008),(.003,.014),(0,.015)],'cream' if k==1 else 'cherry',10,(c[0]+.068*math.cos(j*.785),c[1]+.068*math.sin(j*.785),c[2]+.077)) for j in range(8)]
    lit=one([tube([(x0+.05,y0+.05,z+h-.04),((x0+x1)/2,y0+.05,z+h-.04),(x1-.05,y0+.05,z+h-.04)],.008,8,'globe')]); return p,g,lit
def grill():
    """flat-top grill with its own stand, splash guards, knobs and a hood"""
    p=Pile(); x0,x1=.02,1.38; z=TOP; p+=base(x0,x1,'vv') if False else Pile()
    p+=[slab(x0,x1,F+.03,W,.62,z-.02,'steel',.004),slab(x0,x1,F+.05,W,.10,.16,'steel',.004),slab(x0+.02,x1-.02,W-.03,W-.02,.16,.62,'steel',.0)]
    for x in (x0+.03,x1-.03):
        for y in (F+.07,W-.06): p+=slab(x-.022,x+.022,y-.022,y+.022,0,.62,'steel',.004)
    p+=[slab(x0,x1,F-.005,F+.032,.66,z-.03,'steel',.006),slab(x0,x1,F-.045,F+.05,z-.03,z-.005,'steel',.006),slab(x0+.03,x1-.03,F+.055,W-.045,z-.01,z+.012,'iron',.004)]
    for a in ((x0,x0+.012,F+.08,W),(x1-.012,x1,F+.08,W)): p+=slab(*a,z-.01,z+.14,'steel',.003)
    p+=[slab(x0,x1,W-.030,W-.008,z-.01,z+.32,'steel',.003)]
    for i in range(5): p+=knob(x0+.20+i*.24,F-.006,.775,'black',.026,.030)
    for i in range(5): p+=lathe([(0,0),(.006,0),(.006,.003),(0,.005)],'pilot',10).moved(lambda A,i=i:A@rx(math.pi/2).T+V(x0+.20+i*.24,F-.006,.835))
    # what is on it: patties, onions, buns
    for i,(px,py) in enumerate(((.22,.24),(.36,.25),(.21,.38),(.35,.39))): p+=lathe([(0,0),(.050,0),(.054,.005),(.053,.011),(.047,.015),(0,.016)],'patty',20,(x0+px,F+py,z+.012))
    for i in range(3): p+=[tube(crom([(x0+.80+.02*math.cos(t)*(1+.3*i),F+.30+.05*i+.018*math.sin(t),z+.0145+.002*i) for t in np.linspace(0,5.6,9)],2),.0022,6,'onion')]
    for i in range(2): p+=lathe([(0,.004),(.049,.003),(.052,.009),(.050,.014),(0,.014)],'crumb',20,(x0+1.02+i*.12,F+.30,z+.0))
    # spatula and press
    p+=[slab(x0+.62,x0+.71,F+.13,F+.22,z+.0125,z+.0145,'steel',.0005),tube([(x0+.665,F+.13,z+.014),(x0+.665,F+.06,z+.035),(x0+.665,F-.03,z+.040)],.004,8,'steel'),tube([(x0+.665,F+.03,z+.0375),(x0+.665,F-.03,z+.041),(x0+.665,F-.10,z+.042)],.010,10,'wood')]
    # hood
    hz=1.72; q=[(F-.02,hz),(F-.02,hz+.10),(W-.25,2.42),(W,2.42),(W,hz)]; H=prism([(a,b) for a,b in q],(1,2,0),x0-.08,x1+.08,'steel',.004); p+=H
    p+=[slab(x0-.09,x1+.09,F-.032,F-.018,hz-.005,hz+.105,'chrome',.004),slab(x0-.02,x1+.02,F+.04,W-.05,hz-.004,hz+.001,'dark',.0)]
    for i in range(3): a=x0+.02+i*.46; p+=[slab(a,a+.42,F+.07,W-.08,hz-.012,hz-.003,'steel',.002)]+[slab(a+.02+j*.05,a+.045+j*.05,F+.09,W-.10,hz-.0135,hz-.0115,'dark',.0003) for j in range(8)]
    for i in range(6): p+=[hrod((x0+.15+i*.20,F-.036,hz+.075),(x0+.15+i*.20,F-.036,hz-.02),.002,'chrome',6)] if False else Pile()
    # order slips on a rail
    p+=[bar((x0+.0,F-.040,hz+.02),(x1,F-.040,hz+.02),.010,.026,'chrome',.003)]
    for i,x in enumerate((.12,.30,.42,.71,.95)): p+=slab(x0+x,x0+x+.075,F-.0465,F-.0455,hz-.12-.02*(i%2),hz+.02,'paper',.0)
    return p
def fryer():
    p=Pile(); x0,x1=1.44,2.16; z=TOP; p+=[slab(x0,x1,F+.03,W,.12,z-.03,'steel',.004),slab(x0,x1,F-.01,F+.09,z-.03,z,'steel',.006),slab(x0,x1,W-.14,W,z-.03,z,'steel',.006),slab(x0,x1,W-.03,W-.008,z,z+.32,'steel',.003)]
    for x in (x0+.05,x1-.05): p+=[cyl(.022,0,.12,'chrome',(x,F+.08),12),cyl(.022,0,.12,'chrome',(x,W-.08),12)]
    p+=panel(x0,(x0+x1)/2,.14,.68); p+=panel((x0+x1)/2,x1,.14,.68)
    for i in range(2): p+=[knob(x0+.18+i*.36,F+.028,.78,'plasticred',.024,.028)]
    xs=[x0,x0+.05,(x0+x1)/2-.03,(x0+x1)/2+.03,x1-.05,x1]
    for a,b in ((0,1),(2,3),(4,5)): p+=slab(xs[a],xs[b],F+.089,W-.139,z-.03,z,'steel',.0)
    for a,b in ((xs[1],xs[2]),(xs[3],xs[4])):
        y0,y1=F+.09,W-.14; q=[(a,y0),(b,y0),(b,y1),(a,y1)]; p+=grid([[(x,y,zz) for x,y in q+q[:1]] for zz in (z,z-.16)],'steel',flip=True); p+=quad((a,y0,z-.055),(b,y0,z-.055),(b,y1,z-.055),(a,y1,z-.055),'apple')
        # basket: wire mesh and handle, hung up at the back
        m=(a+b)/2; w=(b-a)*.40; ya,yb,zb,zt=y0+.03,y1-.02,z-.035,z+.085
        for zz in (zb,zt): p+=tube([(m-w,ya,zz),(m,ya,zz),(m+w,ya,zz),(m+w,(ya+yb)/2,zz),(m+w,yb,zz),(m,yb,zz),(m-w,yb,zz),(m-w,(ya+yb)/2,zz),(m-w,ya+.001,zz)],.0028,6,'chrome')
        for i in range(9):
            t=i/8; X_=m-w+2*w*t; Y_=ya+(yb-ya)*t
            for u in (ya,yb): p+=hrod((X_,u,zb),(X_,u,zt),.0011,'chrome',4)
            for u in (m-w,m+w): p+=hrod((u,Y_,zb),(u,Y_,zt),.0011,'chrome',4)
            p+=[hrod((X_,ya,zb),(X_,yb,zb),.0011,'chrome',4),hrod((m-w,Y_,zb),(m+w,Y_,zb),.0011,'chrome',4)]
        p+=[tube([(m,ya,zt),(m,ya-.05,zt+.018),(m,ya-.12,zt+.030)],.0045,8,'chrome'),tube([(m,ya-.10,zt+.027),(m,ya-.16,zt+.036),(m,ya-.23,zt+.044)],.011,10,'black')]
        r=np.random.default_rng(int(a*100)&255)
        for i in range(60):
            c=V(m+(r.random()-.5)*2*w*.85,ya+.03+r.random()*(yb-ya-.06),zb+.012+r.random()*.055); d=V(r.normal(),r.normal(),r.normal()*.35); d/=np.linalg.norm(d); L=.024+.016*r.random(); p+=fry(c-d*L,c+d*L)
    return p
def fry(a,b):
    a,b=np.array(a,float),np.array(b,float); t=(b-a)/np.linalg.norm(b-a); u=np.cross(t,V(0,0,1) if abs(t[2])<.9 else V(1,0,0)); u/=np.linalg.norm(u); v=np.cross(t,u); s=.0038; q=Mesh(); q.add([p+s*(i*u+j*v) for p in (a,b) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))],[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[3,2,1,0],[4,5,6,7]],'fry'); return q
def dishes():
    """the way in from the kitchen: steel table with plates under a warm lamp"""
    p=Pile(); x0,x1=2.22,5.55; p+=base(x0,x1,'3dd3ddd'); z=TOP
    # heat lamps over the plates
    for x in (2.75,3.35): p+=[lathe([(.10,1.42),(.105,1.42),(.045,1.54),(.030,1.60),(.012,1.61)],'chrome',28,(x,W-.27,0)),hrod((x,W-.27,1.60),(x,W-.27,2.42),.006,'chrome',8)]
    g=Pile(); g+=[lathe([(0,1.445),(.035,1.448),(.040,1.48),(.02,1.51)],'heat',16,(x,W-.27,0)) for x in (2.75,3.35)]
    p+=[stack(16,.125).at(2.55,W-.28,z),stack(12,.095).at(2.85,W-.24,z),stack(10,.075).at(3.08,W-.20,z)]
    r=np.random.default_rng(2)
    for a in range(5):
        for b in range(2): p+=mug().at(3.32+a*.105,W-.13-b*.12,z,r.random()*6); 
    for a in range(5): p+=mug().at(3.37+a*.105,W-.19,z+.0845,r.random()*6) if a<4 else Pile()
    # shelf on the wall with sundae glasses
    zs=1.36; p+=[slab(3.70,5.50,W-.20,W,zs,zs+.012,'steel',.003)]+[slab(x,x+.010,W-.17,W,zs-.10,zs,'steel',.001) for x in (3.9,4.6,5.3)]
    for a in range(16): p+=[sundae().at(3.78+a*.108,W-.10,zs+.012)]
    # till roll, bell, tins, breadboard, cutlery trays
    p+=[lathe([(0,0),(.045,0),(.048,.006),(.040,.012)],'black',24,(4.05,F+.10,z)),lathe([(.040,.012),(.041,.018),(.034,.036),(.016,.047),(0,.049)],'chrome',28,(4.05,F+.10,z)),lathe([(0,.048),(.005,.048),(.005,.058),(0,.060)],'chrome',10,(4.05,F+.10,z))]
    for i in range(4):
        x=4.28+i*.115; p+=[slab(x,x+.105,W-.36,W-.09,z,z+.06,'steel',.004),slab(x+.008,x+.097,W-.352,W-.098,z+.055,z+.061,'dark',.0)]
        for j in range(9): u=x+.018+j*.0085; p+=[hrod((u,W-.34,z+.058),(u,W-.14,z+.062),.0022,'chrome',5),lathe([(0,-.022),(.008,-.012),(.009,.004),(.004,.018)],'chrome',8).moved(lambda A,u=u:A@rx(math.pi/2).T+V(u,W-.13,z+.063)) if i<2 else Pile()]
    for i,(m,h) in enumerate((('ered',.19),('ecream',.165),('eaqua',.14),('ered',.115))): p+=[cyl(.062-.004*i,z,z+h,m,(4.92+i*.145,W-.13),26,.004),lathe([(.063-.004*i,h),(.065-.004*i,h+.004),(.064-.004*i,h+.018),(.02,h+.026),(.018,h+.034),(0,h+.036)],'chrome',26,(4.92+i*.145,W-.13,z))]
    return p,g
def sundae():
    return one(lathe([(0,0),(.034,0),(.036,.003),(.010,.012),(.008,.030),(.018,.042),(.034,.10),(.046,.150),(.050,.158),(.048,.160),(.043,.150),(.030,.10),(.014,.046),(0,.043)],'ware',18))
def boards():
    """menu boards and signs high on the back wall"""
    p=Pile(); w,h=.86,.565; z=1.70
    for i,n in enumerate(('menu1','menu2','menu3')):
        x=-5.52+i*(w+.05); p+=[slab(x-.022,x+w+.022,W-.030,W,z-.022,z+h+.022,'chrome',.008),pic(n,(x,W-.0315,z),(w,0,0),(0,0,h),'printlit')]
    x=-2.62; p+=[slab(x-.0,x+.80,W-.022,W,1.70,2.25,'wood',.006),pic('special',(x+.0,W-.0235,1.70),(.80,0,0),(0,0,.55),'print')]
    x=-1.35; p+=[slab(x-.014,x+.374,W-.016,W,1.68,2.244,'chrome',.005),pic('pie',(x,W-.0175,1.69),(.36,0,0),(0,0,.54),'print')]
    p+=[slab(4.02,4.92,W-.014,W,1.80,1.935,'chrome',.004),pic('cashier',(4.03,W-.0155,1.807),(.88,0,0),(0,0,.121) if False else (0,0,.121),'print')]
    c=V(2.86,W,1.98); p+=[lathe([(0,0),(.235,0),(.235,.020),(.222,.030)],'chrome',44).moved(lambda A:A@rx(math.pi/2).T+c),disc('soda',c+V(0,-.031,0),(.222,0,0),(0,0,.222),'printlit')]
    return p
def register():
    """old cash register on the counter: keys to the staff, money window to the guests"""
    p=Pile(); x=4.92; y=.68; z=CTOP; w,d=.40,.40
    p+=[slab(x-w/2,x+w/2,y-d/2,y+d/2,z,z+.10,'wood',.008),slab(x-w/2+.02,x+w/2-.02,y+d/2-.002,y+d/2+.012,z+.018,z+.085,'wood',.006),box((x,y+d/2+.022,z+.05),(.07,.022,.014),'chrome',.005,2)]
    prof=[(y+d/2-.01,z+.10),(y+d/2-.03,z+.155),(y+.03,z+.29),(y-.01,z+.40),(y-.16,z+.40),(y-d/2+.01,z+.29),(y-d/2+.005,z+.10)]; p+=prism(prof,(1,2,0),x-w/2+.012,x+w/2-.012,'chrome',.016)
    # keyboard on the slope
    a=V(0,y+d/2-.03,z+.155); b=V(0,y+.03,z+.29); s=(b-a); L=np.linalg.norm(s); s/=L; n=np.cross(V(-1,0,0),s); o=a+s*.012+n*.0015; p+=pic('keys',(x+.165,*(o)[1:]),(-.33,0,0),tuple(s*(L-.024)),'print')
    for i in range(8):
        for j in range(4): c=V(x+.165-.33*(i+.5)/8,*(o+s*(L-.024)*(j+.5)/4)[1:]); X_,Y_,W_,H_=RECT['keys']; e=.0135; q=lathe([(e,0),(e,.010),(e-.002,.012)],'white' if i<7 else 'plasticred',14).moved(lambda A,c=c:A[:,0:1]*V(-1,0,0)+A[:,1:2]*s+A[:,2:3]*n+c); p+=q; t=np.arange(14)/14*6.283; m=Mesh(); m.add([c+n*.0121+e*.9*(math.cos(k)*V(-1,0,0)+math.sin(k)*s) for k in t],[list(range(14))],'print'); cu=X_+W_*(i+.5)/8; cv=Y_+H_*(3-j+.5)/4; m.uv={0:[((cu+W_/8*.43*math.cos(k))/2048,1-(cv-H_/4*.43*math.sin(k))/2048) for k in t]}; p+=m
    # window for the sum, on both sides
    for f in (1,-1):
        yy=y-.01+.002 if f>0 else y-.16-.002; 
    p+=[slab(x-.12,x+.12,y-.15,y-.02,z+.395,z+.485,'chrome',.012),pic('counter',(x-.095,y-.1512,z+.405),(.19,0,0),(0,0,.068),'print'),pic('counter',(x+.095,y-.0188,z+.405),(-.19,0,0),(0,0,.068),'print')]
    p+=[tube([(x-w/2+.012,y+.05,z+.20),(x-w/2-.03,y+.06,z+.20),(x-w/2-.045,y+.10,z+.235)],.008,10,'chrome'),lathe([(0,0),(.012,.003),(.014,.014),(.010,.024),(0,.027)],'black',14,(x-w/2-.045,y+.105,z+.230))] if True else Pile()
    # mints, toothpicks and the day's paper beside it
    c=(4.50,.62,z); p+=[lathe([(0,0),(.055,0),(.075,.035),(.072,.036),(.052,.006),(0,.006)],'ware',26,c)]; r=np.random.default_rng(5)
    for i in range(26): a=r.random()*6.28; q=.050*math.sqrt(r.random()); p+=box((c[0]+q*math.cos(a),c[1]+q*math.sin(a),z+.012+.014*r.random()),(.014,.014,.009),['cream','pink','cherry'][i%3],.004,2,rot=rz(a))
    for i in range(9): p+=slab(5.18,5.46,.46,.84,z+i*.006,z+(i+1)*.006-.0008,'paper',.001).moved(lambda A,i=i:(A-V(5.32,.65,0))@rz(.04*math.sin(i*2.1)).T+V(5.32,.65,0))
    p+=pic('daily',(5.185,.47,z+.0545),(.27,0,0),(0,.182,0),'print'); return p
def topcase():
    """cake under glass on the counter, donuts on a stand"""
    p=Pile(); g=Pile(); x=3.72; y=.72; z=CTOP; p+=stand().at(x,y,z); c=(x,y,z+.124); p+=[lathe([(.095,.001),(.100,.004),(.102,.05),(.098,.088),(.088,.096),(0,.097)],'cola',36,c)]+[lathe([(0,0),(.011,0),(.010,.008),(.003,.015),(0,.016)],'cream',10,(x+.078*math.cos(j*.628),y+.078*math.sin(j*.628),c[2]+.095)) for j in range(10)]+[lathe([(0,0),(.009,.003),(.010,.010),(.006,.017),(0,.018)],'cherry',12,(x,y,c[2]+.097))]; g+=dome(.145,.17).at(x,y,z+.124)
    x=4.12; p+=stand(.06,.14).at(x,y,z); p+=[donut('bun',[None,'pink','cola'][j%3]).at(x+.085*math.cos(j*.898),y+.085*math.sin(j*.898),z+.064,j) for j in range(7)]+[donut('bun',['cola',None,'pink'][j]).at(x+.040*math.cos(j*2.09),y+.040*math.sin(j*2.09),z+.097,j) for j in range(3)]; g+=dome(.135,.17).at(x,y,z+.064)
    return p,g
def build():
    a=Pile(); g=Pile(); e=Pile(); h=Pile()
    a+=[fridge(),sink()]; a+=base(-6.02,-.02,'dd3dd3dd3ddd'); a+=[urn(),pots(),mixer(),fountain(),toaster()]; q,gg,l=piecase(); a+=q; g+=gg; e+=l; h+=[grill(),fryer()]; q,l=dishes(); h+=q; e+=l; b=boards(); r=register(); q,gg=topcase(); r+=q; g+=gg
    return dict(back=a,cook=h,boards=b,till=r,case=g,warm=e)
