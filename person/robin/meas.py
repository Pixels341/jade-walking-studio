import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
b=np.load(D+'base.npz');P,N,C=[b[k] for k in ('P','N','C')];x,y,z=P.T;r,g,bl=C.T
skin=(r-bl>28)&(r>130)
for s in (1,-1):
    q=P[(x*s>.24)&(y>.75)&(y<1.45)];w=q[(q[:,0]*s>.25)&(q[:,0]*s<.45)];c0=w.mean(0);d=np.linalg.svd(w-c0,full_matrices=False)[2][0];d*=np.sign(d[0]*s)
    say('side',s,'axis',d.round(3));t=(q-c0)@d
    for a in np.arange(t.min(),t.max(),.02):
        m=q[(t>=a)&(t<a+.02)]
        if len(m)<20:continue
        c=(m.min(0)+m.max(0))/2;u=m-m.mean(0);u=u-np.outer(u@d,d);say('  t %.2f'%a,'mean',m.mean(0).round(3),'size',(np.sqrt((u**2).sum(1).max())*2).round(3),'skin %.2f'%skin[(x*s>.24)&(y>.75)&(y<1.45)][(t>=a)&(t<a+.02)].mean())
for s in (1,-1):
    say('leg',s)
    for a in np.arange(0,.98,.04):
        m=P[(x*s>0)&(y>=a)&(y<a+.012)&(np.abs(x)<.26)];say('  y %.2f'%a,'mid',((m.min(0)+m.max(0))/2).round(3),'size',(m.max(0)-m.min(0)).round(3)[[0,2]])
say('torso')
for a in np.arange(.9,1.72,.04):
    m=P[(np.abs(x)<.2)&(y>=a)&(y<a+.012)];say('  y %.2f'%a,'x',m[:,0].min().round(3),m[:,0].max().round(3),'z',m[:,2].min().round(3),m[:,2].max().round(3))
png(D+'m1.png',splat(P,C,(0,.86,0),1500,1750,1.0,0,3))
