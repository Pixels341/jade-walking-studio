"""Furniture of the arcade: benches, stools, tables, the front desk with its shoes, lockers, ball racks and ball returns, screens at the lanes, the low wall, cue racks, posters, bins."""
from arckit import *
SEAM='#17141f'; WHITE='#f1edf4'; SHELL='#1d1b2c'
PLUM=('#8f1f63','#a82a76','#ff8ac4'); TEAL=('#1c6494','#2378ae','#7fdcff')      # seat, back, piping
def tone(glow): return TEAL if glow==CYAN else PLUM
# ---------------------------------------------------------------- places to sit
def channels(k,w,h,x,y,z,col,n=5,d=.13,rx=-.13):
    """the back of a bench: upright channels that go over the top"""
    path=[(.056,0),(.060,.05),(.058,.14),(.052,.24),(.048,.33),(.046,h-.075),(.040,h-.035),(.022,h-.008),(-.004,h),(-.030,h-.010),(-.046,h-.036),(-.050,h-.08),(-.052,h*.5),(-.052,0)]
    p=np.array(path)*V(d/.13,1); t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; N=np.stack([t[:,1],-t[:,0]],1)          # (z, y): outwards is +z in front
    m=(6 if k.lod==0 else 2)*n; U=np.linspace(0,1,m+1); s=np.abs(np.sin(PI*n*U))**.45; ends=np.clip(np.minimum(U,1-U)*w/.022,0,1)**.5; fade=np.interp(np.arange(len(p)),[0,1,9,11,13],[.4,1,1,.3,0]); k_=[]
    for (z0,y0),(nz,ny),f in zip(p,N,fade): q=(.017*s-.012)*f-.030*(1-ends); k_.append(np.stack([(U-.5)*w,y0+ny*q,z0+nz*q],1))
    with k.at(x,y,z,0,rx):
        surf(k,k_,'arcvinyl',col,(0,h*.5,0),vary=.03)
        for g in (-1,1): k.shape([(-a*.94,b) for a,b in path],.012,g*(w/2-.012),0,0,'arcvinyl',col,.003,ry=PI/2)
def bench(k,x,y,z,ry,w,glow,seats=None,back=True,ends=True):
    """an upholstered bench; people look along its +z. seats: how many can sit here"""
    A,B_,P_=tone(glow); n=max(2,round(w/.62)); e=w/n
    with k.at(x,y,z,ry):
        block(k,w,.62,.95,0,0,0); k.box(w-.10,.075,.46,0,0,0,'dark','#ffffff',.0); k.box(w-.09,.05,.004,0,.012,.232,'arcsteel','#c9ccd2',.001,cut=.4); k.box(w,.27,.52,0,.075,.0,'gloss',SHELL,.014,cut=.4); k.box(w+.012,.018,.006,0,.115,.262,'chrome','#dfe3e8',.002,cut=.5); k.box(w+.012,.010,.006,0,.285,.262,'chrome','#dfe3e8',.002,cut=.5)
        for i in range(n):
            u=-w/2+(i+.5)*e; pad(k,e-.004,.135,.545,u,.345,.035,.045,.022,'arcvinyl',A,n=5); r=[(u+a,.345+.105,.035+b) for a,b in rrect(e-.006,.545,.045,4)]; k.tube([*r,r[0]],.0055,'gloss',P_,6,near=True,cap=False); channels(k,e-.004,.50,u,.455,-.215,B_)
            k.tube([V(u-e/2+.01,.462+.38,-.215+.005),V(u+e/2-.01,.462+.38,-.215+.005)],.0045,'gloss',P_,6,near=True)
        if back: k.box(w,.56,.035,0,.345,-.335,'gloss',SHELL,.012,rx=-.13,cut=.4); k.box(w+.004,.020,.050,0,.895,-.385,'chrome','#dfe3e8',.004,rx=-.13,cut=.5)
        if ends:
            for g in (-1,1):
                s=[(.315,.075),(.330,.40),(.300,.485),(.03,.52),(-.255,.92),(-.405,.93),(-.360,.075)]; k.shape([(-a,b) for a,b in s],.030,g*(w/2+.018),0,0,'gloss',SHELL,.006,ry=PI/2); k.tube([V(g*(w/2+.018),b,a) for a,b in s],.0095,'chrome','#dfe3e8',7)
                [screw(k,g*(w/2+.034),b,a,.008,0,g*PI/2) for a,b in ((.24,.15),(-.28,.15),(-.30,.80))]
        k.tube([V(-w/2+.03,.066,.265),V(w/2-.03,.066,.265)],.007,G,glow,5); lamp(k,0,.10,.42,4.2,.1,glow)
        for i in range(seats or n): u=(i+.5-(seats or n)/2)*(w/(seats or n)); place(k,'seats',u,y,.03,0,h=.485,kind='bench')
