# which pieces hang together, and what colour they have
import bpy,sys,bmesh,time
import numpy as np
a=sys.argv[sys.argv.index('--')+1:];src,out=a[0],a[1];t0=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
o=[x for x in bpy.data.objects if x.type=='MESH'][0];me=o.data;print('READ',time.time()-t0)
n=len(me.vertices);P=np.empty(n*3,np.float32);me.vertices.foreach_get('co',P);P=P.reshape(-1,3);M=np.array(o.matrix_world);P=P@M[:3,:3].T+M[:3,3]
F=np.empty(len(me.polygons)*3,np.int32);me.polygons.foreach_get('vertices',F);F=F.reshape(-1,3)
uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2)
# weld
k=np.round(P*2e5).astype(np.int64);key=k[:,0]*4000037*4000037+k[:,1]*4000037+k[:,2];_,first,wid=np.unique(key,return_index=True,return_inverse=True);wid=wid.reshape(-1);W=len(first);PW=P[first];FW=wid[F]
bad=(FW[:,0]==FW[:,1])|(FW[:,1]==FW[:,2])|(FW[:,2]==FW[:,0]);print('POINTS',n,'welded',W,'triangles',len(F),'empty',bad.sum())
# components by label spreading
lab=np.arange(W)
e=np.concatenate([FW[:,[0,1]],FW[:,[1,2]]]);
while True:
    m=np.minimum(lab[e[:,0]],lab[e[:,1]]);l2=lab.copy();np.minimum.at(l2,e[:,0],m);np.minimum.at(l2,e[:,1],m);l2=l2[l2]
    if (l2==lab).all():break
    lab=l2
fl=lab[FW[:,0]];ids,c=np.unique(fl,return_counts=True);o2=np.argsort(-c)
print('PIECES',len(ids))
for i in o2[:24]:
    q=PW[np.unique(FW[fl==ids[i]])];print('PIECE',c[i],'min',q.min(0).round(3),'max',q.max(0).round(3))
el=np.linalg.norm(PW[FW[:,0]]-PW[FW[:,1]],axis=1);print('EDGE mm',(np.percentile(el,[5,50,95])*1000).round(2));hd=PW[FW[:,0]][:,2]>.65;print('EDGE head mm',(np.percentile(el[hd],[5,50,95])*1000).round(2),'head tris',hd.sum())
ee=np.sort(np.concatenate([FW[:,[0,1]],FW[:,[1,2]],FW[:,[2,0]]]),1);kk=ee[:,0].astype(np.int64)*W+ee[:,1];_,cc=np.unique(kk,return_counts=True);print('OPEN EDGES',(cc==1).sum(),'MANY',(cc>2).sum())
np.savez(out,P=PW,F=FW,uv=uv,F0=F,wid=wid);print('DONE',time.time()-t0)
