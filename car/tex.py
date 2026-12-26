"""Tileable surface textures made from noise: leather grain, perforation, carpet, carbon weave, speaker mesh."""
import bpy,numpy as np
TILE={'pinline':.024,'turned':.088,'wood':.42,'velour':.05,'leather':.075,'greyleather':.075,'greycloth':.05,'leather2':.075,'perf':.050,'carpet':.11,'carbon':.030,'speaker':.036,'suede':.05,'plastic':.045,'rubber':.05}
_c={}
def noise(n,lo,hi,seed):
    """periodic noise with detail between two frequencies"""
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n; R=np.hypot(*np.meshgrid(f,f)); k=(R>=lo)&(R<=hi); a=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*k*1/np.maximum(R,1)**.5).real; return (a-a.mean())/a.std()
def cells(n,m,seed):
    """distance to the nearest cell border, wrapping round"""
    r=np.random.default_rng(seed); P=r.random((m,2))*n; y,x=np.mgrid[0:n,0:n]; a=np.full((n,n),1e9); b=a.copy()
    for p in P:
        dx=np.abs(x-p[0]); dy=np.abs(y-p[1]); d=np.hypot(np.minimum(dx,n-dx),np.minimum(dy,n-dy)); b=np.minimum(b,np.maximum(a,d)); a=np.minimum(a,d)
    return b-a
def dots(n,k,r,hexa=True):
    y,x=np.mgrid[0:n,0:n]/n*k; row=np.floor(y).astype(int); u=(x+(row%2)*.5*hexa)%1-.5; v=y%1-.5; return np.clip((r-np.hypot(u,v))/.06,0,1)
def image(name,a,data=False):
    h,w=a.shape[:2]; i=bpy.data.images.new(name,w,h,alpha=False,is_data=data); q=np.ones((h,w,4),np.float32); q[...,:3]=a if a.ndim==3 else a[...,None]; i.pixels.foreach_set(q.ravel()); i.pack(); return i
def normal(name,h,s):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*s; n=np.stack([-gx,-gy,np.ones_like(h)],2); n/=np.linalg.norm(n,axis=2)[...,None]; return image(name,n*.5+.5,True)
srgb=lambda c:np.clip(np.where(c<=.0031308,12.92*c,1.055*np.maximum(c,1e-9)**(1/2.4)-.055),0,1)
def tint(n): import scene; return scene.MATS[n][0]
def get(kind):
    """(colour image or None, normal image or None)"""
    if kind in _c: return _c[kind]
    n=256; g=lambda:np.clip(cells(n,420,3)/5,0,1)**.7+.10*noise(n,10,60,4)
    if kind in ('leather','leather2','greyleather'):
        if 'grain' not in _c: _c['grain']=normal('leather grain',g(),.55)
        r=None,_c['grain']
    elif kind=='perf':
        d=dots(n,8,.17); c=np.where(d[...,None]>.5,.0012,.0205)*(1+.05*noise(n,10,60,9))[...,None]*np.ones(3); r=image('perforated colour',srgb(c)),normal('perforated relief',g()*.55-2.2*d,.55)
    elif kind=='carpet':
        h=noise(n,18,90,5); r=image('carpet colour',srgb(np.clip(.0165+.0075*h,.003,.06)[...,None]*np.array([1,1,1.05])*np.array(tint('carpet'))/np.array([.010,.010,.011]))),normal('carpet pile',h,.55)
    elif kind=='paint':                                # brushed steel: long fine scratches along u
        a=np.random.default_rng(21).standard_normal((n,n)); f=np.fft.fftfreq(n)*n; k=np.exp(-(np.abs(f)[None,:]/5)**2)*np.exp(-(np.abs(f)[:,None]/70)**2); h=np.fft.ifft2(np.fft.fft2(a)*k).real; h/=h.std(); r=image('brushed steel',srgb(np.clip(.50+.016*h,0,1)[...,None]*np.array([1,1.008,1.018]))),normal('brushed relief',h,.020)
    elif kind=='turned':                               # engine-turned metal: rows of polished circles, each lying over the one before
        k=4; s=n//k; y,x=np.mgrid[0:n,0:n]; H=np.zeros((n,n)); C=np.zeros((n,n)); G=np.random.default_rng(5).standard_normal(400)
        for j in range(k):
            for i in range(k):
                cx,cy=(i+.5)*s,(j+.5)*s; dx=(x-cx+n/2)%n-n/2; dy=(y-cy+n/2)%n-n/2; d=np.hypot(dx,dy); m=d<s*.70; ring=G[np.clip((d*2.2).astype(int),0,399)]; H=np.where(m,ring*.35-d*.055,H); a=np.arctan2(dy,dx); C=np.where(m,.42+.30*np.cos(2*(a-.9))*np.clip(d/(s*.35),0,1)+.035*ring,C)
        r=image('turned metal',srgb(np.clip(C*.95+.10,.05,.95)[...,None]*np.array([1,1.0,1.01]))),normal('turned relief',H,.10)
    elif kind=='wood':                                 # long, slightly wavy grain
        y,x=np.mgrid[0:n,0:n]/n; w=.012*np.sin(2*np.pi*(x+.2))+.008*np.sin(4*np.pi*x+1); a=np.random.default_rng(8).standard_normal((n,n)); f=np.fft.fftfreq(n)*n; q=lambda u,v:np.fft.ifft2(np.fft.fft2(a)*np.exp(-(np.abs(f)[None,:]/u)**2)*np.exp(-(np.abs(f)[:,None]/v)**2)).real; h=q(3,26); h/=h.std(); g2=q(9,110); g2/=g2.std(); row=np.sin(2*np.pi*(9*y+2.4*np.sin(2*np.pi*x)*.18+.35*h)); c=np.clip(.55+.24*row+.16*h+.10*g2,.05,1.4); r=image('wood grain',srgb(np.clip(c[...,None]*np.array(tint('wood'))*1.35,0,1))),normal('wood relief',g2,.05)
    elif kind=='pinline':                              # glossy trim with fine standing lines
        x=np.arange(n)/n*8*2*np.pi; l=np.clip(.5+.5*np.cos(x),0,1)**3; c=(.0050+.105*l)[None,:,None]*np.ones((n,1,1))*np.array([1,1,1.04]); r=image('fine lines',srgb(c)),normal('fine relief',np.tile(l*.6,(n,1)),.12)
    elif kind in ('suede','greycloth','velour'): r=None,normal('suede nap',noise(n,30,110,6),.22)
    elif kind=='plastic': r=None,normal('moulded grain',np.clip(cells(n,900,8)/3,0,1)+.05*noise(n,30,90,2),.30)
    elif kind=='rubber': r=None,normal('rubber',noise(n,40,110,12),.2)
    elif kind=='carbon':
        y,x=np.mgrid[0:n,0:n]; t=n//8; X,Y=x//t,y//t; over=((X+Y)%4)<2; fu=(x%t)/t-.5; fv=(y%t)/t-.5; b=np.where(over,1-1.7*np.abs(fu),1-1.7*np.abs(fv)); fib=.10*np.sin(np.where(over,x,y)*2*np.pi/ (t/6)); c=np.where(over,.050,.020)*(.35+.75*np.clip(b,0,1))*(1+fib); r=image('carbon weave',srgb(c[...,None]*np.array([1,1,1.04]))),normal('carbon relief',np.clip(b,0,1),.35)
    elif kind=='speaker':
        d=dots(n,8,.30); r=image('speaker mesh',srgb(np.where(d[...,None]>.5,.0010,.030)*np.ones(3))),normal('speaker relief',-1.6*d,.6)
    _c[kind]=r; return r
