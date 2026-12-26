# blender -b -P wear/bake.py -- cut-folder out-folder size garment[,garment] : lays a garment flat and takes its colour, relief, crevices and places over from the fine scan
import sys, os, time; sys.path.insert(0, os.path.dirname(__file__)); from body import *
from cut import *
from fit import NAMES, SIDES, shares, smooth, ankle
def charts(b, name, P, I, own):
    """Which piece of the cutting pattern every triangle belongs to."""
    S = shares(b, own, P, I, 4); f = S[I].mean(1); N = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); mid = P[I].mean(1); big = np.stack([f[:, 0]] + [f[:, [NAMES.index(s + x) for x in L]].sum(1) for s in SIDES for L in (('Upper', 'Fore', 'Hand'), ('Thigh', 'Shin'))], 1).argmax(1); out = np.zeros(len(I), int)
    if name in ('dshoe', 'sneak', 'boots'):
        side = mid[:, 0] > 0; a = np.abs(N); k = np.where((N[:, 1] < -.6) & (mid[:, 1] < .05), 0, np.where(N[:, 0] * np.where(side, 1, -1) > 0, 1, 2)); return k + 3 * side
    for g in range(5):
        m = big == g
        if g == 0: out[m] = (mid[m, 2] > -.02).astype(int)
        else:
            low = 0
            s = SIDES[(g - 1) // 2]; J = ('Arm', 'ForeArm', 'Hand') if g % 2 else ('UpLeg', 'Leg', 'Foot'); a, c, d = [b.at[s + x] for x in J]; y = mid[m, 1]; line = np.where((y > c[1])[:, None], c + (a - c) * ((y - c[1]) / (a[1] - c[1]))[:, None], d + (c - d) * ((y - d[1]) / (c[1] - d[1]))[:, None]); q = mid[m] - line; low = 40 * (y < c[1] - .02) if g % 2 == 0 and name == 'cargo' else 0; out[m] = low + 2 * g + ((q[:, 2] > 0) if g % 2 == 0 else (q[:, 0] * (1 if s == 'Left' else -1) > 0)).astype(int)
    if name == 'hoodie': h = (mid[:, 1] > 1.355) & (big == 0) & (mid[:, 1] - mid[:, 2] * .35 > 1.365); out[h] = 20 + np.where(np.abs(N[h, 0]) > .72, np.where(N[h, 0] > 0, 0, 1), np.where(N[h, 1] > .72, 2, np.where(N[h, 1] < -.72, 3, np.where(N[h, 2] > 0, 4, 5))))
    return out
def agree(L, I, n, rounds=12):
    """Single triangles follow their neighbours."""
    e, inv, c = edges(I); t = np.tile(np.arange(len(I)), 3); o = np.argsort(inv, kind='stable'); i, t = inv[o], t[o]; p = np.where(i[1:] == i[:-1])[0]; A, B = t[p], t[p + 1]; k = L.max() + 1
    for _ in range(rounds): V = np.zeros((len(I), k)); V[np.arange(len(I)), L] = 1.05; np.add.at(V, (A, L[B]), 1); np.add.at(V, (B, L[A]), 1); L = V.argmax(1)
    # scraps join the piece they touch most
    for _ in range(8):
        lab = np.arange(len(I)); same = L[A] == L[B]; a, c = A[same], B[same]
        while True:
            m = np.minimum(lab[a], lab[c]); new = lab.copy(); np.minimum.at(new, a, m); np.minimum.at(new, c, m); new = new[new]
            if (new == lab).all(): break
            lab = new
        u, inv, c = np.unique(lab, return_inverse=True, return_counts=True); small = c[inv] < 260
        if not small.any(): break
        V = {}; x, y = np.concatenate([A, B]), np.concatenate([B, A]); m = small[x] & (L[x] != L[y])
        for i, l, w in zip(lab[x[m]], L[y[m]], ~small[y[m]]): V.setdefault(int(i), []).append((int(l), 1 + 3 * int(w)))
        to = {i: max(set(l for l, _ in v), key=lambda q: sum(w for l, w in v if l == q)) for i, v in V.items()}; ch = np.array([to.get(int(i), -1) for i in lab]); L = np.where(small & (ch >= 0), ch, L)
        if not (small & (ch >= 0)).any(): break
    return L, A, B
def flat(P, I, L, name=''):
    me = mesh('low', P, I); o = bpy.data.objects.new('low', me); bpy.context.scene.collection.objects.link(o); me.uv_layers.new(name='UV'); n = len(me.edges); ev = np.empty(2 * n, 'i4'); me.edges.foreach_get('vertices', ev); ev = np.sort(ev.reshape(-1, 2), 1); key = lambda e: e[:, 0].astype('i8') * len(P) + e[:, 1]; at = {int(k): i for i, k in enumerate(key(ev))}; seam = np.zeros(n, bool); e = np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1); idx = np.array([at[int(k)] for k in key(e)]); t = np.tile(np.arange(len(I)), 3); lo = np.full(n, 10 ** 6); hi = np.full(n, -1); np.minimum.at(lo, idx, L[t]); np.maximum.at(hi, idx, L[t]); seam = lo != hi
    a = me.attributes.new('uv_seam', 'BOOLEAN', 'EDGE') if 'uv_seam' not in me.attributes else me.attributes['uv_seam']; a.data.foreach_set('value', seam); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method=os.environ.get('HOW', 'ANGLE_BASED'), margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
    # every piece as large as it really is, measured by its middle triangle; single triangles that flew far away come back
    uv = np.empty(len(I) * 6, 'f4'); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2).astype('f8'); e, inv, c = edges(I); t = np.tile(np.arange(len(I)), 3); od = np.argsort(inv, kind='stable'); i2, t2 = inv[od], t[od]; q = np.where(i2[1:] == i2[:-1])[0]; x, y = t2[q], t2[q + 1]; k = L[x] == L[y]; x, y = x[k], y[k]; lab = np.arange(len(I))
    while True:
        m = np.minimum(lab[x], lab[y]); new = lab.copy(); np.minimum.at(new, x, m); np.minimum.at(new, y, m); new = new[new]
        if (new == lab).all(): break
        lab = new
    a3 = np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1); ea, eb = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; a2 = np.abs(ea[:, 0] * eb[:, 1] - ea[:, 1] * eb[:, 0])
    n0 = 0
    for l in np.unique(lab):
        f = np.where(lab == l)[0]; z = np.median((a3[f] / np.maximum(a2[f], 1e-14)) ** .5); u = uv[f] * min(z, 1e4); G3 = P[I[f]]; l3 = np.stack([np.linalg.norm(G3[:, (j + 1) % 3] - G3[:, j], axis=1) for j in range(3)], 1); l2 = np.stack([np.linalg.norm(u[:, (j + 1) % 3] - u[:, j], axis=1) for j in range(3)], 1); far = (l2 > (5 if name == 'cargo' else 3.2) * l3 + .002).any(1) | ~np.isfinite(l2).all(1); uv[f] = u
        for i in np.where(far)[0]: A3, B3, C3 = G3[i]; x3 = B3 - A3; m3 = max(np.linalg.norm(x3), 1e-6); x3 = x3 / m3; w3 = C3 - A3; h3 = w3 @ x3; v3 = np.linalg.norm(w3 - h3 * x3); base = np.array([5 + (n0 % 60) * .06, 5 + (n0 // 60) * .06]); n0 += 1; uv[f[i]] = base + np.array([[0, 0], [m3, 0], [h3, max(v3, 1e-4)]])
    me.uv_layers[0].data.foreach_set('uv', (uv * .1).astype('f4').ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004, rotate=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); return o
def image(name, size, deep=False): return bpy.data.images.new(name, size, size, float_buffer=deep, is_data=True, alpha=True)
def target(m, im): n = m.node_tree.nodes.get('T') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name = 'T'; n.image = im; m.node_tree.nodes.active = n; n.select = True
def pixels(im): a = np.empty(im.size[0] * im.size[1] * 4, 'f4'); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--') + 1:]; size = int(A[2]); t0 = time.time(); os.makedirs(A[1], exist_ok=True)
    for name in A[3].split(','):
        bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1; sc.render.bake.margin = 12; p = G[name][0]; b = Body(p, False); d = np.load(f'{A[0]}/{name}.npz'); P, I, own = d['P'], d['I'], d['own']; L, *_ = agree(charts(b, name, P, I, own), I, len(P)); o = flat(P, I, L, name); me = o.data
        uv = np.empty(len(I) * 6, 'f4'); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
        # the scan with its own pictures
        F = b.I[d['face']]; F, HP, HU, HN = compact(F, b.P, np.stack([b.U[:, 0], 1 - b.U[:, 1]], 1), b.N); hm = mesh('high', HP, F, U=HU); hm.normals_split_custom_set_from_vertices(np.stack([HN[:, 0], -HN[:, 2], HN[:, 1]], 1).astype('f4').tolist()); h = bpy.data.objects.new('high', hm); sc.collection.objects.link(h); m = bpy.data.materials.new('h'); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); O = T.nodes.new('ShaderNodeOutputMaterial'); q = b.info['textures']; tx = lambda f: (lambda n: (setattr(n, 'image', bpy.data.images.load(f'{RAW}/{p}/{f}')), setattr(n.image.colorspace_settings, 'name', 'Non-Color'), n)[2])(T.nodes.new('ShaderNodeTexImage')); col, rel = tx(q[0]), tx(q[2]); E = T.nodes.new('ShaderNodeEmission'); T.links.new(col.outputs[0], E.inputs[0]); D = T.nodes.new('ShaderNodeBsdfDiffuse'); nm = T.nodes.new('ShaderNodeNormalMap'); T.links.new(rel.outputs[0], nm.inputs['Color']); T.links.new(nm.outputs[0], D.inputs['Normal']); hm.materials.append(m)
        lm = bpy.data.materials.new('l'); lm.use_nodes = True; me.materials.append(lm); out = {}
        def run(kind, im, high=True, **k):
            target(lm, im); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); h.hide_render = not high; h.select_set(high); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=kind, use_selected_to_active=high, cage_extrusion=.006, max_ray_distance=.014, margin=12, **k); return pixels(im)
        T.links.new(E.outputs[0], O.inputs[0]); out['col'] = (run('EMIT', image('c', size))[:, :, :3] * 255 + .5).astype('u1'); T.links.new(D.outputs[0], O.inputs[0]); sc.cycles.samples = 4; out['nor'] = (run('NORMAL', image('n', size))[:, :, :3] * 255 + .5).astype('u1')
        # crevices, and where on the body every spot lies
        w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = .09; sc.cycles.samples = 40; out['ao'] = (run('AO', image('a', size), False)[:, :, 0] * 255 + .5).astype('u1'); sc.cycles.samples = 1
        at = me.color_attributes.new('Pos', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([P + [1, 0, 1], np.ones((len(P), 1))], 1).astype('f4').ravel()); LT = lm.node_tree; LT.nodes.clear(); LO = LT.nodes.new('ShaderNodeOutputMaterial'); LE = LT.nodes.new('ShaderNodeEmission'); LA = LT.nodes.new('ShaderNodeAttribute'); LA.attribute_name = 'Pos'; LT.links.new(LA.outputs[0], LE.inputs[0]); LT.links.new(LE.outputs[0], LO.inputs[0]); a = run('EMIT', image('p', size, True), False); out['pos'] = (a[:, :, :3] - [1, 0, 1]).astype('f4'); out['on'] = a[:, :, 1] > 0
        S = shares(b, own, P, I, 6); X = np.stack([np.where(np.arange(len(P)) >= int(d['outer']), 1., .5 * (d['patch'] if 'patch' in d else 0)), sum(S[:, NAMES.index(s + x)] for s in SIDES for x in ('Upper', 'Fore', 'Hand')), sum(S[:, NAMES.index(s + x)] for s in SIDES for x in ('Thigh', 'Shin')), np.ones(len(P))], 1); at = me.color_attributes.new('Part', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', X.astype('f4').ravel()); LA.attribute_name = 'Part'; at = me.color_attributes.new('Own', 'FLOAT_COLOR', 'POINT'); b.C = Body(p).C; at.data.foreach_set('color', np.concatenate([b.C[own], np.ones((len(P), 1))], 1).astype('f4').ravel()); LA.attribute_name = 'Own'; out['own'] = (np.clip(run('EMIT', image('o', size, True), False)[:, :, :3], 0, 1) * 255 + .5).astype('u1'); LA.attribute_name = 'Part'; out['part'] = (np.clip(run('EMIT', image('q', size, True), False)[:, :, :3], 0, 1) * 255 + .5).astype('u1'); inner = out['part'][:, :, 0] > 100; out['nor'][inner] = (128, 128, 255)
        ea, eb = uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]; k = (np.abs(ea[:, 0] * eb[:, 1] - ea[:, 1] * eb[:, 0]).sum() / np.linalg.norm(np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]), axis=1).sum()) ** .5
        np.savez(f'{A[1]}/{name}.npz', P=P, I=I, ownv=own, outer=d['outer'], uv=uv, chart=L, scale=k, **out); print('BAKE', name, 'charts', len(np.unique(L)), 'full %.2f' % out['on'].mean(), 'pictures per meter %.3f' % k, '%.0fs' % (time.time() - t0))
