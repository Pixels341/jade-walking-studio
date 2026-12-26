# blender -b -P wear/paint.py -- baked-folder out-folder size design[,design...]|all : paints the cloth of the designs
import sys, os, time; sys.path.insert(0, os.path.dirname(__file__)); from cloth import *
from designs import DESIGNS
def save(a, path, quality):
    h, w, _ = a.shape; im = bpy.data.images.new('o', w, h, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(a.astype('f4').ravel()); im.file_format = 'WEBP'; im.filepath_raw = path; im.save(quality=quality); bpy.data.images.remove(im)
def spread(c, on, n=10):
    """The colour goes on a little beyond the edge of every piece."""
    c = c.copy(); on = on.copy()
    for _ in range(n):
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)): m = np.roll(on, d, ax) & ~on; c[m] = np.roll(c, d, ax)[m]; on |= m
    return c, on
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; size = int(A[2]); os.makedirs(A[1], exist_ok=True); todo = [d for d in (DESIGNS if A[3] == 'all' else A[3].split(',')) if DESIGNS[d][0] != 'skirt']; part = os.environ.get('PART')
    if part: i, n = map(int, part.split('/')); todo = sorted(todo, key=lambda d: DESIGNS[d][0]); todo = todo[i * len(todo) // n:(i + 1) * len(todo) // n]
    F = {}; t0 = time.time()
    for d in todo:
        g, paint = DESIGNS[d]; n = size // 2 if g in ('dshoe', 'sneak', 'boots') else size
        if g not in F: F = {g: Flat(A[0], g, n)}
        s = F[g]; c = paint(s); mean = c[s.on].mean(0); c, on = spread(c, s.on); c[~on] = mean; save(c, f'{A[1]}/{d}.webp', 82); print('CLOTH', d, g, os.path.getsize(f'{A[1]}/{d}.webp') // 1024, 'KB', '%.0fs' % (time.time() - t0))
