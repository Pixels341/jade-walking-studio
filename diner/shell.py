"""The building: floor, walls with openings, barrel ceiling, windows, doors, steps and the outside.
Blender axes: x along the diner, -y the front (door), z up, floor at 0. In the app that becomes x, z, y."""
from look import *
X,Y=8.34,3.16            # inside half length and half width
XO,YO=8.5,3.32           # outside
LEFT=[-2.13-1.76*i for i in range(4)]; RIGHT=[3.90+1.76*i for i in range(3)]; BOOTHS=LEFT+RIGHT
SILL,HEAD=.98,2.04
WIN=[(c-.76,c+.76,SILL,HEAD) for c in BOOTHS]+[(-1.15,-.68,SILL,HEAD),(.68,1.15,SILL,HEAD)]
DOOR=(-.52,.52,0,2.12)
ENDWIN=(-2.95,-.95,SILL,HEAD)
SPRING,CROWN=2.34,2.88; R=(Y*Y+(CROWN-SPRING)**2)/(2*(CROWN-SPRING))
def ceil(y): return CROWN-R+math.sqrt(R*R-y*y)
def quad(a,b,c,d,m): q=Mesh(); q.add([a,b,c,d],[[0,1,2,3]],m); return q
def sheet(ax,c,ur,zr,holes,m,face,div=1.2):
    """flat wall at x or y = c with rectangular openings; face = +1/-1 is the side it looks to"""
    us=sorted({ur[0],ur[1],*[u for h in holes for u in h[:2] if ur[0]<u<ur[1]]}); zs=sorted({zr[0],zr[1],*[z for h in holes for z in h[2:] if zr[0]<z<zr[1]]}); q=Mesh(); ids={}
    def fine(v): return [a+(b-a)*i/n for a,b in zip(v[:-1],v[1:]) for n in [max(1,math.ceil((b-a)/div))] for i in range(n)]+[v[-1]]
    us=fine(us); P=[]; F=[]
    def pt(u,z):
        if (u,z) not in ids: ids[u,z]=len(P); P.append((c,u,z) if ax==0 else (u,c,z))
        return ids[u,z]
    for a,b in zip(us[:-1],us[1:]):
        for d,e in zip(zs[:-1],zs[1:]):
            if any(h[0]<(a+b)/2<h[1] and h[2]<(d+e)/2<h[3] for h in holes): continue
            f=[pt(a,d),pt(b,d),pt(b,e),pt(a,e)]; F.append(f if (face>0)==(ax==0) else f[::-1])
    q.add(P,F,m); return q
def slab(x0,x1,y0,y1,z0,z1,m,b=.004): return prism([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],(0,1,2),z0,z1,m,b)
def bar(p,q,w,h,m,b=.003):
    """straight bar along x, y or z between two points; w and h across it"""
    p,q=np.array(p,float),np.array(q,float); c=(p+q)/2; k=int(np.abs(q-p).argmax()); L=abs(q-p)[k]; s=[0,0,0]; s[k]=L; o=[i for i in range(3) if i!=k]; s[o[0]],s[o[1]]=w,h; lo=c-np.array(s)/2; hi=c+np.array(s)/2; return slab(lo[0],hi[0],lo[1],hi[1],lo[2],hi[2],m,b)
def frame(ax,c,h,w=.055,d=.05,m='chrome',mid=0,bottom=True):
    """a frame round an opening, d deep and w wide, standing on the wall plane c"""
    a,b,z0,z1=h; P=lambda u,z:(c,u,z) if ax==0 else (u,c,z); sz=(lambda u:(d,u)) ; out=[]
    W=(d,w); out+=[bar(P(a-w,z1+w/2),P(b+w,z1+w/2),W[0],w,m)]
    if bottom: out+=[bar(P(a-w,z0-w/2),P(b+w,z0-w/2),W[0],w,m)]
    for u in (a-w/2,b+w/2): out+=[bar(P(u,z0),P(u,z1),d if ax==0 else w,w if ax==0 else d,m)]
    for i in range(mid): u=a+(b-a)*(i+1)/(mid+1); out+=[bar(P(u,z0),P(u,z1),d if ax==0 else .03,.03 if ax==0 else d,m)]
    return out
