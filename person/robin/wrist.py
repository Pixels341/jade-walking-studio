import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
b=np.load(D+'base.npz');P,C,E=[b[k] for k in ('P','C','E')];r,g,bl=C.T
sk=(r-bl>28)&(r>135);dk=(r<100)&(bl>=r-4)
M=Mean(E,len(P));a=M(M(sk.astype(float)));q=(a>.25)&(a<.75)&(P[:,1]<1.1)&(P[:,1]>.8)&(np.abs(P[:,0])>.3)
for s in (1,-1):
    m=P[q&(P[:,0]*s>0)];c=m.mean(0);u=np.linalg.svd(m-c,full_matrices=False);say('cuff',s,len(m),'mid',c.round(4),'normal',u[2][2].round(3),'spread',(u[1]/np.sqrt(len(m))).round(4))
    h=P[sk&(P[:,0]*s>.38)&(P[:,1]<1.1)];say('   hand from',h.min(0).round(3),'to',h.max(0).round(3))
sh=(r>150)&(np.abs(r-bl)<30)&(P[:,1]<.1)
for s in (1,-1):
    m=P[sh&(P[:,0]*s>0)];say('shoe',s,m.min(0).round(3),m.max(0).round(3));k=m[(m[:,1]>.05)&(m[:,1]<.09)];say('   opening mid',((k.min(0)+k.max(0))/2).round(3))
