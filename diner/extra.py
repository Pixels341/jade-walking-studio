"""Jukebox, lamps, fans, clock, telephone, gumball machine, posters and the sign in the window."""
from furn import *
JUKE=(2.08,-Y+.36); GUM=(-.93,-Y+.24); PHONE=(X,2.32,1.42); CLOCK=(-X,.45,2.02)
GLOBES=[(-6.4,-1.15),(-3.2,-1.15),(0,-1.15),(3.2,-1.15),(6.4,-1.15)]; PEND=[(-5.7+1.3*i,.66) for i in range(9)]; FANS=[(-4.8,-1.15),(4.8,-1.15)]; FLUSH=[(-6.2,1.75),(-3.4,1.75),(-.9,1.75),(3.3,1.75),(6.9,1.6)]
def arch(w,h,g=0.,n=26):
    """outline of a jukebox: straight sides and a round top, g inside the edge"""
    r=w/2; a=np.linspace(0,math.pi,n); return [(-r+g,g),(r-g,g)]+[((r-g)*math.cos(t),h-r+(r-g)*math.sin(t)) for t in a]
def jukebox():
    """front looks to -y, standing on the origin"""
    p=Pile(); lit=Pile(); g=Pile(); w,h,d=.86,1.52,.60; f=-d/2
    p+=[prism(arch(w,h),(0,2,1),f+.03,d/2,'wood',.012),slab(-w/2+.03,w/2-.03,f+.05,d/2-.02,-.0,.03,'black')]
    P=lambda q:[(x,f,z) for x,z in q]; o=arch(w,h,0,34)
    # three glowing tubes round the front, chrome between them
    for gg,r,m in ((.045,.030,'bubble'),(.105,.024,'plasticlit'),(.155,.020,'greenlit')):
        q=arch(w,h,gg,40); q=[(q[1][0],.10)]+q[2:]+[(q[0][0],.10)]; path=[]; 
        for (a,b),(c,e) in zip(q[:-1],q[1:]):
            k=max(1,int(math.hypot(c-a,e-b)/.05)); path+=[(a+(c-a)*i/k,b+(e-b)*i/k) for i in range(k)]
        path.append(q[-1]); lit+=tube([(x,f+.022,z) for x,z in path],r,14,m); 
        for i in range(4,len(path)-4,7 if gg<.1 else 9):
            (x,z),(x2,z2)=path[i],path[i+1]; t=V(x2-x,0,z2-z); t/=np.linalg.norm(t); p+=revolve([(r+.0015,-.007),(r+.005,-.004),(r+.005,.004),(r+.0015,.007)],16,'chrome','x').moved(lambda A,t=t,x=x,z=z:A[:,0:1]*t+A[:,1:2]*V(0,1,0)+A[:,2:3]*np.cross(t,V(0,1,0))+V(x,f+.022,z))
    for gg in (.008,.075,.130,.178):
        q=arch(w,h,gg,40); q=[(q[1][0],.075)]+q[2:]+[(q[0][0],.075)]; p+=[tube([(x,f+.012,z) for x,z in q],.0055,8,'chrome')]
    iw=w/2-.185
    # window with the turntable
    zt=h-w/2; A=np.linspace(0,math.pi,22); dome_=[(-iw,.96),(iw,.96)]+[(iw*math.cos(t),zt+iw*math.sin(t)) for t in A]; p+=[prism(dome_,(0,2,1),f+.028,f+.032,'dark',0)]
    q=Mesh(); c=(0,zt); X_,Y_,W_,H_=RECT['arch']; pts=[(x*.98,f+.0265,z) for x,z in dome_]; q.add(pts,[list(range(len(pts)))],'printglow'); lo,hi=.96,zt+iw; q.uv={0:[((X_+W_*(.5+x/(2*iw)*.92))/2048,1-(Y_+H_*(1-(z-lo)/(hi-lo)*.96-.02))/2048) for x,_,z in pts]}; lit+=q
    p+=[bar((-iw,f+.02,.955),(iw,f+.02,.955),.05,.022,'chrome',.004)]
    # selection panel, sloping, with the titles and two rows of keys
    ex=V(1,0,0); ey=V(0,.095,.245); hh=np.linalg.norm(ey); ey/=hh; o_=V(-iw,f-.05,.70); board=Mesh(); board.add([(-iw,f-.05,.70),(iw,f-.05,.70),(iw,f+.045,.945),(-iw,f+.045,.945),(-iw,f+.05,.70),(iw,f+.05,.70)],[[0,1,2,3],[1,0,4,5],[0,3,4],[2,1,5]],'chrome'); p+=board
    n=np.cross(ex,ey); lit+=pic('strips',o_+n*.003+ex*.014+ey*.012,ex*(2*iw-.028),ey*(hh-.024),'printglow'); p+=[slab(-iw,iw,f-.062,f+.02,.655,.702,'chrome',.006)]
    for i in range(12): p+=[box((-iw+.030+i*(2*iw-.06)/11,f-.066,.679),(.026,.012,.020),'china' if i<6 else 'plasticred',.004,2)]
    p+=[slab(iw-.075,iw-.005,f-.030,f+.03,.545,.645,'chrome',.005),slab(iw-.044,iw-.038,f-.0315,f-.029,.585,.622,'dark',.0),lathe([(0,0),(.010,0),(.010,.012),(0,.014)],'plasticred',14).moved(lambda A:A@rx(math.pi/2).T+V(iw-.041,f-.030,.563))]
    # loudspeaker grille: glowing cloth behind chrome waves
    lit+=[slab(-iw,iw,f+.024,f+.030,.12,.645,'plasticlit',.0)]
    for i in range(9):
        x=-iw+.02+i*(2*iw-.04)/8; p+=tube([(x*(1-.25*math.sin((z-.12)/.525*math.pi)),f+.012,z) for z in np.linspace(.12,.645,15)],.0075,8,'chrome')
    for z in (.12,.30,.47,.645): p+=[bar((-iw-.02,f+.008,z),(iw+.02,f+.008,z),.014,.018,'chrome',.004)]
    p+=[lathe([(0,0),(.085,0),(.088,.006),(.070,.018),(.045,.022),(0,.024)],'chrome',30).moved(lambda A:A@rx(math.pi/2).T+V(0,f+.006,.385)),lathe([(0,.022),(.038,.022),(.034,.030),(0,.032)],'plasticred',24).moved(lambda A:A@rx(math.pi/2).T+V(0,f+.006,.385))]
    p+=[slab(-w/2+.0,w/2-.0,f+.005,f+.04,.03,.085,'chrome',.008)]
    # turntable seen through the window
    p+=[slab(-.16,.16,f-.012,f+.03,.965,.985,'chrome',.004)]; g+=quad((-iw,f+.004,.965),(iw,f+.004,.965),(iw,f+.004,1.10),(-iw,f+.004,1.10),'glass') if False else Pile()
    return p,lit
