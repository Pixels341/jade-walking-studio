import sys
"""Black open two-seater of the seventies: pointed nose, four high wings, narrow waist, wire wheels, deep shine.
Car frame: x to the driver's left, y backwards, z up (metres)."""
from kit2 import *; from parts import ell
AX=1.245; R=.342; YF,YR=-AX,AX
H=V(.345,.325,.345); WC=V(.345,.055,.738); WT=math.radians(22)
wide=pch([-2.1,-1.8,-1.55,-1.25,-.8,-.25,.3,.8,1.25,1.7,2.15],[.740,.822,.860,.880,.856,.814,.818,.862,.892,.872,.806])
crest_z=pch([-2.15,-1.95,-1.7,-1.45,-1.2,-.9,-.5,0,.45,.85,1.2,1.55,1.9,2.2],[.600,.668,.770,.846,.878,.858,.832,.826,.838,.898,.936,.926,.888,.858])
mid_z=pch([-2.2,-1.95,-1.7,-1.4,-1.1,-.8,-.55,0,.6,1.0,1.4,1.8,2.2],[.590,.632,.672,.722,.770,.812,.838,.85,.862,.876,.880,.868,.852])
sill=pch([-2.15,-1.1,-.9,.9,1.1,2.2],[.215,.200,.185,.185,.210,.290])
crest_x=lambda y:wide(y)-pch([-2.1,-1.7,-1.25,-.7,-.1,.4,.9,1.25,1.7,2.2],[.110,.130,.150,.125,.075,.078,.125,.150,.135,.110])(y)
def top(x,y): c=crest_z(y); m=mid_z(y); t=np.clip(np.abs(x)/np.maximum(.3,crest_x(y)),0,1); return m+(c-m)*smooth((t-.36)/.56)
F6=(.90,.75,.57,.36,.14,0)
def side_col(y):
    w=float(wide(y)); zc=float(crest_z(y)); xc=float(crest_x(y)); zb=float(sill(y)); P=[V(a,y,b) for a,b in ((w-.110,zb),(w-.062,zb+.028),(w-.024,.395),(w,.545),(w-.003,.620),(w-.022,zc-.125),(lerp(w-.034,xc,.36),zc-.036),(xc+.010,zc-.002))]
    return P+[V(xc*f,y,float(top(xc*f,y))) for f in F6]
