"""Pictures for the arcade: a carpet full of planets and squiggles, and the maple of the lanes."""
import bpy,numpy as np,os,math
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex'); os.makedirs(OUT,exist_ok=True); n=1024; S=bpy.context.scene; rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
def noise(lo,hi,seed,fx=1.,fy=1.,p=1.):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; X,Y=np.meshgrid(f*fx,f*fy); R=np.hypot(X,Y); k=(R>=lo)&(R<=hi); a=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k/np.maximum(R,1)**p).real; return (a-a.mean())/a.std()
def save(name,a,q=90):
    i=bpy.data.images.new(name,n,n,alpha=False,float_buffer=False); i.colorspace_settings.name='Non-Color'; p=np.ones((n,n,4),np.float32); p[...,:3]=np.clip(a[...,:3],0,1); i.pixels.foreach_set(p.ravel()); R=S.render.image_settings; S.view_settings.view_transform='Raw' if 'Raw' in [v.name for v in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'; R.file_format='WEBP'; R.quality=q; R.color_mode='RGB'; i.save_render(os.path.join(OUT,name+'.webp'),scene=S)
def normal(h,s): gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; q=np.stack([-gx,-gy,np.ones_like(h)],2); q/=np.linalg.norm(q,axis=2)[...,None]; return q*.5+.5
y,x=np.mgrid[0:n,0:n].astype(float); wrap=lambda d:(d+n/2)%n-n/2
# ---- the carpet: 2.6 m across
c=np.tile(rgb('#1a1540'),(n,n,1))*(1+.10*noise(3,14,1))[...,None]; h=np.zeros((n,n)); r=np.random.default_rng(12); COL=[rgb(q) for q in ('#ff2f8e','#1fc4ff','#ffb340','#7dff4a','#8a5aff','#ff6a3a')]; spots=[]
def lay(d,col,edge=1.6):
    global c
    k=np.clip(.5-d/edge,0,1)[...,None]; c=c*(1-k)+col*k
def seg(px,py,qx,qy):
    X,Y=wrap(x-px),wrap(y-py); dx,dy=qx-px,qy-py; t=np.clip((X*dx+Y*dy)/(dx*dx+dy*dy),0,1); return np.hypot(X-t*dx,Y-t*dy)
tries=0
while len(spots)<46 and tries<4000:
    tries+=1; px,py=r.random(2)*n; R=r.choice([95,70,52,36,24],p=[.10,.18,.24,.28,.20])
    if all(math.hypot(wrap(px-a),wrap(py-b))>R+q+14 for a,b,q in spots): spots.append((px,py,R))
for i,(px,py,R) in enumerate(spots):
    A,B=COL[r.integers(6)],COL[r.integers(6)]; X,Y=wrap(x-px),wrap(y-py); t=r.random()*6.28; U=X*math.cos(t)+Y*math.sin(t); W=-X*math.sin(t)+Y*math.cos(t); d=np.hypot(X,Y); q=i%5
    if q==0: lay(d-R*.62,A); lay(np.hypot(U-R*.16,W-R*.16)-R*.40,A*.72+.28*B); e=np.abs(np.hypot(U/1.0,W/.30)-R*.98)-R*.055; e=np.where((W<0)|(d>R*.62),e,9.); lay(e,B)      # a planet with a ring
    elif q==1:                                     # a wavy line
        m=np.abs(W-R*.28*np.sin(U/R*6.2))-R*.10; lay(np.maximum(m,np.abs(U)-R*.95),A)
    elif q==2:                                     # a triangle, only its edge
        k=[(R*.9*math.cos(t+j*2.094),R*.9*math.sin(t+j*2.094)) for j in range(3)]; lay(np.minimum.reduce([seg(px+k[j][0],py+k[j][1],px+k[(j+1)%3][0],py+k[(j+1)%3][1]) for j in range(3)])-R*.09,A)
    elif q==3: a=np.arctan2(W,U); s=np.cos(5*a)*.22+.62; lay(d-R*s*1.05,A); lay(d-R*.24,B)       # a star
    else: [lay(np.abs(d-R*f)-R*.075,(A,B)[j%2]) for j,f in enumerate((.88,.56,.24))]          # rings
for i in range(190):
    px,py=r.random(2)*n; 
    if all(math.hypot(wrap(px-a),wrap(py-b))>q+6 for a,b,q in spots): lay(np.hypot(wrap(x-px),wrap(y-py))-r.uniform(1.6,4.2),COL[r.integers(6)]*.9)
loop=noise(150,420,3); c=c*(1+.16*loop+.05*noise(20,80,4))[...,None]; save('arccarpet',c,88); save('arccarpet_n',normal(loop*1.1+.3*noise(20,80,4),.32),86)
# ---- maple: narrow boards along y, 1.2 m across
k=30; w=n/k; X=np.minimum((x/w).astype(int),k-1); fx=x-X*w; r=np.random.default_rng(8); tone=r.normal(0,1,k)[X]; hue=r.normal(0,1,k)[X]; grain=np.zeros((n,n)); g1,g2=noise(6,300,5,1.,14.,.8),noise(3,120,6,1.,9.,1.1); sh=r.integers(0,n,k); 
for i in range(k): m=X[0]==i; grain[:,m]=np.roll(g1,sh[i],0)[:,m]*.6+np.roll(g2,sh[i],0)[:,m]*.6
c=rgb('#ffffff')*.90*(1+.050*tone+.060*grain)[...,None]*(1+.018*hue[...,None]*np.array([1,.2,-1.4])); joint=np.clip((1.3-np.minimum(fx,w-fx))/1.3,0,1); ends=np.zeros((n,n))
c=c*(1-.34*joint[...,None]); save('arclane',c,90); save('arclane_n',normal(-1.0*joint+.10*grain,.22),90); print('done')
