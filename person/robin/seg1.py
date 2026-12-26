import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
z=np.load(D+'src.npz');Pb=z['P'];F=z['F'];uv=z['uv'].copy();uv[...,1]=1-uv[...,1];n=len(Pb)
P=np.stack([Pb[:,0]*S,(Pb[:,2]+.95)*S,-Pb[:,1]*S],1).astype(np.float64);tex=np.load(D+'tex0.npy',mmap_mode='r');say('read',n)
C=np.zeros((n,3));cn=np.bincount(F.ravel(),minlength=n)
cc=sample(tex,uv.reshape(-1,2));f=F.ravel()
for e in range(3):C[:,e]=np.bincount(f,cc[:,e],n)/cn
say('colours');N=normals(P,F);E=edges(F,n);say('normals, edges',len(E))
np.savez(D+'base.npz',P=P,N=N,C=C.astype(np.float32),E=E.astype(np.int32));say('saved')
png(D+'s1.png',np.concatenate([splat(P,C,(0,.86,0),900,1000,1.8,y,3) for y in (0,np.pi/2,np.pi)],1));say('picture')
