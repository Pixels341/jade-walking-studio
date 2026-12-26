"""Cabin, laid out round a driver whose hips sit at H (Jade: thigh .41, shin .44, reach .50 m)."""
from geo import *; from body import top,crest_x,door_sd,HINGE,GAP
from scene import PLANES,control,WHEELC
from controls import door_control,wheel_controls,window,softtop
import bpy
H=V(.370,.235,.475); WC=V(.370,-.020,.862); WT=math.radians(24); WR=.183
RIGHT=V(-1,0,0); UP=V(0,0,1)          # as the driver sees it
# ---------------------------------------------------------------- small helpers
def text(s,size,m,o,right=RIGHT,up=UP,align='CENTER',depth=0):
    """raised lettering: centre point, reading direction, up"""
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.align_x=align; c.align_y='CENTER'; c.resolution_u=2; c.extrude=depth; ob=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(ob); me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); q=Mesh(); right=np.array(right,float); up=np.array(up,float)
    q.add([np.array(o,float)+right*v.co.x+up*v.co.y+np.cross(right,up)*v.co.z for v in me.vertices],[list(p.vertices) for p in me.polygons],m); bpy.data.objects.remove(ob); bpy.data.curves.remove(c); bpy.data.meshes.remove(me); return q
def resample(path,step):
    P=np.array(path,float); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]); n=max(2,int(L[-1]/step)); t=np.linspace(0,L[-1],n+1); return np.stack([np.interp(t,L,P[:,k]) for k in range(3)],1)
def stitch(path,normal,gap=.0085,r=.00085,lift=.0006,m='stitch'):
    """a row of thread: short raised dashes along a path. normal: one direction or one per point"""
    P=resample(path,gap); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.array(normal,float); q=Mesh()
    if N.ndim>1: S=np.linspace(0,1,len(N)); s=np.linspace(0,1,len(P)); N=np.stack([np.interp(s,S,N[:,k]) for k in range(3)],1)
    N=np.broadcast_to(N,P.shape); N=N-T*(N*T).sum(1)[:,None]; N=N/np.maximum(1e-9,np.linalg.norm(N,axis=1))[:,None]; B=np.cross(T,N); h=gap*.31
    for p,t,n,b in zip(P,T,N,B):
        c=p+n*lift; q.add([c-t*h*1.15,c-t*h*.6+b*r,c-t*h*.6+n*r*1.3,c-t*h*.6-b*r,c+t*h*.6+b*r,c+t*h*.6+n*r*1.3,c+t*h*.6-b*r,c+t*h*1.15],[[0,1,2],[0,2,3],[1,4,5,2],[2,5,6,3],[4,7,5],[5,7,6]],m)
    return q
def piping(path,r=.0032,m='leather'): return tube(np.array(path),r,7,m)
class Plane:
    """flat panel to lay controls out on: origin, u (driver's right), v (up), n (out)"""
    def __init__(s,o,u,v): s.o=np.array(o,float); s.u=np.array(u,float)/np.linalg.norm(u); s.v=np.array(v,float); s.v-=s.u*(s.v@s.u); s.v/=np.linalg.norm(s.v); s.n=np.cross(s.u,s.v); s.R=np.stack([s.u,s.v,s.n],1)
    def at(s,a,b,c=0): return s.o+s.u*a+s.v*b+s.n*c
    def box(s,a,b,w,h,d,m,r=.002,c=0,seg=3): return box(s.at(a,b,c),(w,h,d),m,min(r,w*.49,h*.49,d*.49),seg,s.R)
    def turn(s,prof,a,b,n,m): return revolve(prof,n,m,'z').moved(lambda A:A@s.R.T+s.at(a,b))
    def text(s,t,a,b,size,m='ink',c=.0): return text(t,size,m,s.at(a,b,c),s.u,s.v)
    def ring(s,a,b,r0,r1,h,m,n=40): return s.turn([(r0,0),(r0+.0008,h),(r1-.0008,h),(r1,0)],a,b,n,m)
def knob(p,a,b,r,h,q,mark=True,n=40):
    """knurled metal knob with a pointer line"""
    k=48; prof=[(r*1.16,0),(r*1.16,.0025),(r*1.02,.004)]; q.merge(p.turn(prof,a,b,n,'gloss')); A=np.arange(k)/k*2*math.pi; rad=np.where(np.arange(k)%2,r,r*.955)
    G=np.array([[p.at(a+x*math.cos(t),b+x*math.sin(t),z) for t,x in zip(A,rad*f)] for f,z in ((1,.003),(1,h-.0025),(.93,h),(.86,h))]); q.merge(grid(G,'steel',closeu=True)); q.merge(p.turn([(r*.86,h),(r*.80,h-.0012),(.0005,h-.0012)],a,b,n,'gloss'))
    if mark: q.merge(p.box(a,b+r*.62,.0022,r*.42,.0014,'ink',.0004,h-.0008,1))
# ---------------------------------------------------------------- seats
def lathe_loft(rows,m): return grid(np.array(rows),m,closeu=True)
def shell_loops(levels,width,thick,bolster,front,pleat,n=36,p=3.4,wing=.60):
    """closed cross-sections for a cushion: a flat pleated middle between two bolsters"""
    out=[]; tag=[]; X=np.sin(np.linspace(-math.pi/2,math.pi/2,n))
    for v in levels:
        w,t,b=width(v),thick(v),bolster(v); e=(1-np.abs(X)**p)**(1/p); k=smooth((np.abs(X)-wing+.10)/.20)*(1-smooth((np.abs(X)-.86)/.14)*.55); mid=1-smooth((np.abs(X)-wing+.09)/.05); groove=-.0045*np.exp(-((np.abs(X)-wing)/.018)**2)
        f=np.stack([X*w,-(t*.45*e+b*k*e**.4+groove+pleat(v)*mid)+front,np.full(n,v)],1); g=np.stack([X[::-1]*w,t*.55*e[::-1]+front,np.full(n,v)],1)[1:-1]; out.append(np.concatenate([f,g]))
    return np.array(out)