FZ=[.215,.270,.335,.410,.470,.520,.560,.600]; FY=[-2.020,-2.070,-2.110,-2.150,-2.205,-2.232,-2.215,-2.120]; VEE=.155
RZ=[.290,.345,.430,.535,.635,.735,.810,.858]; RY=[2.010,2.085,2.140,2.180,2.206,2.230,2.262,2.252]
def end_col(x,front):
    s=1 if front else -1; k=abs(x)/.66; z,yc=(FZ,FY) if front else (RZ,RY); back=(lambda i:VEE*abs(x)+.055*k**3) if front else (lambda i:.070*k**2.3); P=[V(x*(1 if i<6 else 1-.010*(i-5)),yc[i]+s*back(i),z[i]+(.006*k**2 if i>5 and front else 0)) for i in range(8)]
    ys=({0:-1.74,.05:-1.74,.36:-1.70,.66:-1.60} if front else {0:1.84,.05:1.84,.36:1.83,.66:1.78})[x]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(ys-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def corner_col(front):
    if front: xs=[.710,.752,.775,.795,.806,.804,.782,.735]; ys=[-1.830,-1.870,-1.890,-1.915,-1.935,-1.945,-1.920,-1.850]; z=[.215,.270,.335,.410,.475,.535,.600,.662]; sp=-1.48
    else: xs=[.740,.792,.816,.822,.816,.806,.790,.752]; ys=[1.860,1.930,1.965,1.985,2.000,2.020,2.050,2.050]; z=[.290,.345,.430,.535,.635,.735,.810,.862]; sp=1.62
    P=[V(a,b,c) for a,b,c in zip(xs,ys,z)]; E=P[-1]; z0=E[2]-float(top(E[0],E[1]))
    for f in F6: xx=E[0]*f; yy=E[1]+(sp-E[1])*(1-f); P.append(V(xx,yy,float(top(xx,yy))+z0*f**4))
    return P
def shell():
    cols=[end_col(x,True) for x in (0,.05,.36,.66)]+[corner_col(True)]+[side_col(y) for y in (-1.66,-1.42,-1.18,-.92,-.60,-.25,.10,.42,.72,1.00,1.25,1.50,1.76)]+[corner_col(False)]+[end_col(x,False) for x in (.66,.36,.05,0)]
    return net(cols,mid=8)
HX=pch([-2.0,-1.6,-1.2,-.6],[.150,.215,.290,.365])           # edge of the raised middle of the bonnet
def push(A):
    x,y,z=A.T; s=smooth((x-.58)/.10); o=np.zeros(len(A))
    for c in (YF,YR): r=np.hypot(y-c,z-R); a=smooth((z-.24)/.10); o+=a*(.016*(1-smooth((r-.392)/.055))+.006*np.exp(-((r-.46)/.06)**2))
    f=smooth((y+1.52)/.26)*(1-smooth((y-1.56)/.26)); o+=f*.012*np.where(z>.548,np.clip(1-(z-.548)/.05,0,1),np.clip(1-(.548-z)/.09,0,1)); x=x+o*s; ax=np.abs(x); up=smooth((z-.57)/.04); h=HX(y); w=smooth((y+1.86)/.30)*(1-smooth((y+.70)/.10)); z=z+up*w*.024*(1-smooth((ax-h)/.040))
    z=z+smooth((z-.80)/.04)*smooth((y-1.86)/.30)*.020*(1-smooth((ax-.66)/.12)); return np.stack([x,y,z],1)
DO=Outline(np.concatenate([[(-.440,1.0)],crom([(-.442,.86),(-.456,.74),(-.462,.58),(-.452,.40),(-.424,.272)],6),crom([(-.36,.258),(.05,.256),(.440,.262),(.560,.300),(.612,.400),(.640,.54),(.648,.68),(.640,.80),(.632,.88)],6),[(.628,1.0)]])); HINGE=V(.782,-.460,0); GAP=.0026
CK=crom([(0,-.470),(.28,-.458),(.50,-.418),(.640,-.340),(.690,-.21),(.700,.08),(.706,.42),(.690,.74),(.640,.865),(.50,.905),(.28,.914),(0,.914)],6)
LP=bend([(.46,-1.960),(.270,-1.995),(.232,-1.960),(.246,-1.690),(.290,-1.655),(.560,-1.605),(.610,-1.640),(.640,-1.850),(.600,-1.915),(.46,-1.960)],.030)[:-1]; LH=V(0,-1.640,.700); POP=math.radians(44)
MTH=[(-.02,.440),(.560,.440),(.585,.425),(.560,.330),(.530,.316),(-.02,.316)]
def body():
    m,S=shell(); L={'rows':S[:4].copy()}
    m.split(lambda P:P[:,2]-.548,m.where(lambda c:(c[:,0]>.58)&(np.abs(c[:,2]-.548)<.14)))
    for k in (0,.010,.020,.030,.040): m.split(lambda P:np.abs(P[:,0])-HX(P[:,1])-k,m.where(lambda c:(c[:,2]>.52)&(c[:,1]<-.56)&(c[:,1]>-2.2)&(np.abs(c[:,0]-HX(c[:,1])-k)<.12)))
    m.P=[p for p in push(m.arr())]; q0=Mesh(); q0.P=list(m.P); q0.F=[list(f) for f in m.F]; K=L['skin']=Skin3(q0)
    for y in (YF,YR): arch(m,y,R,.392,.009)
    front=lambda c:c[:,1]<-1.75; rear=lambda c:c[:,1]>1.80; side=lambda c:c[:,0]>.58; inw=V(0,1,0)
    g=L['mth']=Outline(MTH,(0,2)); pocket(m,g,lambda c:front(c)&(c[:,2]>.28)&(c[:,2]<.48)&(c[:,0]<.66),inw,.060,'gloss','shut',.010)
    lidcut(m,L,LP,lambda c:(c[:,2]>.55)&(c[:,1]<-1.55)&(c[:,1]>-2.08)&(c[:,0]>.18)&(c[:,0]<.70))
    # ---- bonnet, fine-slotted air vents in it, boot lids
    bn=Curve(crom([(0,-1.560),(.24,-1.548),(.44,-1.520),(.520,-1.470),(.545,-1.36),(.566,-1.0),(.580,-.62),(.585,-.52)],6)); groove(m,bn,lambda c:(c[:,2]>.62)&(c[:,1]<-.56)&(c[:,1]>-1.61)&(c[:,0]<.66),d=(0,0,1))
    vo=L['vo']=Outline(bend([(.370,-1.360),(.342,-1.400),(.392,-1.130),(.470,-1.090),(.370,-1.360)],.012)[:-1],(0,1)); pocket(m,vo,lambda c:(c[:,2]>.62)&(c[:,1]>-1.5)&(c[:,1]<-1.0)&(c[:,0]>.22)&(c[:,0]<.52),V(0,0,-1),.018,'paint','shut',.004)
    lid=Curve(crom([(0,1.340),(.42,1.340),(.520,1.320),(.545,1.22),(.550,1.02),(.560,.95)],6)); groove(m,lid,lambda c:(c[:,2]>.80)&(c[:,1]>.96)&(c[:,1]<1.42)&(c[:,0]<.62),d=(0,0,1))
    # ---- gills behind the front wheels
    gl=L['gill']=Outline(bend([(-.700,.700),(-.830,.700),(-.790,.560),(-.770,.440),(-.585,.440),(-.575,.560),(-.585,.700),(-.700,.700)],.016)[:-1]); pocket(m,gl,lambda c:side(c)&(c[:,1]>-.90)&(c[:,1]<-.50)&(c[:,2]>.38)&(c[:,2]<.76),V(-1,0,0),.034,'paint','shut',.006)
    # ---- tail lamps' wells, plate recess
    L['tl']=[]
    for x in (.350,.590):
        c0=(x,.690); o=Outline([(x+.082*math.cos(a),.690+.082*math.sin(a)) for a in np.arange(48)/48*2*math.pi],(0,2)); pocket(m,o,lambda c:rear(c)&(np.hypot(c[:,0]-x,c[:,2]-.690)<.13),-inw,.030,'paint','gloss',.004)
    p=Outline([(-.02,.560),(.185,.560),(.200,.545),(.200,.405),(.185,.392),(-.02,.392)],(0,2)); pocket(m,p,lambda c:rear(c)&(c[:,2]>.34)&(c[:,2]<.62)&(c[:,0]<.26),-inw,.026,'paint','gloss',.008)
    # ---- cockpit, doors
    ck=Curve(CK); s=m.where(lambda c:(c[:,2]>.76)&(c[:,1]>-.62)&(c[:,1]<1.05)); hole,rest=m.split(ck,s); m.drop(hole); band,_=m.split(lambda P:ck(P)-.010,rest); m.recess(band,lambda P:P+V(0,0,.003),'satin','satin')
    s=m.where(lambda c:(c[:,0]>.58)&(c[:,1]>-.62)&(c[:,1]<.80)&(c[:,2]>.18)); ins,rest=m.split(lambda P:DO(P)+GAP,s); strip,rest=m.split(lambda P:DO(P)-GAP,rest); L['door']=m.copy(ins); L['door_rim']=edge(m,ins,DO,-GAP); L['body_rim']=edge(m,rest,DO,GAP); m.drop(ins); m.drop(strip); return m,{},L
def wire(hw,r0=.215):
    """chrome wire wheel with crossed spokes and an eared nut"""
    q=Mesh(); tread(q,R,hw,r0); g='chrome'; q.merge(revolve([(r0-.002,hw-.014),(r0+.007,hw-.002),(r0+.002,hw+.005),(r0-.007,hw),(r0-.012,hw-.016),(r0-.016,hw-.036),(r0-.030,hw-.044),(r0-.034,hw-.064),(r0-.036,-hw+.02)],80,g)); q.merge(revolve([(r0-.045,hw-.100),(.05,hw-.105)],50,'shut').flip())
    q.merge(revolve([(.0005,hw-.004),(.018,hw-.005),(.026,hw-.010),(.033,hw-.022),(.036,hw-.040),(.046,hw-.052),(.050,hw-.075),(.052,hw-.100)],44,g))
    for ring,(ri,xi,ro,xo,tw,n) in enumerate(((.036,hw-.030,r0-.032,hw-.050,.30,36),(.050,hw-.080,r0-.034,hw-.058,.26,36))):
        for k in range(n):
            t=k/n*2*math.pi+ring*.05; s=1 if k%2 else -1; a=V(xi,ri*math.cos(t),ri*math.sin(t)); t2=t+s*tw; b=V(xo,ro*math.cos(t2),ro*math.sin(t2)); q.merge(tube([a,b],.0019,5,g,cap=False)); q.merge(tube([b,b+(b-a)/np.linalg.norm(b-a)*-.010],.0032,5,g))
    for k in range(3): q.merge(prism([(-.011,.010),(.011,.010),(.0075,.058),(-.0075,.058)],(1,2,0),-.006,.006,g,.003).moved(lambda A:(A+V(hw+.002,0,0))@rx(k/3*2*math.pi+.3).T))
    q.merge(revolve([(.0005,hw+.012),(.016,hw+.011),(.022,hw+.005),(.024,hw-.006)],32,g)); q.merge(revolve([(.0005,hw+.0132),(.011,hw+.0126),(.0125,hw+.011)],26,'red')); brake(q,hw,r0,.150); return q
def rounds(q,f,w,h):
    for a in (-w*.245,w*.245): sealed(q,f(a,0,.004),h*.44,ribs=7)
def trim(L):
    K=L['skin']; q=Mesh(); one=Mesh(); d=L['door_parts']=Mesh(); fr=lambda x,z,o=0:K.front(x,z,o); re=lambda x,z,o=0:K.rear(x,z,o); sd=lambda y,z,o=0:K.side(y,z,o); tp=lambda x,y,o=0:K.top(x,y,o); from controls import both,wiper; from scene import control; import cabin as C_
    control('popup',both(popups(L,LP,LH,POP,.262,.600,rounds,.150)),LH,(-1,0,0),'popup',POP); lidhole(q,L,LP,.440)
    # ---- slim chrome bumper along the edge of the nose
    P,N=around(K,.520,-1.0,far=66,n=80,stop=-1.730); e=lambda t:1-.75*smooth((t-.93)/.07)
    q.merge(sweep(P,N,lambda i,t:[(-.012,.030*e(t)),(.010,.034*e(t)),(.026*e(t),.024*e(t)),(.032*e(t),.004),(.030*e(t),-.022*e(t)),(.018*e(t),-.036*e(t)),(-.012,-.036*e(t))],'chrome'))
    # ---- egg-crate grille in a chrome mouth, amber lamps at its ends, side markers
    lim=L['mth']; on=lambda x,z,o:fr(x,z,-.020+o)
    for z in np.linspace(.330,.426,6): xs=[x for x in np.linspace(0,.44,30)]; q.merge(tube(np.array([on(x,z,0) for x in xs]),.0026,5,'steel',sq=(1.7,.8)))
    for x in np.arange(.0,.44,.030): q.merge(tube(np.array([on(x,z,-.004) for z in np.linspace(.320,.436,5)]),.0026,5,'steel',sq=(1.7,.8)))
    patch(q,lambda a,b,o:fr(a,b,-.012+o),.452,.560,.340,.430,'amber',0,.005,9,7); fr_=np.array([fr(x,z,.004) for x,z in dense([(0,.318),(.530,.318),(.560,.332),(.586,.425),(.560,.441)],8)]); q.merge(tube(fr_,.0085,8,'chrome',cap=False,sq=(1,1.2)))
    for y0,y1,mt in ((-1.880,-1.765,'amber'),(1.800,1.900,'red')): patch(q,sd,y0,y1,.430,.476,mt,.004,.003); q.merge(tube(np.array([sd(a,b,.003) for a,b in dense([(y0-.004,.426),(y1+.004,.426),(y1+.004,.480),(y0-.004,.480),(y0-.004,.426)],5)]),.0032,6,'chrome',cap=False))
    # ---- crossed pennants on the nose
    c=tp(0,-2.075,.006); n=unit(V(0,-.35,1)); M=np.stack([V(-1,0,0),np.cross(n,V(-1,0,0)),n],1); put=lambda A:A@M.T+c; one.merge(tube(put(np.array([(-.030,-.030,0),(.022,.032,.003)])),.0020,6,'chrome')); one.merge(tube(put(np.array([(.030,-.030,0),(-.022,.032,.003)])),.0020,6,'chrome')); one.merge(prism([(-.050,.022),(-.014,.012),(-.022,.034),(-.056,.044)],(0,1,2),.002,.006,'badge',.001).moved(put)); one.merge(prism([(.014,.012),(.050,.022),(.056,.044),(.022,.034)],(0,1,2),.002,.006,'chrome',.001).moved(put)); one.merge(ell(tuple(c),(.012,.012,.004),'chrome',16,8))
    # ---- vents: fine slats in the bonnet, crossed bars in the gills
    lim=L['vo']
    for y in np.arange(-1.385,-1.095,.0125):
        xs=[x for x in np.linspace(.32,.49,40) if lim(np.array([[x,y,0]]))[0]<-.001]
        if len(xs)>2: q.merge(tube(np.array([tp(x,y,-.004) for x in (xs[0],(xs[0]+xs[-1])/2,xs[-1])]),.0024,5,'satin',sq=(1.6,.8)))
    lim=L['gill']
    for f,g_ in (((lambda t,k:(-.86+k,.44+.30*t+0*k)),0),((lambda t,k:(-.86+k+0,.44+.30*t)),1)):
        for k in np.arange(-.10,.42,.036):
            run=[]
            for t in np.linspace(0,1,50):
                y=-.86+k+(.075*t if g_==0 else 0); z=.43+.28*t; 
                if g_==1: y=-.86+.34*t; z=.440+(k+.10)*.72
                if lim(np.array([[0,y,z]]))[0]<-.001: run.append(sd(y,z,-.012))
            if len(run)>3: q.merge(tube(np.array(run)[np.unique(np.linspace(0,len(run)-1,9).astype(int))],.0042,6,'paint',sq=(1.6,.9)))
    # ---- satin aluminium sills
    y=np.linspace(-.835,.835,50); Z=[(.292,.004),(.286,.012),(.215,.022),(.196,.016),(.190,-.02)]; q.merge(grid(np.array([[sd(a,max(.225,z),0)*V(1,1,0)+V(o,0,z) for a in y] for z,o in Z]),'sill',flip=True)); [q.merge(tube(np.array([sd(a,z,.0135+.0095*(.286-z)/.071) for a in y]),.0016,5,'shut',cap=False)) for z in (.268,.250,.232)]
    # ---- mirror, flush handle and button on the doors
    d.merge(box((.885,-.250,.965),(.135,.062,.078),'chrome',.014,5)); d.merge(box((.885,-.2175,.965),(.117,.004,.062),'mirror',.002)); d.merge(tube([(.756,-.262,.830),(.800,-.258,.872),(.845,-.254,.925)],[.016,.011,.010],10,'chrome'))
    c=np.array([tp(.752-.012*math.cos(a)+0,.500+.052*math.sin(a),.0015) for a in np.arange(24)/24*2*math.pi]); d.add(c,[list(range(24))],'chrome'); d.merge(revolve([(.0005,.005),(.0105,.005),(.0120,0)],22,'chrome').moved(lambda A:A+sd(.560,.735,0)))
    # ---- tail: four round lamps, bumper halves, script, exhausts
    for x,mt in ((.590,'ledred'),(.350,'red')):
        c=re(x,.690,-.022); put=lambda A:A+c; q.merge(revolve([(.078,-.01),(.078,.014),(.073,.018),(.068,.012)],44,'chrome','y').moved(put)); q.merge(revolve([(.069,.010),(.060,.020),(.040,.026),(.030,.027)],40,mt,'y').moved(put)); q.merge(revolve([(.031,.026),(.018,.032),(.0005,.034)],30,'reverse' if x<.5 else mt,'y').moved(put))
    P,N=around(K,.500,1.0,True,far=74,n=80,stop=1.800); k=np.searchsorted(P[:,0],.235); e2=lambda t:min(1,.30+t/.06*.7)*(1-.7*smooth((t-.94)/.06)); q.merge(sweep(P[k:],N[k:],lambda i,t:[(-.010,.040*e2(t)),(.014,.044*e2(t)),(.034*e2(t),.030*e2(t)),(.040*e2(t),.002),(.036*e2(t),-.028*e2(t)),(.016,-.044*e2(t)),(-.012,-.042*e2(t))],'chrome',True))
    import tag; tag.put(one,re,.476,.312,'tag_b',-.006,.018,True); tag.put(one,fr,.366,.284,'tag_f',.006,.05); 
    for i,t in enumerate('JADE'): one.merge(C_.text(t,.040,'chrome',re(abs(.105-.070*i),.690,.001)*V(1 if i<2 else -1,1,1),V(-1,0,0),V(0,0,1),depth=.003))
    for a in (.300,.385): q.merge(revolve([(.026,-.02),(.034,-.02),(.0345,.070),(.038,.076),(.0405,.068),(.0405,-.18)],28,'chrome','y').moved(lambda A:A+V(a,1.985,.258))); q.merge(revolve([(.0005,0),(.0345,0)],28,'shut','y').moved(lambda A:A+V(a,2.000,.258)).flip())
    q.merge(prism([(0,.235),(.60,.240),(.60,.330),(0,.330)],(0,2,1),1.82,2.00,'satin',.005))
    # ---- windscreen in chrome, wipers under the bonnet's edge, inner mirror, aerial
    glass,pil,hd=screen(K,q,[(0,-.585),(.28,-.566),(.50,-.514),(.635,-.440),(.672,-.400)],[(0,.018),(.26,.024),(.46,.042),(.556,.064),(.580,.078)],lambda x:1.204-.030*(x/.58)**2,.022,.012,'chrome',(.012,.0135)); L['pil']=pil; L['hd']=hd
    one.merge(box((0,.052,1.118),(.215,.022,.056),'satin',.010)); one.merge(box((0,.0645,1.118),(.200,.004,.046),'mirror',.002)); one.merge(tube([(0,.044,1.132),(0,.030,1.186)],.007,8,'satin'))
    for a_,b_ in (((.06,-.604),(.54,-.540)),((-.46,-.566),(.0,-.606))):
        p=np.array([(lerp(a_[0],b_[0],s),lerp(a_[1],b_[1],s)-.010-.010*math.sin(math.pi*s),0) for s in np.linspace(0,1,9)]); p[:,2]=[tp(abs(x),y)[2]+.016 for x,y,_ in p]; wiper('wiper_1' if a_[0]>0 else 'wiper_2',p+V(0,0,.004),(0,.84,.54),1.55)
    q.merge(box((.28,-.1,.200),(.56,3.4,.02),'liner',.004)); q.merge(box((.60,0,.192),(.36,1.60,.02),'liner',.004)); [well(q,y_,R,.398,.48,.860) for y_ in (YF,YR)]
    return q,one,glass
def build(part='all'):
    from scene import obj,controls
    m,parts,L=body(); O=[obj('body',m.clean(),True)]
    if part=='shell': O.append(obj('door_L',L['door'],loc=tuple(HINGE))); O.append(obj('lid',L['lid'],True)); return O
    q,one,glass=trim(L); O+=[obj('trim',q,True),obj('extra',one),obj('windscreen',glass,True)]
    if part=='all':
        import cabin3; O+=cabin3.shark(sys.modules[__name__],L,obj); print('HOLD',L['hold'])
    else:
        dd=Mesh(); dd.merge(L['door']); dd.merge(L['door_parts']); O.append(obj('door_R',dd.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); O.append(obj('door_L',dd,loc=tuple(HINGE)))
    for n,x,y,wd in (('wheel_FL',.752,YF,.112),('wheel_FR',-.752,YF,.112),('wheel_RL',.764,YR,.112),('wheel_RR',-.764,YR,.112)):
        w=wire(wd); w=w if x>0 else w.mirrored(); O.append(obj(n,w.moved(lambda A:A+V(x,y,R)),angle=35,loc=(x,y,R))); c=caliper(.150,mat='satin'); c=c if x>0 else c.mirrored(); O.append(obj('caliper_'+n[-2:],c.moved(lambda A:A+V(x,y,R)),loc=(x,y,R)))
    return O+controls()
def swing(o,s,a): o.rotation_euler.z=-s*a
import scene; scene.MATS.update({'badge':((.42,.010,.008),0,.25,.6,1,0),'sill':((.42,.41,.39),1,.42,0,1,0)}); scene.MATS['paint']=((.0052,.0053,.0060),0,.44,.62,1,0); scene.COATR['paint']=.29      # waxed: deep and soft, no mirror
VIEWS={}
