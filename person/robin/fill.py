# closes what lay below the hair: chest and hood, neck and the back of the head. Colours are taken from what is next to it.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
from mathutils import Vector
h=np.load(D+'hair0.npz');HP=h['P'].astype(float);HFc=h['F'];b0=np.load(D+'body0.npz');BP=b0['P'].astype(float);BFc=b0['F'];b=np.load(D+'base.npz');P0,C0=b['P'],b['C'];seg=np.load(D+'seg.npz')['hair'];gl=np.load(D+'thin.npz')['g']
def tree(Q):
    k=KDTree(len(Q))
    for i,q in enumerate(Q):k.insert(q,i)
    k.balance();return k
YC=1.462
# ---- skull and neck: ellipses per height, inside of everything that is seen
rows=[(1.36,.066,.060,-.040),(1.40,.058,.056,-.036),(1.44,.053,.054,-.030),(1.48,.053,.056,-.024),(1.51,.056,.062,-.018),(1.54,.062,.074,-.012),(1.57,.068,.084,-.010),(1.60,.0715,.089,-.010),(1.63,.070,.087,-.010),(1.655,.063,.077,-.011),(1.675,.051,.061,-.012),(1.690,.034,.040,-.013),(1.698,.014,.017,-.014)]
R=np.array(rows);ys=np.concatenate([np.arange(1.36,1.66,.01),[1.668,1.676,1.683,1.689,1.694,1.698]]);nt=64;SP=[]
kt=BVHTree.FromPolygons([tuple(p) for p in np.concatenate([HP,BP])],[tuple(t) for t in np.concatenate([HFc,BFc+len(HP)])])
for yy in ys:
    a,c,z0=[np.interp(yy,R[:,0],R[:,k]) for k in (1,2,3)]
    for k in range(nt):
        th=2*np.pi*k/nt;d=np.array([np.sin(th),0,np.cos(th)]);l=1/np.hypot(d[0]/a,d[2]/c);o=np.array([0,yy,z0]);hit=kt.ray_cast(Vector(o),Vector(d),.3);m=l
        if hit[0] is not None:m=min(l,hit[3]-(.010 if yy>1.5 and abs(th-np.pi)<1.9 else .0035))
        SP.append(o+d*max(m,.004))
SP=np.array(SP).reshape(len(ys),nt,3);q=SP.copy()
for k in range(6):  # even out
    q[1:-1]=.5*q[1:-1]+.125*(np.roll(q,1,1)+np.roll(q,-1,1))[1:-1]+.125*(q[:-2]+q[2:])
SP=q;ni,nj=len(ys),nt;SF=[]
for i in range(ni-1):
    for j in range(nj):a,b1,c,d=i*nj+j,i*nj+(j+1)%nj,(i+1)*nj+(j+1)%nj,(i+1)*nj+j;SF+=[(a,b1,c),(a,c,d)]
