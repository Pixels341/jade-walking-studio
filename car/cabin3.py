"""Cabins of the six newer cars: the parts every car has (lining, doors, roof, floor, pedals) are built here; dashboards, consoles, door panels and seats come from cockpits.py.
Lengths are the white roadster's; dy and dz move everything to where this car's steering wheel is."""
from kit2 import *; from parts import ell
import json,scene
from scene import PLANES,control,WHEELC
from controls import door_control,wheel_controls,window,softtop
import cabin as C; from cabin import RIGHT,UP,Plane,knob,stitch,piping,text,vent
from cabin2 import bucket,tilt_in,column,pedals,Lining,finish,floor_mats
import cockpits as K_; import trim3 as T3
class Room: pass
TH=.034
def rollsec(P,mat): return grid(np.array(P),mat)
class Roof:
    """padded lining under the roof and round the windows of a closed car; the part inside the door outline goes with the door"""
    def __init__(s,car,L,mat,ylim=None,holes=(),rev=.007):
        s.car=car; s.K=car.G.skin(); G=car.G; Q=G.mesh(TH,mat); s.Ki=Skin3(G.mesh(TH)); cz=lambda y:car.crest_z(y); a,_=Q.split(lambda P:P[:,2]-cz(P[:,1])+.012,Q.where(lambda c:(c[:,0]>.55)&(c[:,2]<cz(c[:,1])+.10))); Q.drop(a)
        if ylim is not None: a,_=Q.split(lambda P:ylim(P),Q.where(lambda c:c[:,1]>.4)); Q.drop(a)
        s.d=Mesh(); s.h=Mesh(); s.q=Mesh(); mid=.3; side=lambda c:c[:,0]>G.xe(c[:,1])-.014-TH; rv=[]
        for n,o in L['panes'].items():
            cond=side if o.ax==[1,2] else (lambda c:(c[:,1]<mid)&(c[:,0]<G.xe(c[:,1])+.02)) if n=='screen' else (lambda c:(c[:,1]>.6)&(c[:,0]<G.xe(c[:,1])+.02)); rv.append((o,rev,cond,s.h if n=='hind' else s.d if n in ('door',) or (n=='vent' and car.__name__=='gt') else s.q))
        for o,cond in holes: rv.append((o,-.004,cond,s.q))
        for o,m,cond,tgt in rv:
            i=cut(Q,lambda P:o(P)-m,cond)
            if not i: continue
            e=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary(i)]; Q.drop(i); c0=np.mean([a for a,b in e],0)
            for a,b in e:
                if abs(o(a[None])[0]-m)>1.5e-3 or abs(o(b[None])[0]-m)>1.5e-3: continue
                s.face(tgt,a,b,s.through(a,o,s.K,TH-.001),s.through(b,o,s.K,TH-.001),c0-(a+b)/2,'satin')
        DO,GAP=getattr(car,'DI',car.DO),car.GAP; H2=getattr(car,'DHI',None); U_=(lambda P:np.minimum(DO(P),H2(P))) if H2 else DO; k=Q.where(lambda c:side(c)&(c[:,1]<1.0)); ins,rest=Q.split(lambda P:DO(P)+GAP,k); strip,rest=Q.split(lambda P:DO(P)-GAP,rest); s.d.merge(Q.copy(ins).flip()); s.lip(Q,ins,DO,GAP,s.d); Bi=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary(ins)]; Bh=[]; ih=[]; sh=[]
        if H2: ih,rest=Q.split(lambda P:H2(P)+GAP,rest); sh,_=Q.split(lambda P:H2(P)-GAP,rest); s.h.merge(Q.copy(ih).flip()); s.lip(Q,ih,H2,GAP,s.h); Bh=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary(ih)]; Bh=[e for e in Bh if max(abs(H2(np.array(e))+GAP))<1.5e-3]
        for x_ in (ins,strip,ih,sh): Q.drop(x_)
        Bo=[(np.array(Q.P[a]),np.array(Q.P[b])) for a,b in Q.boundary([i for i,f in enumerate(Q.F) if len(f)])]; Bi=[e for e in Bi if max(abs(DO(np.array(e))+GAP))<1.5e-3]; Bo=[e for e in Bo if max(abs(U_(np.array(e))-GAP))<1.5e-3]; s.q.merge(Q.clean().flip()); e1,e2=L['house_rims']; mid_=lambda o:V(0,np.mean(o.p[:,0]),np.mean(o.p[:,1])); dc=mid_(DO); dh=mid_(H2) if H2 else dc
        def on(B,pull=None):
            A0=np.array([e[0] for e in B]); D0=np.array([e[1]-e[0] for e in B]); l=np.maximum(1e-12,(D0[:,1:]**2).sum(1))
            def f(p):
                if pull: p=V(p[0],float(pull(p[1])),p[2])
                t=np.clip(((p-A0)[:,1:]*D0[:,1:]).sum(1)/l,0,1); c=A0+D0*t[:,None]; c=c[np.argmin(((c-p)[:,1:]**2).sum(1))]; r=s.Ki.near(s.out(p,-TH))[0]; return lerp(c,r,float(smooth((np.linalg.norm(c-p)-.040)/.020)))
            def g(r): t=np.clip(((r-A0)*D0).sum(1)/np.maximum(1e-12,(D0**2).sum(1)),0,1); c=A0+D0*t[:,None]; return c[np.argmin(((c-r)**2).sum(1))]
            f.rest=g; return f
        for E,t,m,sg,near in ((e1,s.d,'satin',-1,on(Bi,car.hind.fore if H2 else None)),(e2,s.q,'rubber',1,on(Bo)),*(((L['hind_house'],s.h,'satin',-1,on(Bh,car.hind.aft)),) if H2 else ())):
            for a,b in E:
                dd=dh if t is s.h or (t is s.q and H2 and H2(((a+b)/2)[None])[0]<DO(((a+b)/2)[None])[0]) else dc; c,d=near(a),near(b); s.face(t,a,b,c,d,((dd-(a+b)/2)*sg)*V(0,1,1),m); u,v=near.rest(c),near.rest(d)      # and on along the lining to its edge
                if max(np.linalg.norm(u-c),np.linalg.norm(v-d))>.0015: s.face(t,c,d,u,v,V(0,(c+d)[1]/2,.80)-(c+d)/2,mat)
    def lip(s,Q,ins,DO,GAP,out_=None):
        """rubber lip round the door's window frame, over the gap to the roof"""
        h=1e-4; g=lambda p:np.array([0,DO((p+V(0,h,0))[None])[0]-DO((p-V(0,h,0))[None])[0],DO((p+V(0,0,h))[None])[0]-DO((p-V(0,0,h))[None])[0]])/(2*h)
        for a,b in Q.boundary(ins):
            a,b=np.array(Q.P[a]),np.array(Q.P[b])
            if abs(DO(a[None])[0]+GAP)>1.5e-3 or abs(DO(b[None])[0]+GAP)>1.5e-3: continue
            r=[]
            for p in (a,b): n=g(p); r.append([s.out(s.Ki.near(p+n*t)[0],-o) for t,o in ((-.004,.0004),(-.001,.0034),(2*GAP+.004,.0036),(2*GAP+.009,.0004))])
            for k in range(3): f=[r[0][k],r[1][k],r[1][k+1],r[0][k+1]]; m=sum(f)/4; n=np.cross(f[1]-f[0],f[2]-f[0]); to=s.out(m,-.01)-m; (s.d if out_ is None else out_).add(f if n@to>0 else f[::-1],[[0,1,2,3]],'rubber')
    def through(s,p,o,K,d):
        """the same place of an outline on the other skin of the roof"""
        h=None
        ax=getattr(o,'ax',[0,1])
        if ax==[1,2]: h=K.hit((3,p[1],p[2]),(-1,0,0))
        elif ax==[0,1]: h=K.hit((p[0],p[1],4),(0,0,-1))
        if h is None or np.linalg.norm(h[0]-p)>.085: return s.out(p,d)
        u=h[0]-p; l=np.linalg.norm(u); return p+u*max(0,1-(.001/l if d>0 and l>1e-6 else 0))
    def out(s,p,d):
        q,n=s.K.near(p); n=n if n@(q-V(0,q[1],.85))>0 else -n; return np.array(p)+n*d
    def face(s,t,a,b,c,d,to,m): n=np.cross(b-a,c-a); f=[a,b,d,c] if n@to>0 else [b,a,c,d]; t.add(f,[[0,1,2,3]],m)
    def z(s,x,y): return float(s.Ki.top(x,y)[2])
