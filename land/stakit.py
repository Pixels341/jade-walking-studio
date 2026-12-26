"""Furniture and wreckage of the underground station Harbor Street (station.py). x along the platform, y up, z across it; everything stands on y=0."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from arckit import *; import homein,homekit,kit
F0=0.; TEAL='#1f5a5c'; CREAM='#cfc8b2'; CONC='#8d8a84'; DARKC='#5b5a58'; RUST='#7a4a30'; YEL='#c79a1e'; REDL='#ff2a18'; GREENL='#46ff8a'; COLD='#cfe0ff'; WARM='#ffd2a0'; MOON='#9fc0ff'; FIRE='#ff8a35'; STEELC='#8f979c'
def rng_(s): return np.random.default_rng(s)
def rubble(k,x,z,rx,rz,h,n=60,seed=1,solid=True,mat='concrete',col=CONC,big=.55):
    """a heap of broken concrete, with bars sticking out"""
    r=rng_(seed)
    with k.at(x,0,z):
        if solid:
            for f,g in ((.92,.30),(.62,.72),(.34,1.)): block(k,2*rx*f,2*rz*f,h*g)
        # what lies below all the pieces
        m=18 if k.lod==0 else 9; a=np.linspace(0,2*PI,m+1); rows=[]
        for q in np.linspace(0,1,7 if k.lod==0 else 4): j=1+.16*np.sin(a*3+seed)+.10*np.sin(a*5+seed*2); rows.append(np.stack([rx*q*j*np.cos(a),h*.86*(1-q**1.7)+0*a,rz*q*j*np.sin(a)],1))
        surf(k,np.stack(rows),'gravel','#6f6a63',(0,-9,0))
        for i in range(n if k.lod==0 else n//3):
            q=r.random()**.6; t=r.random()*6.283; s=(.10+big*r.random()**2.2)*(1 if q<.8 else .6); y=h*.86*(1-q**1.7)
            k.box(s*(.9+.9*r.random()),s*(.30+.5*r.random()),s*(.7+.5*r.random()),rx*q*math.cos(t),max(-.02,y-s*.25),rz*q*math.sin(t),mat,k.tint(col,.10),.012,rx=r.normal()*.45,ry=r.random()*6.28,rz=r.normal()*.45)
        for i in range(int(n*.16)): 
            q=r.random()*.8; t=r.random()*6.283; p=V(rx*q*math.cos(t),h*.7*(1-q),rz*q*math.sin(t)); d=V(r.normal()*.35,.35+.5*r.random(),r.normal()*.35); k.tube([p,p+d*.6,p+d+V(d[0]*.8,-.05,d[2]*.8)],.008,'rust','#6b3f28',5,near=True)
def scatter(k,x0,x1,z0,z1,n,seed=3,free=()):
    """small stones, glass and paper on the floor"""
    if k.lod: return
    r=rng_(seed)
    for i in range(n):
        x,z=x0+(x1-x0)*r.random(),z0+(z1-z0)*r.random(); u=r.random()
        if u<.62: s=.02+.07*r.random()**2; k.box(s*1.3,s*.6,s,x,0,z,'concrete',k.tint(CONC,.12),.003,ry=r.random()*6)
        elif u<.88: a=r.random()*6.28; k.quad(*[(x+.105*c*math.cos(a)-.148*s*math.sin(a),.004+.006*r.random(),z+.105*c*math.sin(a)+.148*s*math.cos(a)) for c,s in ((-1,-1),(1,-1),(1,1),(-1,1))],'paint',('#cfcabb','#b8b4a8','#c9b98f')[i%3],n=(0,1,0))
        else: s=.02+.03*r.random(); a=r.random()*6.28; k.raw([(x,.005,z),(x+s*math.cos(a),.005,z+s*math.sin(a)),(x+s*math.cos(a+1.1),.006,z+s*math.sin(a+1.1))],[(0,1,0)]*3,[[0,2,1]],np.zeros((3,2)),'#9fc4c0','solar')
def puddle(k,x,z,a,b,seed=1,col='#101416'):
    t=np.linspace(0,2*PI,25)[:-1]; j=1+.20*np.sin(3*t+seed)+.12*np.sin(5*t+2*seed); slab(k,[(x+a*c*math.cos(q),z+b*c*math.sin(q)) for q,c in zip(t,j)],.003,0,'solar',col,.5)
def bench(k,x,z,ry=0,wreck=False):
    with k.at(x,0,z,ry,rz=.0):
        block(k,1.9,.5,.48)
        for i in range(4): k.box(1.9,.035,.10,0,.42,-.18+i*.12,'wood','#7a4e2c',.006,cut=.7)
        for i in range(2): k.box(1.9,.10,.03,0,.60+i*.15,-.27-.02*i,'wood','#7a4e2c',.006,cut=.7)
        for e in (-1,1): k.box(.05,.42,.42,e*.75,0,-.01,'metal','#3a4044',.006); k.bar((e*.75,.40,-.24),(e*.75,.92,-.32),.04,.04,'metal','#3a4044')
def barrier(k,x,z,ry=0,l=2.,col='#9a968c',stripe=False):
    with k.at(x,0,z,ry):
        block(k,l,.56,.86); p=[(-.28,0),(.28,0),(.28,.10),(.13,.34),(.08,.84),(-.08,.84),(-.13,.34),(-.28,.10)]; k.shape(p,l,0,0,0,'concrete',col,.012,ry=PI/2)
        if stripe:
            for i in range(-3,4): k.quad((i*.27-.10,.44,.131),(i*.27+.03,.44,.131),(i*.27+.16,.72,.099),(i*.27+.03,.72,.099),'paint',YEL,n=(0,.1,1)); k.quad((i*.27-.10,.44,-.131),(i*.27+.03,.44,-.131),(i*.27+.16,.72,-.099),(i*.27+.03,.72,-.099),'paint',YEL,n=(0,.1,-1))
def drum(k,x,z,col='#7d3324',fire=False,h=.88,solid=True,rx=0,ry=0,y=0):
    with k.at(x,y,z,ry,rx):
        if solid: block(k,.58,.58,h)
        P=[(.0,.02),(.27,.02),(.29,0),(.292,.03),(.285,.05),(.285,.29),(.297,.305),(.285,.32),(.285,.57),(.297,.585),(.285,.60),(.285,h-.04),(.294,h-.02),(.288,h)]; k.turn(P+([(.27,h-.01),(.262,h-.20),(0,h-.22)] if fire else [(.272,h-.02),(0,h-.02)]),0,0,0,'rust' if fire else 'coat',col,22,cap=False)
        if not fire: k.turn([(.035,0),(.035,.018),(0,.02)],.17,h-.02,0,'metal','#555555',10,cap=False,near=True)
def crate(k,x,z,s=.8,h=None,ry=0,y=0,col='#8a6a42',solid=True):
    h=h or s
    with k.at(x,y,z,ry):
        if solid: block(k,s,s,h)
        k.box(s-.05,h-.04,s-.05,0,.02,0,'wood',k.tint(col,.04),.004,cut=.5)
        for a in (0,h-.08): [k.box(s,.08,.03,0,a,e*(s/2-.01),'wood',col,.005) for e in (-1,1)]; [k.box(.03,.08,s,e*(s/2-.01),a,0,'wood',col,.005) for e in (-1,1)]
        for a in (-1,1):
            for e in (-1,1): k.box(.08,h-.16,.03,a*(s/2-.04),.08,e*(s/2-.01),'wood',col,.005); k.box(.03,h-.16,.08,e*(s/2-.01),.08,a*(s/2-.04),'wood',col,.005)
def gasbottle(k,x,z,col='#3f6f86',y=0): k.turn([(.10,0),(.115,.02),(.115,1.12),(.10,1.22),(.05,1.30),(.035,1.32),(.035,1.38)],x,y,z,'coat',col,16); k.turn([(.045,1.34),(.055,1.36),(.055,1.46),(.03,1.48)],x,y,z,'metal','#77777a',10,near=True)
def jerry(k,x,y,z,ry=0,col='#4a5a34'):
    with k.at(x,y,z,ry): k.box(.34,.42,.16,0,0,0,'coat',col,.03); [k.tube([V(-.09,.42,q),V(-.07,.47,q),V(.08,.47,q),V(.10,.42,q)],.009,'coat',col,5,near=True) for q in (-.04,0,.04)]; k.turn([(.028,0),(.028,.05),(0,.055)],.13,.41,0,'metal','#777777',8,near=True); k.bar((-.12,.08,.082),(.12,.34,.082),.02,.008,'coat',col,near=True); k.bar((.12,.08,.082),(-.12,.34,.082),.02,.008,'coat',col,near=True)
def rack(k,x,z,ry=0,w=2.,h=2.1,d=.5,seed=1,col='#5c6a70'):
    """steel shelves with things on them"""
    r=rng_(seed)
    with k.at(x,0,z,ry):
        solid_(k,w,d,h,0,0,0)
        for a in (-1,1):
            for b in (-1,1): k.box(.045,h,.045,a*(w/2-.022),0,b*(d/2-.022),'metal',col,.003)
        for i in range(4):
            y=.12+i*(h-.2)/3.2; k.box(w-.02,.03,d-.02,0,y,0,'metal',col,.003,cut=.6); q=-w/2+.12
            while q<w/2-.18:
                u=r.random(); s=.16+.24*r.random()
                if u<.32: k.box(s,.12+.18*r.random(),d*.7,q+s/2,y+.03,0,'wood',k.tint('#a07c50',.1),.004,ry=r.normal()*.05)
                elif u<.50: jerry(k,q+.17,y+.03,0,r.normal()*.15,('#4a5a34','#8a2f22','#3a4c62')[int(r.random()*3)]); s=.36
                elif u<.72: k.turn([(.07,0),(.075,.01),(.075,.17),(.07,.18),(0,.18)],q+.09,y+.03,r.normal()*.05,'coat',('#a03a26','#c9a63a','#4d6d80','#d8d4c8')[int(r.random()*4)],12); s=.18
                elif u<.86: k.box(s,.10,d*.6,q+s/2,y+.03,0,'paint',('#7a2a22','#38546a','#c9b98f')[int(r.random()*3)],.01)
                else: s=.12
                q+=s+.05
def lockers(k,x,z,ry=0,n=5,col='#56707c',name='S.04'):
    w=.42; W=n*w
    with k.at(x,0,z,ry):
        solid_(k,W,.5,1.95,0,0,0); k.box(W,1.87,.47,0,.08,-.012,'metal',col,.004,cut=.6); k.box(W-.02,.08,.42,0,0,-.02,'dark')
        for i in range(n):
            u=-W/2+(i+.5)*w; open_=i==1; 
            with k.at(u-(w/2-.01 if open_ else 0),0,.236,-1.0 if open_ else 0): k.box(w-.02,1.82,.018,w/2-.01 if open_ else 0,.10,0,'coat',col,.004,cut=.6); [k.box(.20,.012,.006,w/2-.01 if open_ else 0,1.62+q*.04,.010,'dark',near=True) for q in range(4)]; k.box(.02,.10,.02,(w/2-.01 if open_ else 0)+.15,.95,.016,'metal','#c0c4c8',.003,near=True)
            if open_: k.box(w-.04,1.78,.02,u,.11,.215,'dark')
        k.plate(name,.44,.11,0,1.78,.249) if name else None
def table_(k,x,z,ry=0,w=1.8,d=.75,h=.78,col='#6d5236',top='wood'):
    with k.at(x,0,z,ry): block(k,w,d,h); k.box(w,.045,d,0,h-.045,0,top,col,.006,cut=.5); [k.box(.05,h-.045,.05,a*(w/2-.05),0,b*(d/2-.05),'metal','#4a5054',.004) for a in (-1,1) for b in (-1,1)]; k.box(w-.12,.04,.03,0,.18,-d/2+.05,'metal','#4a5054',.004)
def radio(k,x,y,z,ry=0,col='#4d5548',on=GREENL):
    """a radio set with dials and a handset"""
    with k.at(x,y,z,ry):
        k.box(.46,.24,.30,0,0,0,'coat',col,.012); k.box(.42,.20,.01,0,.02,.150,'gloss','#22261f',.003); k.box(.15,.055,.006,-.11,.14,.157,G,on,.0,vary=0)
        for i in range(3): k.turn([(.020,0),(.018,.018),(0,.020)],.04+i*.07,.165,.154,'gloss','#0f100e',10,rx=PI/2,near=True)
        for i in range(6): k.box(.016,.026,.008,-.17+i*.032,.075,.157,'gloss',('#b9b39c','#a63a2a')[i==5],.002,near=True)
        k.turn([(.045,0),(.045,.006),(0,.007)],.12,.075,.153,'dark','#ffffff',14,rx=PI/2,near=True); k.tube([V(.18,.24,-.1),V(.18,.62,-.12)],.003,'chrome','#cccccc',5,near=True)
def monitor(k,x,y,z,ry=0,col='#69d8ff',w=.46):
    with k.at(x,y,z,ry): k.box(w,.36,.34,0,.03,-.08,'gloss','#3c3d3a',.02); k.box(w-.08,.27,.006,0,.08,.092,G,col,.0,vary=0); k.box(.22,.03,.24,0,0,-.08,'gloss','#2c2d2a',.004)
def chair(k,x,z,ry=0,fell=False,col='#2f4f58'):
    with k.at(x,.24 if fell else 0,z,ry,rx=0,rz=PI/2 if fell else 0):
        if not fell: block(k,.42,.42,.46)
        pad(k,.42,.05,.40,0,.43,0,.02,.01,'arcvinyl',col,n=2); pad(k,.38,.30,.04,0,.58,-.20,.018,.008,'arcvinyl',col,('z',1),n=2)
        for a in (-1,1): k.tube([V(a*.19,0,.18),V(a*.17,.43,.16)],.012,'chrome','#aaaaaa',6); k.tube([V(a*.19,0,-.20),V(a*.17,.43,-.18),V(a*.17,.86,-.23)],.012,'chrome','#aaaaaa',6)
def generator(k,x,z,ry=0):
    with k.at(x,0,z,ry):
        solid_(k,2.3,1.,1.35,0,0,0); k.box(2.3,.12,1.,0,0,0,'metal','#33373a',.01,cut=.6); k.box(1.35,.95,.86,-.40,.12,0,'coat','#a5741c',.02,cut=.5); k.box(.72,.72,.70,.68,.12,0,'metal','#6a7176',.02,cut=.4)
        for i in range(9): k.box(.02,.62,.72,.38+i*.075,.16,0,'metal','#7d858a',.002,near=True)
        for i in range(8): k.box(.55,.02,.02,-.60,.35+i*.07,.434,'dark',near=True)
        k.turn([(.07,0),(.07,.34),(.09,.36),(.09,.62),(.05,.66),(.05,1.6)],.55,.84,-.2,'rust',RUST,14); k.tube([V(.55,2.45,-.2),V(.55,2.75,-.2),V(.55,2.9,-.6)],.05,'rust',RUST,10); k.box(.30,.26,.06,-.05,.62,.44,'metal','#22262a',.01); k.turn([(.02,0),(.02,.012),(0,.018)],.04,.79,.47,G,GREENL,10,rx=PI/2); k.turn([(.02,0),(.02,.012),(0,.018)],-.06,.79,.47,G,REDL,10,rx=PI/2); lamp(k,0,.85,.7,1.6,.05,GREENL)
def worklight(k,x,z,ry=0,h=1.7,w=30.,col='#ffd9a8'):
    """a building lamp on three legs"""
    with k.at(x,0,z,ry):
        block(k,.35,.35,h); [k.tube([V(0,h*.62,0),V(.42*math.cos(a),0,.42*math.sin(a))],.014,'metal','#c9971f',6) for a in (0,2.09,4.19)]; k.rod(.016,.016,h*.55,0,h*.45,0,'metal','#c9971f',8); k.box(.34,.24,.10,0,h-.02,0,'coat','#c9971f',.012,rx=.15); k.box(.29,.19,.006,0,h+.01,.056,G,'#fff0d2',.0,rx=.15,vary=0); lamp(k,0,h+.08,.35,w,.10,col)
def bottles(k,x,z,ry=0,n=4):
    with k.at(x,0,z,ry): block(k,n*.27,.30,1.4); [gasbottle(k,-(n-1)*.13+i*.26,0,('#3f6f86','#9a3a28','#8c8f86')[i%3]) for i in range(n)]; k.box(n*.27+.04,.04,.02,0,.85,.13,'metal','#666666',.002)
def aidbox(k,x,y,z,ry=0):
    """first aid on the wall; the app puts a light on it while it is full"""
    with k.at(x,y,z,ry): k.box(.40,.32,.14,0,-.16,.07,'coat','#e6e3da',.015); k.box(.17,.05,.006,0,-.025,.143,'gloss','#b01d1d',.0); k.box(.05,.17,.006,0,-.085,.144,'gloss','#b01d1d',.0); k.box(.05,.02,.02,.16,-.01,.142,'metal','#888888',.003,near=True)
    place(k,'aid',x+.0,y,z+.0,ry)
def ammobox(k,x,z,ry=0):
    with k.at(x,0,z,ry):
        block(k,.95,.5,.5); k.box(.95,.40,.48,0,0,0,'coat','#4b5636',.012); k.box(.97,.05,.50,0,.40,0,'coat','#414b2f',.01); k.box(.97,.36,.03,0,.45,-.30,'coat','#4b5636',.01,rx=-.35)
        for i in range(12): k.rod(.011,.007,.09,-.36+.065*i,.41,.05,'metal','#b78a3a',7,near=True)
        for e in (-1,1): k.tube([V(e*.48,.24,-.08),V(e*.53,.22,-.08),V(e*.53,.22,.08),V(e*.48,.24,.08)],.010,'metal','#777777',5,near=True)
        k.box(.40,.10,.004,0,.18,.242,'paint',YEL,.0)
    place(k,'ammo',x,.0,z,ry)
def vending(k,x,z,ry=0,col='#1c4f7a',lit=True,hue='#6fe0ff'):
    with k.at(x,0,z,ry):
        solid_(k,1.,.8,1.9,0,0,0); k.box(1.,1.9,.76,0,0,-.02,'coat',col,.02,cut=.6); k.box(.66,1.25,.01,-.10,.50,.365,G if lit else 'dark',hue if lit else '#ffffff',.0,vary=0); r=rng_(4)
        for i in range(5):
            k.box(.66,.02,.05,-.10,.56+i*.23,.385,'metal','#aaaaaa',.002)
            for j in range(7): k.turn([(.030,0),(.033,.01),(.033,.12),(.028,.13)],-.37+j*.09,.58+i*.23,.392,'gloss',('#b3232a','#2f7a45','#d8a426','#d8d8d8','#333a8a')[int(r.random()*5)],8,near=True)
        k.box(.16,.5,.02,.36,.85,.37,'gloss','#15171a',.004); k.box(.10,.05,.01,.36,1.25,.383,G if lit else 'dark','#ff6a3a',.0); k.box(.58,.18,.02,-.10,.20,.37,'dark'); 
        if lit: lamp(k,-.1,1.1,.75,9.,.25,hue); lamp(k,-.1,.6,.75,4.,.2,hue)
def ticketer(k,x,z,ry=0,lit=True):
    """a machine that sells tickets"""
    with k.at(x,0,z,ry):
        solid_(k,.85,.6,2.05,0,0,0); k.box(.85,2.05,.52,0,0,-.04,'coat',TEAL,.02,cut=.6); k.box(.75,1.0,.02,0,.85,.225,'gloss','#c4c8c4',.01,rx=0); k.box(.40,.30,.012,-.10,1.35,.238,G if lit else 'dark','#9ff0d8' if lit else '#ffffff',.0,vary=0); [k.box(.045,.030,.012,.20+.055*(i%3),1.38+.045*(i//3),.240,'gloss','#33383a',.003,near=True) for i in range(12)]; k.box(.22,.10,.02,-.15,1.02,.238,'dark'); k.box(.10,.02,.012,.2,1.18,.240,'dark'); k.plate('TICKETS',.75,.17,0,1.93,.225,mat='signlit' if lit else 'sign')
        if lit: lamp(k,-.1,1.5,.6,4.,.15,'#9ff0d8')
def turnstile(k,x,z,ry=0,arms=True):
    with k.at(x,0,z,ry):
        block(k,.26,1.35,.98); k.box(.24,.90,1.30,0,.02,0,'metal','#a9afb2',.02,cut=.5); k.box(.26,.05,1.35,0,.92,0,'gloss','#22282b',.015,cut=.6); k.box(.14,.01,.14,0,.971,-.50,G,'#ff5a30' if not arms else GREENL,.0,vary=0)
        if arms: [k.tube([V(.12,.80,0),V(.12+.05,.80,0),V(.17+.42*math.cos(a)*1.,.80+.42*math.sin(a)*.0-.0,0+.42*math.sin(a))],.016,'chrome','#cfd3d6',7) for a in (0,)]
def lampbox(k,x,y,z,l=1.5,on=True,w=14.,col=COLD,ry=0,drop=.0,broken=False):
    """a tube lamp under the ceiling; broken: hangs from one cable"""
    with k.at(x,y,z,ry,rz=.42 if broken else 0):
        k.box(l,.07,.20,0,-.07,0,'metal','#9aa09f',.006,cut=.6); [k.rod(.017,.017,l-.10,-l/2+.05,-.095,q,G if on else 'gloss',col if on else '#6d7270',8,rz=-PI/2,vary=0) for q in (-.045,.045)]
        if drop: [k.tube([V(e*l*.4,0,0),V(e*l*.4,drop,0)],.004,'metal','#333333',4) for e in (-1,1)]
        if on: [lamp(k,q*l*.33,-.20,0,w/3,.10,col) for q in (-1,0,1)]
def cage(k,x,y,z,ry=0,col=REDL,w=6.):
    """a warning lamp behind bars on a wall"""
    with k.at(x,y,z,ry):
        k.turn([(.09,0),(.09,.03),(.06,.04)],0,0,0,'metal','#444444',14,rx=PI/2); k.turn([(.052,.03),(.055,.10),(.035,.16),(0,.175)],0,0,0,G,col,14,rx=PI/2,cap=False,vary=0); [k.tube([V(.075*math.cos(a),.075*math.sin(a),.03),V(.075*math.cos(a),.075*math.sin(a),.13),V(.03*math.cos(a),.03*math.sin(a),.20)],.005,'metal','#333333',4,near=True) for a in np.linspace(0,2*PI,7)[:-1]]; lamp(k,0,-.03,.34,w,.05,col)
def pipes(k,a,b,rs=(.06,.04,.09),gap=.17,col=('#6f5a4c','#4f646c','#7a7266'),way=(0,0,1),each=3.):
    """pipes side by side from a to b, with collars"""
    a,b=V(*a),V(*b); L=np.linalg.norm(b-a); n=max(2,int(L/1.2)); q=0
    for i,r in enumerate(rs):
        o=V(*way)*(q+r); q+=2*r+gap*.4; k.tube([a+(b-a)*t+o for t in np.linspace(0,1,n+1)],r,('rust','coat','metal')[i%3],col[i%3],12)
        for t in np.arange(each/2,L,each): d=(b-a)/L; p=a+d*t+o; k.tube([p-d*.05,p+d*.05],r*1.28,'metal','#5c5f60',12)
def cable(k,a,b,sag=.3,r=.012,col='#18191b',n=9): a,b=V(*a),V(*b); k.tube([a+(b-a)*t-V(0,sag*4*t*(1-t),0) for t in np.linspace(0,1,n)],r,'rubber',col,5)
def dangling(k,x,y,z,l=1.2,seed=1,r=.012):
    q=rng_(seed); p=[V(x,y,z)]; d=V(q.normal()*.1,-1,q.normal()*.1)
    for i in range(6): p.append(p[-1]+d*l/6); d=d+V(q.normal()*.28,.05*i,q.normal()*.28); d/=np.linalg.norm(d)
    k.tube(p,r,'rubber','#141517',5)
def sandbags(k,x,z,ry=0,n=4,rows=3,seed=2):
    r=rng_(seed)
    with k.at(x,0,z,ry):
        block(k,n*.52,.42,rows*.19+.02)
        for j in range(rows):
            for i in range(n-(j%2)): pad(k,.54,.19,.34,-(n-1)*.26+i*.52+(j%2)*.26,j*.175,r.normal()*.015,.085,.02,'cloth',k.tint('#8d7c58',.06),ry=r.normal()*.05,n=3)
def suitcase(k,x,z,ry=0,col='#5a2f22',y=0,flat_=False):
    with k.at(x,y,z,ry,rx=-PI/2 if flat_ else 0): k.box(.55,.38,.18,0,0,0,'arcvinyl',col,.03); k.tube([V(-.08,.38,0),V(-.07,.43,0),V(.07,.43,0),V(.08,.38,0)],.010,'gloss','#2a1a12',6,near=True); [k.box(.03,.385,.19,q,0,0,'metal','#a08040',.004,near=True) for q in (-.18,.18)]
def bin_(k,x,z): block_=block(k,.46,.46,.85,x,0,z); k.turn([(.20,0),(.21,.02),(.22,.70),(.235,.72),(.235,.85),(.20,.86),(.19,.70),(0,.68)],x,0,z,'metal','#4c5a55',18,cap=False)
def poster(k,x,y,z,ry,name,w=1.1,h=1.6,col='#a53a2c'):
    """a poster in a frame with a line of text; the picture is a few flat shapes"""
    r=rng_(len(name)*7+int(w*10)); 
    with k.at(x,y,z,ry):
        k.box(w+.10,h+.10,.03,0,-h/2-.05,.015,'metal','#3b4144',.006,cut=.8); k.quad((-w/2,-h/2,.032),(w/2,-h/2,.032),(w/2,h/2,.032),(-w/2,h/2,.032),'paint',col); c2=np.clip(rgb(col)*1.7+.1,0,1); t=np.linspace(0,2*PI,20)[:-1]; R=w*.30; k.raw([(R*math.cos(a),h*.14+R*math.sin(a),.034) for a in t]+[(0,h*.14,.034)],[(0,0,1)]*20,[[i,(i+1)%19,19] for i in range(19)],np.zeros((20,2)),c2,'paint')
        for i in range(4): q=-w*.36+i*w*.24; hh=h*(.10+.22*r.random()); k.quad((q-w*.10,-h*.26,.036),(q+w*.10,-h*.26,.036),(q+w*.10,-h*.26+hh,.036),(q-w*.10,-h*.26+hh,.036),'paint',np.clip(rgb(col)*.35,0,1))
        k.plate(name,w*.92,w*.92*.155,0,-h*.37,.037)
def hanging(k,x,y,z,name,w=2.2,ry=0,lit=True,tilt=0.):
    """a sign hanging from the ceiling, the same on both sides"""
    with k.at(x,y,z,ry,rz=tilt): 
        k.box(w,.36,.10,0,-.18,0,'metal','#23282a',.012,cut=.7); [k.tube([V(e*w*.4,.18,0),V(e*w*.4,1.1,0)],.010,'metal','#444444',5) for e in (-1,1)]
        for r_ in (0,PI):
            with k.at(0,0,0,r_): k.plate(name,w-.08,.30,0,0,.054,mat='signlit' if lit else 'sign')
        if lit: lamp(k,0,-.32,0,2.2,.15,'#d8f0ea')