def reveal(ax,c0,c1,h,m,bottom=True):
    """the four sides of an opening through the wall"""
    a,b,z0,z1=h; P=lambda c,u,z:(c,u,z) if ax==0 else (u,c,z); s=(c1>c0)==(ax==0); Q=[(P(c0,a,z0),P(c1,a,z0),P(c1,a,z1),P(c0,a,z1)),(P(c1,b,z0),P(c0,b,z0),P(c0,b,z1),P(c1,b,z1)),(P(c0,a,z1),P(c1,a,z1),P(c1,b,z1),P(c0,b,z1))]
    if bottom: Q.append((P(c1,a,z0),P(c0,a,z0),P(c0,b,z0),P(c1,b,z0)))
    return [quad(*(q if s else q[::-1]),m) for q in Q]
def pane(ax,c,h,m='glass'):
    a,b,z0,z1=h; P=lambda c,u,z:(c,u,z) if ax==0 else (u,c,z); return [quad(P(c+.003,a,z0),P(c+.003,b,z0),P(c+.003,b,z1),P(c+.003,a,z1),m),quad(P(c-.003,b,z0),P(c-.003,a,z0),P(c-.003,a,z1),P(c-.003,b,z1),m)]
def screw(p,n): return []
def leaf(w,h,swing=1):
    """the glazed entrance door, hinge at the origin, leaf towards +x, outside at -y"""
    p=Pile(); t=.045; st=.11
    p+=[slab(0,st,-t/2,t/2,.01,h,'steel'),slab(w-st,w,-t/2,t/2,.01,h,'steel'),slab(st,w-st,-t/2,t/2,.01,.42,'steel'),slab(st,w-st,-t/2,t/2,h-st,h,'steel')]
    for s in (-1,1):
        y=s*(t/2+.002); p+=[slab(.03,w-.03,min(y,y+s*.004),max(y,y+s*.004),.04,.36,'quilt',.001)]
        p+=[bar((st-.004,y,.42),(st-.004,y,h-st),.012,.008,'chrome',.002),bar((w-st+.004,y,.42),(w-st+.004,y,h-st),.012,.008,'chrome',.002),bar((st,y,.424),(w-st,y,.424),.008,.012,'chrome',.002),bar((st,y,h-st-.004),(w-st,y,h-st-.004),.008,.012,'chrome',.002)]
        # pull handle / push bar
        yb=s*(t/2+.055); z=1.05
        if s<0: p+=[tube(crom([(w-.055,s*t/2,z-.19),(w-.055,yb-s*.01,z-.185),(w-.055,yb,z-.15),(w-.055,yb,z),(w-.055,yb,z+.15),(w-.055,yb-s*.01,z+.185),(w-.055,s*t/2,z+.19)],4),.011,12,'chrome'),lathe([(0,0),(.022,0),(.022,.005),(0,.006)],'chrome',16).moved(lambda A:A@rx(math.pi/2*-s).T+V(w-.055,s*t/2,z-.19)),lathe([(0,0),(.022,0),(.022,.005),(0,.006)],'chrome',16).moved(lambda A:A@rx(math.pi/2*-s).T+V(w-.055,s*t/2,z+.19))]
        else: p+=[tube([(.05,yb,z),(.3,yb,z),(w-.3,yb,z),(w-.05,yb,z)],.014,14,'chrome')]+[tube([(x,s*t/2,z),(x,yb,z)],.010,10,'chrome') for x in (.06,w-.06)]
        a=(w-.2,y+s*.006,1.18) if s<0 else (.2+.09,y+s*.006,1.18); r=(.09,0,0) if s<0 else (-.09,0,0); a=(w-st-.115,y+s*.002,1.20) if s<0 else (w-st-.025,y+s*.002,1.20); p+=[pic('pull' if s<0 else 'push',a,r,(0,0,.044),'print')]
    for z in (.25,1.1,h-.25): p+=[tube([(-.004,0,z-.05),(-.004,0,z+.05)],.011,10,'chrome')]
    g=Pile(); g+=pane(1,0,(st,w-st,.42,h-st)); return p,g