def gumball():
    p=Pile(); g=Pile(); p+=[lathe([(0,0),(.15,0),(.155,.01),(.14,.03),(.05,.05),(.032,.08),(.030,.62),(.045,.66),(.10,.68)],'ered',28),prism(rounded(.23,.21,.03,5),(0,1,2),.68,.90,'ered',.014),lathe([(.118,.895),(.122,.905),(.115,.92),(.095,.925)],'chrome',30)]
    r=.145; R=lambda a:(r*math.cos(a),1.045+r*math.sin(a)); g+=lathe([R(a) for a in np.linspace(-.96,1.10,16)],'ware',34); p+=[lathe([(.062,1.168),(.075,1.170),(.078,1.182),(.060,1.205),(.025,1.215),(0,1.216)],'ered',28),lathe([(0,1.214),(.010,1.216),(.012,1.228),(0,1.236)],'chrome',14)]
    p+=[slab(-.055,.055,-.112,-.100,.735,.845,'chrome',.004),lathe([(0,0),(.034,0),(.034,.006),(.02,.012),(0,.013)],'chrome',22).moved(lambda A:A@rx(math.pi/2).T+V(0,-.112,.80)),box((0,-.133,.80),(.052,.012,.014),'chrome',.004,2),slab(-.028,.028,-.128,-.100,.695,.738,'chrome',.004),slab(-.020,.020,-.1292,-.127,.700,.730,'dark',.0)]
    q=np.random.default_rng(11); pts=[]; cs=['plasticred','plasticyel','eaqua','china','pink','greenb']; tries=0
    while len(pts)<190 and tries<60000:
        tries+=1; a=q.random(3)*2-1; a=a*r; 
        if np.linalg.norm(a)>r-.0125 or a[2]>.045-.02*math.hypot(a[0],a[1])/r or a[2]<-.112: continue
        if np.linalg.norm(a)<r-.045 and a[2]<.01: continue
        if all(np.sum((a-b)**2)>.0205**2 for b in pts): pts.append(a)
    for i,a in enumerate(pts): p+=ball(.0112,V(a[0],a[1],a[2]+1.045),cs[i%5])
    return p,g
