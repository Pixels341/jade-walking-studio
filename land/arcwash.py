"""The two washrooms behind the back wall of the arcade. u: metres from the wall between them, v: metres from the wall with the door, h: height over the floor.
The doors, the pictures in the mirrors, water and paper are made by the app."""
from arcfood import *
MID=4.40; WASH=[dict(id='W',g=-1,x=3.60,col=PINK),dict(id='M',g=1,x=5.20,col='#2a8fc0')]; WU,WV,WT=3.10,3.20,2.75; ZW=IB-.20; WHITE='#f4f5f8'; DOORW=.92; DOORH=2.12
def sink(k,x,z):
    """in a counter; whoever washes stands at +z"""
    with k.at(x,0,z):
        n=30 if k.lod==0 else 12; k.turn([(.190,.012),(.184,.010),(.172,-.010),(.150,-.070),(.110,-.112),(.030,-.124),(.020,-.128)],0,.86,.02,'gloss','#ffffff',n,cap=False); k.turn([(.206,.0),(.204,.010),(.196,.016),(.188,.012)],0,.86,.02,'gloss','#ffffff',n,cap=False); k.turn([(.020,-.127),(.018,-.123),(0,-.122)],0,.86,.02,'chrome','#cfd3d8',16,cap=False)
        k.turn([(.026,0),(.027,.006),(.018,.012),(.016,.10),(.017,.12),(0,.124)],0,.862,-.205,'chrome','#dfe3e8',18,cap=False); k.tube([V(0,.955,-.205),V(0,.985,-.165),V(0,.985,-.10),V(0,.970,-.075)],.0125,'chrome','#dfe3e8',10); k.turn([(.0125,0),(.0125,.012)],0,.957,-.072,'chrome','#cfd3d8',12); k.box(.012,.006,.001,0,.93,-.187,G,'#5ab0ff',.0,near=True)
        k.turn([(.022,0),(.022,.005),(.015,.010),(.013,.055),(.010,.062),(.010,.072)],.255,.862,-.15,'chrome','#dfe3e8',14,cap=False); k.tube([V(.255,.930,-.15),V(.255,.937,-.12),V(.255,.925,-.085)],.0055,'chrome','#dfe3e8',7)
def toilet(k,x,z,ry):
    """its tank at the wall, z 0; the bowl looks along +z"""
    with k.at(x,0,z,ry):
        block(k,.40,.66,.42,0,0,.33); n=26 if k.lod==0 else 10; a=np.linspace(0,2*PI,n+1)
        def ring_at(y,rx,rz,cz): s=np.sin(a); c=np.cos(a); return np.stack([rx*s,0*a+y,cz+rz*c*(1+.18*np.maximum(c,0))],1)
        surf(k,[ring_at(*q) for q in ((0,.115,.205,.27),(.02,.118,.208,.27),(.10,.098,.190,.27),(.20,.105,.190,.285),(.30,.150,.210,.315),(.365,.182,.225,.335),(.390,.186,.230,.335))],'gloss',WHITE,(0,.2,.3)); surf(k,[ring_at(*q) for q in ((.390,.186,.230,.335),(.395,.178,.222,.335),(.385,.140,.180,.335),(.30,.110,.140,.33),(.21,.060,.075,.31),(.19,.02,.03,.30))],'gloss',WHITE,(0,3.,.33),vary=0); k.shape([(p[0],p[2]) for p in ring_at(0,.105,.130,.33)[:-1]],.004,0,.272,0,'gloss','#cfe4ec',.0,rx=PI/2,vary=0)
        S_=[ring_at(*q) for q in ((.396,.190,.232,.335),(.412,.194,.236,.335),(.418,.180,.222,.335),(.414,.135,.172,.335),(.398,.125,.162,.335))]; surf(k,S_,'gloss','#26262e',(0,.0,.335),vary=0)
        with k.at(0,.415,.108,0,-1.42): surf(k,[np.stack([q[:,0]*s,0*q[:,0]+y,(q[:,2]-.108)*s+.0],1) for s,y in ((.02,.018),(.7,.018),(.98,.014),(1.0,.004),(.98,0)) for q in (ring_at(0,.190,.232,.335),)],'gloss','#26262e',(0,-.2,.22),vary=0)
        k.box(.40,.36,.17,0,.40,.095,'gloss',WHITE,.028); k.box(.42,.035,.19,0,.76,.097,'gloss',WHITE,.012); k.turn([(.022,0),(.022,.006),(.016,.010),(0,.011)],0,.795,.097,'chrome','#dfe3e8',18,cap=False); k.box(.24,.20,.10,0,.20,.08,'gloss',WHITE,.03); [k.turn([(.012,0),(.010,.010),(0,.012)],g*.095,.418,.128,'chrome','#dfe3e8',10,cap=False) for g in (-1,1)]