def stool(k,x,z,col,look=0,top=0):
    """a turning stool with a ring for the feet; look: which way somebody sits, top: height of the counter in front"""
    with k.at(x,F0,z):
        block(k,.34,.34,.8); k.turn([(.205,0),(.212,.006),(.206,.014),(.185,.018),(.180,.026),(.120,.036),(.060,.052),(.040,.075),(.034,.11),(.030,.60),(.036,.62),(.036,.655),(.115,.672),(.120,.69)],mat='chrome',col='#dfe3e8',n=36,cap=False)
        ring(k,0,.27,0,.158,.011); [k.tube([V(.030*math.sin(a),.255,.030*math.cos(a)),V(.10*math.sin(a),.268,.10*math.cos(a)),V(.158*math.sin(a),.270,.158*math.cos(a))],.007,'chrome','#dfe3e8',6) for a in (.5,2.6,4.7)]
        P=[(.168,.690),(.176,.692),(.176,.700),(.172,.703),(.176,.706),(.176,.716),(.172,.719),(.176,.722),(.176,.732),(.168,.735)]; k.turn(P,mat='chrome',col='#dfe3e8',n=40,cap=False); k.turn([(.168,.728),(.181,.738),(.187,.752),(.185,.772),(.172,.790),(.140,.801),(.08,.804),(.012,.800),(0,.7995)],mat='arcvinyl',col=col,n=36,cap=False); ring(k,0,.779,0,.1815,.0042,'gloss','#f4d9e8',40,6); k.turn([(.011,.7995),(.009,.804),(0,.8055)],mat='chrome',col='#dfe3e8',n=10,cap=False,near=True)
        place(k,'seats',0,F0,0,look,h=.80,kind='stool',top=top)
# ---------------------------------------------------------------- tables and what stands on them
def cup(k,x,y,z,col='#ffffff',s=1.,straw='#ff3a5a'):
    """a paper cup with a lid and a straw"""
    with k.at(x,y,z,k=s): prwrap(k,'cup',[(.0290,0),(.0305,.003),(.0400,.108)],tone=col,n=20); k.turn([(.0415,.106),(.0425,.109),(.0425,.114),(.0395,.116),(.0385,.122),(.030,.124),(0,.122)],mat='gloss',col='#f6f6f8',n=20,cap=False); k.tube([V(.008,.118,0),V(.012,.165,.002),V(.026,.192,.006)],.0033,'gloss',straw,6,near=True)
def bottle(k,x,y,z,name,cap): k.turn([(.0255,0),(.027,.004),(.027,.012)],x,y,z,'gloss','#c21420' if name=='ketchup' else '#e8b50f',18); prwrap(k,name,[(.0272,.012),(.0272,.082)],x,y,z,-PI,PI,18,(0,0,1,1)); k.turn([(.027,.082),(.0265,.094),(.018,.108),(.012,.112),(.0105,.118),(.0045,.150),(0,.151)],x,y,z,'gloss',cap,18,cap=False)
def shaker(k,x,y,z,col): k.turn([(.017,0),(.019,.004),(.016,.045),(.015,.050)],x,y,z,'gloss',col,12); k.turn([(.0158,.048),(.0162,.060),(.012,.069),(0,.071)],x,y,z,'chrome','#dfe3e8',12,cap=False)
def napkins(k,x,y,z,ry=0):
    with k.at(x,y,z,ry): k.box(.105,.135,.080,0,.0,0,'chrome','#d4d8de',.008); [pr(k,'napkin',.078,.100,0,.070,g*.0406,0 if g>0 else PI) for g in (-1,1)]; k.box(.082,.03,.012,0,.128,0,'cloth','#f6f6f2',.002); k.box(.120,.006,.095,0,-.001,0,'chrome','#d4d8de',.002)
def card(k,x,y,z,ry=0):
    with k.at(x,y,z,ry): [pr(k,'card',.115,.160,0,.084,g*.0032,0 if g>0 else PI) for g in (-1,1)]; k.box(.118,.163,.006,0,.002,0,'glass'); k.box(.125,.014,.045,0,0,0,'gloss','#17171f',.004)