def seat(x0,out):
    """sculpted front seat. out: +1 when the door is on its left"""
    q=Mesh(); lean=math.radians(19); B=rx(-lean); O=V(x0,H[1]+.165,H[2]-.115); back=lambda A:A@B.T+O; tilt=rx(math.radians(-7)); base=V(x0,H[1]-.055,H[2]-.165)
    # --- backrest
    L=np.concatenate([[.012],np.linspace(.03,.62,74),[.636,.646,.650]]); cap=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-.60)/.0525)**2)),math.sqrt(max(0,1-(max(0,.05-v)/.052)**2))); W=pch([0,.12,.30,.46,.58,.65],[.222,.238,.256,.240,.205,.190]); T=pch([0,.2,.45,.65],[.150,.140,.115,.085]); S=pch([0,.12,.30,.48,.60,.65],[.020,.052,.066,.040,.012,0])
    pl=lambda v:.0075*abs(math.sin(math.pi*(v-.085)/.066))**.45*smooth((v-.085)/.01)*(1-smooth((v-.480)/.01)); G=shell_loops(L,lambda v:float(W(v))*(.55+.45*cap(v)),lambda v:float(T(v))*cap(v),lambda v:float(S(v)),.030,pl); n=G.shape[1]; g=grid(G,'leather',closeu=True,flip=True); f=36
    for i in range(len(g.F)):
        u=i%n; v=L[i//n]
        if u<f-1:
            a=abs(math.sin(-math.pi/2+math.pi*(u+.5)/(f-1)))
            if a<.57 and .075<v<.492: g.M[i]='perf'
        elif v>.03: g.M[i]='plastic'
    g.F+=[[k for k in range(n)][::-1],[(len(L)-1)*n+k for k in range(n)]]; g.M+=['leather']*2; q.merge(g.moved(back))
    X=np.sin(np.linspace(-math.pi/2,math.pi/2,f)); col=lambda a:int(np.argmin(np.abs(X-a))); fwd=B@V(0,-1,0)
    for s in (-1,1):
        for a,d in ((.60,.0),): c=col(s*a); q.merge(piping(back(G[3:-6,c]+V(0,.0022,0)),.0030))
        for a in (.665,.535): c=col(s*a); q.merge(stitch(back(G[5:-9,c]),fwd))
        q.merge(stitch(back(np.array([G[k,col(s*.93)] for k in range(4,len(L)-7)])),B@V(s*.7,-.7,0)))
    for v in (.079,.488):
        k=int(np.argmin(np.abs(L-v))); q.merge(piping(back(G[k,col(-.58):col(.58)+1]+V(0,.002,0)),.0026)); q.merge(stitch(back(G[k+(1 if v>.3 else -1),col(-.55):col(.55)+1]),fwd))
    # belt guide, side badge, map pocket on the back
    q.merge(box(back(V(out*.205,-.006,.628)[None])[0],(.052,.030,.016),'plastic',.006,3,B)); q.merge(box(back(V(0,.108,.26)[None])[0],(.330,.012,.260),'fabric',.006,3,B)); q.merge(piping(back(np.array([(x,.114,.392-.018*(1-(x/.165)**2)) for x in np.linspace(-.165,.165,12)])),.004,'fabric'))
    # --- headrest
    hb=back(V(0,.050,.835)[None])[0]; Hh=np.array([[(x*(.131-.010*abs(z)**2)*1.0,y*(.050-.008*z)+(.006*(1-x*x)),z*.102) for x,y in [(np.sign(math.cos(t))*abs(math.cos(t))**.55,np.sign(math.sin(t))*abs(math.sin(t))**.75) for t in np.arange(40)/40*2*math.pi]] for z in np.linspace(-1,1,21)]); r=np.sqrt(np.clip(1-np.abs(np.linspace(-1,1,21))**5,0,1))[:,None]; Hh[...,0]*=.30+.70*r; Hh[...,1]*=.12+.88*r
    h=grid(Hh,'leather',closeu=True,flip=False); 
    for i in range(len(h.F)):
        c=np.mean([h.P[a] for a in h.F[i]],0)
        if c[1]<0 and abs(c[0])<.080 and abs(c[2])<.062: h.M[i]='perf'
    h.F+=[list(range(40)),[20*40+k for k in range(40)]]; h.M+=['leather']*2; q.merge(h.moved(lambda A:A@B.T+hb))
    e=[( .083*math.copysign(abs(math.cos(t))**.35,math.cos(t)),-.0535,.065*math.copysign(abs(math.sin(t))**.35,math.sin(t))) for t in np.linspace(0,2*math.pi,49)]; q.merge(piping((np.array(e)*V(1,.93,1))@B.T+hb,.0026)); q.merge(stitch((np.array(e)*V(1.07,.92,1.09))@B.T+hb,fwd)); q.merge(text('JADE',.022,'stitch',B@V(0,-.0530,.0)+hb,V(1,0,0),B@UP,depth=.0006))
    for s in (-1,1): q.merge(tube(back(np.array([(s*.058,.055,.625),(s*.058,.055,.745)])),.0062,14,'chrome')); q.merge(revolve([(.013,0),(.013,.006),(.0075,.008)],16,'plastic','z').moved(lambda A:back(A+V(s*.058,.050,.648))))
    # --- cushion, same recipe laid flat (its length runs front to back)
    C=np.concatenate([[.006],np.linspace(.02,.485,58),[.497,.504,.507]]); cc=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-.445)/.0635)**2)),math.sqrt(max(0,1-(max(0,.03-v)/.031)**2))); W2=pch([0,.2,.4,.507],[.235,.262,.262,.235]); S2=pch([0,.1,.3,.45,.507],[.018,.040,.045,.030,.010]); pl2=lambda v:.0065*abs(math.sin(math.pi*(v-.100)/.066))**.45*smooth((v-.10)/.01)*(1-smooth((v-.430)/.01))
    K=shell_loops(C,lambda v:float(W2(v))*(.6+.4*cc(v)),lambda v:.135*cc(v),lambda v:float(S2(v)),0,pl2); lay=lambda A:np.stack([A[:,0],.250-A[:,2],-A[:,1]],1)@tilt.T+base; g=grid(K,'leather',closeu=True,flip=False); n=K.shape[1]
    for i in range(len(g.F)):
        u=i%n; v=C[i//n]
        if u<f-1 and abs(math.sin(-math.pi/2+math.pi*(u+.5)/(f-1)))<.57 and .09<v<.44: g.M[i]='perf'
    g.F+=[list(range(n)),[(len(C)-1)*n+k for k in range(n)]]; g.M+=['leather']*2; q.merge(g.moved(lay)); upw=tilt@UP
    for s in (-1,1):
        q.merge(piping(lay(K[4:-4,col(s*.60)]+V(0,.0022,0)),.0030)); q.merge(stitch(lay(K[5:-5,col(s*.665)]),upw)); q.merge(stitch(lay(K[5:-5,col(s*.535)]),upw))
    k=int(np.argmin(np.abs(C-.437))); q.merge(piping(lay(K[k,col(-.58):col(.58)+1]+V(0,.002,0)),.0026)); q.merge(stitch(lay(K[k+2,col(-.55):col(.55)+1]),upw))
    # --- frame, switches, rails, buckle, belt
    q.merge(box((x0,H[1]-.045,H[2]-.262),(.440,.430,.070),'plastic',.018,4)); sx=x0+out*.262; P=Plane((sx,H[1]-.06,H[2]-.225),(0,out,0),UP); q.merge(P.box(0,0,.300,.070,.030,'plastic',.012,.0))
    _n='' if out>0 else '_p'; control('seatmove'+_n,P.box(-.035,.006,.070,.013,.012,'steel',.005,.018),P.at(-.035,.006,.018),P.v,'push',.004); control('seatmove_2'+_n,P.box(.030,.008,.014,.034,.012,'steel',.005,.018),P.at(.030,.008,.018),P.v,'push',.004); control('seatmove_3'+_n,P.turn([(.013,.013),(.013,.020),(.0005,.021)],.075,.005,24,'steel'),P.at(.075,.005,.013),-P.n); q.merge(P.ring(.075,.005,.0135,.0165,.0185,'gloss',24))
    for s in (-1,1): q.merge(box((x0+s*.165,H[1]-.03,.214),(.032,.480,.016),'steel',.004)); q.merge(box((x0+s*.165,H[1]-.03,.224),(.014,.500,.010),'satin',.003))
    bx=x0-out*.268; q.merge(tube([(bx,H[1]+.10,.255),(bx-out*.004,H[1]+.075,.34),(bx-out*.004,H[1]+.055,.415)],[.010,.010,.011],10,'plastic')); q.merge(box((bx-out*.004,H[1]+.048,.440),(.022,.046,.062),'plastic',.007,4,rx(.3))); q.merge(box((bx-out*.004,H[1]+.040,.470),(.014,.030,.006),'red',.002,2,rx(.3)))
    top_=back(V(out*.232,.004,.632)[None])[0]; low=V(x0+out*.300,H[1]+.155,.235); strap=crom([low,lerp(low,top_,.45)+V(out*.012,-.015,0),top_+V(out*.004,-.006,-.02),top_+V(-out*.004,.03,.012),top_+V(out*.018,.13,-.10)],8); T1=np.gradient(strap,axis=0); T1/=np.linalg.norm(T1,axis=1)[:,None]; wd=np.cross(T1,V(out,0,0)); wd/=np.linalg.norm(wd,axis=1)[:,None]
    th=np.cross(wd,T1); q.merge(grid(np.array([[p+w*a+t*b for a,b in ((-.023,-.0008),(.023,-.0008),(.023,.0008),(-.023,.0008))] for p,w,t in zip(strap,wd,th)]),'belt',closeu=True))
    m=strap[12]; R=np.stack([wd[12],T1[12],th[12]],1); q.merge(box(m,(.054,.030,.005),'steel',.002,2,R)); q.merge(box(m+T1[12]*.030,(.030,.036,.0035),'chrome',.0015,2,R)); q.merge(box(low,(.050,.040,.030),'plastic',.008)); return q
def rear_seats():
    q=Mesh()
    for s in (-1,1):
        x0=s*.335; L=np.concatenate([[.004],np.linspace(.02,.36,34),[.372,.378]]); cap=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-.33)/.051)**2)),math.sqrt(max(0,1-(max(0,.03-v)/.031)**2))); pl=lambda v:.006*abs(math.sin(math.pi*(v-.05)/.062))**.45*smooth((v-.05)/.01)*(1-smooth((v-.30)/.01))
        f=36; B=rx(math.radians(-12)); G=shell_loops(L,lambda v:.250*(.7+.3*cap(v)),lambda v:.110*cap(v),lambda v:.018,0,pl); n=G.shape[1]; bk=lambda A:A@B.T+V(x0,.835,.605)
        C=np.concatenate([[.004],np.linspace(.02,.235,22),[.246,.250]]); cc=lambda v:min(1,math.sqrt(max(0,1-(max(0,v-.20)/.053)**2)),math.sqrt(max(0,1-(max(0,.03-v)/.031)**2))); K=shell_loops(C,lambda v:.250*(.7+.3*cc(v)),lambda v:.16*cc(v),lambda v:.016,0,lambda v:.005*abs(math.sin(math.pi*(v-.05)/.05))**.45*smooth((v-.05)/.01)*(1-smooth((v-.20)/.01))); fl=lambda A:np.stack([A[:,0]+x0,.880-A[:,2],.635-A[:,1]],1)
        X=np.sin(np.linspace(-math.pi/2,math.pi/2,f)); col=lambda a:int(np.argmin(np.abs(X-a)))
        for A,mv,lv,flip,nn in ((G,bk,L,True,B@V(0,-1,0)),(K,fl,C,False,UP)):
            g=grid(A,'leather',closeu=True,flip=flip)
            for i in range(len(g.F)):
                if i%n<f-1 and abs(math.sin(-math.pi/2+math.pi*(i%n+.5)/(f-1)))<.57 and .045<lv[i//n]<lv[-1]-.075: g.M[i]='perf'
            g.F+=[list(range(n)),[(len(lv)-1)*n+k for k in range(n)]]; g.M+=['leather']*2; q.merge(g.moved(mv))
            for c in (-.60,.60): q.merge(piping(mv(A[3:-3,col(c)]+V(0,.002,0)),.003)); q.merge(stitch(mv(A[4:-4,col(c*1.11)]),nn))
        q.merge(box((x0-s*.21,.700,.665),(.020,.044,.040),'plastic',.006)); q.merge(box((x0-s*.21,.690,.687),(.012,.026,.005),'red',.0015))
    q.merge(box((0,.755,.640),(.150,.24,.09),'plastic',.02,4)); q.merge(Plane((0,.70,.686),RIGHT,V(0,-1,0)).ring(0,0,.031,.037,.004,'steel')); q.merge(Plane((0,.70,.686),RIGHT,V(0,-1,0)).turn([(.031,.001),(.0005,.001)],0,0,36,'rubber')); q.merge(box((0,.815,.80),(.125,.07,.32),'leather',.03,4,rx(math.radians(-12)))); return q
# ---------------------------------------------------------------- steering wheel, built flat (x = driver's right, y = up) then tilted
def wheel():
    q=Mesh(); N=112; a=np.arange(N)/N*2*math.pi; rad=lambda t:WR*(1-.055*smooth((-math.cos(t)-.74)/.2)); fat=lambda t:1+.16*math.exp(-((abs(math.sin(t))-.985)/.05)**2)*(math.cos(t)>-.1)+.10*math.exp(-((abs(((t+math.pi)%(2*math.pi))-math.pi)-1.02)/.16)**2)
    P=np.array([[((rad(t)+.0158*fat(t)*math.cos(b)*1.0)*math.sin(t),(rad(t)+.0158*fat(t)*math.cos(b))*math.cos(t),.0170*fat(t)*math.sin(b)) for b in np.arange(20)/20*2*math.pi] for t in a]); g=grid(P,'leather',closeu=True,closev=True)
    for i in range(len(g.F)):
        t=a[i//20]; d=abs(((t+math.pi)%(2*math.pi))-math.pi)
        if .85<d<2.05: g.M[i]='perf'
        if d<.052: g.M[i]='stitch' if False else 'red'
    q.merge(g)
    for d in (.85,2.05,.052):
        for s in (-1,1): t=s*d; q.merge(tube(np.array([((rad(t)+.0161*fat(t)*math.cos(b))*math.sin(t),(rad(t)+.0161*fat(t)*math.cos(b))*math.cos(t),.0173*fat(t)*math.sin(b)) for b in np.linspace(0,2*math.pi,21)]),.0012,5,'satin'))
    # cross-stitch along the inside of the rim
    for t in np.arange(0,2*math.pi,.034):
        for k in (-1,1):
            f=lambda b,u:V((rad(u)+.0163*fat(u)*math.cos(b))*math.sin(u),(rad(u)+.0163*fat(u)*math.cos(b))*math.cos(u),.0175*fat(u)*math.sin(b)); q.merge(tube([f(math.pi+.24*k,t),f(math.pi,t+.008),f(math.pi-.24*k,t+.016)],.00075,4,'stitch',cap=False))
    # hub, airbag cover seam, badge
    F=Plane((0,-.004,0),(1,0,0),(0,1,0)); hub=[(.064,.034),(.050,.052),(-.050,.052),(-.064,.034),(-.052,-.052),(-.026,-.066),(.026,-.066),(.052,-.052)]; pad=crom(hub,6,True); rows=[]
    for sc,z in ((1.10,-.030),(1.12,-.004),(1.05,.016),(.95,.0265),(.80,.0315),(.55,.0345),(.25,.0355)): rows.append([(x*sc,y*sc-.004,z) for x,y in pad])
    g=grid(np.array(rows),'leather',closeu=True); g.F.append([6*len(pad)+k for k in range(len(pad))]); g.M.append('leather'); q.merge(g); q.merge(tube(np.array([(x*.985,y*.985-.004,.0235) for x,y in pad]+[(pad[0][0]*.985,pad[0][1]*.985-.004,.0235)]),.0011,5,'shut',cap=False))
    q.merge(stitch(np.array([(x*.74,y*.74-.004,.0328) for x,y in pad]),(0,0,1),.007)); hx=[(.0235*math.sin(k*math.pi/3),.0235*math.cos(k*math.pi/3)) for k in range(6)]; q.merge(prism(hx,(0,1,2),.0345,.0382,'chrome',.0012)); q.merge(prism([(x*.80,y*.80) for x,y in hx],(0,1,2),.0375,.0386,'gloss')); q.merge(text('J',.026,'chrome',(0,-.0003,.0388),(1,0,0),(0,1,0),depth=.0006))
    # spokes, bezels and thumb buttons
    for s in (-1,1):
        sp=[(.050,.030),(.100,.026),(.158,.022),(.172,.010),(.172,-.014),(.150,-.022),(.100,-.028),(.054,-.030)]; q.merge(prism([(s*x,y) for x,y in sp],(0,1,2),-.012,.006,'satin',.004)); bz=[(.066,.026),(.098,.024),(.146,.019),(.152,.006),(.146,-.012),(.100,-.021),(.068,-.024)]; q.merge(prism([(s*x,y) for x,y in bz],(0,1,2),.004,.0105,'steel',.0022)); q.merge(prism([(s*(.108+(x-.108)*.90),y*.86) for x,y in bz],(0,1,2),.008,.0118,'gloss',.0012))
        p=Plane((s*.108,0,.0118),(1,0,0),(0,1,0)); q.merge(p.ring(0,.001,.0118,.0138,.0016,'steel',28)); B=p.turn([(.0112,.0022),(.0005,.0030)],0,.001,24,'button'); B.merge(p.text('OK' if s<0 else 'M',0,.001,.0078,c=.0033)); WHEELC.append(('radio_2' if s<0 else 'mute',B,p.at(0,.001,.002)))
        for dx,dy,w,h,t in ((0,.0165,.018,.0085,'+' if s<0 else 'SET'),(0,-.0150,.018,.0075,'-' if s<0 else 'RES'),(-.0235,.002,.0085,.018,'<' if s<0 else 'I'),(.0235,.002,.0085,.018,'>' if s<0 else 'O')): B=p.box(dx,dy,w,h,.0038,'button',.0016,.0012); B.merge(p.text(t,dx,dy-.0003,.0062 if len(t)<2 else .0046,c=.0034)); WHEELC.append(({'+':'volup','-':'voldown','<':'prev_2','>':'next_2','SET':'cset','RES':'cres','I':'con','O':'coff'}[t],B,p.at(dx,dy,.0012)))
        B=prism([(s*x,y) for x,y in [(.100,.062),(.128,.070),(.140,.040),(.140,-.006),(.108,-.006)]],(0,1,2),-.036,-.031,'steel',.0015); B.merge(text('+' if s>0 else '-',.022,'ink',(s*.122,.040,-.0305),(1,0,0),(0,1,0))); WHEELC.append(('shiftup' if s>0 else 'shiftdown',B,(s*.122,.036,-.033)))      # shift paddles
    for s in (-1,1): q.merge(prism([(s*.010,-.060),(s*.026,-.060),(s*.036,-.172),(s*.018,-.172)],(0,1,2),-.012,.006,'steel',.0035))
    q.merge(prism([(-.024,-.058),(.024,-.058),(.030,-.120),(-.030,-.120)],(0,1,2),-.016,-.004,'satin',.003)); q.merge(tube([(0,0,-.02),(0,0,-.06)],[.050,.044],24,'plastic')); return q
# ---------------------------------------------------------------- dashboard
CTRL=[(-.800,1.040,1),(-.66,1.040,.9),(-.52,1.028,.8),(-.42,1.004,.6),(-.375,.968,.4),(-.362,.920,.3),(-.385,.868,.2),(-.400,.800,.1),(-.440,.700,0),(-.520,.610,0),(-.62,.56,0)]
def dash(x,t,off=0):
    """point on the dashboard: x across, t down the profile (0 at the windscreen, 10 at the footwell)"""
    f=lambda t:crom_at([(y-.045*(x/.742)**2,z-.022*k*(x/.742)**2) for y,z,k in CTRL],t); y,z=f(t); a=f(min(10,t+.02)); b=f(max(0,t-.02)); d=V(a[0]-b[0],a[1]-b[1]); d/=np.linalg.norm(d); return V(x,y+off*-d[1],z+off*d[0])
def crom_at(P,t):
    P=np.array(P,float); i=int(min(len(P)-2,max(0,math.floor(t)))); u=t-i; g=lambda j:P[j] if 0<=j<len(P) else (2*P[0]-P[1] if j<0 else 2*P[-1]-P[-2]); a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); return .5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3)
