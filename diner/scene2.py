"""Puts the diner together in Blender, with lamps and daylight for previews and baking."""
from look import *
import importlib
from mathutils import Vector
SUN=(.62,.66,-.42)      # in the app's world axes (x, y up, z); the diner is turned a quarter there
def make(parts):
    O={}
    for p in parts:
        m=importlib.import_module(p); d=m.build()
        for k,v in d.items():
            n=p+'_'+k; loc=None
            if isinstance(v,tuple): v,loc=v
            if not v.q.F: continue
            if loc is None: O[n]=obj(n,v)
            else: O[n]=obj(n,v); O[n].location=loc
    return O
def sunward():
    x,y,z=SUN; L=math.sqrt(x*x+y*y+z*z); wx,wy,wz=x/L,y/L,z/L; lx,lz=-wz,wx      # world -> diner: local x = -world z, local z = world x
    return Vector((lx,-lz,wy))
def light(night=False,lamps=True,day=True):
    s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; T=w.node_tree; bg=next(n for n in T.nodes if n.type=='BACKGROUND')
    if night or not day: bg.inputs['Color'].default_value=(.02,.03,.06,1); bg.inputs['Strength'].default_value=.25 if day else 0
    else:
        g=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); r=T.nodes.new('ShaderNodeValToRGB'); T.links.new(g.outputs['Generated'],sx.inputs[0]); mr=T.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; T.links.new(sx.outputs[2],mr.inputs[0]); T.links.new(mr.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs['Color'])
        e=r.color_ramp.elements; e[0].position=.49; e[0].color=(.16,.15,.13,1); e[1].position=.51; e[1].color=(.75,.82,.90,1); k=e.new(.75); k.color=(.28,.46,.80,1); bg.inputs['Strength'].default_value=1.6
        d=bpy.data.lights.new('sun','SUN'); d.energy=5; d.angle=.01; d.color=(1,.94,.84); o=bpy.data.objects.new('sun',d); s.collection.objects.link(o); o.rotation_euler=sunward().to_track_quat('Z','Y').to_euler()
def setup(samples=48,res=(1280,720)):
    s=bpy.context.scene; s.render.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.get_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    c=s.cycles; c.device='GPU'; c.samples=samples; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=8; c.diffuse_bounces=5; c.glossy_bounces=4; c.transparent_max_bounces=12; c.sample_clamp_indirect=6; c.caustics_reflective=False; c.caustics_refractive=False
    s.render.resolution_x,s.render.resolution_y=res; s.render.image_settings.file_format='PNG'; s.view_settings.view_transform='AgX'; s.render.use_persistent_data=True
VIEWS={'food1':((-2.55,-.25,1.42),(-2.60,.46,1.09),42),'food2':((-1.75,-.05,1.35),(-1.75,.46,1.09),42),'clock':((-6.2,-.5,1.7),(-8.34,.5,1.6),24),'phone':((6.6,1.6,1.6),(8.3,2.3,1.4),30),'in1':((-7.6,-1.2,1.62),(2.5,.6,1.05),20),'in2':((7.4,-1.0,1.62),(-2.,.9,1.0),20),'door':((.0,.0,1.6),(.2,-3.3,1.2),20),'out':((5.5,-11,2.2),(-.8,-2,1.0),28),'out2':((0,-8.6,1.2),(0,-3,1.0),30),'counter':((-1.2,-1.4,1.65),(1.2,3,1.2),20),'booth':((-3.0,-.9,1.55),(-4.0,-2.9,.75),24),'top':((0,0,14),(0,.001,0),30),
 'back1':((-5.6,.2,1.7),(-5.4,3.2,1.15),20),'back2':((-1.6,.2,1.7),(-1.5,3.2,1.15),20),'back3':((2.4,.2,1.7),(2.5,3.2,1.15),20),'juke':((2.3,-1.0,1.35),(1.95,-3.0,.85),30),'end':((4.6,-.2,1.6),(8.3,.9,1.2),22),'table':((-3.2,-1.7,1.25),(-3.95,-2.75,.78),32),'stool':((-1.0,-1.5,1.0),(.2,.4,.6),32),'shelf':((1.5,2.2,1.5),(0.2,.7,.5),26),'reg':((3.5,-.6,1.45),(4.5,.8,1.15),36)}
def shoot(path,v):
    l,t,lens=VIEWS[v] if isinstance(v,str) else v; s=bpy.context.scene; c=bpy.data.objects.get('cam')
    if not c: c=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); s.collection.objects.link(c)
    c.data.lens=lens; c.data.clip_start=.03; c.location=l; c.rotation_euler=(Vector(t)-Vector(l)).to_track_quat('-Z','Y').to_euler(); s.camera=c; s.render.filepath=path; bpy.ops.render.render(write_still=True)
