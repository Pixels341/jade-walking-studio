"""Everything around two points in the arcade, for its reflections: reads land/arcade.bin, looks around in the simple model with its light, and puts the two pictures back in.
blender -b --factory-startup -P land/arcpano.py -- land/arcade.bin"""
import sys,os,json,struct; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, kit
from arckit import panorama
EYES=((5.75,1.55,-12.9),(-7.7,1.35,-14.))
if __name__=='__main__':
    path=sys.argv[sys.argv.index('--')+1]; b=open(path,'rb').read(); n=struct.unpack('<I',b[4:8])[0]; head=json.loads(b[8:8+n]); body=b[8+n:]; cut=lambda q:body[q[0]:q[0]+q[1]]; l=head['models']['arcadein'][-1]; lo,hi=np.array(l['lo']),np.array(l['hi']); M={}
    for p in l['parts']:
        q=np.frombuffer(cut(p['p']),'<u2').reshape(-1,4)[:,:3]/65535*(hi-lo)+lo; c=(np.frombuffer(cut(p['c']),np.uint8).reshape(-1,4)[:,:3]/255)**2; c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055); x=np.frombuffer(cut(p['l']),'<u2').reshape(-1,4)[:,:3]/65535 if 'l' in p else np.zeros((len(q),3))
        M[p['mat']]=(q,None,np.frombuffer(cut(p['f']),'<u4').reshape(-1,3).astype(int),np.frombuffer(cut(p['u']),'<f4').reshape(-1,2),c,None,x)
    kit.MODELS['arcadein']=[M]; body=bytearray(body); T=os.path.join(os.path.dirname(os.path.abspath(__file__)),'arctex')
    for i,e in enumerate(EYES):
        f=os.path.join(T,'archall%d.webp'%i); panorama(('arcadein',),e,f)
        while len(body)%4: body.append(0)
        d=open(f,'rb').read(); head['pictures']['archall%d'%i]=[len(body),len(d)]; body.extend(d)
    j=json.dumps(head,separators=(',',':')).encode(); j+=b' '*(-len(j)%4); open(path,'wb').write(b'LAND'+struct.pack('<I',len(j))+j+bytes(body)); print('written',path,len(j)+len(body))