def bench(q,x1,yf,yb,z,h,FL,main,ins,tuft=None,thread='stitch'):
    """rear seat: two places, pleated, with a raised middle"""
    n=9; B=rx(-.36); 
    for k,(a,b) in enumerate(((.035,x1/2+.01),(x1/2+.02,x1))):
        w=b-a; xm=(a+b)/2; L_=yb-yf; q.merge(box((xm,(yf+yb)/2,z-.075),(w,L_,.15),main,.045,5,rx(-.05))); q.merge(box((xm,(yf+yb)/2-.02,z-.070),(w*.86,L_*.80,.152),ins,.040,5,rx(-.05)))
        c=V(xm,yb+.02,z+h/2-.03); q.merge(box(c,(w,.13,h),main,.045,5,B)); q.merge(box(c+B@V(0,-.006,-.01),(w*.86,.13,h*.78),ins,.040,5,B))
        if tuft:
            for i in range(4):
                for j in range(3):
                    x=xm+(i-1.5)*w*.215; [q.merge(ell(p_,(.0095,.0095,.0045) if f_ else (.0095,.0045,.0095),main,14,8)) for p_,f_ in ((V(x,(yf+yb)/2+(j-1)*L_*.26,z+.0010-(j-1)*L_*.26*.05),1),(c+B@V(x-xm,-.0725,(j-1)*h*.24),0))]
            continue
        for i in range(1,n): x=a+w*(.07+.86*i/n); q.merge(stitch(np.array([V(x,y,z+.0068-.05*0+(-(y-(yf+yb)/2))*-.05) for y in np.linspace(yf+.03,yb-.06,20)]),UP,m=thread)); q.merge(stitch(np.array([c+B@V(x-xm,-.0715,v) for v in np.linspace(-h*.34,h*.30,20)]),B@V(0,-1,0),m=thread))
    q.merge(box((0,(yf+yb)/2,z-.080),(.09,yb-yf-.02,.14),main,.030,4)); q.merge(box(V(0,yb+.025,z+h/2-.035),(.09,.12,h-.02),main,.030,4,B)); q.merge(box((x1/2,(yf+yb)/2+.02,(FL+z-.14)/2),(x1,yb-yf-.04,max(.02,z-.14-FL)),'carpet',.01))