def vent(q,o,r):
    """round air vent with angled vanes, a knurled ring and a centre tab"""
    p=Plane(o,RIGHT,UP); q.merge(p.turn([(r+.013,-.012),(r+.013,.004),(r+.010,.0085),(r+.004,.0085),(r+.002,.004),(r,-.016)],0,0,44,'steel')); q.merge(p.turn([(r,-.022),(.0005,-.022)],0,0,40,'shut'))
    for k in np.arange(-2,3): h=k*r*.36; w=2*math.sqrt(max(0,r*r-h*h))-.002; q.merge(box(p.at(0,h,-.006),(w,.0032,.014),'satin',.0014,2,p.R@rx(-.45)))
    for k in (-1,0,1): h=k*r*.5; w=2*math.sqrt(r*r-h*h)-.004; q.merge(p.box(h,0,.0018,w,.008,'satin',.0008,-.014,1))
    q.merge(p.box(0,0,.017,.010,.010,'gloss',.003,-.001)); q.merge(p.box(0,0,.0022,.006,.002,'chrome',.0005,.0045,1))
    for k in range(40): t=k/40*2*math.pi; q.merge(p.box((r+.0135)*math.cos(t),(r+.0135)*math.sin(t),.0014,.0014,.008,'satin',.0004,.0,1))
