"""The first people by the lake, and a town of the 1880s."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; from parts import *; from nature import rock
FLOOR=.30
def store(k,name,w,h,wall,trim='#efe2c4',siding='boards',front='flat',door='#4b2f1e',leaf2=False,win='shop',two=False,post='square',postcol=None,porch='shingle',roof='#6b5642',shut=None,balcony=False,extra=None,bat=False,open_=False,glass=1,lit=True):
    d=8.; k.box(w-.5,FLOOR+1.7,d,0,-1.7,-d/2-.05,'rock','#b4ab9c',.02,cut=2.); top=h+2.0; H=[]; y0=FLOOR; dw,dh=(1.05,2.25) if not leaf2 and not bat else (1.5,2.3)
    if open_: dw,dh=(3.6,2.9)
    H.append((-dw/2,dw/2,0,dh)); ws=[]
    ww,wh,wy=dict(shop=(2.05,1.75,.62),six=(1.05,1.65,.80),bars=(.95,1.0,1.15),arch=(1.1,1.9,.70),small=(.85,1.15,1.05)).get(win,(1.1,1.6,.8)); xs=[-w*.31,w*.31]
    if win=='six' and not open_: xs=[-w*.37,-w*.21,w*.21,w*.37]
    if open_: xs=[-w*.36,w*.36] if w>9 else []; 
    for x in xs: ws.append((x,wy,ww,wh)); H.append((x-ww/2,x+ww/2,wy,wy+wh))
    up=[]
    if two:
        for x in ([-w*.37,-w*.21,w*.21,w*.37] if not balcony else [-w*.34,w*.34]): up.append((x,3.42,1.0,1.55)); H.append((x-.5,x+.5,3.42,4.97))
        if balcony: H.append((-.55,.55,2.98,5.18))
        else: up.append((0,3.42,1.0,1.55)); H.append((-.5,.5,3.42,4.97))
    # the front wall, higher than the roof behind it
    f=dict(boards=lambda:k.boards(w,top,0,y0,0,col=wall,holes=H),upright=lambda:k.boards(w,top,0,y0,0,col=wall,holes=H,upright=True,each=.24,mat='wood'),planks=lambda:k.boards(w,top,0,y0,0,col=wall,holes=H,each=.21,mat='wood'),brick=lambda:k.wall(w,top,0,y0,0,'brick',wall,H,deep=.16))[siding]; f(); k.box(w,h-dh-.2 if False else 1.95,.05,0,y0+h+.0,-.05,'wood','#7d6a52',mid=True)
    if siding!='brick': [k.box(.16,top,.06,e*(w/2-.08),y0,.035,'paint',trim) for e in (-1,1)]; k.box(w,.16,.05,0,y0,.035,'paint',trim)
    Y=y0+top
    if front=='flat': cornice(k,w,Y-.02,0,'paint',trim)
    if front=='step': k.box(w*.56,.62,.12,0,Y,-.04,'paint' if siding!='upright' else 'wood',wall); cornice(k,w*.56,Y+.60,0,'paint',trim); [k.box(w*.22+.12,.10,.34,e*w*.39,Y-.02,.05,'paint',trim) for e in (-1,1)]; k.boards(w*.56,.62,0,Y,.0,col=wall) if siding=='boards' else None
    if front=='gable': 
        k.shape([(-w/2,0),(w/2,0),(w/2,.15),(0,1.25),(-w/2,.15)],.08,0,Y,-.045,'paint' if siding=='boards' else 'wood',wall); [k.bar(V(e*(w/2+.12),Y+.10,.06),V(0,Y+1.30,.06),.26,.09,'paint',trim) for e in (-1,1)]
        t=np.linspace(0,2*PI,28); k.tube(np.stack([.42*np.cos(t),Y+.48+.42*np.sin(t),0*t+.03],1),.045,'paint',trim,8,cap=False); k.turn([(.40,0),(0,.01)],0,Y+.48,0.01,'dark','#1a1612',24,rx=PI/2)
    if front=='arch':
        t=np.linspace(0,PI,17); k.shape([(-w/2,0),(w/2,0),(w/2,.28)]+[(w*.36*math.cos(a),.28+.78*math.sin(a)) for a in t]+[(-w/2,.28)],.12,0,Y,-.04,'plaster' if siding=='brick' else 'paint',wall if siding!='brick' else trim); a=np.stack([w*.36*np.cos(t),Y+.28+.78*np.sin(t),0*t+.05],1); k.tube(a,.07,'paint',trim,8); [k.box(w*.14+.2,.12,.30,e*w*.43,Y+.24,.05,'paint',trim) for e in (-1,1)]; [k.turn([(.10,0),(.13,.06),(.05,.12),(.14,.26),(.13,.36),(.04,.46),(0,.52)],e*(w/2-.1),Y+.36,.02,'paint',trim,14) for e in (-1,1)]
    # sign board
    k.box(w*.80,1.0,.05,0,y0+h+.62,.045,'paint',trim,.01); k.plate(name,w*.80-.12,.88,0,y0+h+1.12,.075); [k.box(w*.80+.06,.06,.08,0,y0+h+q,.05,'paint',trim) for q in (.56,1.62)]
    # door and windows
    if bat:
        k.box(dw+.6,dh+.5,.02,0,y0,-1.6,'room','#6a5238'); k.quad((-dw/2-.3,y0+dh+.4,0),(dw/2+.3,y0+dh+.4,0),(dw/2+.3,y0+dh+.4,-1.6),(-dw/2-.3,y0+dh+.4,-1.6),'room','#4a3c2a',n=(0,-1,0)); [k.quad((e*dw/2,y0,-.02),(e*dw/2,y0,-1.6),(e*dw/2,y0+dh,-1.6),(e*dw/2,y0+dh,-.02),'room','#5a4632',n=(-e,0,0)) for e in (-1,1)]; k.quad((-dw/2,y0+.01,0),(dw/2,y0+.01,0),(dw/2,y0+.01,-1.6),(-dw/2,y0+.01,-1.6),'wood','#7a5c3e',n=(0,1,0)); [k.box(.13,dh+.10,.12,e*(dw/2+.06),y0,.03,'paint',trim) for e in (-1,1)]; k.box(dw+.4,.14,.14,0,y0+dh,.03,'paint',trim)
        for e in (-1,1):
            with k.at(e*dw/2,y0+.50,.02,e*.35):
                t=np.linspace(0,1,9); o=[(-e*.02,0),(-e*.72,0)]+[(-e*(.72-.70*q),1.08+.22*math.sin(q*PI/2)) for q in t]; k.shape(o,.03,0,0,-.004,'wood','#7a4a2a',.004); [k.box(.60,.045,.012,-e*.37,.12+i*.092,.016,'wood','#8a5632',.003,rx=-.5,near=True) for i in range(9)]; [k.box(.07,1.10,.045,-e*q,0,0,'wood','#6b3f22') for q in (.05,.68)]; k.box(.70,.08,.045,-e*.37,.0,0,'wood','#6b3f22')
    elif open_: 
        [k.box(.18,dh+.1,.2,e*(dw/2+.09),y0,0,'wood','#6b543c') for e in (-1,1)]; k.box(dw+.7,.22,.24,0,y0+dh,.0,'wood','#6b543c'); D=5.; k.box(dw+2,dh+.4,.04,0,y0,-D,'wood','#5a4632'); [k.box(.04,dh+.4,D,e*(dw/2+1),y0,-D/2,'wood','#5f4a36',cut=1.4) for e in (-1,1)]; k.quad((-dw/2-1,y0+dh+.4,0),(dw/2+1,y0+dh+.4,0),(dw/2+1,y0+dh+.4,-D),(-dw/2-1,y0+dh+.4,-D),'wood','#4a3a2a',n=(0,-1,0)); k.box(dw+2,.05,D,0,y0-.05,-D/2,'soil','#b09a80',cut=1.2)
        for e in (-1,1):
            with k.at(e*(dw/2+.10),y0,.10,e*2.15): 
                X=-e*dw/4; k.boards(dw/2,dh,X,0,0,col=wall,mat='wood',upright=True,each=.22); [k.box(dw/2,.14,.04,X,q,.045,'wood','#6b543c') for q in (.15,dh/2,dh-.3)]; k.bar(V(X-dw/4+.1,.25,.06),V(X+dw/4-.1,dh/2-.05,.06),.035,.13,'wood','#6b543c',(0,0,1)); [k.box(.42,.05,.012,-e*.18,q+.05,.07,'metal','#2e2e30',near=True) for q in (.15,dh-.3)]; k.boards(dw/2,dh,X,0,-.02,PI,'wood',wall,.22,upright=True)
    else: k.door(dw,dh,0,y0,0,0,door,trim,(2,3),glass,leaf2=leaf2)
    for x,y,a,b in ws:
        if win=='bars': k.window(a,b,x,y0+y,0,frame=trim,cols=1,rows=1,inside='',lit=lit); [k.rod(.012,.012,b,x-a/2+.1+i*(a-.2)/5,y0+y,.045,'metal','#2a2a2c',8) for i in range(6)]; [k.box(a,.035,.012,x,y0+y+q*b,.045,'metal','#2a2a2c') for q in (.25,.7)]
        else: k.window(a,b,x,y0+y,0,frame=trim,cols=dict(shop=4,six=2,arch=2).get(win,2),rows=dict(shop=3,six=3,arch=2).get(win,2),inside='shop' if win=='shop' else 'curtain',shut=shut if win!='shop' else None,lit=lit)
        if win=='arch': t=np.linspace(0,PI,11); k.shape([(a/2*math.cos(q)*1.25,.42*math.sin(q)*1.2) for q in t],.10,x,y0+y+b+.05,.03,'plaster',trim); k.shape([(-.09,0),(.09,0),(.13,.32),(-.13,.32)],.16,x,y0+y+b+.32,.05,'plaster',trim)
    for x,y,a,b in up: k.window(a,b,x,y0+y,0,frame=trim,shut=shut,lit=lit)
    if balcony and two: k.door(1.05,2.15,0,y0+2.98,0,0,door,trim,(2,3),2)
    # boardwalk and its roof
    P=2.35; deck(k,w,P,FLOOR,0); steps(k,1.5,0,FLOOR,P-.05,1); xs=np.linspace(-w/2+.14,w/2-.14,5 if w>8 else 4); ph=2.62; pc=postcol or trim; posts(k,FLOOR,P-.16,xs,ph,post,'paint' if post!='log' else 'wood',pc); yb=FLOOR+ph; k.box(w+.1,.20,.16,0,yb,P-.16,'paint' if post!='log' else 'wood',pc); 
    if post!='log': braces(k,yb,P-.16,xs,'paint',pc)
    if balcony:
        k.box(w+.16,.06,P+.12,0,yb+.20,P/2,'wood','#8f7757',cut=2.); [k.box(.07,.16,P,x,yb+.04,P/2-.05,'wood','#7b654a',near=True) for x in np.linspace(-w/2+.3,w/2-.3,13)]; cornice(k,w,yb+.02,P-.08,'paint',trim,.9,.16,dent=False); a=yb+.26; k.rail((-w/2+.08,a,P-.10),(w/2-.08,a,P-.10),.95,trim,turned=True); [k.rail((e*(w/2-.08),a,.10),(e*(w/2-.08),a,P-.10),.95,trim,turned=True) for e in (-1,1)]; posts(k,a,P-.16,xs,2.35,post,'paint',pc); k.box(w+.1,.18,.14,0,a+2.35,P-.16,'paint',pc); braces(k,a+2.35,P-.16,xs,'paint',pc,.34); k.shingles(w+.3,P+.42,0,a+2.52,P+.10,.20,col=roof)
    else:
        if porch=='shingle': k.shingles(w+.3,P+.45,0,yb+.16,P+.16,.23,col=roof)
        else: k.tin(w+.3,P+.45,0,yb+.20,P+.16,.23,col='#b5a99a',mat='rust')
        [k.bar(V(x,yb+.17,P+.02),V(x,yb+.17+P*.235,.02),.05,.10,'wood','#7b654a',near=True) for x in np.linspace(-w/2+.2,w/2-.2,11)]
    # sides, back, roof
    for e in (-1,1):
        q=[(-1.6,-.6,.9,2.4),(1.8,2.8,.9,2.4)]; (k.wall(d,h+1.05,e*(w/2-.10),y0,-d/2,'brick',wall,q,ry=e*PI/2,deep=.1) if siding=='brick' else k.boards(d,h+1.05,e*(w/2-.12),y0,-d/2,e*PI/2,'paint' if siding=='boards' else 'wood',wall,.21,q,upright=siding=='upright')); [k.window(1.,1.5,e*(w/2-.10),y0+.9,-d/2-e*x,ry=e*PI/2,frame=trim,lit=lit) for x in (-1.1,2.3)]
    k.wall(w-.24,h+1.05,0,y0,-d+.02,'wood',wall,ry=PI,gable=.9 if siding!='brick' else 0); k.door(.95,2.1,1.2,y0,-d,PI,door,trim,(2,2)); gable(k,w-.24,d-.5,y0+h+.6,1.15,-d/2-.27,.18,roof); chimney(k,-w*.3,y0+h+.4,-d*.62,1.7,.5,.5)
    if extra: extra(k,w,h,P)
def goods(k,w,h,P):
    y=FLOOR; [sack(k,-w*.31+x,y+q,.55+z,a,s=.95) for x,q,z,a in ((-.35,0,0,.3),(.12,0,.05,1.2),(-.12,0,.42,2.2))]; k.box(1.5,.06,.55,w*.31,y+.62,.45,'wood','#8f7350'); [k.box(.06,.62,.06,w*.31+e*.65,y,.45+g*.2,'wood','#7a6146') for e in (-1,1) for g in (-1,1)]
    for i in range(3):
        with k.at(w*.31-.48+i*.48,y+.68,.45): [k.box(.42,.13,.02,0,0,g*.19,'wood','#b79a6a') for g in (-1,1)]; [k.box(.02,.13,.40,g*.20,0,0,'wood','#b79a6a') for g in (-1,1)]; [k.turn([(.0,0),(.032,.012),(.042,.04),(.034,.07),(.01,.075)],-.13+.09*(j%4),.03+.03*(j//8),-.12+.12*(j//4%3),'gloss',('#a82a1c','#c9862a','#6f8f3a')[i],8,near=True) for j in range(16)]
    k.turn([(.012,0),(.012,1.15)],w*.1,y,.22,'wood','#c9a878',8,rx=-.12); k.turn([(.10,0),(.13,.05),(.05,.34),(.02,.40)],w*.1,y,.36,'cloth','#c9b06a',12)
def saloon(k,w,h,P): lantern(k,-1.35,FLOOR+2.35,.03); lantern(k,1.35,FLOOR+2.35,.03); bench2(k,-w*.33,FLOOR,.42); spitto(k,1.7,FLOOR,.4)
def spitto(k,x,y,z): k.turn([(.10,0),(.13,.04),(.12,.12),(.07,.16),(.13,.21),(.12,.215),(.05,.15)],x,y,z,'metal','#b88a3a',16)
def bench2(k,x,y,z,ry=0):
    with k.at(x,y,z,ry): k.box(1.6,.045,.36,0,.44,0,'wood','#8f7350'); [k.shape([(-.17,0),(-.09,0),(0,.10),(.09,0),(.17,0),(.15,.44),(-.15,.44)],.05,e*.62,0,0,'wood','#7a6146',ry=PI/2) for e in (-1,1)]; k.box(1.25,.10,.03,0,.32,0,'wood','#7a6146')
def rocker(k,x,y,z,ry=0):
    with k.at(x,y,z,ry):
        t=np.linspace(-.42,.42,9); [k.tube(np.stack([0*t+e*.24,.03+.22*t*t,t],1),.017,'wood','#6b4a2e',7) for e in (-1,1)]; [k.tube([V(e*.24,.05,.20),V(e*.24,.62,.22)],.018,'wood','#6b4a2e',7) for e in (-1,1)]; [k.tube([V(e*.24,.05,-.20),V(e*.23,.42,-.22),V(e*.22,1.12,-.36)],.018,'wood','#6b4a2e',7) for e in (-1,1)]; k.box(.52,.035,.48,0,.40,0,'wood','#8a6240'); [k.box(.05,.03,.50,e*.25,.62,.0,'wood','#6b4a2e') for e in (-1,1)]; [k.tube([V(-.15+i*.075,.43,-.22),V(-.15+i*.075,1.05,-.34)],.009,'wood','#7a5636',6,near=True) for i in range(5)]; k.box(.50,.10,.03,0,1.03,-.345,'wood','#6b4a2e',rx=.12)
def sheriff(k,w,h,P): rocker(k,w*.31,FLOOR,.75,.25); k.box(1.1,.85,.03,-1.35,FLOOR+1.2,.045,'wood','#8f7350'); [k.box(.24,.32,.004,-1.66+i*.31,FLOOR+1.40-.05*(i%2),.064,'paint','#e6d6ae',.001,rz=.03*(i-1)) for i in range(3)]; [k.box(.12,.12,.002,-1.66+i*.31,FLOOR+1.52-.05*(i%2),.067,'rubber','#4a3a2c',0,near=True) for i in range(3)]; t=np.linspace(0,2*PI,11)[:-1]; k.shape([((.26 if i%2 else .12)*math.sin(a),(.26 if i%2 else .12)*math.cos(a)) for i,a in enumerate(t)],.03,0,FLOOR+2.55+.14,.12,'metal','#c9a23c',.004); lantern(k,.95,FLOOR+2.3,.03)
def barber(k,w,h,P):
    x=1.05; k.turn([(.10,0),(.12,.03),(.09,.08),(.085,.10)],x,FLOOR,.30,'paint','#efe9da',18)
    for i in range(18): k.turn([(.082,0),(.082,.081)],x,FLOOR+.10+i*.08,.30,'gloss',('#b8261d','#f1ede2','#24468a','#f1ede2')[i%4],18,cap=False)
    k.turn([(.09,0),(.12,.05),(.10,.08),(.12,.13),(.10,.22),(0,.27)],x,FLOOR+1.54,.30,'metal','#c9a23c',18); bench2(k,-w*.31,FLOOR,.42)
def smith(k,w,h,P):
    y=FLOOR; k.box(1.5,.85,1.1,-1.3,y,-3.6,'brick','#8f5a48',.02); k.box(1.3,.05,.9,-1.3,y+.85,-3.6,'rubber','#1c1a19'); k.turn([(.34,0),(.20,.03),(.05,.07)],-1.3,y+.88,-3.55,'glow','#ff6a1c',14); k.shape([(-.85,0),(.85,0),(.35,1.0),(.30,2.2),(-.30,2.2),(-.35,1.0)],.9,-1.3,y+1.35,-3.8,'brick','#8f5a48')
    with k.at(.7,y,-1.7): k.turn([(.24,0),(.21,.52)],mat='bark',n=14); k.shape([(-.17,0),(.17,0),(.12,.06),(.07,.10),(.08,.17),(.20,.19),(.22,.28),(-.24,.28),(-.42,.24),(-.24,.20),(-.08,.17),(-.07,.10),(-.12,.06)],.13,0,.52,0,'metal','#4a4c50',.008); k.box(.30,.05,.06,.05,.80,0,'metal','#6a6d70',ry=.5); k.rod(.014,.012,.34,.20,.83,-.08,'wood','#a5845a',8,rz=-1.5)
    [k.box(.035,.30+.05*(i%3),.012,-.9+i*.24+w*.0,y+1.6,-4.92,'metal','#44464a',near=True) for i in range(12)]; t=np.linspace(-.6,PI+.6,12); [k.tube(np.stack([w*.42+.0+.075*np.cos(t),y+1.35+i*.26-.075*np.sin(t),0*t+.05],1),.011,'metal','#55585c',6) for i in range(3)]
    k.turn([(.30,0),(.33,.40),(.34,.55),(.31,.55),(.30,.10)],-.3,y,-1.9,'wood','#7d5f40',18); k.turn([(.30,0),(0,.004)],-.3,y+.45,-1.9,'gloss','#2a3438',18)
def stable(k,w,h,P): k.box(1.5,1.6,.03,0,FLOOR+h+.0-.0+.0,-.02,'dark') if False else None; k.bar(V(0,FLOOR+h+2.2,-.4),V(0,FLOOR+h+2.2,1.5),.14,.18,'wood','#5f4a36'); k.tube([V(0,FLOOR+h+2.1,1.3),V(0,FLOOR+h+1.7,1.3)],.014,'cloth','#b59a6a',6); t=np.linspace(-1.2,PI,8); k.tube(np.stack([.07*np.cos(t),FLOOR+h+1.62-.07*np.sin(t),0*t+1.3],1),.012,'metal','#4a4c50',6); [hay(k,-1.6+x,FLOOR,-3.8+z) for x,z in ((0,0),(.2,.9))]
def hay(k,x,y,z,a=0):
    with k.at(x,y,z,a): k.box(1.0,.46,.52,0,0,0,'thatch','#d8bc72',.03); [k.box(.02,.475,.535,q,-.007,0,'cloth','#8a6a3a',.002) for q in (-.28,.28)]
STORES={ # name: arguments. widths: 9.6 on the west side, 9.4 on the others
'saloon':dict(name='SALOON',w=9.6,h=5.2,wall='#8f4a34',front='step',win='six',two=True,balcony=True,post='turned',bat=True,extra=saloon,roof='#5f4c3a'),
'hotel':dict(name='HOTEL',w=9.4,h=5.2,wall='#c8bfa0',trim='#f1ead8',front='arch',win='six',two=True,balcony=True,post='turned',leaf2=True,shut='#3f5a44',door='#5a3322',roof='#6a5644',extra=lambda k,w,h,P:(rocker(k,-w*.29,FLOOR,.8,.15),rocker(k,w*.30,FLOOR,.8,-.2))),
'general':dict(name='GENERAL STORE',w=9.6,h=3.6,wall='#6f8a72',trim='#efe6cc',front='flat',win='shop',leaf2=True,door='#3c5140',extra=goods),
'bank':dict(name='BANK',w=9.4,h=3.9,wall='#c98a6c',trim='#e6dcc4',siding='brick',front='arch',win='arch',leaf2=True,door='#3f2b1e',post='square',roof='#5d5048'),
'smith':dict(name='BLACKSMITH',w=9.4,h=3.6,wall='#8a7050',siding='upright',front='gable',open_=True,win='none',post='log',postcol='#7a634a',porch='tin',extra=smith,trim='#a58c68'),
'stable':dict(name='STABLE',w=9.4,h=3.9,wall='#9a5238',siding='upright',front='gable',open_=True,win='none',post='log',postcol='#7a634a',extra=stable,trim='#e6d8b8'),
'sheriff':dict(name='SHERIFF',w=9.6,h=3.6,wall='#a89878',trim='#e9dfc6',siding='planks',front='flat',win='bars',door='#4a3a2a',glass=0,extra=sheriff),
'barber':dict(name='BARBER',w=9.4,h=3.5,wall='#dcd6c4',trim='#7a2a26',front='step',win='shop',door='#7a2a26',extra=barber),
'telegraph':dict(name='TELEGRAPH',w=9.4,h=3.4,wall='#7f8c90',trim='#e9e2cf',front='flat',win='six',door='#33424a',extra=lambda k,w,h,P:bench2(k,-1.6,FLOOR,.42)),
'assay':dict(name='ASSAY OFFICE',w=9.4,h=3.5,wall='#b59a6c',trim='#5b4630',siding='planks',front='step',win='small',door='#5b4630',porch='tin',extra=lambda k,w,h,P:(sack(k,2.1,FLOOR,.5,s=.8),sack(k,2.5,FLOOR,.6,1.,s=.8)))}
def farmhouse(k,wall='#d9cdb0',trim='#f4efe2',roof='#6b5140',porch=True,shut='#4f6a5a',chim='#a4604a',siding='boards',kind='shingle'):
    """local: 9 wide, 7 deep, front to +z"""
    w,d,h,y=9.,7.,3.1,.45; k.box(w-.1,2.4,d-.1,0,-1.98,0,'rock','#b8ae9e',.02,cut=1.6); D=(-.45,.55,0,2.15); H=[D]+[(x-.55,x+.55,.85,2.45) for x in (-2.9,-1.55 if False else 2.1,3.45)]; k.boards(w,h,0,y,d/2,col=wall,holes=H); [k.window(1.1,1.6,x,y+.85,d/2,frame=trim,shut=shut if x!=3.45 and x!=2.1 else None) for x in (-2.9,2.1,3.45)]; k.door(1.,2.15,.05,y,d/2,0,'#6b3a2a',trim,(2,3),1)
    k.boards(w,h,0,y,-d/2,PI,col=wall,holes=[(-2.6,-1.5,.85,2.45),(1.5,2.6,.85,2.45)]); [k.window(1.1,1.6,x,y+.85,-d/2,PI,frame=trim) for x in (-2.05,2.05)]
    for e in (-1,1): k.boards(d,h,e*w/2,y,0,e*PI/2,col=wall,holes=[(-2.2,-1.1,.85,2.45),(1.1,2.2,.85,2.45),(-.45,.45,h+.45,h+1.55)],gable=2.28); [k.window(1.1,1.6,e*w/2,y+.85,-e*x,ry=e*PI/2,frame=trim) for x in (-1.65,1.65)]; k.window(.9,1.1,e*w/2,y+h+.45,0,ry=e*PI/2,frame=trim); [k.box(.14,h,.14,e*w/2,y,g*d/2,'paint',trim) for g in (-1,1)]
    ridge_x(k,w,d,y+h,2.5,.5,roof,kind); chimney(k,-2.6,y+h+1.0,-.9,2.0,.7,.6,chim,pots=2)
    if porch: P=2.2; W=w-.6; 
    if porch:
        with k.at(0,0,d/2): deck(k,W,P,y-.05,0); steps(k,1.6,.05,y-.05,P,2); xs=[-W/2+.12,-1.55,1.65,W/2-.12]; posts(k,y-.05,P-.14,xs,2.45,'turned','paint',trim); k.box(W+.1,.18,.14,0,y+2.40,P-.14,'paint',trim); braces(k,y+2.40,P-.14,xs,'paint',trim,.34); k.shingles(W+.4,P+.4,0,y+2.52,P+.12,.24,col=roof) if kind=='shingle' else k.tin(W+.4,P+.4,0,y+2.56,P+.12,.24,col=roof); [k.rail((a+.08,y-.05,P-.14),(b-.08,y-.05,P-.14),.85,trim,turned=True) for a,b in zip(xs,xs[1:]) if not a<.05<b]; [k.rail((e*(W/2-.12),y-.05,.05),(e*(W/2-.12),y-.05,P-.2),.85,trim,turned=True) for e in (-1,1)]; rocker(k,-2.9,y-.05,.95,.3)
    [k.tube([V(e*(w/2+.40),y+h-.30,d/2+.45),V(e*(w/2+.06),y+h-.62,d/2+.10),V(e*(w/2+.06),y+.2,d/2+.10),V(e*(w/2+.06),y+.05,d/2+.30)],.045,'metal','#c4c0b4',8,near=True) for e in (-1,1)]
def barn(k,col='#96402c',trim='#eee4d0',roof='#6a625a'):
    w,d,h=10.,8.,4.6; k.box(w+.05,1.9,d+.05,0,-1.6,0,'rock','#aaa192',.02,cut=1.6); y=.3; prof=[(-w/2,h),(-w*.33,h+2.1),(0,h+3.2),(w*.33,h+2.1),(w/2,h)]
    H=[(-1.6,1.6,0,3.2),(-.75,.75,h+.55,h+1.9)]; n=round(w/.25)
    for g in (1,-1):
        with k.at(0,y,g*d/2,0 if g>0 else PI):
            if k.lod: k.shape([(-w/2,0),(w/2,0)]+prof[::-1],.05,0,0,-.03,'wood',col)
            else:
                k.shape([(-w/2,0),(w/2,0)]+prof[::-1],.02,0,0,-.03,'wood','#6b3020')
                for i in range(n):
                    x=-w/2+(i+.5)*w/n; top=np.interp(x,[p[0] for p in prof],[p[1] for p in prof]); cuts=[q for q in H[:(2 if g>0 else 0)] if q[0]-.1<x<q[1]+.1]; y0=0
                    for q in cuts+[(0,0,top,top)]:
                        if q[2]-y0>.05: k.box(w/n-.012,q[2]-y0,.025,x,y0,.0,'wood',col,.004,vary=.09)
                        y0=q[3]
            for a,b in zip(prof,prof[1:]): k.bar(V(*a,.05),V(*b,.05),.05,.18,'paint',trim)
            [k.box(.16,h,.05,e*(w/2-.08),0,.03,'paint',trim) for e in (-1,1)]
            if g>0:
                for e in (-1,1):
                    with k.at(e*1.6,0,.05,e*1.9): 
                        X=-e*.8; k.boards(1.58,3.1,X,.05,0,mat='wood',col=col,upright=True,each=.2); [k.box(1.58,.15,.03,X,q,.04,'paint',trim) for q in (.05,1.5,3.0)]; [k.box(.15,3.1,.03,X+r*.71,.05,.04,'paint',trim) for r in (-1,1)]; [k.bar(V(X-.70,q,.045),V(X+.70,q+1.35,.045),.03,.13,'paint',trim,(0,0,1)) for q in (.2,1.65)]; k.box(1.58,3.1,.02,X,.05,-.02,'wood','#7d5a42')
                k.quad((-1.6,.02,-4.5),(1.6,.02,-4.5),(1.6,3.2,-4.5),(-1.6,3.2,-4.5),'dark','#2a221a'); [k.quad((e*1.6,0,0),(e*1.6,0,-4.5),(e*1.6,3.2,-4.5),(e*1.6,3.2,0),'dark','#3a2e24',n=(-e,0,0)) for e in (-1,1)]; k.quad((-1.6,.02,0),(1.6,.02,0),(1.6,.02,-4.5),(-1.6,.02,-4.5),'soil','#a08a70',n=(0,1,0)); k.quad((-1.6,3.2,0),(1.6,3.2,0),(1.6,3.2,-4.5),(-1.6,3.2,-4.5),'dark','#2a221a',n=(0,-1,0)); [k.box(.17,3.3,.06,e*1.69,0,.03,'paint',trim) for e in (-1,1)]; k.box(3.75,.18,.07,0,3.2,.03,'paint',trim); [hay(k,-.9+.4*i,.0+.47*(i//2),-2.6-.3*(i%2),.1*i) for i in range(4)]
                k.quad((-.75,h+.55,-.5),(.75,h+.55,-.5),(.75,h+1.9,-.5),(-.75,h+1.9,-.5),'dark','#241d17'); hay(k,.1,h+.55,-.35); [k.box(.10,1.45,.05,e*.8,h+.5,.03,'paint',trim) for e in (-1,1)]; [k.box(1.7,.10,.05,0,q,.03,'paint',trim) for q in (h+.45,h+1.9)]; k.bar(V(0,h+2.55,-.5),V(0,h+2.55,1.1),.12,.16,'wood','#5f4a36')
    for e in (-1,1): k.boards(d,h,e*(w/2),y,0,e*PI/2,'wood',col,.25,[(-2.6,-1.8,1.4,2.3),(-.4,.4,1.4,2.3),(1.8,2.6,1.4,2.3)],upright=True,vary=.09); [k.window(.8,.9,e*w/2,y+1.4,-e*x,ry=e*PI/2,frame=trim,inside='') for x in (-2.2,0,2.2)]
    for e in (-1,1):
        for (a,b),(c,f) in (((prof[4][0]*1.035,prof[4][1]-.16),prof[3]),(prof[3],(0,prof[2][1]))): run=math.hypot(a-c,f-b)+.03; k.shingles(d+.7,run,e*a,y+b+.05,0,math.atan2(f-b,a-c),ry=e*PI/2,col=roof)
    k.box(.24,.05,d+.7,0,y+h+3.25,0,'wood',roof); k.box(1.0,.7,1.0,0,y+h+3.0,-1.2,'paint',trim); [k.shingles(1.3,.78,0,y+h+3.68,-1.2+e*.62,.62,ry=0 if e>0 else PI,col=roof,each=.14,wide=.12) for e in (-1,1)]; k.rod(.012,.008,.9,0,y+h+4.1,-1.2,'metal','#3a3a3c',8); k.shape([(-.35,0),(.1,.05),(.3,-.03),(.34,.10),(.1,.14),(-.1,.22),(-.35,.18)],.012,0,y+h+4.75,-1.2,'metal','#3a3a3c',.002)
def watertower(k):
    L=[(-1.5,-1.5),(1.5,-1.5),(1.5,1.5),(-1.5,1.5)]; [k.bar(V(x*1.28,-.6,z*1.28),V(x,6.0,z),.24,.24,'wood','#7a6248',(1,0,0)) for x,z in L]; [k.box(.55,.35,.55,x*1.27,-.15,z*1.27,'rock','#b0a696',.03) for x,z in L]
    for i in range(4):
        a,b=L[i],L[(i+1)%4]; f=lambda p,t:V(p[0]*(1.28-.28*t),-.6+6.6*t,p[1]*(1.28-.28*t)); [k.bar(f(a,q),f(b,q),.10,.18,'wood','#7a6248') for q in (.36,.66,.97)]; [k.bar(f(p,u),f(q,v),.05,.13,'wood','#8a7054') for u,v in ((.10,.36),(.38,.66),(.68,.96)) for p,q in ((a,b),(b,a))]
    [k.box(.16,.24,4.4,-1.8+i*.9,6.0,0,'wood','#7a6248') for i in range(5)]; k.turn([(2.35,0),(2.35,.07)],0,6.24,0,'wood','#8a7054',28); n=30; R=2.15
    if k.lod: k.turn([(R,0),(R*.96,3.0)],0,6.3,0,'wood','#94775a',28)
    else:
        for i in range(n): a=i*2*PI/n; k.box(2*PI*R/n-.006,3.0,.05,R*math.sin(a),6.3,R*math.cos(a),'wood','#94775a',.006,ry=a,vary=.10)
    for q in (.15,.8,1.6,2.5): t=np.linspace(0,2*PI,37); k.tube(np.stack([(R+.035)*np.cos(t),0*t+6.3+q,(R+.035)*np.sin(t)],1),.018,'metal','#4a4642',6,cap=False)
    m=12
    for i in range(m): 
        a=i*2*PI/m; 
        with k.at(0,9.28,0,a): k.shape([(-math.sin(PI/m)*2.55,0),(math.sin(PI/m)*2.55,0),(0,2.72)],.03,0,-.12,2.55*math.cos(PI/m),'shingle' if k.lod else 'wood','#66523e',.004,rx=-(PI/2-.44),vary=.1)
    k.turn([(.12,0),(.14,.05),(.05,.16),(.07,.22),(0,.32)],0,10.36,0,'metal','#4a4642',12); k.tube([V(0,6.4,2.2),V(0,6.2,2.5),V(0,5.4,3.0),V(0,4.6,3.1)],[.10,.10,.09,.12],'metal','#5a5650',12); k.tube([V(.12,5.6,3.0),V(.14,7.4,2.35)],.008,'metal','#3a3a3c',5,near=True)
    for e in (-1,1): k.bar(V(-2.1,.0,e*.22),V(-2.3,9.1,e*.22),.05,.05,'wood','#8a7054',(1,0,0))
    [k.box(.04,.04,.46,-2.105-.2*(.4+i*.38)/9.1,.4+i*.38,0,'wood','#8a7054',mid=True) for i in range(23)]
def windpump(k):
    L=[(-1,-1),(1,-1),(1,1),(-1,1)]; H=8.6; f=lambda p,t:V(p[0]*(1.2-1.08*t),-.5+(H+.5)*t,p[1]*(1.2-1.08*t)); [k.bar(f(p,0),f(p,1),.07,.07,'metal','#a5a9aa',(1,0,1)) for p in L]
    for i in range(4): a,b=L[i],L[(i+1)%4]; [k.bar(f(a,q),f(b,q),.045,.045,'metal','#9ba0a2') for q in (.14,.32,.48,.62,.74,.85,.94)]; [k.tube([f(p,u),f(q,v)],.010,'metal','#8b9092',5) for u,v in ((.0,.14),(.14,.32),(.32,.48),(.48,.62),(.62,.74)) for p,q in ((a,b),(b,a))]
    k.turn([(.85,0),(.85,.05)],0,7.4,0,'wood','#8a7054',18); k.box(.34,.36,.7,0,H-.12,0,'metal','#6a6e70',.04); k.rod(.03,.03,8.4,0,0,0,'metal','#6a6e70',8); k.bar(V(0,H+.05,-.3),V(0,H+.1,-2.0),.05,.05,'metal','#8b9092'); k.shape([(-.0,-.35),(1.1,-.55),(1.25,0),(1.1,.55),(0,.35)],.015,0,H+.1,-1.7,'metal','#b9bdbd',.003,ry=PI/2); k.turn([(.10,0),(.10,.5),(.14,.52),(.14,.6),(.04,.7)],0,0,0,'metal','#5a5e60',14)
    with k.at(1.9,0,0): k.turn([(.95,0),(.97,.02),(.97,.62),(.99,.64),(.93,.64),(.93,.1)],mat='metal',col='#a5a9aa',n=30); k.turn([(.93,0),(0,.004)],0,.50,0,'gloss','#26343a',30)
    k.tube([V(0,.5,.1),V(.5,.75,0),V(1.3,.75,0),V(1.4,.6,0)],.03,'metal','#5a5e60',8)
def pumpwheel(k):
    """turns round z"""
    n=18; k.turn([(.12,-.10),(.14,-.06),(.14,.06),(.07,.14),(0,.15)],mat='metal',col='#6a6e70',n=18,rx=PI/2)
    for i in range(n):
        with k.at(rz=i*2*PI/n): k.shape([(-.085,.42),(.085,.42),(.19,1.28),(-.19,1.28)],.010,0,0,0,'metal','#c4c8c8',.002,ry=.42); 
        if i%3==0: 
            with k.at(rz=i*2*PI/n): k.bar(V(0,.1,-.03),V(0,1.26,-.05),.025,.025,'metal','#7a7e80')
    t=np.linspace(0,2*PI,41); [k.tube(np.stack([r*np.cos(t),r*np.sin(t),0*t-.05],1),.012,'metal','#7a7e80',5,cap=False) for r in (.55,1.12)]
def wheel(k,x,y,z,R,n=12):
    with k.at(x,y,z,0,rz=PI/2):
        k.turn([(R-.075,-.028),(R-.004,-.028),(R-.004,.028),(R-.075,.028),(R-.075,-.028)],mat='wood',col='#7a5636',n=36,cap=False); k.turn([(R,-.032),(R+.010,-.032),(R+.010,.032),(R,.032)],mat='metal',col='#4a4c50',n=36,cap=False); k.turn([(.05,-.16),(.085,-.12),(.10,-.05),(.10,.05),(.085,.12),(.05,.16)],mat='wood',col='#6b4a2e',n=16); [k.turn([(.052,0),(.052,.03)],0,q,0,'metal','#3a3c40',14) for q in (-.17,.14)]
        for i in range(n): a=i*2*PI/n; d=V(math.cos(a),0,math.sin(a)); k.tube([d*.09,d*(R*.5),d*(R-.06)],[.026,.020,.022],'wood','#7a5636',7)
def wagon(k):
    for s in (-1,1): wheel(k,s*.88,.52,1.25,.52); wheel(k,s*.88,.66,-1.20,.66,14)
    for z in (1.25,-1.2): k.rod(.045,.045,1.7,-.85,.52 if z>0 else .66,z,'wood','#6b4a2e',10,rz=-PI/2); k.box(1.15,.12,.14,0,.62 if z>0 else .74,z,'wood','#6b4a2e')
    k.box(.12,.12,3.0,0,.74,0,'wood','#6b4a2e'); [k.box(1.24/6-.008,.035,3.6,-.52+i*.208,.90,0,'wood','#96754e',vary=.08) for i in range(6)]
    for s in (-1,1): [k.box(.03,.20,3.6,s*.64,.92+i*.215,0,'wood',('#4f7a82','#4f7a82','#96754e')[i],vary=.05) for i in range(3)]; [k.box(.045,.80,.06,s*.67,.84,-1.5+i*.75,'wood','#6b4a2e') for i in range(5)]
    for z in (-1.8,1.8): [k.box(1.26,.20,.03,0,.92+i*.215,z,'wood','#4f7a82') for i in range(3)]
    k.box(1.25,.05,.36,0,1.68,1.35,'wood','#6b4a2e'); [k.box(.05,.5,.05,e*.55,1.2,1.35,'metal','#3a3c40') for e in (-1,1)]
    t=np.linspace(0,PI,15); Z=np.linspace(-2.0,1.95,25 if k.lod==0 else 7); puff=lambda z:1-.045*abs(math.sin((z+2)*PI/.79)); P=np.array([[.70*math.cos(a)*(1.12 if .3<a<2.8 else 1.0)*puff(z),1.52+(1.18*math.sin(a))*puff(z)+.06*(abs(z)/2)**2,z+.18*math.sin(a)*(z/2)] for z in Z for a in t]); m=len(t); F=[[i*m+j,i*m+j+1,(i+1)*m+j+1] for i in range(len(Z)-1) for j in range(m-1)]+[[i*m+j,(i+1)*m+j+1,(i+1)*m+j] for i in range(len(Z)-1) for j in range(m-1)]; N=np.array([[math.cos(a),math.sin(a),0] for z in Z for a in t]); k.raw(P,N,F,P[:,[2,1]]*.6,'#e8dfc6','cloth')
    for z in (-1.98,-1.0,0,1.0,1.93): k.tube(np.stack([.69*np.cos(t)*1.05,1.50+1.14*np.sin(t),0*t+z],1),.018,'wood','#8a6a46',6,near=z not in (-1.98,1.93)) 
    k.bar(V(0,.55,1.3),V(0,.42,4.2),.09,.09,'wood','#7a5636'); k.bar(V(-.6,.47,3.0),V(.6,.47,3.0),.07,.07,'wood','#7a5636'); k.turn([(.16,0),(.19,.10),(.19,.42),(.16,.52)],-.86,.9,0,'wood','#7a5636',14)
def haystack(k):
    r=k.r; k.turn([(1.55,0),(1.72,.35),(1.62,.95),(1.25,1.6),(.65,2.15),(.12,2.4),(0,2.42)],mat='thatch',col='#d2b468',n=26); k.rod(.04,.03,2.9,0,0,0,'wood','#8a7054',8)
    for i in range(190 if k.lod==0 else 0): a=r.random()*6.28; h=2.2*r.random()**1.3; R=np.interp(h,[0,.35,.95,1.6,2.15],[1.55,1.72,1.62,1.25,.65]); d=V(math.cos(a),0,math.sin(a)); p=d*R+V(0,h,0); q=p+d*(.10+.12*r.random())+V(r.normal()*.12,-.12-.14*r.random(),r.normal()*.12); k.tube([p,(p+q)/2+d*.05,q],[.012,.008,.002],'thatch','#dcc07a',3,cap=False)
def hitch(k): [k.tube([V(e*1.45,-.3,0),V(e*1.45,1.1,0)],[.075,.065],'wood','#7a634a',9) for e in (-1,1)]; k.tube([V(-1.75,.98,0),V(-.5,.96,.02),V(.6,.99,-.01),V(1.75,.97,0)],[.05,.056,.054,.046],'wood','#8a7358',9); [k.turn([(.075,0),(.078,.03),(.03,.05)],e*1.45,1.1,0,'wood','#7a634a',9) for e in (-1,1)]; t=np.linspace(0,2*PI,13); [k.tube(np.stack([.06*np.cos(t)+x,.86+.06*np.sin(t),0*t+.06],1),.008,'metal','#4a4c50',5,cap=False,near=True) for x in (-.7,.5)]
def trough(k): [k.box(1.9,.38,.05,0,.12,z*.27,'wood','#8a7358',.008) for z in (-1,1)]; [k.box(.05,.38,.50,e*.93,.12,0,'wood','#8a7358',.008) for e in (-1,1)]; k.box(1.9,.05,.55,0,.10,0,'wood','#7a634a'); [k.box(.14,.12,.66,e*.7,0,0,'wood','#6b563f') for e in (-1,1)]; k.quad((-.9,.42,-.25),(.9,.42,-.25),(.9,.42,.25),(-.9,.42,.25),'gloss','#26363c',n=(0,1,0))
def outhouse(k):
    k.box(1.2,.12,1.2,0,-.02,0,'wood','#6b563f'); H=[(-.36,.36,0,1.8)]
    k.boards(1.2,2.15,0,.1,.6,mat='wood',col='#9a8260',upright=True,each=.15,holes=H); [k.boards(1.2,1.95,e*.6,.1,0,e*PI/2,'wood','#9a8260',.15,upright=True) for e in (-1,1)]; k.boards(1.2,1.8,0,.1,-.6,PI,'wood','#9a8260',.15,upright=True); k.boards(.72,1.78,0,.11,.60,mat='wood',col='#86704f',upright=True,each=.145); [k.box(.70,.09,.03,0,q,.64,'wood','#6b563f') for q in (.35,1.55)]; t=np.linspace(-PI/2,PI/2,12); k.shape([(.09*math.cos(a),.09*math.sin(a)) for a in t]+[(.045*math.cos(a),.07*math.sin(a)) for a in t[::-1]],.004,-.02,1.66,.645,'dark','#17130f',0); k.tin(1.5,1.65,0,1.92,.80,.0-.17+.34,col='#b0a598',mat='rust')
def well(k):
    n=14
    for j in range(5):
        for i in range(n): a=(i+.5*(j%2))*2*PI/n; k.box(.40,.17,.22,.82*math.sin(a),j*.175,.82*math.cos(a),'rock','#b3a998',.035,ry=a,vary=.14)
    k.turn([(.70,0),(0,.01)],0,.35,0,'gloss','#1c2628',24); [k.bar(V(e*.9,0,0),V(e*.9,2.2,0),.11,.11,'wood','#7a634a',(0,0,1)) for e in (-1,1)]; k.rod(.07,.07,1.9,-.95,1.45,0,'wood','#8a7358',12,rz=-PI/2); k.tube([V(.95,1.45,0),V(1.12,1.45,0),V(1.12,1.2,0),V(1.28,1.2,0)],.014,'metal','#3a3c40',6); t=np.linspace(0,1,30); k.tube(np.stack([-.25+.5*t,1.45+.082*np.cos(t*60),.082*np.sin(t*60)],1),.012,'cloth','#b59a6a',5,near=True); k.tube([V(.2,1.40,.08),V(.2,.95,.05)],.012,'cloth','#b59a6a',5); k.turn([(.11,0),(.14,.24),(.12,.24)],.2,.68,.05,'wood','#7a5636',14); [k.shingles(2.3,.85,0,1.98,e*.62,.72,ry=0 if e>0 else PI,col='#6b5642',each=.16) for e in (-1,1)]
# ---- before anybody wrote anything down
def standing(k,seed=1,H=3.1):
    r=np.random.default_rng(seed); sub={0:40,1:14,2:7}[k.lod]; ys=np.linspace(-.5,H,sub); a=np.linspace(0,2*PI,33 if k.lod==0 else 13); P=[]
    for y in ys: t=np.clip((y+.0)/H,0,1); w=.62*(1-.34*t**1.6)*(1-.55*max(0,t-.86)/.14); P.append(np.stack([w*1.15*np.sign(np.cos(a))*abs(np.cos(a))**.72,0*a+y,w*.62*np.sign(np.sin(a))*abs(np.sin(a))**.72],1))
    P=np.array(P).reshape(-1,3); P+=V(.05,0,.03)*(P[:,1:2]**1.3 if False else P[:,1:2]); n=P*V(1,0,1); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9; dsp=.085*noise3(P,seed,1.5)+.045*noise3(P,seed+3,4.)+.014*noise3(P,seed+9,13.); P=P+n*dsp[:,None]; P[:,1]+=.12*noise3(P*V(1,0,1),seed+5,2.); m=len(a); F=[]; 
    for j in range(sub-1): i=np.arange(m-1)+j*m; F+=[np.stack([i,i+m,i+m+1],1),np.stack([i,i+m+1,i+1],1)]
    c=len(P); P=np.r_[P,[P[-m:].mean(0)+V(0,.06,0)]]; F.append(np.array([[c,c-m+j+1,c-m+j] for j in range(m-1)])); F=np.concatenate(F); N=np.zeros_like(P); e=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); 
    if (e*(P[F[:,0]]*V(1,0,1))).sum()<0: F=F[:,::-1]; e=-e
    for q in range(3): np.add.at(N,F[:,q],e)
    j=np.arange(sub)*m; s=N[j]+N[j+m-1]; N[j]=s; N[j+m-1]=s; N/=np.linalg.norm(N,axis=1)[:,None]+1e-9; uv=np.stack([np.r_[np.tile(a/(2*PI)*1.4,sub),0],P[:,1]/2.6],1); k.raw(P,N,F,uv,'#d6d0c2','rock')
def altar(k): 
    with k.at(0,.78,0,rz=PI/2): standing(k,21,3.2) if False else None
    k.shape([(-1.7,-.7),(-.6,-.95),(1.0,-.85),(1.75,-.2),(1.5,.7),(.2,.95),(-1.4,.8)],.42,0,.82,0,'rock','#cfc8ba',.09,rx=PI/2); [k.shape([(-.35,-.45),(.4,-.4),(.45,.35),(-.3,.45)],.75,x,.28,z,'rock','#b9b2a4',.08,rx=PI/2) for x,z in ((-1.0,0),(1.0,.05))]
def hut(k):
    r=k.r; R=2.6; h=1.75; n=30
    for i in range(n):
        a=i*2*PI/n
        if math.cos(a)>.955: continue
        p=V(R*math.sin(a),0,R*math.cos(a)); k.tube([p+V(0,-.8,0),p+V(.02,h*.5,.01),p+V(0,h,0)],[.058,.052,.046],'bark','#ffffff',7,cap=False)
    a=np.linspace(.36,2*PI-.36,70 if k.lod==0 else 24)
    if k.lod==0: [k.tube(np.stack([(R+.055*np.cos(a*n/2+PI*j))*np.sin(a),0*a+.02+j*.088,(R+.055*np.cos(a*n/2+PI*j))*np.cos(a)],1),.030,'wood',k.tint('#8a7050',.10),4,cap=False,shade=.75) for j in range(20)]
    P=np.array([[(R-.05)*math.sin(q),y,(R-.05)*math.cos(q)] for y in (-.8,h) for q in a]); m=len(a); N=np.array([[math.sin(q),0,math.cos(q)] for y in (0,1) for q in a]); F=[[j,j+1,m+j+1] for j in range(m-1)]+[[j,m+j+1,m+j] for j in range(m-1)]; k.raw(P,N,F,np.stack([np.tile(a*R,2),P[:,1]],1)/2.5,'#a58a62','plaster')
    # thatch in layers, each a ring of bundles
    top=4.9; Re=3.75; layers=9 if k.lod==0 else 4 if k.lod==1 else 2
    for j in range(layers):
        t0=j/layers; t1=(j+1.35)/layers; r0=Re*(1-t0)+.12*t0; r1=max(.02,Re*(1-t1)); y0=h-.35+(top-h+.35)*t0**.94; y1=h-.35+(top-h+.35)*min(1.04,t1)**.94; mm=(110 if k.lod==0 else 26); q=np.linspace(0,2*PI,mm+1); jag=.055*np.sin(q*31+j)+.045*r.random(mm+1); jag[-1]=jag[0]; lift=.03*np.sin(q*23+j*2); A=np.stack([(r0+jag*.5+.05)*np.cos(q),y0-jag+lift,(r0+jag*.5+.05)*np.sin(q)],1); B=np.stack([r1*np.cos(q),0*q+y1,r1*np.sin(q)],1); C=A-np.stack([.12*np.cos(q),0*q+.10,.12*np.sin(q)],1); P=np.r_[A,B,A,C]; m=mm+1; F=[]; [F.extend([[i,m+i,m+i+1],[i,m+i+1,i+1],[2*m+i,2*m+i+1,3*m+i+1],[2*m+i,3*m+i+1,3*m+i]]) for i in range(mm)]; sl=math.atan2(y1-y0,r0-r1); n0=np.stack([math.sin(sl)*np.cos(q),0*q+math.cos(sl),math.sin(sl)*np.sin(q)],1); n1=np.stack([np.cos(q),0*q-.5,np.sin(q)],1); n1/=np.linalg.norm(n1,axis=1)[:,None]; L=math.hypot(r0-r1,y1-y0); wrap=max(2,round(2*PI*Re/1.5*(1-t0*.7))); uv=np.r_[np.stack([0*q,q/6.283*wrap],1),np.stack([0*q+L/1.5,q/6.283*wrap],1),np.stack([0*q,q/6.283*wrap],1),np.stack([0*q+.08,q/6.283*wrap],1)]+j*.31; k.raw(P,np.r_[n0,n0,n1,n1],F,uv,k.tint('#c4aa74',.05),'thatch')
    q=np.linspace(0,2*PI,31); k.raw(np.r_[np.stack([Re*.97*np.cos(q),0*q+h-.33,Re*.97*np.sin(q)],1),[[0,top-.6,0]]],np.r_[np.stack([-.6*np.cos(q),0*q-.7,-.6*np.sin(q)],1),[[0,-1,0]]],[[31,i,i+1] for i in range(30)]+[[31,i+1,i] for i in range(30)],np.r_[np.stack([q,0*q],1),[[3,2]]],'#6b573a','thatch'); k.turn([(.26,-.10),(.20,.10),(.13,.30),(.20,.42),(.06,.55)],0,top-.02,0,'thatch','#b89c66',14); k.tube(np.stack([.18*np.cos(q),0*q+top+.22,.18*np.sin(q)],1),.02,'cloth','#8a6a3a',5,cap=False)
    k.quad((-.72,-.5,2.05),(.72,-.5,2.05),(.72,1.7,2.05),(-.72,1.7,2.05),'dark','#120e0a'); [k.tube([V(e*.80,-.8,2.47),V(e*.78,1.75,2.47)],[.08,.07],'bark','#ffffff',8) for e in (-1,1)]; k.tube([V(-.95,1.72,2.48),V(.95,1.70,2.48)],.07,'bark','#ffffff',8); P=np.array([[x*.62-.12,y,2.52+.05*math.sin(x*7+y*2)+.10*(1-y/1.7)] for y in np.linspace(-.05,1.68,5) for x in np.linspace(-1,.2,9)]); F=[]; [F.extend([[j*9+i,j*9+i+1,j*9+i+10],[j*9+i,j*9+i+10,j*9+i+9]]) for j in range(4) for i in range(8)]; k.raw(P,np.tile(V(0,.1,1),(45,1)),F,P[:,:2],'#a07c54','cloth')
def campfire(k):
    r=k.r
    for i in range(11): a=i*2*PI/11; k.shape([(.13*math.cos(q)*(1+.2*r.normal()),.11*math.sin(q)*(1+.2*r.normal())) for q in np.linspace(0,2*PI,8)[:-1]],.17,.58*math.cos(a),.07,.58*math.sin(a),'rock','#b5ada0',.03,ry=a)
    k.turn([(.50,0),(.40,.03),(.1,.06),(0,.06)],mat='rubber',col='#2a2622',n=18); [k.tube([V(.42*math.cos(a),.04,.42*math.sin(a)),V(-.05*math.cos(a),.34,-.05*math.sin(a))],[.045,.035],'bark','#4a4038',7) for a in np.linspace(0,5.4,6)]; k.turn([(.20,0),(.12,.05),(0,.07)],0,.05,0,'glow','#ff6a20',12); [k.tube([V(e*.95,-.2,0),V(e*.9,1.05,0),V(e*1.0,1.25,0)],[.035,.03,.02],'bark','#ffffff',6) for e in (-1,1)]; k.tube([V(-1.05,1.08,0),V(1.05,1.10,0)],.025,'bark','#ffffff',6); k.turn([(.04,0),(.15,.04),(.18,.14),(.14,.24),(.16,.27)],0,.48,0,'plaster','#7a4a34',16); k.tube([V(-.14,.74,0),V(0,1.08,0),V(.14,.74,0)],.007,'cloth','#8a6a3a',5)
    for a in (1.2,3.6,5.2): k.tube([V(1.6*math.cos(a)-.6*math.sin(a),.16,1.6*math.sin(a)+.6*math.cos(a)),V(1.6*math.cos(a)+.6*math.sin(a),.17,1.6*math.sin(a)-.6*math.cos(a))],[.17,.15],'bark','#ffffff',12)
def canoe(k):
    n=25 if k.lod==0 else 9; X=np.linspace(-2.2,2.2,n); m=11; t=np.linspace(-1,1,m); 
    def hull(s): return np.array([[x,(.12+.34*abs(x/2.2)**3.2)*(1-0)+.40*(abs(q)**2.2)*(1-.15*abs(x/2.2)**4)-(.0 if s>=1 else -.03),q*.36*s*(1-abs(x/2.2)**2.6)**.62*(abs(q)**-.35 if abs(q)>.01 else 0)] for x in X for q in t])
    A,B=hull(1.),hull(.90); F=[]; [F.extend([[i*m+j,i*m+j+1,(i+1)*m+j+1],[i*m+j,(i+1)*m+j+1,(i+1)*m+j]]) for i in range(n-1) for j in range(m-1)]; F=np.array(F)
    def nor(P,F):
        N=np.zeros_like(P); e=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(N,F[:,q],e) for q in range(3)]; return N/(np.linalg.norm(N,axis=1)[:,None]+1e-9)
    NA=nor(A,F); 
    if NA[(n//2)*m+m//2][1]>0: F=F[:,::-1]; NA=-NA
    k.raw(A,NA,F,A[:,[0,2]]/1.6,'#a5805a','wood'); G=F[:,::-1]; k.raw(B,nor(B,G),G,B[:,[0,2]]/1.6,'#c49a6a','wood'); [k.tube(A.reshape(n,m,3)[:,j],.022,'wood','#7a5636',6) for j in (0,m-1)]; [k.box(.10,.03,.62,x,.42,0,'wood','#8a6240') for x in (-.9,.8)]; k.tube([V(-.2,.30,.05),V(1.2,.46,.12)],.017,'wood','#b08a5a',7); k.shape([(-.08,0),(.08,0),(.10,.30),(.0,.44),(-.10,.30)],.02,1.22,.46,.12,'wood','#b08a5a',.006,rz=-PI/2)
def rack(k): [k.tube([V(e*1.1,-.3,z),V(e*1.0,1.75,-z*.15)],[.04,.03],'bark','#ffffff',6) for e in (-1,1) for z in (-.4,.4)]; [k.tube([V(-1.25,q,0),V(1.25,q+.02,0)],.025,'bark','#ffffff',6) for q in (1.6,1.15)]; [k.shape([(-.05,0),(-.02,-.05),(.03,-.05),(.075,-.18),(.05,-.36),(0,-.42),(.05,-.52),(-.05,-.52),(0,-.42),(-.05,-.36),(-.075,-.18)],.012,-.85+i*.24,1.60 if i%2 else 1.16,.02,'cloth','#a8896a',.002) for i in range(8)]
def all_():
    for n,a in STORES.items(): model(n,lambda k,a=a:store(k,**a),(0,1),len(n),True)
    model('farmhouse',farmhouse,(0,1),3); model('barn',barn,(0,1),4); model('watertower',watertower,(0,1),5); model('windpump',windpump,(0,1),6); model('pumpwheel',pumpwheel,(0,),6,False); model('wagon',wagon,(0,1),7); model('haystack',haystack,(0,1),8); model('haybale',lambda k:hay(k,0,0,0),(0,1),2); model('hitch',hitch,(0,1),1); model('trough',trough,(0,1),1); model('outhouse',outhouse,(0,1),2); model('well',well,(0,1),3); model('sacks',lambda k:[sack(k,x,0,z,a) for x,z,a in ((-.25,0,.2),(.22,.06,1.4),(0,.36,2.6))],(0,1),1)
    for i,(s,h) in enumerate(((31,3.2),(32,2.7),(33,3.6))): model('stone%d'%i,lambda k,s=s,h=h:standing(k,s,h),(0,1,2),1)
    model('altar',altar,(0,1),1); model('hut',hut,(0,1,2),1); model('campfire',campfire,(0,1),1); model('canoe',canoe,(0,1),1); model('rack',rack,(0,1),1)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0])
