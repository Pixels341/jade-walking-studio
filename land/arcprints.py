"""arcprints.png -> arctex/arcprint.webp. blender -b --factory-startup -P land/arcprints.py [-- small.jpg]"""
import bpy,os,sys
H=os.path.dirname(os.path.abspath(__file__)); i=bpy.data.images.load(os.path.join(H,'arcprints.png')); S=bpy.context.scene; S.view_settings.view_transform='Raw' if 'Raw' in [v.name for v in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'; i.colorspace_settings.name='Non-Color'
R=S.render.image_settings; R.color_mode='RGB'; R.file_format='WEBP'; R.quality=88; i.save_render(os.path.join(H,'arctex','arcprint.webp'),scene=S)
if '--' in sys.argv: i.scale(1600,1600); R.file_format='JPEG'; i.save_render(sys.argv[-1],scene=S)
