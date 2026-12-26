# the fine source once more, for the relief pictures: same turning of the head is done in node
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
z=np.load(D+'src.npz');F0=z['F0'];wid=z['wid'];uv=z['uv'];b=np.load(D+'base.npz');P=b['P'][wid].astype(np.float32);N=b['N'][wid].astype(np.float32);n=len(wid);T=np.zeros((n,2),np.float32);T[F0.ravel()]=uv.reshape(-1,2);T[:,1]=1-T[:,1]
f=open(D+'fine.bin','wb');np.array([n,len(F0)],np.uint32).tofile(f)
for a in (P,N,T,F0.astype(np.uint32)):np.ascontiguousarray(a).tofile(f)
say('fine',n,len(F0))
