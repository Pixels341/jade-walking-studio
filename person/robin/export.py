# hands everything over to node as raw numbers
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
z=np.load(D+'rig.npz');h=np.load(D+'hair0.npz');g=np.load(D+'gl0.npz');meta={};off=0;f=open(D+'stage1.bin','wb')
def put(k,a):
    global off
    a=np.ascontiguousarray(a);b=a.tobytes();pad=(-len(b))%8;f.write(b+b'\0'*pad);meta[k]={'at':off,'type':str(a.dtype),'n':int(a.size)};off+=len(b)+pad
def split(name,P,F,uv,N,W=None):
    u=uv.copy();u[...,1]=1-u[...,1];k=np.round(u.reshape(-1,2)*65536).astype(np.int64);key=F.ravel().astype(np.int64)*(1<<17)**2+k[:,0]*(1<<17)+k[:,1];_,first,inv=np.unique(key,return_index=True,return_inverse=True);v=F.ravel()[first];put(name+'P',P[v].astype(np.float32));put(name+'N',N[v].astype(np.float32));put(name+'T',u.reshape(-1,2)[first].astype(np.float32));put(name+'I',inv.reshape(-1).astype(np.uint32));put(name+'O',v.astype(np.uint32))
    if W is not None:
        w=W[v];o=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,o,1);q[q<.004]=0;q/=q.sum(1)[:,None];put(name+'J',np.where(q>0,o,0).astype(np.uint8));put(name+'W',q.astype(np.float32))
    say(name,len(v),len(F))
split('body',z['P'],z['F'],z['uv'],z['N'],z['W']);split('hair',h['P'],h['F'],h['uv'],h['N'])
FP,FF=z['FP'],z['FF'];w=z['FW'];o=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,o,1);q[q<.004]=0;q/=q.sum(1)[:,None]
put('fillP',FP.astype(np.float32));put('fillN',z['FN'].astype(np.float32));put('fillI',FF.astype(np.uint32));put('fillC',z['FC'].astype(np.float32));put('fillJ',np.where(q>0,o,0).astype(np.uint8));put('fillW',q.astype(np.float32))
put('glassP',g['P'].astype(np.float32));put('glassN',g['N'].astype(np.float32));meta['names']=[str(k) for k in z['names']];meta['joints']=z['J'].tolist();meta['parent']=z['parent'].tolist();json.dump(meta,open(D+'stage1.json','w'));say('handed over',off)