def plate(k,x,y,z,r=.115): k.turn([(r*.55,0),(r*.62,.004),(r*.92,.013),(r,.017),(r*.985,.019),(r*.64,.008),(0,.007)],x,y,z,'gloss','#f7f6f2',26,cap=False); ring(k,x,y+.0165,z,r*.965,.0014,'gloss','#d6447f',28,4)
def trumpet(k,R,h,y=0,x=0,z=0): k.turn([(R,y),(R*1.03,y+.005),(R,y+.013),(R*.86,y+.018),(R*.84,y+.026),(R*.45,y+.040),(.062,y+.070),(.044,y+.12),(.040,y+.22),(.040,y+h-.09),(.048,y+h-.065),(.085,y+h-.03),(.15,y+h-.006),(.15,y+h)],x,0,z,'chrome','#dfe3e8',32,cap=False)
def cocktail(k,w,d,y,seed=0):
    """a table top like boomerangs and stars under a hard clear coat, with a ribbed edge"""
    o=rrect(w,d,.07); plank(k,o,y,.034,'gloss','#ece8f2',.003); edge(k,o,y-.001); r=np.random.default_rng(seed)
    if k.lod==0:
        for i in range(int(w*d*42)):
            u,v=r.uniform(-w/2+.05,w/2-.05),r.uniform(-d/2+.05,d/2-.05); a=r.random()*6.28; c=(PINK,CYAN,'#c9c2d8',AMBER,VIOLET)[r.integers(5)]; s=.012+.010*r.random(); q=[(s*math.cos(t)*1.4,s*math.sin(t)*1.0-.6*s) for t in np.linspace(.25,PI-.25,7)]; q+= [(s*.62*math.cos(t)*1.4,s*.35*math.sin(t)-.6*s) for t in np.linspace(PI-.35,.35,7)]; ca,sa=math.cos(a),math.sin(a); q=np.array([(u+ca*p-sa*b,v+sa*p+ca*b) for p,b in q]); m=len(q); k.raw(np.c_[q[:,0],np.full(m,y+.0344),q[:,1]],np.tile(V(0,1,0),(m,1)),[t if np.cross(q[t[1]]-q[t[0]],q[t[2]]-q[t[0]])<0 else t[::-1] for j in range(m//2-1) for t in ([j,j+1,m-1-j],[j+1,m-2-j,m-1-j])],q,c,'gloss')
def boothtable(k,x,z,seed):
    with k.at(x,F0,z):
        block(k,.75,1.3,.8); trumpet(k,.245,.71); k.box(.30,.012,.60,0,.698,0,'metal','#8d9098',.003); cocktail(k,.80,1.36,.71,seed); y=.7448
        napkins(k,0,y,.02,PI/2); bottle(k,-.065,y,.115,'ketchup','#f4f4f4'); bottle(k,.045,y,.130,'mustard','#f4f4f4'); shaker(k,.075,y,.070,'#f7f7f7'); shaker(k,-.030,y,.175,'#2a2a30'); card(k,-.02,y,-.12,.25+PI/2)
def highpair(k,x,z,col,cols):
    """a high round table with two stools"""
    with k.at(x,F0,z): block(k,.60,.60,1.1); trumpet(k,.265,1.03); k.turn([(.335,1.03),(.340,1.034),(.340,1.060),(.336,1.064),(0,1.064)],mat='gloss',col='#1c1a2a',n=48,cap=False); edge(k,[(.338*math.cos(a),.338*math.sin(a)) for a in np.linspace(0,2*PI,41)[:-1]],1.030,h=.032); ring(k,0,1.020,0,.300,.006,G,col,40,6); lamp(k,0,.92,0,3.,.1,col); lamp(k,0,1.40,0,2.6,.1,col); napkins(k,.02,1.064,-.03,.4); card(k,-.10,1.064,.05,-.5)
    for g,c in zip((-1,1),cols): stool(k,x,z+g*.62,c,PI if g>0 else 0,1.064)
def roundtable(k,x,z,glow):
    with k.at(x,F0,z): block(k,.5,.5,.9); trumpet(k,.27,.735); o=[(.40*math.cos(a),.40*math.sin(a)) for a in np.linspace(0,2*PI,45)[:-1]]; plank(k,o,.735,.034,'gloss','#1c1a2a',.003); edge(k,o,.734); ring(k,0,.722,0,.36,.006,G,glow,40,6); lamp(k,0,.62,0,2.6,.1,glow); napkins(k,.05,.7692,.0,.7); card(k,-.12,.7692,-.04,.1); cup(k,.16,.7692,.17,'#ffffff'); cup(k,-.20,.7692,.16,'#ffffff',1,'#1fd0ff'); plate(k,.10,.7692,-.20,.10); r=k.r; [k.box(.062,.007,.0075,.10+.045*r.uniform(-1,1),.778+.005*j,-.20+.035*r.uniform(-1,1),'cloth','#e8b84a',.0015,ry=r.random()*3,near=True) for j in range(11)]
# ---------------------------------------------------------------- the lanes
SHOECOL=(('#c21f3a','#f1ede2','#1f56c9'),('#1f56c9','#f1ede2','#c21f3a'),('#f1ede2','#c21f3a','#23252b'),('#2a8a6a','#f1ede2','#e07a1a'))
def shoe(k,x,y,z,ry=0,kind=0,side=1,s=1.):
    """a bowling shoe, toe towards +z: smooth sole, stitched cap, laces, a number at the heel"""
    A,B_,C_=SHOECOL[kind%4]; m,n=(9,10) if k.lod==0 else (4,5); t=np.linspace(0,1,m); wd=np.interp(t,[0,.12,.35,.68,.88,1],[.024,.032,.030,.043,.034,.006]); off=side*np.interp(t,[0,.4,.75,1],[0,-.002,.006,.012]); L=-.135+.27*t; top=np.interp(t,[0,.06,.30,.45,.62,.82,1],[.082,.086,.076,.066,.048,.034,.018])
    with k.at(x,y,z,ry,k=s):
        o=[(off[i]+wd[i]*1.06,L[i]*1.02) for i in range(m)]+[(off[i]-wd[i]*1.06,L[i]*1.02) for i in range(m-1,-1,-1)]; k.shape(o,.010,0,.005,0,'gloss','#c99a62',.002,rx=PI/2,vary=0); k.box(.056,.012,.07,0,-.002,-.098,'rubber','#1a1a1e',.003,near=True)
        a=np.linspace(0,PI,n); rows=[np.stack([off[i]+wd[i]*np.cos(a)*(1-.10*np.sin(a)),.009+(top[i]-.009)*np.sin(a)**.62,0*a+L[i]],1) for i in range(m)]
        if k.lod==0:
            surf(k,rows[6:],'gloss',C_,(off[6],.0,L[6]-.05),vary=0); surf(k,rows[2:7],'gloss',A,(0,.01,0),vary=0); surf(k,rows[0:3],'gloss',B_,(0,.01,-.06),vary=0); [k.tube([rows[i][3]+V(0,.0015,0),rows[i][5]+V(0,.006,.006),rows[i][6]+V(0,.0015,0)],.0022,'cloth','#ffffff',4,near=True) for i in (4,5)]; k.tube([p for p in rows[2]],.0014,'cloth',C_,4,near=True); k.tube([p for p in rows[6]],.0014,'cloth','#ffffff',4,near=True); r1=np.stack([.020*np.cos(np.linspace(0,2*PI,13)),0*np.linspace(0,1,13)+.0875-.010*np.sin(np.linspace(0,2*PI,13)),-.090+.034*np.sin(np.linspace(0,2*PI,13))],1); k.tube(r1,.0032,'cloth','#23252b',5,cap=False); k.raw([(-.016,.0865,-.090-.028),(.016,.0865,-.118),(.017,.081,-.065),(-.017,.081,-.065)],[(0,1,0)]*4,[[0,2,1],[0,3,2]],[[0,0]]*4,'#0c0c10','plain')
        else: surf(k,rows,'gloss',A,(0,.0,0),vary=0)
def shoeshelf(k,x,z,ry,w=1.70,rows=5,cols=6):
    """pigeonholes full of shoes, all sizes"""
    with k.at(x,F0,z,ry):
        block(k,w+.04,.40,1.5); h=.235; T=.10+rows*h; [k.box(.018,T-.0,.36,-w/2+i*w/cols,0,0,'gloss','#2a2745',.003,cut=.4) for i in range(cols+1)]; [k.box(w,.016,.36,0,.09+j*h,0,'gloss','#2a2745',.003,cut=.4) for j in range(rows+1)]; k.box(w,T,.012,0,0,-.18,'gloss','#1a1830',.0,cut=.3); k.box(w,.09,.34,0,0,-.01,'dark','#ffffff',.0); k.box(w+.05,.022,.40,0,T+.005,0,'gloss','#ece8f2',.006,cut=.4); k.tube([V(-w/2-.02,T+.016,.203),V(w/2+.02,T+.016,.203)],.006,G,CYAN,5); r=np.random.default_rng(5); lamp(k,0,T-.2,.75,5.,.1,'#dfeaff')
        for i in range(cols):
            for j in range(rows):
                u=-w/2+(i+.5)*w/cols; q=.107+j*h; c=int(r.integers(4)); k.tube([V(u-w/cols/2+.012,q+h-.030,.176),V(u+w/cols/2-.012,q+h-.030,.176)],.0028,G,CYAN if j%2 else PINK,4,near=True)
                if r.random()<.9: a=r.normal()*.05; [shoe(k,u+g*.062,q,-.01,PI+a,c,g) for g in (-1,1)]
                k.box(.05,.022,.002,u,q-.0165,.181,'gloss','#f4f1ea',.0,near=True)
def desk(k):
    """the front desk; whoever works there looks along +x"""
    with k.at(-2.55,F0,-1.42,PI/2):
        block(k,2.1,.72,1.1); o=[(-1.02,-.30),(1.02,-.30),(1.02,.12),(.90,.28),(-.90,.28),(-1.02,.12)]; k.shape(o,.98,0,.52,0,'gloss','#1f1b3a',.012,rx=PI/2); k.shape([(a*1.015,b*1.03) for a,b in o],.07,0,.035,0,'arcsteel','#8d9098',.004,rx=PI/2)
        n=5
        for i in range(n): u=-.72+i*.36; k.box(.325,.78,.016,u,.13,.288,'gloss','#2d2856',.010); k.box(.265,.70,.012,u,.17,.298,'arcvinyl',('#6a1f58','#1f4f7a')[i%2],.006); [k.tube([V(u+g*.1335,.17,.306),V(u+g*.1335,.87,.306)],.0045,'chrome','#dfe3e8',5) for g in (-1,1)]
        t=[(-1.10,-.36),(1.10,-.36),(1.10,.17),(.95,.36),(-.95,.36),(-1.10,.17)]; plank(k,t,1.0,.038,'gloss','#ece8f2',.004); edge(k,t,.999,h=.040); k.tube([V(-.88,.985,.300),V(.88,.985,.300)],.008,G,PINK,6); neon(k,[V(-.88,.10,.30),V(.88,.10,.30)],CYAN,3.6,.007,off=(0,0,.28),each=.8); lamp(k,0,.9,.6,4.,.1,PINK); y=1.0385
        with k.at(-.62,y,-.02,PI): k.box(.40,.10,.40,0,0,0,'gloss','#1c1c24',.014); k.box(.36,.070,.004,0,.014,-.202,'gloss','#2c2c36',.003); k.box(.06,.012,.010,0,.040,-.206,'chrome','#dfe3e8',.002); k.box(.10,.10,.05,0,.10,.06,'gloss','#1c1c24',.008); k.box(.36,.27,.025,0,.17,.04,'gloss',BLACK,.010,rx=.25)
        with k.at(-.62,y,-.02,PI):
            with k.at(0,.17,.04,0,.25): pr(k,'till',.33,.235,0,.137,.0132,lit=True)
        # a screen for the guests: which lanes are free
        with k.at(.42,y,-.06): k.turn([(.10,0),(.105,.004),(.10,.012),(.02,.018),(.018,.14)],mat='arcsteel',col='#b9bdc6',n=24); k.box(.54,.345,.026,0,.12,0,'gloss',BLACK,.010,rx=-.14); pr(k,'desk',.50,.310,0,.291,.0155,0,-.14,0,True); lamp(k,0,.30,.35,2.2,.1,'#7fb2ff')
        k.turn([(.045,0),(.047,.004),(.040,.010),(.036,.028),(.024,.042),(.006,.048),(.006,.056),(0,.058)],.0,y,.20,'chrome','#e8d29a',22,cap=False)      # the bell
        shoe(k,-.22,y,.16,.35,0,1); shoe(k,-.34,y,.15,.15,0,-1); [k.turn([(.026,0),(.028,.004),(.028,.13),(.018,.145),(.018,.15),(.0125,.152),(.0125,.172),(.010,.176),(0,.177)],-.90,y,-.16+i*.075,'gloss',('#e6e9ee','#7fd0ff')[i%2],16,cap=False) for i in range(2)]
        k.turn([(.034,0),(.036,.09),(.033,.09),(.031,.01),(0,.01)],.87,y,.10,'gloss','#22202e',16,cap=False); [k.tube([V(.87+.012*math.cos(q),y+.012,.10+.012*math.sin(q)),V(.87+.030*math.cos(q),y+.155+.012*math.sin(q*3),.10+.030*math.sin(q))],.0036,'gloss',(PINK,CYAN,AMBER,LIME)[i],6,near=True) for i,q in enumerate((.3,1.9,3.6,5.1))]; card(k,.12,y,.22,.1)
        place(k,'desk',0,F0,.95,PI)
    # the sign hangs over it
    with k.at(-2.55,2.62,-1.42,PI/2): [k.tube([V(g*.62,.18,0),V(g*.62,T1-2.62,0)],.006,'metal',BLACK,5) for g in (-1,1)]; k.box(1.60,.40,.09,0,-.20,0,'gloss','#141226',.02,cut=.4); [pr(k,'shoes',1.50,.35,0,0,g*.0462,0 if g>0 else PI,lit=True) for g in (-1,1)]; o=[(a,b) for a,b in rrect(1.62,.42,.05)]; k.tube([V(a,b,0) for a,b in [*o,o[0]]],.010,G,CYAN,6,cap=False); lamp(k,0,-.10,.45,7.,.15,CYAN); lamp(k,0,-.10,-.45,4.,.15,CYAN)
    shoeshelf(k,-3.50,-1.35,PI/2)
def lockers(k,x,z,ry,n=6):
    with k.at(x,F0,z,ry):
        w=.30*n; block(k,w,.45,1.9); k.box(w,1.86,.40,0,.04,0,'metal','#3a3560',.008,cut=.4); k.box(w-.03,.05,.36,0,0,0,'dark','#ffffff',.0); k.box(w+.02,.02,.43,0,1.89,0,'metal','#2a2745',.004,cut=.4)
        for i in range(n):
            for j in range(2):
                u=-w/2+.15+i*.30; q=.075+j*.91; c=('#7a2a6a','#2a6a94','#4a3a8a')[(i+j)%3]; k.box(.282,.885,.016,u,q,.205,'metal',c,.004); vents(k,.15,.09,u,q+.78,.2135,5); vents(k,.15,.09,u,q+.12,.2135,5); k.box(.022,.12,.016,u+.105,q+.40,.217,'chrome','#cfd3d8',.004); k.box(.060,.034,.003,u,q+.66,.2135,'gloss','#f4f1ea',.001,near=True); [k.rod(.006,.006,.05,u-.139,q+b,.212,'metal','#8d9098',6,near=True) for b in (.10,.72)]
def ballreturn(k,n,a):
    """where the balls come back: a hood they roll out of, a track for eight, a dryer for the hands. Its middle is at z -7.35"""
    glow=(CYAN,PINK)[n]; hull='#1d1b2c'
    with k.at(a,F0,-7.35):
        block(k,.52,1.66,.80); plank(k,rrect(.40,1.46,.12),0,.05,'dark','#ffffff',.0); edge(k,rrect(.44,1.50,.14,7),0,[(.0,.05),(.010,.056),(.014,.075),(.010,.11),(-.008,.17),(-.024,.23),(-.032,.29),(-.026,.35),(-.006,.405),(.012,.440)],'gloss',hull,smooth=True); plank(k,rrect(.44,1.50,.14,7),.462,.014,'gloss','#26243a',.0)
        edge(k,rrect(.468,1.528,.15,7),.436,h=.030); o=rrect(.452,1.512,.146,7); k.tube([V(p,.425,q) for p,q in [*o,o[0]]],.006,G,glow,6,cap=False); [pr(k,'returnart',.40,.10,g*.1945,.285,q,g*PI/2) for g in (-1,1) for q in (-.42,.42)]
        # the track: two rails the balls lie on, a rail all round
        [k.tube([V(g*.09,.505,-.40),V(g*.09,.505,.62)],.012,'chrome','#dfe3e8',10) for g in (-1,1)]; R=[(p,q+.12) for p,q in rrect(.40,1.12,.12,7)]; k.tube([V(p,.525,q) for p,q in [*R,R[0]]],.015,'chrome','#dfe3e8',10,cap=False); [k.tube([V(g*.20,.525,q),V(g*.20,.47,q)],.009,'chrome','#dfe3e8',8) for g in (-1,1) for q in (-.28,.12,.52)]; k.box(.26,.012,1.00,0,.474,.12,'rubber','#14141a',.003,cut=.3); [k.box(.30,.022,.020,0,.482,q,'chrome','#cfd3d8',.004) for q in (-.12,.30)]
        # the hood
        N=15 if k.lod==0 else 6; t=np.linspace(0,1,N); prof=[(-.755,.47),(-.765,.60),(-.735,.73),(-.665,.805),(-.575,.825),(-.480,.805),(-.425,.765),(-.405,.735)]; prof=[(a_,b_) for a_,b_ in prof]; q=np.linspace(-1,1,13 if k.lod==0 else 7)
        P=[[(.215*np.sign(u)*min(1,abs(u))**.72*(1-.05*max(0,(b_-.7)*4)),.47+(b_-.47)*(1-.16*abs(u)**3.2)-(.0 if abs(u)<1 else .0),a_+.03*abs(u)**3*(1 if a_<-.6 else -.3)) for u in q] for a_,b_ in prof]; surf(k,P,'gloss',hull,(0,.55,-.55))
        for g in (-1,1): S_=[(p[0 if g<0 else -1][2],p[0 if g<0 else -1][1]) for p in P]; pts=[(a_,b_) for a_,b_ in S_]+[(S_[-1][0]-.0,.47)]; k.shape([(-a_,b_) for a_,b_ in pts],.012,g*.209,0,0,'gloss',hull,.003,ry=PI/2)
        ar=[(.165*math.cos(b_),.475+.235*math.sin(b_)**.8 if math.sin(b_)>0 else .475) for b_ in np.linspace(0,PI,17)]; k.tube([V(u,b_,-.408) for u,b_ in ar],.013,'chrome','#dfe3e8',8); k.shape([(u*.97,b_-.004) for u,b_ in ar],.006,0,0,-.430,'dark','#ffffff',.0); k.quad((-.21,.47,-.42),(.21,.47,-.42),(.21,.70,-.42),(-.21,.70,-.42),'gloss','#12111c',n=(0,0,1)); [k.box(.05,.012,.004,-.10+j*.10,.44+.23+.02,-.415,G,(PINK,AMBER,CYAN)[j],.002) for j in range(3)]
        pr(k,'returnart',.26,.110,0,.782,-.545,0,-1.35); [k.turn([(.021,0),(.021,.006),(.017,.013),(0,.015)],g*.10,.815,-.655,G,(LIME,'#ff4a4a')[g>0],16,rx=-.55,cap=False) for g in (-1,1)]
        # the dryer at the near end, its slits and its button
        k.box(.26,.030,.15,0,.476,.660,'gloss','#26243a',.012); [k.box(.20,.003,.006,0,.505,.615+j*.015,'dark','#ffffff',.0,near=True) for j in range(6)]; k.turn([(.014,0),(.014,.004),(.010,.008),(0,.009)],0,.506,.712,G,'#7fe0ff',12,cap=False)
        lamp(k,0,.90,.1,4.5,.1,glow); [lamp(k,g*.36,.30,0,2.6,.1,glow) for g in (-1,1)]
        if n==0 or True: place(k,'dryer',0,F0,1.10,PI,n=n)
def ballrack(k,x,z):
    """house balls on three curved tiers, free on both sides; the balls come from the app"""
    with k.at(x,F0,z):
        block(k,1.60,.60,1.1)
        for g in (-1,1): k.shape([(.27,0),(.25,.10),(.13,.95),(.09,1.06),(-.09,1.06),(-.13,.95),(-.25,.10),(-.27,0),(-.18,0),(-.14,.06),(.14,.06),(.18,0)],.040,g*.76,0,0,'gloss','#26243a',.008,ry=PI/2); k.tube([V(g*.785,h,z_) for z_,h in ((.255,.10),(.135,.95),(.09,1.055),(-.09,1.055),(-.135,.95),(-.255,.10))],.009,'chrome','#dfe3e8',7); pr(k,'returnart',.20,.095,g*.782,.62,0,g*PI/2)
        for j,h in enumerate((.18,.50,.82)):
            [k.tube([V(-.74,h,g*.070),V(.74,h,g*.070)],.013,'chrome','#dfe3e8',9) for g in (-1,1)]; k.box(1.48,.010,.10,0,h-.045,0,'gloss','#17162a',.003,cut=.4); [k.tube([V(-.74,h-.03,g*.055),V(.74,h-.03,g*.055)],.0035,G,(PINK,CYAN,VIOLET)[j],4) for g in (-1,1)]; [lamp(k,-.4+u*.8,h+.05,g*.32,1.6,.06,(PINK,CYAN,VIOLET)[j]) for u in (0,1) for g in (-1,1)]
            for i in range(6): place(k,'house',-.60+i*.24,F0+h+.1005,0,0)
        k.box(1.56,.028,.22,0,1.055,0,'gloss','#ece8f2',.008,cut=.4); [k.turn([(.026,0),(.028,.004),(.028,.13),(.018,.145),(.0125,.152),(.0125,.172),(0,.175)],-.3+i*.6,1.083,0,'gloss',('#e6e9ee','#7fd0ff')[i],16,cap=False) for i in range(2)]; [k.box(.14,.025,.10,.02+j*.012,1.083+j*.024,.01*j,'cloth',(PINK,'#f4f1ea')[j],.008,ry=.2*j) for j in range(2)]
        place(k,'rack',0,F0,.72,PI); place(k,'rack',0,F0,-.72,0)
def console(k,n,a):
    """the screen in front of the lanes"""
    with k.at(a,F0,-4.72):
        block(k,.5,.4,1.2); plank(k,rrect(.44,.36,.08),0,.018,'arcsteel','#b9bdc6',.004); k.shape([(.10,.018),(.075,.55),(.085,.92),(-.055,.96),(-.090,.55),(-.12,.018)],.26,0,0,0,'gloss',SHELL,.014,ry=PI/2); [k.tube([V(g*.128,h,z_) for z_,h in ((.098,.02),(.073,.55),(.083,.91))],.005,G,(PINK,CYAN)[n],5) for g in (-1,1)]; [k.box(.10,.010,.005,0,.18+j*.03,.095,'dark','#ffffff',.0,near=True) for j in range(5)]
        with k.at(0,1.02,.035,0,-.62): k.box(.62,.40,.055,0,-.20,-.030,'gloss',BLACK,.018); k.box(.585,.365,.004,0,-.1825,-.001,'gloss','#0a0a10',.002); pr(k,'console',.545,.330,0,.012,.0024,lit=True); [k.rod(.010,.010,.006,-.10+j*.10,-.176,-.001,G,(LIME,AMBER,'#ff4a4a')[j],12,rx=PI/2,near=True) for j in range(3)]; o=rrect(.622,.402,.03); k.tube([V(p,q,-.003) for p,q in [*o,o[0]]],.0055,'chrome','#dfe3e8',6,cap=False)
        lamp(k,0,1.30,.34,2.2,.1,'#9ab2ff'); place(k,'console',0,F0,.62,PI,n=n)
def lowwall(k):
    """between the lanes and the hall: panels, a steel rail and lines of light"""
    x,z0,z1=-3.55,-27.,-4.; L=z1-z0; block(k,.22,L,.90,x,F0,(z0+z1)/2); k.box(.12,.84,L,x,F0,(z0+z1)/2,'gloss','#16142a',.01,cut=.5); n=20; e=L/n
    for i in range(n):
        z=z0+(i+.5)*e
        for g in (-1,1): k.box(.018,.60,e-.10,x+g*.067,F0+.12,z,'gloss','#262148',.008,cut=.5); k.box(.012,.50,e-.22,x+g*.079,F0+.17,z,'arcvinyl',(('#54204c','#1f4566')[(i+(g>0))%2]),.006,cut=.5); k.box(.010,.80,.030,x+g*.064,F0+.02,z-e/2,'chrome','#cfd3d8',.003)
    k.box(.20,.030,L+.04,x,F0+.84,(z0+z1)/2,'gloss','#ece8f2',.008,cut=.5); [k.box(.008,.020,L+.05,x+g*.103,F0+.845,(z0+z1)/2,'chrome','#dfe3e8',.002,cut=.5) for g in (-1,1)]; [k.box(.10,.06,L,x+g*.045,F0,(z0+z1)/2,'arcsteel','#8d9098',.004,cut=.5) for g in (-1,1)]
    [neon(k,[V(x+g*.075,F0+.81,z0+.03),V(x+g*.075,F0+.81,z1-.03)],(PINK,CYAN)[g>0],2.6,.007,off=(g*.20,0,0),each=1.5) for g in (-1,1)]; [k.turn([(.075,0),(.075,.86),(.09,.87),(.09,.90),(.06,.925),(0,.93)],x,F0,z,'gloss','#16142a',24,cap=False) for z in (z0,z1)]
def pillars(k):
    """the two pillars between the tables with the cues"""
    for m,z in enumerate((-11.05,-19.55)):
        with k.at(3.,F0,z):
            H_=T1-F0; n=len(homein.BLOCKS); block(k,.5,.34,H_); (homein.BLOCKS[-1].append(1) if len(homein.BLOCKS)>n else None); block(k,1.3,.34,2.0); k.box(.46,H_,.30,0,0,0,'gloss','#1f1b3a',.012,cut=.45); [k.tube([V(g*.24,.1,s*.16),V(g*.24,H_-.1,s*.16)],.008,G,(PINK,CYAN)[(g*s)>0],5) for g in (-1,1) for s in (-1,1)]; [lamp(k,g*.5,1.6+q,s*.4,3.4,.1,(PINK,CYAN)[(g*s)>0]) for g in (-1,1) for s in (-1,1) for q in (0,1.4)]
            for s in (-1,1): k.box(.40,.58,.018,0,1.42,s*.155,'gloss','#8a5a34',.006); pr(k,('post2','rules')[m] if s>0 else ('post3','post2')[m],.38,.545,0,1.71,s*.1665,0 if s>0 else PI); k.tube([V(g*.12,2.12,s*.21) for g in np.linspace(-1,1,5)],.011,G,'#ffe9c8',7); k.tube([V(0,2.06,s*.15),V(0,2.12,s*.17),V(0,2.12,s*.21)],.006,'chrome','#dfe3e8',6); lamp(k,0,2.05,s*.42,3.,.05,'#ffe2b8')
        for g in (-1,1):
            with k.at(3.+g*.45,F0,z):
                W='#4a2415'; k.box(.42,.075,.30,0,0,0,'wood',W,.012); k.box(.36,.010,.24,0,.075,0,'cloth','#0c5a4a',.002); k.box(.42,.050,.12,0,1.02,0,'wood',W,.012); k.box(.030,1.0,.09,-.195,.075,0,'wood',W,.006); k.box(.030,1.0,.09,.195,.075,0,'wood',W,.006); k.box(.42,.018,.16,0,.52,0,'wood',W,.005); k.shape([(-.21,0),(.21,0),(.21,.05),(.12,.075),(0,.105),(-.12,.075),(-.21,.05)],.020,0,1.07,0,'wood',W,.004)
                for j in range(4):
                    u=-.13+j*.087; c=('#2a1a12','#7a1f22','#1f3a66','#1a1a1e')[j]; k.turn([(.0145,.086),(.0150,.10),(.0145,.40),(.0130,.50)],u,0,0,'gloss',c,10,cap=False); k.turn([(.0132,.40),(.0126,.52)],u,0,0,'cloth','#d8d4c8',10,cap=False,near=True); k.turn([(.0126,.50),(.0070,1.44)],u,0,0,'gloss','#d8ae72',10,cap=False); k.turn([(.0072,1.44),(.0070,1.465),(.0062,1.467),(.0058,1.478),(0,1.480)],u,0,0,'gloss','#f4efe2',10,cap=False); ring(k,u,1.072,0,.017,.005,'rubber','#141418',12,5)
                [k.box(.022,.022,.022,-.14+j*.09,.538,.045,'gloss','#2c6fae',.003,near=True) for j in range(2)]; place(k,'cues',0,F0,.52,PI); place(k,'cues',0,F0,-.52,0)
def poster(k,name,x,y,z,ry,w=.62):
    """framed, with a lamp over it"""
    h=w*740/520 if name!='rules' else w*700/520
    with k.at(x,y,z,ry): k.box(w+.07,h+.07,.022,0,-h/2-.035,.012,'gloss','#17162a',.008); k.box(w+.02,h+.02,.006,0,-h/2-.01,.024,'chrome','#cfd3d8',.002); pr(k,name,w,h,0,0,.0278); k.tube([V(0,h/2+.03,.02),V(0,h/2+.10,.06),V(0,h/2+.11,.13)],.007,'chrome','#cfd3d8',6); k.tube([V(-.14,h/2+.105,.14),V(.14,h/2+.105,.14)],.015,'gloss',BLACK,8); k.tube([V(-.13,h/2+.094,.142),V(.13,h/2+.094,.142)],.009,G,'#fff0d0',6); lamp(k,0,h/2+.02,.30,4.5,.05,'#ffe6c4')
def bin_(k,x,z,ry=0):
    with k.at(x,F0,z,ry): block(k,.46,.46,1.0); k.box(.44,.86,.44,0,.02,0,'gloss','#241f45',.02,cut=.4); k.box(.40,.02,.40,0,0,0,'dark','#ffffff',.0); k.box(.46,.10,.46,0,.88,0,'arcsteel','#b9bdc6',.02); k.box(.30,.17,.012,0,.66,.222,'arcsteel','#b9bdc6',.006); k.box(.26,.13,.010,0,.68,.229,'dark','#ffffff',.0); k.box(.262,.125,.006,0,.683,.226,'arcsteel','#8d9098',.004,rx=.22); pr(k,'cup',.28,.14,0,.36,.2212,part=(0,0,.5,1)); k.box(.30,.008,.20,0,.981,0,'gloss','#7a1f58',.004)
def exitsign(k,x,y,z,ry):
    with k.at(x,y,z,ry): k.box(.44,.20,.06,0,-.10,.03,'gloss','#0c3a22',.008); pr(k,'exit',.42,.17,0,0,.0612,lit=True); lamp(k,0,-.1,.25,1.8,.05,'#4aff9a')
def extinguisher(k,x,z,ry):
    with k.at(x,F0+.75,z,ry): k.turn([(.055,0),(.060,.01),(.060,.36),(.048,.41),(.022,.43),(.020,.46)],0,0,.075,'gloss','#c2141c',22); k.box(.05,.03,.09,0,.455,.09,'metal','#2a2a30',.006); k.box(.03,.012,.13,0,.50,.10,'metal','#2a2a30',.004,rx=-.2); k.tube([V(.03,.46,.08),V(.085,.42,.09),V(.085,.12,.10),V(.075,.06,.10)],.008,'rubber','#17171b',7); k.box(.09,.10,.004,0,.18,.1345,'gloss','#f4f1ea',.001); k.box(.10,.03,.03,0,.24,.01,'metal','#3a3a42',.003)
def speaker(k,x,y,z,ry,rx=.35):
    with k.at(x,y,z,ry,rx): k.box(.34,.52,.28,0,-.26,.14,'gloss',BLACK,.02); k.box(.30,.48,.008,0,-.24,.284,'plain','#1c1c22',.002); [k.turn([(r,0),(r*.96,.006),(r*.55,-.010),(r*.30,-.004),(0,.004)],0,h,.290,'rubber','#0c0c10',24,rx=PI/2,cap=False) for r,h in ((.115,-.09),(.055,.13))]; [ring_(k,0,h,.290,r) for r,h in ((.118,-.09),(.058,.13))]
def ring_(k,x,y,z,R): c=np.linspace(0,2*PI,25); k.tube(np.stack([x+R*np.cos(c),y+R*np.sin(c),0*c+z],1),.004,'chrome','#8d9098',5,cap=False)
def spots(k,x,z0,z1,n,cols):
    """a track under the ceiling with lamps that point somewhere"""
    k.box(.035,.030,abs(z1-z0),x,T1-.06,(z0+z1)/2,'metal',BLACK,.004)
    for i in range(n):
        z=z0+(i+.5)*(z1-z0)/n; c=cols[i%len(cols)]
        with k.at(x,T1-.17,z,ry=(i%2-.5)*1.6,rx=.55): k.turn([(.028,-.02),(.045,.0),(.048,.13),(.040,.14)],0,-.12,0,'gloss',BLACK,18,cap=False); k.turn([(.041,.008),(0,.006)],0,-.12,0,G,c,16,cap=False); k.turn([(.041,.008),(0,.006)],0,-.12,0,G,c,16,rx=PI,cap=False)
        k.tube([V(x,T1-.06,z),V(x,T1-.17,z)],.007,'metal',BLACK,5); lamp(k,x,T1-.42,z,7.,.08,c)
