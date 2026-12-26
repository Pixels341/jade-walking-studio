"""The two rear side doors of the small hatchback, and the post they are hung on. Half of everything is built (x >= 0).
A door is wide on the outside and narrower inside: the front door's inside ends .035 before the seam, the rear door's begins .035 behind it, and the post stands between them."""
import copy
from kit2 import *; from parts import ell
from trim3 import orient
IN=.035; GAP=.0026; HINGE=V(.835,.472,0)
def seam(DO):
    """the rear edge of the front door, from the bottom up: it is the front edge of the rear door as well"""
    return np.array(sorted({(round(float(a),5),round(float(b),5)) for a,b in DO.p if a>.40 and .345<b<1.262},key=lambda p:p[1]))
def outline(DO):
    e=seam(DO); return Outline(np.concatenate([e,crom([tuple(e[-1]),(.4265,1.296),(.463,1.3180),(.66,1.3165),(.80,1.3090),(.898,1.2965),(.932,1.250),(.948,1.14),(.9595,1.02),(.965,.945),(.965,.80),(.948,.70),(.901,.60),(.843,.51),(.810,.41),(.7985,.335),(.772,.297),(.70,.2845),(.53,.283),(.482,.290),(.457,.313),tuple(e[0])],5)[1:-1]]))
fore=lambda y:y-IN*smooth((np.asarray(y)-.26)/.12)
aft=lambda y:y+IN*(1-smooth((np.asarray(y)-.52)/.12))
def inner(DO,DH): return Outline(np.stack([fore(DO.p[:,0]),DO.p[:,1]],1)),Outline(np.stack([aft(DH.p[:,0]),DH.p[:,1]],1))
WR=bend([(.70,1.007),(.487,1.005),(.479,1.142),(.471,1.298),(.66,1.296),(.79,1.2895),(.889,1.2795),(.909,1.14),(.924,1.010),(.70,1.007)],.026)[:-1]                     # its window
WQ=bend([(1.06,1.013),(1.008,1.012),(.995,1.14),(.979,1.272),(1.004,1.262),(1.078,1.130),(1.140,1.012),(1.06,1.013)],.018)[:-1]                                        # the small fixed window behind it
def wall(Z,edges,steps,out,pull=lambda y:y):
    """the sides of a door, from its outside in to its lining: steps (how far, a little more, material, how much of the way to the narrower inside)"""
    for a,b in edges:
        ya,yb=float(pull(a[1])),float(pull(b[1])); xa,xb=Z.x(ya,a[2]),Z.x(yb,b[2]); prev=[b,a]
        for f,off,mt,g in steps: nb=V(lerp(b[0],xb,f)+off,lerp(b[1],yb,g),b[2]); na=V(lerp(a[0],xa,f)+off,lerp(a[1],ya,g),a[2]); out.add([prev[0],prev[1],na,nb],[[0,1,2,3]],mt); prev=[nb,na]
EDGES=((0,-.014,'paint',.12),(0,-.030,'satin',.50),(1,.018,'satin',1),(1,0,'plastic',1))
def walls(L,Z,q,d): wall(Z,L['body_rim'],((0,-.022,'paint',0),(1,.026,'satin',0),(1,0,'rubber',0)),q); wall(Z,L['door_rim'],EDGES,d,fore)
def open_(car,L,Z):
    """takes the lining of the rear door out of the lining of the cabin"""
    R=Z.rest; H=car.DHI; ins,rest=R.split(lambda P:H(P)+GAP,R.where(lambda c:(c[:,0]>.45)&(c[:,1]>.36)&(c[:,1]<1.04))); strip,rest=R.split(lambda P:H(P)-GAP,rest); L['hind_card']=R.copy(ins); R.drop(ins); R.drop(strip); R.clean(); R.paint(R.where(lambda c:(c[:,0]>.45)&(c[:,1]>.39)&(c[:,1]<.505)),'plastic')
