# joints, and which place follows which bone; writes rig.npz (weights of the body and of the patches below the hair)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
J={'Hips':(0,.945,-.018),'Spine':(0,1.03,-.022),'Spine1':(0,1.14,-.026),'Spine2':(0,1.255,-.034),'Neck':(0,1.418,-.045),'Head':(0,1.502,-.022)}
PA={'Spine':'Hips','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck'}
for S1,s in (('Left',1),('Right',-1)):
    J.update({S1+'Shoulder':(s*.045,1.385,-.040),S1+'Arm':(s*.160,1.385,-.050),S1+'ForeArm':(s*.284,1.140,-.024),S1+'Hand':(s*.435,1.007,.076),S1+'UpLeg':(s*.098,.890,-.014),S1+'Leg':(s*.1275,.497,-.030),S1+'Foot':(s*.1575,.087,-.050),S1+'ToeBase':(s*.1645,.030,.078)})
    PA.update({S1+'Shoulder':'Spine2',S1+'Arm':S1+'Shoulder',S1+'ForeArm':S1+'Arm',S1+'Hand':S1+'ForeArm',S1+'UpLeg':'Hips',S1+'Leg':S1+'UpLeg',S1+'Foot':S1+'Leg',S1+'ToeBase':S1+'Foot'})
TAIL={'Hips':(0,1.03,-.022),'Spine':J['Spine1'],'Spine1':J['Spine2'],'Spine2':(0,1.40,-.045),'Neck':J['Head'],'Head':(0,1.69,-.01)}
for S1,s in (('Left',1),('Right',-1)):TAIL.update({S1+'Shoulder':J[S1+'Arm'],S1+'Arm':J[S1+'ForeArm'],S1+'ForeArm':J[S1+'Hand'],S1+'Hand':(s*.525,.925,.128),S1+'UpLeg':J[S1+'Leg'],S1+'Leg':J[S1+'Foot'],S1+'Foot':J[S1+'ToeBase'],S1+'ToeBase':(s*.169,.020,.145)})
NAMES=list(J)
b=np.load(D+'body0.npz');P=b['P'].astype(float);F=b['F'];n=len(P);E=edges(F,n);lab=pieces(E,n,np.ones(n,bool));ii,c=np.unique(lab,return_counts=True);big=ii[c>3000];say('pieces',len(ii),'large',c[c>3000].tolist());ok=np.isin(lab,big);F=F[ok[F[:,0]]];uvk=b['uv'][ok[b['F'][:,0]]]
ids=np.unique(F);mp=np.full(n,-1);mp[ids]=np.arange(len(ids));P=P[ids];F=mp[F];N=b['N'][ids];n=len(P)
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
me=bpy.data.meshes.new('b');me.from_pydata([tuple(p) for p in P],[],[tuple(int(i) for i in f) for f in F]);me.update();o=bpy.data.objects.new('b',me);sc=bpy.context.scene.collection;sc.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True)
m=o.modifiers.new('d','DECIMATE');m.ratio=44000/len(F);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d');say('light copy',len(me.vertices))
arm=bpy.data.armatures.new('a');a=bpy.data.objects.new('a',arm);sc.objects.link(a);bpy.ops.object.select_all(action='DESELECT');a.select_set(True);bpy.context.view_layer.objects.active=a;bpy.ops.object.mode_set(mode='EDIT');eb={}
for k in NAMES:e=arm.edit_bones.new(k);e.head=J[k];e.tail=TAIL[k];eb[k]=e
for k,p in PA.items():eb[k].parent=eb[p]
bpy.ops.object.mode_set(mode='OBJECT');bpy.ops.object.select_all(action='DESELECT');o.select_set(True);a.select_set(True);bpy.context.view_layer.objects.active=a;bpy.ops.object.parent_set(type='ARMATURE_AUTO');say('heat done')
me=o.data;k=len(me.vertices);W=np.zeros((k,len(NAMES)));gi={g.index:NAMES.index(g.name) for g in o.vertex_groups}
for v in me.vertices:
    for g in v.groups:W[v.index,gi[g.group]]=g.weight
s=W.sum(1);say('points without weight',(s<.01).sum());W/=np.maximum(s,1e-9)[:,None]
lp=np.array([v.co[:] for v in me.vertices]);lf=np.array([p.vertices[:] for p in me.polygons]);T=BVHTree.FromPolygons([tuple(p) for p in lp],[tuple(map(int,f)) for f in lf])
def bary(p,t):
    A,B,C=lp[t];v0,v1,v2=B-A,C-A,p-A;d00,d01,d11,d20,d21=v0@v0,v0@v1,v1@v1,v2@v0,v2@v1;d=d00*d11-d01*d01
    if abs(d)<1e-18:return np.array([1,0,0.])
    v=(d11*d20-d01*d21)/d;w=(d00*d21-d01*d20)/d;q=np.clip([1-v-w,v,w],0,1);return q/q.sum()
BW=np.zeros((n,len(NAMES)))
for i in range(n):
    v,nn,t,_=T.find_nearest(Vector(P[i]));t=lf[t];BW[i]=bary(np.array(v),t)@W[t]