def build(L,obj):
    q=Mesh(); O=[]; one=Mesh()          # q is mirrored to the other side at the end, one is not
    ck=crom([(0,-.835),(.30,-.825),(.56,-.785),(.715,-.70),(.752,-.55),(.756,-.2),(.752,.3),(.735,.62),(.690,.80),(.60,.865),(.30,.875),(0,.875)],6)
    # ---- one lining runs round the whole cabin; the part inside the door outline becomes the door panel
    lv=[(0,0,.004),(.010,-.006,.003),(.024,-.014,0),(.05,-.018,0),(.085,-.020,0),(.118,-.022,0),(.124,-.028,0),(.160,-.034,0),(.20,-.050,0),(.232,-.066,0),(.25,-.068,0),(.262,-.058,0),(.30,-.040,0),(.40,-.030,0),(.52,-.032,0),(.62,-.036,0),(.72,-.040,0),(.84,-.044,0)]; G=[]
    for dz,dx,up in lv:
        r=[]
        for x,y in ck:
            z=float(top(x,y))+.004-dz+up; n=V(x,y*.35,0); n/=max(1e-6,np.linalg.norm(n)); arm=smooth((x-.55)/.15)*smooth((y+.62)/.2)*(1-smooth((y-.55)/.15)); d=dx*(.35+.65*arm); r.append((max(0,x+n[0]*d),y+n[1]*d,max(.195,z)))
        G.append(r)
    g=grid(np.array(G),'leather',flip=True); w=len(ck)-1; mats=['leather']*5+['steel']+['carbon']*2+['leather']*4+['plastic']*3+['carpet']*2
    for i in range(len(g.F)): g.M[i]=mats[i//w]
    sl=g.where(lambda c:(c[:,0]>.60)&(np.abs(c[:,1])<1.0)); ins,rest=g.split(lambda P:door_sd(P)+GAP,sl); strip,_=g.split(lambda P:door_sd(P)-GAP,rest); card=g.copy(ins); g.drop(ins); g.drop(strip); g.clean()
    from parts import Skin,ell
    A=np.array(card.P+g.P); A=A[(A[:,0]>.60)&(np.abs(A[:,1])<1.0)]; inner=Skin(A[:,[1,2,0]],1)
    from mathutils.bvhtree import BVHTree
    tree=BVHTree.FromPolygons([tuple(p) for p in card.P]+[tuple(p) for p in g.P],[list(f) for f in card.F]+[[i+len(card.P) for i in f] for f in g.F])
    def px(y,z):
        h=tree.ray_cast((.45,float(y),float(z)),(1,0,0))[0]; return h.x if h else float(inner(y,z)[0])
    def wall(edges,steps,out):
        """closes the gap between the outer skin and the inner panel along the door outline"""
        x1=inner(edges[:,:,1].ravel(),edges[:,:,2].ravel()).reshape(-1,2)
        for (a,b),xs in zip(edges,x1):
            prev=[b,a]
            for f,off,mt in steps:
                w=[lerp(b[0],xs[1],f)+off,lerp(a[0],xs[0],f)+off]; nxt=[V(w[0],b[1],b[2]),V(w[1],a[1],a[2])]; out.add([prev[0],prev[1],nxt[1],nxt[0]],[[0,1,2,3]],mt); prev=nxt
    wall(L['body_rim'],((0,-.022,'paint'),(1,.030,'paint'),(1,0,'rubber')),q)
    # ================================================================ doors
    d=Mesh(); d.merge(L['door']); d.merge(L['door_parts']); d.merge(card); wall(L['door_rim'],((0,-.014,'paint'),(1,.018,'paint'),(1,0,'plastic')),d); IN=V(-1,0,0)
    run=lambda z,y0,y1,off=0,n=40:np.array([(px(y,z)-off,y,z) for y in np.linspace(y0,y1,n)])
    zb=lambda y,dz:float(top(.75,y))+.004-dz                                    # height measured from the belt line
    follow=lambda dz,y0,y1,off=0,n=60:np.array([(px(y,zb(y,dz))-off,y,zb(y,dz)) for y in np.linspace(y0,y1,n)])
    for dz in (.030,.038): d.merge(stitch(follow(dz,-.62,.70),(-.6,0,.8)))
    for dz in (.110,): d.merge(stitch(follow(dz,-.62,.72),IN))
    d.merge(tube(follow(.128,-.62,.735,.0016),.0021,6,'ambient')); d.merge(stitch(follow(.258,-.55,.60,.002),(-.7,0,.7)))
    # armrest pad and switches
    ar=lambda y:px(y,.795); pad=np.array([[(ar(y)+a,y,.8030+b) for a,b in ((.016,-.016),(-.006,-.004),(-.014,.004),(-.010,.0135),(.010,.0165),(.040,.0165))] for y in np.linspace(-.02,.60,30)]); pg=grid(pad,'leather',flip=False); d.merge(pg); d.merge(stitch(np.array([(ar(y)-.004,y,.8182) for y in np.linspace(.0,.58,40)]),UP))
    sw=Plane((ar(-.13)-.004,-.130,.812),(-1,0,0),(0,-1,0)); d.merge(sw.box(-.022,0,.070,.215,.016,'gloss',.007,-.004))
    for a,b,n,o in ((-.036,.030,'win_l','win_r'),(-.012,.030,'win_r','win_l'),(-.036,-.004,'win_l_2','win_r_2'),(-.012,-.004,'win_r_2','win_l_2')): B=box(sw.at(a,b,.0062),(.017,.026,.007),'button',.0025,3,sw.R@rx(-.16)); B.merge(sw.box(a,b-.0085,.008,.0012,.0012,'ink',.0003,.0095,1)); door_control(n,B,sw.at(a,b,.0062),-sw.n,other=o)
    d.merge(sw.turn([(.0125,.004),(.0125,.0055),(.009,.0062)],-.024,.075,24,'steel')); B=sw.turn([(.0055,.006),(.0068,.0125),(.0005,.0140)],-.024,.075,18,'button'); door_control('mirrors',B,sw.at(-.024,.075,.009),sw.n,'turn',.5); words=Mesh(); words.merge(sw.text('L   R',-.024,.052,.007,c=.0045)); B=sw.box(-.024,-.040,.030,.014,.006,'button',.0025,.0055); B.merge(sw.box(-.024,-.0485,.012,.0016,.0012,'lampr',.0004,.0060,1)); door_control('lock',B,sw.at(-.024,-.040,.0055),-sw.n,words=sw.text('LOCK',-.024,-.0405,.0058,c=.0088))
    # pull handle, release lever, latch
    y0,y1,z0=.215,.395,.800
    d.merge(tube(crom([(px(y0,z0-.03)+.004,y0-.012,z0-.030),(px(y0,z0)-.030,y0+.004,z0-.004),(px(.27,z0)-.040,.27,z0),(px(.34,z0)-.040,.34,z0),(px(y1,z0)-.030,y1-.004,z0-.004),(px(y1,z0-.03)+.004,y1+.012,z0-.030)],6),.0108,14,'leather')); 
    for y in (y0+.002,y1-.002): d.merge(revolve([(.0135,-.006),(.0142,0),(.0135,.006)],20,'steel','y').moved(lambda A:A+V(px(y,z0)-.026,y,z0-.007)))
    ry0=.015; d.merge(ell((px(ry0,.875)+.002,ry0,.875),(.010,.068,.026),'gloss',32,12,3)); door_control('release',box((px(ry0,.875)-.010,ry0+.008,.877),(.009,.086,.017),'chrome',.0044,4,rz(-.10)),(px(ry0,.875)-.004,ry0-.034,.877),UP,'lever',.34)
    # speaker, tweeter, map pocket, step lamp, reflector
    def grille(y,z,r,m=d):
        x=px(y,z)-.004; P=Plane((x,y,z),(0,1,0),UP); P.n=IN; P.R=np.stack([P.u,P.v,P.n],1); m.merge(revolve([(r,-.006),(r,.004),(r-.004,.007),(r-.008,.004)],44,'steel','z').moved(lambda A:A@P.R.T+P.o)); m.merge(revolve([(r-.007,.003),(r*.55,.0065),(.0005,.0085)],40,'speaker','z').moved(lambda A:A@P.R.T+P.o)); return P
    grille(-.47,.450,.082); grille(-.560,.925,.021)
    pk=np.array([[(px(y,z0_)-o*smooth((y+.36)/.06)*(1-smooth((y-.56)/.06)),y,z0_) for z0_,o in ((.320,.002),(.330,.034),(.400,.050),(.452,.054),(.458,.050),(.452,.046),(.400,.040),(.36,.02))] for y in np.linspace(-.36,.62,46)]); d.merge(grid(pk,'plastic',flip=False)); d.merge(stitch(np.array([(px(y,.452)-.0545,y,.448) for y in np.linspace(-.28,.54,50)]),IN))
    d.merge(box((px(.66,.36)-.004,.660,.360),(.010,.060,.022),'red',.004)); d.merge(box((.800,.786,.72),(.050,.012,.085),'steel',.003)); q.merge(box((.800,.809,.72),(.040,.012,.060),'steel',.003))
    for z in (.42,.80): q.merge(box((.800,-.690,z),(.060,.030,.070),'steel',.006))
    O.append(obj('door_R',d.mirrored(),loc=tuple(HINGE*V(-1,1,1)))); d.merge(words); O.append(obj('door_L',d,loc=tuple(HINGE))); q.merge(g)
    # ================================================================ floor, mats, sills
    q.merge(box((.40,-.02,.190),(.80,1.72,.03),'carpet',.005)); mat=[(.165,-.600),(.560,-.600),(.625,-.52),(.625,-.02),(.600,.0),(.180,.0),(.155,-.03)]
    q.merge(prism(mat,(0,1,2),.204,.2125,'carpet',.003)); e=np.array([(x,y,.2125) for x,y in mat+mat[:1]]); q.merge(piping(e,.0042,'leather')); c=V(.39,-.30,0); q.merge(stitch((e-c)*V(.955,.965,1)+c,UP)); q.merge(prism([(.250,-.50),(.520,-.50),(.520,-.20),(.250,-.20)],(0,1,2),.211,.2150,'rubber',.0015))
    for k in range(13): q.merge(box((.385,-.482+.022*k,.2160),(.235,.0075,.0035),'rubber',.0014,2))
    for s in (-1,1): one.merge(text('JADE',.040,'stitch',(s*.39,-.120,.2133),(-1,0,0),(0,-1,0),depth=.0005))
    q.merge(prism([(.20,.52),(.60,.52),(.60,.62),(.20,.62)],(0,1,2),.204,.212,'carpet',.003))
    # ================================================================ dashboard skin
    tt=np.concatenate([np.linspace(0,4,17),np.linspace(4.12,7,25),np.linspace(7.2,10,13)]); X=np.concatenate([np.linspace(0,.70,30),[.715,.73,.742]]); D=np.array([[dash(x,t) for x in X] for t in tt]); g=grid(D,'leather',flip=True); w=len(X)-1
    for i in range(len(g.F)):
        t=(tt[i//w]+tt[i//w+1])/2; g.M[i]='suede' if t<3.4 else 'leather' if t<5.30 else 'carbon' if t<6.60 else 'leather' if t<8 else 'plastic'
    q.merge(g); xs=np.linspace(0,.722,50); nrm=lambda t:np.array([dash(x,t,1)-dash(x,t) for x in xs])
    for t in (3.32,3.50): q.merge(stitch(np.array([dash(x,t) for x in xs]),nrm(t)))
    q.merge(piping([dash(x,3.41,-.0012) for x in xs],.0026,'leather'))
    for t,r,m in ((5.30,.0024,'chrome'),(6.62,.0024,'chrome'),(6.74,.0020,'ambient')): q.merge(tube(np.array([dash(x,t,.0008) for x in xs[2:]]),r,6,m))
    q.merge(stitch(np.array([dash(x,7.25) for x in xs[8:]]),nrm(7.25)[8:]))
    # windscreen vent, sun sensor
    one.merge(box((0,-.735,1.0400),(1.02,.034,.010),'gloss',.004)); [q.merge(box((x,-.735,1.0462),(.0032,.028,.0035),'satin',.001,1)) for x in np.arange(.006,.50,.0115)]; one.merge(ell((0,-.640,1.042),(.012,.012,.007),'gloss',18,8)); 
    vent(q,dash(.655,5.95,.013),.0345)
    # ---- screen, with a frame and a control strip
    SC=Plane((0,-.3400,.874),RIGHT,V(0,-.10,1)); one.merge(SC.box(0,-.004,.236,.150,.020,'gloss',.009,-.012,4)); one.merge(SC.ring(0,0,.0001,.0002,.0001,'gloss',4)); fr=[(s*.1185,t*.0755) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
    one.add([SC.at(-.105,-.0480,.0002),SC.at(.105,-.0480,.0002),SC.at(.105,.0660,.0002),SC.at(-.105,.0660,.0002)],[[0,1,2,3]],'screen'); PLANES['screen']=(SC.at(-.105,-.0480),SC.u*.210,SC.v*.114)
    for k,t in enumerate(('MAP','HOME','<<','>>','PHONE')): a=-.076+.038*k; B=SC.box(a,-.0640,.031,.0135,.006,'button',.002,.0006); B.merge(SC.text(t,a,-.0642,.0068,c=.0038)); control(('map','home','prev','next','phone')[k],B,SC.at(a,-.064,.0006),-SC.n)
    # ---- centre stack down to the console
    a0=V(-.383,.800); b0=V(-.335,.600); dirv=(a0-b0)/np.linalg.norm(a0-b0); ST=Plane((0,-.359,.700),RIGHT,V(0,dirv[0],dirv[1])); prof=[(-.383,.806),(-.359,.700),(-.333,.592),(-.330,.560),(-.46,.560),(-.46,.80)]; q.merge(prism(prof,(1,2,0),0,.123,'plastic',.004)); one.merge(ST.box(0,0,.226,.196,.006,'gloss',.004,.0014))
    for s in (-1,1): one.merge(tube([ST.at(s*.1165,.100,.004),ST.at(s*.1165,-.105,.004)],.0032,8,'chrome')); vent(one,ST.at(s*.058,.052,.006),.0330)
    B=ST.box(0,.052,.020,.030,.008,'button',.003,.004); B.merge(prism([(-.0085,.0),(.0085,.0),(0,.0145)],(0,1,2),0,.0008,'lampr').moved(lambda A:A@ST.R.T+ST.at(0,.0455,.0082))); B.merge(ST.text('!',0,.0512,.0095,c=.0092)); control('hazard',B,ST.at(0,.052,.004),-ST.n)
    one.merge(ST.box(0,-.022,.120,.034,.004,'dial',.003,.0045)); one.add([ST.at(-.057,-.0365,.0068),ST.at(.057,-.0365,.0068),ST.at(.057,-.0075,.0068),ST.at(-.057,-.0075,.0068)],[[0,1,2,3]],'climate'); PLANES['climate']=(ST.at(-.057,-.0365),ST.u*.114,ST.v*.029)
    for s in (-1,1): B=Mesh(); knob(Plane(ST.at(s*.0865,-.022,.0045),ST.u,ST.v),0,0,.0165,.0165,B); control('temp_l' if s<0 else 'temp_r',B,ST.at(s*.0865,-.022,.0045),ST.n,'turn',.45)
    lab=('SEAT L','A/C','AUTO','MODE','DEF','SEAT R')
    for k,t in enumerate(lab): a=-.0875+.035*k; B=box(ST.at(a,-.0640,.0060),(.0305,.0165,.007),'button',.0022,3,ST.R@rx(-.10)); B.merge(ST.text(t,a,-.0632,.0062,c=.0102)); B.merge(ST.box(a,-.0705,.012,.0013,.0010,'lampb',.0003,.0094,1)); control(('seat_l','ac','auto','mode','def','seat_r')[k],B,ST.at(a,-.064,.006),-ST.n)
    # rocker switches with guards
    for k,t in enumerate(('SPORT','ESC','TOP','P')): a=-.0525+.035*k; B=box(ST.at(a,-.0885,.0095),(.0165,.0195,.012),'steel',.003,3,ST.R@rx(.28)); B.merge(ST.text(t,a,-.0895,.0048,'shut',.0164)); B.merge(ST.box(a,-.0825,.0060,.0012,.0008,'lampb',.0003,.0168,1)); control(('sport','esc','top','park')[k],B,ST.at(a,-.0885,.0050),RIGHT,'flip',.30); [one.merge(ST.box(a+s*.0125,-.0885,.0024,.022,.014,'chrome',.0011,.009,2)) for s in (-1,1)]
    # ================================================================ console
    sec=pch([-.62,-.30,.10,.60,.80],[.60,.555,.545,.570,.545]); Yc=np.linspace(-.62,.80,36); T=np.array([[(0,y,sec(y)),(.072,y,sec(y)),(.088,y,sec(y)-.003),(.100,y,sec(y)-.014),(.106,y,sec(y)-.034),(.110,y,sec(y)-.060),(.124,y,.40),(.130,y,.33),(.136,y,.20)] for y in Yc]); g=grid(T,'leather'); 
    for i in range(len(g.F)): g.M[i]=('plastic','plastic','leather','leather','leather','leather','carpet','carpet')[i%8]
    q.merge(g); side=lambda k,off=0:np.array([T[j,k]+V(off,0,0) for j in range(9,36)]); q.merge(stitch(side(3,.0005),(.7,0,.7))); q.merge(tube(side(5,.0008),.0022,6,'chrome')); q.merge(tube(side(6,.0006),.0018,6,'ambient'))
    TP=lambda y,off=0:Plane((0,y,float(sec(y))+off),RIGHT,V(0,-1,0)); one.merge(prism([(-.074,-.325),(.074,-.325),(.074,.158),(-.074,.158)],(0,1,2),.548,.5595,'carbon',.002).moved(lambda A:A+np.stack([0*A[:,0],0*A[:,0],np.maximum(0,sec(A[:,1])-.5475)],1))); hz=lambda y:max(.5595,float(sec(y))+.012)
    q.merge(tube(np.array([(.0755,y,hz(y)-.002) for y in np.linspace(-.325,.158,16)]),.0020,6,'chrome'))
    # shifter: frame, pleated boot, collar, knob with the pattern on top
    sy=-.190; bz=float(sec(sy))+.0125; one.merge(prism([(.048*math.copysign(abs(math.cos(t))**.5,math.cos(t)),sy+.058*math.copysign(abs(math.sin(t))**.5,math.sin(t))) for t in np.arange(40)/40*2*math.pi],(0,1,2),bz-.004,bz+.0035,'chrome',.0015)); rows=[]
    for j,(h,r) in enumerate(((.002,.90),(.008,.93),(.014,.80),(.020,.83),(.026,.68),(.033,.70),(.040,.54),(.048,.55),(.056,.40),(.064,.38),(.072,.28),(.078,.26))): rows.append([(r*.045*math.copysign(abs(math.cos(t))**(.55+.4*h/.078),math.cos(t))*(1+.03*math.sin(6*t)),sy-.0+.004*h/.078+r*.055*math.copysign(abs(math.sin(t))**(.55+.4*h/.078),math.sin(t)),bz+h) for t in np.arange(40)/40*2*math.pi])
    one.merge(grid(np.array(rows),'leather',closeu=True)); one.merge(stitch([(0,sy+.055*.9,bz+.004),(0,sy+.050*.8,bz+.018),(0,sy+.040*.68,bz+.036),(0,sy+.055*.4,bz+.056),(0,sy+.016,bz+.076)],(0,1,.5),.006)); K=lambda pr,m,n=28:one.merge(revolve(pr,n,m,'z').moved(lambda A:A+V(0,sy+.004,bz)))
    K([(.0135,.074),(.0150,.078),(.0150,.086),(.0120,.090)],'chrome'); K([(.0105,.088),(.0105,.100),(.0150,.108),(.0220,.118),(.0252,.130),(.0252,.140),(.0222,.150),(.0170,.1548)],'leather',32); K([(.0185,.1532),(.0192,.1552),(.0175,.1568),(.0005,.1575)],'chrome',32); kp=Plane((0,sy+.004,bz+.1577),RIGHT,V(0,-1,0)); [one.merge(kp.text(t,a,b,.0062)) for t,a,b in (('1',-.0085,.0075),('3',0,.0075),('5',.0085,.0075),('2',-.0085,-.0075),('4',0,-.0075),('6',.0085,-.0075))]
    for a in (-.0085,0,.0085): one.merge(kp.box(a,0,.0008,.0085,.0005,'ink',.0002,.0002,1))
    one.merge(kp.box(0,0,.0178,.0008,.0005,'ink',.0002,.0002,1))
    for s in (-1,1): one.merge(stitch([V(s*.0252,sy+.004,bz+.120+.002),V(s*.0256,sy+.004,bz+.135),V(s*.0228,sy+.004,bz+.150)],(s,0,.2),.005))
    pp=TP(-.292,.0135); one.merge(pp.box(0,0,.118,.036,.005,'rubber',.004)); [one.merge(pp.box(0,-.012+.006*k,.104,.0018,.0016,'rubber',.0006,.003,1)) for k in range(5)]      # phone tray
    pp=TP(-.100,.0135); B=pp.box(-.035,0,.026,.030,.009,'steel',.004,.002); B.merge(pp.text('P',-.035,0,.013,'lampr',.0070)); control('park_2',B,pp.at(-.035,0,.002),-pp.n); B=pp.box(.018,0,.050,.024,.006,'button',.003,.001); B.merge(pp.text('DRIVE MODE',.018,0,.0068,c=.0045)); control('drivemode',B,pp.at(.018,0,.001),-pp.n); [one.merge(pp.turn([(.0040,.001),(.0046,.0030),(.0062,.0030),(.0066,0)],.055,b,18,'chrome')) for b in (-.008,.008)]
    for y in (-.020,.078):
        p=TP(y,.0145); one.merge(p.ring(0,0,.0365,.0425,.0035,'chrome',44)); one.merge(p.turn([(.0365,.002),(.0355,-.040)],0,0,40,'gloss')); one.merge(p.turn([(.0355,-.002),(.0290,-.003),(.0005,-.003)],0,0,40,'rubber')); [one.merge(p.ring(0,0,r-.001,r+.001,-.0012,'rubber',30)) for r in (.010,.018,.026)]; [one.merge(box(p.at(.034*math.cos(t),.034*math.sin(t),.0),(.009,.009,.005),'rubber',.002,2,p.R)) for t in (.5,2.6,4.71)]
    # armrest
    ab=ell((0,.335,.596),(.092,.170,.034),'leather',56,18,4.2); one.merge(ab); one.merge(box((0,.335,.568),(.178,.330,.022),'plastic',.008)); 
    for s in (-1,1): one.merge(stitch(np.array([(s*.066,y,.6295-.0035*(abs(y-.335)/.15)**6) for y in np.linspace(.200,.470,30)]),UP)); one.merge(piping([(s*.060,y,.6295-.0035*(abs(y-.335)/.15)**6) for y in np.linspace(.195,.475,20)],.0022))
    one.merge(box((0,.166,.590),(.040,.010,.012),'chrome',.004)); vent_y=.795
    # ================================================================ footwell wall, pedals, knee panels
    q.merge(grid(np.array([[(x,-.62,.56) for x in X],[(x,-.70,.45) for x in X],[(x,-.800,.30) for x in X],[(x,-.70,.200) for x in X]]),'carpet',flip=True)); q.merge(prism([(.17,-.600),(.700,-.600),(.690,-.500),(.18,-.500)],(0,1,2),.560,.588,'plastic',.006))
    # header rail: visors, courtesy lamps, mirror buttons, roof latches
    vz=lambda x,y:1.372-.028*(x/.6)**2-.30*(y+.150)
    for a,b in ((.075,.340),): 
        R=rx(-.30); c=V((a+b)/2+.115,-.075,vz(.33,-.075)-.010); q.merge(box(c,(.330,.120,.016),'suede',.007,4,R)); q.merge(stitch(np.array([(c[0]+x,c[1]+(R@V(0,y,-.0085))[1],c[2]+(R@V(0,y,-.0085))[2]) for x,y in [(-.155,-.050),(.155,-.050),(.155,.050),(-.155,.050),(-.155,-.050)]]),R@V(0,0,-1))); q.merge(box(c+R@V(0,.0,-.0088),(.150,.075,.004),'plastic',.0015,2,R)); q.merge(tube([c+V(-.165,-.045,.0),c+V(.170,-.045,.0)],.0042,8,'plastic'))
    R=rx(-.30); one.merge(box((0,-.085,1.366),(.150,.110,.022),'plastic',.008,4,R)); B=Mesh(); [B.merge(ell((s*.038,-.080,1.355),(.018,.015,.005),'domelens',20,8)) for s in (-1,1)]; B.merge(box((0,-.052,1.350),(.080,.012,.008),'button',.003,3,R)); control('dome',B,(0,-.070,1.354),UP,'push',.0015); control('mirrorbtn',box((0,-.1700,1.2705),(.050,.006,.006),'button',.002),(0,-.170,1.2705),(0,-1,0),'push',.002)
    q.merge(box((.50,-.030,1.318),(.060,.030,.016),'steel',.006,3,R)); one.merge(rear_seats())
    # sill plates seen when the door is open
    sp=Plane((.812,-.02,.2685),(0,1,0),(-1,0,0)); q.merge(sp.box(0,0,.560,.056,.003,'steel',.0014)); q.merge(sp.box(0,0,.540,.044,.0016,'gloss',.0007,.0012));
    for s in (-1,1): one.merge(Plane((s*.812,-.02,.2685),(0,s,0),(-s,0,0)).text('J A D E',0,-.002,.030,'ambient',.0024))
    O.append(obj('cabin',q,True))
    # ================================================================ driver's side and one-off parts
    b=lambda c,s,m,r=.006,rot=None:one.merge(box(c,s,m,r,4,rot)); hx=H[0]
    PZ=.988; ps=lambda t,a,c:(a*math.copysign(abs(math.sin(t))**.80,math.sin(t)),c*(math.copysign(abs(math.cos(t))**.80,math.cos(t)) if math.cos(t)>0 else .74*math.copysign(abs(math.cos(t))**.55,math.cos(t)))); TT=np.linspace(-math.pi,math.pi,73)
    hood=np.array([[(hx+ps(t,a,c)[0],y-.016*math.cos(t),PZ+ps(t,a,c)[1]) for t in TT] for a,c,y in ((.110,.050,-.62),(.150,.082,-.55),(.168,.098,-.47),(.174,.104,-.37),(.175,.105,-.310),(.172,.102,-.300),(.167,.097,-.300),(.163,.093,-.309),(.160,.090,-.362))]); one.merge(grid(hood,'leather',flip=True)); r1=(hood[3]+hood[4]*2)/3; one.merge(stitch(r1[10:-10]+V(0,0,.0006),r1[10:-10]-V(hx,-.33,PZ),.009)); one.merge(tube(hood[6]+V(0,.001,0),.0016,6,'ambient'))
    one.merge(prism([(hx+ps(t,.162,.092)[0],PZ+ps(t,.162,.092)[1]) for t in TT[:-1]],(0,2,1),-.369,-.360,'dial')); GP=Plane((hx,-.3595,PZ+.008),RIGHT,UP)
    def gauge(cx,lo,hi,marks,per,unit,red=None):
        R0=.0500; one.merge(GP.turn([(R0+.0075,-.002),(R0+.0075,.010),(R0+.0050,.0135),(R0+.0015,.0125),(R0,.002)],cx,0,64,'chrome')); one.merge(GP.turn([(R0,.0015),(.0005,.0015)],cx,0,48,'dial')); one.merge(GP.turn([(R0*.62,.0020),(R0*.60,.0028),(R0*.585,.0020)],cx,0,48,'steel')); one.merge(GP.turn([(R0*.985,.0020),(R0*.985,.0026),(R0*.965,.0026)],cx,0,64,'ambient')); n=(len(marks)-1)*per
        for k in range(n+1):
            a=math.radians(lerp(lo,hi,k/n)); big=k%per==0; r=R0*(.875 if big else .905); one.merge(box(GP.at(cx+r*math.sin(a),r*math.cos(a),.0024),(.0017 if big else .0008,R0*(.155 if big else .085),.0009),'needle' if red and k/n>=red else 'gauge',.0003,1,GP.R@rz(-a)))
            if big: r=R0*.705; one.merge(GP.text(marks[k//per],cx+r*math.sin(a),r*math.cos(a),.0112 if len(marks[0])<2 and len(marks)<11 else .009,'gauge',.0024))
        one.merge(GP.text(unit,cx,-R0*.50,.0072,'ink',.0024))
    gauge(-.088,-128,128,[str(k) for k in range(9)],4,'RPM x1000',.81); gauge(.088,-128,128,[str(20*k) for k in range(10)],4,'MPH')
    one.add([GP.at(-.0245,-.034,.0022),GP.at(.0245,-.034,.0022),GP.at(.0245,.046,.0022),GP.at(-.0245,.046,.0022)],[[0,1,2,3]],'info'); PLANES['info']=(GP.at(-.0245,-.034),GP.u*.049,GP.v*.080); one.merge(GP.box(0,.006,.055,.087,.002,'gloss',.0009,.0008,2))
    for s,t in ((-1,'E      F'),(1,'C      H')): one.merge(GP.text(t,s*.088,-.0415,.0062,'gauge',.0026)); [one.merge(GP.box(s*.088-.0105+.0042*k,-.0480,.0032,.0030,.0006,'gauge' if k<4 else 'ink',.0002,.0024,1)) for k in range(6)]
    for n,cx in (('needle_rpm',-.088),('needle_speed',.088)):
        k=Mesh(); k.merge(GP.turn([(.0085,.0030),(.0085,.0080),(.0068,.0098),(.0005,.0102)],cx,0,24,'gloss')); nd=prism([(-.0014,-.010),(.0014,-.010),(.0006,.0440),(-.0006,.0440)],(0,1,2),.0050,.0064,'needle').moved(lambda A:A@GP.R.T+GP.at(cx,0)); k.merge(nd); O.append(obj(n,k,loc=tuple(GP.at(cx,0))))
    # column, stalks, start button, light switch
    ax=V(0,math.cos(WT),math.sin(WT)); R=np.stack([RIGHT,np.cross(ax,RIGHT),ax],1); one.merge(box(WC-ax*.150,(.112,.098,.150),'plastic',.026,5,R)); one.merge(tube([WC-ax*.075,WC-ax*.36],[.040,.052],18,'plastic')); one.merge(tube([WC-ax*.150+R@V(-.0565,-.004,-.07),WC-ax*.150+R@V(-.0565,-.004,.07)],.0009,4,'shut'))
    for s,t in ((-1,('AUTO','O')),(1,('WIPE','INT'))):
        c=WC-ax*.105; A0,A1,A2=c+R@V(s*.050,.004,0),c+R@V(s*.105,.012,.004),c+R@V(s*.152,.016,.010); B=tube(crom([A0,A1,A2],5),np.interp(np.linspace(0,1,11),[0,.55,.62,1],[.0068,.0074,.0100,.0092]),14,'satin'); B.merge(tube([A1+(A2-A1)*.05,A1+(A2-A1)*.09],.0104,14,'chrome')); B.merge(text(t[0],.0058,'ink',A1+(A2-A1)*.55+ax*.0098,RIGHT,R[:,1])); control('signal' if s<0 else 'wipers',B,c,ax,'lever',.13)
    p=Plane(dash(hx-.170,5.95,.004),RIGHT,UP); one.merge(p.turn([(.0205,-.004),(.0205,.004),(.0185,.0062),(.0160,.0050)],0,0,36,'chrome')); B=p.turn([(.0158,.0052),(.0145,.0064),(.0005,.0068)],0,0,32,'lampr'); B.merge(p.text('START',0,.0030,.0066,'ink',.0070)); B.merge(p.text('STOP',0,-.0048,.0058,'ink',.0070)); control('start',B,p.at(0,0,.005),-p.n)
    p=Plane(dash(hx+.222,5.95,.004),RIGHT,UP); B=Mesh(); knob(p,0,0,.0155,.013,B); control('lights',B,p.at(0,0),p.n,'turn',.9); [one.merge(p.text(t,.0235*math.sin(a),.0235*math.cos(a),.0062,'ink',.001)) for t,a in (('O',-.9),('AUTO',0),('ON',.9))]
    # lower knee panel with seams and hood release; glovebox on the other side
    kn=np.array([[dash(x,t,.006*smooth((x-.17)/.02)*(1-smooth((x-.60)/.02))) for x in np.linspace(.165,.625,24)] for t in np.linspace(6.95,9.2,14)]); one.merge(grid(kn,'plastic',flip=True)); edge=np.concatenate([kn[1,1:-1],kn[1:-1,-2],kn[-2,1:-1][::-1],kn[1:-1,1][::-1]]); one.merge(tube(edge,.0011,5,'shut')); one.merge(box((.600,-.515,.585),(.050,.030,.016),'satin',.005)); 
    gl=kn*V(-1,1,1); gg=grid(gl,'leather'); one.merge(gg); one.merge(tube(edge*V(-1,1,1),.0016,6,'shut')); m_=gl[4,11]; one.merge(box(m_+V(0,.007,.002),(.096,.012,.018),'chrome',.005,4)); one.merge(stitch(gl[2,2:-2],gl[2,2:-2]-(gl[2,2:-2]-V(0,1,.4)))); one.merge(text('JADE',.030,'chrome',dash(-.42,5.95,.0016),RIGHT,UP,depth=.0009)); one.merge(text('AIRBAG',.009,'shut',dash(-.60,4.72,.0012),RIGHT,UP))
    # pedals with grip studs, dead pedal
    for x,wd,z,hh in ((hx-.115,.052,.325,.125),(hx,.085,.345,.075),(hx+.150,.080,.300,.150)):
        R=rx(math.radians(-32)); steel=x<hx+.1; b((x,-.665,z),(wd,.012,hh),'steel' if steel else 'rubber',.004,R); one.merge(tube([(x,-.675,z+.01),(x,-.72,z+.20)],.0085,10,'satin')); P=Plane(V(x,-.665,z)+R@V(0,.006,0),RIGHT,R@UP)
        for i in range(max(2,int(wd/.018))):
            for j in range(int(hh/.018)): one.merge(P.turn([(.0048,0),(.0044,.0022),(.0005,.0024)],(i-(max(2,int(wd/.018))-1)/2)*.0175,(j-(int(hh/.018)-1)/2)*.0172,10,'rubber'))
    one.merge(seat(hx,1)); one.merge(seat(-hx,-1)); O.append(obj('cabin_driver',one)); w=wheel(); M=np.stack([V(-1,0,0),V(0,-math.sin(WT),math.cos(WT)),ax],1); w=w.moved(lambda A:A@M.T+WC); 
    if np.linalg.det(M)<0: w.flip()
    O.append(obj('steering',w,loc=tuple(WC))); wheel_controls(WHEELC,WC,WT)
    ys=ck[:,1]; xb=lambda y:float(np.interp(y,ys[4:],ck[4:,0])) if y<.80 else .69; belt=lambda y:float(top(xb(y),y))+.003; pil=[lerp(V(.722,-.772,1.012),V(.640,-.100,1.352),a)+V(.004,-.012,.030)*math.sin(math.pi*a) for a in np.linspace(0,.94,16)]
    window(lambda y:xb(y)+.003,belt,pil,.735,1.330,.652,(.030,0,-.345)); tp=lambda x,y:float(top(x,y)); softtop([(-.115,1.420,1.366,.655),(.15,1.442,1.376,.670),(.48,1.430,1.356,.674),(.72,1.380,1.305,.680),(.90,1.245,1.195,.695),(1.04,tp(0,1.04)+.006,tp(.70,1.04)+.004,.715)],tp(0,1.04),lambda y:(float(crest_x(y))-.030,y,tp(float(crest_x(y))-.03,y)+.003),.735,(.76,.985,9)); return O
