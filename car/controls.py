"""Parts that move or light up by themselves in the app: switches, lamps, windows, wipers, the soft top."""
from geo import *
from scene import control,PLANES
RIGHT=V(-1,0,0); UP=V(0,0,1)
def door_control(name,q,at,axis,kind='push',amount=.003,words=None,other=None):
    """the same switch on both doors; other: its name on the passenger's door"""
    at=np.array(at,float); axis=np.array(axis,float); turns=kind in ('turn','lever','flip'); control((other or name)+'_p',q.mirrored(),at*V(-1,1,1),axis*(V(1,-1,-1) if turns else V(-1,1,1)),kind,amount,'door_R')
    if words: q.merge(words)
    control(name,q,at,axis,kind,amount,'door_L')
def wheel_controls(L,WC,WT):
    """L: (name, mesh, centre) laid out on the flat steering wheel"""
    ax=V(0,math.cos(WT),math.sin(WT)); M=np.stack([V(-1,0,0),V(0,-math.sin(WT),math.cos(WT)),ax],1)
    for name,q,c in L:
        w=q.moved(lambda A:A@M.T+WC); w=w.flip() if np.linalg.det(M)<0 else w; control(name,w,M@np.array(c,float)+WC,-ax,'push',.0022,'steering')
    L.clear()
def both(q): r=Mesh(); r.merge(q); r.merge(q.mirrored()); return r
def window(xb,belt,pil,y1,ztop,xtop,slide):
    """side window that slides down into the door. pil: the windscreen pillar it runs along"""
    pil=np.array(pil); ys=np.concatenate([np.linspace(pil[0][1]+.02,pil[-1][1],22),np.linspace(pil[-1][1],y1,24)[1:]]); H=ztop(0) if callable(ztop) else ztop; rows=[]
    for y in ys:
        b=belt(y); t=min(H,float(np.interp(y,pil[:,1],pil[:,2]))-.026) if y<pil[-1][1] else H-.012*((y-pil[-1][1])/(y1-pil[-1][1]))**2; t=max(t,b+.001); x0=xb(y)
        if y>y1-.05: t-=.030*((y-y1+.05)/.05)**2
        rows.append([(lerp(x0,xtop,(z-b)/(H-b))+.010*math.sin(math.pi*min(1,(z-b)/(H-b))),y,z) for z in np.linspace(b-.002,t,9)])
    door_control('window',grid(np.array(rows),'glass'),(0,0,0),slide,'window',1)
def wiper(name,path,g,sweep):
    """arm lying at the foot of the screen; g: direction up the glass where it starts"""
    p=np.array(path); q=tube(p,.0058,6,'satin'); q.merge(tube(p[1:]+V(0,0,-.006),.0030,5,'rubber')); q.merge(revolve([(.012,-.012),(.012,.006),(.0005,.008)],14,'gloss','z').moved(lambda A:A+p[0])); g=np.array(g,float); control(name,q,p[0],np.cross(V(1,0,0),g/np.linalg.norm(g)),'wiper',sweep)
def softtop(S,base,belt,back,glass):
    """fabric roof. S: stations (y, height in the middle, height at the edge, half width); base: deck height under the last one"""
    S=np.array(S,float); f=[pch(S[:,0],S[:,k]) for k in (1,2,3)]; ys=np.linspace(S[0][0],S[-1][0],46); q=Mesh(); T=[*np.linspace(0,.80,14),.86,.91,.95,.98,1.0]; at=lambda y,t:V(float(f[2](y))*t,y,float(f[0](y))-(float(f[0](y))-float(f[1](y)))*t**3.2+.0035*math.sin(y*31)*(1-t)*t*2)
    G=[[at(y,t) for t in T]+[V(float(f[2](y))+.008,y,float(f[1](y))-.014),V(float(f[2](y))+.004,y,float(f[1](y))-.032)] for y in ys]; g=grid(np.array(G),'fabric',flip=True); w=len(G[0])-1
    for i in range(len(g.F)):
        y=(ys[i//w]+ys[i//w+1])/2
        if glass[0]<y<glass[1] and i%w<glass[2]: g.M[i]='glass'
    q.merge(g); X=glass[2]; e=[at(glass[0],t) for t in T[:X+1]]+[at(y,T[X]) for y in np.linspace(*glass[:2],9)[1:]]+[at(glass[1],t) for t in T[:X+1][::-1]]; q.merge(tube(np.array(e)+V(0,0,.001),.0045,6,'satin',cap=False))
    y=np.linspace(back,S[-1][0],14); q.merge(grid(np.array([[lerp(V(float(f[2](a))+.004,a,float(f[1](a))-.030),V(*belt(a)),k)+V(.010*math.sin(math.pi*k),0,0) for k in np.linspace(0,1,8)] for a in y]),'fabric')); q.merge(tube(np.array([at(S[0][0],t) for t in T])+V(0,-.004,-.004),.010,8,'satin',cap=False,sq=(.7,1.2)))
    control('softtop',both(q),(0,S[-1][0],base),(0,0,0),'top',1)
