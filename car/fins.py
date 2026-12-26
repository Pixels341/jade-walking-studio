import sys
"""Red open two-seater of the fifties: hooded round lamps, wide mesh grille, heavy chrome bumpers, tail fins, white-wall tyres.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.295; R=.340; YF,YR=-AX,AX
H=V(.355,.200,.430); WC=V(.355,-.065,.812); WT=math.radians(24)
wide=pch([-2.05,-1.7,-1.3,-.7,0,.6,1.3,1.8,2.2],[.830,.868,.886,.882,.876,.884,.892,.884,.862])
crest_z=pch([-2.10,-1.9,-1.6,-1.3,-.7,0,.40,.8,1.2,1.7,2.2],[.800,.842,.876,.892,.900,.898,.906,.930,.960,1.004,1.052])
mid_z=pch([-2.10,-1.9,-1.6,-1.3,-.9,-.6,0,.6,1.2,1.7,2.0,2.2],[.735,.790,.848,.888,.924,.942,.930,.912,.908,.876,.842,.806])
sill=pch([-2.1,-1.1,-.9,.9,1.1,2.2],[.300,.245,.225,.225,.250,.340])
fin=lambda y:smooth((np.asarray(y,float)-.25)/.60)
crest_x=lambda y:wide(y)-pch([-2.1,-1.5,-.6,.2,.5,.9,1.4,2.2],[.140,.135,.115,.105,.085,.032,.012,-.012])(y)
def top(x,y): c=crest_z(y)-.055*fin(y)-.10*smooth((np.asarray(y,float)-1.1)/1.1); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return m+(c-m)*t**2.6
F6=(.89,.73,.54,.32,.13,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); k=float(fin(y)); P=[V(a,y,b) for a,b in ((w-.085,zb),(w-.035,zb+.030),(w-.012,.410),(w,.540),(w-.002,.665),(w-.012,zc-.130),(lerp(w-.040,xc+.004,k),zc-lerp(.040,.055,k)),(xc,zc))]
    for i,f in enumerate(F6):
        x0=xc*f; p=V(x0,y,float(top(x0,y))); x1=(xc-.026,xc-.135,.52,.31,.13,0)[i]; q_=V(x1,y,zc-.020 if i==0 else float(top(x1,y))); P.append(lerp(p,q_,k))
    return P
FZ=[.310,.370,.440,.520,.600,.670,.725,.768]; FY=[-1.950,-2.000,-2.035,-2.060,-2.076,-2.076,-2.056,-1.995]
RZ=[.350,.410,.500,.590,.680,.740,.785,.812]; RY=[2.050,2.110,2.150,2.172,2.180,2.176,2.160,2.110]
def end_col(x,front):
    z,yc=(FZ,FY) if front else (RZ,RY); g=smooth((x-.38)/.30); P=[V(x*(1 if i<6 else 1-.006*(i-5)),yc[i]+(-.030*g*smooth((z[i]-.45)/.2)+.040*g*(1-smooth((z[i]-.42)/.15)) if front else .045*(x/.68)**2.5),z[i]+(.012*g if front and i>5 else 0)) for i in range(8)]
    ys=({0:-1.62,.27:-1.61,.49:-1.58,.68:-1.54} if front else {0:1.72,.27:1.72,.49:1.73,.68:1.78})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.770,.812,.838,.846,.846,.838,.812,.762]; ys=[-1.780,-1.850,-1.890,-1.930,-1.960,-1.975,-1.970,-1.930]; z=[.300,.370,.440,.520,.600,.680,.755,.818]; sp=-1.40
    else: xs=[.770,.820,.846,.856,.860,.864,.870,.874]; ys=[1.880,1.960,2.010,2.050,2.090,2.130,2.190,2.235]; z=[.345,.410,.500,.590,.690,.800,.930,1.040]; sp=1.62
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]
    if front:
        z0=E[2]-float(top(E[0],E[1]))
        for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    else: P+=[V(.846,2.215,1.010),V(.735,2.110,.838),V(.56,2.000,float(top(.56,2.0))),V(.33,1.90,float(top(.33,1.9))),V(.13,1.80,float(top(.13,1.8))),V(0,1.74,float(top(0,1.74)))]
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.27,.49,.68)]+[corner_col(True)]+[side_col(y) for y in (-1.66,-1.30,-.95,-.55,-.15,.22,.52,.82,1.12,1.42,1.74)]+[corner_col(False)]+[end_col(x,False) for x in (.68,.49,.27,0)]
    return net(cols)
LX,LZ,LR=.686,.722,.086                                     # head lamps
def push(A):
    x,y,z=A.T; s=smooth((x-.60)/.10); o=np.zeros(len(A)); r=np.hypot(y-YF,z-R); a=smooth((z-.26)/.10); o+=a*.012*(1-smooth((r-.385)/.06)); r=np.hypot(y-YR,z-R); o+=a*(.016*np.exp(-((r-.43)/.10)**2)+.010*(1-smooth((r-.38)/.03)))
    x=x+o*s; ax=np.abs(x)
    # valleys beside the bonnet, hump with an air scoop, hoods over the lamps
    f=smooth((y+2.0)/.35)*(1-smooth((y+.72)/.14)); up=smooth((z-.66)/.06); z=z+up*f*(-.017*np.exp(-((ax-.575)/.060)**2)+.006*np.exp(-((ax-.45)/.07)**2)); g=smooth((y+1.205)/.045)*(1-smooth((y+.70)/.10)); z=z+up*g*.047*(1-smooth((ax-.135)/.085))
    d=np.hypot(ax-LX,z-LZ); fr=(1-smooth((y+1.78)/.12)); y=y-fr*.058*(1-smooth((d-.105)/.055))*(1+.45*np.clip((z-LZ)/.10,-1,1)); return np.stack([x,y,z],1)
DO=Outline(np.concatenate([[(-.590,1.05)],crom([(-.592,.94),(-.604,.80),(-.606,.62),(-.594,.43),(-.560,.318)],6),crom([(-.48,.300),(0,.297),(.380,.302),(.468,.345),(.500,.460),(.510,.64),(.504,.80),(.494,.94)],6),[(.490,1.05)]])); HINGE=V(.842,-.602,0); GAP=.0026
CK=crom([(0,-.560),(.30,-.548),(.54,-.505),(.690,-.420),(.742,-.29),(.752,0),(.750,.34),(.738,.56),(.690,.655),(.52,.690),(.28,.698),(0,.700)],6)
GRL=bend([(-.02,.634),(.42,.622),(.560,.592),(.628,.530),(.604,.462),(.560,.446),(-.02,.446)],.05)
def body():
    m,S=shell(); L={'rows':S[:4].copy()}; m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    arch(m,YF,R,.388,.010); arch(m,YR,R,.372,.010); front=lambda c:c[:,1]<-1.80; rear=lambda c:c[:,1]>1.85; side=lambda c:c[:,0]>.60; inw=V(0,1,0)
    # ---- lamp wells and grille mouth
    lw=Outline([(LX+LR*1.14*math.cos(a),LZ+LR*1.14*math.sin(a)) for a in np.arange(56)/56*2*math.pi],(0,2)); lc=lambda c:front(c)&(np.hypot(c[:,0]-LX,c[:,2]-LZ)<LR+.06); i=cut(m,lw,lc); e=[(np.array(m.P[a]),np.array(m.P[b])) for a,b in m.boundary(i)]; m.drop(i); L['lampy']=max(p[1] for p,_ in e)
    for a,b in e: k=lambda p:V(LX+(p[0]-LX)*.985,L['lampy']+.012,LZ+(p[2]-LZ)*.985); f=[a,b,k(b),k(a)]; n=np.cross(b-a,k(a)-a); c_=(a+b)/2; m.add(f if n@V(LX-c_[0],0,LZ-c_[2])>0 else f[::-1],[[0,1,2,3]],'paint')
    g=L['grl']=Outline(GRL,(0,2)); gc=lambda c:front(c)&(c[:,2]>.40)&(c[:,2]<.68)&(c[:,0]<.70); pocket(m,g,gc,inw,.075,'gloss','shut',.010)
    # ---- shut lines
    bn=Curve(crom([(0,-2.010),(.26,-2.002),(.44,-1.970),(.530,-1.900),(.560,-1.76),(.568,-1.4),(.572,-1.0),(.574,-.60)],6)); groove(m,bn,lambda c:(c[:,2]>.70)&(c[:,1]<-.62)&(c[:,0]<.62),d=(0,0,1)); lid=Curve(crom([(0,.990),(.40,.990),(.540,1.000),(.580,1.040),(.590,1.30),(.580,1.80),(.555,2.10),(.545,2.17)],6)); groove(m,lid,lambda c:(c[:,2]>.70)&(c[:,1]>.93)&(c[:,1]<2.15)&(c[:,0]<.66),d=(0,0,1)); bt=Curve([(.545,.795),(.540,.60),(.520,.535),(.48,.520),(0,.520)],(0,2)); groove(m,bt,lambda c:rear(c)&(c[:,2]>.47)&(c[:,2]<.79)&(c[:,0]<.60),d=(0,1,0))
    # ---- cockpit with a bright edge, doors
    ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.80)&(c[:,1]>-.75)&(c[:,1]<.85)); hole,rest=m.split(ck,s); m.drop(hole); band,_=m.split(lambda P:ck(P)-.012,rest); m.recess(band,lambda P:P+V(0,0,.004),'chrome','chrome')
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-.8)&(c[:,1]<.7)&(c[:,2]>.22)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); L['door']=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    ff=Outline(bend([(-.800,.62),(-.755,.62),(-.755,.420),(-.845,.420),(-.845,.62),(-.800,.62)],.012)[:-1]); groove(m,ff,lambda c:side(c)&(c[:,1]>-.9)&(c[:,1]<-.70)&(c[:,2]>.38)&(c[:,2]<.67),.004,.006); return m,{},L
def steelwheel(hw,r0=.205):
    """painted steel wheel, chrome cap with a ring, broad white wall"""
    q=Mesh(); tread(q,R,hw,r0,40); whitewall(q,R,hw,r0,r0+.024,r0+.080); g='rimred'; q.merge(revolve([(r0-.002,hw-.014),(r0+.006,hw-.002),(r0+.002,hw+.004),(r0-.006,hw-.001),(r0-.012,hw-.016),(r0-.020,hw-.034),(r0-.034,hw-.036),(r0-.044,hw-.028),(.120,hw-.022),(.100,hw-.030)],72,g)); q.merge(revolve([(r0-.030,hw-.05),(r0-.034,-hw+.02)],60,g))
    q.merge(revolve([(.0005,hw+.014),(.020,hw+.013),(.036,hw+.006),(.042,hw-.001),(.060,hw-.004),(.072,hw-.002),(.082,hw-.004),(.092,hw-.001),(.104,hw-.003),(.112,hw-.012),(.113,hw-.034)],64,'chrome')); q.merge(revolve([(.0005,hw+.0150),(.013,hw+.0142),(.0145,hw+.0125)],28,'gloss')); [q.merge(box((0,0,0),(.003,.0055,.012),'gloss',.001,1).moved(lambda A,t=t:(A+V(hw-.0022,0,.077))@rx(t).T)) for t in np.arange(28)/28*2*math.pi]
    brake(q,hw,r0,.120); return q
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); sd=lambda y,z,o=0:K.side(y,z,o); from controls import wiper; import cabin as C_
    # ---- lamps, mesh grille with a chrome brow
    sealed(q,(LX,L['lampy']+.006,LZ),LR,ribs=13); g=L['grl']; 
    for z in np.arange(.458,.632,.0235):
        xs=[x for x in np.linspace(0,.63,60) if g(np.array([[x,0,z]]))[0]<-.001]
        if len(xs)>2: q.merge(tube(np.array([fr(x,z,-.030) for x in xs]),.0030,5,'steel',sq=(1.5,.9)))
    for x in np.arange(0,.62,.0275):
        zs=[z for z in np.linspace(.44,.64,40) if g(np.array([[x,0,z]]))[0]<-.001]
        if len(zs)>2: q.merge(tube(np.array([fr(x,z,-.034) for z in zs]),.0030,5,'steel',sq=(1.5,.9)))
    P=[p for p in GRL if p[0]>=0]; br=[fr(x,z,.004) for x,z in P if z>.50]; br[0][0]=0; q.merge(tube(np.array(br),np.interp(np.linspace(0,1,len(br)),[0,.6,1],[.0125,.0115,.0070]),10,'chrome',cap=False,sq=(1,1.25)))
    e=fr(0,.545,-.018); one.merge(ell(tuple(e),(.050,.006,.011),'teal',28,8,2.6)); one.merge(ell(tuple(e+V(0,.001,0)),(.060,.004,.004),'chrome',24,8,2.2)); e=K.front(0,.705,.003); n_=unit(V(0,-1,.45)); one.merge(ell(tuple(e),(.056,.005,.007),'chrome',28,8,2.2)); one.merge(ell(tuple(e),(.016,.007,.012),'teal',18,8,2.2))
    # ---- front bumper: low blade in the middle, tall ends with lamps
    P,N=around(K,.470,-1.0,far=72,n=90,stop=-1.720); X=P[:,0]; up=lambda x:smooth((x-.500)/.110)
    def blade(i,t):
        x=X[i]; k=up(x); c=lerp(-.085,.040,k); h=lerp(.040,.078,k); e=1-.55*smooth((t-.90)/.10); o=lerp(.062,.078,k)*e; h*=e; return [(o-.045,c+h),(o-.012,c+h*1.02),(o+.006,c+h*.72),(o+.012,c+h*.10),(o+.010,c-h*.45),(o-.004,c-h*.92),(o-.030,c-h*1.02),(o-.050,c-h*.80),(o-.050,c+h*.6)]
    q.merge(sweep(P,N,blade,'chrome')); hump=np.array([fr(.555,z,.080) for z in np.linspace(.40,.590,6)]); q.merge(tube(crom([hump[0]+V(0,.030,-.012),hump[1],hump[3],hump[5]+V(0,.010,.004),hump[5]+V(0,.045,.012)],5),np.interp(np.linspace(0,1,21),[0,.25,.75,1],[.018,.030,.028,.012]),14,'chrome',sq=(1,1.2)))
    Q=lambda s:(np.array([np.interp(s,X,P[:,k]) for k in range(3)]),np.array([np.interp(s,X,N[:,k]) for k in range(3)])); on=lambda x,z,o:(lambda a,n:a+n*(.0905+o)+V(0,0,z))(*Q(x)); patch(q,on,.640,.775,.012,.060,'amber',0,.004,9,6); q.merge(tube(np.array([on(x,z,.001) for x,z in dense([(.633,.006),(.782,.006),(.782,.066),(.633,.066),(.633,.006)],6)]),.0040,6,'chrome',cap=False))
    y_=P[0][1]-.082; import tag; tag.tag(one,(0,y_-.005,.405),(0,-1,0),'tag_f',.312,.012)
    # ---- air scoop insert, aerial, fender louvres and script
    zt=lambda x,y:float(K.top(x,y)[2]); G=[]; 
    for s in np.linspace(0,1,9): x=np.linspace(0,.142,14); G.append([(a,-1.206+.030*s+.030*(a/.142)**2,lerp(zt(a,-1.225)+.002,max(zt(a,-1.225)+.003,zt(min(a,.135),-1.150)-.004),s*math.sqrt(max(0,1-(a/.146)**4)))) for a in x])
    q.merge(grid(np.array(G),'shut')); [q.merge(tube(np.array(G[k])+V(0,-.005,0),.0034,6,'chrome',sq=(1.6,.8))) for k in (1,3,5,7)]; q.merge(tube(np.array([(a,-1.212+.030*(a/.150)**2+.030*0,zt(a,-1.232)+.004) for a in np.linspace(0,.150,14)]),.0052,8,'chrome')); q.merge(tube(np.array(G[-1])+V(0,-.004,.003),.0052,8,'chrome'))
    a=K.top(.700,-.80); a=a*V(-1,1,1); one.merge(revolve([(.018,-.004),(.018,.006),(.013,.016),(.009,.024),(.0005,.025)],20,'chrome','z').moved(lambda A:A+a)); one.merge(tube([a+V(0,0,.02),a+V(0,0,.30),a+V(0,0,.78)],[.0030,.0026,.0016],8,'chrome')); one.merge(ell(tuple(a+V(0,0,.782)),(.004,.004,.004),'chrome',10,6))
    for i in range(8): y0=-.800+.0205*i; q.merge(tube(np.array([sd(y0+.022*s,.728-.052*s,.005) for s in np.linspace(0,1,5)]),.0056,8,'chrome',sq=(1,.7))); 
    c=[(-.815,.735),(-.660,.735),(-.632,.670),(-.790,.670),(-.815,.735)]; q.merge(tube(np.array([sd(a_,b_,.001) for a_,b_ in dense(c,8)]),.0032,6,'chrome',cap=False)); w=sd(-.925,.690,.002); one.merge(C_.text('Jade',.050,'chrome',w,V(0,1,0),V(0,.12,1),depth=.0030)); one.merge(C_.text('Jade',.050,'chrome',w*V(-1,1,1),V(0,-1,0),V(0,-.12,1),depth=.0030)); 
    # ---- chrome lip round the rear wheel opening, sill strip
    q.merge(tube(np.array([sd(YR-.384*math.cos(t),R+.384*math.sin(t),.001) for t in np.linspace(.10,math.pi-.35,44)]),.0085,8,'chrome',sq=(.7,1.3))); 
    # ---- mirror, handle
    d.merge(ell((.915,-.440,1.000),(.062,.052,.062),'chrome',30,18,2.1)); d.merge(revolve([(.0005,0),(.050,0),(.054,-.004)],32,'mirror','y').moved(lambda A:A*V(1,-1,1)+V(.915,-.396,1.000))); d.merge(tube([(.815,-.452,.892),(.850,-.448,.922),(.888,-.444,.962)],[.016,.011,.010],10,'chrome'))
    h=np.array([sd(y,.795,.030) for y in np.linspace(.335,.455,9)]); h[0]-=V(.022,0,0); h[-1]-=V(.014,0,0); d.merge(tube(h,[.008,.0095,.0095,.009,.0085,.0085,.0085,.0095,.008],10,'chrome',sq=(1,.8))); d.merge(revolve([(.0005,.030),(.014,.030),(.016,.026),(.016,-.004)],22,'chrome').moved(lambda A:A+sd(.345,.795,0))); c=np.array([sd(.395+.075*math.cos(a_),.795+.026*math.sin(a_),.0010) for a_ in np.arange(26)/26*2*math.pi]); d.add(c,[list(range(26))],'paint')
    # ---- tail: round lamps under the fins, bumper with the exhausts in its ends, plate
    tz,tx=.645,.690; c=re(tx,tz,0); n=unit(V(.10,1,.02)); u=unit(np.cross((0,0,1),n)); v=np.cross(n,u); M=np.stack([u,v,n],1); put=lambda A:A@M.T+c; q.merge(revolve([(.108,-.05),(.108,.014),(.100,.024),(.088,.018)],52,'chrome','z').moved(put)); q.merge(revolve([(.089,.014),(.084,.026),(.066,.037),(.044,.042)],48,'ledred','z').moved(put)); q.merge(revolve([(.044,.042),(.040,.048),(.030,.050)],36,'chrome','z').moved(put)); q.merge(revolve([(.031,.049),(.018,.056),(.0005,.058)],32,'red','z').moved(put))
    P,N=around(K,.460,1.0,True,far=72,n=80,stop=1.900); X2=P[:,0]
    def blade(i,t):
        x=X2[i]; k=smooth((x-.46)/.12); c=lerp(-.050,-.010,k); h=lerp(.045,.082,k); e=1-.55*smooth((t-.92)/.08); o=lerp(.058,.082,k)*e; h*=e; return [(o-.045,c+h),(o-.012,c+h*1.02),(o+.006,c+h*.72),(o+.012,c+h*.10),(o+.010,c-h*.45),(o-.004,c-h*.92),(o-.030,c-h*1.02),(o-.050,c-h*.80),(o-.050,c+h*.6)]
    q.merge(sweep(P,N,blade,'chrome')); ce=np.array([np.interp(.690,X2,P[:,k]) for k in range(3)])+V(0,.104,-.012); q.merge(revolve([(.026,-.01),(.034,.012),(.037,.010),(.040,-.010)],30,'chrome','y').moved(lambda A:A*V(1,1,.8)+ce)); q.merge(revolve([(.0005,.0045),(.031,.0045)],30,'shut','y').moved(lambda A:A*V(1,1,.8)+ce).flip())
    for x in (.185,): q.merge(revolve([(.013,0),(.016,.014),(.010,.022),(.0005,.023)],16,'reverse','y').moved(lambda A:A+re(x+.10,.600,.004))); q.merge(revolve([(.017,-.002),(.021,.010),(.016,.016)],20,'chrome','y').moved(lambda A:A+re(x+.10,.600,.002)))
    tag.put(one,re,.600,.312,'tag_b',.006,.018,True); one.merge(ell(tuple(re(0,.735,.002)),(.050,.005,.008),'chrome',26,8,2.2))
    # ---- windscreen, wipers, inner mirror
    glass,pil,hd=screen(K,q,[(0,-.690),(.28,-.676),(.52,-.622),(.690,-.500),(.748,-.360)],[(0,-.205),(.26,-.196),(.46,-.172),(.600,-.128),(.644,-.092)],lambda x:1.300-.030*(x/.644)**2,.024,.030,'chrome',(.015,.0145)); L['pil']=pil; L['hd']=hd
    one.merge(ell((0,-.150,1.200),(.105,.012,.028),'satin',30,12,3)); one.merge(ell((0,-.1405,1.200),(.098,.0045,.0235),'mirror',28,8,3)); one.merge(tube([(0,-.158,1.215),(0,-.176,1.282)],.006,8,'chrome'))
    for a_,b_ in (((.05,-.708),(.54,-.650)),((-.45,-.676),(.0,-.712))):
        p=np.array([(lerp(a_[0],b_[0],s),lerp(a_[1],b_[1],s)-.012-.012*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[K.top(abs(x),y)[2]+.016 for x,y,_ in p]; wiper('wiper_1' if a_[0]>0 else 'wiper_2',p+V(0,0,.005),(0,.72,.69),1.50)
    q.merge(box((.30,-.1,.240),(.60,3.4,.02),'liner',.004)); q.merge(box((.64,0,.232),(.42,1.70,.02),'liner',.004)); [well(q,y,R,.394 if y<0 else .380,.52,.878) for y in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body(); O=[obj('body',m.clean(),True)]
    if part=='shell': O.append(obj('door_L',L['door'],loc=tuple(HINGE))); return O
    q,one,glass=trim(L); O+=[obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.fins(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); dd.merge(L['door']); dd.merge(L['door_parts']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.752,YF,.094),('wheel_FR',-.752,YF,.094),('wheel_RL',.752,YR,.094),('wheel_RR',-.752,YR,.094)):
        w=steelwheel(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.120,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'white':((.80,.79,.75),0,.55,0,1,0),'rimred':((.42,.006,.010),0,.28,1,1,0),'teal':((.03,.32,.30),0,.3,.5,1,0)}); scene.MATS['amber']=((.72,.62,.48),0,.22,.6,1,0); scene.MATS['paint']=((.36,.004,.010),0,.24,1,1,0)
VIEWS={}
