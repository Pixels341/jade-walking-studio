import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
b=np.load(D+'base.npz');P,N,C,E=[b[k] for k in ('P','N','C','E')];n=len(P);M=Mean(E,n);x,y,zz=P.T
r,g,bl=C.T;lum=.3*r+.6*g+.1*bl
hd=(y>1.0)
hair0=(r-bl>7)&(lum<112)&(r>=g-1)&(y>1.02)&(np.abs(x)<.27)
for nm,q in (('hair-ish',hair0),):say(nm,q.sum())
# soft vote among neighbours
s=hair0.astype(np.float64)
for k in range(14):s=.5*s+.5*M(s)
h=s>.5
lab=pieces(E,n,h);ids,c=np.unique(lab[lab>=0],return_counts=True);o=np.argsort(-c)
for i in o[:12]:q=P[lab==ids[i]];say('piece',c[i],q.min(0).round(3),q.max(0).round(3))
hair=lab==ids[o[0]]
np.savez(D+'seg.npz',hair=hair)
V=C.copy();V[hair]=[230,60,200];Vb=C.copy();Vb[h&~hair]=[0,255,0];Vb[hair]=Vb[hair]*.5+np.array([115,30,100])
png(D+'s2.png',np.concatenate([splat(P,Vb,(0,1.38,0),700,1000,.8,yy,3) for yy in (0,np.pi/2,np.pi)],1))
png(D+'s3.png',np.concatenate([splat(P,C,(0,1.60,0),1000,1000,.26,0,9),splat(P,Vb,(0,1.60,0),1000,1000,.26,0,9)],1));say('ok')