def urinal(k,x,z,ry):
    with k.at(x,0,z,ry):
        block(k,.38,.36,.9,0,0,.18); m,n=(13,17) if k.lod==0 else (6,8); t=np.linspace(-1,1,n)
        out=[[(.185*np.sign(u)*abs(u)**.8*w,h,d*(1-abs(u)**3.2)+.02) for u in t] for h,w,d in ((.42,.45,.10),(.44,.72,.20),(.50,.92,.285),(.58,1.,.315),(.62,1.,.310),(.66,1.,.27),(.80,1.,.20),(1.05,1.,.17),(1.12,.98,.155),(1.15,.90,.12))]; surf(k,out,'gloss',WHITE,(0,.8,-.05))
        a=np.linspace(0,2*PI,27 if k.lod==0 else 11); surf(k,[np.stack([.150*s*np.sin(a)*(1-.25*np.maximum(0,-np.cos(a))**2),.845+.225*s*np.cos(a),.02+z_+.06*np.maximum(0,-np.cos(a))*s],1) for s,z_ in ((1.02,.185),(1.,.196),(.92,.186),(.80,.120),(.55,.085),(.05,.080))],'gloss','#e3e8ec',(0,.845,3.),vary=0); k.turn([(.028,0),(.028,.003),(0,.004)],0,.655,.135,'chrome','#aeb4bc',16,rx=.4,cap=False)
        k.turn([(.034,0),(.036,.02),(.036,.10),(.028,.115),(0,.118)],0,1.24,.055,'chrome','#dfe3e8',18,cap=False); k.tube([V(0,1.15,.05),V(0,1.25,.055)],.013,'chrome','#dfe3e8',9); k.box(.016,.010,.002,0,1.30,.0905,G,'#ff4a4a',.0)
def dryer(k,x,z,ry,glow):
    with k.at(x,0,z,ry): k.box(.28,.34,.17,0,1.14,.085,'arcsteel','#d4d8de',.035); k.box(.20,.012,.08,0,1.132,.085,'dark','#ffffff',.002); k.box(.18,.05,.003,0,1.38,.171,'gloss',BLACK,.002); k.box(.05,.012,.003,0,1.40,.1725,G,glow,.001); [k.box(.12,.004,.003,0,1.20+i*.012,.171,'dark','#ffffff',.0,near=True) for i in range(5)]; lamp(k,0,1.08,.12,.8,.03,'#bfe0ff')
def stallwall(k,a,b,h0=.16,h1=2.0,col='#5a4f96',handle=False):
    """a partition from a to b (x, z)"""
    a,b=np.array(a,float),np.array(b,float); d=b-a; L=np.linalg.norm(d); ry=math.atan2(-d[1],d[0]); m=(a+b)/2
    with k.at(m[0],0,m[1],ry): k.box(L-.006,h1-h0,.028,0,h0,0,'gloss',col,.005,cut=.4); k.box(L,.022,.036,0,h1,0,'chrome','#cfd3d8',.004); [(k.rod(.013,.013,h0,g*(L/2-.05),0,0,'chrome','#cfd3d8',12),k.turn([(.026,0),(.026,.006),(.014,.014)],g*(L/2-.05),0,0,'chrome','#cfd3d8',14)) for g in (-1,1)]
