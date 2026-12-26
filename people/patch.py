"""Paints over a bare gray patch on the back of a light person's head with the hair of the other side.  blender -b --factory-startup -P people/patch.py -- in.glb out.glb"""
import bpy,sys,json,struct,os,tempfile; import numpy as np; from mathutils import kdtree
src,out=sys.argv[sys.argv.index('--')+1:][:2]; d=open(src,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; J=json.loads(d[20:20+n]); B=bytearray(d[28+n:])
def acc(i):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]; w={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); s=v.get('byteStride'); z=np.dtype(t).itemsize*w
    if s and s!=z: return np.stack([np.frombuffer(B,t,w,o+k*s) for k in range(a['count'])])
    r=np.frombuffer(B,t,a['count']*w,o); return r.reshape(-1,w) if w>1 else r
new={}
for m in J['meshes']:
    for p in m['primitives']:
        t=J['materials'][p['material']].get('pbrMetallicRoughness',{}).get('baseColorTexture')
        if not t: continue
        P=acc(p['attributes']['POSITION']); U=acc(p['attributes']['TEXCOORD_%d'%t.get('texCoord',0)]).astype(float); I=acc(p['indices']).reshape(-1,3); top=P[:,1].max(); c=P[I].mean(1); print('PATCH',m['name'],J['materials'][p['material']]['name'],len(I),'top',round(float(top),2))
        if 'hair under' not in J['materials'][p['material']]['name']: continue
        im=J['textures'][t['index']]['source']; v=J['bufferViews'][J['images'][im]['bufferView']]; raw=bytes(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]); ext='.jpg' if 'jpeg' in J['images'][im]['mimeType'] else '.png'; f=os.path.join(tempfile.mkdtemp(),'a'+ext); open(f,'wb').write(raw); pic=bpy.data.images.load(f); pic.colorspace_settings.name='Non-Color'; W,H=pic.size; A=np.array(pic.pixels[:],dtype=np.float32).reshape(H,W,4)[::-1].copy()
        hi=A[...,:3].max(-1); lo=A[...,:3].min(-1); gray=(hi-lo<.11)&(hi>.30); head=np.where((c[:,1]>top-.46))[0]; pos=np.full((H,W,3),np.nan)
        for q in head:
            uv=U[I[q]]%1.0*[W,H]; x0,y0=np.floor(uv.min(0)-1).astype(int); x1,y1=np.ceil(uv.max(0)+1).astype(int)
            big=x1-x0>200 or y1-y0>200
            X,Y=np.meshgrid(np.arange(max(0,x0),min(W,x1)),np.arange(max(0,y0),min(H,y1))); a,b,e=uv; D=(b[0]-a[0])*(e[1]-a[1])-(e[0]-a[0])*(b[1]-a[1])
            if abs(D)<1e-9 or not X.size: continue
            w1=((X+.5-a[0])*(e[1]-a[1])-(e[0]-a[0])*(Y+.5-a[1]))/D; w2=((b[0]-a[0])*(Y+.5-a[1])-(X+.5-a[0])*(b[1]-a[1]))/D; k=.06; ok=(w1>-k)&(w2>-k)&(w1+w2<1+k); T=P[I[q]]; pos[Y[ok],X[ok]]=(1-w1[ok]-w2[ok])[:,None]*T[0]+w1[ok][:,None]*T[1]+w2[ok][:,None]*T[2]
        known=~np.isnan(pos[...,0]); front=1 if c[head][:,2].mean()<0 or True else -1; mid=np.nanmean(pos[...,2]); print('PATCH front?',P[P[:,1]>top-.3][:,2].min(),P[P[:,1]>top-.3][:,2].max(),'gray texels',int((gray&known).sum()))
        g=gray&known; sat=(hi-lo); brown=known&~gray&(hi<.42)&(A[...,0]>A[...,2]*1.15)
        # only a big patch in one piece counts
        pts=pos[g]; print('PATCH gray at',np.round(pts.min(0),2) if len(pts) else None,np.round(pts.max(0),2) if len(pts) else None)
        if len(pts)<400: continue
        yb,xb=np.where(brown); kd=kdtree.KDTree(len(yb)); [kd.insert(pos[y,x],i) for i,(y,x) in enumerate(zip(yb,xb))]; kd.balance(); yy,xx=np.where(g); far=0
        for y,x in zip(yy,xx):
            q=pos[y,x]; co,i,dist=kd.find((-q[0],q[1],q[2]))
            if dist>.03: co,i,dist=kd.find((-q[0]*1.0,q[1]+.0,q[2])); far+=1
            A[y,x,:3]=A[yb[i],xb[i],:3]
        # and a little past the edge, against a gray rim
        for _ in range(3):
            rim=~g&(hi-lo<.12)&(hi>.22); near=np.zeros_like(g); near[1:]|=g[:-1]; near[:-1]|=g[1:]; near[:,1:]|=g[:,:-1]; near[:,:-1]|=g[:,1:]; e=near&(rim|~known)
            for y,x in zip(*np.where(e)):
                ys,xs=slice(max(0,y-1),y+2),slice(max(0,x-1),x+2); m_=g[ys,xs]; A[y,x,:3]=A[ys,xs,:3][m_].mean(0)
            g|=e
        print('PATCH painted',len(yy),'far',far); q2=bpy.data.images.new('n',W,H,alpha=ext=='.png'); q2.colorspace_settings.name='Non-Color'; q2.pixels.foreach_set(A[::-1].ravel()); q2.file_format='JPEG' if ext=='.jpg' else 'PNG'; q2.filepath_raw=f+'2'+ext; q2.save(); new[J['images'][im]['bufferView']]=open(f+'2'+ext,'rb').read()
if not new: sys.exit('nothing to paint')
O=bytearray(); order=sorted(range(len(J['bufferViews'])),key=lambda i:J['bufferViews'][i].get('byteOffset',0))
for i in order: v=J['bufferViews'][i]; o=v.get('byteOffset',0); b=new.get(i) or bytes(B[o:o+v['byteLength']]); O+=b'\0'*(-len(O)%4); v['byteOffset']=len(O); v['byteLength']=len(b); O+=b
O+=b'\0'*(-len(O)%4); J['buffers'][0]['byteLength']=len(O); h=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode(); h+=b' '*(-len(h)%4); open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(h)+len(O))+struct.pack('<I4s',len(h),b'JSON')+h+struct.pack('<I4s',len(O),b'BIN\0')+bytes(O)); print('PATCH written',len(O))
