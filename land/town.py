"""The 1950s, and the same places forty years later: worn."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; from parts import *; from old import rocker,bench2
class Look:
    """colours of one time: bright, or faded and rusty"""
    def __init__(s,old): s.old=old
    def __call__(s,c,by=.42): return c if not s.old else np.asarray(rgb(c))*(1-by)+np.asarray(rgb('#8b867c'))*by
    lit=property(lambda s:'signlit' if not s.old else 'sign'); glow=property(lambda s:'glow' if not s.old else 'paint')
def ac(k,x,y,z,s=1.):
    with k.at(x,y,z,k=s): k.box(1.1,.75,.9,0,.08,0,'metal','#b5b8b6',.02); [k.box(.9,.012,.02,0,.16+i*.05,.455,'metal','#8a8d8b',.002,near=True) for i in range(12)]; k.turn([(.34,0),(.34,.04)],0,.83,0,'metal','#8a8d8b',20); [k.box(.66,.01,.012,0,.88,-.28+i*.08,'metal','#6a6d6b',.002,near=True) for i in range(8)]; [k.box(.08,.08,.9,e*.45,0,0,'metal','#6a6d6b') for e in (-1,1)]
def pump(k,x,y,z,L):
    red=L('#c2202c'); 
    with k.at(x,y,z):
        k.shape([(-.31,-.21),(-.25,-.25),(.25,-.25),(.31,-.21),(.31,.21),(.25,.25),(-.25,.25),(-.31,.21)],1.42,0,.82,0,'gloss' if not L.old else 'paint',red,.02,rx=PI/2,vary=0); k.box(.70,.10,.58,0,0,0,'metal','#55595c',.01); k.turn([(.0,0)],0,0,0) if False else None
        for g in (-1,1):
            with k.at(0,0,0,0 if g>0 else PI): k.box(.50,.44,.02,0,.98,.250,'chrome' if not L.old else 'metal','#d8dcde',.008); k.box(.44,.36,.012,0,1.02,.262,'paint','#f1ecdc',.003); [k.box(.075,.10,.004,-.13+i*.085,1.22,.270,'rubber','#1c1c1e',.001) for i in range(4)]; [k.box(.070,.09,.004,-.08+i*.08,1.07,.270,'rubber','#1c1c1e',.001) for i in range(3)]; k.box(.44,.10,.006,0,.62,.252,'paint','#f1ecdc',.002); k.plate('REGULAR 27.9' if not L.old else 'UNLEADED',.42,.09,0,.67,.2565)
        k.box(.62,.05,.50,0,1.53,0,'chrome' if not L.old else 'metal','#d8dcde',.015); k.turn([(.05,0),(.05,.05),(.10,.07)],0,1.58,0,'chrome','#d0d4d6',14); k.shape([(.19*math.cos(a),.19*math.sin(a)) for a in np.linspace(0,2*PI,25)[:-1]],.13,0,1.83,0,'glow' if not L.old else 'gloss','#fff3d6',.02,vary=0); [k.plate('GAS',.26,.09,0,1.83,g*.0665,0 if g>0 else PI,'signlit' if not L.old else 'sign') for g in (-1,1)]
        k.box(.05,.22,.12,.34,.86,0,'metal','#8d9294',.006); k.tube([V(.36,1.05,0),V(.45,.98,.02),V(.42,.55,.10),V(.40,.18,.10),V(.36,.35,-.05),V(.345,.62,-.06)],.016,'rubber','#1c1c1e',8); k.tube([V(.37,1.02,.02),V(.38,1.18,.03),V(.36,1.24,.10)],.017,'metal','#b0b5b8',8)
def station(k,old=False):
    """local: front to +z, 11 wide, back building z -5 to 1, canopy to 6.7"""
    L=Look(old); wh=L('#f1efe6'); bl=L('#2459a8'); H=[(-4.8,-2.0,0,2.9),(-1.4,1.4,0,2.9),(2.2,3.2,0,2.3),(3.5,5.2,.55,2.45)]; h=3.9
    k.wall(11,h,0,0,1,'plaster',wh,H,deep=.18); k.wall(11,h,0,0,-5,'plaster',wh,ry=PI); [k.wall(6,h,e*5.5,0,-2,'plaster',wh,[(-1.4,-.2,1.3,2.4)] if e>0 else [(.4,1.6,1.3,2.4)],ry=e*PI/2,deep=.15) for e in (-1,1)]; [k.window(1.2,1.1,e*5.42,1.3,-2+.8*(1 if e>0 else -1)*(1 if e>0 else -1) if False else -1.2 if e>0 else -3.0,ry=e*PI/2,frame=L('#c9ced0'),cols=3,rows=2,inside='',head=False,mat='metal') for e in (-1,1)]
    k.quad((-5.6,h-.15,1.1),(5.6,h-.15,1.1),(5.6,h-.15,-5.1),(-5.6,h-.15,-5.1),'gravel','#a8a39a',n=(0,1,0)); [k.box(11.3,.55,.14,0,h-.3,z,'paint',bl,.01,cut=2.) for z in (1.05,-5.05)]; [k.box(.14,.55,6.0,e*5.58,h-.3,-2,'paint',bl,.01,cut=2.) for e in (-1,1)]; [k.box(11.36,.05,.17,0,h-.3+q,1.06,'chrome' if not old else 'metal','#d5dadc',.006) for q in (.06,.44)]; ac(k,-3,h-.15,-3); k.rod(.07,.07,.9,2,h-.2,-4,'metal','#8a8d8b',12); k.box(11.1,.30,.06,0,0,1.03,'paint',bl,.008) if False else None
    for x in (-3.4,0):   # sectional doors
        for i in range(6): 
            k.box(2.76,.47,.05,x,.0+i*.482,.90,'paint',L('#dfe3e4'),.012)
            for j in range(4):
                if i==3: k.quad((x-1.28+j*.66,.06+i*.482,.930),(x-1.28+j*.66+.56,.06+i*.482,.930),(x-1.28+j*.66+.56,.41+i*.482,.930),(x-1.28+j*.66,.41+i*.482,.930),'gloss','#26343c')
                else: k.box(.56,.33,.02,x-1.0+j*.66,.07+i*.482,.922,'paint',L('#cfd4d6'),.012,near=True)
        [k.box(.08,2.95,.08,x+e*1.44,0,1.03,'metal','#a9aeb0') for e in (-1,1)]; k.box(3.0,.10,.08,x,2.92,1.03,'metal','#a9aeb0')
    k.plate('LUBRICATION' if not old else 'BRAKES  OIL  TIRES',5.0,.34,-1.7,3.26,1.04); k.door(1.,2.3,2.7,0,1,0,L('#b8bdc0'),L('#c9ced0'),(1,3),2,mat='metal',knob='#8a8d8b'); k.window(1.7,1.9,4.35,.55,1,frame=L('#c9ced0'),cols=2,rows=1,inside='shop',mat='metal',head=False); [k.turn([(.055,0),(.055,.16),(.04,.17)],3.75+i*.13,.72+.0,.4,'gloss',('#b8261d','#e0a020','#2459a8')[i%3],10,near=True) for i in range(9)]
    # canopy
    k.box(12,.10,5.4,0,3.92,4.0,'paint',wh,.01,cut=2.2); k.box(12.1,.42,.10,0,3.85,6.70,'paint',wh,.01,cut=2.); [k.box(.10,.42,5.4,e*6.02,3.85,4.0,'paint',wh,.01,cut=2.) for e in (-1,1)]; [k.box(12.16,.055,.12,0,3.90+q,6.72,'paint',bl if q else L('#c2202c'),.006) for q in (0,.30)]; k.box(12.2,.035,.05,0,3.845,6.76,L.glow,'#6fb4ff' if not old else '#7d8d9c',.003); [k.box(1.3,.05,.22,x,3.87,z,L.glow,'#f4f6ee',.008) for x in (-4,0,4) for z in (2.6,5.2)]
    for x in (-4.8,4.8): k.turn([(.24,0),(.24,.12),(.12,.14),(.11,3.8),(.20,3.92)],x,-.02,5.8,'paint',wh,20); k.turn([(.115,0),(.115,.7)],x,.5,5.8,'paint',bl,20,cap=False)
    k.plate('GAS',3.4,.95,0,4.78,6.74,0,L.lit); k.box(3.6,1.1,.12,0,4.22,6.66,'metal',L('#c9ced0'),.02); [k.box(.07,.5,.07,x,4.2,6.4,'metal','#8a8d8b') for x in (-1.4,1.4)]
    # the island
    t=np.linspace(-PI/2,PI/2,9); k.shape([(1.9+.42*math.cos(a),.42*math.sin(a)) for a in t]+[(-1.9-.42*math.cos(a),-.42*math.sin(a)) for a in t],.16,0,.06,4.4,'concrete','#c9c5ba',.02,rx=PI/2); [pump(k,x,.14,4.4,L) for x in (-1.3,1.3)]; k.box(.34,.62,.34,0,.14,4.4,'metal',L('#2459a8'),.02); [k.turn([(.035,0),(.04,.02),(.035,.20),(.014,.24),(.014,.28)],-.10+i*.1,.76,4.4,'gloss','#c9a23c',8) for i in range(3)]; k.turn([(.12,0),(.13,.10),(.12,.34)],0,.0,4.9,'metal','#8a8d8b',14) if False else None
    for i in range(4): k.turn([(.21,-.10),(.33,-.10),(.345,-.05),(.345,.05),(.33,.10),(.21,.10),(.21,-.10)],-5.05+.0,.10+i*.205,1.5,'rubber','#1d1d1f',26,cap=False)
    k.box(.9,1.8,.75,5.0-.1,0,1.55,'gloss' if not old else 'paint',L('#b3202c'),.04) if False else None
    if old: [k.tube([V(x,.0,1.015),V(x+.1,1.1,1.015),V(x-.05,2.0,1.015),V(x+.12,h-.4,1.015)],.006,'rubber','#6a665e',4,near=True) for x in (1.75,-1.7)]
def shop(k,i,old=False):
    """a brick shop, 10.4 wide; front at z .5, back at -6.5"""
    L=Look(old); wall=L(['#b06a4e','#c9b48e','#8f6f63'][i]); trim=L('#e9e2d0'); aw=['#2f6b4f','#a83232','#2a4f86'][i]; name=[('SEE THE LAKE',)*2,('MOTEL  VACANCY','MOTEL  COLOR TV'),('HARDWARE','VIDEO RENTAL')][i][old]; w,h=10.4,5.; H=[(-4.6,-1.05,.45,2.75),(1.05,4.6,.45,2.75),(-.62,.62,0,2.55)]
    k.wall(w,h,0,-.1,.5,'brick',wall,[(a,b,c+.1,d+.1) for a,b,c,d in H],deep=.2); k.wall(w,h-.3,0,-.1,-6.5,'brick',wall,ry=PI); [k.wall(7,h-.15,e*w/2,-.1,-3,'brick',wall,[(-.6,.6,1.4,2.8)],ry=e*PI/2,deep=.12) for e in (-1,1)]; [k.window(1.2,1.4,e*(w/2-.06),1.3,-3,ry=e*PI/2,frame=trim) for e in (-1,1)]
    k.quad((-w/2,h-.55,.4),(w/2,h-.55,.4),(w/2,h-.55,-6.4),(-w/2,h-.55,-6.4),'gravel','#9a958c',n=(0,1,0)); [k.wall(w,.6,0,h-.6,.28,'brick',wall,ry=PI)]; k.box(w+.16,.12,.42,0,h-.1,.42,'concrete',trim,.02,cut=2.); [k.box(.30,.10,6.8,e*(w/2-.06),h-.18,-3,'concrete',trim,.02,cut=2.) for e in (-1,1)]; [k.box(w+.06,.14,.10,0,q,.53,'concrete',trim,.015,cut=2.) for q in (3.05,4.42)]; m=22; [k.box(.22,.16,.10,-w/2+.25+j*(w-.5)/(m-1),4.24,.53,'brick',wall,.006,near=True) for j in range(m)]
    # shop windows down to a low wall, tiles under them
    for e in (-1,1):
        X=e*2.825; k.window(3.55,2.3,X,.45,.5,frame=L('#c9ced0'),cols=2,rows=1,inside='shop',mat='metal',head=False,sill=False); k.box(3.6,.10,.18,X,.38,.56,'concrete',trim,.01); 
        for a in range(12): k.box(.285,.44,.03,X-1.63+a*.297,-.06,.515,'gloss' if not old else 'paint',L(['#3f6f5a','#8f2f2a','#2c4a72'][i]),.006,vary=.06,mid=True)
        k.box(3.2,.05,1.0,X,.62,-.45,'wood','#a07c54',cut=1.4)
        if i==1: [k.box(.02,1.5,.9,X+q,.67,-.5,'cloth','#8a5a4a') for q in (-1.3,1.3)]; k.turn([(.10,0),(.12,.03),(.03,.06),(.025,.5),(.20,.52),(.13,.85)],X,.67,-.4,'gloss','#e6d8b0',16)
        elif i==0: [k.box(.42,.30,.01,X-1.1+q*.55,.70+.0,-.2-.05*(q%2),'paint',['#6fa3b8','#d9b36a','#8fae7a','#c97a5a','#7f8fb8'][q%5],.002,rx=-.2) for q in range(5)]; k.turn([(.02,0),(.02,.7),(.26,.72),(.22,.80),(0,.86)],X+.4,.67,-.7,'cloth','#c9a86a',16)
        else: [k.box(.17,.24,.05,X-1.35+(q%12)*.24,.70+.33*(q//12),-.55-.15*(q//12),'gloss' if not old else 'paint',['#b8261d','#2459a8','#e0a020','#3f6f5a','#7a4a8a','#c9c4b0'][(q*7)%6],.004,near=True) for q in range(24)]; k.box(3.0,.03,.3,X,.97,-.7,'wood','#8a6a46')
    k.door(1.24,2.45,0,-.02,.3,0,L(['#2f5a45','#7a2a26','#2a4166'][i]),trim,(1,3),2,leaf2=False); k.quad((-.62,-.05,.5),(.62,-.05,.5),(.62,-.05,.2),(-.62,-.05,.2),'paving','#b8b2a4',n=(0,1,0)); k.box(.34,.17,.01,.0,1.55,.36,'sign' if False else 'paint','#f1ecdc',.002); k.plate('OPEN',.30,.13,0,1.635,.367)
    # striped awning
    A,B=2.95,2.45; n=26; X=np.linspace(-4.95,4.95,n+1); P=[];N=[];F=[];C=[];U=[]
    for j in range(n):
        c=rgb(L(aw)) if j%2==0 else rgb(L('#efe9da')); a,b=X[j],X[j+1]; sag=.05
        for (p,q) in ((V(0,A,.58),V(0,(A+B)/2-sag,1.35)),(V(0,(A+B)/2-sag,1.35),V(0,B,2.05)),(V(0,B,2.05),V(0,B-.22,2.07))):
            o=len(P); d=q-p; m_=V(0,d[2],-d[1]); m_/=np.linalg.norm(m_); P+=[p+V(a,0,0),q+V(a,0,0),q+V(b,0,0),p+V(b,0,0)]; N+=[m_]*4; F+=[[o,o+1,o+2],[o,o+2,o+3]]; C+=[c]*4; U+=[(0,0),(0,1),(1,1),(1,0)]
        o=len(P); P+=[V(a,B-.22,2.07),V((a+b)/2,B-.31,2.07),V(b,B-.22,2.07)]; N+=[V(0,0,1)]*3; F+=[[o,o+1,o+2]]; C+=[c]*3; U+=[(0,0),(0,1),(1,1)]
    k.raw(P,N,F,U,np.array(C),'cloth'); k.tube([V(-4.95,B,2.05),V(4.95,B,2.05)],.02,'metal','#8a8d8b',8); [k.tube([V(e*4.95,A-.35,.55),V(e*4.95,B,2.05)],.016,'metal','#8a8d8b',7) for e in (-1,1)]
    k.box(7.4,.95,.14,0,3.28,.56,'metal',L('#4a4f54'),.02); k.plate(name,7.2,.82,0,3.755,.635,0,'signlit' if i==1 and not old else 'sign'); [ (k.tube([V(x,4.35,.55),V(x,4.52,.85),V(x,4.45,1.15)],.014,'metal','#2f3133',7),k.turn([(.12,0),(.10,.05),(.04,.13)],x,4.32,1.18,'metal',L('#2f5a45'),16,cap=False)) for x in (-2.6,0,2.6)]
    ac(k,2.6,h-.55,-3.6); k.box(.5,.9,.5,-3,h-.55,-4.6,'brick',wall,.01); [k.tube([V(e*(w/2-.3),h-.2,-6.56),V(e*(w/2-.3),.05,-6.56)],.045,'metal','#a9aeb0',8) for e in (-1,1)]; k.door(1.,2.1,-2,-.05,-6.5,PI,L('#6a6f72'),L('#8a8d8b'),(1,2),0,mat='metal',trim=True); k.box(.6,.8,.22,2.5,1.0,-6.62,'metal','#8f9496',.015)
    k.box(11,.12,2.6,0,-.14,1.75,'paving',L('#c4beb0'),.02,cut=1.)
def house(k,v=0,old=False):
    """a family house: 9 wide, 7 deep"""
    from old import farmhouse
    L=Look(old); wall=L(['#e6dfca','#9fbdb8','#e2c98f','#d3a897'][v],.30); trim=L('#f6f3ea',.22); roof=L(['#6b4a3e','#4f5a5f','#7a3d34','#5c5348'][v],.2); shut=[ '#44614f','#7a3a34','#3f5270','#4f5a44'][v]
    if v%2==0: farmhouse(k,wall,trim,roof,True,L(shut,.3),'#a4604a')
    else:
        # a bungalow with a carport
        w,d,h,y=9.,7.,2.75,.35; k.box(w-.1,2.3,d-.1,0,-1.95,0,'concrete','#b9b4a8',.02,cut=2.); H=[(-3.6,-1.1,.65,2.25),(-.25,.75,0,2.2),(1.7,3.5,.95,2.2)]; k.boards(w,h,0,y,d/2,col=wall,holes=H,each=.21); k.window(2.5,1.6,-2.35,y+.65,d/2,frame=trim,cols=3,rows=2); k.window(1.8,1.25,2.6,y+.95,d/2,frame=trim,cols=2,rows=2,shut=L(shut,.3)); k.door(1.,2.2,.25,y,d/2,0,L('#b8452f' if v==1 else '#3f6f6a',.3),trim,(1,3),1); k.boards(w,h,0,y,-d/2,PI,col=wall,holes=[(-2.4,-1.2,.95,2.2),(1.2,2.4,.95,2.2)],each=.21); [k.window(1.2,1.25,x,y+.95,-d/2,PI,frame=trim) for x in (-1.8,1.8)]
        for e in (-1,1): k.boards(d,h,e*w/2,y,0,e*PI/2,col=wall,holes=[(-1.8,-.6,.95,2.2),(.9,2.1,.95,2.2)],gable=1.40,each=.21); [k.window(1.2,1.25,e*w/2,y+.95,-e*x,ry=e*PI/2,frame=trim) for x in (-1.2,1.5)]; [k.box(.13,h,.13,e*w/2,y,g*d/2,'paint',trim) for g in (-1,1)]
        ridge_x(k,w,d,y+h,1.6,.6,roof); k.box(1.3,3.6,.75,w/2+.35,-.3,-.6,'brick',L('#a4604a'),.01); chimney(k,w/2+.35,3.3,-.6,1.4,.75,.6,L('#a4604a'),pots=1); k.box(3.2,.30,1.9,.25,0.02,d/2+.95,'concrete','#c4bfb2',.02); steps(k,1.4,.25,.32,d/2+1.88,1,'concrete','#c4bfb2'); [k.tube([V(x,.32,d/2+1.75),V(x,1.25,d/2+1.75)],.018,'metal','#2f3133',7) for x in np.linspace(-1.2,1.7,9) if not -.5<x<1.0]; [k.tube([V(a,1.25,d/2+1.75),V(b,1.25,d/2+1.75)],.022,'metal','#2f3133',7) for a,b in ((-1.2,-.5),(1.0,1.7))]; ridge_x(k,3.0,.01,2.95,.0,.0) if False else None; k.box(3.3,.10,1.7,.25,2.98,d/2+.75,'paint',trim,.01); k.shingles(3.5,1.9,.25,3.08,d/2+1.65,.12,col=roof); [k.box(.11,2.7,.11,.25+e*1.5,.32,d/2+1.45,'paint',trim) for e in (-1,1)]
        k.box(2.9,.5,.4,-2.35,y+.05,d/2+.28,'wood',L('#8f6f4e'),.01); [k.turn([(.02,0),(.09,.05),(.10,.12),(.03,.17)],-3.6+j*.21,y+.52+.04*(j%3),d/2+.28+.06*(j%2),'cloth',['#c4343c','#5f8a4a','#e0a83a','#5f8a4a'][j%4],8,near=True) for j in range(13)]
    k.turn([(.012,0),(.012,2.2)],2.2,5.7 if v%2==0 else 4.6,-.4,'metal','#8a8d8b',6); [k.box(1.1-.12*j,.012,.012,2.2,(7.3 if v%2==0 else 6.2)+.12*j,-.4,'metal','#8a8d8b',.002,near=True) for j in range(5)]
def billboard(k,name,old=False,lit=False):
    L=Look(old); [k.tube([V(x,-1.2,-.25),V(x,5.2,-.25)],.11,'wood','#6f5f4c',10) for x in (-2.9,0,2.9)]; [k.bar(V(x,-.6,-1.9),V(x,3.4,-.35),.10,.12,'wood','#6f5f4c') for x in (-2.9,0,2.9)]; [k.box(8.0,.12,.10,0,y,-.13,'wood','#7a6a55') for y in (2.75,3.85,4.9)]
    [k.box(8.2,.20,.035,0,2.62+i*.208,-.06,'wood',L('#a8987e'),.004,vary=.08) for i in range(12)]; k.box(8.4,.12,.14,0,5.08,0,'paint',L('#e6dfcc'),.01); k.box(8.4,.12,.14,0,2.50,0,'paint',L('#e6dfcc'),.01); [k.box(.12,2.7,.14,e*4.14,2.5,0,'paint',L('#e6dfcc'),.01) for e in (-1,1)]; k.plate(name,8.1,2.44,0,3.85,-.035,0,'signlit' if lit else 'sign'); k.box(8.0,.05,.62,0,2.28,.36,'wood','#8a7a64'); [(k.tube([V(x,2.4,.0),V(x,2.35,.9),V(x,2.55,1.05)],.016,'metal','#4a4f54',6),k.box(.34,.10,.16,x,2.55,1.05,'metal','#4a4f54',.01,rx=-.6)) for x in (-2.7,0,2.7)]
    if old: [k.box(.9+.4*k.r.random(),.35+.3*k.r.random(),.004,-3+6*k.r.random(),2.8+1.6*k.r.random(),-.028,'wood','#a8987e',0) for i in range(4)]
def dinersign(k,old=False):
    """on the diner's roof: local frame of the diner"""
    L=Look(old); 
    for x in (-2.6,2.6): k.box(.16,2.5,.16,x,3.6,1.0,'metal','#555b60',.01); k.bar(V(x,3.7,-.4),V(x,5.6,.95),.07,.07,'metal','#555b60')
    k.shape([(-3.8,-.80),(3.55,-.80),(4.1,0),(3.55,.80),(-3.8,.80),(-4.05,.5),(-4.05,-.5)],.26,0,5.5,1.02,'metal',L('#7d1a22'),.03); k.plate('DINER',7.0,1.32,0,5.5,1.16,0,L.lit); k.plate('DINER',7.0,1.32,0,5.5,.88,PI,L.lit); t=np.linspace(0,1,36 if k.lod==0 else 0) if k.lod==0 else []; o=np.array([(-3.8,-.74),(3.5,-.74),(4.0,0),(3.5,.74),(-3.8,.74),(-3.98,.45),(-3.98,-.45),(-3.8,-.74)]); s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))]); [k.turn([(.045,0),(.05,.03),(.035,.06),(0,.07)],float(np.interp(q*s[-1],s,o[:,0])),5.5+float(np.interp(q*s[-1],s,o[:,1])),1.15,L.glow,'#ffd98a',8,rx=PI/2) for q in np.linspace(0,1,58)[:-1]] if k.lod==0 else None