def post(car,L,Z,r,q):
    e=seam(car.DO); K,S,Ki=L['skin'],car.G.skin(),r.Ki; g=[]; zs=np.linspace(.284,1.326,72); X=[]
    for z in zs:
        y=float(np.interp(z,e[:,1],e[:,0])); k=float(smooth((z-.930)/.060)); xo=lerp(K.side(y,min(z,.935))[0],S.side(y,float(np.clip(z,.985,1.30)))[0],k); xi=lerp(Z.x(y,min(z,.905)),Ki.side(y,float(np.clip(z,1.0,1.30)))[0],k); t=lerp(.038,.018,k); xo=max(xo-t,xi+.004); X.append((xo,y,xi)); g.append([V(xi-.0006,y-IN-.004,z),V(lerp(xi,xo,.72),y-.017,z),V(xo-.0025,y-.0105,z),V(xo,y-.0070,z),V(xo,y+.0070,z),V(xo-.0025,y+.0105,z),V(lerp(xi,xo,.72),y+.017,z),V(xi-.0006,y+IN+.004,z)])
    m=orient(grid(np.array(g),'satin'),(-3,.45,.8)); w=7
    for i in range(len(m.F)):
        if i%w==3: m.M[i]='rubber'
        elif zs[i//w]<.925: m.M[i]='paint'
    q.merge(m); X=np.array(X)
    for s in (-1,1): q.merge(tube(np.array([(lerp(a[2],a[0],.80),a[1]+s*.0165,z) for a,z in zip(X,zs)])[2:-2],.0052,7,'rubber',cap=False))
    f=lambda z:[float(np.interp(z,zs,X[:,k])) for k in range(3)]
    xo,y,xi=f(.800); q.merge(box((lerp(xi,xo,.45),y-.0255,.800),(.046,.006,.066),'steel',.002,2,rz(-.24))); q.merge(tube(np.array([(lerp(xi,xo,.45)-.012,y-.030,.785),(lerp(xi,xo,.45)-.012,y-.044,.785),(lerp(xi,xo,.45)+.012,y-.038,.785),(lerp(xi,xo,.45)+.012,y-.026,.785)]),.0034,7,'steel'))
    for z in (.455,.745): xo,y,xi=f(z); q.merge(box((lerp(xi,xo,.62),y+.026,z),(.040,.022,.052),'satin',.004)); q.merge(revolve([(.0005,.030),(.0075,.030),(.0085,.028),(.0085,-.028),(.0075,-.030),(.0005,-.030)],14,'steel','z').moved(lambda A:A+V(lerp(xi,xo,.80),y+.030,z)))
def real(car,q,yc):
    """for round things in the part of the car that is made longer: drawn in true size about yc"""
    W=car.WARP; ys=np.linspace(-.2,1.4,1601); w=W(ys); return q.moved(lambda A:np.stack([A[:,0],np.interp(float(W(yc))+A[:,1]-yc,w,ys),A[:,2]],1))
def card(car,L,Z,I,h):
    """the inside: like the front door's, but smaller. Armrest, handle, lever, loudspeaker and a narrow pocket"""
    import cockpits as K_; from cabin2 import grille; from cabin import stitch
    H=car.DHI; yg=np.linspace(.40,1.0,601); ZZ=I.ZZ; J=copy.copy(I); J.d=h; J.words=Mesh(); J.sc=lambda z,m=.05:[float(y) for y in yg[H(np.stack([0*yg,yg,0*yg+z],1))<-m]]; W=car.WARP
    x=lambda y,z:Z.x(y,z); run=lambda z,a,b,off=0,n=40:np.array([(x(y,z)-off,y,z) for y in np.linspace(a,b,n)])
    top=J.sc(ZZ(.80)); f=np.array([(x(y,I.topz(I.xs,y)-.030),y,I.topz(I.xs,y)-.030) for y in np.linspace(top[0],top[-1],40)]); h.merge(stitch(f,(-.6,0,.8)))
    a,b=K_.yrange(J,ZZ(.790),.045); K_.patchy(J,a+.006,b-.006,ZZ(.770),ZZ(.806),'pinline',.0050,None,.010,44,8,'steel'); h.merge(tube(run(ZZ(.760),a+.025,b-.025,.0035,44),.0019,6,'ambient'))
    s_=.085; T_=lambda y,z:.0060*(abs(math.cos(math.pi*(float(W(y))+z)/s_))*abs(math.cos(math.pi*(float(W(y))-z)/s_)))**.42; u,v=K_.yrange(J,ZZ(.545),.045); K_.patchy(J,u,v,ZZ(.480),ZZ(.612),'leather2',.007,T_,.020,88,24)
    z=ZZ(.640); ar=lambda y:x(y,z-.008); u,v=K_.yrange(J,z,.055); h.merge(grid(np.array([[(ar(y)+p*(k if p<0 else 1),y,z+q_) for p,q_ in ((.016,-.016),(-.006,-.004),(-.034,.002),(-.032,.0125),(.006,.0165),(.040,.0165))] for y,k in ((y,.25+.75*float(smooth((y-u)/.03)*(1-smooth((y-v+.03)/.03)))) for y in np.linspace(u,v,40))]),'leather')); h.merge(stitch(run(z-.008,u+.03,v-.03,.022,36)+V(0,0,.0232),(0,0,1)))
    p0,p1=.525,.630; zz=z+.030; xs=x((p0+p1)/2,zz); h.merge(tube(crom([(x(p0,zz-.02)+.004,p0-.006,zz-.022),(x(p0,zz)-.026,p0+.004,zz-.002),(xs-.036,lerp(p0,p1,.35),zz),(xs-.036,lerp(p0,p1,.65),zz),(x(p1,zz)-.026,p1-.003,zz-.002),(x(p1,zz-.02)+.004,p1+.006,zz-.022)],6),.0100,14,'leather'))
    ly,lz=.560,ZZ(.722); h.merge(real(car,ell((x(ly,lz)+.002,ly,lz),(.010,.056,.022),'gloss',32,12,3),ly)); h.merge(real(car,box((x(ly,lz)-.009,ly+.006,lz+.001),(.008,.070,.014),'chrome',.0040,4,rz(-.10)),ly))
    sy,sz=.700,.500; g=Mesh(); grille(g,x(sy,sz)-.004,sy,sz,.056); h.merge(real(car,g,sy)); lo=J.sc(I.zbot+.075,.030); K_.stormpocket(J,lo[0]+.004,lo[-1]-.012,I.zbot+.020,.100,'plastic',.030)
def build(car,L,Z,r,I,obj,q):
    from cabin3 import seal
    h=Mesh(); h.merge(L['hind']); h.merge(L['hind_parts']); h.merge(L['panes_glass']['hind']); h.merge(L['hind_card']); seal(h,L['hind_card'],car.DHI,GAP); wall(Z,L['hind_rim'],EDGES,h,aft); h.merge(r.h); card(car,L,Z,I,h); post(car,L,Z,r,q)
    return [obj('hind_R',h.mirrored(),loc=tuple(HINGE*V(-1,1,1))),obj('hind_L',h,loc=tuple(HINGE))]
