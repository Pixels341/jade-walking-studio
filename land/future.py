"""What is still to come: towers, homes, domes, flying cars, a railway on stilts."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *; from parts import *
WHITE='#e9edf1'; GREY='#a9b2be'; DARK='#3a414c'; BLUE='#1c3346'
def smoothN(P,F):
    N=np.zeros_like(P); e=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]); [np.add.at(N,F[:,q],e) for q in range(3)]; return N/(np.linalg.norm(N,axis=1)[:,None]+1e-9)
def loft(k,S,mat,col,m=24,axis='z',ends=True,flat=.0,arc=(0,2*PI),shade=None):
    """a skin over cross-sections: (z, middle y, half width, up, down, squareness)"""
    m={0:m,1:max(8,m//2),2:8}[k.lod]; S=np.array(S,float); n=len(S)
    if k.lod==0 and n>2:
        t=np.linspace(0,n-1,(n-1)*3+1); i=np.clip(t.astype(int),0,n-2); f=(t-i)[:,None]; g=lambda j:S[np.clip(j,0,n-1)]; p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2); S=.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3); S[:,2:5]=np.maximum(S[:,2:5],.002); n=len(S)
    a=np.linspace(arc[0],arc[1],m+1); c,s=np.cos(a),np.sin(a); P=np.zeros((n,m+1,3)); 
    for i,(z,y,w,u,d,q) in enumerate(S): e=2/q; P[i]=np.stack([w*np.sign(c)*abs(c)**e,y+np.where(s>0,u,d)*np.sign(s)*abs(s)**e,0*c+z],1)
    P=P.reshape(-1,3); i=np.arange(n-1)[:,None]*(m+1)+np.arange(m)[None]; F=np.concatenate([np.stack([i,i+1,i+m+2],-1).reshape(-1,3),np.stack([i,i+m+2,i+m+1],-1).reshape(-1,3)]); N=smoothN(P,F); mid=np.repeat(np.stack([0*S[:,0],S[:,1],S[:,0]],1),m+1,0)
    if (N*(P-mid)).sum()<0: F=F[:,::-1]; N=-N
    if arc[1]-arc[0]>6.2: j=np.arange(n)*(m+1); q=N[j]+N[j+m]; N[j]=N[j+m]=q/(np.linalg.norm(q,axis=1)[:,None]+1e-9)
    uv=np.stack([P[:,2],np.tile(a,n)*S[:,2].max()],1)/2.; k.raw(P,N,F,uv,col,mat,shade)
    if ends and arc[1]-arc[0]>6.2:
        for g,sg in ((0,-1),(n-1,1)):
            if S[g][2]>.03: o=g*(m+1); R=P[o:o+m+1]; Q=np.r_[R,[R[:-1].mean(0)]]; k.raw(Q,np.tile(V(0,0,sg),(len(Q),1)),[[m+1,j,j+1] if sg>0 else [m+1,j+1,j] for j in range(m)],Q[:,:2]/2,col,mat,shade)
def ngon(n,r,a0=0): return [(r*math.sin(a0-i*2*PI/n),r*math.cos(a0-i*2*PI/n)) for i in range(n)][::-1]
def rect(w,d): return [(w/2,-d/2),(-w/2,-d/2),(-w/2,d/2),(w/2,d/2)][::-1]
def spin(P,a): c,s=math.cos(a),math.sin(a); return [(x*c+z*s,-x*s+z*c) for x,z in P]
def quads(k,Q,n,mat,cols):
    """many upright or level rectangles at once: rows of (x0,x1,a0,a1,b); n: 'z' faces +z at b, 'y-' faces down"""
    if not len(Q): return
    Q=np.array(Q,float); m=len(Q); P=np.zeros((m,4,3)); 
    if n=='z': P[:,:,0]=Q[:,[0,1,1,0]]; P[:,:,1]=Q[:,[2,2,3,3]]; P[:,:,2]=Q[:,4:5]; N=V(0,0,1); F=[[0,1,2],[0,2,3]]
    elif n=='y-': P[:,:,0]=Q[:,[0,1,1,0]]; P[:,:,2]=Q[:,[2,2,3,3]]; P[:,:,1]=Q[:,4:5]; N=V(0,-1,0); F=[[0,1,2],[0,2,3]]
    else: P[:,:,0]=Q[:,[0,1,1,0]]; P[:,:,2]=Q[:,[2,2,3,3]]; P[:,:,1]=Q[:,4:5]; N=V(0,1,0); F=[[0,2,1],[0,3,2]]
    F=(np.arange(m)[:,None,None]*4+np.array(F)[None]).reshape(-1,3); a,b=((0,1) if n=='z' else (0,2)); u=SIZE.get(mat,1.); k.raw(P.reshape(-1,3),np.tile(N,(4*m,1)),F,P.reshape(-1,3)[:,[a,b]]/u+k.r.random(2),np.repeat(np.array([rgb(c) for c in cols]),4,0) if len(cols)==m else np.tile(rgb(cols[0]),(4*m,1)),mat)
LIT=['#a08a66','#9a8f7a','#7f8f9a','#ac9468','#8f8a80']; OFF=['#1b242c','#202a32','#18222a']
def edge(k,p,q,y,fh,o):
    """one side of one floor. o: style"""
    p,q=V(p[0],0,p[1]),V(q[0],0,q[1]); d=q-p; L=np.linalg.norm(d); d/=L; n=np.cross(V(0,1,0),d); n=n if n@(p+q)>0 else -n; r=k.r; sp=o.get('sp',.85); W=o.get('wall',WHITE); lit=o.get('lit',.45)
    with k.at((p[0]+q[0])/2,y,(p[2]+q[2])/2,math.atan2(n[0],n[2])):
        nb=max(1,round(L/o.get('bay',1.5))); X=np.linspace(-L/2,L/2,nb+1)
        if k.lod==2: quads(k,[(-L/2,L/2,0,sp,0)],'z','panel',[W]); on=r.random()<lit; quads(k,[(-L/2,L/2,sp,fh,-.02)],'z','room' if on else 'gloss',[LIT[int(r.random()*5)] if on else '#2b4152']); return
        if k.lod==1:
            quads(k,[(-L/2,L/2,0,sp,.06)],'z','panel',[W]); quads(k,[(-L/2,L/2,-.0,.06,sp)],'y+','panel',[W]); g=max(1,nb//2); X=np.linspace(-L/2,L/2,g+1); on=r.random(g)<lit; quads(k,[(X[i],X[i+1]-.12,sp,fh,0) for i in range(g) if on[i]],'z','room',[LIT[i%5] for i in range(g) if on[i]]); quads(k,[(X[i],X[i+1]-.12,sp,fh,0) for i in range(g) if not on[i]],'z','gloss',['#2b4152']*int((~on).sum())); quads(k,[(X[i+1]-.12,X[i+1],sp,fh,.02) for i in range(g)],'z','panel',[W]); return
        k.box(L+o.get('over',.0),sp,.16,0,0,-.02,'panel',W,.02,vary=.015,cut=3.); 
        if o.get('fin'): k.box(L+.05,.07,.42,0,sp-.05,.20,'panel',W,.012,vary=.01)
        k.quad((-L/2,sp,-.03),(L/2,sp,-.03),(L/2,fh,-.03),(-L/2,fh,-.03),'glass'); dp=1.7; on=r.random(nb)<lit
        for i in range(1,nb):
            if on[i] != on[i-1] and r.random()<.6: on[i]=on[i-1]
        for lt in (True,False): idx=[i for i in range(nb) if on[i]==lt]; c=[LIT[int(r.random()*5)] if lt else OFF[int(r.random()*3)] for i in idx]; quads(k,[(X[i],X[i+1],sp-.2,fh,-dp) for i in idx],'z','room' if lt else 'dark',c); quads(k,[(X[i],X[i+1],-dp,-.03,fh-.02) for i in idx],'y-','room' if lt else 'dark',['#b8b0a0' if lt else '#39424a']*len(idx))
        # what stands in the rooms
        for i in range(nb):
            if on[i] and r.random()<.7: kind=int(r.random()*4); x=(X[i]+X[i+1])/2; w=X[i+1]-X[i]; k.box(w*.8,.75,.05,x,sp-.25,-.35,'cloth','#cfc7b4',0) if kind==0 else k.box(.5,1.3,.3,x,sp-.3,-1.1,'wood',('#7a5a40','#5a6a74','#8a4a3a')[i%3],0) if kind==1 else k.box(w*.5,fh-sp,.03,x-w*.2,sp,-.12,'cloth',('#c9c2b2','#8fa0ab')[i%2],0) if kind==2 else k.turn([(.02,0),(.02,.5),(.16,.52),(.10,.72)],x,sp-.1,-.8,'cloth','#f0e2c0',7)
        for x in X[1:-1]: k.box(.06,fh-sp,.14,x,sp,.02,'metal',o.get('mull','#c3cad1'),0,vary=.01)
        k.box(.16,fh,.20,-L/2,0,-.01,'panel',W,0,vary=.01) if o.get('post',True) else None
def cap(k,P,y,mat='panel',col=WHITE,h=.35,rail=True,inner=None):
    """a flat roof with an edge"""
    c=np.array(P); m=len(P); Q=np.r_[np.c_[c[:,0],np.full(m,y),c[:,1]],[[c[:,0].mean(),y,c[:,1].mean()]]]; F=np.array([[m,i,(i+1)%m] for i in range(m)]); nn=np.cross(Q[F[0,1]]-Q[F[0,0]],Q[F[0,2]]-Q[F[0,0]]); F=F if nn[1]>0 else F[:,::-1]; k.raw(Q,np.tile(V(0,1,0),(m+1,1)),F,Q[:,[0,2]]/2,'#b4b8bc','concrete')
    for i in range(m):
        a,b=V(P[i][0],y,P[i][1]),V(P[(i+1)%m][0],y,P[(i+1)%m][1]); k.bar(a+V(0,h/2,0),b+V(0,h/2,0),.22,h,mat,col,bev=.01)
        if rail and k.lod==0: k.bar(a+V(0,h+.55,0)*1,b+V(0,h+.55,0),.05,.05,'metal','#c3cad1'); k.quad(a+V(0,h,0),b+V(0,h,0),b+V(0,h+.55,0),a+V(0,h+.55,0),'glass')
def hedge(k,x,y,z,w,d,h=.7): k.box(w,.45,d,x,y,z,'concrete','#cfd3d6',.02); k.box(w-.12,h,d-.12,x,y+.40,z,'thatch','#5b8648',.10,vary=.08)
def green(k,x,y,z,s=1.):
    """a small round tree in a tub"""
    k.turn([(.30,0),(.42,.55),(.44,.58),(.38,.58)],x,y,z,'concrete','#d8dbde',16); k.rod(.05,.035,1.3*s,x,y+.5,z,'wood','#6f5a44',7); r=k.r
    for i in range(5 if k.lod==0 else 2): a=r.random(3)-.5; R=(.42+.2*r.random())*s; k.turn([(0,-R),(R*.6,-R*.8),(R*.95,-.25*R),(R,.1*R),(R*.7,.7*R),(R*.3,.95*R),(0,R)],x+a[0]*.7*s,y+1.75*s+a[1]*.5*s,z+a[2]*.7*s,'thatch',('#4f7f3f','#5f9148','#456f38')[i%3],10,vary=.08)
def lobby(k,P,h,col=WHITE,deep=9.):
    """the ground floor: tall glass, a door with a roof, a foundation that goes down the slope"""
    m=len(P); [k.quad((a[0]*1.03,-deep,a[1]*1.03),(b[0]*1.03,-deep,b[1]*1.03),(b[0]*1.03,.05,b[1]*1.03),(a[0]*1.03,.05,a[1]*1.03),'concrete','#b7bbbe',n=((a[0]+b[0]),0,(a[1]+b[1]))) for a,b in zip(P,P[1:]+P[:1])]
    c=np.array(P)*1.03; Q=np.r_[np.c_[c[:,0],np.full(m,.05),c[:,1]],[[0,.05,0]]]; F=np.array([[m,i,(i+1)%m] for i in range(m)]); nn=np.cross(Q[F[0,1]]-Q[F[0,0]],Q[F[0,2]]-Q[F[0,0]]); k.raw(Q,np.tile(V(0,1,0),(m+1,1)),F if nn[1]>0 else F[:,::-1],Q[:,[0,2]]/2,'#c9c5ba','paving')
    for a,b in zip(P,P[1:]+P[:1]): edge(k,(a[0]*.94,a[1]*.94),(b[0]*.94,b[1]*.94),.05,h,dict(sp=.30,bay=2.2,lit=.95,wall=col,post=False)); k.box(.42,h,.42,a[0]*.97,.05,a[1]*.97,'panel',col,.03)
def front(k,z,h,w=5.):
    if k.lod==2: return
    k.box(w,.16,3.0,0,h-1.1,z+1.2,'panel',WHITE,.03); k.box(w-.3,.03,2.7,0,h-1.13,z+1.2,'glow','#eaf6ff',.004); [k.rod(.05,.05,h-1.1,e*(w/2-.3),.02,z+2.4,'metal','#c3cad1',10) for e in (-1,1)]; k.box(w+1.5,.14,3.6,0,-.08,z+1.5,'paving','#cfcabf',.02,cut=1.5); k.box(w+2.5,3.,3.8,0,-3.08,z+1.4,'concrete','#b7bbbe'); [k.box(w+1.5,.13,.36,0,-.22-.14*i,z+3.45+.34*i,'concrete','#c4c8ca',.01) for i in range(5)]
    [green(k,e*(w/2+.35),.06,z+2.6,.9) for e in (-1,1)]; [k.box(.05,2.3,.05,e*.9,.05,z-.10,'metal','#8b95a0') for e in (-1,0,1)]
FH=3.5
def tower0(k):
    """steps with gardens on them"""
    y=5.0; P=rect(12,12); lobby(k,P,y); front(k,5.7,y); f=0
    for s,n in ((1,6),(.80,4),(.56,3)):
        P=rect(12*s,12*s)
        for i in range(n): [edge(k,a,b,y,FH,dict(wall=WHITE,fin=i%2==0)) for a,b in zip(P,P[1:]+P[:1])]; y+=FH
        cap(k,P,y); inn=12*s*(.8 if s==1 else .7 if s==.8 else .0)/2; e=(12*s/2+inn)/2 if s>.6 else 0
        if s>.6 and k.lod<2: [(hedge(k,g*e,y,0,.7,12*s*.55),hedge(k,0,y,g*e,12*s*.55,.7),[green(k,g*e,y,t*e,1.1) for t in (-1,1)]) for g in (-1,1)]
        [k.box(.12,n*FH,.12,g*(6*s+.10),y-n*FH,t*(6*s+.10),'glow',GLOW,0) for g in (-1,1) for t in (-1,1)]
    k.box(4.2,2.4,3.4,0,y,0,'panel',GREY,.03); [k.turn([(.8,0),(.85,.1),(.85,.9),(.7,1.0)],x,y+2.4,0,'metal','#8b95a0',18) for x in (-1,1)]; k.rod(.12,.03,8,0,y+2.4,0,'metal','#9aa3b4',8)
def tower1(k):
    """round, a glass dome on top"""
    n=24 if k.lod==0 else 16 if k.lod==1 else 10; y=5.; R=6.3; lobby(k,ngon(12,R),y); front(k,R-.35,y); N=13
    for i in range(N):
        r=R*(1-.10*(i/N)); P=ngon(n,r); [edge(k,a,b,y,FH,dict(wall=WHITE,sp=.7,bay=1.7,post=False,mull='#dfe5ea')) for a,b in zip(P,P[1:]+P[:1])]
        if k.lod<2: k.turn([(r-.1,.62),(r+.55,.66),(r+.60,.70),(r+.55,.74),(r-.1,.78)],0,y,0,'panel',WHITE,48 if k.lod==0 else 40,cap=False,vary=0)
        if i in (3,7,12): k.turn([(r+.61,.66),(r+.66,.70),(r+.61,.74)],0,y,0,'glow',GLOW,48,cap=False,vary=0)
        y+=FH
    r=R*.9; cap(k,ngon(n,r),y,rail=False); t=np.linspace(0,PI/2,7); k.turn([(r*.94*math.cos(a),.35+r*.55*math.sin(a)) for a in t],0,y,0,'glass' if k.lod<2 else 'gloss','#ffffff' if k.lod<2 else '#7f9cb0',28,cap=False); 
    if k.lod<2: [k.tube([V(r*.95*math.cos(a)*math.cos(q),y+.35+r*.56*math.sin(a),r*.95*math.cos(a)*math.sin(q)) for a in t],.05,'metal','#dfe5ea',6) for q in np.linspace(0,2*PI,13)[:-1]]; [green(k,2.6*math.cos(q),y+.02,2.6*math.sin(q),1.3) for q in (0,2.1,4.2)]
    k.rod(.14,.03,9,0,y+r*.55+.3,0,'metal','#9aa3b4',8)
def tower2(k):
    """every floor turned a little further"""
    y=5.; N=15; lobby(k,rect(10.6,10.6),y); front(k,5.0,y)
    for i in range(N):
        t=i/N; s=10.6*(1-.26*t); a=1.45*t; P=spin(rect(s,s),a); [edge(k,p,q,y,FH,dict(wall='#d7dde4',sp=.45,bay=1.6,lit=.5)) for p,q in zip(P,P[1:]+P[:1])]
        if k.lod<2:
            with k.at(0,y,0,a): k.box(s+1.3,.20,s+1.3,0,0,0,'panel',WHITE,.03 if k.lod==0 else 0,vary=.01); 
            if k.lod==0:
                with k.at(0,y+.2,0,a): [(k.quad((-s/2-.55,0,g*(s/2+.55)),(s/2+.55,0,g*(s/2+.55)),(s/2+.55,.9,g*(s/2+.55)),(-s/2-.55,.9,g*(s/2+.55)),'glass'),k.box(s+1.1,.04,.05,0,.9,g*(s/2+.55),'metal','#c3cad1',0),k.quad((g*(s/2+.55),0,-s/2-.55),(g*(s/2+.55),0,s/2+.55),(g*(s/2+.55),.9,s/2+.55),(g*(s/2+.55),.9,-s/2-.55),'glass'),k.box(.05,.04,s+1.1,g*(s/2+.55),.9,0,'metal','#c3cad1',0)) for g in (-1,1)]
        if i%5==4:
            with k.at(0,y-.04,0,a): [(k.box(s+1.34,.08,.05,0,.06,g*(s/2+.66),'glow',GLOW,0),k.box(.05,.08,s+1.34,g*(s/2+.66),.06,0,'glow',GLOW,0)) for g in (-1,1)]
        y+=FH
    s=10.6*.74; 
    with k.at(0,y,0,1.45): cap(k,rect(s+.8,s+.8),0); [k.bar(V(g*s/2,0,t*s/2),V(g*.4,6,t*.4),.22,.22,'panel',WHITE) for g in (-1,1) for t in (-1,1)]; k.box(1.2,.5,1.2,0,5.8,0,'glow',GLOW,.02)
    k.rod(.12,.03,7,0,y+6,0,'metal','#9aa3b4',8)
def tower3(k):
    """six sides, getting narrower, with a net of braces"""
    y=5.; N=16; R=lambda i:6.9*(1-.46*i/N); lobby(k,ngon(6,R(0)),y); front(k,5.5,y); Y0=y
    for i in range(N): P=ngon(6,R(i)*.985); [edge(k,p,q,y,FH,dict(wall='#cfd8e2',sp=.7,bay=1.5,post=False)) for p,q in zip(P,P[1:]+P[:1])]; y+=FH
    g=lambda i,j:V(*[c*1.012 for c in (ngon(6,R(i))[j%6][0],0,ngon(6,R(i))[j%6][1])])+V(0,Y0+i*FH+.2,0)
    for j in range(6):
        k.tube([g(0,j),g(N,j)],.22,'panel',WHITE,8 if k.lod==0 else 5)
        for i in range(0,N,4): mid=(g(i+2,j)+g(i+2,j+1))/2; [k.tube([a,mid*V(1.02,1,1.02),b],.15,'panel',WHITE,7 if k.lod==0 else 4,mid=True) for a,b in ((g(i,j),g(i+4,j+1)),(g(i,j+1),g(i+4,j)))]
    for i in (8,16): P=[g(i,j)*V(1.03,1,1.03) for j in range(6)]; k.tube(P+[P[0],P[1]],.13,'glow',GLOW,6)
    P=ngon(6,R(N)); cap(k,P,y,rail=False); k.turn([(R(N)*.93,0),(R(N)*.6,4),(.35,9.5),(.05,14)],0,y,0,'panel','#aeb9c6',6 if k.lod<1 else 6,cap=False)
def tower4(k):
    """two that hold hands"""
    for s,N in ((-1,13),(1,11)):
        P=[(x+s*3.9,z) for x,z in rect(4.4,9.8)]; y=5.
        with k.at(s*3.9,0,0): lobby(k,rect(4.4,9.8),y)
        k.c and None
        for i in range(N):
            for a,b in zip(rect(4.4,9.8),rect(4.4,9.8)[1:]+rect(4.4,9.8)[:1]):
                with k.at(s*3.9,0,0): edge(k,a,b,y,FH,dict(wall=WHITE if s<0 else '#cdd5de',sp=.75,fin=i%3==0))
            y+=FH
        with k.at(s*3.9,0,0): cap(k,rect(4.4,9.8),y); k.box(2.2,1.6,3.,0,y,-1.5,'panel',GREY,.03); k.lod<2 and [green(k,0,y,z,1.2) for z in (2,3.6)]; k.rod(.09,.03,6,0,y+1.6,-1.5,'metal','#9aa3b4',8)
        k.box(.14,N*FH,.14,s*6.15,5,4.95,'glow',GLOW,0)
    front(k,-1.0,5.,4.)
    for h in (4,8):
        y=5+h*FH; [edge(k,a,b,y,FH,dict(wall=WHITE,sp=.3,bay=1.2,lit=.9,post=False)) for a,b in (((-1.7,1.9),(1.7,1.9)),((1.7,-1.9),(-1.7,-1.9)))]; k.box(3.6,.35,4.0,0,y-.25,0,'panel',WHITE,.03); k.box(3.6,.3,4.0,0,y+FH,0,'panel',WHITE,.03); k.box(3.5,.05,.06,0,y-.30,1.98,'glow',GLOW,0); k.lod<2 and [green(k,x,y+.1,0,.9) for x in (-.8,.8)]
GLOW='#ffffff'
def sky(k,kind):
    """for the horizon only: 150 m high, 15 m wide"""
    r=k.r; H=150.; n=42; fh=H/n; k.lod=2; o=dict(sp=1.3,lit=.42)
    for i in range(n):
        t=i/n; y=i*fh
        if kind==0: s=1 if t<.52 else .78 if t<.8 else .55; P=rect(15*s,15*s)
        if kind==1: P=ngon(10,7.8*(1-.1*t))
        if kind==2: s=13.5*(1-.28*t); P=spin(rect(s,s),t*1.5)
        if kind==3: P=ngon(6,8.4*(1-.48*t))
        if kind==4: P=[(x-4.4,z) for x,z in rect(5.4,12)]
        L=[P]+([[(x+4.4,z) for x,z in rect(5.4,12)]] if kind==4 and t<.86 else [])
        for q in L:
            c=np.array(q).mean(0)
            for a,b in zip(q,q[1:]+q[:1]):
                with k.at(c[0],0,c[1]): edge(k,(a[0]-c[0],a[1]-c[1]),(b[0]-c[0],b[1]-c[1]),y,fh,o)
    m=dict([(0,.55*7.5),(1,6.8),(2,4.6),(3,4.3),(4,3)])[kind]
    if kind==0: [cap(k,rect(15*s,15*s),H*q,rail=False,h=.6) for s,q in ((1,.524),(.78,.81),(.55,1))]; [k.box(15*s+.4,.8,15*s+.4,0,H*q-.4,0,'glow',GLOW,0) for s,q in ((1,.524),(.78,.81),(.55,1))]
    if kind==1: k.turn([(7,0),(6.4,1.8),(4.,3.6),(0,4.2)],0,H,0,'gloss','#7f9cb0',20); [k.turn([(7.8*(1-.1*q)+.3,-.4),(7.8*(1-.1*q)+.3,.4)],0,H*q,0,'glow',GLOW,30,cap=False) for q in (.33,.66,1)]
    if kind==2: 
        with k.at(0,H,0,1.5): cap(k,rect(9.8,9.8),0,rail=False,h=.8); k.box(6,1.2,6,0,.5,0,'glow',GLOW,0)
    if kind==3: k.turn([(4.3,0),(2.4,9),(.3,26)],0,H,0,'panel','#aeb9c6',12,cap=False); [k.tube([V(x*1.03,H*q,z*1.03) for x,z in (ngon(6,8.4*(1-.48*q))*2)[:8]],.35,'glow',GLOW,4) for q in (.5,1)]
    if kind==4: [k.box(6,3.4,6,0,H*q,0,'gloss','#7f9cb0',0) for q in (.35,.62)]; [cap(k,[(x+s*4.4,z) for x,z in rect(5.4,12)],H*(1 if s<0 else .857),rail=False,h=.6) for s in (-1,1)]; [k.box(5.8,.6,12.4,s*4.4,H*(1 if s<0 else .857)-.3,0,'glow',GLOW,0) for s in (-1,1)]
    k.rod(.35,.06,18,0,H,0,'metal','#9aa3b4',6)
def turbine(k): k.turn([(1.9,-2.5),(1.9,0),(1.55,.05),(1.45,2),(.85,47)],mat='panel',col='#f2f4f5',n=26); k.box(1.0,2.1,.05,0,.2,1.53,'metal','#a9b2be',.02); loft(k,[(-1.9,48.3,.75,.8,.8,3),(-1.2,48.3,.95,1.0,1.0,3.5),(2.2,48.3,.98,1.02,1.0,3.5),(3.0,48.3,.85,.85,.85,2.4)],'panel','#f2f4f5'); k.box(.3,.5,.3,0,49.3,-1.2,'glow','#ff5a4a',.02); k.turn([(1.47,3.0),(1.47,3.6)],mat='gloss',col='#c43a2a',n=26,cap=False)
def blades(k):
    loft(k,[(-.6,0,.95,.95,.95,2),(.4,0,1.0,1.0,1.0,2),(1.1,0,.75,.75,.75,2),(1.6,0,.05,.05,.05,2)],'panel','#f2f4f5')
    for i in range(3):
        with k.at(rz=i*2*PI/3):
            Z=[.8,2.,4.5,9,15,21,24.2,24.8]; w=[.42,.62,1.05,.85,.60,.36,.18,.02]; t=[.42,.40,.26,.17,.11,.07,.04,.01]; m=17 if k.lod==0 else 9; a=np.linspace(0,2*PI,m); P=[]
            for z,b,c in zip(Z,w,t): tw=.42*(1-z/25)**1.6+.04; x=b*np.cos(a)+b*.25; y=c*np.sin(a)*(1+.35*np.cos(a)); P.append(np.stack([x*math.cos(tw)-y*math.sin(tw),0*a+z,x*math.sin(tw)+y*math.cos(tw)+.2],1))
            P=np.concatenate(P); j=np.arange(len(Z)-1)[:,None]*m+np.arange(m-1)[None]; F=np.concatenate([np.stack([j,j+m+1,j+1],-1).reshape(-1,3),np.stack([j,j+m,j+m+1],-1).reshape(-1,3)]); N=smoothN(P,F); c=P.reshape(len(Z),m,3).mean(1).repeat(m,0); 
            if (N*(P-c)).sum()<0: F=F[:,::-1]; N=-N
            k.raw(P,N,F,P[:,:2]/4,'#f4f6f7','panel')
def flyer(k):
    """a car that flies: nose towards +z"""
    c='#ffffff'; loft(k,[(-2.48,.62,.55,.20,.10,3),(-2.30,.60,.84,.30,.26,3.6),(-1.5,.58,.97,.38,.34,3.6),(0,.55,1.0,.34,.35,3.8),(1.2,.52,.97,.32,.32,3.6),(2.0,.48,.86,.24,.26,3.2),(2.45,.44,.62,.14,.16,2.8),(2.66,.42,.30,.05,.06,2.4)],'coat',c,32)
    loft(k,[(-1.72,.90,.52,.03,.10,2.6),(-1.2,.92,.68,.30,.10,2.6),(-.5,.90,.74,.50,.1,2.7),(.3,.88,.72,.50,.1,2.6),(1.0,.84,.62,.26,.1,2.5),(1.55,.78,.46,.02,.08,2.4)],'gloss','#101820',26); k.lod==0 and k.box(.09,.03,1.9,0,1.385,-.35,'coat',c,.008,vary=0)
    for s in (-1,1):
        for z in (1.42,-1.48):
            k.turn([(.40,.12),(.47,.16),(.49,.36),(.45,.52),(.38,.55),(.36,.50),(.36,.14),(.40,.12)],s*1.13,0,z,'coat',c,26,cap=False,vary=0); k.turn([(.355,0),(0,.01)],s*1.13,.17,z,'glow','#7fe4ff',20); k.box(.34,.12,.44,s*.86,.36,z,'coat',c,.03,vary=0)
            if k.lod==0: k.turn([(.09,0),(.10,.05),(.05,.12)],s*1.13,.36,z,'metal','#59606e',12); [k.box(.60,.02,.06,s*1.13,.40,z,'metal','#59606e',.004,ry=a) for a in (0,1.05,2.1)]; k.rod(.03,.03,.34,s*.72,-.22,z*.75,'metal','#59606e',8); k.box(.12,.04,.46,s*.72,-.25,z*.75,'rubber','#22252a',.015)
        k.shape([(-2.52,.80),(-1.75,.84),(-2.05,1.40),(-2.50,1.44)],.05,s*.80,0,0,'coat',c,.012,ry=-PI/2,vary=0); k.box(.04,.035,2.5,s*1.0,.60,0,'glow','#8fefff',.004); k.box(.44,.055,.05,s*.42,.50,2.36+0,'glow','#fbfdff',.01,ry=s*.55); k.box(.56,.06,.05,s*.42,.68,-2.44,'glow','#ff2436',.01,ry=-s*.12)
        if k.lod==0: k.box(.02,.03,.22,s*1.0,.74,-.25,'chrome','#d0d5da',.006); [k.box(.012,.52,.012,s*(.985),.38,z,'rubber','#15171a',0) for z in (.72,-.55)]
    k.box(1.72,.05,.42,0,1.42,-2.28,'coat',c,.015,vary=0); k.box(.7,.10,.03,0,.36,2.50,'rubber','#15171a',.01) if k.lod==0 else None
def bus(k): loft(k,[(-4.6,1.3,.9,.7,.7,3),(-4.3,1.35,1.2,1.15,.95,4),(0,1.35,1.28,1.25,1.0,5),(3.8,1.3,1.22,1.1,.95,4),(4.7,1.1,.8,.5,.55,3)],'coat','#ffffff',30); [k.box(.03,.75,1.25,s*1.275,1.35,-3.4+i*1.4,'gloss','#141c26',.05) for s in (-1,1) for i in range(6)]; [(k.turn([(.55,.05),(.62,.12),(.62,.45),(.5,.55),(.48,.1)],s*1.35,0,z,'coat','#ffffff',20,cap=False),k.turn([(.47,0),(0,.01)],s*1.35,.12,z,'glow','#7fe4ff',18)) for s in (-1,1) for z in (3,-3)]; k.box(1.9,.10,.06,0,.95,4.45,'glow','#fbfdff',.01); k.box(1.9,.12,.06,0,1.3,-4.62,'glow','#ff2436',.01); [k.box(.04,.05,7.5,s*1.29,1.02,0,'glow','#ffc45a',.004) for s in (-1,1)]
def hall(k):
    """a roof of solar panels over the chargers: 42 m along x, front +z"""
    for x in (-18,-6,6,18): k.turn([(.34,0),(.34,.06),(.17,.10),(.13,4.3)],x,0,-1.5,'panel',WHITE,18); k.bar(V(x,4.25,-1.6),V(x,5.0,2.9),.16,.34,'panel',WHITE); k.bar(V(x,4.3,-1.4),V(x,4.95,-3.0),.16,.30,'panel',WHITE); k.tube([V(x,2.6,-1.5),V(x,4.72,1.3)],.06,'metal','#c3cad1',8)
    with k.at(0,4.86,.0,rx=-.12):
        k.box(42,.14,7.6,0,0,0,'panel',WHITE,.02,cut=3.); 
        if k.lod==0: [k.box(1.62,.03,1.70,-20.05+i*1.727,.145,-2.75+j*1.83,'solar',('#0f1f42','#11244c','#0d1c3c')[(i*7+j*3)%3],.004,vary=.03) for i in range(24) for j in range(4)]; [k.box(41.4,.004,.012,0,.176,-3.55+j*.305,'chrome','#aab6c4',0) for j in range(24)]
        else: k.box(41.4,.03,7.2,0,.145,0,'solar','#11244c',0)
        k.box(41.6,.05,.08,0,-.03,3.72,'glow','#6feaff',.004); [k.box(2.6,.03,.14,-17+i*4.85,-.02,.6,'glow','#eefaff',.004) for i in range(8)]
    k.plate('CHARGE 100% IN 4 MIN',8,1.05,0,3.72,3.62,0,'signlit'); k.box(8.2,1.2,.12,0,3.12,3.54,'panel',DARK,.02); [k.box(.06,.6,.06,x,4.25,3.5,'metal','#c3cad1') for x in (-3,3)]
    for i in range(8):
        x=-17+i*4.85; k.shape([(-.20,0),(.20,0),(.17,1.45),(.10,1.58),(-.10,1.58),(-.17,1.45)],.26,x,0,-1.9,'panel',WHITE,.03); k.box(.24,.36,.02,x,1.02,-1.768,'gloss','#0c1418',.01); k.box(.19,.20,.004,x,1.13,-1.755,'glow','#58ecff',0); k.turn([(.05,0),(.06,.03),(.03,.10)],x,.80,-1.77,'rubber','#1a1c20',12,rx=PI/2,near=True); k.tube([V(x+.18,1.0,-1.85),V(x+.34,.7,-1.75),V(x+.32,.18,-1.65),V(x+.22,.35,-1.70),V(x+.05,.82,-1.70)],.018,'rubber','#1a1c20',7,mid=True); k.box(.9,.12,.6,x,0,-1.95,'concrete','#c4c8ca',.02); k.box(.04,.02,3.6,x+2.42,.002,.6,'glow','#6feaff',0) if False else None
    [green(k,x,0,-2.6,1.0) for x in (-12,0,12)]; k.box(4,.42,.5,-12,0,-3.2,'wood','#a88058',.03) if False else None
def home(k,v=0):
    """a house of 2050: 11 wide, 7 deep, front +z"""
    s=1 if v else -1; k.box(11.4,3.,7.4,0,-2.85,0,'concrete','#b7bbbe',.03,cut=2.); H=[(-5.2,1.9,.12,2.75),(2.6,3.7,.0,2.45)] if v else [(-1.9,5.2,.12,2.75),(-3.7,-2.6,.0,2.45)]; k.wall(11,3.1,0,.15,3.5,'plaster','#eceff1',H,deep=.25); [k.wall(7,3.1,e*5.5,.15,0,'plaster','#eceff1',[(-1.6,1.6,.7,2.3)],ry=e*PI/2,deep=.2) for e in (-1,1)]; k.wall(11,3.1,0,.15,-3.5,'plaster','#eceff1',[(-3.4,-1.2,.8,2.4),(1.2,3.4,.8,2.4)],ry=PI,deep=.2)
    [k.window(3.2,1.6,e*5.42,.85,0,ry=e*PI/2,frame=DARK,cols=2,rows=1,mat='metal',head=False) for e in (-1,1)]; [k.window(2.2,1.6,x,.95,-3.42,PI,frame=DARK,cols=2,rows=1,mat='metal',head=False) for x in (-2.3,2.3)]
    a,b=H[0][:2]; k.window(b-a,2.63,(a+b)/2,.27,3.32,frame=DARK,cols=4,rows=1,inside='shop',mat='metal',head=False,sill=False); X=(a+b)/2
    k.box(2.4,.42,.9,X-1.2,.32,2.3,'cloth','#7f8f9a',.08); k.box(2.4,.45,.22,X-1.2,.62,1.95,'cloth','#7f8f9a',.08); k.box(1.1,.05,.6,X+1.0,.60,2.4,'wood','#a88058'); [k.box(.05,.3,.05,X+1.0+e*.5,.30,2.4,'metal','#3a414c') for e in (-1,1)]; k.turn([(.10,0),(.02,.02),(.018,1.3),(.20,1.32),(.13,1.62)],X+2.4,.3,2.1,'cloth','#f0e2c0',14)
    d=(H[1][0]+H[1][1])/2; k.door(1.1,2.4,d,.18,3.4,0,'#a8683a',DARK,(1,1),0,mat='wood',knob='#c3cad1'); k.box(1.3,.05,.06,d,2.72,3.56,'glow','#ffe6b8',.004); k.box(11.6,.32,8.4,0,3.2,.5,'panel',WHITE,.03,cut=3.); k.box(11.3,.03,.06,0,3.19,4.66,'glow','#9ff2ff',.003); [k.rod(.07,.07,3.05,e*5.4,.15,4.4,'metal','#c3cad1',10) for e in (-1,1)]
    # upstairs, clad in wood, shifted sideways
    x=s*1.4; W=[(-3.2,1.2,.6,2.4)]; k.boards(8,2.9,x,3.5,2.7,0,'wood','#b98a5e',.12,W,upright=False); [k.boards(6,2.9,x+e*4,3.5,-.3,e*PI/2,'wood','#b98a5e',.12) for e in (-1,1)]; k.wall(8,2.9,x,3.5,-3.3,'plaster','#dfe3e6',ry=PI); k.window(4.4,1.8,x-1.,4.1,2.62,frame=DARK,cols=3,rows=1,mat='metal',head=False,cloth='#dfe5ea'); k.box(8.5,.22,6.6,x,6.4,-.3,'panel',WHITE,.03,cut=3.); [k.box(1.5,.03,1.7,x-3.05+i*1.53,6.66,-1.7+j*1.85,'solar','#11244c',.004,rx=-.06) for i in range(5) for j in range(3)]
    k.quad((-s*5.4 if s>0 else 5.4,3.54,4.4),(s*(-2.7),3.54,4.4),(s*(-2.7),4.4,4.4),(-s*5.4 if s>0 else 5.4,4.4,4.4),'glass') if False else None; k.quad((-5.6,3.52,4.6),(5.6,3.52,4.6),(5.6,4.35,4.6),(-5.6,4.35,4.6),'glass'); k.box(11.2,.05,.06,0,4.35,4.6,'metal','#c3cad1'); [hedge(k,-s*4.2,3.5,z,2.2,.6,.5) for z in (3.4,)]; [green(k,-s*3.6,3.5,.4,1.1)]; k.box(3.2,.14,3.,d,.0,5.2,'paving','#cfcabf',.02,cut=1.5); k.box(3.4,2.5,3.2,d,-2.52,5.1,'concrete','#b7bbbe'); hedge(k,X,.1,4.35,5.6,.6,.55)
def gantry(k):
    """holds signs of light over the road"""
    for s in (-1,1): k.turn([(.42,-1.2),(.42,0),(.22,.12),(.17,.3),(.13,8.2),(.16,8.25),(.10,8.4)],s*6.9,0,0,'panel',GREY,16); k.box(.09,3.2,.09,s*6.70,4.6,0,'glow','#8fefff',0); [k.box(.34,.12,.24,s*6.84,y,0,'metal','#59606e',.02) for y in (4.5,6.2,7.85)]; [k.turn([(.24,0),(.24,.12)],s*6.9,y,0,'metal','#59606e',14) for y in (1.1,4.0)]; k.box(.22,.4,.14,s*6.9,1.4,.18,'metal','#59606e',.02,mid=True)
    for y in (8.28,4.42): k.tube([V(-6.9,y,0),V(6.9,y,0)],.05,'metal','#8b95a0',8); 
    [k.box(.12,.07,.16,-6+i*1.5,8.26,0,'gloss','#22282e',.01,near=True) for i in range(9)]
def pad(k):
    k.turn([(3.35,-.6),(3.35,.06),(3.2,.20),(3.0,.26)],mat='concrete',col='#a7afb8',n=56,cap=False); k.shape(ngon(56 if k.lod==0 else 28,3.0),.02,0,.251,0,'concrete','#a7afb8',0,rx=-PI/2,vary=0); k.turn([(2.86,.262),(2.86,.275),(2.72,.275),(2.72,.262)],mat='glow',col='#ffc45a',n=56,cap=False); [k.box(.10,.02,.62,.0+2.3*math.sin(a),.258,2.3*math.cos(a),'glow','#ffc45a',0,ry=a) for a in np.linspace(0,2*PI,13)[:-1]]
    [k.box(w,.014,d,x,.258,z,'gloss','#f4f6f7',0,vary=0) for w,d,x,z in ((.22,1.5,-.5,0),(.22,1.5,.5,0),(.8,.22,0,0))]
    for a in np.linspace(0,2*PI,9)[:-1]: k.turn([(.10,0),(.10,.10),(.07,.16),(0,.17)],3.22*math.sin(a),.14,3.22*math.cos(a),'glow','#ff8a3a',10,mid=True)
    k.box(.5,1.1,.35,3.6,-.05,0,'panel',WHITE,.04); k.box(.36,.4,.02,3.6,.55,.18,'glow','#58ecff',.004)
def railpost(k): k.turn([(1.1,-1.2),(1.1,.1),(.62,.5),(.44,2),(.36,9.2),(.55,10),(.9,10.4)],mat='panel',col='#c9d0dc',n=26); k.box(.05,7.5,.05,0,1.6,.52,'glow','#8fefff',0); k.box(2.6,.5,1.1,0,10.3,0,'panel','#c9d0dc',.05)
def train(k):
    loft(k,[(-4.5,1.5,1.12,1.15,1.05,4),(-4.2,1.5,1.25,1.25,1.15,4.5),(4.2,1.5,1.25,1.25,1.15,4.5),(4.5,1.5,1.12,1.15,1.05,4)],'panel','#f1f4f8',34); [k.box(.03,.78,1.35,s*1.245,1.55,-3.3+i*1.65,'gloss' if i%2 else 'room','#141c26' if i%2 else '#a08a66',.06) for s in (-1,1) for i in range(5)]; [k.box(.02,1.75,.04,s*1.25,.62,z,'metal','#8b95a0') for s in (-1,1) for z in (-2.45,-1.0,.8,2.4)]; [k.box(.03,.09,8.2,s*1.225,.98,0,'glow','#58dcff',0) for s in (-1,1)]; k.box(1.1,.24,1.6,0,2.7,1.2,'metal','#a9b2be',.05); k.box(1.0,.5,7.2,0,.05,0,'metal','#59606e',.05); [k.rod(.32,.32,.5,-.25,.1,z,'rubber','#22252a',18,rz=-PI/2) for z in (-3,3)]
def dome(k):
    """a garden with a house under glass, radius 6.4"""
    R=6.4; k.turn([(R+1.2,-2.6),(R+1.0,-.2),(R+.75,.10),(R+.70,.42),(R-.1,.44),(0,.445)],mat='panel',col='#e2e6ef',n=64,cap=False); k.turn([(R+.04,.44),(R+.14,.46),(R+.14,.58),(R+.04,.60)],mat='glow',col='#8dffe6',n=64,cap=False); t=np.linspace(0,PI/2,9); k.turn([(R*math.cos(a),.5+R*math.sin(a)) for a in t],mat='glass',n=48,cap=False)
    m=12
    for i in range(m): q=i*2*PI/m; k.tube([V(R*1.005*math.cos(a)*math.cos(q),.5+R*1.005*math.sin(a),R*1.005*math.cos(a)*math.sin(q)) for a in t],.06,'panel','#f1f4f8',7 if k.lod==0 else 4)
    for a in t[2:8:2]: q=np.linspace(0,2*PI,41); k.tube(np.stack([R*1.005*math.cos(a)*np.cos(q),0*q+.5+R*1.005*math.sin(a),R*1.005*math.cos(a)*np.sin(q)],1),.045,'panel','#f1f4f8',6,cap=False,mid=True)
    k.turn([(5.9,0),(5.7,.10),(0,.16)],0,.44,0,'thatch','#6fa06a',40,cap=False); k.box(1.8,.04,5.,0,.50,3.4,'paving','#d8dbe4',.01,cut=1.)
    loft(k,[(-3.4,1.6,1.4,.8,1.0,2.6),(-2.8,1.7,2.4,1.4,1.2,3),(-.8,1.75,2.7,1.6,1.25,3.2),(.8,1.7,2.4,1.4,1.2,3),(1.2,1.65,2.1,1.2,1.15,3)],'panel','#f4f6fa',30); k.quad((-1.7,.62,1.215),(1.7,.62,1.215),(1.6,2.5,1.215),(-1.6,2.5,1.215),'room','#a08a66'); k.box(.06,1.95,.05,0,.6,1.24,'metal','#a9b2be'); k.quad((-1.7,.62,1.24),(1.7,.62,1.24),(1.6,2.5,1.24),(-1.6,2.5,1.24),'glass')
    [green(k,4.6*math.cos(a),.5,4.6*math.sin(a),1.5) for a in (.5,1.0,2.2,2.7,3.8,5.0,5.6)]
    for s in (-1,1): k.shape([(-.12,0),(.12,0),(.12,2.6),(-.12,2.6)],1.6,s*1.05,.44,R+.3,'panel','#f1f4f8',.03); 
    k.box(2.3,.18,1.7,0,3.0,R+.3,'panel','#f1f4f8',.04); k.box(1.9,2.5,.04,0,.46,R+.55,'gloss','#22303c',.01); k.box(1.9,.05,.05,0,2.96,R+1.12,'glow','#8dffe6',0); k.box(3.,.12,3.,0,.05,R+1.8,'paving','#d8dbe4',.02,cut=1.5); k.turn([(.22,0),(.12,.4),(.05,4),(.02,7)],0,.5+R,0,'metal','#eef1f8',12)
def spire(k):
    """150 m high, 13 m wide at the foot, one curve"""
    H=150.; prof=[(6.9,-8),(6.6,0),(5.4,8),(4.4,22),(3.2,45),(2.85,63),(3.3,78),(3.95,90),(3.5,100),(1.9,118),(1.0,134),(.35,146),(.04,150)]; n=36 if k.lod==0 else 18 if k.lod==1 else 12; k.turn(prof,mat='panel',col='#eef1f8',n=n,cap=False,vary=0); R=lambda y:float(np.interp(y,[p[1] for p in prof],[p[0] for p in prof]))
    for y in (22,63,90,118): k.turn([(R(y)+.02,-.35),(R(y)+.5,-.2),(R(y)+.5,.2),(R(y)+.02,.35)],0,y,0,'glow','#8dffe6',n,cap=False,vary=0)
    r=k.r
    for y in np.arange(4,140,3.4 if k.lod<2 else 6.8):
        m=max(4,int(2*PI*R(y)/2.4)) if k.lod<2 else 6
        for i in range(m):
            if r.random()<.35: continue
            a=i*2*PI/m+y*.05; q=R(y)+.04; w=1.3 if k.lod<2 else 2.2; on=r.random()<.55
            with k.at(q*math.sin(a),y,q*math.cos(a),a): quads(k,[(-w/2,w/2,0,1.7 if k.lod<2 else 3.,.02)],'z','room' if on else 'gloss',[LIT[i%5] if on else '#4a6a86'])
    if k.lod<2: [k.shape([(4.,0),(8.2,0),(5.2,14),(3.6,26)],.6,0,0,0,'panel','#dfe6f4',.05,ry=a) for a in (0,2*PI/3,4*PI/3)]
def island(k):
    """a piece of land in the air, radius 14"""
    R=14.; n=40 if k.lod==0 else 22; a=np.linspace(0,2*PI,n+1); L=16 if k.lod==0 else 8; P=[]
    for j in range(L+1): t=j/L; r=R*(1-t)**.62*(1-.12*math.sin(t*9)); P.append(np.stack([r*np.cos(a),0*a-t**1.15*21,r*np.sin(a)],1))
    P=np.concatenate(P); d=P*V(1,0,1); d/=np.linalg.norm(d,axis=1)[:,None]+1e-9; f=np.minimum(1,-P[:,1]/2.5)[:,None]; P=P+(d*(1.5*noise3(P,5,.35)+.8*noise3(P,8,.9))[:,None]+V(0,1,0)*(1.2*noise3(P,3,.4))[:,None])*f; j=np.arange(L+1)*(n+1); P[j+n]=P[j]; i=np.arange(L)[:,None]*(n+1)+np.arange(n)[None]; F=np.concatenate([np.stack([i,i+1,i+n+2],-1).reshape(-1,3),np.stack([i,i+n+2,i+n+1],-1).reshape(-1,3)]); N=smoothN(P,F); 
    if (N*(P-V(0,-8,0))).sum()<0: F=F[:,::-1]; N=-N
    s=N[j]+N[j+n]; N[j]=N[j+n]=s/(np.linalg.norm(s,axis=1)[:,None]+1e-9); k.raw(P,N,F,np.stack([np.tile(a,L+1)*5,P[:,1]],1)/3,'#a8a0b8','rock'); k.turn([(R,-.1),(R+.2,.15),(R-.4,.5),(0,.9)],mat='thatch',col='#6a9a8a',n=n,cap=False); k.turn([(R+.35,-.3),(R+.55,0),(R+.35,.3)],mat='glow',col='#8dffe6',n=n,cap=False)
    with k.at(0,.6,0,k=.95): dome(k)
    [green(k,(9+r_)*math.cos(q),.5,(9+r_)*math.sin(q),2.2+.5*r_) for q,r_ in ((.3,.5),(1.1,2),(1.9,1),(2.8,2.4),(3.7,.4),(4.4,1.8),(5.3,1),(5.9,2.6))]
def gate(k):
    t=np.linspace(0,PI,41 if k.lod==0 else 17); k.tube(np.stack([8.4*np.cos(t),8.4*np.sin(t),0*t],1),.34,'panel','#e6e9f2',14); k.tube(np.stack([8.02*np.cos(t),8.02*np.sin(t),0*t],1),.07,'glow','#86ffe4',7); [k.tube(np.stack([8.45*np.cos(t[3:-3]),8.45*np.sin(t[3:-3]),0*t[3:-3]+z],1),.05,'glow','#86ffe4',6,mid=True) for z in (-.33,.33)]
    for s in (-1,1): k.shape([(-.75,-1.2),(.75,-1.2),(.62,.7),(.40,1.7),(-.40,1.7),(-.62,.7)],1.3,s*8.4,0,0,'panel','#cfd6e6',.06); k.box(.05,.9,.5,s*7.72,.2,0,'glow','#8dffe6',.01)
    [k.box(.42,.5,.9,8.4*math.cos(q),8.4*math.sin(q)-.25,0,'panel','#cfd6e6',.05,rz=q-PI/2,mid=True) for q in (.6,1.2,PI/2,PI-1.2,PI-.6)]
def globebase(k): k.turn([(1.7,0),(1.7,.10),(1.45,.16),(1.35,.42),(1.15,.50),(1.05,.52)],mat='panel',col='#8b93a4',n=44); k.turn([(1.04,0),(0,.02)],0,.52,0,'glow','#7fe9ff',36); [k.box(.10,.24,.5,1.42*math.sin(a),.16,1.42*math.cos(a),'metal','#59606e',.02,ry=a) for a in np.linspace(0,2*PI,13)[:-1]]; k.turn([(1.52,.17),(1.55,.19),(1.52,.21)],mat='glow',col='#ff7fd8',n=44,cap=False)
def streetlamp(k): t=np.linspace(0,1,14); k.tube(np.stack([0*t-1.1*t**3,6.4*np.sin(t*PI/2)**.9*(1),0*t],1),np.interp(t,[0,1],[.10,.05]),'panel',WHITE,10); k.turn([(.24,-.4),(.24,.04),(.13,.10)],0,0,0,'panel',GREY,16); k.box(1.1,.05,.26,-1.45,6.36,0,'panel',WHITE,.02); k.box(1.0,.012,.18,-1.45,6.35,0,'glow','#f4fbff',.002)
def all_():
    for i,f in enumerate((tower0,tower1,tower2,tower3,tower4)): model('tower%d'%i,f,(0,1,2),i+3,True,True); model('sky%d'%i,lambda k,i=i:sky(k,i),(2,),i+11,False)
    model('turbine',turbine,(0,1),1); model('blades',blades,(0,),1,False); model('flyer',flyer,(0,1),1,True,False); model('bus',bus,(1,),1,True,False); model('hall',hall,(0,1),1); [model('home%d'%v,lambda k,v=v:home(k,v),(0,1),v+1) for v in (0,1)]; model('gantry',gantry,(0,1),1); model('pad',pad,(0,1),1); model('railpost',railpost,(0,1),1); model('train',train,(0,),1,True,False); model('dome',dome,(0,1),1); model('spire',spire,(1,2),1); model('island',island,(1,),1,True,False); model('gate',gate,(0,1),1); model('globebase',globebase,(0,1),1); model('citylamp',streetlamp,(0,1),1)
if __name__=='__main__':
    A=sys.argv[sys.argv.index('--')+1:]; bpy.ops.wm.read_factory_settings(use_empty=True); all_(); write(A[0])