SP=SP.reshape(-1,3);SP=np.concatenate([SP,[SP[-nj:].mean(0)+[0,.001,0]]]);SF+=[((ni-1)*nj+j,(ni-1)*nj+(j+1)%nj,len(SP)-1) for j in range(nj)];SF=np.array(SF);SN=normals(SP,SF);say('skull and neck',len(SP),'faces out',((SN*(SP-SP.mean(0)*[1,0,1]-SP*[0,1,0])).sum(1)>0).mean().round(3))
# ---- chest and hood: the hair surface below the neck, pulled tight like a skin between its edges
use=(HP[HFc][:,:,1]<YC).any(1);f=HFc[use];ids=np.unique(f);mp=np.full(len(HP),-1);mp[ids]=np.arange(len(ids));f=mp[f];X=HP[ids].copy();n=len(X);E=edges(f,n)
e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1).astype(np.int64);kk,cnt=np.unique(e[:,0]*n+e[:,1],return_counts=True);rim=np.zeros(n,bool);o=kk[cnt==1];rim[o//n]=True;rim[o%n]=True
kb=tree(BP);d=np.array([kb.find(p)[2] for p in X]);top=rim&(X[:,1]>YC-.004)&(d>.004)
kn=BVHTree.FromPolygons([tuple(p) for p in SP],[tuple(t) for t in SF])
for i in np.where(top)[0]:
    v,nn,_,_=kn.find_nearest(Vector((X[i][0]*.55,X[i][1]-.004,-.03+(X[i][2]+.03)*.55)));X[i]=np.array(v)-np.array(nn)*.002
fix=rim;M=Mean(E,n);free=~fix;say('patch below the hair',n,'edge',rim.sum(),'at the neck',top.sum())
for k in range(2600):X[free]=(X+1.0*(M(X)-X))[free]
XN=normals(X,f)
# never in front of the hair it lies under
kh=BVHTree.FromPolygons([tuple(p) for p in HP],[tuple(t) for t in HFc]);out=0
for i in np.where(free)[0]:
    v,nn,_,dist=kh.find_nearest(Vector(X[i]));dd=(Vector(X[i])-v).dot(nn)
    if dd>-.003:X[i]=np.array(v)-np.array(nn)*.003;out+=1
for k in range(3):X[free]=(.5*X+.5*M(X))[free]
XN=normals(X,f);say('patch settled, moved below the hair',out)
# ---- colours: which cloth is nearest along the patch
vis=~seg&~gl;src=np.where(vis&(P0[:,1]>1.05)&(P0[:,1]<1.52)&(np.abs(P0[:,0])<.26))[0][::3];kc=tree(P0[src]);c=C0[src];r,g,bl=c.T;lum=.3*r+.6*g+.1*bl
kind=np.where((r-bl>28)&(r>140),0,np.where((lum>150)&(r-bl>2),1,2))  # skin, top, hoodie
lab=np.zeros((n,3))
for i in np.where(rim)[0]:
    if top[i]:lab[i]=[1,0,0] if X[i][2]>-.02 else [0,0,1];continue
    near=[j for _,j,_ in kc.find_n(Vector(X[i]),9)];w=np.bincount(kind[near],minlength=3).astype(float);lab[i]=w/w.sum()
for k in range(2600):lab[free]=M(lab)[free]
kk=lab.argmax(1);med=np.array([np.median(c[kind==k],0) for k in range(3)]);say('median colours',med.round(0).tolist());PC=med[kk];w=np.sort(lab,1);SC=np.zeros((len(SP),3))
ear=lambda p:(p[2]>.004+.6*max(0,1.52-p[1]))or p[1]<1.50
hairc=np.median(C0[seg],0)*.62
for i,p in enumerate(SP):SC[i]=med[0]*[.93,.88,.86] if (ear(p) and p[1]<1.60+.4*max(0,p[2])) else hairc
np.savez(D+'fill0.npz',P=np.concatenate([X,SP]),F=np.concatenate([f,SF+n]),C=np.concatenate([PC,SC]),N=np.concatenate([XN,SN]),chest=n)
A=np.concatenate([X,SP]);AC=np.concatenate([PC,SC])
def pic(y,p=0):
    from numpy import pi
    B=BP[(BP[:,1]>1.0)];CB=np.full((len(B),3),150.);Q=np.concatenate([B,A]);CC=np.concatenate([CB,AC]);NN=np.concatenate([b0['N'][BP[:,1]>1.0],np.concatenate([XN,SN])]);vw=np.array([np.sin(y),0,np.cos(y)]);m=NN@vw>0;sh=.45+.55*np.clip(NN@(vw*.8+np.array([.1,.55,0])),0,1);return splat(Q[m],(CC*sh[:,None])[m],(0,1.4,0),700,900,.75,y,7)
png(D+'f1.png',np.concatenate([pic(a) for a in (0,.9,np.pi/2+.5,np.pi)],1));say('ok')
