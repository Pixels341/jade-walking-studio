"""The underground station Harbor Street, for the game Last Stop: platform with a standing train, ticket hall, workshop, control room, pump room. All floors at y=0.
x along the platform (east +), y up, z across it (0: its back wall, 11: its edge, behind it the train). src/squad/station.js reads walls and places from the pack.
blender -b --factory-startup -P land/station.py -- land/station.bin"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from stakit import *; import homein,homekit,kit
X0,X1=-34.,34.; ZP=11.; ZT=12.52; ZW=15.2; HH=3.3; HW=3.6; HOLE_=(8.2,5.2,2.5); W_=.4
def wallbox(k,x0,x1,z0,z1,y0,y1):
    if k.lod or k.quiet: return
    BLOCKS.append([round(float(v),3) for v in (x0,x1,z0,z1,y0,y1)]+[1])
def patch(k,x,y,s,seed,mat='concrete',col='#77736b'):
    """where the tiles have come off, on a wall that looks along +z"""
    r=rng_(seed); n=11; a=np.linspace(0,2*PI,n+1)[:-1]; R=s*(.6+.7*r.random(n)); P=[(x+R[i]*math.cos(a[i])*1.3,max(.02,y+R[i]*math.sin(a[i])),.006) for i in range(n)]+[(x,max(.03,y),.006)]; k.raw(P,[(0,0,1)]*(n+1),[[i,(i+1)%n,n] for i in range(n)],np.array(P)[:,:2]/3.,col,mat)
def side(k,way,at,a,b,h,holes=(),kind='tile',seed=1,step=.55):
    """one side of a wall; holes: from, to, top"""
    ry,s=WAY[way]; m=(a+b)/2; w=b-a; H=[(min(s*(p-m),s*(q-m)),max(s*(p-m),s*(q-m)),0,t) for p,q,t in holes]; x,z=(m,at) if way[1]=='z' else (at,m); r=rng_(seed)
    BAND=dict(tile=[(0,.16,'gloss','#26302f'),(.16,2.2,'arctile',CREAM),(2.2,2.42,'gloss',TEAL),(2.42,h,'concrete','#98948a')],paint=[(0,.14,'gloss','#22282a'),(.14,1.35,'paint','#5f7470'),(1.35,1.42,'paint','#2f4442'),(1.42,h,'plaster','#aaa391')],brick=[(0,h,'brick','#8a6a58')],conc=[(0,h,'concrete','#85827a')],white=[(0,.14,'gloss','#22282a'),(.14,h,'arctile','#aab4ae')])[kind]
    with k.at(x,0,z,ry):
        for y0,y1,mat,col in BAND:
            hh=[(p,q,max(0,c-y0),min(d,y1)-y0) for p,q,c,d in H if d>y0+.001]; k.wall(w,y1-y0,0,y0,0,mat,col,hh,step=step)
        for i in range(int(w*.32)):
            u=(r.random()-.5)*(w-1); y=.2+r.random()*2.1; t=.12+.34*r.random()**2
            if any(p-t*1.8<u<q+t*1.8 for p,q,_,_ in H): continue
            if kind in('tile','white','paint'): patch(k,u,y,t,int(r.random()*1e6),'concrete' if kind!='paint' else 'brick','#76726a' if kind!='paint' else '#8a6a58')
        for p,q,_,d in H:      # a steel frame round every opening
            if kind=='brick': continue
            [k.box(.10,d+.05,.05,e,0,.015,'metal','#4a5356',.006,cut=.7) for e in (p-.05,q+.05)]; k.box(q-p+.2,.12,.05,(p+q)/2,d,.015,'metal','#4a5356',.006,cut=.7)
def wallx(k,z0,z1,a,b,h,holes=(),front=None,back=None,seed=1):
    """a wall along x; front looks to +z"""
    if front: side(k,'+z',z1,a,b,h,holes,front,seed)
    if back: side(k,'-z',z0,a,b,h,holes,back,seed+50)
    for p,q,t in holes:
        for x,n in ((p,1),(q,-1)): k.quad((x,0,z0),(x,0,z1),(x,t,z1),(x,t,z0),'concrete','#6f6c66',n=(n,0,0))
        k.quad((p,t,z0),(q,t,z0),(q,t,z1),(p,t,z1),'concrete','#6f6c66',n=(0,-1,0)); wallbox(k,p,q,z0,z1,t,h)
    c=a
    for p,q,t in sorted(holes)+[(b,b,0)]:
        if p-c>.01: wallbox(k,c,p,z0,z1,0,h)
        c=q
def wallz(k,x0,x1,a,b,h,holes=(),front=None,back=None,seed=1):
    """a wall along z; front looks to +x"""
    if front: side(k,'+x',x1,a,b,h,holes,front,seed)
    if back: side(k,'-x',x0,a,b,h,holes,back,seed+50)
    for p,q,t in holes:
        for z,n in ((p,1),(q,-1)): k.quad((x0,0,z),(x1,0,z),(x1,t,z),(x0,t,z),'concrete','#6f6c66',n=(0,0,n))
        k.quad((x0,t,p),(x0,t,q),(x1,t,q),(x1,t,p),'concrete','#6f6c66',n=(0,-1,0)); wallbox(k,x0,x1,p,q,t,h)
    c=a
    for p,q,t in sorted(holes)+[(b,b,0)]:
        if p-c>.01: wallbox(k,x0,x1,c,p,0,h)
        c=q
def den(k,x,z,ry,w=1.8): place(k,'den',x,0,z,ry,w=w)
def niche(k,x0,x1,z0,z1,h,open_):
    """a dark place behind an opening; open_: the side it opens to"""
    c='#1d1c1b'; m='concrete'; flat(k,x0,x1,z0,z1,0,m,c,step=.8); flat(k,x0,x1,z0,z1,h,m,c,False,.8)
    if open_!='-x': k.wall(z1-z0,h,x0,0,(z0+z1)/2,m,c,ry=PI/2); wallbox(k,x0-.3,x0,z0,z1,0,h)
    if open_!='+x': k.wall(z1-z0,h,x1,0,(z0+z1)/2,m,c,ry=-PI/2); wallbox(k,x1,x1+.3,z0,z1,0,h)
    if open_!='-z': k.wall(x1-x0,h,(x0+x1)/2,0,z0,m,c); wallbox(k,x0,x1,z0-.3,z0,0,h)
    if open_!='+z': k.wall(x1-x0,h,(x0+x1)/2,0,z1,m,c,ry=PI); wallbox(k,x0,x1,z1,z1+.3,0,h)
# ---------------------------------------------------------------- the platform
roof=lambda z:3.75+1.55*math.sqrt(max(0,1-((z-7.4)/7.9)**2))
def platform(k):
    r=rng_(8); hx,hz,hr=HOLE_
    flat(k,X0,X1,0,ZP-.75,0,'paving','#8b877e',step=.45); flat(k,X0,X1,ZP-.75,ZP-.30,.004,'gloss','#b8901c',step=.45); flat(k,X0,X1,ZP-.30,ZP,.0,'concrete','#a09c92',step=.45)
    if k.lod==0:
        for i in range(int((X1-X0)/.30)): [k.box(.17,.008,.05,X0+(i+.5)*.30,.004,ZP-.66+j*.13,'gloss','#a07c18',.003,near=True,vary=.02) for j in range(3)]
    k.quad((X0,0,ZP),(X1,0,ZP),(X1,-1.15,ZP),(X0,-1.15,ZP),'concrete','#4a4844',n=(0,0,1)); flat(k,X0,X1,ZP,ZW-1.25,-1.15,'gravel','#4a453f',step=1.); flat(k,X0,X1,ZW-1.25,ZW,0,'concrete','#5a5751',step=.6); k.quad((X0,0,ZW-1.25),(X1,0,ZW-1.25),(X1,-1.15,ZW-1.25),(X0,-1.15,ZW-1.25),'concrete','#4a4844',n=(0,0,-1))
    side(k,'-z',ZW,X0,X1,4.4,(),'conc',3,.7); wallbox(k,X0,X1,ZW,ZW+.4,0,5); pipes(k,(X0,2.6,ZW-.12),(X1,2.6,ZW-.12),(.05,.05,.03),way=(0,1,0))
    for s in (-1,1):       # rails where there is no train
        for z in (ZT-.72,ZT+.72): k.box(4.,.14,.07,s*32.1,-1.06,z,'rust','#6b4a38',.01)
        for i in range(7): k.box(.22,.10,2.3,s*(30.4+i*.6),-1.15,ZT,'wood','#3a3029',.01)
        k.box(3.7,.06,.06,s*32.15,1.02,ZP-.12,'metal',YEL,.01); k.box(3.7,.05,.05,s*32.15,.52,ZP-.12,'metal',YEL,.01); [k.box(.06,1.05,.06,s*(30.4+i*.88),0,ZP-.12,'metal',YEL,.01) for i in range(5)]; wallbox(k,min(s*30.2,s*34),max(s*30.2,s*34),ZP-.2,ZW,0,1.1)
    # back wall
    D=[(-22.9,-21.1,2.3),(-2.6,2.6,2.75),(21.1,22.9,2.3)]; wallx(k,-W_,0,X0,X1,4.3,D,'tile',None,2)
    # the ends
    wallz(k,X0-W_,X0,-W_,ZW,5.4,[(6.4,8.8,2.5)],'tile',None,4); wallz(k,X1,X1+W_,-W_,ZW,5.4,[(4.6,8.4,2.7)],None,'tile',5); niche(k,X0-W_-2.6,X0-W_,6.4,8.8,2.5,'+x'); den(k,X0-W_-1.7,7.6,PI/2)
    # the stairs in the east are full of rubble; there is a way through at the side
    flat(k,X1+W_,X1+W_+4.6,4.6,8.4,0,'concrete','#4a4844',step=.7); [k.box(.32,.17,3.8,X1+W_+1.9+i*.32,i*.17,6.5,'concrete','#77736a',.01,cut=.8) for i in range(9)]; rubble(k,X1+W_+3.0,7.0,1.7,1.9,2.6,70,11,False); 
    for z,ry in ((4.6,0),(8.4,PI)): k.wall(4.6,4.2,X1+W_+2.3,0,z,'arctile','#4d4a42',ry=ry)
    k.wall(3.8,4.2,X1+W_+4.6,0,6.5,'concrete','#1d1c1b',ry=-PI/2); flat(k,X1+W_,X1+W_+4.6,4.6,8.4,4.2,'concrete','#2a2927',False,.8); wallbox(k,X1+W_,X1+W_+4.6,4.3,4.6,0,3); wallbox(k,X1+W_,X1+W_+4.6,8.4,8.7,0,3); wallbox(k,X1+W_+1.8,X1+W_+2.1,4.6,8.4,0,3); den(k,X1+W_+1.1,6.2,-PI/2,2.6)
    # the vault with a hole in it
    nx,nz=(150,30) if k.lod==0 else (50,14); X=np.linspace(X0,X1,nx); Z=np.linspace(0,ZW,nz); P=np.array([[x,roof(z),z] for x in X for z in Z]); dz=np.array([(roof(z+.02)-roof(z-.02))/.04 for z in np.clip(Z,.03,ZW-.03)]); N=np.stack([0*dz,-1+0*dz,dz],1); N/=np.linalg.norm(N,axis=1)[:,None]; N=np.tile(N,(nx,1)); th=np.arctan2(P[:,2]-hz,P[:,0]-hx); d=np.hypot(P[:,0]-hx,P[:,2]-hz); R=hr*(1+.16*np.sin(3*th+1)+.10*np.sin(7*th)); near=(abs(d-R)<.42); P2=P.copy(); f=R/np.maximum(d,.1); P2[near,0]=hx+(P[near,0]-hx)*f[near]; P2[near,2]=hz+(P[near,2]-hz)*f[near]; P2[:,1]=[roof(z) for z in P2[:,2]]; inside=(np.hypot(P2[:,0]-hx,P2[:,2]-hz)<R-.03); F=[]
    for i in range(nx-1):
        for j in range(nz-1):
            a=i*nz+j; q=[a,a+1,a+nz+1,a+nz]
            for t in ([q[0],q[2],q[1]],[q[0],q[3],q[2]]):
                if not inside[t].any(): F.append(t)
    F=np.array(F); w=np.cross(P2[F[:,1]]-P2[F[:,0]],P2[F[:,2]]-P2[F[:,0]]); F[w[:,1]>0]=F[w[:,1]>0][:,::-1]; k.raw(P2,N,F,P2[:,[0,2]]/3.,'#8f8b81','concrete')
    a=np.linspace(0,2*PI,49 if k.lod==0 else 17); R=hr*(1+.16*np.sin(3*a+1)+.10*np.sin(7*a)); rows=[]
    for y,g in ((0,1.),(.35,1.06),(.36,.96),(1.0,1.12),(2.6,1.35)): rows.append(np.stack([hx+R*g*np.cos(a),np.array([roof(hz+q*math.sin(b)) for q,b in zip(R,a)])+y,hz+R*g*np.sin(a)],1))
    surf(k,np.stack(rows),'rock','#4c463d',(hx,5.6,hz)); N_=k.c[-1][2]; 
    if (N_*(k.c[-1][1]-V(hx,6,hz))).sum()>0: N_*=-1; k.c[-1]=(k.c[-1][0],k.c[-1][1],N_,k.c[-1][3][:,::-1],*k.c[-1][4:])
    for i in range(26): t=r.random()*6.28; q=hr*(1.02+.12*math.sin(3*t+1)); p=V(hx+q*math.cos(t),roof(hz+q*math.sin(t))+.2,hz+q*math.sin(t)); d_=V(-math.cos(t),-.5-.9*r.random(),-math.sin(t)); k.tube([p,p+d_*.25,p+V(d_[0]*.32,d_[1]*.75,d_[2]*.32)],.009,'rust','#6b3f28',5,near=True)
    for i in range(9): t=r.random()*6.28; q=hr*1.05; dangling(k,hx+q*math.cos(t),roof(hz+q*math.sin(t))+.15,hz+q*math.sin(t),.8+1.2*r.random(),i,.010)
    # arches, pillars
    for i,x in enumerate(np.arange(-29.75,30,8.5)):
        z=np.linspace(0,ZW,15); pts=[(x,roof(q)-.10,q) for q in z]
        for a_,b_ in zip(pts,pts[1:]):
            if math.hypot(x-hx,(a_[2]+b_[2])/2-hz)>hr+.3: k.bar(a_,b_,.42,.30,'concrete','#7f7b72',bev=.02)
        if i==4: k.box(.72,.9,.72,x,0,5.2,'arctile',CREAM,.02,cut=.4); solid_(k,.72,.72,.95,x,0,5.2); [k.box(.30*r.random()+.12,.2,.3*r.random()+.12,x+r.normal()*.12,.85,5.2+r.normal()*.12,'concrete',CONC,.02,rx=r.normal()*.3,ry=r.random()*6) for _ in range(7)]; [k.tube([V(x+a*.25,.9,5.2+b*.25),V(x+a*.27,1.25,5.2+b*.25),V(x+a*.4,1.5+.2*a,5.2+b*.3)],.012,'rust','#6b3f28',6) for a in (-1,1) for b in (-1,1)]; continue
        h=roof(5.2)-.15; solid_(k,.72,.72,h,x,0,5.2); k.box(.80,.22,.80,x,0,5.2,'gloss','#26302f',.02,cut=.4); k.box(.70,2.2,.70,x,.2,5.2,'arctile',CREAM,.012,cut=.35); k.box(.74,.36,.74,x,2.4,5.2,'gloss',TEAL,.01,cut=.4); k.box(.66,h-2.7,.66,x,2.72,5.2,'concrete','#8f8b81',.02,cut=.5)
        for ry in (0,PI/2,PI,-PI/2):
            with k.at(x,0,5.2,ry): k.plate('HARBOR ST',.70,.155,0,2.58,.375); 
    # signs, clock, lamps
    hanging(k,-17,3.55,5.2,'TICKETS  EXIT',2.4,PI/2,True); hanging(k,15,3.35,5.2,'EXIT',1.5,PI/2,True,-.16); hanging(k,-6.5,3.55,8.4,'HARBOR ST',2.6,0,False)
    for x,on,w,col,br in ((-29.5,True,17,COLD,0),(-24.5,False,0,COLD,0),(-19,True,17,COLD,0),(-13.5,False,0,COLD,1),(-8.5,True,13,WARM,0),(0,False,0,COLD,1),(16.5,True,17,COLD,0),(21,False,0,COLD,1),(26,True,14,COLD,0),(31,False,0,COLD,0)): lampbox(k,x,4.35,8.6 if not br else 8.3,1.9,on,w,col,drop=.55,broken=br)
    for x,on in ((-26,True),(-10,False),(18,False),(27.5,True)): lampbox(k,x,3.9,1.1,1.5,on,9,WARM)
    for y in range(5): lamp(k,hx-.8+.4*y,6.5+.25*y,hz+.5-.25*y,105,.5,MOON)
    lamp(k,hx,3.4,hz,14,.8,MOON)
    # what lies and stands on it
    rubble(k,hx+.2,hz+.3,2.7,2.3,1.35,120,21); rubble(k,-32.6,1.3,1.4,1.2,1.0,46,22); rubble(k,12.6,1.2,1.5,1.0,.8,44,23); rubble(k,32.4,1.3,1.5,1.2,1.5,50,24)
    for x,z,ry in ((-27.5,1.0,0),(-15.5,1.0,0),(8.2,.95,.12),(17.5,1.0,0)): bench(k,x,z,ry)
    for x,z,ry,s in ((-12.2,6.9,.35,0),(-9.8,7.7,.12,1),(3.2,8.2,-.2,1),(14.4,7.4,.5,0),(18.3,3.9,1.35,1),(24.6,7.2,.1,0),(-24.6,7.9,-.3,1),(-18.6,3.0,1.5,0)): barrier(k,x,z,ry,2.,'#9a968c',s)
    drum(k,-5.4,2.3,fire=True); mark('fire',-5.4,2.3,y=.80); lamp(k,-5.4,1.25,2.3,34,.14,FIRE); drum(k,21.0,6.6); drum(k,21.7,6.4,'#2f5a70'); drum(k,-30.5,4.0,'#6a7a3a'); drum(k,28.6,8.8,'#7d3324',rx=PI/2,ry=.6,y=.29,solid=False); block(k,.9,.8,.55,28.8,0,9.1)
    vending(k,-12.6,.42,0); vending(k,-11.5,.42,0,'#7a1f24',False); vending(k,25.6,.42,0,'#275a34',True,'#a8ffb0'); bin_(k,-17.2,.5); bin_(k,6.2,.5); bin_(k,27.,.5); sandbags(k,1.0,4.2,.05,5,4); sandbags(k,-1.8,5.0,PI/2,3,3); ammobox(k,-4.0,.55,0); ammobox(k,30.2,.6,0); aidbox(k,-19.6,1.45,0,0); aidbox(k,19.4,1.45,0,0)
    for x,z,c in ((-7.6,4.4,'#5a2f22'),(10.9,8.6,'#2f4358'),(-20.6,6.2,'#6b5a2f'),(26.2,4.2,'#3a2a26')): suitcase(k,x,z,r.random()*6,c,.09,True)
    for i,(x,n,c) in enumerate(((-30.6,'VISIT THE LAKE','#2f6a6d'),(-25.0,'NIGHT LINE','#2a2a54'),(-14.2,'FRESH CUTS','#8a2f3a'),(-7.4,'NEON ALLEY','#5a2a72'),(5.0,'JADE RACEWAY','#1e2a4a'),(10.2,'VISIT THE LAKE','#2f6a6d'),(15.4,'NIGHT LINE','#8a5a1e'),(29.0,'FRESH CUTS','#2a4a3a'))): poster(k,x,1.35,.0,0,n,1.05,1.45,c)
    pipes(k,(X0,3.35,.12),(X1,3.35,.12),(.06,.045,.035),way=(0,.9,.1)); cable(k,(-30,4.6,4),(-21,4.6,4.6),.5); cable(k,(-14,4.8,6),(-3,4.7,5),.7); cable(k,(18,4.6,3.6),(30,4.7,5),.6); [dangling(k,x,4.75,z,1.3,i) for i,(x,z) in enumerate(((-13.1,8.3),(.7,8.2),(21.8,8.2),(12.2,4),(3.6,3.6)))]; mark('spark',21.6,8.3,y=3.75); mark('spark',-12.9,8.3,y=3.7); mark('flicker',16.5,8.6,y=4.25)
    scatter(k,X0+.5,X1-.5,.4,ZP-1,360,31); scatter(k,4,13,2,9,220,32); [puddle(k,x,z,a,b,i) for i,(x,z,a,b) in enumerate(((-16,8.6,1.6,.7),(-2,8.9,1.9,.6),(11.8,5.6,1.3,.9),(29,5.6,1.7,1.0),(-28,5.8,1.3,.8),(6.2,8.9,1.2,.5)))]
    cage(k,-34.0,2.9,7.6,PI/2); cage(k,34.0,3.1,6.5,-PI/2); [mark('start',x,z,a=a) for x,z,a in ((-1.2,3.0,PI/2),(.9,2.7,PI/2),(-.2,6.6,PI/2),(-3.4,6.4,PI/2))]
# ---------------------------------------------------------------- the train
def car(k,cx,light,far,seed):
    """one car; the platform is on its -z side. light: 'on', 'red', 'dim'; far: where a door on the other side is torn open"""
    r=rng_(seed); L,HW_=9.7,1.40; DR=(-6.3,0.,6.3); dw=.75; h=2.32; win=[(a,b) for a,b in ((-9.0,-7.4),(-5.2,-3.35),(-2.95,-1.1),(1.1,2.95),(3.35,5.2),(7.4,9.0))]; SK='#a9b2b4'
    with k.at(cx,0,ZT):
        flat(k,-L,L,-1.36,1.36,.004,'rubber','#33373b',step=.45); flat(k,-L,L,-1.36,1.36,h,'coat','#b9bcb4',False,.5)
        for g in (-1,1):      # g=-1: towards the platform
            open_=[(d-dw,d+dw,0,2.05) for d in DR if g<0 or d==far]; H=[(a,b,1.0,1.9) for a,b in win]+open_; m=lambda H,s:[(min(s*a,s*b),max(s*a,s*b),c,d) for a,b,c,d in H]
            ro,ri=(PI,0) if g<0 else (0,PI); so,si=(-1,1) if g<0 else (1,-1)
            for y0,y1,c in ((0,.62,TEAL),(.62,.72,'#d2cfc2'),(.72,2.75,SK)): k.wall(2*L,y1-y0,0,y0,g*HW_,'coat',c,[(a,b,max(0,p-y0),min(q,y1)-y0) for a,b,p,q in m(H,so) if q>y0+.01 and p<y1-.01],step=.7,ry=ro)
            k.wall(2*L,h,0,0,g*1.35,'plain','#a8aca2',m(H,si),step=.55,ry=ri)
            k.quad((-L,-.9,g*HW_),(L,-.9,g*HW_),(L,0,g*HW_),(-L,0,g*HW_),'metal','#2d3032',n=(0,0,g))
            for a,b in win:
                broken=r.random()<.45; [k.box(b-a,.05,.07,(a+b)/2,y,g*1.375,'metal','#3a4043',.008,cut=.7) for y in (.96,1.89)]; [k.box(.05,.95,.07,q,.97,g*1.375,'metal','#3a4043',.008) for q in (a,b)]
                if not broken: k.quad((a,1.,g*1.375),(b,1.,g*1.375),(b,1.9,g*1.375),(a,1.9,g*1.375),'glass')
                else:
                    for i in range(7): q=a+(b-a)*(i+.5)/7; s=.08+.28*r.random(); e=.12; y=1. if r.random()<.6 else 1.9; k.raw([(q-e,y,g*1.375),(q+e,y,g*1.375),(q+e*r.normal()*.5,y+(s if y<1.5 else -s),g*1.375)],[(0,0,g)]*3,[[0,1,2]],np.zeros((3,2)),'#ffffff','glass')
            for d in DR:
                fr=(g<0 or d==far); [k.box(.06,2.08,.09,d+e*(dw+.02),0,g*1.375,'metal','#c79a1e' if fr else '#5a6265',.008,cut=.7) for e in (-1,1)]; k.box(2*dw+.1,.06,.09,d,2.05,g*1.375,'metal','#5a6265',.008,cut=.7)
                for e in (-1,1):       # the leaves: pushed aside, or shut
                    x=d+e*(dw/2) if not fr else d+e*(dw+dw/2-.10-.18*r.random()); z=g*(1.375 if not fr else 1.425)
                    k.box(dw-.01,2.02,.035,x,.01,z,'coat',SK if g<0 else '#8d9698',.01,cut=.6); k.box(dw*.52,.85,.04,x,1.0,z,'gloss','#14181a',.02)
            # walls for everybody: below the windows, above them, between them
            if k.lod==0:
                cuts=sorted([(a+cx,b+cx) for a,b,_,_ in open_]); q=cx-L
                for a,b in cuts+[(cx+L,cx+L)]:
                    if a-q>.02: wallbox(k,q,a,ZT+min(g*1.34,g*1.42),ZT+max(g*1.34,g*1.42),0,1.0); wallbox(k,q,a,ZT+min(g*1.34,g*1.42),ZT+max(g*1.34,g*1.42),1.9,3.2)
                    q=b
                [wallbox(k,cx+a,cx+b,ZT+min(g*1.34,g*1.42),ZT+max(g*1.34,g*1.42),2.05,3.2) for a,b,_,_ in open_]; P_=sorted([*win,*[(a,b) for a,b,_,_ in open_]]); q=-L
                for a,b in P_+[(L,L)]:
                    if a-q>.02: wallbox(k,cx+q,cx+a,ZT+min(g*1.34,g*1.42),ZT+max(g*1.34,g*1.42),1.0,1.9)
                    q=b
        # roof
        t=np.linspace(0,PI,15); prof=[(-HW_*math.cos(a),2.75+.52*math.sin(a)**.8) for a in t]; surf(k,np.stack([np.stack([np.full(15,x),[p[1] for p in prof],[p[0] for p in prof]],1) for x in np.linspace(-L,L,18)]),'coat','#7d8587',(0,2.2,0)); [k.box(2.2,.22,1.3,x,3.24,0,'metal','#6a7072',.03,cut=.7) for x in (-5,5)]
        # ends with a way through
        for e in (-1,1):
            last=abs(cx+e*L)>25; H=[] if last else [(-.48,.48,0,2.0)]
            for x,ry in ((e*L,e*PI/2),(e*(L-.05),-e*PI/2)): k.wall(2*HW_,2.75,x,0,0,'coat' if x==e*L else 'plain',SK if x==e*L else '#a8aca2',H,step=.5,ry=ry)
            if last: k.quad((e*(L+.004),1.1,-1.1),(e*(L+.004),1.1,1.1),(e*(L+.004),2.2,1.1),(e*(L+.004),2.2,-1.1),'gloss','#0f1214',n=(e,0,0)); [k.turn([(.12,0),(.12,.03),(.09,.05)],e*L,.65,s*.95,'glow',REDL if e<0 else '#e8efff',14,rz=-e*PI/2) for s in (-1,1)]; lamp(k,e*(L+.5),.65,0,5,.2,REDL if e<0 else COLD); wallbox(k,cx+e*L-.05,cx+e*L+.05,ZT-1.4,ZT+1.4,0,3.2)
            else: [wallbox(k,cx+e*L-.05,cx+e*L+.05,ZT+min(s*.48,s*1.4),ZT+max(s*.48,s*1.4),0,3.2) for s in (-1,1)]; [k.box(.05,2.0,.06,e*(L-.06),0,s*.50,'metal','#5a6265',.008) for s in (-1,1)]
        # seats, poles, straps, lamps
        for g in (-1,1):
            for a,b in ((-5.35,-.95),(.95,5.35)):
                if g>0 and far in (a,b): continue
                w=b-a-.15; m=(a+b)/2; n=5
                block(k,w,.46,.46,m,0,g*1.11)
                for i in range(n):
                    if r.random()<.12: continue
                    x=m-w/2+(i+.5)*w/n; pad(k,w/n-.03,.08,.44,x,.38,g*1.10,.03,.012,'arcvinyl',TEAL,n=2); pad(k,w/n-.03,.46,.06,x,.50,g*1.30,.025,.012,'arcvinyl',TEAL,('z',-g),n=2)
                k.box(w,.34,.30,m,.03,g*1.16,'metal','#6d7477',.01,cut=.7)
                for e in (-1,1): k.tube([V(m+e*w/2,.45,g*.92),V(m+e*w/2,2.3,g*.92)],.017,'chrome','#cfd3d6',8)
            k.tube([V(-L+.4,2.05,g*.72),V(L-.4,2.05,g*.72)],.016,'chrome','#cfd3d6',7)
            for i in range(22):
                x=-L+.8+i*.85
                if r.random()<.75: a=r.normal()*.12; k.tube([V(x,2.05,g*.72),V(x+a*.2,1.88,g*.72+a*.1)],.008,'rubber','#1c1d1f',4,near=True); c=np.linspace(0,2*PI,9); k.tube(np.stack([x+a*.2+.05*np.cos(c),1.82+.05*np.sin(c),0*c+g*.72+a*.1],1),.008,'gloss','#d8d4c8',5,near=True,cap=False)
        for x in (-3.15,3.15): k.tube([V(x,0,0),V(x,h,0)],.018,'chrome','#cfd3d6',8)
        lit={'on':('#eaf2ff',8.5),'red':('#ff3a22',7.),'dim':('#ffb870',3.)}[light]
        for i in range(6):
            x=-L+1.6+i*3.25; on=(light=='on' and i not in (2,)) or (light=='red' and i%2==0) or (light=='dim' and i==4); k.box(1.5,.03,.18,x,h-.035,0,G if on else 'gloss',lit[0] if on else '#777a78',.0,vary=0)
            if on: lamp(k,x,h-.22,0,lit[1],.12,lit[0])
        for i in range(5): x=-L+1.5+i*3.9; k.plate(('HARBOR ST','MIND THE GAP','NIGHT LINE')[i%3],1.3,.20,x,2.12,-1.335,0)
        scatter(k,-L+.4,L-.4,-.8,.8,46,seed); suitcase(k,r.normal()*4,.3,r.random()*6,'#5a2f22',.09,True)
        if far is not None: k.box(1.5,.03,.5,far,-.01,1.62,'metal','#666c6e',.004)
def train(k):
    car(k,-20.4,'dim',6.3,41); car(k,0.,'on',0.,42); car(k,20.4,'red',6.3,43)
    for s in (-1,1):       # the bellows between the cars
        x=s*10.2; flat(k,x-.5,x+.5,-.48+ZT,.48+ZT,.01,'metal','#4a5053',step=.5)
        for g in (-1,1):
            for i in range(6): k.box(.075,2.1,.06,x-.42+i*.168,0,ZT+g*(.52+.03*(i%2)),'rubber','#1c1e20',.01,cut=.7)
            wallbox(k,x-.5,x+.5,ZT+min(g*.48,g*.62),ZT+max(g*.48,g*.62),0,2.6)
        for i in range(6): k.box(.075,.06,1.1,x-.42+i*.168,2.06+.03*(i%2),ZT,'rubber','#1c1e20',.01)
    for x in (-14.1,0.,26.7): den(k,x,ZW-.55,PI,1.3)
    if k.lod==0:      # on the ledge behind the train nobody walks away sideways
        for x in (-14.1,0.,26.7): [wallbox(k,x+e*1.3-.05,x+e*1.3+.05,ZW-1.3,ZW,0,2.2) for e in (-1,1)]
# ---------------------------------------------------------------- the rooms behind the platform
def ceiling_(k,x0,x1,z0,z1,h,col='#7d7a73',beams=3.4):
    flat(k,x0,x1,z0,z1,h,'concrete',col,False,.55); [k.box(.24,.26,z1-z0,x,h-.26,(z0+z1)/2,'concrete','#726f68',.015,cut=.8) for x in np.arange(x0+beams/2,x1,beams)]
def hall_(k):
    flat(k,-9,9,-14,-W_,0,'paving','#7f7a70',step=.45); flat(k,-2.6,2.6,-W_,0,0,'paving','#7f7a70',step=.5); ceiling_(k,-9,9,-14,-W_,HH)
    side(k,'-z',-W_,-9,9,HH,[(-2.6,2.6,2.75)],'tile',12); wallz(k,-9-W_,-9,-14.4,-W_,HH,[(-11.2,-8.8,2.4)],'tile',None,13); wallz(k,9,9+W_,-14.4,-W_,HH,[(-11.2,-8.8,2.4)],None,'tile',14); wallx(k,-14.4,-14,-9,9,HH,[(-2.6,2.6,2.6)],'tile',None,15)
    # the way out: a torn shutter and stairs full of rubble
    [k.box(2.05,.075,.03,1.62,1.35+i*.08,-14.05,'metal','#7d8688',.01,cut=.8,rx=.2*(i%2-.5)) for i in range(16)]; [k.box(1.6,.075,.03,-1.75+.1*r_,.0+i*.0+2.0+i*.08,-14.05,'metal','#7d8688',.01,cut=.8) for i,r_ in enumerate((0,1,0,1,0,1,0,1))]; wallbox(k,.6,2.6,-14.2,-14,1.35,2.6)
    k.box(.10,2.6,.14,-2.62,0,-14.02,'metal','#50585a',.01); k.box(.10,2.6,.14,2.62,0,-14.02,'metal','#50585a',.01); flat(k,-2.6,2.6,-18.6,-14.4,0,'concrete','#4a4844',step=.7); [k.box(5.2,.17,.32,0,i*.17,-16.2-i*.32,'concrete','#6c685f',.01,cut=.9) for i in range(8)]; rubble(k,.6,-17.2,2.3,1.5,2.4,70,51,False)
    for x,ry in ((-2.6,PI/2),(2.6,-PI/2)): k.wall(4.2,4.,x,0,-16.5,'arctile','#4d4a42',ry=ry)
    k.wall(5.2,4.,0,0,-18.6,'concrete','#1d1c1b'); flat(k,-2.6,2.6,-18.6,-14.4,4.,'concrete','#2a2927',False,.8); [wallbox(k,a,b,-18.6,-14.4,0,3) for a,b in ((-2.9,-2.6),(2.6,2.9))]; wallbox(k,-2.6,2.6,-16.4,-16.2,0,3); den(k,-.9,-15.4,0,2.8)
    # the row of turnstiles
    for i,x in enumerate((-6.9,-5.5,-4.1,-2.7,2.7,4.1,5.5,6.9)): turnstile(k,x,-4.6,0,i%3!=1)
    [k.box(.05,1.0,.05,x,0,-4.6,'metal','#7d8688',.006) for x in (-8.6,8.6)]; [k.box(1.5,.05,.05,x,.95,-4.6,'metal','#7d8688',.006) for x in (-7.8,7.8)]; block(k,1.7,.1,1.,-7.9,0,-4.6); block(k,1.7,.1,1.,7.9,0,-4.6)
    ticketer(k,-8.6,-7.0,PI/2); ticketer(k,-8.6,-6.0,PI/2,False); ticketer(k,-8.6,-12.4,PI/2); vending(k,8.55,-6.4,-PI/2,'#7a1f24',True,'#ffb36a')
    # the booth
    with k.at(6.6,0,-12.7): solid_(k,2.6,1.9,2.5,0,0,0); k.box(2.6,1.0,1.9,0,0,0,'wood','#5a3d28',.02,cut=.6); k.box(2.7,.06,2.0,0,1.0,0,'wood','#7a5636',.015,cut=.6); [k.box(.07,1.25,.07,a*1.25,1.05,b*.90,'metal','#50585a',.008) for a in (-1,0,1) for b in (-1,1)]; k.box(2.7,.22,2.0,0,2.3,0,'wood','#5a3d28',.02,cut=.6); [k.quad((-1.25,1.06,b*.9),(1.25,1.06,b*.9),(1.25,2.3,b*.9),(-1.25,2.3,b*.9),'glass') for b in (-1,1)]; k.plate('INFORMATION',2.2,.19,0,2.41,1.005,mat='signlit'); lamp(k,0,2.0,0,7,.1,WARM); lamp(k,0,2.2,1.5,4,.1,WARM); monitor(k,-.5,1.06,.1,0)
    for x,z,on in ((-4.6,-2.4,True),(4.6,-2.4,False),(-4.6,-9.6,False),(4.6,-9.6,True),(0,-6.6,True)): lampbox(k,x,HH-.02,z,1.6,on,13,WARM if x<=0 else COLD)
    hanging(k,0,2.95,-7.4,'WAY OUT',2.0,0,True); hanging(k,0,2.95,-1.6,'PLATFORM 1',2.0,0,True); cage(k,3.1,2.9,-14.0,0); aidbox(k,-5.8,1.45,-14.0,0); ammobox(k,-3.6,-13.5,0); rubble(k,7.8,-1.6,1.1,1.0,.9,36,52)
    barrier(k,-3.4,-8.4,.5,2.,stripe=True); barrier(k,3.0,-9.0,-.4,2.); crate(k,1.5,-12.9,.8); crate(k,2.35,-13.1,.7,ry=.2); crate(k,1.7,-12.9,.55,y=.8,ry=.3,solid=False); bin_(k,8.4,-8.0); suitcase(k,-1.9,-11.6,.6); suitcase(k,.9,-3.2,2.2,'#2f4358',.09,True); poster(k,-6.0,1.35,-W_,PI,'NIGHT LINE',1.05,1.45,'#2a2a54'); poster(k,6.0,1.35,-W_,PI,'VISIT THE LAKE',1.05,1.45,'#2f6a6d')
    scatter(k,-8.6,8.6,-13.6,-.8,170,53); [puddle(k,x,z,a,b,i+9) for i,(x,z,a,b) in enumerate(((-6.5,-10.4,1.2,.8),(5.2,-6.2,1.0,.6)))]; pipes(k,(-9,HH-.40,-13.8),(9,HH-.40,-13.8),(.05,.04)); mark('flicker',0,-6.6,y=HH-.1)
def passage(k,x0,x1,seed):
    flat(k,x0,x1,-11.2,-8.8,0,'concrete','#6f6b63',step=.5); flat(k,x0,x1,-11.2,-8.8,2.6,'concrete','#5f5c56',False,.6); side(k,'+z',-11.2,x0,x1,2.6,(),'paint',seed); side(k,'-z',-8.8,x0,x1,2.6,(),'paint',seed+1); wallbox(k,x0,x1,-11.6,-11.2,0,2.6); wallbox(k,x0,x1,-8.8,-8.4,0,2.6); pipes(k,(x0,2.35,-11.05),(x1,2.35,-11.05),(.05,.035),each=1.4)
def west(k):
    x0,x1,z0,z1=-32,-12,-14,-W_; flat(k,x0,x1,z0,z1,0,'concrete','#7d786e',step=.5); ceiling_(k,x0,x1,z0,z1,HW); side(k,'-z',-W_,x0,x1,HW,[(-22.9,-21.1,2.3)],'paint',61); wallz(k,x0-W_,x0,z0-W_,z1,HW,(),'brick',None,62); wallz(k,x1,x1+W_,z0-W_,z1,HW,[(-11.2,-8.8,2.4)],None,'paint',63); wallx(k,z0-W_,z0,x0,x1,HW,[(-28.2,-26.0,2.2)],'brick',None,64); flat(k,-22.9,-21.1,-W_,0,0,'concrete','#7d786e',step=.5); passage(k,x1+W_,-9-W_,65)
    niche(k,-28.2,-26.0,-16.8,-14.4,2.2,'+z'); den(k,-27.1,-15.8,0); rubble(k,-25.3,-13.3,.8,.6,.55,26,66); [k.box(.24,.11,.12,-28.2+.12*r_,.1+i*.13,-13.95,'brick','#8a6a58',.01,ry=.2*r_) for i,r_ in enumerate((0,1,.4,1.2,.2,.9,.5,1.1,.1,.8,.6,1.3,.3,1,0,.7))]
    generator(k,-29.6,-2.3,0); worklight(k,-20.0,-11.8,.5,1.7,40); worklight(k,-28.6,-6.4,2.2,1.6,26)
    for x,z,ry,s in ((-31.6,-6.0,PI/2,1),(-31.6,-8.4,PI/2,2),(-16.0,-13.6,0,3),(-18.4,-13.6,0,4),(-23.4,-6.8,0,5),(-23.4,-7.4,PI,6)): rack(k,x,z,ry,2.2,2.2,.5,s)
    lockers(k,-14.0,-.75,PI,5); lockers(k,-16.6,-.75,PI,4,name='S.05'); table_(k,-19.6,-1.0,0,2.2,.8,.88); [k.turn([(.05,0),(.055,.16),(.02,.2)],-20.2+i*.3,.88,-1.1,'coat',c,10) for i,c in enumerate(('#a03a26','#c9a63a','#4d6d80'))]; jerry(k,-18.9,.88,-1.0,.3); bottles(k,-12.7,-4.4,-PI/2,4); bottles(k,-31.5,-11.2,PI/2,3)
    crate(k,-26.6,-10.4,1.,.9); crate(k,-25.6,-10.2,.85,ry=.2); crate(k,-26.4,-10.4,.7,y=.9,ry=.25,solid=False); crate(k,-16.4,-6.0,1.,.9,ry=.1); crate(k,-16.2,-7.1,.8); drum(k,-19.4,-5.2); drum(k,-18.8,-5.5,'#2f5a70'); drum(k,-19.2,-5.8,'#6a7a3a'); drum(k,-29.4,-12.9,'#2f5a70'); [jerry(k,-13.6+i*.4,0,-13.4,.2*i,c) for i,c in enumerate(('#8a2f22','#4a5a34','#8a2f22'))]; ammobox(k,-24.6,-.95,PI); aidbox(k,-12.0,1.45,-7.2,-PI/2); aidbox(k,-32.,1.45,-4.6,PI/2)
    for x,z,on in ((-28,-4,False),(-22,-3.4,True),(-15.,-9.,True),(-22,-11.4,False)): lampbox(k,x,HW-.35,z,1.6,on,12,WARM,drop=.33)
    cage(k,-27.1,2.6,-14.,0); cage(k,-11.6+.0,2.32,-8.82,PI,'#ff7a18',5)
    with k.at(-24.7,2.0,-14.0,0): k.plate('DANGER',1.0,.24,0,0,.012)
    with k.at(-20.2,1.9,-W_,PI): k.plate('WORKSHOP',1.2,.24,0,.25,.012)
    pipes(k,(x0,HW-.55,z0+.15),(x1,HW-.55,z0+.15),(.09,.06,.05),way=(0,0,1)); pipes(k,(x0+.2,HW-.75,z0),(x0+.2,HW-.75,z1),(.07,.05),way=(1,0,0)); cable(k,(-29,1.3,-2.6),(-20.2,.05,-11.6),-.0,.014); scatter(k,x0+.4,x1-.4,z0+.4,z1-.4,190,67); [puddle(k,x,z,a,b,i+20) for i,(x,z,a,b) in enumerate(((-28.5,-4.0,1.2,.8),(-15.5,-3.0,1.0,.6),(-20.6,-8.8,1.4,.7)))]; mark('flicker',-15,-9,y=HW-.45)
def east(k):
    # control room: 12..22, -14..-7.2; the pump room is round it
    flat(k,12,22,-14,-7.2,0,'arcvinyl','#8d9488',step=.5); ceiling_(k,12,22,-14,-7.2,3.0); wallz(k,12-W_,12,-14.4,-W_,3.6,[(-11.2,-8.8,2.4)],'paint',None,71); wallx(k,-14.4,-14,12,32,3.6,[(27,29.2,2.3)],'white',None,72); wallx(k,-7.2,-6.8,12,22,3.6,[(16.8,18.2,2.2)],'white','paint',73); wallz(k,22,22.4,-14,-6.8,3.6,[(-12.4,-11.0,2.2)],'white','paint',74); passage(k,9+W_,12-W_,75)
    flat(k,12,32,-6.8,-W_,0,'concrete','#5f6462',step=.5); flat(k,22.4,32,-14,-6.8,0,'concrete','#5f6462',step=.5); ceiling_(k,12,32,-6.8,-W_,3.6); ceiling_(k,22.4,32,-14,-6.8,3.6); side(k,'-z',-W_,12,32,3.6,[(21.1,22.9,2.3)],'white',76); wallz(k,32,32+W_,-14.4,-W_,3.6,(),None,'white',77); flat(k,21.1,22.9,-W_,0,0,'concrete','#5f6462',step=.5); [flat(k,a,b,c,d,0,'concrete','#5f6462',step=.5) for a,b,c,d in ((16.8,18.2,-7.2,-6.8),(22,22.4,-12.4,-11.0),(12-W_,12,-11.2,-8.8))]
    niche(k,27,29.2,-16.8,-14.4,2.3,'+z'); den(k,28.1,-15.8,0); [k.box(1.05,2.2,.06,q,0,z,'coat','#7a2a22',.012,ry=a,cut=.7) for q,z,a in ((29.55,-13.6,-1.1),)]; cage(k,28.1,2.75,-14.,0,REDL,9)
    with k.at(25.8,1.9,-14.0,0): k.plate('DANGER',1.2,.26,0,0,.012)
    # the desk with the radio sets
    table_(k,15.2,-13.4,0,3.6,.85,.78); radio(k,14.0,.78,-13.5); radio(k,14.6,.78,-13.5,.05,'#5a5548','#ffb040'); radio(k,14.3,1.02,-13.5,0,'#4d5548'); monitor(k,15.5,.78,-13.45,0,'#69d8ff'); monitor(k,16.2,.78,-13.45,-.1,'#6dffa8'); lamp(k,15.8,1.1,-12.9,7,.2,'#7fe4ea'); lamp(k,14.2,1.0,-13.0,2.6,.1,GREENL); [k.box(.21,.01,.29,14.9+i*.12,.78+.008*i,-13.1,'paint','#cfcabb',.0,ry=.3*i) for i in range(4)]; k.turn([(.035,0),(.04,.09),(.036,.09),(.032,.01),(0,.01)],16.7,.78,-13.15,'gloss','#b8433a',12,cap=False)
    chair(k,15.6,-12.4,PI+.3); chair(k,14.1,-12.2,2.2); chair(k,18.9,-9.0,1.,True); table_(k,20.9,-9.2,PI/2,2.2,.8,.78); radio(k,20.9,.78,-8.6,-PI/2); monitor(k,21.0,.78,-9.4,-PI/2,'#ffb040'); lockers(k,13.5,-7.55,PI,4,name='S.12'); aidbox(k,20.4,1.45,-14.0,0); ammobox(k,12.5,-12.6,PI/2)
    k.box(3.0,1.7,.05,18.3,1.0,-13.97,'wood','#4a3a2a',.01,cut=.7); k.quad((16.9,1.08,-13.94),(19.7,1.08,-13.94),(19.7,2.62,-13.94),(16.9,2.62,-13.94),'paint','#c4bfae'); [k.tube([V(17.0,1.3+.3*i,-13.93),V(18.0,1.35+.28*i,-13.93),V(18.6,1.2+.33*i,-13.93),V(19.6,1.5+.22*i,-13.93)],.014,'gloss',c,5) for i,c in enumerate(('#b3232a','#1f5a5c','#c79a1e','#2f4a8a'))]; k.plate('LINES',.8,.13,18.3,2.55,-13.93)
    lampbox(k,17,2.98,-10.4,1.6,True,11,COLD); lampbox(k,20.4,2.98,-12.2,1.5,False,0)
    # pumps, tank, wet floor
    for x,z,ry in ((29.8,-4.0,0),(29.8,-7.2,0)):
        with k.at(x,0,z,ry): solid_(k,2.4,1.3,1.3,0,0,0); k.box(2.5,.22,1.4,0,0,0,'concrete','#8a867c',.02,cut=.6); k.turn([(.10,-.05),(.42,0),(.46,.10),(.46,.42),(.42,.52),(.14,.56)],-.55,.78,-.26,'coat','#2f5f7a',26,rx=PI/2); k.turn([(.27,0),(.29,.03),(.29,.85),(.27,.88),(.10,.92)],.12,.70,0,'coat','#2f5f7a',20,rz=-PI/2); k.tube([V(-.55,1.24,0),V(-.55,2.3,0),V(-.55,2.6,.2),V(-.55,2.75,.6),V(-.55,2.75,1.5)],.11,'rust',RUST,14); [k.turn([(.17,0),(.17,.05)],-.55,y,0,'metal','#666666',16) for y in (1.3,2.1)]; k.turn([(.10,0),(.10,.02),(0,.025)],-.55,.80,.30,'gloss','#e8e4d8',16,rx=PI/2)
    k.turn([(.0,.10),(1.05,.10),(1.10,.16),(1.10,2.5),(1.0,2.75),(.4,2.95),(0,3.0)],14.4,0,-3.4,'coat','#6d8078',34); solid_(k,1.9,1.9,3.,14.4,0,-3.4); [k.turn([(1.115,y),(1.13,y+.02),(1.13,y+.08),(1.115,y+.10)],14.4,0,-3.4,'metal','#555b5a',34,cap=False) for y in (.5,1.4,2.2)]; pipes(k,(12.,3.05,-.62),(32,3.05,-.62),(.10,.07,.05),way=(0,0,-1)); pipes(k,(31.8,2.8,-14),(31.8,2.8,-.4),(.09,.06),way=(-1,0,0)); [k.tube([V(x,.0,-1.),V(x,3.05,-1.)],.07,'coat','#4f646c',12) for x in (17.2,25.4)]; [c_ for c_ in (block(k,.3,.3,3,17.2,0,-1.),block(k,.3,.3,3,25.4,0,-1.))]
    with k.at(25.4,1.25,-1.16,PI): k.tube([V(.16*math.cos(a),.16*math.sin(a),.05) for a in np.linspace(0,2*PI,19)],.016,'coat','#a53a2c',7)
    [puddle(k,x,z,a,b,i+30) for i,(x,z,a,b) in enumerate(((19.4,-3.4,2.4,1.3),(25.6,-5.0,2.0,1.6),(26.2,-10.6,1.9,1.5),(22.6,-1.8,1.4,.8)))]; crate(k,24.0,-13.2,.9); crate(k,24.9,-13.3,.75,ry=.2); crate(k,31.2,-11.2,1.,.9); drum(k,31.3,-9.8,'#6a7a3a'); barrier(k,19.6,-5.0,.2,2.,stripe=True); barrier(k,25.0,-8.0,1.4,2.); jerry(k,23.2,0,-13.4,.4,'#8a2f22'); aidbox(k,32.,1.45,-1.9,-PI/2); sandbags(k,28.,-10.2,.1,4,3)
    for x,z,on,c in ((18.0,-3.6,True,COLD),(28.0,-3.0,False,COLD),(27.4,-9.8,False,COLD)): lampbox(k,x,3.3,z,1.6,on,10,c,drop=.28)
    cage(k,24.2,2.7,-W_,PI,GREENL,13); cage(k,22.42,2.6,-9.4,PI/2,GREENL,9); lamp(k,27,1.6,-6.2,3,.3,GREENL)
    with k.at(20.0,1.9,-W_,PI): k.plate('PUMP ROOM',1.2,.24,0,.25,.012)
    with k.at(19.4,1.9,-6.8,0): k.plate('CONTROL ROOM',1.4,.24,0,.1,.012)
    scatter(k,12.4,21.6,-6.4,-.8,60,78); scatter(k,22.8,31.6,-13.6,-.8,90,79); scatter(k,12.4,21.6,-13.6,-7.6,80,80); [dangling(k,x,3.55,z,.9,i+60) for i,(x,z) in enumerate(((20.6,-12.6),(26.4,-2.6),(30.6,-12.2)))]; mark('spark',26.4,-2.6,y=2.7); mark('drip',25.6,-5.0,y=3.5); mark('drip',19.4,-3.4,y=3.5)
def everything(k): platform(k); train(k); hall_(k); west(k); east(k)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); LODS=(0,)
    home('station',everything,lods=LODS,seed=5,floor=False,reach=1.6,soft=(.32,.030)); J=homekit.JOBS
    for x,z,n in ((-25,5.,'WEST PLATFORM'),(-1,5.6,'MIDDLE PLATFORM'),(25,5.,'EAST PLATFORM'),(0,-8.6,'TICKET HALL'),(-21.5,-9.8,'WORKSHOP'),(17,-10.8,'CONTROL ROOM'),(25.5,-6.4,'PUMP ROOM')): mark('zone',x,z,title=n)
    for n,o,*_ in J: [say(n,l,'triangles',sum(len(v[2]) for v in p.values()),'corners',sum(len(v[0]) for v in p.values()),{m:len(v[2]) for m,v in p.items()}) for l,p,_h in o]
    say('lamps',len(LAMPS),'blocks',len(BLOCKS),'places',{a:len(b) for a,b in SPOTS.items()}); L_=[[round(float(v),3) for v in l] for l in LAMPS]; json.dump(dict(blocks=BLOCKS,spots=SPOTS,lamps=L_),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'station.json'),'w'))
    if os.environ.get('DRY'): sys.exit()
    finish(); write(A[0],more={'plan':dict(blocks=BLOCKS,spots=SPOTS,lamps=L_,hole=HOLE_)})