def service(w,h,sign,m='eaqua',round_=False):
    """a closed door seen from the room side (+y looks into the room), lower left at the origin"""
    p=Pile(); p+=[slab(0,w,-.02,.02,.008,h,m),slab(.05,w-.05,.02,.023,.05,.32,'quilt',.001)]
    for a in (0,): p+=[bar((-.035,.02,0),(-.035,.02,h+.07),.07,.06,'chrome'),bar((w+.035,.02,0),(w+.035,.02,h+.07),.07,.06,'chrome'),bar((0,.02,h+.035),(w,.02,h+.035),.06,.07,'chrome')]
    if round_:
        k=40; o=np.array([w/2,.0,1.52]); ring=[(.155,.018),(.185,.018),(.19,.028),(.175,.036),(.16,.034),(.150,.022)]; p+=[revolve([(r,y) for r,y in ring],k,'chrome','y',close=True).moved(lambda A:A+o)]
        p+=[slab(w-.17,w-.04,.02,.024,.95,1.35,'steel',.001)]
    else:
        p+=[pic(sign,(w/2+.13,.0215,1.50),(-.26,0,0),(0,0,.078),'print')]
        p+=[lathe([(0,0),(.026,0),(.026,.006),(.012,.012),(.011,.035),(.024,.045),(.028,.058),(.022,.070),(0,.074)],'chrome',20).moved(lambda A:A@rx(-math.pi/2).T+V(.07,.02,1.0))]
    return p