def ball(r,c,m,n=10,k=6): return lathe([(0,-r)]+[(r*math.cos(a),r*math.sin(a)) for a in np.linspace(-math.pi/2,math.pi/2,k+1)[1:-1]]+[(0,r)],m,n,c)
def phone():
    """wall telephone, front to -y"""
    p=Pile(); p+=[prism(rounded(.20,.30,.035,6,(0,0)),(0,2,1),-.075,0,'black',.014),lathe([(0,0),(.066,0),(.066,.010),(.058,.016),(.050,.016)],'chrome',30).moved(lambda A:A@rx(math.pi/2).T+V(0,-.074,-.035)),disc('phone',(0,-.0905,-.035),(.055,0,0),(0,0,.055),'print')]
    for i in range(10): a=math.radians(60-27*i+75); p+=revolve([(.0085+.0018*math.cos(t),.0018*math.sin(t)) for t in np.arange(6)/6*6.283],14,'chrome','y',close=True).moved(lambda A,a=a:A+V(.0405*math.cos(a),-.0915,-.035+.0405*math.sin(a)))
    p+=[slab(-.045,.045,-.079,-.072,.085,.125,'chrome',.003)]+[slab(-.034+i*.026,-.018+i*.026,-.080,-.0785,.092,.118,'dark',.0) for i in range(3)]
    # receiver on its hook at the left side
    x=-.125; p+=[tube(crom([(x,-.03,.10),(x,-.062,.075),(x,-.070,0),(x,-.062,-.075),(x,-.03,-.10)],5),.0125,12,'black',sq=(1.2,.9))]+[lathe([(0,0),(.028,0),(.030,.006),(.026,.030),(.014,.036),(0,.036)],'black',20).moved(lambda A,s=s:A@rx(math.pi/2).T+V(x,-.012,s*.10)) for s in (-1,1)]+[tube([(-.10,-.03,.06),(-.115,-.03,.06),(-.13,-.045,.062)],.006,8,'chrome')]
    p+=[tube(crom([(x,-.02,-.125),(x+.01,-.03,-.24),(x+.05,-.035,-.33),(x+.10,-.03,-.30),(x+.115,-.03,-.20),(x+.115,-.03,-.145)],7),.005,8,'chrome')]
    p+=[slab(-.17,.17,-.16,0,-.40,-.385,'steel',.003),slab(-.14,.10,-.14,-.02,-.385,-.345,'paper',.003)]; return p
def clock():
    """neon-ringed wall clock, front to -y"""
    p=Pile(); g=Pile(); T=lambda q:q.moved(lambda A:A@rx(math.pi/2).T); p+=[T(lathe([(0,0),(.27,0),(.275,.01),(.275,.045),(.262,.055),(.225,.050),(.225,.028),(.205,.028)],'chrome',48)),disc('clock',(0,-.030,0),(.212,0,0),(0,0,.212),'printlit')]
    g+=revolve([(.244+.0075*math.cos(a),-.058+.0075*math.sin(a)) for a in np.arange(8)/8*6.283],56,'neonaqua','y',close=True); return p,g
