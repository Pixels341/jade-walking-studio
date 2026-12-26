import numpy as np,time,sys,os
T0=time.time()
def say(*a):print('ROBIN %.1f'%(time.time()-T0),*a,flush=True)
S=.905
D=os.path.dirname(os.path.abspath(__file__))+'/'
def png(path,im):
    import zlib,struct
    im=np.ascontiguousarray(im.astype(np.uint8));h,w=im.shape[:2]
    raw=np.concatenate([np.zeros((h,1),np.uint8),im.reshape(h,-1)],1).tobytes()
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw,1))+ch(b'IEND',b''))
def splat(P,C,at,w,h,mm,yaw=0,r=1,pitch=0):
    """picture of points; at: middle (x,y,z), mm per pixel, yaw 0 = from the front (+z)"""
    c,s=np.cos(yaw),np.sin(yaw);Q=P-np.array(at);X=Q[:,0]*c-Q[:,2]*s;Z=Q[:,0]*s+Q[:,2]*c;Y=Q[:,1]
    if pitch:c,s=np.cos(pitch),np.sin(pitch);Y,Z=Y*c-Z*s,Y*s+Z*c
    x=np.round(X/mm*1000+w/2).astype(int);y=np.round(h/2-Y/mm*1000).astype(int)
    im=np.full((h,w,3),200,np.uint8);zb=np.full((h,w),-1e9)
    for dx in range(-(r//2),r-r//2):
        for dy in range(-(r//2),r-r//2):
            a,b=x+dx,y+dy;ok=(a>=0)&(a<w)&(b>=0)&(b<h);i=np.where(ok)[0];i=i[np.argsort(Z[i],kind='stable')]
            z2=np.full((h,w),-1e9);z2[b[i],a[i]]=Z[i];c2=np.zeros((h,w,3),np.uint8);c2[b[i],a[i]]=C[i];m=z2>zb;zb[m]=z2[m];im[m]=c2[m]
    return im
def sample(tex,uv):
    """uv as in the glb (v down)"""
    h,w=tex.shape[:2];x=uv[...,0]*w-.5;y=uv[...,1]*h-.5;i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=(x-i)[...,None];v=(y-j)[...,None]
    g=lambda a,b:tex[np.clip(b,0,h-1),np.clip(a,0,w-1)].astype(np.float32)
    return (g(i,j)*(1-u)+g(i+1,j)*u)*(1-v)+(g(i,j+1)*(1-u)+g(i+1,j+1)*u)*v
def edges(F,n):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1).astype(np.int64);k=np.unique(e[:,0]*n+e[:,1]);return np.stack([k//n,k%n],1)
def normals(P,F):
    N=np.zeros_like(P,np.float64);a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];n=np.cross(b-a,c-a)
    for k in range(3):
        for e in range(3):N[:,e]+=np.bincount(F[:,k],n[:,e],len(P))
    return N/np.maximum(np.linalg.norm(N,axis=1),1e-20)[:,None]
class Mean:
    """neighbour averages over the mesh"""
    def __init__(s,E,n):s.E=E;s.n=n;s.deg=np.maximum(np.bincount(E.ravel(),minlength=n),1)
    def __call__(s,v):
        a,b=s.E[:,0],s.E[:,1]
        if v.ndim==1:return (np.bincount(a,v[b],s.n)+np.bincount(b,v[a],s.n))/s.deg
        return np.stack([s(v[:,k]) for k in range(v.shape[1])],1)
def pieces(E,n,on):
    """label of connected areas where on holds, -1 elsewhere"""
    e=E[on[E[:,0]]&on[E[:,1]]];lab=np.arange(n)
    while True:
        m=np.minimum(lab[e[:,0]],lab[e[:,1]]);l=lab.copy();np.minimum.at(l,e[:,0],m);np.minimum.at(l,e[:,1],m);l=l[l]
        if (l==lab).all():break
        lab=l
    return np.where(on,lab,-1)