def build():
    room,props,out,glass,glow=(Pile() for _ in range(5))
    # floor and wall base
    n=7; m=3; xs=np.linspace(-X,X,2*n+1); ys=np.linspace(-Y,Y,m+1); room+=grid([[(x,y,0) for x in xs] for y in ys],'floor')
    room+=quad((DOOR[0],-YO,0),(DOOR[1],-YO,0),(DOOR[1],-Y,0),(DOOR[0],-Y,0),'steel')
    H=[*WIN,DOOR]; E=[ENDWIN]
    # front wall inside: panels below the glass, cream enamel above
    room+=[sheet(1,-Y,(-X,X),(0,SILL-.06),[DOOR],'quilt',1),sheet(1,-Y,(-X,X),(SILL-.06,SPRING),H,'ecream',1)]
    room+=[sheet(1,Y,(-X,X),(0,SILL-.06),[],'tile',-1),sheet(1,Y,(-X,X),(SILL-.06,1.62),[],'tile',-1),sheet(1,Y,(-X,X),(1.62,SPRING),[],'ecream',-1)]
    for s in (-1,1):
        room+=[sheet(0,s*X,(-Y,Y),(0,SILL-.06),[],'ered',-s),sheet(0,s*X,(-Y,Y),(SILL-.06,SPRING),E,'ecream',-s)]
        yy=np.linspace(-Y,Y,25); g=Mesh(); g.add([(s*X,y,SPRING) for y in yy]+[(s*X,y,ceil(y)) for y in yy],[[i,i+1,i+26,i+25] if s<0 else [i+1,i,i+25,i+26] for i in range(24)],'ecream'); room+=g
    # ceiling with chrome battens
    yy=np.linspace(-Y,Y,25); xs=np.linspace(-X,X,15); room+=grid([[(x,y,ceil(y)) for x in xs] for y in yy],'ceiling',flip=True)
    for x in xs[1:-1]: props+=prism([(x-.014,0),(x+.014,0),(x+.009,1),(x-.009,1)],(0,2,1),0,1,'chrome').moved(lambda A:np.stack([A[:,0],-Y+.02+A[:,1]*0+0*A[:,2]+(A[:,1])*0,A[:,2]],1)) if False else grid([[(x+dx,y,ceil(y)+dz) for dx,dz in ((-.016,-.0005),(-.012,-.006),(.012,-.006),(.016,-.0005))] for y in yy],'chrome',flip=True)
    # cornice: chrome lip hiding a glass tube of light on both long sides
    for s,mt in ((-1,'neonaqua'),(1,'neonred')):
        L=[(s*Y,SPRING-.055),(s*(Y-.075),SPRING-.055),(s*(Y-.085),SPRING-.045),(s*(Y-.085),SPRING-.010),(s*(Y-.080),SPRING-.006),(s*(Y-.075),SPRING-.012),(s*(Y-.075),SPRING-.040),(s*Y,SPRING-.040)]; g=grid([[(x,a,b) for x in (-X,-X/2,0,X/2,X)] for a,b in L],'chrome',flip=s<0); props+=g
        for a in range(6): x0=-X+.12+a*(2*X-.2)/6; glow+=tube([(x0,s*(Y-.045),SPRING-.006),(x0+.04,s*(Y-.045),SPRING+.012),(x0+1,s*(Y-.045),SPRING+.012),(x0+(2*X-.2)/6-.10,s*(Y-.045),SPRING+.012),(x0+(2*X-.2)/6-.06,s*(Y-.045),SPRING-.006)],.0085,8,mt)
    # chrome belt rails and skirting
    def rail(ax,c,s,u,z,h,d,m='chrome'):
        P=(lambda a,b:(c+s*a,b)); pr=[(0,z-h/2),(d*.8,z-h/2),(d,z-h/4),(d,z+h/4),(d*.8,z+h/2),(0,z+h/2)]; g=grid([[((c+s*a,t,b) if ax==0 else (t,c+s*a,b)) for t in np.linspace(u[0],u[1],9)] for a,b in pr],m,flip=(s>0)==(ax==1)); return g
    for z,h,d in ((SILL-.10,.05,.014),): 
        room+=[rail(0,-X,1,(-Y,Y),z,h,d),rail(0,X,-1,(-Y,-.62),z,h,d),rail(0,X,-1,(1.52,Y),z,h,d),rail(1,-Y,1,(-X,DOOR[0]-.06),z,h,d),rail(1,-Y,1,(DOOR[1]+.06,X),z,h,d)]
    for ax,c,s,u in ((0,-X,1,(-Y,Y)),(0,X,-1,(-Y,-.62)),(0,X,-1,(1.52,Y)),(1,-Y,1,(-X,DOOR[0]-.06)),(1,-Y,1,(DOOR[1]+.06,X)),(1,Y,-1,(-X,6.4)),(1,Y,-1,(7.4,X))): room+=rail(ax,c,s,u,.055,.11,.012,'black')
    room+=rail(1,Y,-1,(-X,X),1.62,.035,.012)
    # windows: reveals, frames both sides, ledge, glass
    for h in WIN:
        room+=reveal(1,-Y,-YO,h,'steel'); props+=frame(1,-Y+.006,h,.045,.030); out+=frame(1,-YO-.006,h,.055,.045); glass+=pane(1,-(Y+YO)/2,h); room+=[slab(h[0]-.05,h[1]+.05,-Y-.02,-Y+.075,h[2]-.022,h[2],'steel',.006)]
        a,b=h[0],h[1]
        if b-a>1: 
            for c in (a+(b-a)*.5,): props+=[bar((c,-(Y+YO)/2,h[2]),(c,-(Y+YO)/2,h[3]),.032,.03,'chrome')]
            props+=[bar((a,-(Y+YO)/2,h[3]-.30),(b,-(Y+YO)/2,h[3]-.30),.03,.026,'chrome')]
        for u in (a+.012,b-.012): props+=[bar((u,-(Y+YO)/2,h[2]),(u,-(Y+YO)/2,h[3]),.024,.05,'chrome')]
        for z in (h[2]+.012,h[3]-.012): props+=[bar((a,-(Y+YO)/2,z),(b,-(Y+YO)/2,z),.05,.024,'chrome')]
    for s in (-1,1):
        h=ENDWIN; c=s*(X+XO)/2; room+=reveal(0,s*X,s*XO,h,'steel'); props+=frame(0,s*(X-.006),h,.045,.030); out+=frame(0,s*(XO+.006),h,.055,.045); glass+=pane(0,c,h); room+=[slab(min(s*(X+.02),s*(X-.075)),max(s*(X+.02),s*(X-.075)),h[0]-.05,h[1]+.05,h[2]-.022,h[2],'steel',.006)]
        for u in (h[0]+.012,(h[0]+h[1])/2,h[1]-.012): props+=[bar((c,u,h[2]),(c,u,h[3]),.05,.03,'chrome')]
        for z in (h[2]+.012,h[3]-.30,h[3]-.012): props+=[bar((c,h[0],z),(c,h[1],z),.05,.024,'chrome')]
    # entrance: reveal, casing, mat, closer, bell
    room+=reveal(1,-Y,-YO,DOOR,'steel',False); props+=frame(1,-Y+.008,DOOR,.06,.036,bottom=False); out+=frame(1,-YO-.008,DOOR,.07,.05,bottom=False)
    q=Pile(); q+=[prism(rounded(1.15,.72,.03,3,(0,-2.70)),(0,1,2),.0005,.011,'rubber',.004)]
    for i in range(21): q+=[slab(-.52+i*.052-.014,-.52+i*.052+.014,-3.02,-2.38,.011,.0145,'rubber',.001)]
    props+=q
    # closed doors in the right-hand end wall and the way to the kitchen
    for y,t in ((-.32,'rest1'),(.72,'rest2')):
        d=service(.80,2.02,t,'eaqua'); props+=Pile.at(_turn(d,math.pi/2),X-.024,y-0.0,0)
    kd=service(.92,2.02,None,'steel',True); props+=Pile.at(_turn(kd,math.pi),6.9+.46,Y-.024,0)
    glow+=revolve([(.0,.0),(.152,.0)],40,'shade','y').moved(lambda A:A*V(1,-1,1)+V(6.9,Y-.044,1.52)) if False else Pile()
    props+=[lathe([(0,0),(.152,0)],'dark',40).moved(lambda A:A@rx(math.pi/2).T+V(6.9,Y-.046,1.52))]
    d,g=leaf(1.04-.012,2.105)
    outside(out)
    return dict(room=room,props=props,out=out,glass=glass,glow=glow,door=(d,(DOOR[0]+.006,-(Y+YO)/2,0)),doorglass=(g,(DOOR[0]+.006,-(Y+YO)/2,0)))