say('carried over')
M=Mean(edges(F,n),n)
for q in range(3):BW=.5*BW+.5*M(BW)
# ---- the arms pull on the sleeves, not on the sides and the front of the hoodie
sm=lambda v:(lambda t:t*t*(3-2*t))(np.clip(v,0,1));I={k:i for i,k in enumerate(NAMES)}
E0=edges(F,n);foot=np.argmin(P[:,1]);hl,hr=np.argmax(P[:,0]),np.argmin(P[:,0]);yc=1.14
while True:
    lb=pieces(E0,n,~((P[:,1]>=yc)&(np.abs(P[:,0])<.27)));TORSO=lb==lb[foot]
    if not TORSO[hl] and not TORSO[hr]:break
    yc-=.006
    if yc<.95:raise SystemExit('arm and body never part')
say('side of the body',TORSO.sum(),'parts at',round(yc,3))
def sleeves(Q,W,TORSO):
    W=W.copy();x,y=np.abs(Q[:,0]),Q[:,1];xl=np.interp(y,[1.10,1.135,1.25,1.34,1.41],[.205,.200,.184,.170,.140]);L=sm((x-xl+.030)/.085);u=sm((y-yc+.004)/.09);L=L*(u+(1-u)*sm((x-xl)/.02));L=np.where(y<.95,1,L);L=np.where(TORSO,0,L)
    A=[I[S1+k] for S1 in ('Left','Right') for k in ('Arm','ForeArm','Hand')];t=W[:,A].sum(1);rest=1-t;t2=np.minimum(t,L);b=t>1e-6;W[np.ix_(b,A)]*=(t2[b]/t[b])[:,None];O=[i for i in range(len(NAMES)) if i not in A];low=rest<.02
    add=np.zeros((len(Q),len(NAMES)));g=np.clip((y-1.14)/.115,0,1);add[:,I['Spine2']]=g;add[:,I['Spine1']]=1-g;k=(1-t2)/np.maximum(rest,1e-9)
    n2=W.copy();n2[:,O]*=np.where(low,0,k)[:,None];n2+=np.where(low,1-t2,0)[:,None]*add;return n2/np.maximum(n2.sum(1),1e-9)[:,None]
BW=sleeves(P,BW,TORSO)
for q in range(6):BW=.5*BW+.5*M(BW)
# ---- neck and head by height, tilted so that chin and jaw go with the head and the nape with the neck
sm=lambda v:(lambda t:t*t*(3-2*t))(np.clip(v,0,1));I={k:i for i,k in enumerate(NAMES)}
def neck(Q,W):
    x,y,z=Q.T;t=y+.45*(z+.02);h=sm((t-1.452)/.070)*sm((.125-np.abs(x))/.02);k=sm((t-1.392)/.062)*sm((.098-np.abs(x))/.035);W=W.copy()
    W[:,I['Head']]=0;W[:,I['Neck']]=0;s=W.sum(1);W[s<1e-6,I['Spine2']]=1;W/=np.maximum(W.sum(1),1e-9)[:,None];r=np.maximum(k,h);W*=(1-r)[:,None];W[:,I['Head']]+=h;W[:,I['Neck']]+=r-h;return W
BW=neck(P,BW)
# ---- the patches below the hair
f=np.load(D+'fill0.npz');X=f['P'];FF=f['F'];nc=int(f['chest']);FW=np.zeros((len(X),len(NAMES)))
KT=BVHTree.FromPolygons([tuple(p) for p in P],[tuple(map(int,t)) for t in F]);cf=FF[(FF<nc).all(1)];e=np.sort(np.concatenate([cf[:,[0,1]],cf[:,[1,2]],cf[:,[2,0]]]),1).astype(np.int64);kk,cn=np.unique(e[:,0]*nc+e[:,1],return_counts=True);rim=np.zeros(nc,bool);rim[kk[cn==1]//nc]=True;rim[kk[cn==1]%nc]=True;FW[:,I['Spine2']]=1;far=0;from mathutils.kdtree import KDTree
for i in np.where(rim)[0]:
    v,nn,t,d=KT.find_nearest(Vector(X[i]))
    if d<.02:FW[i]=BW[F[t]].mean(0)
    else:rim[i]=False;far+=1
Mc=Mean(edges(cf,nc),nc);w=FW[:nc];fr=~rim;ri=np.where(rim)[0];kd=KDTree(len(ri))
for a,i in enumerate(ri):kd.insert(X[i],a)
kd.balance()
for i in np.where(fr)[0]:
    q=kd.find_n(Vector(X[i]),6);g=np.array([1/(c+.003) for _,_,c in q]);w[i]=(w[[ri[j] for _,j,_ in q]]*g[:,None]).sum(0)/g.sum()
for q in range(160):w[fr]=Mc(w)[fr]
FW[:nc]=w;FW=neck(X,FW);say('patches weighted, rim left free',far)
np.savez(D+'rig.npz',names=np.array(NAMES),J=np.array([J[k] for k in NAMES]),parent=np.array([NAMES.index(PA[k]) if k in PA else -1 for k in NAMES]),P=P,F=F,uv=uvk,N=N,W=BW,FP=X,FF=FF,FC=f['C'],FN=f['N'],FW=FW)
col=np.array([[(37*i*7)%200+55,(91*i*3)%200+55,(53*i*5)%200+55] for i in range(len(NAMES))]);V=BW@col
png(D+'r1.png',np.concatenate([splat(P[N@np.array([np.sin(a),0,np.cos(a)])>0],V[N@np.array([np.sin(a),0,np.cos(a)])>0],(0,.86,0),800,1000,1.8,a,5) for a in (0,np.pi)],1));say('saved')