def hand(L,w,back,m='black'): q=prism([(-w/2,-back),(w/2,-back),(w*.35,L*.75),(0,L),(-w*.35,L*.75)],(0,2,1),-.0015,.0015,m,.0004); return one(q)
def fan():
    """ceiling fan without its blades; hub at the origin"""
    p=Pile(); p+=[lathe([(.060,.0),(.085,.012),(.092,.04),(.092,.10),(.080,.125),(.030,.135),(.014,.145),(.014,.30)],'ecream',28),lathe([(0,-.018),(.03,-.016),(.062,-.004),(.060,.0)],'chrome',28),lathe([(.0925,.05),(.095,.054),(.095,.086),(.0925,.09)],'chrome',28)]; return p
def blades():
    p=Pile()
    for i in range(4):
        q=[pic_ for pic_ in ()]; b=prism(rounded(.46,.125,.05,6,(.39,0)),(0,1,2),-.003,.003,'wood',.0015).moved(lambda A:A@rx(math.radians(11)).T); c=prism([(.06,-.018),(.20,-.034),(.215,0),(.20,.034),(.06,.018)],(0,1,2),.003,.008,'chrome',.001).moved(lambda A:A@rx(math.radians(11)).T)
        for m in (b,c): p+=m.moved(lambda A,i=i:A@rz(i*math.pi/2).T)
    return p
def globe(z0):
    p=Pile(); g=Pile(); p+=[lathe([(.012,.30),(.012,z0-.035),(.055,z0-.03),(.06,z0-.0)],'chrome',20) if False else tube([(0,0,.155),(0,0,(z0+.155)/2),(0,0,z0)],.009,10,'chrome'),lathe([(.05,.135),(.062,.140),(.062,.165),(.03,.180),(.010,.185)],'chrome',26),lathe([(.012,z0-.05),(.05,z0-.03),(.062,z0-.008),(.062,z0)],'chrome',26)]
    g+=lathe([(0,-.150),(.05,-.145),(.095,-.122),(.130,-.080),(.147,-.030),(.147,.020),(.130,.070),(.095,.112),(.055,.138)],'globe',32); return p,g
def pendant(z0):
    p=Pile(); g=Pile(); p+=[tube([(0,0,.16),(0,0,(z0+.16)/2),(0,0,z0)],.0035,8,'black'),lathe([(.035,z0-.02),(.030,z0-.006),(.008,z0)],'chrome',18)]
    p+=[lathe([(.150,.0),(.153,.003),(.140,.028),(.095,.075),(.050,.100),(.032,.125),(.028,.155),(.012,.165)],'ered',34),lathe([(.012,.160),(.026,.150),(.030,.122),(.048,.096),(.092,.071),(.137,.026),(.150,.0)][::1],'ecream',34),revolve([(.1515+.0025*math.cos(a),.001+.0025*math.sin(a)) for a in np.arange(6)/6*6.283],34,'chrome','z',close=True)]
    g+=lathe([(0,.028),(.020,.033),(.032,.052),(.030,.075),(.016,.100),(.014,.120)],'shade',18); return p,g
def flush():
    p=Pile(); g=Pile(); p+=[lathe([(.17,-.035),(.175,-.03),(.175,0.05)],'chrome',34)]; g+=lathe([(0,-.075),(.07,-.070),(.13,-.055),(.17,-.032)],'globe',34); return p,g
def poster(n,w=.50,h=.75):
    p=Pile(); p+=[slab(-w/2-.016,w/2+.016,-.014,0,-.016,h+.016,'chrome',.005),pic(n,(-w/2,-.0155,0),(w,0,0),(0,0,h),'print')]; return p