def straighten(Z,DO,GAP,topz,xs,lv,mats,zbot):
    """the door reaches further forward than the opening: its panel runs straight on there instead of turning in with the cabin"""
    z0=topz(xs,0); y=0.; far=float(DO.p[:,0].min()) if DO.p.shape[1]==2 else float(DO.p[:,1].min()); zs=[z0-a for a in (.10,.25,.40)]; X0=[Z.x(0,z) for z in zs]
    while y>far and all(Z.x(y-.01,z)>x-.012 for z,x in zip(zs,X0)): y-=.01
    ys=y+.012
    if ys<far+.03: return
    a,_=Z.card.split(lambda P:P[:,1]-ys,Z.card.where(lambda c:c[:,1]<ys+.12)); Z.card.drop(a); Z.card=Z.card.clean(); dz=np.array([l[0] for l in lv]); D=np.unique(np.concatenate([dz,np.linspace(.004,z0-zbot+.03,30)])); D=D[D>=.004]; Yy=np.linspace(far-.02,ys+.0005,26); xz=[Z.x(ys+.004,z0-d) for d in D]
    G=np.array([[(x,yy,topz(xs,yy)-d) for yy in Yy] for d,x in zip(D,xz)]); g=grid(G,mats[0]); w=len(Yy)-1
    for i in range(len(g.F)): g.M[i]=mats[int(np.clip(np.searchsorted(dz,D[i//w]+1e-6)-1,0,len(mats)-1))]
    f=g.F[0]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); g=g if n[0]<0 else g.flip(); i,o_=g.split(lambda P:DO(P)+GAP,g.where(lambda c:c[:,0]>0)); g.drop(o_); Z.card.merge(g.clean()); R=Z.rest; F=[tuple(p) for p in Z.card.P]+[tuple(p) for p in R.P]; Z.tree=BVHTree.FromPolygons(F,[list(f) for f in Z.card.F]+[[k+len(Z.card.P) for k in f] for f in R.F])
def seal(d,card,DO,GAP):
    """rubber lip round the door panel, covering the gap to the body"""
    h=1e-4; g=lambda p:np.array([0,DO((p+V(0,h,0))[None])[0]-DO((p-V(0,h,0))[None])[0],DO((p+V(0,0,h))[None])[0]-DO((p-V(0,0,h))[None])[0]])/(2*h)
    for a,b in card.boundary(range(len(card.F))):
        a,b=np.array(card.P[a]),np.array(card.P[b])
        if abs(DO(a[None])[0]+GAP)>1.5e-3 or abs(DO(b[None])[0]+GAP)>1.5e-3: continue
        na,nb=g(a),g(b); r=[[p-n*.004-V(.0004,0,0),p-n*.001-V(.0032,0,0),p+n*(2*GAP+.003)-V(.0034,0,0),p+n*(2*GAP+.007)-V(.0008,0,0)] for p,n in ((a,na),(b,nb))]
        for k in range(3): f=[r[0][k],r[1][k],r[1][k+1],r[0][k+1]]; n=np.cross(f[1]-f[0],f[2]-f[0]); d.add(f if n[0]<0 else f[::-1],[[0,1,2,3]],'rubber')
def cabin(car,L,obj,o):
    H,WC,WT,DO,GAP,CK=car.H,car.WC,car.WT,getattr(car,'DI',car.DO),car.GAP,car.CK; K=L['skin']; hx=H[0]; closed=hasattr(car,'G'); FL=o['floor']; g1=o.get('main','leather'); g2=o.get('ins','leather2'); hl=o.get('head','greycloth')
    q=Mesh(); one=Mesh(); O=[]; d=Mesh(); words=Mesh(); HOLD=L['hold']={}; dy=WC[1]-.105; dz=WC[2]-.765; Y=lambda y:y+dy; ZZ=lambda z:z+dz; W_=lambda *p:V(p[0],p[1]+dy,p[2]+dz); zt={}; cmax=float(CK[:,0].max()); cf=float(CK[0][1]); cb=float(CK[-1][1]); xs_=cmax-.004
    def topz(x,y):
        k=(round(float(x),4),round(float(y),4)); zt[k]=zt[k] if k in zt else min(float(K.top(x,y)[2])+.003,o['cap'](y) if 'cap' in o else 9); return zt[k]
    k=(topz(xs_,H[1])-FL)/.70; lv=[(a*(1 if a<.10 else 1+(k-1)*(a-.10)/.62),b,c) for a,b,c in [(0,0,0),(.010,-.006,-.001),(.022,-.014,0),(.045,-.018,0),(.072,-.020,0),(.098,-.022,0),(.104,-.028,0),(.138,-.036,0),(.170,-.052,0),(.196,-.066,0),(.212,-.068,0),(.224,-.058,0),(.26,-.042,0),(.34,-.032,0),(.44,-.034,0),(.54,-.038,0),(.62,-.042,0),(.74,-.046,0)]]
    arm=lambda x,y:smooth((x-.50)/.15)*smooth((y-Y(-.34))/.18)*(1-smooth((y-Y(.58))/.16)); Z=Lining(CK,lv,o['lining'],topz,FL,DO,GAP,arm)
    yp=Y(-.475)-o.get('legs',.0); R=Z.rest; a=R.where(lambda c:(c[:,1]<Y(-.08))&(c[:,2]<ZZ(.88))&(c[:,0]<.74)); a,_=R.split(lambda P:P[:,0]-.652,a); a,_=R.split(lambda P:P[:,2]-ZZ(.80),a); a,_=R.split(lambda P:P[:,1]-Y(-.18),a); R.drop(a); R.clean(); zbot=float(min(p[1] for p in DO.p)); straighten(Z,DO,GAP,topz,xs_,lv,o['lining'],zbot); four=hasattr(car,'hind')
    if four: car.hind.open_(car,L,Z)
    # ---- doors
    d.merge(L['door']); d.merge(L['door_parts']); d.merge(Z.card); seal(d,Z.card,DO,GAP); zb=lambda y,z:topz(xs_,y)-z; ygrid=np.linspace(-1.2,1.0,1101); sc_={}
    def sc(z,m=.05):
        k=(round(float(z),5),m)
        if k not in sc_: sc_[k]=[float(y) for y in ygrid[DO(np.stack([0*ygrid,ygrid,0*ygrid+z],1))<-m]]
        return sc_[k]
    ym=sc(ZZ(.80)); y0,y1=ym[0],ym[-1]; follow=lambda z,a,b,off=0,n=54:np.array([(Z.x(y,zb(y,z))-off,y,zb(y,z)) for y in np.linspace(a,b,n)]); low=sc(zbot+.09,.04)
    I=Room(); I.__dict__.update(q=q,one=one,O=O,d=d,words=words,obj=obj,car=car,L=L,H=H,WC=WC,WT=WT,hx=hx,FL=FL,Y=Y,ZZ=ZZ,p=lambda y,z:(Y(y),ZZ(z)),pl=lambda x,y,z,t=0:Plane((x,Y(y),ZZ(z)),RIGHT,V(0,-t,1)),dy=dy,dz=dz,cf=cf,cb=cb,Z=Z,HOLD=HOLD,topz=topz,xs=xs_,zbot=zbot,sc=sc,follow=follow,y0=y0,y1=y1,low=low,closed=closed,o=o,K=K,xd=cmax-.030,end=o.get('tunnel',cb-.02),start=(cf-.018,min(topz(0,cf)-.012,ZZ(.900))),zc=None,console=None); o['card'](I)
    # ---- roof lining, or windows and soft top
    if closed:
        r=Roof(car,L,hl,o.get('ylim'),o.get('holes',()),o.get('reveal',.007)); d.merge(r.d); q.merge(r.q); g=L['panes_glass']['door']; A=np.array(g.P); h=float(A[:,2].max()-A[:,2].min()); door_control('window',g,(0,0,0),(.28*h,0,-h-.01),'window',1); w=L['panes']['screen'].p; yt=max(p[1] for p in w if abs(p[0])<.03); zr=r.z(0,yt+.10); ymr=yt+o.get('mir',.050); zm=r.z(0,yt+.012)-.066
        MIR=[[0,zm,-(ymr+.0186)],[.203,.0465]]
        if not o.get('auto'): one.merge(box((0,ymr,zm),(.226,.026,.062),'satin',.012)); one.merge(box((0,ymr+.0150,zm),(.204,.005,.047),'mirror',.002)); one.merge(tube([(0,ymr-.008,zm+.014),(0,yt+.012,zm+.062)],.009,8,'satin')); MIR=[[0,zm,-(ymr+.0186)],[.203,.0465]]
        for x in (() if o.get('auto') else (.335,)): s0=(r.z(x,yt+.20)-r.z(x,yt+.06))/.14; R_=rx(math.atan(s0)); q.merge(box((x,yt+.115,r.z(x,yt+.115)-.013),(.300,.120,.016),hl,.006,4,R_)); q.merge(tube([V(x-.15,yt+.056,r.z(x,yt+.056)-.012),V(x+.15,yt+.056,r.z(x,yt+.056)-.012)],.004,8,'plastic'))
        yd_=yt+.30 if 'dome' not in o else o['dome']; zd=r.z(0,yd_); one.merge(box((0,yd_,zd-.007),(.120,.080,.016),'plastic',.005,3)); B=Mesh(); [B.merge(ell((s*.030,yd_,zd-.0155),(.018,.022,.005),'domelens',20,8)) for s in (-1,1)]; control('dome',B,(0,yd_,zd-.0155),UP,'push',.0015)
        [d.merge(m) for m in ([L['door_extra']] if 'door_extra' in L else [])]
    else:
        c_=np.array(CK); m_=c_[:,0]>.60; o_=np.argsort(c_[m_][:,1]); xb=lambda y:float(np.interp(y,c_[m_][o_,1],c_[m_][o_,0])); pil=np.array(L['pil'])+V(.004,.016,0); hd=np.array(L['hd']); ze=float(pil[-1][2]); window(lambda y:xb(y)+.003,lambda y:topz(xb(y),y)+.001,pil[:-1],o['glass_end'],ze-.018,float(pil[-1][0])+.006,(.030,0,-(ze-topz(xs_,.1))-.02))
        tz=lambda x,y:float(K.top(x,y)[2]); cx=lambda y:float(car.crest_x(y))-.020; softtop(o['top'](tz),tz(0,o['base']),lambda y:(cx(y),y,tz(cx(y),y)+.003),o['back'],o['pane']); m0=hd[np.argmin(hd[:,0])]; R_=rx(-.30); MIR=o['mirror']
        one.merge(box((0,m0[1]+.050,m0[2]-.022),(.130,.080,.018),'plastic',.006,4,R_)); B=Mesh(); [B.merge(ell((s*.034,m0[1]+.052,m0[2]-.0315),(.016,.013,.005),'domelens',20,8)) for s in (-1,1)]; control('dome',B,(0,m0[1]+.052,m0[2]-.0315),UP,'push',.0015)
        q.merge(box((.300,m0[1]+.075,m0[2]-.030),(.290,.110,.015),g1,.006,4,R_)); q.merge(box((.52,m0[1]+.085,m0[2]-.040),(.055,.030,.014),'chrome',.005,3,R_))
    finish(L,Z,q,d,words,obj,car,O,'satin')
    if four: O+=car.hind.build(car,L,Z,r,I,obj,q)
    floor_mats(q,one,.120,.560,Y(-.42),Y(.13),FL+.006); q.merge(box((.36,(yp+cb)/2,FL-.004),(.72,cb-yp,.012),'carpet',.003))
    # ---- dashboard and middle console
    o['dash'](I)
    # ---- footwells, knee panels, pedals
    xw=.655; za,zb_,zc_=ZZ(.49),FL+.215,FL+.105; X=np.linspace(0,xw,18); ro=[(Y(-.40),za),(yp-.015,zb_),(yp-.090,zc_),(yp+.02,FL+.003),(Y(-.05),FL+.003)]; q.merge(grid(np.array([[(x,a,b) for x in X] for a,b in ro]),'carpet',flip=True)); ye=max(yp+.05,min(Y(-.05),low[0]+.02)); w=[(a,b) for a,b in ro[:4]]+[(ye,FL+.003),(ye,za)]; sw=[V(xw,a,b) for a,b in w]; q.add(sw,[list(range(len(sw)))],'carpet'); q.add(sw,[list(range(len(sw)))[::-1]],'carpet'); (None if o.get('auto') else pedals(one,hx,yp,FL,two=o.get('two',False))); yb_=yp-.096; q.merge(box((xw/2,yb_-.006,(FL+ZZ(.83))/2),(xw,.012,ZZ(.83)-FL),'shut',.002)); q.merge(box((xw+.004,(yb_+yp+.05)/2,(FL+ZZ(.83))/2),(.010,yp+.05-yb_,ZZ(.83)-FL),'shut',.002))
    # ---- rear seat or shelf, seats, wheel
    if 'bench' in o: bench(q,*o['bench'],FL,g1,g2,**o.get('bench_',{}))
    if 'extra' in o: o['extra'](car,L,q,one,K,locals())
    O.append(obj('cabin',q,True)); S_=dict(o['seat']); S_.setdefault('main',g1); S_.setdefault('insert',g2); [one.merge(bucket(s*hx,s,H,floor=FL,**S_)) for s in (1,-1)]; o.get('auto') or column(one,WC,WT,.27,o.get('levers',((-1,'AUTO'),(1,'WIPE')))); O.append(obj('cabin_driver',one)); o.get('auto') or O.append(obj('steering',tilt_in(o['wheel'](),WC,WT),loc=tuple(WC)))
    if WHEELC: wheel_controls(WHEELC,WC,WT)
    r3=lambda v:[round(float(a),4) for a in v]; hp=o['handle']; app=lambda p:r3((p[0],p[2],-p[1])); h_=K.side(hp[0],hp[1],.030)
    print('APP',json.dumps(dict(hip=app(H),wheel=app(WC),tilt=round(math.degrees(WT),1),hinge=r3((car.HINGE[0],0,-car.HINGE[1])),handle=app(h_),pull=HOLD['pull'],console=r3(I.console or (.072,I.zc(Y(.20))+.055,-Y(.20))),mirror=[r3(MIR[0]),MIR[1]],floor=FL,pedals=round(-yp,3),belt=round(topz(xs_,H[1]),3),door=[round(-float(y1),3),round(-float(y0),3)],local=[round(cf-dy,3),round(float(topz(0,cf))-dz,3),round(cmax-.03,3),round(hx,3)]))); return O
def tint(**k):
    for n,c in k.items(): m=scene.MATS[n]; scene.MATS[n]=(tuple(c),)+tuple(m[1:])
def new(**k): scene.MATS.update(k)
P_=pch
STRIP=lambda top,line,mid,low,foot:[top]*5+[line]+[mid]*2+[low]*4+[foot]*3+['carpet']*2
def sedan(car,L,obj):
    tint(stitch=(.50,.012,.012),ambient=(1,.10,.05),greycloth=(.040,.040,.043),leather2=(.030,.030,.032),gauge=(.80,.84,.92)); return cabin(car,L,obj,dict(floor=.216,ins='suede',lining=STRIP('leather','steel','suede','leather','plastic'),dash=K_.dash_sedan,card=K_.card_sedan,handle=(.085,.812),bench=(.62,.52,.98,.470,.50),tunnel=.58,wheel=K_.wheel_flat,seat=dict(top_=.86,insert='suede',wing='leather',W=P_([0,.12,.30,.46,.58,.68,.76,.86],[.224,.240,.254,.234,.190,.140,.128,.116]),S=P_([0,.12,.30,.48,.60,.70,.86],[.020,.060,.076,.050,.012,.004,.008]),horizontal=False)))
def midship(car,L,obj):
    tint(leather=(.030,.031,.034),leather2=(.115,.118,.128),greycloth=(.150,.152,.165),stitch=(.30,.30,.31),gauge=(1,.46,.10),suede=(.200,.202,.210)); G=car.G; ro=Outline(whole([(.0,-.004),(.30,.002),(.56,.012),(.60,.016),(.60,.520),(.56,.524),(.30,.528),(0,.530)],1),(0,1)); hole=lambda P:np.maximum(np.maximum(ro(P),.050-P[:,0]),P[:,0]-G.xe(P[:,1])+.030)
    def extra(car,L,q,one,K,v):
        rw=L['rw']; rows=[]
        for s_ in np.linspace(0,1,14): a=rw(s_,.935)-V(0,.008,0); z=float(a[2]); y=car.YW-.012; x=float(G.skin().side(y,min(z,float(G.skin().top(a[0],y)[2])-.02))[0])-.012; b=V(max(x,a[0]),y,z); rows.append([lerp(a,b,t) for t in np.linspace(0,1,5)])
        g=grid(np.array(rows),'suede'); q.merge(g); q.merge(g.copy(range(len(g.F))).flip()); zz=np.linspace(.62,.935,8); q.merge(grid(np.array([[(x,.7440,z) for x in np.linspace(0,.70,12)] for z in zz]),'greycloth',flip=True))
    return cabin(car,L,obj,dict(floor=.190,ins='greycloth',lining=STRIP('plastic','shut','plastic','plastic','plastic'),dash=K_.dash_midship,card=K_.card_midship,head='suede',handle=(.36,.768),ylim=lambda P:car.YW-.008-P[:,1],holes=[(hole,lambda c:(c[:,1]>-.06)&(c[:,1]<.60)&(c[:,0]<.63)&(c[:,2]>1.10))],dome=-.055,mir=.045,wheel=T3.wheel_eighties,extra=extra,seat=dict(lean=20,insert='greycloth',main='suede',wing='leather2',pleat=.085,name=None,W=P_([0,.12,.30,.46,.56,.62,.66,.72,.80],[.226,.244,.256,.242,.206,.120,.118,.128,.122]),S=P_([0,.12,.30,.48,.58,.66,.80],[.022,.066,.080,.050,.010,.002,.004]))))
def gt(car,L,obj):
    tint(leather2=(.250,.100,.040),stitch=(.42,.24,.12),greycloth=(.075,.072,.068),carpet=(.024,.013,.008),gauge=(.92,.88,.74)); S5=.793
    def extra(car,L,q,one,K,v):
        FL=v['FL']; q.merge(grid(np.array([[(x,y,S5) for x in np.linspace(0,.760,14)] for y in np.linspace(.650,1.66,16)]),'carpet')); q.merge(grid(np.array([[(x,.664-.010*(z<.5),z) for x in np.linspace(0,.780,10)] for z in np.linspace(FL,S5+.001,8)]),'leather2',flip=True)); ys=np.linspace(.955,1.66,40); rows=[]
        for y in ys:
            xe=float(car._ex(y))-.030; zm=float(car._cz(y))-.034; ze=float(car._ez(y))-.034; xw=float(car.wide(y))-.090; rows.append([(xe*u,y,zm+(ze-zm)*u**2.4) for u in np.linspace(0,1,24)]+[(lerp(xe,xw,t)+.018*math.sin(math.pi*t),y,lerp(ze,.793,t)) for t in np.linspace(.08,1,14)])
        g=grid(np.array(rows),'greycloth'); f=g.F[5]; n=np.cross(g.P[f[1]]-g.P[f[0]],g.P[f[2]]-g.P[f[0]]); g=g if n[2]<0 else g.flip(); a,_=g.split(lambda P:P[:,1]-car.SL(P[:,2])+.010,g.where(lambda c:c[:,1]<1.10)); g.drop(a); o=L['rwo']; ob=o if callable(o) else Outline(o,(0,1)); i=cut(g,lambda P:ob(P)-.004,lambda c:c[:,2]>.86); e=[(np.array(g.P[a]),np.array(g.P[b])) for a,b in g.boundary(i)]; g.drop(i); q.merge(g.clean())
        for a,b in e:
            if a[0]<1e-4 and b[0]<1e-4: continue
            c,d_=a+V(0,0,.030),b+V(0,0,.030); q.add([a,b,d_,c],[[0,1,2,3],[3,2,1,0]],'satin')
        q.merge(grid(np.array([[(x,1.655,z) for x in np.linspace(0,.76,10)] for z in np.linspace(.79,.98,5)]),'greycloth',flip=True))
        # side walls below the small rear windows, down to the luggage floor
        K0=car.G.skin(); r=[]
        for y in np.linspace(.60,1.10,20):
            r.append([(float(K0.side(y,max(z,.80),-.0335)[0]) if z>.80 else float(K0.side(y,.80,-.0335)[0])-.004,y,z) for z in np.linspace(S5-.02,1.10,18)])
        g=grid(np.array(r),'greycloth'); g=T3.orient(g,V(2,.8,.85)); wq=L['panes']['quarter']; every=lambda c:c[:,0]>0; i,_=g.split(wq,g.where(every)); g.drop(i); q.merge(g.clean())
    return cabin(car,L,obj,dict(floor=.208,ins='leather2',lining=STRIP('leather','chrome','leather2','leather2','plastic'),dash=K_.dash_gt,card=K_.card_gt,cap=lambda y:.804+.30*float(smooth((y-.555)/.075)),handle=(.478,.700),ylim=lambda P:car.SL(P[:,2])+.004-P[:,1],mir=.045,extra=extra,wheel=T3.wheel_cockpit,reveal=.0015,seat=dict(lean=21,main='leather2',insert='leather2',pleat=.092,name=None,top_=.79,W=P_([0,.12,.30,.46,.58,.68,.79],[.222,.246,.262,.250,.216,.170,.130]),S=P_([0,.12,.30,.48,.60,.70,.79],[.026,.070,.088,.066,.030,.010,.006]))))
def fins(car,L,obj):
    new(turned=((.62,.63,.64),1,.24,0,1,0),rimplast=((.330,.008,.012),0,.20,.6,1,0)); tint(leather=(.270,.006,.010),leather2=(.66,.63,.57),suede=(.200,.005,.009),plastic=(.120,.004,.007),greycloth=(.250,.006,.010),fabric=(.60,.57,.52),stitch=(.62,.60,.56),carpet=(.085,.0035,.0055),gauge=(.95,.93,.84),button=(.66,.63,.57)); n6=(.106,)*6
    def extra(car,L,q,one,K,v):                                                  # the middle of the one-piece seat
        H=v['H']; one.merge(bucket(0,1,H+V(0,.004,.002),16.5,v['FL'],.55,P_([0,.2,.4,.55],n6[:4]),P_([0,.2,.4,.55],(.002,)*4),.058,'leather2','leather',.44,False,P_([0,.2,.4,.507],n6[:4]),P_([0,.2,.4,.507],(.002,)*4),ribs=.050,name=None,belt=False))
    return cabin(car,L,obj,dict(floor=.256,ins='leather2',lining=STRIP('leather','chrome','leather','leather','leather'),dash=K_.dash_fins,card=K_.card_fins,handle=(.395,.795),glass_end=.485,base=.965,back=.520,pane=(.70,.90,9),top=lambda tz:[(-.160,1.316,1.270,.654),(.15,1.352,1.290,.676),(.45,1.342,1.276,.684),(.66,1.285,1.216,.694),(.85,1.10,1.050,.716),(.965,tz(0,.965)+.012,tz(.70,.965)+.006,.724)],mirror=[[0,1.200,.1345],[.19,.0445]],wheel=T3.wheel_dish,levers=((-1,''),),extra=extra,tunnel=.60,seat=dict(belt='lap',lean=17,main='leather',insert='leather2',ribs=.050,name=None,top_=.60,pl_to=.44,horizontal=False,W=P_([0,.12,.30,.46,.60],[.236,.246,.250,.248,.240]),S=P_([0,.12,.30,.48,.60],[.006,.012,.014,.010,.004]),W2=P_([0,.2,.4,.507],[.246,.252,.252,.246]),S2=P_([0,.1,.3,.45,.507],[.008,.014,.016,.012,.006]))))
def shark(car,L,obj):
    tint(leather2=(.022,.022,.024),stitch=(.10,.10,.105),gauge=(.80,.95,.78)); return cabin(car,L,obj,dict(floor=.212,ins='leather2',lining=STRIP('leather','satin','leather','leather','plastic'),dash=K_.dash_shark,card=K_.card_shark,handle=(.560,.735),glass_end=.625,base=1.150,back=.690,pane=(.89,1.08,9),top=lambda tz:[(.052,1.220,1.172,.592),(.30,1.240,1.180,.608),(.60,1.230,1.164,.616),(.84,1.180,1.108,.626),(1.02,1.045,.995,.650),(1.150,tz(0,1.15)+.012,tz(.655,1.15)+.006,.668)],mirror=[[0,1.118,-.0680],[.199,.0445]],wheel=T3.wheel_spokes,levers=((-1,''),),seat=dict(lean=20,ribs=.042,horizontal=False,name=None,insert='leather2',top_=.80,W=P_([0,.12,.30,.46,.56,.605,.635,.70,.80],[.224,.240,.250,.236,.214,.150,.128,.136,.124]),S=P_([0,.12,.30,.48,.58,.66,.80],[.014,.034,.042,.026,.008,.002,.004]))))
def burgundy(car,L,obj):
    new(wood=((.200,.072,.024),0,.24,1,1,0),velour=((.120,.014,.022),0,.92,0,1,0)); tint(leather=(.052,.008,.012),leather2=(.125,.015,.023),suede=(.040,.007,.010),plastic=(.030,.006,.009),greycloth=(.16,.045,.050),stitch=(.30,.10,.10),carpet=(.045,.0075,.011),gauge=(.74,.93,.72))
    def extra(car,L,q,one,K,v):                                                  # wide folding armrest in the middle of the divided bench
        Y,ZZ,I=v['Y'],v['ZZ'],v['I']; H=v['H']; ya,yb=Y(.235),H[1]+.150; zt=ZZ(.640); one.merge(box((0,(ya+yb)/2,zt-.055),(.196,yb-ya,.110),'leather2',.036,6,rx(.05))); [one.merge(stitch(np.array([(s*.070,y,zt+.0014+(y-(ya+yb)/2)*.05) for y in np.linspace(ya+.05,yb-.03,24)]),UP)) for s in (-1,1)]; one.merge(tube(np.array([(-.066,ya+.012,zt-.030),(0,ya-.001,zt-.030),(.066,ya+.012,zt-.030)]),.0022,6,'chrome')); one.merge(box((0,H[1]+.03,v['FL']+.10),(.200,.42,.20),'carpet',.02)); one.merge(bucket(0,1,H+V(0,.006,0),18,v['FL'],.56,P_([0,.2,.4,.56],(.110,)*4),P_([0,.2,.4,.56],(.002,)*4),.054,'leather2','leather2',.46,False,P_([0,.2,.4,.507],(.108,)*4),P_([0,.2,.4,.507],(.002,)*4),name=None,belt=False)); I.console=(.072,zt+.030,-Y(.275))
    return cabin(car,L,obj,dict(floor=.262,ins='leather2',lining=STRIP('leather','chrome','leather','leather','leather'),dash=K_.dash_burgundy,card=K_.card_burgundy,handle=(.625,.820),bench=(.62,.76,1.14,.470,.46),bench_=dict(tuft=.100),tunnel=.80,reveal=.0015,wheel=T3.wheel_two,levers=((-1,''),),extra=extra,seat=dict(top_=.80,main='leather2',insert='leather2',tuft=.100,horizontal=False,name=None,W=P_([0,.12,.30,.46,.56,.62,.66,.72,.80],[.240,.254,.262,.258,.240,.150,.140,.146,.130]),S=P_([0,.12,.30,.48,.58,.66,.80],[.010,.022,.026,.018,.006,.002,.004]),W2=P_([0,.2,.4,.507],[.250,.262,.262,.252]),S2=P_([0,.1,.3,.45,.507],[.010,.020,.022,.016,.008]))))
def fastback(car,L,obj):
    new(turned=((.46,.465,.48),1,.27,0,1,0),cueball=((.80,.80,.77),0,.14,1,1,0)); tint(leather2=(.030,.030,.032),stitch=(.62,.62,.60),ambient=(.20,.75,1.0),greycloth=(.030,.030,.032),gauge=(.70,.86,.90)); return cabin(car,L,obj,dict(floor=.208,ins='perf',lining=STRIP('leather','chrome','leather','leather','plastic'),dash=K_.dash_fastback,card=K_.card_fastback,handle=(.455,.862),bench=(.60,.70,1.06,.450,.42),tunnel=.70,reveal=.0015,wheel=lambda:K_.wheel_round(car.bird),seat=dict(top_=.84,insert='perf',main='leather',wing='leather2',pleat=.088,W=P_([0,.12,.30,.46,.58,.67,.75,.84],[.224,.240,.254,.236,.196,.144,.130,.118]),S=P_([0,.12,.30,.48,.60,.70,.84],[.020,.058,.074,.050,.014,.004,.008]))))
def muscle(car,L,obj):
    new(brushed=((.170,.172,.180),1,.34,0,1,0)); tint(leather2=(.034,.034,.036),stitch=(.40,.40,.41),ambient=(1,.42,.10),greycloth=(.034,.034,.036),suede=(.028,.028,.030),gauge=(.92,.93,.95)); return cabin(car,L,obj,dict(floor=.212,ins='perf',lining=STRIP('leather','brushed','leather','leather','plastic'),dash=K_.dash_muscle,card=K_.card_muscle,handle=(.425,.868),bench=(.615,.720,1.080,.470,.44),tunnel=.76,reveal=.0015,dome=.52,wheel=lambda:K_.wheel_muscle(car.bird),seat=dict(top_=.85,insert='perf',main='leather',wing='leather2',ribs=.056,horizontal=False,name=None,W=P_([0,.12,.30,.46,.58,.67,.75,.85],[.232,.250,.264,.246,.200,.148,.136,.124]),S=P_([0,.12,.30,.48,.60,.70,.85],[.024,.066,.084,.058,.016,.004,.008]))))
def pod(car,L,obj):
    """no steering wheel, no pedals: two armchairs, one big screen, a wide armrest"""
    new(gold=((.50,.325,.150),.60,.38,0,1,0)); tint(leather=(.034,.033,.033),leather2=(.400,.335,.245),greycloth=(.330,.300,.250),stitch=(.62,.46,.26),carpet=(.040,.036,.032),ambient=(1,.70,.36),plastic=(.026,.025,.025)); YW=.800
    def extra(car,L,q,one,K,v):
        S_=car.G.skin(); zz=np.linspace(.40,1.235,26); rows=[]
        for z in zz:
            h=S_.hit((3,YW-.012,z),(-1,0,0)); x=float(h[0][0])-.036 if h is not None and z>.93 else .748; rows.append([(x*t,YW-.012,min(z,float(S_.top(min(x*t,.56),YW-.012)[2])-.030)) for t in np.linspace(0,1,14)])
        q.merge(T3.orient(grid(np.array(rows),'greycloth'),(0,3,.8))); q.merge(box((.34,YW-.075,.700),(.68,.120,.030),'leather2',.012,4)); q.merge(tube(np.array([V(x,YW-.136,.703) for x in np.linspace(0,.68,24)]),.0022,6,'gold')); q.merge(T3.orient(grid(np.array([[(x,YW-.030,z) for x in np.linspace(0,.70,10)] for z in np.linspace(.21,.70,8)]),'carpet'),(0,3,.4)))
    return cabin(car,L,obj,dict(auto=True,floor=.212,main='leather2',ins='greycloth',lining=STRIP('leather','gold','leather2','leather2','plastic'),dash=K_.dash_pod,card=K_.card_pod,handle=(.36,.800),ylim=lambda P:YW-.008-P[:,1],dome=-.02,tunnel=.62,reveal=.0015,extra=extra,seat=dict(top_=.82,main='leather2',insert='greycloth',wing='leather2',ribs=.060,horizontal=False,name=None,W=P_([0,.12,.30,.46,.58,.67,.75,.82],[.236,.250,.258,.246,.206,.160,.150,.136]),S=P_([0,.12,.30,.48,.60,.70,.82],[.014,.034,.044,.030,.010,.004,.008]))))
def hatch(car,L,obj):
    """small and upright: tall soft dashboard with the round display, brown leather on dashboard, doors and quilted seats"""
    new(pinline=((.030,.030,.032),.1,.20,1,1,0),seam=((.150,.052,.030),0,.80,0,1,0),keys=((.56,.565,.57),.35,.38,0,1,0),keydark=((.070,.072,.076),.2,.40,0,1,0),white=((.90,.90,.88),0,.50,0,1,0),button=((.022,.022,.024),0,.42,0,1,0)); tint(leather=(.085,.092,.098),leather2=(.450,.160,.088),stitch=(.46,.38,.30),ambient=(.86,.52,.95),greycloth=(.050,.050,.053),gauge=(.95,.80,.20))
    return cabin(car,L,obj,dict(floor=.212,main='leather2',ins='leather2',lining=STRIP('leather','satin','leather','leather','plastic'),dash=K_.dash_hatch,card=K_.card_hatch,two=True,handle=(.332,.845),bench=(.535,.690,1.020,.455,.460),bench_=dict(thread='seam'),tunnel=.62,reveal=.0015,extra=lambda car,L,q,one,K,l:car.gates.cargo(L,q,car.G),wheel=lambda:K_.wheel_mini(car.mint),seat=dict(top_=.85,insert='leather2',main='leather2',name='MINT',tuft=.088,deep=.0062,sewn=True,pipe='leather2',thread='seam',horizontal=False,W=P_([0,.12,.30,.46,.58,.67,.75,.85],[.214,.230,.246,.230,.192,.146,.134,.122]),S=P_([0,.12,.30,.48,.60,.70,.85],[.020,.056,.070,.048,.014,.004,.008]))))
