"""More surfaces for the arcade: grained upholstery, brushed steel, small wall tiles. blender -b --factory-startup -P land/arctex2.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex.py'),encoding='utf8').read(); exec(compile(src[:src.index('# ---- the carpet')].replace('__file__',repr(os.path.abspath(__file__))),'arctex','exec'))
one=np.ones((n,n,3))
# ---- vinyl: small creased cells, .42 m across
r=np.random.default_rng(5); pts=r.random((5200,2))*n; from mathutils.kdtree import KDTree
K=KDTree(len(pts)*9); m=0
for a in (-1,0,1):
    for b in (-1,0,1):
        for q in pts: K.insert((q[0]+a*n,q[1]+b*n,0),m); m+=1
K.balance(); s=2; d1=np.zeros((n//s,n//s)); d2=d1.copy()
for i in range(n//s):
    for j in range(n//s): f=K.find_n((j*s,i*s,0),2); d1[i,j]=f[0][2]; d2[i,j]=f[1][2]
e=np.clip((d2-d1)/5.,0,1); e=np.repeat(np.repeat(e,s,0),s,1); F=np.fft.fft2(e); fr=np.fft.fftfreq(n)*n; X,Y=np.meshgrid(fr,fr); e=np.fft.ifft2(F*np.exp(-(X*X+Y*Y)/(2*150.**2))).real
soft=noise(2,9,9); save('arcvinyl',one*np.clip(.93-.10*(1-e)+.022*soft,0,1)[...,None],88); save('arcvinyl_n',normal(e*1.5+.10*noise(120,400,3),.55),86)
# ---- brushed steel: fine lines along x, .8 m across
g=noise(4,480,21,1,1,.4)*0+np.real(np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*(np.abs(X)<7)*(np.abs(Y)>20)*(np.abs(Y)<420))); g/=g.std(); save('arcsteel',one*np.clip(.90+.030*g+.02*soft,0,1)[...,None],88); save('arcsteel_n',normal(g*.5,.16),86)
# ---- tiles, 10 cm, 1.2 m across: 12 by 12
c=n/12; tx,ty=x%c,y%c; ed=np.minimum(np.minimum(tx,c-tx),np.minimum(ty,c-ty)); j=np.clip((ed-1.6)/2.2,0,1); cell=(x//c+12*(y//c)).astype(int); tone=r.normal(0,1,144)[cell]; tilt=r.normal(0,.0012,(144,2)); h=j*1.6+tilt[cell,0]*(tx-c/2)*9+tilt[cell,1]*(ty-c/2)*9
save('arctile',one*np.clip(j*(.955+.018*tone)+(1-j)*.62,0,1)[...,None],90); save('arctile_n',normal(h,.6),88); print('done')