def hats():
    """coat stand"""
    p=Pile(); p+=[lathe([(0,0),(.17,0),(.175,.008),(.16,.02),(.05,.04),(.022,.07),(.018,.10),(.018,1.72),(.026,1.74),(.026,1.76),(.0,1.80)],'chrome',26)]
    for i in range(5): a=i*1.2566; c,s=math.cos(a),math.sin(a); p+=[tube(crom([(0,0,1.62),(.09*c,.09*s,1.63),(.15*c,.15*s,1.69),(.16*c,.16*s,1.755)],4),.007,8,'chrome'),ball(.012,(.16*c,.16*s,1.757),'chrome'),tube(crom([(0,0,1.52),(.07*c,.07*s,1.50),(.11*c,.11*s,1.53),(.115*c,.115*s,1.565)],4),.006,8,'chrome')]
    return p
def opensign():
    p=Pile(); p+=[slab(-.30,.30,-.012,.012,-.10,.10,'black',.006)]; g=Pile(); g+=[pic('open',(-.285,-.0135,-.092),(.57,0,0),(0,0,.184),'printglow'),pic('open',(.285,.0135,-.092),(-.57,0,0),(0,0,.184),'printglow')]
    for q in (rounded(.60,.20,.03,5)+rounded(.60,.20,.03,5)[:1],): g+=[tube([(x,-.018,z) for x,z in q],.006,8,'neonred')]
    for s in (-1,1): p+=[hrod((s*.24,0,.10),(s*.24,0,.36),.002,'chrome',6)]
    return p,g
def build():
    p=Pile(); g=Pile(); e=Pile(); o={}
    q,l=jukebox(); jl=l.at(JUKE[0],JUKE[1],0,math.pi); p+=q.at(JUKE[0],JUKE[1],0,math.pi)
    q,l=gumball(); p+=q.at(GUM[0],GUM[1],0,math.pi); g+=l.at(GUM[0],GUM[1],0,math.pi)
    p+=phone().at(PHONE[0]-.004,PHONE[1],PHONE[2],-math.pi/2)
    q,l=clock(); p+=q.at(CLOCK[0]+.004,CLOCK[1],CLOCK[2],math.pi/2); e+=l.at(CLOCK[0]+.004,CLOCK[1],CLOCK[2],math.pi/2)
    for x,y in GLOBES: z=2.46; q,l=globe(ceil(y)-z); p+=q.at(x,y,z); e+=l.at(x,y,z)
    for x,y in PEND: z=1.98; q,l=pendant(ceil(y)-z); p+=q.at(x,y,z); e+=l.at(x,y,z)
    for x,y in FLUSH: q,l=flush(); p+=q.at(x,y,ceil(y)-.012); e+=l.at(x,y,ceil(y)-.012)
    for i,(x,y) in enumerate(FANS): p+=fan().at(x,y,2.46); o['fan%d'%i]=(blades(),(x,y,2.515))
    for n,y in (('lake',-.42),('shake',1.42),('drivein',2.20)): p+=poster(n).at(-X+.002,y,1.18,math.pi/2)
    p+=poster('lake',.44,.66).at(X-.002,1.92,1.30,-math.pi/2) if False else Pile()
    p+=hats().at(-7.95,2.0,0) if False else hats().at(7.95,2.80-.1,0)
    q,l=opensign(); s=Pile(); 
    c=RIGHT[0]; p+=q.at(c,-Y-.045,1.56); e+=l.at(c,-Y-.045,1.56)
    o['hour']=(hand(.115,.016,.025).at(0,0,0,math.pi/2),(CLOCK[0]+.040,CLOCK[1],CLOCK[2])); o['minute']=(hand(.180,.011,.030).at(0,0,0,math.pi/2),(CLOCK[0]+.044,CLOCK[1],CLOCK[2])); o['second']=(hand(.185,.004,.045,'plasticred').at(0,0,0,math.pi/2),(CLOCK[0]+.048,CLOCK[1],CLOCK[2]))
    return dict(props=p,glass=g,lit=e,jukelit=jl,**o)
