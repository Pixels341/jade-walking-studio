"""Period parts for the interiors of the six newer cars: dials with live needles, knobs, sliders, radios, vents, steering wheels, gear levers."""
from kit2 import *; from parts import ell
import scene
from scene import PLANES,control,WHEELC
from controls import door_control
from cabin import RIGHT,UP,Plane,knob,stitch,piping,text
from cabin2 import grille
DOWN=V(0,-1,0)
def orient(g,c,i=None):
    """turns a mesh the right way out: face i looks away from c"""
    i=len(g.F)//2 if i is None else i; f=g.F[i]; p=[np.array(g.P[k]) for k in f[:3]]; n=np.cross(p[1]-p[0],p[2]-p[0]); return g if n@(p[0]-np.array(c,float))>0 else g.flip()
class Facia:
    """dashboard with crisp, softly rounded edges. pts: (y,z) from the windscreen down to the footwell; mats: one per flat"""
    def __init__(s,pts,mats,x1,r=.012,bow=.03,drop=.012,flat=.30):
        s.p=np.array(pts,float); s.m=mats; s.x1=x1; s.k=lambda x:np.clip((np.abs(x)-flat)/(x1-flat),0,None)**2; s.b=bow; s.d=drop; L=[s.p[0]]; M=[]; P=s.p
        for i in range(1,len(P)-1):
            a,b,c=P[i-1],P[i],P[i+1]; u=(a-b)/np.linalg.norm(a-b); v=(c-b)/np.linalg.norm(c-b); e=min(r,.45*np.linalg.norm(a-b),.45*np.linalg.norm(c-b)); q0,q1=b+u*e,b+v*e; arc=[(1-t)**2*q0+2*t*(1-t)*b+t*t*q1 for t in np.linspace(0,1,6)]; L+=arc; M+=[mats[i-1]]+[mats[i-1] if j<2 else mats[i] for j in range(5)]
        L.append(P[-1]); M.append(mats[-1]); s.L=np.array(L); s.M=M
    def y(s,x,y): return y-s.b*float(s.k(x))
    def skin(s):
        X=np.concatenate([np.linspace(0,.30,4),np.linspace(.32,s.x1,24)]); g=grid(np.array([[(x,s.y(x,a),b-s.d*float(s.k(x))) for x in X] for a,b in s.L]),'leather',flip=True); w=len(X)-1
        for i in range(len(g.F)): g.M[i]=s.M[i//w]
        e=[V(s.x1,s.y(s.x1,a),b-s.d*float(s.k(s.x1))) for a,b in s.L]+[V(s.x1,s.L[0][0],s.L[-1][1])]; g.add(e,[list(range(len(e)))],s.m[1]); n=np.cross(e[8]-e[0],e[-2]-e[0]); g.F[-1]=g.F[-1] if n[0]>0 else g.F[-1][::-1]
        return g
    def at(s,x,i,t=.5,off=0): a,b=s.p[i],s.p[i+1]; p=lerp(a,b,t); d=(a-b)/np.linalg.norm(a-b); return V(x,s.y(x,p[0]),p[1]-s.d*float(s.k(x)))+V(0,d[1],-d[0])*off
    def plane(s,x,i,t=.5,off=0):
        a,b=s.at(x,i,0),s.at(x,i,1); w=s.at(x-.01,i,t)-s.at(x+.01,i,t); return Plane(s.at(x,i,t,off),w,a-b)
    def rect(s,i,x0,x1,t0,t1,off=.0006,r=.10):
        return np.array([s.at(x,i,t,off) for x,t in dense([(x0+(x1-x0)*r,t0),(x1-(x1-x0)*r,t0),(x1,lerp(t0,t1,.14)),(x1,lerp(t0,t1,.86)),(x1-(x1-x0)*r,t1),(x0+(x1-x0)*r,t1),(x0,lerp(t0,t1,.86)),(x0,lerp(t0,t1,.14)),(x0+(x1-x0)*r,t0)],6)])
    def line(s,i,t,x0,x1,off=.0008,n=40): return np.array([s.at(x,i,t,off) for x in np.linspace(x0,x1,n)])
def dense(l,n): return [tuple(lerp(np.array(a,float),np.array(b,float),k/n)) for a,b in zip(l[:-1],l[1:]) for k in range(n)]+[tuple(l[-1])]
def quad(one,P,a,b,w,h,name,c=.0022):
    """a flat picture that the app draws on"""
    one.add([P.at(a-w/2,b-h/2,c),P.at(a+w/2,b-h/2,c),P.at(a+w/2,b+h/2,c),P.at(a-w/2,b+h/2,c)],[[0,1,2,3]],name); PLANES[name]=(P.at(a-w/2,b-h/2),P.u*w,P.v*h)
def tilt_of(P): return math.atan2(-P.v[1],P.v[2])
def needle(O,obj,P,cx,cy,name,length,lo,hi,mat='needle',w=1,hub=True,back=.22):
    """a needle pointing up; the app turns it between lo and hi (degrees)"""
    K=Plane((0,0,0),RIGHT,UP); k=Mesh()
    if hub: r=max(.0040,length*.17); k.merge(K.turn([(r,.0030),(r,.0066),(r*.8,.0080),(.0005,.0084)],0,0,22,'gloss'))
    k.merge(prism([(-.0014*w,-length*back),(.0014*w,-length*back),(.0006*w,length),(-.0006*w,length)],(0,1,2),.0046,.0058,mat).moved(lambda A:A@K.R.T)); o=obj(name,k,loc=(0,0,0)); o.location=tuple(P.at(cx,cy)); o.rotation_euler.x=tilt_of(P); o['sweep']=[math.radians(lo),math.radians(hi)]; O.append(o)
def gauge(I,P,cx,cy,R,marks,per,unit,name=None,lo=-128,hi=128,ring='chrome',face='dial',ink='gauge',red=None,nm='needle',size=None,at=.70,deep=.010,disc=True,unit_at=-.46,mm=None,far=.86,zones=()):
    one=I.one; k=R/.05
    if disc: one.merge(P.turn([(R+.0065*k,-.004),(R+.0065*k,deep),(R+.004*k,deep+.003*k),(R+.001*k,deep+.002*k),(R,.002)],cx,cy,56,ring)); one.merge(P.turn([(R,.0015),(.0005,.0015)],cx,cy,48,face))
    n=(len(marks)-1)*per; size=size or (.0105 if R>.04 else .0068)
    for j in range(n+1):
        a=math.radians(lerp(lo,hi,j/n)); big=j%per==0; r=R*(.90 if big else .925); one.merge(box(P.at(cx+r*math.sin(a),cy+r*math.cos(a),.0024),((.0017 if big else .0008)*max(.6,k),R*(.14 if big else .08),.0008),'needle' if red and j/n>=red else ink,.0002,1,P.R@rz(-a)))
        if big and marks[j//per]: one.merge(P.text(marks[j//per],cx+R*at*math.sin(a),cy+R*at*math.cos(a),size,ink,.0024))
    if unit: one.merge(P.text(unit,cx,cy+R*unit_at,max(.0042,.0068*min(1,k)),ink if ink!='gauge' else 'ink',.0024))
    if name: needle(I.O,I.obj,P,cx,cy,name,R*far,lo,hi,nm,max(.6,k))
def small(I,P,a,b,R,kind,**k):
    """the little ones: fuel, temp, oil, volt, clock"""
    T={'fuel':(['E','','F'],'FUEL','needle_fuel'),'temp':(['C','','H'],'TEMP','needle_temp'),'oil':(['0','40','80'],'OIL','needle_oil'),'volt':(['8','12','16'],'VOLTS','needle_volt')}
    if kind=='clock':
        q=dict(k); m=q.pop('nm','needle'); gauge(I,P,a,b,R,['12','','','3','','','6','','','9','','',''],1,None,None,0,360,at=.66,**q); needle(I.O,I.obj,P,a,b,'needle_hour',R*.50,0,360,q.get('ink','gauge'),1.5,False,.12); needle(I.O,I.obj,P,a,b,'needle_minute',R*.78,0,360,q.get('ink','gauge'),1.1,True,.12); return
    m,u,n=T[kind]; gauge(I,P,a,b,R,m,4,u,n,-62,62,at=.62,unit_at=-.36,**{'size':.0060 if R<.03 else .0075,**k})
def ringrows(cx,cz,w,h,r,n=7):
    r=min(r,w*.98,h*.98); return [(cx+sx*(w-r)+r*math.cos(t),cz+sz*(h-r)+r*math.sin(t)) for sx,sz,t0 in ((1,1,0),(-1,1,.5),(-1,-1,1),(1,-1,1.5)) for t in np.linspace(t0*math.pi,(t0+.5)*math.pi,n)]
def boxhood(I,cx,cz,w,h,yf,yb,front,mat='plastic',face='dial',r=.022,brow=.0,edge=None,shrink=.80):
    """hooded housing for instruments; w,h: half sizes; yb: its back, front: the edge towards the driver, yf: the face. Returns the plane of the face"""
    m=lerp(yb,front,.5); br=lambda R,e:[(x,(front if e else 0)+brow*smooth((z-cz+h*.2)/h),z) for x,z in R]; R0=ringrows(cx,cz-.10*h,w*shrink,h*shrink,r); R1=ringrows(cx,cz,w,h,r); rows=[[(x,yb,z) for x,z in R0],[(x,m,z) for x,z in ringrows(cx,cz-.02*h,w*.985,h*.98,r)]]
    for (dw,dy) in ((0,-.030),(0,-.004),(-.0025,0),(-.0095,.0),(-.0125,-.004)): rows.append([(x,front+dy+brow*float(smooth((z-cz+h*.2)/h)),z) for x,z in ringrows(cx,cz,w+dw,h+dw,max(.003,r+dw))])
    rows.append([(x,yf-.002,z) for x,z in ringrows(cx,cz,w-.014,h-.014,max(.003,r-.013))]); g=grid(np.array(rows),mat,closeu=True); I.one.merge(orient(g,(cx,m,cz),len(rows[0])+3)); I.one.merge(prism(ringrows(cx,cz,w-.012,h-.012,max(.003,r-.013)),(0,2,1),yf-.010,yf,face))
    if edge: e=[(x,front+brow*float(smooth((z-cz+h*.2)/h))+.0008,z) for x,z in ringrows(cx,cz,w-.006,h-.006,r)]; I.one.merge(tube(np.array(e+e[:1]),.0022,6,edge,cap=False))
    return Plane((cx,yf+.0006,cz),RIGHT,UP)
def slat(M,P,a,b,w,h,n=4,frame='chrome',vert=False,lift=.008,ang=.45,bar='satin'):
    M.merge(P.box(a,b,w+.012,h+.012,lift,frame,.003,-.001)); M.merge(P.box(a,b,w,h,.0012,'shut',.0005,lift/2-.0005))
    for k in range(n):
        t=(k+.5)/n-.5; R=P.R@(ry(ang) if vert else rx(-ang)); M.merge(box(P.at(a+(t*w if vert else 0),b+(0 if vert else t*h),lift/2+.0006),((.0022,h-.002,.008) if vert else (w-.002,.0022,.008)),bar,.0008,1,R))
    M.merge(P.box(a+(0 if vert else w*.22),b+(h*.2 if vert else 0),.007,.007,.006,'chrome' if frame=='chrome' else 'gloss',.002,lift/2+.004))
def eyeball(M,P,a,b,r,ring='chrome'):
    M.merge(P.turn([(r+.008,-.004),(r+.008,.004),(r+.004,.0075),(r,.004),(r,-.004)],a,b,36,ring)); M.merge(P.turn([(r,-.002),(r*.92,.006),(r*.62,.011),(r*.60,.004),(.0005,.004)],a,b,32,'satin')); [M.merge(P.box(a,b+k*r*.36,2*math.sqrt(max(.01,.36-(k*.36)**2))*r,.0018,.006,'gloss',.0006,.007,1)) for k in (-1,0,1)]
def cknob(P,a,b,r,h,mat='chrome',cap=None):
    B=P.turn([(r*.45,0),(r*.45,h*.32),(r*.90,h*.42),(r,h*.60),(r*.97,h*.86),(r*.80,h),(.0005,h*1.02)],a,b,30,mat)
    if cap: B.merge(P.turn([(r*.62,h*1.01),(r*.58,h*1.06),(.0005,h*1.07)],a,b,24,cap))
    return B
def pull(I,id,P,a,b,label=None,r=.0095,h=.020,mat='chrome',cap=None,ink='ink'):
    """knob that is pulled out"""
    I.one.merge(P.turn([(r*1.35,0),(r*1.35,.002),(r*1.1,.0034),(.0005,.0034)],a,b,28,'chrome')); control(id,cknob(P,a,b,r,h,mat,cap),P.at(a,b,0),P.n,'slide',.014)
    if label: I.one.merge(P.text(label,a,b-r*1.35-.006,.0052,ink,.0008))
def turner(I,id,P,a,b,r,h,mat='chrome',cap='gloss',label=None,ink='ink',mark=True):
    B=cknob(P,a,b,r,h,mat,cap)
    if mark: B.merge(P.box(a,b+r*.70,.0016,r*.36,.0012,'ink' if mat!='chrome' else 'shut',.0003,h*1.02,1))
    control(id,B,P.at(a,b,0),P.n,'turn',.4)
    if label: I.one.merge(P.text(label,a,b-r-.008,.0054,ink,.0010))
def slide(I,id,P,a,b,L,label=None,mat='chrome',ink='ink',lift=0,vert=False):
    d=P.v if vert else P.u; s=(.0045,L+.012) if vert else (L+.012,.0045); I.one.merge(P.box(a,b,*s,.0010,'shut',.0004,lift+.0008,1)); a0,b0=(a,b-L/2) if vert else (a-L/2,b); B=P.box(a0,b0,*((.018,.0075) if vert else (.0075,.017)),.013,mat,.0025,lift+.0062); B.merge(P.box(a0,b0,*((.018,.0012) if vert else (.0012,.013)),.0008,'ink',.0002,lift+.0130,1)); control(id,B,P.at(a0,b0,lift),d,'slide',L)
    if label: I.one.merge(P.text(label,a-(0 if vert else L/2+.022),b-(L/2+.014 if vert else 0),.0052,ink,lift+.0010))
def key(I,P,a,b,label=False,r=.0135):
    I.one.merge(P.turn([(r,-.002),(r,.003),(r*.86,.0062),(r*.60,.0066),(r*.56,.0050),(.0005,.0050)],a,b,34,'chrome')); B=P.turn([(r*.54,.0050),(r*.52,.0072),(.0005,.0074)],a,b,22,'steel'); B.merge(P.box(a,b,.0026,r*.70,.016,'steel',.0006,.013,1)); B.merge(P.turn([(.0100,-.0016),(.0112,0),(.0100,.0016),(.0040,.0016),(.0040,-.0016)],0,0,24,'steel').moved(lambda A:(A-P.o)@P.R@ry(math.pi/2).T@P.R.T+P.at(a,b,.028))); control('start',B,P.at(a,b,0),P.n,'turn',1)
    if label: [I.one.merge(P.text(t,a+(r+.007)*math.sin(w),b+(r+.007)*math.cos(w),.0046,'ink',.0008)) for t,w in (('OFF',-.9),('ON',.55))]
def rocker(I,id,P,a,b,t,w=.024,h=.034,lamp='lampb',mat='button',c=.0):
    I.one.merge(P.box(a,b,w+.004,h+.004,.004,'gloss',.002,c)); B=box(P.at(a,b,c+.0045),(w,h,.0065),mat,.0022,3,P.R@rx(.13)); B.merge(P.text(t,a,b+h*.12,.0060 if len(t)>3 else .0078 if t!='!' else .011,'lampr' if t=='!' else 'ink',c+.0086)); B.merge(P.box(a,b-h*.26,w*.42,.0016,.0006,'lampr' if t=='!' else lamp,.0002,c+.0082,1)); control(id,B,P.at(a,b,c),-P.n,'push',.0016)
def toggle(I,id,P,a,b,label=None,ink='ink'):
    I.one.merge(P.turn([(.0085,0),(.0085,.002),(.0060,.0045),(.0046,.0045),(.0044,.001)],a,b,6 if id=='x' else 24,'chrome')); B=P.turn([(.0022,.002),(.0024,.010),(.0040,.020),(.0044,.0245),(.0030,.0275),(.0005,.0280)],a,b,18,'chrome').moved(lambda A:(A-P.at(a,b))@P.R@rx(.30).T@P.R.T+P.at(a,b)); control(id,B,P.at(a,b),P.u,'flip',-.60)
    if label: I.one.merge(P.text(label,a,b-.0145,.0050,ink,.0010))
def hazardknob(I,P): control('hazard',P.turn([(.0050,-.004),(.0050,.006),(.0072,.009),(.0072,.014),(.0005,.0155)],0,0,20,'lampr'),P.at(0,0),-P.n,'push',.003)
def radio(I,P,a,b,w=.168,h=.058,face='chrome',bt='button',kn='chrome',cap='gloss',n=5,plate=True,ink='ink'):
    """valve or transistor radio: scale, two knobs, push buttons"""
    one=I.one
    if plate: one.merge(P.box(a,b,w,h,.008,face,.0035,.001))
    c=.0052; dw=w-.074; one.merge(P.box(a,b+h*.17,dw+.006,h*.40,.0020,'gloss',.0010,c)); quad(one,P,a,b+h*.17,dw,dw*60/344,'tuner',c+.0014); g=dw/n
    for k in range(n): B=P.box(a+(k-(n-1)/2)*g,b-h*.27,g*.84,h*.24,.0075,bt,.0016,c+.002); B.merge(P.box(a+(k-(n-1)/2)*g,b-h*.27,g*.40,.0010,.0005,'ink' if bt!='chrome' else 'shut',.0002,c+.0060,1)); control('preset%d'%(k+1),B,P.at(a+(k-(n-1)/2)*g,b-h*.27,c),-P.n,'push',.0030)
    for s,id in ((-1,'volume'),(1,'station')): one.merge(P.turn([(.0148,0),(.0148,.0012),(.0005,.0014)],a+s*(w/2-.0185),b,30,'gloss' if face=='chrome' else 'chrome').moved(lambda A:A+P.n*c)); turner(I,id,Plane(P.at(a+s*(w/2-.0185),b,c),P.u,P.v),0,0,.0112,.0165,kn,cap)
def tunnel(I,pts,hw,mats,y0,end,trim='chrome',foot=.022,seam=True):
    """raised middle of the floor. pts: (y, z); hw: half width at the top"""
    q=I.q; FL=I.FL; f=pch([p[0] for p in pts],[p[1] for p in pts]); Ys=np.linspace(y0,end,34); T=np.array([[(0,y,f(y)),(hw-.028,y,f(y)),(hw-.016,y,f(y)-.003),(hw-.006,y,f(y)-.014),(hw-.001,y,f(y)-.034),(hw+.002,y,min(f(y)-.040,lerp(FL,f(y),.78))),(hw+foot*.45,y,lerp(FL,f(y),.50)),(hw+foot*.75,y,lerp(FL,f(y),.25)),(hw+foot,y,FL)] for y in Ys]); g=grid(T,mats[0])
    for i in range(len(g.F)): g.M[i]=mats[min(len(mats)-1,(0,0,1,1,1,1,2,2)[i%8])]
    q.merge(g); side=lambda k,off=0:np.array([T[j,k]+V(off,0,0) for j in range(2,34)])
    if seam: q.merge(stitch(side(3,.0005),(.7,0,.7)))
    if trim: q.merge(tube(side(5,.0008),.0018,6,trim))
    e=[V(*p) for p in T[-1]]+[V(0,T[-1][0][1],FL)]; q.add(e,[list(range(len(e)))],mats[1]); q.add(e,[list(range(len(e)))[::-1]],mats[1]); return lambda y:float(f(y))
def brake_lever(I,y0,z0,grip='leather',L=.165,base='satin',up=.074):
    one=I.one; one.merge(prism([(-.024,y0-.14),(.024,y0-.14),(.024,y0+.045),(-.024,y0+.045)],(0,1,2),z0-.01,z0+.006,base,.003)); one.merge(ell((0,y0-.015,z0+.010),(.021,.055,.018),grip,28,12,2.4)); hb=np.array([(0,y0,z0+.012),(0,y0-.45*L,z0+.44*up),(0,y0-L,z0+up)]); B=tube(crom(list(hb),6),np.interp(np.linspace(0,1,13),[0,.35,.45,1],[.0085,.0095,.0145,.0135]),16,grip); d=(hb[2]-hb[1])/np.linalg.norm(hb[2]-hb[1]); B.merge(tube([hb[2],hb[2]+d*.012],.0075,14,'chrome')); control('park',B,hb[0],(1,0,0),'lever',-.34)
# ---------------------------------------------------------------- gear levers
def stick(I,y,z,style):
    one=I.one; K=lambda pr,m,n=30,x=0,yy=0:one.merge(revolve(pr,n,m,'z').moved(lambda A:A+V(x,y+yy,z))); sq=lambda t,a,b,p:(a*math.copysign(abs(math.cos(t))**p,math.cos(t)),b*math.copysign(abs(math.sin(t))**p,math.sin(t))); T=np.arange(40)/40*2*math.pi
    if style=='rally':                                                           # short, leather boot, red ring, silver knob
        one.merge(prism([sq(t,.044,.050,.55) for t in T],(0,1,2),z-.003,z+.0045,'gloss',.0016).moved(lambda A:A+V(0,y,0))); one.merge(orient(grid(np.array([[V(*sq(t,a,b,p),k)+V(0,y,z)+V(0,0,.0022*math.sin(4*t)*(k>.004)) for t in T] for k,a,b,p in ((.002,.039,.045,.55),(.012,.036,.041,.62),(.028,.024,.027,.8),(.044,.015,.016,1),(.056,.0115,.012,1))]),'leather',closeu=True),(0,y,z)))
        K([(.0115,.054),(.0150,.056),(.0150,.063),(.0112,.065)],'lampr'); K([(.0100,.060),(.0145,.072),(.0218,.088),(.0225,.102),(.0190,.114),(.0110,.121),(.0005,.122)],'leather',34); K([(.0120,.1205),(.0110,.1226),(.0005,.1230)],'steel'); p=Plane((0,y,z+.1232),RIGHT,DOWN); [one.merge(p.text(t,a,b,.0048)) for t,a,b in (('1',-.0055,.0050),('3',0,.0050),('5',.0055,.0050),('2',-.0055,-.0050),('4',0,-.0050),('6',.0055,-.0050))]
    elif style=='cue':                                                           # today's big coupe: leather boot, chrome stick, white ball
        one.merge(prism([sq(t,.047,.054,.5) for t in T],(0,1,2),z-.003,z+.0050,'chrome',.0018).moved(lambda A:A+V(0,y,0))); one.merge(orient(grid(np.array([[V(*sq(t,a,b,p),k)+V(0,y,z)+V(0,0,.0026*math.sin(5*t)*(k>.004)) for t in T] for k,a,b,p in ((.003,.041,.048,.5),(.014,.038,.044,.6),(.030,.026,.030,.8),(.048,.015,.016,1),(.062,.0100,.0105,1))]),'leather',closeu=True),(0,y,z)))
        K([(.0110,.060),(.0110,.064),(.0072,.067),(.0060,.078),(.0058,.106)],'chrome'); a=np.linspace(-1.30,1.57,18); K([(max(.0005,.0225*math.cos(t)),.124+.0225*math.sin(t)) for t in a],'cueball',40); p=Plane((0,y,z+.1466),RIGHT,DOWN); one.merge(p.text('1 3 5\n2 4 6',0,.0004,.0046,'shut'))
    elif style=='boot':                                                          # eighties: tall soft boot, black knob
        rows=[]
        for j,k in enumerate(np.linspace(0,1,15)): r=1-.72*k**.8; f=1+.07*math.sin(j*2.1); rows.append([V(*sq(t,.044*r*f,.054*r*f,.55+.45*k),.002+.074*k)+V(0,y,z) for t in T])
        one.merge(orient(grid(np.array(rows),'leather',closeu=True),(0,y,z),200)); one.merge(prism([sq(t,.049,.059,.5) for t in T],(0,1,2),z-.003,z+.0045,'plastic',.0016).moved(lambda A:A+V(0,y,0))); K([(.0065,.07),(.0065,.092)],'satin'); K([(.0100,.088),(.0165,.094),(.0205,.106),(.0205,.122),(.0165,.131),(.0005,.134)],'gloss',34); p=Plane((0,y,z+.1342),RIGHT,DOWN); [one.merge(p.text(t,a,b,.0050)) for t,a,b in (('1',-.0065,.0055),('3',0,.0055),('5',.0065,.0055),('2',-.0065,-.0055),('4',0,-.0055),('R',.0065,-.0055))]
    elif style in ('ball','plate'):                                              # sixties and seventies: chrome stick, rubber or chrome plate, round knob
        if style=='plate': one.merge(prism([(-.052,y-.062),(.052,y-.062),(.052,y+.078),(-.052,y+.078)],(0,1,2),z-.002,z+.0040,'steel',.002)); p=Plane((0,y+.058,z+.0044),RIGHT,DOWN); [one.merge(p.text(t,a,b,.0062,'shut')) for t,a,b in (('1',-.022,.0055),('3',0,.0055),('R',.022,.0055),('2',-.022,-.0085),('4',0,-.0085))]
        for k in range(5): K([(.036-.0055*k,.002+.0065*k),(.038-.0055*k,.006+.0065*k),(.032-.0055*k,.0088+.0065*k)],'rubber',34)
        K([(.0140,.034),(.0070,.040),(.0058,.046),(.0052,.110)],'chrome'); a=np.linspace(-1.32,1.57,16); K([(max(.0005,.0205*math.cos(t)),.127+.0205*math.sin(t)) for t in a],'gloss',36); p=Plane((0,y,z+.1476),RIGHT,DOWN); one.merge(p.text('1 3\n2 4' if style=='plate' else '1 3 5\n2 4 R',0,.0004,.0044))
    elif style=='tbar':                                                          # fifties automatic: chrome quadrant, lever with a button on top
        one.merge(prism([sq(t,.036,.080,.35) for t in T],(0,1,2),z-.003,z+.007,'chrome',.003).moved(lambda A:A+V(0,y,0))); one.merge(box((0,y,z+.0075),(.016,.120,.002),'shut',.0008,1)); p=Plane((-.0,y,z+.0076),RIGHT,DOWN); [one.merge(p.text(t,.0225,.046-.023*k,.0085,'shut')) for k,t in enumerate(('P','R','N','D','L'))]
        one.merge(tube([(0,y-.010,z+.004),(0,y-.006,z+.060),(0,y+.004,z+.112)],[.0070,.0060,.0062],14,'chrome')); one.merge(tube([(-.030,y+.004,z+.120),(0,y+.006,z+.122),(.030,y+.004,z+.120)],[.0095,.0115,.0095],16,'leather2')); [one.merge(ell((s*.032,y+.004,z+.120),(.0060,.0100,.0100),'chrome',16,10)) for s in (-1,1)]
    elif style=='tee':                                                           # today's muscle coupe: automatic with a wide T of leather on a steel stem, letters beside it
        one.merge(prism([sq(t,.043,.070,.45) for t in T],(0,1,2),z-.003,z+.0050,'brushed',.0018).moved(lambda A:A+V(0,y,0))); one.merge(orient(grid(np.array([[V(*sq(t,a,b,p),k)+V(0,y-.012,z)+V(0,0,.0024*math.sin(5*t)*(k>.004)) for t in T] for k,a,b,p in ((.003,.030,.046,.5),(.014,.028,.042,.6),(.030,.021,.029,.8),(.046,.014,.016,1),(.060,.0100,.0105,1))]),'leather',closeu=True),(0,y-.012,z)))
        p=Plane((0,y+.052,z+.0053),RIGHT,DOWN); [one.merge(p.text(t,-.0225+.0150*k,0,.0078 if k<3 else .0078,'lampr' if t=='P' else 'ink',.0004)) for k,t in enumerate(('P','R','N','D'))]
        one.merge(tube([(0,y-.012,z+.050),(0,y-.010,z+.080),(0,y-.004,z+.110)],[.0082,.0074,.0090],16,'steel')); one.merge(tube(crom([(-.041,y-.001,z+.1185),(-.024,y-.004,z+.1235),(0,y-.005,z+.1255),(.024,y-.004,z+.1235),(.041,y-.001,z+.1185)],5),np.interp(np.linspace(-1,1,21),[-1,-.55,0,.55,1],[.0125,.0145,.0170,.0145,.0125]),20,'leather',sq=(1,1.15))); [one.merge(ell((s*.0425,y-.001,z+.1180),(.0050,.0128,.0120),'steel',18,10)) for s in (-1,1)]
        one.merge(box((.0,y+.0135,z+.1230),(.018,.004,.010),'steel',.0015,2)); one.merge(stitch(np.array([(x,y-.006-.0002,z+.1425-.0062*(x/.024)**2) for x in np.linspace(-.026,.026,16)]),UP))
# ---------------------------------------------------------------- steering wheels (flat; +y is up, z towards the driver)
def rimw(q,WR=.183,r=.0158,mat='leather',thread=True,grips=None):
    N=120; a=np.arange(N)/N*2*math.pi; P=np.array([[((WR+r*math.cos(b))*math.sin(t),(WR+r*math.cos(b))*math.cos(t),r*1.04*math.sin(b)) for b in np.arange(18)/18*2*math.pi] for t in a]); g=grid(P,mat,closeu=True,closev=True)
    if grips:
        for i in range(len(g.F)):
            if grips(a[i//18]): g.M[i]='rubber'
    q.merge(g)
    if thread:
        for t in np.arange(0,2*math.pi,.040): f=lambda b,u:V((WR+(r+.0005)*math.cos(b))*math.sin(u),(WR+(r+.0005)*math.cos(b))*math.cos(u),(r*1.04+.0005)*math.sin(b)); q.merge(tube([f(math.pi+.26,t),f(math.pi,t+.010),f(math.pi-.26,t+.018)],.00075,4,'stitch',cap=False))
def pad(q,pts,rows,mat): P=crom(pts,5,True); g=grid(np.array([[(x*s,y*s,z) for x,y in P] for s,z in rows]),mat,closeu=True); g.F.append([(len(rows)-1)*len(P)+k for k in range(len(P))]); g.M.append(mat); q.merge(orient(g,(0,0,0),len(P)+2)); return P
def spokes(q,angles,pts,z0,z1,mat,bev=.003):
    for a in angles: M=rz(-a); q.merge(prism(pts,(0,1,2),z0,z1,mat,bev).moved(lambda A:A@M.T))
def hubtube(q,r=.046): q.merge(tube([(0,0,-.018),(0,0,-.075)],[r,r*.88],24,'plastic'))
def wheel_eighties():
    """three spokes round a square soft pad"""
    q=Mesh(); rimw(q,.183,.0165,'leather',True); P=pad(q,[(.062,.036),(.0,.040),(-.062,.036),(-.066,0),(-.058,-.046),(0,-.052),(.058,-.046),(.066,0)],((1.04,-.028),(1.06,-.004),(1.03,.014),(.95,.021),(.70,.0235),(.05,.0240)),'plastic'); q.merge(tube(np.array([(x*.86,y*.86,.0226) for x,y in P]+[(P[0][0]*.86,P[0][1]*.86,.0226)]),.0010,5,'shut',cap=False)); q.merge(text('J',.022,'ink',(0,-.002,.0243),(1,0,0),(0,1,0),depth=.0006))
    spokes(q,(math.pi/2+.06,-math.pi/2-.06,math.pi),[(-.021,.045),(-.018,.110),(-.024,.176),(.024,.176),(.018,.110),(.021,.045)],-.010,.0065,'plastic',.004); hubtube(q); return q
def wheel_cockpit():
    """slim three-spoke sports wheel of the seventies: black spokes, slots, bare hub with a horn button"""
    q=Mesh(); rimw(q,.183,.0150,'leather',True)
    for a in (math.pi/2-.02,-math.pi/2+.02,math.pi):
        M=rz(-a); q.merge(prism([(-.023,.030),(-.016,.110),(-.020,.176),(.020,.176),(.016,.110),(.023,.030)],(0,1,2),-.004,.0010,'satin',.0012).moved(lambda A:A@M.T)); [q.merge(prism([(.0070*math.cos(t)*k,c+(.013+0*k)*math.sin(t)) for t in np.arange(20)/20*2*math.pi],(0,1,2),.0006,.0015,'shut').moved(lambda A:A@M.T)) for c,k in ((.072,1.15),(.108,.95),(.144,1.0))]
    q.merge(revolve([(.046,-.010),(.046,.006),(.041,.012),(.034,.0125),(.033,.010)],40,'satin','z')); q.merge(revolve([(.032,.008),(.031,.018),(.024,.0225),(.0005,.0240)],36,'gloss','z')); q.merge(revolve([(.0325,.011),(.0345,.0145),(.0362,.0125)],40,'chrome','z')); [q.merge(revolve([(.0032,.0120),(.0030,.0145),(.0005,.0148)],10,'chrome','z').moved(lambda A:A+V(.0395*math.cos(t),.0395*math.sin(t),0))) for t in np.arange(6)/6*2*math.pi]; q.merge(text('J',.026,'chrome',(0,-.001,.0242),(1,0,0),(0,1,0),depth=.0007)); hubtube(q,.040); return q
def wheel_dish():
    """fifties: thin glossy rim, deep dish, half horn ring"""
    q=Mesh(); WR=.195; rimw(q,WR,.0128,'rimplast',False,None)
    for a in np.arange(0,2*math.pi,2*math.pi/36):                                # finger ridges behind the rim
        if abs(((a+math.pi)%(2*math.pi))-math.pi)>.5: q.merge(ell(((WR-.002)*math.sin(a),(WR-.002)*math.cos(a),-.0110),(.0090,.0085,.0046),'rimplast',10,6))
    for a in (math.pi/2+.16,-math.pi/2-.16,math.pi): M=rz(-a); q.merge(tube(np.array([(0,.030,-.040),(0,.075,-.034),(0,.130,-.016),(0,WR-.004,-.002)]),[.0140,.0120,.0105,.0100],14,'rimplast',sq=(1.35,.7)).moved(lambda A:A@M.T)); q.merge(tube(np.array([(0,.040,-.0305),(0,.080,-.0245),(0,.128,-.0070),(0,.170,.0055)]),.0032,8,'chrome').moved(lambda A:A@M.T))
    q.merge(revolve([(.047,-.062),(.050,-.046),(.047,-.034),(.041,-.026),(.036,-.023)],40,'rimplast','z')); q.merge(revolve([(.0385,-.0245),(.0375,-.018),(.030,-.0125),(.016,-.0095),(.0005,-.0090)],40,'chrome','z')); q.merge(revolve([(.020,-.0098),(.018,-.0072),(.0005,-.0064)],30,'white','z')); q.merge(text('J',.020,'rimplast',(0,-.001,-.0060),(1,0,0),(0,1,0),depth=.0006))
    q.merge(tube(np.array([(.118*math.sin(a),.118*math.cos(a),-.004) for a in np.linspace(math.radians(97),math.radians(263),48)]),.0044,10,'chrome')); [q.merge(tube([(s*.032,-.004,-.018),(s*.075,-.010,-.012),(s*.117,-.0145,-.004)],.0044,10,'chrome')) for s in (-1,1)]; hubtube(q,.040); return q
def wheel_spokes():
    """early seventies: black rim, three brushed spokes with a slot, round horn cap"""
    q=Mesh(); rimw(q,.186,.0148,'leather',False,lambda a:False)
    for a in (math.pi/2,-math.pi/2,math.pi): M=rz(-a); q.merge(prism([(-.030,.034),(-.021,.080),(-.0185,.176),(.0185,.176),(.021,.080),(.030,.034)],(0,1,2),-.006,-.0005,'steel',.0010).moved(lambda A:A@M.T)); q.merge(prism(bend([(0,.074),(-.0075,.074),(-.0060,.158),(.0060,.158),(.0075,.074),(0,.074)],.004)[:-1],(0,1,2),-.0010,.0002,'shut').moved(lambda A:A@M.T))
    q.merge(revolve([(.050,-.014),(.050,.004),(.046,.011),(.040,.0135)],40,'leather','z')); q.merge(revolve([(.0405,.0125),(.0390,.0170),(.030,.0205),(.0005,.0220)],40,'gloss','z')); q.merge(revolve([(.0300,.0203),(.0290,.0216),(.0270,.0212)],40,'chrome','z')); q.merge(text('J',.024,'chrome',(0,-.001,.0222),(1,0,0),(0,1,0),depth=.0007)); hubtube(q,.042); return q
def wheel_two():
    """big American coupe: two broad spokes, long soft pad with a strip of wood"""
    q=Mesh(); rimw(q,.190,.0138,'leather',True); P=pad(q,[(.098,.020),(.060,.034),(-.060,.034),(-.098,.020),(-.104,-.014),(-.066,-.044),(.066,-.044),(.104,-.014)],((1.02,-.026),(1.05,-.006),(1.02,.010),(.94,.017),(.70,.0205),(.05,.0212)),'leather')
    q.merge(prism(bend([(0,.008),(-.074,.008),(-.074,-.016),(.074,-.016),(.074,.008),(0,.008)],.006)[:-1],(0,1,2),.019,.0225,'wood',.001)); q.merge(tube(np.array([(x,y,.0222) for x,y in dense([(-.0775,-.0195),(.0775,-.0195),(.0775,.0115),(-.0775,.0115),(-.0775,-.0195)],4)]),.0014,6,'chrome',cap=False)); q.merge(text('JADE',.0125,'chrome',(0,-.004,.0227),(1,0,0),(0,1,0),depth=.0006))
    for s in (-1,1): q.merge(prism([(s*.088,.014),(s*.183,.024),(s*.183,-.022),(s*.088,-.030)],(0,1,2),-.012,.006,'leather',.005)); q.merge(tube([(s*.105,-.006,.0085),(s*.170,-.001,.0075)],.0022,6,'chrome'))
    hubtube(q,.044); return q
