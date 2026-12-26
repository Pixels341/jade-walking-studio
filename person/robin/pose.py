import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
import bpy,math
from mathutils import Vector,Quaternion,Matrix
z=np.load(D+'rig.npz');NM=[str(k) for k in z['names']];J=z['J'];PA=z['parent'];P=np.concatenate([z['P'],z['FP']]);W=np.concatenate([z['W'],z['FW']]);nb=len(z['P']);F=np.concatenate([z['F'],z['FF']+nb])
tex=np.load(D+'tex0.npy',mmap_mode='r')[::4,::4];uv=z['uv'].copy();uv[...,1]=1-uv[...,1];cc=np.clip(sample(tex,uv.mean(1)),0,255);fc=np.concatenate([cc,z['FC'][z['FF']].mean(1)])/255;fc=fc**2.2
ang=lambda a,b:Vector(a).rotation_difference(Vector(b))
def fk(world):
    """world: turn of a bone seen from the standing model; children follow"""
    R={};T={}
    for i,k in enumerate(NM):
        p=PA[i];R[i]=world[k] if k in world else (R[p] if p>=0 else Quaternion());T[i]=Vector(J[i]) if p<0 else T[p]+R[p]@(Vector(J[i])-Vector(J[p]))
    out=np.zeros_like(P)
    for i in range(len(NM)):
        m=np.array(R[i].to_matrix());out+=W[:,i:i+1]*((P-J[i])@m.T+np.array(T[i]))
    return out
d=lambda a,b:np.array(J[NM.index(b)])-np.array(J[NM.index(a)])
def arms(up,fo,s):S='Left' if s>0 else 'Right';u=ang(d(S+'Arm',S+'ForeArm'),(up[0]*s,up[1],up[2]));f=ang(u@Vector(d(S+'ForeArm',S+'Hand')),(fo[0]*s,fo[1],fo[2]))@u;return {S+'Shoulder':Quaternion().slerp(u,.22),S+'Arm':u,S+'ForeArm':f,S+'Hand':f}
def both(up,fo):r=arms(up,fo,1);r.update(arms(up,fo,-1));return r
def legs(up,lo):
    r={}
    for S in ('Left','Right'):r[S+'UpLeg']=Quaternion((1,0,0),math.radians(-up));r[S+'Leg']=Quaternion((1,0,0),math.radians(-up+lo));r[S+'Foot']=Quaternion()
    return r
POSES={'tpose':both((1,0,0),(1,0,0)),'hang':both((.13,-.99,-.03),(.24,-.93,.22)),'up':both((.25,1,.1),(.1,1,.1)),'front':both((.25,-.1,1),(-.2,.1,1)),'sit':{**both((.2,-.8,.45),(-.1,.1,1)),**legs(88,88)},'crouch':{**both((.2,-.8,.45),(-.2,.3,1)),**legs(115,125)}}
which=sys.argv[-1].split(',')
for o in list(bpy.data.objects):bpy.data.objects.remove(o)
me=bpy.data.meshes.new('b');me.from_pydata([tuple(p) for p in P],[],[tuple(map(int,f)) for f in F]);a=me.attributes.new('Col','FLOAT_COLOR','FACE');a.data.foreach_set('color',np.concatenate([fc,np.ones((len(fc),1))],1).astype(np.float32).ravel());me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));o=bpy.data.objects.new('b',me);sc=bpy.context.scene;sc.collection.objects.link(o)
m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='Col';nt.links.new(at.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color']);nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8;me.materials.append(m)
sc.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT';sc.eevee.taa_render_samples=8
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.7,.75,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;sc.collection.objects.link(l);l.rotation_euler=Vector((-.4,-1,-.8)).to_track_quat('-Z','Y').to_euler()
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(c);sc.camera=c;c.data.type='ORTHO';sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='JPEG'
def cam(yaw,at,size,rx,ry,pitch=0):
    at=Vector(at);v=Vector((math.sin(yaw)*math.cos(pitch),math.sin(pitch),math.cos(yaw)*math.cos(pitch)));c.location=at+v*4;zz=v;xx=Vector((0,1,0)).cross(zz).normalized();yy=zz.cross(xx);c.matrix_world=Matrix.Translation(at+v*4)@Matrix((xx,yy,zz)).transposed().to_4x4();c.data.ortho_scale=size;sc.render.resolution_x=rx;sc.render.resolution_y=ry
for k in which:
    q=fk(POSES[k]);me.vertices.foreach_set('co',q.astype(np.float32).ravel());me.update()
    for j,(yaw,pi) in enumerate(((.35,.05),(2.6,.15))):
        cam(yaw,(0,.98,0),2.2,640,800,pi);sc.render.filepath=os.path.join(os.path.dirname(D[:-1]),'shots','po_%s%d.jpg'%(k,j));bpy.ops.render.render(write_still=True)
    say(k)
