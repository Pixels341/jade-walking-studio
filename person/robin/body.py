# hair and glasses come off, the clothes get lighter, what lay below the hair is closed; writes parts.npz
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bpy
z=np.load(D+'src.npz');F=z['F'];uv=z['uv'].astype(np.float32);b=np.load(D+'base.npz');P,N,C,E=[b[k] for k in ('P','N','C','E')];hair=np.load(D+'seg.npz')['hair'].copy();t=np.load(D+'thin.npz');gl=t['g'].copy();n=len(P);M=Mean(E,n);x,y,zz=P.T;r,g,bl=C.T;lum=.3*r+.6*g+.1*bl
# the tip of a lock that hangs by itself, and what is brown right beside the hair
s=((r-bl>7)&(lum<112)&(r>=g-1)&(y>1.02)&(np.abs(x)<.27)).astype(float)
for k in range(14):s=.5*s+.5*M(s)
lab=pieces(E,n,(s>.5)&~hair);ii,c=np.unique(lab[lab>=0],return_counts=True)
for i,k in zip(ii,c):
    q=lab==i
    if k>150 and P[q][:,1].mean()<1.3:hair|=q;say('lock added',k)
for k in range(2):gl|=M(gl.astype(float))>.01
fh=hair[F].sum(1);HF=fh>=2;GF=gl[F].any(1)&~HF;BF=~HF&~GF;say('triangles hair',HF.sum(),'glasses',GF.sum(),'body',BF.sum())
def mesh(name,f,u):
    ids=np.unique(f);mp=np.full(n,-1,np.int64);mp[ids]=np.arange(len(ids));me=bpy.data.meshes.new(name);me.vertices.add(len(ids));me.vertices.foreach_set('co',P[ids].astype(np.float32).ravel());k=len(f);me.loops.add(3*k);me.loops.foreach_set('vertex_index',mp[f].ravel().astype(np.int32));me.polygons.add(k);me.polygons.foreach_set('loop_start',np.arange(0,3*k,3,dtype=np.int32));me.update(calc_edges=True)
    l=me.uv_layers.new(name='uv');l.data.foreach_set('uv',u.ravel());me.polygons.foreach_set('use_smooth',np.ones(k,bool));o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o,ids
def less(o,ratio,w=None,factor=1.):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;m=o.modifiers.new('less','DECIMATE');m.ratio=ratio;m.use_collapse_triangulate=True
    if w is not None:
        vg=o.vertex_groups.new(name='less')
        for v in np.unique(w):vg.add([int(i) for i in np.where(w==v)[0]],float(v),'REPLACE')
        m.vertex_group='less';m.vertex_group_factor=factor
    bpy.ops.object.modifier_apply(modifier='less')
def out(o):
    me=o.data;k=len(me.vertices);p=np.empty(3*k,np.float32);me.vertices.foreach_get('co',p);q=len(me.polygons);f=np.empty(3*q,np.int32);me.loops.foreach_get('vertex_index',f);u=np.empty(6*q,np.float32);me.uv_layers[0].data.foreach_get('uv',u);nn=np.empty(3*k,np.float32);me.vertices.foreach_get('normal',nn);return p.reshape(-1,3),f.reshape(-1,3),u.reshape(-1,3,2),nn.reshape(-1,3)
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
what=sys.argv[-1]
if what=='body':
    o,ids=mesh('body',F[BF],uv[BF]);px,py,pz=P[ids].T;cc=C[ids]
    skin=(cc[:,0]-cc[:,2]>24)&(cc[:,0]>120)
    face=(py>1.465)&(pz>-.02)&(np.abs(px)<.1);hand=(np.abs(px)>.40)&(py<1.1);chest=skin&(py>1.2)&~face
    w=np.where(face,0.,np.where(hand,.2,.8));keep=face[np.searchsorted(ids,F[BF])].all(1).sum();tot=BF.sum();goal=keep+225000;say('left as it is',keep,'of',tot);fac=float(sys.argv[-2]);less(o,goal/tot,w,fac);p,f,u,nn=out(o);say('body',len(p),len(f));q=np.abs(p[:,0])>.40;say('hand points',(q&(p[:,1]<1.1)).sum());el=np.linalg.norm(p[f[:,0]]-p[f[:,1]],axis=1);hh=q[f[:,0]]&(p[f[:,0],1]<1.1);bk=(p[f[:,0],2]<-.05)&(p[f[:,0],1]<1.3)&(p[f[:,0],1]>1);say('factor',fac,'edges mm hand',(np.percentile(el[hh],[10,50,95])*1000).round(1),'back',(np.percentile(el[bk],[10,50,95])*1000).round(1),'jeans',(np.percentile(el[(p[f[:,0],1]<.8)],[10,50,95])*1000).round(1));np.savez(D+'body0_%g.npz'%fac,P=p,F=f,uv=u,N=nn)
if what=='hair':
    o,ids=mesh('hair',F[HF],uv[HF]);less(o,64000/HF.sum());p,f,u,nn=out(o);say('hair',len(p),len(f));np.savez(D+'hair0.npz',P=p,F=f,uv=u,N=nn)
if what=='glass':np.savez(D+'gl0.npz',P=P[gl&~hair],N=N[gl&~hair])
