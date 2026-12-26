"""The license plate: the picture tag.jpg on a thin metal plate with rounded corners, held by four bolts."""
from geo import *; from parts import ell; from scene import PLANES
RATIO=986/2000; HOLES=((.209,.1065),(.789,.1065),(.209,.892),(.789,.892))        # where the bolts go, as parts of the picture from its top left corner
def tag(q,c,n,name,w=.312,deep=.016,up=(0,0,1)):
    """q: mesh to add to (never mirrored), c: centre of the back of the plate, n: the way it faces, name: tag_f or tag_b"""
    c=np.array(c,float); n=np.array(n,float)/np.linalg.norm(n); up=np.array(up,float); up-=n*(up@n); up/=np.linalg.norm(up); r=np.cross(up,n); h=w*RATIO; at=lambda a,b,o:c+r*a+up*b+n*o
    def ring(e,k=9):
        a,b=w/2+e,h/2+e; R=.068*w+e; return [(sx*(a-R)+R*math.cos(t),sy*(b-R)+R*math.sin(t)) for sx,sy,t0 in ((1,1,0),(-1,1,.5),(-1,-1,1),(1,-1,1.5)) for t in np.linspace(t0*math.pi,(t0+.5)*math.pi,k)]
    def rows(L,m): N=len(L[0]); P=[at(a,b,o) for l,o in zip(L,[x for x in m[1]]) for a,b in l]; q.add(P,[[i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j] for i in range(len(L)-1) for j in range(N)],m[0])
    rows([ring(.006),ring(.006),ring(.0045),ring(.001),ring(-.004)],('satin',(-deep,.0035,.0050,.0050,.0025)))
    rows([ring(-.0008),ring(-.0008),ring(-.0020)],('gloss',(-.004,.0040,.0046))); f=ring(-.0020); N=len(f); q.add([at(a,b,.0046) for a,b in f],[list(range(N))],name); PLANES[name]=(at(-w/2,-h/2,.0046),r*w,up*h)
    R=np.stack([r,up,n],1)
    for a,b in HOLES: p=at((a-.5)*w,(.5-b)*h,.0044); q.merge(ell(tuple(p),(.0056,.0056,.0030),'steel',18,8,2.4,R)); q.merge(box(p+n*.0028,(.0072,.0011,.0010),'shut',.0002,1,R))
def put(q,f,z,w,name,out=.003,deep=.016,back=False):
    """a plate lying on the front or back of a car: f(x,z) is the body surface, out how far it stands off (negative: sunk into a recess)"""
    h=w*RATIO; p=lambda x,k:np.array(f(x,z+k*h/2),float).reshape(-1)[:3]; s=1 if back else -1; t=p(0,1)-p(0,-1); n=V(0,t[2],-t[1])*(1 if t[2]*s>0 else -1); n/=np.linalg.norm(n); m=(p(0,1)+p(0,-1))/2; far=max((p(x*w/2,k)-m)@n for x in (0,.5,1) for k in (-1,0,1)); tag(q,m+n*(far+out),n,name,w,deep)