def dinerstep(k): k.box(2.5,.26,1.75,0,-.16,6.12,'concrete','#b9b4a6',.02); k.box(1.5,.02,.9,0,.10,5.95,'rubber','#2a2a2c',.004); k.plate('ICE COLD SODA 5¢',1.62,.34,2.1,2.24,3.345); k.box(1.7,.42,.02,2.1,2.03,3.33,'metal','#c4c9cb',.004)
def phone(k):
    r='#b3231f'; k.box(1.0,.14,1.0,0,-.02,0,'concrete','#b9b4a8',.02); [k.box(.075,2.25,.075,x*.44,.12,z*.44,'metal','#c4c9cb',.008) for x in (-1,1) for z in (-1,1)]; k.box(1.0,.26,1.0,0,2.30,0,'paint','#2f5f8f',.02); [k.plate('PHONE',.84,.16,*( (0,2.43,g*.503) if a==0 else (g*.503,2.43,0)),(0 if g>0 else PI) if a==0 else g*PI/2,'signlit') for a in (0,1) for g in (-1,1)]
    for a,g in ((1,1),(1,-1),(0,-1)):
        with k.at(0,0,0,(0 if g>0 else PI) if a==0 else g*PI/2): k.quad((-.40,.75,.44),(.40,.75,.44),(.40,2.28,.44),(-.40,2.28,.44),'glass'); k.box(.82,.05,.05,0,1.5,.44,'metal','#c4c9cb'); k.box(.82,.60,.02,0,.13,.44,'paint','#2f5f8f')
    k.box(.24,.34,.13,0,1.15,-.35,'metal','#1c1e22',.02); [k.box(.03,.03,.012,-.04+(i%3)*.04,1.22+(i//3)*.045,-.280,'metal','#c4c9cb',.003,near=True) for i in range(12)]; k.tube([V(-.16,1.20,-.28),V(-.175,1.32,-.24),V(-.16,1.44,-.28)],.022,'rubber','#16171a',8); k.tube([V(-.16,1.18,-.28),V(-.22,.95,-.25),V(-.12,.90,-.26),V(-.06,1.13,-.30)],.007,'metal','#8a8d8b',6,near=True); k.box(.5,.03,.26,0,.95,-.30,'metal','#8a8d8b'); k.box(.22,.05,.16,.12,.99,-.28,'paint','#e6d06a',.01)
def soda(k,old=False):
    L=Look(old); r=L('#b8201f'); k.shape([(-.44,0),(.44,0),(.44,1.62),(.40,1.74),(.30,1.80),(-.30,1.80),(-.40,1.74),(-.44,1.62)],.62,0,.06,0,'gloss' if not old else 'paint',r,.03,vary=0); k.box(.80,.06,.54,0,0,0,'rubber','#1c1c1e'); k.box(.72,.50,.02,0,1.16,.315,L.glow,'#f6eed8',.004); k.plate('ICE COLD SODA',.70,.22,0,1.52,.328,0,L.lit); k.box(.30,.70,.02,-.16,.38,.315,'chrome','#d5dadc',.006); [k.turn([(.034,0),(.034,.03)],-.16,.45+i*.105,.325,'gloss',['#c4343c','#e0a83a','#5f8a4a'][i%3],12,rx=PI/2) for i in range(6)]; k.box(.14,.20,.03,.24,.82,.32,'chrome','#d5dadc',.006); k.box(.26,.12,.04,.22,.40,.32,'rubber','#1c1c1e',.006)
def mailbox(k): k.box(.09,1.12,.09,0,-.1,0,'wood','#8a7a64'); k.bar(V(0,.95,-.1),V(0,.95,.34),.07,.07,'wood','#8a7a64'); t=np.linspace(0,PI,9); k.shape([(-.085,0),(.085,0),(.085,.10)]+[(.085*math.cos(a),.10+.085*math.sin(a)) for a in t[1:]],.48,0,1.0,.12,'metal','#b5babc',.006); k.box(.012,.14,.03,.095,1.10,.05,'gloss','#c4262b',.002); k.box(.012,.04,.12,.095,1.20,.09,'gloss','#c4262b',.002)
def ashcan(k): k.turn([(.21,0),(.22,.02),(.245,.62),(.255,.63),(.255,.66),(.235,.66)],mat='metal',col='#9aa0a2',n=28,cap=False); [k.turn([(.215+.004*i,0),(.225+.004*i,.012),(.217+.004*i,.024)],0,.12+i*.11,0,'metal','#8f9597',28,cap=False,near=True) for i in range(5)]; k.turn([(.27,0),(.27,.03),(.20,.08),(.03,.11),(0,.11)],0,.66,0,'metal','#9aa0a2',28); k.tube([V(-.07,.77,0),V(-.05,.82,0),V(.05,.82,0),V(.07,.77,0)],.009,'metal','#8f9597',6)
def streetlight(k,old=False): k.turn([(.22,0),(.22,.05),(.15,.10),(.12,.45),(.075,.55),(.060,3.6),(.09,3.68),(.06,3.75)],mat='metal',col='#33463d',n=20); [k.box(.02,.5,.02,.115*math.sin(a),.05,.115*math.cos(a),'metal','#33463d',.003,near=True) for a in np.linspace(0,2*PI,13)[:-1]]; k.turn([(.10,0),(.12,.03),(.10,.06)],0,3.74,0,'metal','#33463d',18); k.turn([(.09,0),(.17,.10),(.19,.24),(.15,.38),(.08,.46)],0,3.80,0,'glow','#ffefc8',20); k.turn([(.10,0),(.12,.03),(.05,.10),(.03,.18),(0,.22)],0,4.25,0,'metal','#33463d',18)
def all_():
    for o,t in ((False,''),(True,'_old')):
        model('station'+t,lambda k,o=o:station(k,o),(0,1),5); [model('shop%d%s'%(i,t),lambda k,i=i,o=o:shop(k,i,o),(0,1),i+1) for i in range(3)]; [model('house%d%s'%(v,t),lambda k,v=v,o=o:house(k,v,o),(0,1),v+3) for v in range(4)]; model('dinersign'+t,lambda k,o=o:dinersign(k,o),(0,1),1,True,False); model('soda'+t,lambda k,o=o:soda(k,o),(0,1),1)
        for i,n in enumerate(('DRIVE-IN  TONIGHT','ICE COLD SODA 5¢','SEE THE LAKE') if not o else ('LAKE CITY FM 98.6','ICE COLD SODA','SEE THE LAKE')): model('board%d%s'%(i,t),lambda k,n=n,o=o:billboard(k,n,o),(0,1),i+1)
    model('phone',phone,(0,1),1); model('dinerstep',dinerstep,(0,1),1,True,False); model('mailbox',mailbox,(0,1),1); model('ashcan',ashcan,(0,1),1); model('streetlight',streetlight,(0,1),1)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0])
