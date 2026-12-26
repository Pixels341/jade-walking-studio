# pictures of the source model as raw bytes, first row = top
import bpy,sys,numpy as np,time
a=sys.argv[sys.argv.index('--')+1:];src,out=a;t=time.time()
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src)
o=[x for x in bpy.data.objects if x.type=='MESH'][0];m=o.data.materials[0]
for n in m.node_tree.nodes:
    if n.type=='TEX_IMAGE':print('TEXN',n.image.name,tuple(n.image.size),n.image.colorspace_settings.name,[(l.to_node.type,l.to_socket.name) for l in n.outputs[0].links])
for i,im in enumerate(bpy.data.images):
    w,h=im.size
    if not w:continue
    im.colorspace_settings.name='Non-Color'
    p=np.empty(w*h*4,np.float32);im.pixels.foreach_get(p);p=p.reshape(h,w,4)[::-1,:,:3];q=np.clip(p*255+.5,0,255).astype(np.uint8);np.save(out+'/tex%d.npy'%i,q);print('SAVED',i,im.name,w,h,q.reshape(-1,3)[::999].mean(0),time.time()-t);del p,q