def _turn(p,a): return p.at(0,0,0,a)
def outside(out):
    H=[*WIN,DOOR]; E=[ENDWIN]; top=2.55
    for c,ax,ur,hs,f in ((-YO,1,(-XO,XO),H,-1),(YO,1,(-XO,XO),[],1),(-XO,0,(-YO,YO),E,-1),(XO,0,(-YO,YO),E,1)):
        lo=[(h[0],h[1],h[2],h[3]) for h in hs]; out+=[sheet(ax,c,ur,(-.12,.34),lo,'ered',f),sheet(ax,c,ur,(.34,.80),lo,'flute',f),sheet(ax,c,ur,(.80,SILL-.03),lo,'ered',f),sheet(ax,c,ur,(SILL-.03,HEAD+.06),lo,'ecream',f),sheet(ax,c,ur,(HEAD+.06,HEAD+.24),lo,'ered',f),sheet(ax,c,ur,(HEAD+.24,top),lo,'flute',f)]
        a,b=ur; k=1 if ax else 0; P=lambda u,z,o:(u,c+f*o,z) if ax==1 else (c+f*o,u,z)
        for z,h,d in ((-.10,.05,.03),(.34,.03,.02),(.80,.03,.02),(SILL-.075,.03,.02),(HEAD+.075,.03,.02),(HEAD+.24,.03,.02),(top,.07,.05)):
            S=[(a-.02,b+.02)]
            if z<DOOR[3]+.07 and ax==1 and f<0: S=[(a-.02,DOOR[0]-.07),(DOOR[1]+.07,b+.02)]
            for u,v in S: out+=[bar(P(u,z,d/2),P(v,z,d/2),d if ax==1 else d,h,'chrome',.004)]
    for sx in (-1,1):
        for sy in (-1,1): out+=[tube([(sx*XO,sy*YO,-.12),(sx*XO,sy*YO,1.2),(sx*XO,sy*YO,top)],.055,16,'chrome')]
    # brick footing
    for c,ax,ur,f in ((-YO+.05,1,(-XO+.05,XO-.05),-1),(YO-.05,1,(-XO+.05,XO-.05),1),(-XO+.05,0,(-YO+.05,YO-.05),-1),(XO-.05,0,(-YO+.05,YO-.05),1)): out+=[sheet(ax,c,ur,(-1.6,-.12),[],'brick',f)]
    # roof: a shallow vault with an eave, seams and closed ends
    yy=np.linspace(-YO-.16,YO+.16,29); rise=.72; hw=YO+.16; z=lambda y:top+.05+rise*(1-(abs(y)/hw)**2.2)
    xs=np.linspace(-XO-.16,XO+.16,15); out+=grid([[(x,y,z(y)) for x in xs] for y in yy],'steel')
    for x in xs: out+=grid([[(x+dx,y,z(y)+dz) for dx,dz in ((-.02,-.002),(-.012,.022),(.012,.022),(.02,-.002))] for y in yy],'steel')
    for s in (-1,1):
        e=s*(XO+.16); g=Mesh(); n=len(yy); g.add([(e,y,top) for y in yy]+[(e,y,z(y)) for y in yy],[[i,i+1,i+n+1,i+n] if s>0 else [i+1,i,i+n,i+n+1] for i in range(n-1)],'ered'); out+=g
        out+=[quad(*[(x,s*hw,t) for x,t in ((-XO-.16,top),(XO+.16,top),(XO+.16,top+.05),(-XO-.16,top+.05))][::(-1 if s>0 else 1)],'chrome')]
    a,b,c,d=XO+.16,hw,XO-.01,YO-.01      # only the edge that stands out past the walls
    for x0,x1,y0,y1 in ((-a,a,-b,-d),(-a,a,d,b),(-a,-c,-d,d),(c,a,-d,d)): out+=quad((x0,y1,top),(x1,y1,top),(x1,y0,top),(x0,y0,top),'ecream')
    for x,y,h in ((3.4,1.4,.75),(1.3,1.8,.55),(-5.4,1.2,.5)): out+=[lathe([(.13,-.3),(.13,h-.1),(.24,h-.08),(.24,h),(.05,h+.10),(0,h+.10)],'steel',20,(x,y,z(y)))]
    # steps with a landing, nosings and rails
    w=1.05; r=.175; y0=-YO; land=y0-1.10
    out+=[slab(-w,w,land,y0+.02,-1.0,-.012,'concrete',.008)]
    for i in range(3): out+=[slab(-w,w,land-.30*(i+1),land+.02-.30*i+.0,-1.1,-r*(i+1),'concrete',.008)]
    for i in range(4): y=land-.30*i; zt=-.012 if i==0 else -r*i; out+=[slab(-w+.03,w-.03,y+.004,y+.05,zt-.001,zt+.004,'steel',.001)]
    for s in (-1,1):
        x=s*(w-.07); T=[(x,y0-.10,.90),(x,land+.02,.90),(x,land-.60,.90-3*r+.02),(x,land-.93,.90-3*r+.02-.02)]; P=[(x,y0-.02,.90),(x,y0-.30,.90),(x,land+.10,.90),(x,land-.05,.86),(x,land-.45,.62),(x,land-.80,.41),(x,land-.92,.36),(x,land-.955,.30),(x,land-.92,.25),(x,land-.86,.25)]
        out+=[tube(crom(P,5),.022,12,'chrome')]
        for y,zt,zb in ((land+.14,.90,-.02),(land-.45,.62,-r*2),(y0-.35,.90,-.02)): out+=[tube([(x,y,zb),(x,y,zt)],.018,12,'chrome'),lathe([(0,0),(.045,0),(.045,.008),(.02,.014),(.018,.03)],'chrome',16,(x,y,zb))]
        out+=[tube([(x,y0-.02,.45),(x,land+.14,.45)],.012,10,'chrome')]
