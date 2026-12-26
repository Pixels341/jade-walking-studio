# The relief of every garment as a picture. blender -b -P wear/relief.py -- baked-folder out-folder
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from cloth import *
A = sys.argv[sys.argv.index('--') + 1:]; os.makedirs(A[1], exist_ok=True)
for f in sorted(os.listdir(A[0])):
    if not f.endswith('.npz'): continue
    d = np.load(f'{A[0]}/{f}'); n = d['nor'] / 255.; h, w, _ = n.shape; pt = d['part'][..., 0] / 255.; k = np.maximum(1 - step(.18, .42, blur(d['ao'] / 255., 6, d['on'])), blur(((pt > .2) & (pt < .75)) * 1., 8, d['on']))[..., None]; k = np.maximum(k, step(.04, .16, blur((n[..., 2:] < .66)[..., 0] * 1., 5, d['on']))[..., None]); 
    if f == 'sneak.npz': k = np.maximum(k, blur(sides(d['pos'].astype('f8'), Body('pixels', False)), 3, d['on'])[..., None])
    n = n + k * (np.array([.5, .5, 1]) - n); a = np.concatenate([n, np.ones((h, w, 1))], 2).astype('f4')
    for kind, ext in (('PNG', 'png'), ('WEBP', 'webp')): im = bpy.data.images.new('o', w, h, alpha=False, is_data=True); im.pixels.foreach_set(a.ravel()); im.file_format = kind; im.filepath_raw = f'{A[0]}/{f[:-4]}-n.png' if ext == 'png' else f'{A[1]}/{f[:-4]}-n.webp'; im.save(quality=88) if ext == 'webp' else im.save(); bpy.data.images.remove(im)
    print('RELIEF', f, os.path.getsize(f'{A[1]}/{f[:-4]}-n.webp') // 1024, 'KB')