def room(k,R):
    g,c=R['g'],R['col']; X=lambda u:MID+g*(.05+u); Z=lambda v:ZW-v; low='#2b2750'
    x0,x1=sorted((X(0),X(WU))); z1,z0=Z(0),Z(WV); base=len(homein.BLOCKS)
    tiles_=lambda w,h,x,y,z,ry,holes=(),col='#eef0fa': k.wall(w,h,x,y,z,'arctile',col,holes,.36,ry,0.)
    dx=abs(R['x']-(x0+x1)/2)*(1 if R['x']>(x0+x1)/2 else -1)
    # walls: tiles, two coloured rows, darker below
    for y0,y1,q in ((0,1.0,'#6f63b8'),(1.0,1.1,c),(1.1,WT,'#eef0fa')):
        hole=lambda s:[(s*dx-DOORW/2,s*dx+DOORW/2,-.01,min(DOORH,y1)-y0)] if y0<DOORH else []
        tiles_(WU,y1-y0,(x0+x1)/2,y0,z1,PI,hole(-1),q); tiles_(WU,y1-y0,(x0+x1)/2,y0,z0,0,(),q); tiles_(WV,y1-y0,x0,y0,(z0+z1)/2,PI/2,(),q); tiles_(WV,y1-y0,x1,y0,(z0+z1)/2,-PI/2,(),q)
    n=round(WU/.31); m=round(WV/.32)
    for i in range(n):
        for j in range(m): a=x0+i*WU/n; b=z0+j*WV/m; k.quad((a,0,b),(a,0,b+WV/m),(a+WU/n,0,b+WV/m),(a+WU/n,0,b),'gloss',('#dfe1ee','#2c2844')[(i+j)%2],n=(0,1,0))
    flat(k,x0,x1,z0,z1,WT,'plain','#e8e6f2',False,.4); [k.box(WU,.09,.014,(x0+x1)/2,0,z,'gloss',low,.003,cut=.4) for z in (z0+.007,)]
    # the wall over the door and beside it, seen through the opening
    [k.box(.04,DOORH,.20,R['x']+s*(DOORW/2+.02),0,ZW+.10,'chrome','#aeb4bc',.004) for s in (-1,1)]; k.box(DOORW+.08,.04,.20,R['x'],DOORH,ZW+.10,'chrome','#aeb4bc',.004); k.box(DOORW,.012,.24,R['x'],-.004,ZW+.10,'arcsteel','#aeb4bc',.002)
    # sinks: a counter on the wall between the rooms, the mirror over it
    ry=g*PI/2; v0,v1=1.00,2.92; xc=X(.27)
    with k.at(X(0),0,Z((v0+v1)/2),ry):
        L=v1-v0; block(k,L,.54,.95,0,0,.27)
        with k.at(0,0,.27):
            hx=(-.50,.50); xs=sorted([-L/2,L/2]+[h+s*.20 for h in hx for s in (-1,1)])
            for a,b in zip(xs[::2],xs[1::2]): k.box(b-a,.042,.54,(a+b)/2,.820,0,'gloss','#2a2745',.0,cut=.4)
            for h in hx: k.box(.40,.042,.075,h,.820,-.2325,'gloss','#2a2745',.0); k.box(.40,.042,.055,h,.820,.2425,'gloss','#2a2745',.0); q=np.linspace(0,2*PI,33); P=np.array([[(h+.2*np.clip(1.5*math.sin(t),-1,1),.862,.02+.195*np.clip(1.5*math.cos(t),-1,1)) for t in q],[(h+.198*math.sin(t),.862,.02+.193*math.cos(t)) for t in q]]); surf(k,P,'gloss','#2a2745',(0,1,0,0),vary=0); sink(k,h,0)
            k.box(L,.13,.022,0,.735,.258,'gloss','#2a2745',.004); k.box(L+.004,.008,.006,0,.75,.271,'chrome','#dfe3e8',.002); k.tube([V(-L/2+.02,.728,.235),V(L/2-.02,.728,.235)],.006,G,c,6); [k.tube([V(h,.73,.02),V(h,.55,.02),V(h,.50,-.04),V(h,.55,-.10),V(h,.55,-.25)],.018,'chrome','#cfd3d8',10) for h in hx]; [k.box(.03,.735,.40,s*(L/2-.02),0,-.02,'gloss','#2a2745',.004) for s in (-1,1)]; [lamp(k,h,.60,.42,1.4,.1,c) for h in hx]
        o=rrect(1.80,1.02,.05); k.shape(o,.012,0,1.62,.012,'gloss','#0d0d14',.0); k.tube([V(a,1.62+b,.022) for a,b in [*o,o[0]]],.013,G,'#fff2e6',8,cap=False); o=rrect(1.84,1.06,.06); k.tube([V(a,1.62+b,.014) for a,b in [*o,o[0]]],.010,'chrome','#dfe3e8',7,cap=False); [lamp(k,u,2.10,.30,5.,.08,'#fff0e2') for u in (-.6,.6)]; [lamp(k,u,1.62,.30,1.8,.08,'#fff0e2') for u in (-.9,.9)]
    mark('mirror',X(.0205),Z((v0+v1)/2),y=F0+1.62,a=ry,w=1.76,h=.98,n=0 if g<0 else 1)
    for s in (-.50,.50): mark('wash',X(.86),Z((v0+v1)/2+s),y=F0,a=-ry,n=0 if g<0 else 1)
    # the far side: stalls
    stalls=((.42,1.34),(1.34,2.26),(2.26,3.18)) if g<0 else ((2.26,3.18),); D_=1.46; U=WU-D_
    for q,(a,b) in enumerate(stalls):
        if q==0: stallwall(k,(X(U),Z(a)),(X(WU),Z(a)),col='#5a4f96'); block_wall(k,X(U),X(WU),Z(a))
        if b<3.1: stallwall(k,(X(U),Z(b)),(X(WU),Z(b)),col='#5a4f96'); block_wall(k,X(U),X(WU),Z(b))
        w=.60; [stallwall(k,(X(U),Z(s0)),(X(U),Z(s1))) for s0,s1 in ((a,a+(b-a-w)/2),(b-(b-a-w)/2,b))]; [homein.BLOCKS.append([min(X(U-.02),X(U+.02)),max(X(U-.02),X(U+.02)),Z(s1),Z(s0),F0,F0+2.0]) for s0,s1 in ((a,a+(b-a-w)/2),(b-(b-a-w)/2,b))]
        vc=(a+b)/2; toilet(k,X(WU),Z(vc),-ry); mark('stall',X(U),Z(vc),y=F0,a=ry,w=w,n=0 if g<0 else 1); mark('toilet',X(WU-.33),Z(vc),y=F0,a=-ry,h=.415,n=0 if g<0 else 1)
        with k.at(X(WU-.62),.72,Z(b-.024 if b<3.1 else WV-.004),0): k.box(.15,.03,.012,0,.05,.010,'chrome','#cfd3d8',.003); k.turn([(.052,-.05),(.052,.05)],0,0,.066,'cloth','#ffffff',22,rz=PI/2); k.rod(.010,.010,.13,-.065,0,.066,'chrome','#cfd3d8',9,rz=-PI/2); [k.box(.006,.03,.075,q_*.066,.018,.040,'chrome','#cfd3d8',.002) for q_ in (-1,1)]
        lamp(k,X(WU-.75),2.35,Z(vc),3.2,.08,'#eef0ff')
    if g>0:
        for v in (.62,1.32): urinal(k,X(WU),Z(v),-ry); mark('urinal',X(WU-.62),Z(v),y=F0,a=ry,n=1)
        stallwall(k,(X(WU-.42),Z(.97)),(X(WU),Z(.97)),.55,1.45); stallwall(k,(X(WU-.42),Z(1.68)),(X(WU),Z(1.68)),.55,1.45)
    # the end wall: dryer, bin, a notice; lamps in the ceiling
    dryer(k,X(.98),z0,0,LIME); mark('dryer2',X(.98),z0+.60,y=F0,a=PI,n=0 if g<0 else 1); pr(k,'wash',.36,.223,X(.98),1.86,z0+.006); u_=1.42
    with k.at(X(1.38),0,z0+.17): block(k,.26,.26,.6); k.turn([(.125,0),(.130,.01),(.130,.56),(.120,.60),(.085,.62)],mat='arcsteel',col='#c3c8d0',n=28,cap=False); k.turn([(.085,.62),(.080,.56),(0,.55)],mat='dark',col='#ffffff',n=20,cap=False)
    for u,v in ((.85,.75),(.85,2.1),(1.5,1.45)): k.turn([(.085,0),(.090,-.004),(.075,-.008)],X(u),WT,Z(v),'chrome','#dfe3e8',24,cap=False); k.turn([(.074,-.006),(0,-.007)],X(u),WT,Z(v),G,'#fff4ea',20,cap=False); lamp(k,X(u),WT-.20,Z(v),9.,.1,'#fff0e6')
    lamp(k,X(1.2),1.4,Z(1.6),4.,.2,'#f0eaff')
    [k.box(.16,.004,.012,X(1.2),.001,Z(1.7)+i*.02,'chrome','#aeb4bc',.0,near=True) for i in range(8)]
