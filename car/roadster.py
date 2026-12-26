import sys
"""Small white open two-seater. Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit import *
AX=1.26; R=.318; YF,YR=-AX,AX
H=V(.345,.375,.375); WC=V(.345,.105,.765); WT=math.radians(22)
crest_z=pch([-2.06,-1.95,-1.8,-1.55,-1.26,-1.0,-.7,-.4,0,.4,.8,1.1,1.35,1.7,1.95,2.08],[.560,.628,.690,.768,.822,.838,.842,.843,.848,.862,.888,.914,.926,.922,.905,.890])
mid_z=pch([-2.06,-1.95,-1.8,-1.5,-1.2,-.9,-.52,-.3,.4,.9,1.3,1.7,2.05],[.585,.660,.715,.788,.836,.870,.896,.905,.905,.930,.948,.942,.922])
wide=pch([-1.95,-1.75,-1.5,-1.26,-1.0,-.7,-.3,.2,.6,.9,1.26,1.6,1.85,2.0],[.805,.845,.866,.874,.862,.846,.838,.840,.850,.868,.882,.868,.840,.80])
sill=pch([-2.0,-1.2,-1.0,1.0,1.2,2.0],[.165,.150,.140,.140,.155,.20])
crest_x=lambda y:wide(y)-pch([-2.0,-1.5,-.8,.6,1.2,2.0],[.130,.135,.120,.110,.125,.115])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return c+(m-c)*(1-t**2.6)
F6=(.88,.72,.52,.30,.12,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.070,zb),(w-.020,zb+.035),(w-.004,.330),(w,.470),(w-.002,.600),(w-.018,zc-.120),(w-.052,zc-.038),(xc+.006,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.160,.235,.340,.435,.500,.548,.590,.628]; FY=[-2.000,-2.034,-2.038,-2.046,-2.042,-2.018,-1.975,-1.910]; FB=[.17,.17,.18,.19,.20,.205,.205,.205]
RZ=[.215,.300,.410,.530,.660,.770,.850,.912]; RY=[1.930,2.005,2.030,2.036,2.026,2.016,2.012,1.985]; RB=[.13,.13,.12,.12,.115,.11,.11,.11]
def end_col(x,front):
    z,yc,bow=(FZ,FY,FB) if front else (RZ,RY,RB); k=abs(x)/.72; s=1 if front else -1; P=[V(x*(1 if i<5 else 1-.012*(i-4)),yc[i]+s*bow[i]*k**2.2,z[i]+(.010*k**2 if i>4 and front else 0)) for i in range(8)]
    ys=({0:-1.62,.27:-1.60,.52:-1.54,.72:-1.45} if front else {0:1.62,.27:1.60,.52:1.56,.72:1.50})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.800,.832,.842,.842,.838,.826,.806,.770]; ys=[-1.715,-1.745,-1.745,-1.745,-1.735,-1.715,-1.690,-1.650]; z=[.160,.235,.340,.440,.520,.590,.650,.708]; sp=-1.34
    else: xs=[.765,.812,.832,.838,.832,.816,.795,.750]; ys=[1.76,1.815,1.835,1.835,1.83,1.82,1.81,1.79]; z=[.215,.300,.410,.530,.660,.770,.852,.908]; sp=1.42
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.27,.52,.72)]+[corner_col(True)]+[side_col(y) for y in (-1.50,-1.26,-1.00,-.70,-.35,0,.35,.68,.98,1.26,1.50)]+[corner_col(False)]+[end_col(x,False) for x in (.72,.52,.27,0)]
    return net(cols)
def push(A):
    x,y,z=A.T; s=smooth((x-.62)/.08); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.20)/.10); o+=a*(.016*(1-smooth((r-.362)/.070))+.008*np.exp(-((r-.44)/.08)**2))
    f=smooth((y+.95)/.25)*(1-smooth((y-.70)/.25)); zr=.300+.030*(y+.3); o+=f*.017*np.where(z>zr,np.clip(1-(z-zr)/.10,0,1)**2,np.clip(1-(zr-z)/.05,0,1)); zc=.700+.030*(y+.2); o+=f*.007*np.where(z>zc,np.clip(1-(z-zc)/.10,0,1),np.clip(1-(zc-z)/.16,0,1))   # sill line, shoulder line
    x=x+o*s; a=np.abs(x); n=smooth((z-.62)/.06)
    # bonnet: long creases that open towards the windscreen; ducktail behind
    w=smooth((y+1.98)/.30)*(1-smooth((y+.62)/.10)); hx=pch([-2.0,-1.7,-1.2,-.5],[.300,.360,.455,.560])(y); zz=z+n*w*(.012*smooth((hx+.05-a)/.05)-.008*np.exp(-((a-hx-.075)/.045)**2))
    zz=zz+smooth((z-.80)/.05)*smooth((y-1.62)/.36)*.026*(1-smooth((a-.62)/.16))
    b=smooth((y-1.55)/.25)*smooth((y-1.70)/.15); y=y+b*(.018*np.where(z<.660,np.clip(1-(.660-z)/.13,0,1)**1.5,np.clip(1-(z-.660)/.018,0,1))+.016*np.where(z<.400,np.clip(1-(.400-z)/.16,0,1),np.clip(1-(z-.400)/.025,0,1))); g=(1-smooth((y+1.72)/.12)); y=y-g*.014*np.where(z<.520,np.clip(1-(.520-z)/.06,0,1),np.clip(1-(z-.520)/.05,0,1))
    return np.stack([x,y,zz],1)
DO=Outline(np.concatenate([[(-.350,1.05)],crom([(-.352,.900),(-.366,.80),(-.374,.66),(-.372,.48),(-.358,.31),(-.345,.212)],6),crom([(-.345,.212),(0,.208),(.36,.212),(.60,.226),(.705,.300),(.762,.44),(.800,.62),(.812,.76),(.802,.900)],6)[1:],[(.800,1.05)]])); HINGE=V(.800,-.372,0); GAP=.0026
CK=crom([(0,-.470),(.28,-.458),(.50,-.415),(.640,-.335),(.688,-.21),(.694,.10),(.692,.50),(.676,.80),(.630,.925),(.50,.965),(.28,.972),(0,.972)],6)
HX=pch([-2.0,-1.7,-1.2,-.5],[.300,.360,.455,.560])
HEAD=View((.42,-.62,.66)); TAIL=View((.50,.84,.10))
HEADP=[(.432,-1.975,.560),(.455,-1.925,.617),(.545,-1.790,.690),(.660,-1.610,.742),(.752,-1.470,.760),(.800,-1.440,.722),(.832,-1.500,.640),(.836,-1.600,.590),(.800,-1.725,.555),(.690,-1.860,.532),(.560,-1.940,.525),(.470,-1.980,.530)]
TAILP=[(.490,2.02,.730),(.486,2.02,.800),(.520,2.01,.852),(.620,1.985,.876),(.735,1.910,.880),(.812,1.780,.870),(.838,1.690,.835),(.842,1.690,.775),(.832,1.780,.728),(.780,1.880,.704),(.670,1.965,.692),(.550,2.01,.696)]
rear0=lambda c:c[:,1]>1.50
front0=lambda c:c[:,1]<-1.55
def body():
    m,S=shell(); L={'rows':S[:4].copy()}; ax=V(1,0,0)
    m.split(lambda P:P[:,2]-(.300+.030*(P[:,1]+.3)),m.where(lambda c:(c[:,0]>.62)&(np.abs(c[:,1])<1.0)&(c[:,2]<.5)))
    for zc,f in ((.660,rear0),(.400,rear0),(.520,front0)): m.split(lambda P:P[:,2]-zc,m.where(lambda c:f(c)&(np.abs(c[:,2]-zc)<.05)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.362)
    front=lambda c:(c[:,1]<-1.70); rear=lambda c:c[:,1]>1.72; side=lambda c:c[:,0]>.60
    # ---- lamps
    hs=HEAD.outline(HEADP); hc=lambda c:(c[:,1]<-1.36)&(c[:,2]>.48)&(c[:,0]>.36); ids=cut(m,hs,hc); L['lampglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-HEAD.n*.075*np.clip((-hs(P))/.030,.15,1)[:,None],'gloss','gloss')
    ts=TAIL.outline(TAILP); tc=lambda c:(c[:,1]>1.60)&(c[:,2]>.62)&(c[:,0]>.40); ids=cut(m,ts,tc); L['tailglass']=m.copy(ids,m='clear'); m.recess(ids,lambda P:P-TAIL.n*.050*np.clip((-ts(P))/.022,.15,1)[:,None],'gloss','gloss')
    # ---- intake, cheek slots, lower edge
    def fcut(p,depth,wall='paint',bottom='grille',n=5):
        o=Outline(crom(p,n,True) if n else p,(0,2)); i=cut(m,o,lambda c:front(c)&(c[:,2]<.62)); 
        if i: m.recess(i,lambda P:P+V(0,depth,0)*np.clip((-o(P))/.018,.25,1)[:,None],wall,bottom)
        return o
    L['mouth']=fcut([(-.02,.488),(.20,.488),(.400,.486),(.448,.470),(.446,.430),(.405,.335),(.372,.292),(.330,.280),(.18,.276),(-.02,.276),(-.10,.38)],.085)
    fcut([(.500,.478),(.548,.482),(.556,.440),(.540,.360),(.508,.352),(.492,.400)],.045)
    # ---- boot, plate recess, bumper lines
    pl=Outline(crom([(-.02,.690),(.200,.690),(.236,.670),(.232,.560),(.200,.536),(-.02,.536)],5),(0,2)); i=cut(m,pl,lambda c:rear(c)&(c[:,2]<.75)&(c[:,2]>.45)); m.recess(i,lambda P:P-V(0,.024,0)*np.clip((-pl(P))/.03,.15,1)[:,None],'paint','paint')
    bt=Curve(crom([(0,.722),(.30,.722),(.44,.724),(.500,.728)],6),(0,2)); groove(m,bt,lambda c:rear(c)&(c[:,2]>.65)&(c[:,2]<.80)&(c[:,0]<.495),d=(0,1,0))
    lid=Curve(crom([(.505,2.10),(.545,1.96),(.585,1.80),(.600,1.55),(.590,1.33),(.560,1.225),(.40,1.200),(0,1.195)],6)); groove(m,lid,lambda c:(c[:,2]>.86)&(c[:,1]>1.15)&(c[:,0]<.70),d=(0,0,1))
    bu=Curve([(1.612,.60),(1.700,.640),(1.735,.700)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]>1.61)&(c[:,1]<1.76)&(c[:,2]>.58)&(c[:,2]<.72))
    bu=Curve([(-1.625,.44),(-1.600,.50),(-1.585,.585)],(1,2)); groove(m,bu,lambda c:side(c)&(c[:,1]<-1.55)&(c[:,1]>-1.66)&(c[:,2]>.46)&(c[:,2]<.585))
    # ---- bonnet
    bn=Curve(crom([(0,-1.962),(.22,-1.950),(.375,-1.900),(.452,-1.800),(.545,-1.600),(.612,-1.300),(.650,-.95),(.672,-.62),(.690,-.44)],6)); groove(m,bn,lambda c:(c[:,2]>.55)&(c[:,1]<-.42)&(c[:,0]<.72),d=(0,0,1))
    # ---- cockpit
    ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.78)&(c[:,1]>-.65)&(c[:,1]<1.10)); hole,rest=m.split(ck,s); m.drop(hole); band,_=m.split(lambda P:ck(P)-.020,rest); m.recess(band,lambda P:P+V(0,0,.004),'satin','satin')
    # ---- doors
    s=m.where(lambda c:(c[:,0]>.62)&(c[:,1]>-.6)&(c[:,1]<1.0)&(c[:,2]>.15)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); L['door']=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip)
    # ---- fuel flap, side marker
    ff=Outline(crom([(1.115,.862),(1.24,.868),(1.262,.850),(1.262,.765),(1.24,.745),(1.115,.742),(1.095,.760),(1.095,.845)],5,True)); groove(m,ff,lambda c:side(c)&(c[:,1]>1.0)&(c[:,1]<1.35)&(c[:,2]>.7),.004)
    mk=Outline(crom([(-.760,.668),(-.700,.668),(-.690,.655),(-.700,.640),(-.760,.640),(-.770,.654)],5,True)); i=cut(m,mk,lambda c:side(c)&(c[:,1]>-.8)&(c[:,1]<-.65)&(c[:,2]>.6)&(c[:,2]<.72)); m.recess(i,lambda P:P+V(.005,0,0),'amber','amber')
    return m,{},L
def wheel6(hw,r0=.215):
    """dark forged wheel with six straight spokes"""
    q=Mesh(); tread(q,R,hw,r0); g='gunmetal'; q.merge(revolve([(r0-.002,hw-.012),(r0+.004,hw-.001),(r0-.003,hw+.003),(r0-.010,hw-.004),(r0-.015,hw-.024),(r0-.026,hw-.046),(r0-.032,-hw+.02)],72,g))
    for k in range(6):
        P=[]
        for t in np.linspace(0,1,10):
            r=lerp(.030,r0-.010,t); w=.0285-.0060*math.sin(math.pi*min(1,t*1.05))+.014*smooth((t-.70)/.30); f=lerp(hw-.040,hw-.012,t**1.8); d=.034; P.append([(f-d,-w*.80,r),(f-d*.25,-w,r),(f-.0015,-w*.80,r),(f,-w*.62,r),(f-.0055*math.sin(math.pi*t),0,r),(f,w*.62,r),(f-.0015,w*.80,r),(f-d*.25,w,r),(f-d,w*.80,r)])
        q.merge(grid(np.array(P),g,closeu=True,flip=True).moved(lambda A:A@rx(k/6*2*math.pi).T))
    q.merge(revolve([(.0005,hw-.026),(.024,hw-.026),(.028,hw-.030),(.0295,hw-.038),(.060,hw-.041),(.066,hw-.050),(.068,hw-.09)],40,g)); q.merge(revolve([(.0005,hw-.0245),(.0205,hw-.0245),(.022,hw-.0265)],32,'gloss'))
    for k in range(5): q.merge(revolve([(.0005,.012),(.0080,.012),(.0092,.0),(.0092,-.01)],6,'steel').moved(lambda A:(A+V(hw-.042,0,.046))@rx(k/5*2*math.pi+.3).T))
    brake(q,hw,r0,.150); return q
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh()
    for k in ('lampglass','tailglass'): q.merge(L[k])
    # ---- head lamps: projector, reflector and amber, in a dark house
    put=lambda p,o:K.snap([p],o)[0]
    F=V(.10,-1,.06); lamp(q,put((.555,-1.905,.600),-.030),F,.040); reflector(q,put((.668,-1.800,.622),-.030),V(.22,-1,.06),.043); reflector(q,put((.766,-1.640,.655),-.026),V(.62,-.80,.10),.035,'amber','amber')
    q.merge(tube(K.snap(crom([(.450,-1.972,.545),(.56,-1.935,.540),(.68,-1.865,.546),(.785,-1.735,.568)],7),-.012),.0042,8,'led',sq=(1,1.4)))
    # ---- tail lamps: two round units and a small white one
    B=V(.34,.92,.08); 
    def disc(p,n,r,m,rim='chrome'):
        n=unit(n); u=unit(np.cross((0,0,1),n)); v=np.cross(n,u); M=np.stack([u,v,n],1); c=put(p,-.006); f=lambda A:A@M.T+c
        q.merge(revolve([(r,-.024),(r,.000),(r*.90,.0055),(r*.55,.0095),(.0005,.0110)],36,m,'z').moved(f)); q.merge(revolve([(r*1.16,-.024),(r*1.16,.000),(r*1.08,.0030),(r*1.01,-.002)],36,rim,'z').moved(f)); q.merge(revolve([(r*.60,.0092),(r*.565,.0112),(r*.53,.0098)],30,'gloss','z').moved(f))
    disc((.745,1.885,.790),V(.62,.78,.06),.061,'ledred'); disc((.612,1.985,.785),V(.24,.97,.05),.052,'amber'); disc((.524,2.012,.772),V(.10,1,.04),.022,'reverse')
    # ---- third brake lamp in the lip of the boot
    zz=lambda x:.9195-.10*x*x; q.merge(tube(np.array([K.rear(x,zz(x),.001) for x in np.linspace(0,.205,9)]),np.linspace(.0135,.007,9),8,'red',sq=(1,.8)))
    # ---- grille: fine horizontal bars, emblem bar
    lim=L['mouth']
    for z in np.arange(.296,.486,.021):
        xs=[x for x in np.linspace(0,.46,48) if lim(np.array([[x,0,z]]))[0]<-.004]
        if len(xs)>3: q.merge(tube(np.array([K.front(x,z,-.060) for x in xs]),.0032,6,'gloss',sq=(1,1.4)))
    for x in (.0,.115,.230,.345): q.merge(tube(np.array([K.front(x,z,-.066) for z in np.linspace(.290 if x<.3 else .33,.482,8)]),.0032,6,'gloss'))
    # ---- lip spoiler with raised ends
    row=L['rows'][0]; row=row[(row[:,1]<-1.60)&(row[:,0]>=0)]; base=row[np.linspace(0,len(row)-1,60).astype(int)]; T=np.gradient(base,axis=0); N=np.stack([T[:,1],-T[:,0],0*T[:,0]],1); N/=np.linalg.norm(N,axis=1)[:,None]; N=np.where(((N*V(.5,-1,0)).sum(1)<0)[:,None],-N,N); N[0]=V(0,-1,0); rows=[]
    for p,n in zip(base,N):
        e=smooth((p[0]-.46)/.22); up=.052*e; out=.026+.018*e; prof=[(-.03,.205+up),(.006+.012*e,.202+up),(.020,.186+up*.55),(out,.150),(out+.012,.128),(out+.010,.116),(-.05,.112),(-.05,.150)]; rows.append([p*V(1,1,0)+n*a+V(0,0,z) for a,z in prof])
    q.merge(grid(np.array(rows),'paint',closeu=True)); k=len(q.P); q.F.append([k-8+i for i in range(8)]); q.M.append('paint')
    # ---- rear: exhausts, plate, lower panel, reflectors
    for x in (.515,): q.merge(revolve([(.030,-.02),(.042,-.02),(.0425,.095),(.047,.101),(.0505,.092),(.0505,-.16)],32,'chrome','y').moved(lambda A:A+V(x,1.872,.262))); q.merge(revolve([(.0005,0),(.0425,0)],32,'shut','y').moved(lambda A:A+V(x,1.885,.262)).flip())
    q.merge(prism([(-.0,.222),(.66,.222),(.66,.300),(0,.300)],(0,2,1),1.70,1.815,'satin',.004)); import tag; tag.put(one,lambda x,z:K.rear(x,z),.613,.282,'tag_b',-.010,.012,True); tag.put(one,lambda x,z:K.front(x,z),.392,.284,'tag_f',.002,.05)
    # ---- windscreen
    n=26; t=np.linspace(0,1,n); rs=lambda c:np.array([np.interp(t,np.linspace(0,1,len(c)),c[:,k]) for k in (0,1)]).T; b=rs(crom([(0,-.548),(.28,-.530),(.50,-.480),(.640,-.400)],8)); u=rs(crom([(0,.062),(.26,.068),(.46,.086),(.566,.108)],8)); G=[]
    zb=np.array([K.top(a,c)[2] for a,c in b])+.004; zt=1.276-.028*(u[:,0]/.566)**2
    for s in np.linspace(0,1,14): p=lerp(b,u,s); G.append(np.c_[p[:,0],p[:,1]-.010*math.sin(math.pi*s),lerp(zb,zt,s)+.026*math.sin(math.pi*s)*(1-.55*t**2)])
    glass=grid(np.array(G),'glass',flip=True); L['screen_top']=u; q.merge(tube(G[0]+V(0,0,.004),.014,8,'gloss',sq=(1,.8)))
    pil=np.array([lerp(V(.668,-.430,.868),V(.594,.100,1.238),a)+V(.004,-.010,.026)*math.sin(math.pi*a) for a in np.linspace(0,.94,16)]); arc=crom([pil[-2],pil[-1],(.572,.116,1.262),(.49,.094,1.280),(.26,.070,1.293),(0,.063,1.296)],7)[7:]; path=np.r_[pil,arc[1:]]; path[-1][0]=0
    w=np.interp(np.linspace(0,1,len(path)),[0,.12,.6,.75,1],[.040,.033,.030,.027,.025]); q.merge(tube(path,w,14,'gloss',cap=False,sq=(.62,1.15))); inn=path+np.array([V(-.014,.028,-.012) if p[0]>.5 else V(0,.032,-.011) for p in path]); inn[:,0]=np.maximum(inn[:,0],0); q.merge(tube(inn,w*1.08,14,'satin',cap=False,sq=(.75,1.25))); L['header']=path
    one.merge(box((0,.020,1.196),(.225,.032,.066),'satin',.015)); one.merge(box((0,.038,1.196),(.204,.006,.050),'mirror',.002)); one.merge(tube([(0,.004,1.212),(0,-.012,1.262)],.011,8,'satin'))
    for a,b_ in (((.06,-.552),(.55,-.492)),((-.46,-.512),(-.0,-.554))):
        p=np.array([(lerp(a[0],b_[0],s),lerp(a[1],b_[1],s)-.008-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[K.top(abs(x),y)[2]+.018 for x,y,_ in p]; from controls import wiper; wiper('wiper_1' if a[0]>0 else 'wiper_2',p+V(0,0,.005),(0,.79,.61),1.55)
    # ---- mirrors and handles ride on the doors
    from parts import ell
    d.merge(ell((0,0,0),(.092,.078,.058),'paint',32,20,2.5).moved(lambda A:np.stack([A[:,0]*(1-.12*A[:,1]/.08),np.where(A[:,1]>.026,.026+(A[:,1]-.026)*.12,A[:,1]),A[:,2]*(1+.14*A[:,0]/.09)+.10*A[:,0]],1)+V(.905,-.150,.960))); d.merge(ell((.905,-.115,.960),(.078,.005,.045),'mirror',28,8,2.8).moved(lambda A:A+np.stack([0*A[:,0],0*A[:,0],.10*(A[:,0]-.905)],1)))
    d.merge(tube([(.735,-.235,.862),(.780,-.215,.882),(.835,-.185,.912),(.868,-.165,.932)],[.036,.031,.027,.026],12,'paint',sq=(.55,1.1)))
    c=np.array([K.side(.640+.060*math.cos(a),.770+.024*math.sin(a),.0012) for a in np.arange(24)/24*2*math.pi]); d.add(c,[list(range(24))],'shut'); hp=np.array([K.side(y,.773+.004*(y-.64),.014) for y in np.linspace(.572,.700,12)]); sh=np.sin(np.linspace(.12,math.pi-.12,12))**.5; hp[:,0]-=.013*(1-sh); d.merge(tube(hp,.004+.0095*sh,10,'paint',sq=(1,.75)))
    # ---- aerial, badge, floor, wheel wells
    a0=K.top(.46,1.52); one.merge(tube([a0*V(-1,1,1)+V(0,0,-.004),a0*V(-1,1,1)+V(0,.004,.018)],[.012,.008],12,'satin')); one.merge(tube([a0*V(-1,1,1)+V(0,.004,.016),a0*V(-1,1,1)+V(0,.085,.215)],[.0032,.0022],8,'satin'))
    n_=K.front(0,.560,.002); one.merge(ell(tuple(n_),(.030,.005,.021),'chrome',24,8,2.6)); one.merge(ell(tuple(K.rear(0,.800,.001)),(.028,.004,.020),'chrome',24,8,2.6))
    q.merge(box((.28,-.13,.155),(.56,3.2,.02),'liner',.004)); q.merge(box((.62,0,.146),(.36,1.70,.02),'liner',.004)); [well(q,y,R,.372,.50,.845) for y in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj
    m,parts,L=body(); O=[obj('body',m.clean(),True)]
    if part=='shell': O.append(obj('door_L',L['door'],loc=tuple(HINGE))); return O
    q,one,glass=trim(L); O+=[obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin2; O+=cabin2.roadster(sys.modules[__name__],L,obj); print("HOLD",L["hold"])
    else:
        dd=Mesh(); dd.merge(L['door']); dd.merge(L['door_parts']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.752,YF,.106),('wheel_FR',-.752,YF,.106),('wheel_RL',.757,YR,.118),('wheel_RR',-.757,YR,.118)):
        w=wheel6(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.150,mat='steel'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    from scene import controls; return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