def block_wall(k,xa,xb,z): homein.BLOCKS.append([min(xa,xb),max(xa,xb),z-.03,z+.03,F0,F0+2.0]) if k.lod==0 else None
def walls():
    """what cannot be walked through behind the hall: [left, right, back, front, from, to, 1: also stops the camera]"""
    L=[]; T=T1; x=[-H]+[e for R in WASH for e in (R['x']-DOORW/2,R['x']+DOORW/2)]+[H]
    L+=[[x[i],x[i+1],ZW,IB,0,T,1] for i in (0,2,4)]; L+=[[R['x']-DOORW/2,R['x']+DOORW/2,ZW,IB,F0+DOORH,T,1] for R in WASH]; a,b=MID-.05-WU,MID+.05+WU
    L+=[[-H,a,-DO,ZW,0,T,1],[b,H,-DO,ZW,0,T,1],[MID-.05,MID+.05,-DO,ZW,0,T,1],[a,b,-DO,ZW-WV,0,T,1],[a,b,-DO,ZW,F0+WT,T,1]]; return L
def washrooms(k):
    with k.at(0,F0,0): [room(k,R) for R in WASH]
def washdoor(k):
    """hinged at x 0, reaches to +x; the hall sees its +z side"""
    w=DOORW-.012; h=DOORH-.012; k.box(w,h,.040,w/2,.006,0,'gloss','#ffffff',.004,cut=.4,vary=0); [k.box(w-.10,.20,.003,w/2,.03,g*.0215,'arcsteel','#c3c8d0',.001) for g in (-1,1)]; [k.box(.10,.30,.003,w-.085,1.00,g*.0215,'arcsteel','#c3c8d0',.001) for g in (-1,1)]; [k.tube([V(w-.085,1.04,g*.022),V(w-.085,1.05,g*.055),V(w-.085,1.25,g*.055),V(w-.085,1.26,g*.022)],.009,'chrome','#dfe3e8',9) for g in (-1,1)]; [k.rod(.010,.010,.12,-.004,y,.012,'chrome','#cfd3d8',10) for y in (.2,1.0,1.8)]; k.box(.34,.05,.05,.24,h-.09,-.045,'arcsteel','#c3c8d0',.006)
def washdoorsign(k,i): pr(k,('wcW','wcM')[i],.36,.36,DOORW/2,1.52,.0225)
def stalldoor(k): w=.585; k.box(w,1.72,.024,w/2,.20,0,'gloss','#6a5eb0',.004,cut=.4); k.box(.05,.10,.030,w-.05,1.02,0,'chrome','#dfe3e8',.006); [k.rod(.009,.009,.09,0,y,0,'chrome','#cfd3d8',9) for y in (.32,1.70)]; k.tube([V(w/2,1.72,-.014),V(w/2,1.70,-.045),V(w/2,1.74,-.055)],.005,'chrome','#dfe3e8',6)
WPARTS={'aw_door0':lambda k:(washdoor(k),washdoorsign(k,0)),'aw_door1':lambda k:(washdoor(k),washdoorsign(k,1)),'aw_stall':stalldoor}
