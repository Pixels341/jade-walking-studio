# Which cloth there is: name -> (garment, how it is painted). The people's outfits (outfits.json) are put together from these.
from cloth import *
def D(g): 
    def add(f): DESIGNS[f.__name__] = (g, f); return f
    return add
DESIGNS = {}
RED = [(.25, .50, '#0d0c0d', .92), (.75, .02, '#0d0c0d', .5)]
def two(name, body, sleeves, paint):
    """The same cloth for the shirt and its sleeves."""
    DESIGNS[name] = (body, paint); DESIGNS[name + '-arms'] = (sleeves, paint)
def flannel(back, bands, size, button='#e9e2d2'):
    def f(s): c = plaid(s, back, bands, size); c = pocket(s, placket(s, c, None, button=button), sides=(1, -1)) if s.g != 'sleeve' else c; return s.done(c, .95, .7)
    return f
two('lumber', 'vest', 'sleeve', flannel('#a3151a', RED, .075, '#1a1716'))
two('moss', 'vest', 'sleeve', flannel('#3f5a3a', [(.25, .34, '#16241c', .85), (.62, .05, '#d9c46a', .8), (.85, .06, '#0f1512', .7), (.05, .03, '#c9d3c0', .6)], .11))
two('rust', 'vest', 'sleeve', flannel('#b4631f', [(.28, .30, '#5c2413', .85), (.60, .07, '#e9c46a', .85), (.80, .10, '#33211a', .7), (.02, .03, '#efe4c8', .7)], .105, '#4a2c18'))
@D('tee')
def white(s): return s.done(s.base('#eceae6'), .93, .55, .75)
@D('tee')
def aloha(s): c = palms(s, palms(s, s.base('#10656c'), .19, 5, '#0b3f43', '#0d4a4a'), .15, 8, '#2f9b74', '#6cc08a', .75); c = flowers(s, c, .125, 11, ('#f6f0e2', '#f3a63c', '#ee5a4a'), '#c8321f', None, .55, .36); return s.done(pocket(s, placket(s, c, None, button='#5a3a22'), dark=.7), .9, .6)
@D('tee')
def gym(s): c = s.base('#8e9196') * (.86 + .28 * noise(np.stack([s.u * 420, s.v * 90, s.side * 2.], -1), 1, 71))[..., None]; c = lettering(s, c, 'D23', (0, 1.375), .075, '#15171b', None); return s.done(c, .93, .7)
@D('tee')
def glitch(s): 
    c = s.base('#0b0d0c'); q = .0125; i, j = np.floor(s.u / q).astype('i8'), np.floor(s.v / (q * 1.35)).astype('i8'); col = hash3(i, i * 0, i * 0, 81); head = (hash3(i, i * 0 + 1, i * 0, 82) * 30); d = (head + s.v / (q * 1.35)) % 30 / 30; on = hash3(i, j, 1, 83) < .72; fu, fv = (s.u / q) % 1, (s.v / (q * 1.35)) % 1; X, Y = np.floor(fu * 5), np.floor(fv * 7); g = (hash3(i, j, (X + 7 * Y).astype('i8'), 84) < .52) & (X < 4) & (Y < 6); k = on * g * np.clip(1 - d * 1.6, 0, 1) ** 1.5 * (col < .8); c = mix(c, L_('#39d47b'), k); c = mix(c, L_('#d8ffe4'), on * g * (d < .035) * (col < .8)); return s.done(c, .9, .7)
def breton(s):
    c = s.base('#f1ede3'); c = stripes(s, c, '#1c2b4d', .030, .42); y = s.P[..., 1]; plain = step(1.50, 1.503, y) if s.g != 'sleeve' else 0 * y; c = mix(c, L_('#f1ede3'), plain); return s.done(c, .94, .6, .8)
two('breton', 'vest', 'sleeve', breton)
def racer(main, second, third, number):
    def f(s):
        y, x = s.P[..., 1], np.abs(s.P[..., 0]); c, r = leather(s, main); 
        if s.g == 'sleeve': b, _ = leather(s, second); c = mix(c, b, step(.0, .03, np.cos(s.a) - .55)); c = side_stripe(s, c, [third], .008, 0, False); c = mix(c, L_(second) * .9, s.arm * step(1.86, 1.88, s.t)); return s.done(c, r, .6)
        b, _ = leather(s, second); yoke = step(1.462, 1.466, y - x * .28); c = mix(c, b, yoke); line = step(.006, .004, np.abs(y - x * .28 - 1.456)); c = mix(c, L_(third), line); c = mix(c, b, step(.112, .115, x + .10 * (y - 1.25)) * (1 - yoke) * s.torso); c = mix(c, L_(third), step(.0045, .003, np.abs(x + .10 * (y - 1.25) - .110)) * (1 - yoke) * s.torso)
        c = lettering(s, c, number, (0, 1.36), .15, second if number != '7' else '#f2efe9', '#0c0c0e', .35, False); c = lettering(s, c, number, (.070, 1.405), .045, '#f2efe9', '#0c0c0e', .4); c, r = zipper(s, c, r); return s.done(c, r, .6)
    return f
two('flame', 'vest', 'sleeve', racer('#a50f16', '#0f0f11', '#efe9dc', '7')); two('bolt', 'vest', 'sleeve', racer('#12418f', '#e9e7e1', '#e8a51c', '23'))
def meadow(s): return s.done(flowers(s, flowers(s, s.base('#f3ede4'), .034, 23, ('#8fb0d8', '#f0c25c', '#b9a0d6'), '#fff3c9', None, .5, .30), .062, 3, share=.72), .93, .6)
two('meadow', 'vest', 'sleeve', meadow)
def starry(s): return s.done(night(s), .52, .6)
two('starry', 'vest', 'sleeve', starry)
def chambray(s): c = denim(s, '#4b6f96', '#a8c0d6', .7, None); c = placket(s, c, None, button='#e8e4da') if s.g != 'sleeve' else c; c = pocket(s, c, dark=.6, sides=(1, -1)) if s.g != 'sleeve' else c; return s.done(c, .92, .7)
two('chambray', 'vest', 'sleeve', chambray)
@D('vest')
def pixheart(s): return s.done(sprite(s, s.base('#efeae0'), HEART, ['#e5383f', '#2a1014', '#ffc3c0'], (0, 1.375), .0135), .93, .55, .75)
@D('sleeve')
def bars(s): return s.done(stripes(s, s.base('#17181c'), '#e9e5dc', .040, .5), .94, .8)
@D('sleeve')
def ink(s): return s.done(s.base('#111114'), .92, .9)
@D('vest')
def sorbet(s): c = s.base('#f4efe6'); c = stripes(s, c, '#ef8a62', .060, .34); v = (s.v / .060) % 1; c = mix(c, L_('#3f8f98'), step(.50, .53, v) * (1 - step(.80, .83, v))); return s.done(c, .94, .6)
@D('hoodie')
def varsity(s): c = raglan(s, '#6b1220', '#e9dfc8', '#6b1220'); c = mix(c, L_('#e9dfc8'), s.arm * step(1.9, 1.93, s.t) * (np.abs((s.v / .012) % 1 - .5) < .2)); c = lettering(s, c, 'D', (0, 1.205), .125, '#efe6cf', '#1a0d10', .5); return s.done(c, .95, .75)
@D('hoodie')
def varsityr(s): c = raglan(s, '#1b2c4f', '#efe8d8', '#1b2c4f'); c = lettering(s, c, 'R', (0, 1.205), .120, '#efe6cf', '#b5202c', .55); return s.done(c, .95, .75)
@D('hoodie')
def monster(s): c = raglan(s, '#0f1016', '#17131f', '#00b7c9'); x = s.side; c = mix(c, L_('#d3267d'), s.arm * step(1.90, 1.93, s.t) * (x > 0)); c = sprite(s, c, MONSTER, ['#23d3e6', '#f7f7f2', '#120d1c', '#f0338c', '#ffe25a'], (0, 1.215), .0125); q = .0125; i, j = np.floor(s.u / q).astype('i8'), np.floor(s.v / q).astype('i8'); k = s.arm * (hash3(i, j, 2, 91) < .10 * step(.3, 1.6, s.t) + .01); c = mix(c, mix(L_('#23d3e6'), L_('#f0338c'), (hash3(i, j, 3, 92) > .5).astype('f8')), k); return s.done(c, .94, .8)
@D('hoodie')
def pixelcamo(s): return s.done(raglan(s, camo(s, ['#7d8a5c', '#4d5b38', '#2c3323', '#b7b489'], 9, .013, 5), camo(s, ['#7d8a5c', '#4d5b38', '#2c3323', '#b7b489'], 9, .013, 5), '#23281c'), .95, .8)
@D('hoodie')
def seventies(s):
    y = s.v; c = raglan(s, '#e8d9b8', '#6a3a1c', '#6a3a1c'); 
    for a, h in ((1.215, '#d9822b'), (1.180, '#b5471d'), (1.145, '#6a3a1c')): c = mix(c, L_(h), step(a, a + .0015, s.P[..., 1]) * (1 - step(a + .031, a + .0325, s.P[..., 1])) * s.torso * s.trunk())
    return s.done(c, .95, .8)
@D('hoodie')
def candy(s): c = raglan(s, '#141318', '#e36a9b', '#141318'); X, Y = s.P[..., 0], s.P[..., 1] - 1.21; r, r2 = np.hypot(X, Y), np.hypot(X - .022, Y - .010); moon = np.minimum(.052 - r, r2 - .044); a = np.arctan2(Y - .012, X - .030); star = .020 * (.62 + .38 * np.cos(5 * (a - 1.571))) - np.hypot(X - .030, Y - .012); e = s.px; m = s.torso & (s.P[..., 2] > 0); c = mix(c, L_('#f3d27a'), m * np.maximum(step(-e, e, moon), step(-e, e, star))); return s.done(c, .95, .8)
@D('hoodie')
def trail(s): c = raglan(s, '#4b5232', '#b98a2f', '#2d3120'); return s.done(c, .95, .85)
@D('hoodie')
def coal(s): return s.done(raglan(s, '#26282c', '#1b1c20', '#101113'), .95, .95)
@D('hoodie')
def swirl(s): c = tiedye(s, ['#b79be0', '#8fb8e8', '#e6a4cf', '#a8d8d0'], (.0, 1.20)); return s.done(c, .95, .7)
# trousers
@D('slim')
def blue(s): return s.done(denim(s), .9, .7)
@D('slim')
def indigo(s): return s.done(denim(s, '#1b2740', '#5f7899', .45), .9, .7)
@D('slim')
def sky(s): return s.done(denim(s, '#7f9fc0', '#d5e0ea', .85, '#c99a5c'), .9, .7)
@D('slim')
def coalpants(s): return s.done(denim(s, '#17181b', '#4a4d54', .5, '#2c2d31'), .9, .7)
@D('slim')
def khaki(s): return s.done(s.base('#b59a6d') * (1 + .25 * (noise(np.stack([s.u * 700, s.v * 30, s.side * 2.], -1), 1, 15) - .5))[..., None], .92, .9)
@D('slim')
def cream(s): return s.done(s.base('#e8dfcb'), .92, .7, .8)
@D('slim')
def cord(s): return s.done(corduroy(s, '#6b4526'), .95, .7)
@D('slim')
def forest(s): return s.done(corduroy(s, '#33472f'), .95, .7)
@D('slim')
def track(s): c = side_stripe(s, s.base('#121317'), ['#eceae4'] * 3, .009, .006); return s.done(c, .66, .9)
@D('slim')
def flamepants(s): c, r = leather(s, '#101012'); c = side_stripe(s, c, ['#a50f16', '#efe9dc', '#a50f16'], .013, .0025); return s.done(c, r, .7)
@D('slim')
def boltpants(s): c, r = leather(s, '#0f1013'); c = side_stripe(s, c, ['#12418f', '#e8a51c', '#12418f'], .013, .0025); return s.done(c, r, .7)
@D('slim')
def hide(s): c, r = leather(s, '#131215', .36); return s.done(c, r, .7)
@D('jeans')
def raw(s): return s.done(denim(s, '#1d2b48', '#667f9f', .55), .9, .7)
@D('jeans')
def washed(s): return s.done(denim(s, '#4a6c93', '#b6c8da', .85), .9, .7)
@D('jeans')
def black(s): return s.done(denim(s, '#141518', '#44474d', .5, '#26272b'), .9, .7)
@D('jeans')
def fog(s): return s.done(s.base('#a7a9ae') * (.86 + .28 * noise(np.stack([s.u * 420, s.v * 90, s.side * 2.], -1), 1, 71))[..., None], .94, .7)
@D('cargo')
def woodland(s): return s.done(camo(s, ['#6f6b45', '#3e4a2b', '#4a3722', '#17180f'], 6.5, None, 3), .94, 1.1)
@D('cargo')
def shade(s): return s.done(s.base('#1c1e22'), .92, 1.1)
@D('cargo')
def stone(s): return s.done(s.base('#8b8468'), .94, 1.1)
# shoes
def S_(g, *a, **k):
    def f(s): c, r = shoe(s, *a, **k); return s.done(c, r, .5, .8)
    return (g, f)
DESIGNS.update({'court': S_('sneak', '#eceae4', '#f4f2ec', '#ffffff', None, '#3f7a5a', None), 'cherry': S_('sneak', '#b01c26', '#f1eee6', '#f4f2ec', '#f1eee6', None, '#b01c26'), 'neon': S_('sneak', '#12131a', '#23d3e6', '#f0338c', None, '#f0338c', '#f0338c'), 'blush': S_('sneak', '#e79bb2', '#f6f3ec', '#ffffff', None, '#f6f3ec', None), 'navyshoe': S_('sneak', '#1b2c4f', '#f1eee6', '#efe8d8', None, '#b5202c', None), 'suede': S_('sneak', '#a77a47', '#d9b98a', '#efe4c8', None, '#7a5230', None), 'midnight': S_('sneak', '#141416', '#1c1c1f', '#2a2a2e', None, None, None),
  'chunkwhite': S_('dshoe', '#eceae6', '#f6f5f1', None, None, None, None), 'sandshoe': S_('dshoe', '#b99a70', '#e6d9c0', None, None, None, None), 'volt': S_('dshoe', '#15171b', '#c6ee3a', None, None, None, None), 'silver': S_('dshoe', '#a9adb6', '#e9ebef', None, None, None, None, rough=.34),
  'brownboot': S_('boots', '#5a3418', '#1d1510', None, None, None, None, rough=.55), 'blackboot': S_('boots', '#131315', '#0c0c0d', None, None, None, None, rough=.5), 'tanboot': S_('boots', '#a57c4c', '#5c4630', None, None, None, None, rough=.75)})
# ---- skirts, dresses and what goes with them (the skirt itself is laid flat by sheet.py)
def gown(name, paint):
    """The same cloth for the piece on top, its sleeves and the skirt."""
    DESIGNS[name] = ('vest', paint); DESIGNS[name + '-arms'] = ('sleeve', paint); DESIGNS[name + '-skirt'] = ('skirt', paint)
def D2(*names, g='skirt'):
    def add(f): [DESIGNS.__setitem__(n, (g, f)) for n in (names or (f.__name__,))]; return f
    return add
on_skirt = lambda s: s.g == 'skirt'
def hemstitch(s, c, dark=.72, at=.022):
    """The seam along the hem, those between the gores, and the shade under the band."""
    if not on_skirt(s): return c
    d = np.abs(s.long * (1 - s.t) - at); k = ~s.band * (d < .0007) * ((s.u / .004) % 1 < .62); c = mix(c, c * dark, k * .8); c = mix(c, c * .62, ~s.band * step(.0016, .0004, np.abs(s.edge)) * .7)
    for t in s.tiers: d = (s.t - t) * s.long; c = c * (1 - .42 * np.exp(-np.abs(d) / .004) - .20 * np.exp(-np.maximum(d, 0) / .02) * (d > 0) * (.5 + .5 * np.cos(s.around * 2 * math.pi * 150)))[..., None]
    return c * (1 - .25 * ~s.band * np.exp(-s.deep / .006))[..., None]
def band(s, c, col, buckle=None):
    """A band or belt in its own colour."""
    if not on_skirt(s): return c
    c = np.where(s.band[..., None], L_(col) * (.92 + .16 * fbm(s.P, 120, 7))[..., None], c); e = np.minimum(s.f, 1 - s.f) * s.high; c = mix(c, c * .6, s.band * (np.abs(e - .003) < .0005) * ((s.u / .004) % 1 < .6))
    if buckle: h = s.high; X, Y = np.abs(s.a) * .14, np.abs(s.f - .5) * h; r = np.maximum(X - .022, Y - h * .42); c = mix(c, L_(buckle) * (.8 + .5 * s.f)[..., None], s.band * step(.0008, -.0008, r) * step(-.0062, -.0050, r)); c = mix(c, L_(buckle), s.band * (Y < .0016) * (X < .020))
    return c
def tartan(back, bands, size, belt=None, fringe=False):
    def f(s):
        c = plaid(s, back, bands, size); c = hemstitch(s, c)
        if on_skirt(s) and fringe: x = s.a - .82; c = mix(c, c * .5, ~s.band * (np.abs(x) < .010)); c = mix(c, L_(back) * 1.6, ~s.band * (x > -.10) * (x < 0) * ((s.v / .0035) % 1 < .5) * .5); X, Y = (s.a - .66) * .2, s.deep - s.long * .80; pin = np.maximum(np.abs(X) - .0022, np.abs(Y) - .040); c = mix(c, L_('#c9ccd2'), ~s.band * step(.0005, -.0005, pin)); c = mix(c, L_('#c9ccd2'), ~s.band * step(.0082, .0072, np.hypot(X, Y + .040)))
        return s.done(band(s, c, belt[0], belt[1]) if belt else c, .93, .7)
    return f
DESIGNS['redplaid'] = ('skirt', tartan('#9c1420', [(.18, .20, '#12100f', .92), (.44, .20, '#12100f', .92), (.31, .035, '#e8e0cf', .8), (.74, .05, '#12100f', .85), (.80, .018, '#e2b23c', .8)], .125))
DESIGNS['highland'] = ('skirt', tartan('#1d4a34', [(.16, .22, '#0f1d2e', .92), (.46, .22, '#0f1d2e', .92), (.31, .03, '#e9d25a', .8), (.76, .14, '#16301f', .8), (.76, .022, '#c7d6e6', .7)], .150, ('#2a1a10', '#c9ccd2'), True))
DESIGNS['nightkilt'] = ('skirt', lambda s: s.done(band(s, hemstitch(s, s.base('#15161a') * (.9 + .2 * noise(np.stack([s.u * 700, s.v * 60, s.side * 2.], -1), 1, 15))[..., None]), '#0b0b0d', '#a7abb2'), .9, .7))
def knit(col, cable=True, bars=None):
    """A thick knitted sweater: ribs, and cables in front."""
    def f(s):
        c = s.base(col); rib = .5 + .5 * np.cos(s.u * 2 * math.pi / .0085); w = .0; x = s.u if s.g != 'sleeve' else s.a * .055; lane = np.abs((x / .066 + .5) % 1 - .5) * .066; ph = s.v / .046 * math.pi; 
        if cable: a = np.abs(lane - .0095 * np.abs(np.sin(ph))); b_ = np.abs(lane - .0095 * np.abs(np.cos(ph))); rope = np.maximum(step(.0062, .0020, a), step(.0062, .0020, b_) * .92); edge = step(.0195, .0175, lane) * step(.0150, .0165, lane); stitch = .5 + .5 * np.sin((np.abs(x * 330 % 2 - 1) * .8 + s.v / .0052) * 2 * math.pi); shade = np.where(lane < .0165, .62 + .46 * rope, .84 + .10 * rib + .06 * stitch); shade = shade * (1 - .25 * edge)
        else: shade = .80 + .26 * rib
        ends = s.arm * step(1.88, 1.90, s.t) if s.g != 'skirt' else np.where(s.band, 1, step(s.long - .034, s.long - .030, s.deep)); shade = shade * (1 - ends) + ends * (.68 + .40 * (.5 + .5 * np.cos(s.u * 2 * math.pi / .0070))); c = c * shade[..., None]
        for lo, hi, h in bars or []: k = s.torso * step(lo, lo + .002, s.P[..., 1]) * (1 - step(hi - .002, hi, s.P[..., 1])); c = mix(c, L_(h) * shade[..., None], k)
        return s.done(c, .97, .55, .8)
    return f
gown('snow', knit('#efe7d8')); two('oat', 'vest', 'sleeve', knit('#d9c7a6')); two('fjord', 'vest', 'sleeve', knit('#1f2f4a')); two('mustard', 'vest', 'sleeve', knit('#c48a1f', False)); two('inkknit', 'vest', 'sleeve', knit('#1a1a1e', False)); two('lilacknit', 'vest', 'sleeve', knit('#ece6ef', False, [(1.235, 1.255, '#a98fd0'), (1.200, 1.220, '#a98fd0')]))
gown('rose', lambda s: s.done(hemstitch(s, flowers(s, flowers(s, s.base('#0e0d12'), .040, 41, ('#5b1a2c', '#7a2338', '#46142a'), '#2a0c14', '#24402f', .55, .34), .088, 13, ('#c2344f', '#e0667f', '#a01f3c', '#d98a9a'), '#f0c96a', '#3f6b4a', .74, .40, 7)), .88, .6))
def satin(col, light): return lambda s: s.done(hemstitch(s, s.base(col) * (.90 + .20 * fbm(s.P * [1, .35, 1], 30, 4))[..., None], .8), np.clip(light + .10 * (fbm(s.P, 40, 9) - .5), .2, .9), .6, .75)
gown('wine', satin('#5e0f22', .40)); gown('emerald', satin('#0f4a3c', .40))
def pinstripe(s): c = s.base('#26282e') * (.9 + .2 * noise(np.stack([s.u * 700, s.v * 50, s.side * 2.], -1), 1, 17))[..., None]; c = mix(c, L_('#8c919b'), ~s.band * step(.0006, .0003, np.abs((s.u / .021) % 1 - .5) * .021) * .55); slit = ~s.band * (np.abs(np.abs(s.a) - math.pi) * .2 < .0011) * (s.t > .72); return s.done(hemstitch(s, mix(c, c * .1, slit)), .88, .7)
D2()(pinstripe)
def blouse(col, dots=None):
    def f(s):
        c = s.base(col)
        if dots: X, Y, K, d = cells(s, .030, 17, 1.); c = mix(c, L_(dots), step(.12, .09, d))
        c = placket(s, c, None, button='#f3efe6') if s.g != 'sleeve' else c; return s.done(c, .80, .6, .8)
    return f
two('ivory', 'vest', 'sleeve', blouse('#f1ece1')); two('linen', 'vest', 'sleeve', blouse('#ece3cf'))
def jeanskirt(col, fade, buttons=False):
    def f(s):
        slub = (noise(np.stack([s.u * 900, s.v * 14, s.side * 3.], -1), 1, 5) - .5) * .5 + (noise(np.stack([s.u * 60, s.v * 420, s.side * 3.], -1), 1, 6) - .5) * .28; worn = (np.exp(-((np.abs(s.a) - .55) / .42) ** 2) * .8 + np.exp(-((np.abs(s.a) - 2.45) / .4) ** 2) * .55) * step(.05, .35, s.t) * (1 - .55 * step(.6, 1, s.t)) + .30 * step(.975, .99, s.t); c = mix(s.base(col), L_(fade), np.clip(worn * (.6 + .7 * fbm(s.P, 18, 8)), 0, 1) * ~s.band) * (1 + .55 * slub)[..., None]; st = L_('#b97a35'); dash = lambda t: (t / .0048) % 1 < .68; x = s.a * .165
        for w in (.006, .0105): c = mix(c, st, ~s.band * (np.abs(np.abs(x) - w) < .0007) * dash(s.v) * .85 * (not buttons)); c = mix(c, st, ~s.band * (np.abs(s.edge - w) < .0007) * dash(s.v) * .7)
        for sd in (1, -1):   # curved pockets in front, square ones behind
            px, py = sd * x - .088, s.deep - .012; d = np.hypot(px / 1.0, py / 1.15) - .060; m = ~s.band * (px < .075) * (px > -.09) * (np.abs(s.a) < 1.45) * (py > -.012); c = mix(c, c * .45, m * step(.0016, .0003, np.abs(d))); c = mix(c, st, m * ((np.abs(d - .005) < .0007) | (np.abs(d - .0095) < .0007)) * dash(np.arctan2(py, px) * .06) * .85)
            bx, by = np.abs((math.pi - np.abs(s.a)) * .165 - .075), s.deep - .115; m = ~s.band * (np.abs(s.a) > 1.6) * (s.a * sd > 0); d = np.maximum(bx - .055, np.maximum(-by - .065, by - .060 + bx * .30)); c = mix(c, c * .5, m * step(.0018, .0004, np.abs(d))); c = mix(c, st, m * ((np.abs(d + .004) < .0007) | (np.abs(d + .0085) < .0007)) * dash(s.u + s.v) * .85)
        if buttons: k = ~s.band * (np.abs(x) < .021); c = mix(c, c * .5, ~s.band * step(.0014, .0004, np.abs(np.abs(x) - .021))); c = mix(c, st, ~s.band * (np.abs(np.abs(x) - .0175) < .0007) * dash(s.v) * .85); by = (np.round((s.deep - .03) / .062)) * .062 + .03; d = np.hypot(x, s.deep - by); c = mix(c, L_('#b98a4c') * (.7 + .5 * step(-.006, .006, by - s.deep))[..., None], ~s.band * step(.0085, .0072, d)); c = mix(c, L_('#6a4a22'), ~s.band * (np.abs(d - .0050) < .0006))
        for w in (.0045,): c = mix(c, st, s.band * (np.abs(np.minimum(s.f, 1 - s.f) * s.high - w) < .0007) * dash(s.u) * .85)
        loops = np.abs((np.abs(s.a) - .75 + .7) % 1.4 - .7) * .15; c = mix(c, c * .8, s.band * (loops < .006)); c = mix(c, c * .5, s.band * (np.abs(loops - .006) < .0007)); d = np.hypot(x, (s.f - .5) * s.high); c = mix(c, L_('#b98a4c'), s.band * step(.0085, .0072, d)); c = mix(c, st, ~s.band * (np.abs(s.long * (1 - s.t) - .016) < .0007) * dash(s.u) * .85); return s.done(c * (1 - .25 * ~s.band * np.exp(-s.deep / .005))[..., None], .9, .7)
    return f
DESIGNS['jeanskirt'] = ('skirt', jeanskirt('#2f4c72', '#93adc9')); 
@D2()
def chestnut(s):
    c = corduroy(s, '#6a3a1e'); x = s.a * .165; k = ~s.band * step(.0014, .0004, np.abs(np.abs(x) - .021)); c = mix(c, c * .45, k); by = np.round((s.deep - .035) / .070) * .070 + .035; d = np.hypot(x, s.deep - by); c = mix(c, L_('#d8b98a'), ~s.band * step(.0100, .0088, d)); c = mix(c, L_('#5a3a1c'), ~s.band * step(.0010, .0005, np.hypot(np.abs(x) - .002, np.abs(s.deep - by) - .002)))
    for sd in (1, -1): X, Y = np.abs(sd * s.a * .165 - .125) - .060, s.deep - .135; d = np.maximum(X, np.maximum(-Y - .0, Y - .110)); c = mix(c, c * .5, ~s.band * (np.abs(s.a) < 1.5) * step(.0018, .0004, np.abs(d))); c = mix(c, c * .6, ~s.band * (np.abs(s.a) < 1.5) * (np.abs(Y - .026) < .0010) * (X < 0))
    return s.done(hemstitch(s, c), .95, .7)
def sunny(s): return s.done(hemstitch(s, flowers(s, flowers(s, s.base('#f2c32e'), .034, 61, ('#fbf3dc', '#fff8e6'), '#e8952a', None, .5, .30), .082, 7, ('#fdf6df', '#fff3cf', '#f9e9b8'), '#6b3d17', '#7d9a3c', .72, .42, 11)), .92, .6)
gown('sunny', sunny)
def polka(s):
    q = .040; i = np.floor(s.v / q * 1.155).astype(int); X = (s.u / q + .5 * (i % 2)) % 1 - .5; Y = (s.v / q * 1.155) % 1 - .5; c = mix(s.base('#b3121f'), L_('#f6f1e6'), step(.0082, .0072, np.hypot(X * q, Y * q / 1.155))); return s.done(band(s, hemstitch(s, c), '#f3eee3', '#d9b45a'), .90, .6)
gown('polka', polka)
def gingham(s): 
    q = .024; a, b_ = (s.u / q) % 1 < .5, (s.v / q) % 1 < .5; k = (a * 1. + b_ * 1.) / 2; tw = .5 + .5 * np.sin((s.u + s.v) * 2 * math.pi / .0016); c = mix(s.base('#f5f2ea'), L_('#3f73b5'), k * (.92 + .08 * tw)); return s.done(band(s, hemstitch(s, c), '#f5f2ea') if on_skirt(s) and s.high > .02 else hemstitch(s, c), .93, .6)
gown('gingham', gingham)
def sage(s): return s.done(hemstitch(s, flowers(s, flowers(s, s.base('#a9bda0'), .036, 71, ('#f5efe2', '#f0dcc6'), '#d99a4e', None, .5, .28), .070, 23, ('#f3d9d2', '#e8b1a6', '#fbf4e8'), '#c98a3c', '#5f7f5a', .62, .36, 5)), .93, .6)
gown('sage', sage)
DESIGNS['lilac'] = ('skirt', lambda s: s.done(hemstitch(s, s.base('#a58fd0') * (.93 + .14 * noise(np.stack([s.u * 500, s.v * 60, s.side * 2.], -1), 1, 15))[..., None]), .92, .7))
def tennis(s):
    c = s.base('#f4f2ec')
    for d0, w in ((.014, .005), (.024, .005)): d = s.long * (1 - s.t) if on_skirt(s) else 9 + 0 * s.u; c = mix(c, L_('#1c2f57'), (~s.band if on_skirt(s) else 0) * (np.abs(d - d0 - w / 2) < w / 2))
    return s.done(c if on_skirt(s) else placket(s, c, None, button='#f4f2ec', y=(1.40, 1.56)), .92, .7, .8)
DESIGNS['tennis'] = ('skirt', tennis)
@D('vest')
def polo(s): c = s.base('#f4f2ec'); x, y = np.abs(s.P[..., 0]), s.P[..., 1]; c = mix(c, L_('#1c2f57'), s.torso * step(.0045, .0040, np.abs(y - 1.30)) + s.torso * step(.0045, .0040, np.abs(y - 1.315))); m = s.torso * (s.P[..., 2] > 0) * (y > 1.40); c = mix(c, c * .6, m * step(.0014, .0004, np.abs(x - .015))); c = mix(c, L_('#1c2f57'), m * step(.0055, .0045, np.hypot(x, (y - 1.42) % .045 - .0225))); return s.done(c, .92, .6, .8)
def folk(s):
    c = s.base('#8f3f22')
    if on_skirt(s): 
        k = sum((s.t > t).astype(int) for t in s.tiers); C = np.stack([L_(h) for h in ('#8f3f22', '#1f3b4d', '#a8641f', '#5a2030')]); c = C[np.clip(k, 0, 3)]
    c = flowers(s, c, .046, 83, ('#f0d9a8', '#e59a5a', '#f6ead0'), '#7a1f1a', '#c9a24a', .62, .34, 6); return s.done(hemstitch(s, c), .94, .6)
DESIGNS['folk'] = ('skirt', folk)
def biker(s):
    c, r = leather(s, '#131214', .38); x, y = s.P[..., 0], s.P[..., 1]
    if s.g != 'sleeve':
        c, r = zipper(s, c, r, '#b9bcc2'); m = s.torso & (s.P[..., 2] > 0)
        for sd in (1, -1): d = np.abs((x - sd * .060) * .55 - (y - 1.24) * sd * -.8) * 1.0; L = m * (np.abs(x - sd * .085) < .050); c = mix(c, L_('#b9bcc2'), L * (np.abs(y - 1.235 - (np.abs(x) - .085) * .55) < .0028) * ((x / .0034) % 1 < .55)); c = mix(c, c * .35, L * step(.0075, .0060, np.abs(y - 1.235 - (np.abs(x) - .085) * .55)) * (np.abs(y - 1.235 - (np.abs(x) - .085) * .55) > .0028))
        yoke = np.abs(y - x * x * .5 - 1.452); c = mix(c, c * .4, s.torso * step(.0018, .0005, yoke)); c = mix(c, L_('#b9bcc2'), s.torso * (s.P[..., 2] < 0) * 0)
    else: cu = s.arm * step(1.80, 1.803, s.t); c = mix(c, c * .4, s.arm * step(.008, .003, np.abs(s.t - 1.80))); c = mix(c, L_('#b9bcc2'), cu * (np.abs(s.a - 2.6) * .05 < .0028) * ((s.v / .0034) % 1 < .55))
    return s.done(c, r, .7)
two('biker', 'vest', 'sleeve', biker)
def arcade(s):
    c = s.base('#157f86') if s.g != 'sleeve' else s.base('#e8e2d4'); r = np.full(s.on.shape, .42)
    if s.g != 'sleeve': c = lettering(s, c, '88', (0, 1.36), .15, '#f4c640', '#0d2b3a', .5, False); c, r = zipper(s, c, r, '#d9b45a', '#0d2b3a')
    else: c = side_stripe(s, c, ['#e2447a', '#157f86'], .012, .006, False); c = mix(c, L_('#e2447a'), s.arm * step(1.86, 1.88, s.t)); c = mix(c, L_('#157f86'), s.arm * (np.abs((s.v / .012) % 1 - .5) < .22) * step(1.86, 1.88, s.t))
    return s.done(c, r, .6)
two('arcade', 'vest', 'sleeve', arcade)
def retro(s):
    c = s.base('#5a3a22'); q = .150; t = (s.v / q) % 1
    for a, w, h in ((.10, .22, '#e8d5a8'), (.36, .10, '#d9822b'), (.50, .20, '#2f6a63'), (.74, .10, '#d9822b')): c = mix(c, L_(h), step(a, a + .012, t) * (1 - step(a + w - .012, a + w, t)))
    return s.done(c * (.9 + .14 * np.cos(s.u * 2 * math.pi / .0042))[..., None], .95, .7)
two('retro', 'vest', 'sleeve', retro)
def wizard(s):
    c = mix(s.base('#1a1440'), L_('#3a1f78'), step(.40, .66, fbm(s.P, 5, 41))); X, Y, K, d = cells(s, .080, 57, .62); k5 = .30 * (.62 + .38 * np.cos(5 * (np.arctan2(Y, X)))) - np.hypot(X, Y); moon = np.minimum(.30 - np.hypot(X, Y), np.hypot(X - .13, Y - .06) - .25); e = s.px / .080 * 1.5; c = mix(c, L_('#f3cf5e'), step(-e, e, np.where(K > .35, k5, moon)) * (d < .42)); X, Y, K, d = cells(s, .016, 58, .5); c = mix(c, L_('#cdbdf2'), step(.09, .05, d) * .8); gold = np.zeros(s.on.shape)
    if on_skirt(s): D_ = s.long * (1 - s.t); gold = ~s.band * ((np.abs(D_ - .030) < .006) | (np.abs(D_ - .046) < .002)); gold = gold | s.band
    else: gold = s.arm * step(1.92, 1.93, s.t)
    return s.done(mix(c, L_('#d3a53c'), gold * 1.), .82, .75)
DESIGNS['wizard'] = ('hoodie', wizard); DESIGNS['wizard-skirt'] = ('skirt', wizard)
GHOST = ['....aaaaa....', '..aaaaaaaaa..', '.aaaaaaaaaaa.', '.aabbaaabbaa.', '.abbbbabbbba.', '.abbccabbcca.', '.aabbaaabbaa.', '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', '.aaaaaaaaaaa.', '.aa.aaa.aaa..', '.a...a...a...']
@D('vest')
def ghost(s): c = s.base('#23252b'); return s.done(sprite(s, c, GHOST, ['#57d8c9', '#f6f6f2', '#1a2a6b'], (0, 1.375), .0130), .93, .6, .75)
@D('vest')
def moonphase(s):
    c = s.base('#f3efe6'); x, y = s.P[..., 0], s.P[..., 1]; m = s.torso * (s.P[..., 2] > 0)
    for i in range(-2, 3): X, Y = x - i * .044, y - 1.385 + abs(i) * .006; r = .0165 - abs(i) * .0015; k = np.hypot(X, Y) - r; cut_ = np.hypot(X - (i * .0095), Y) - r; c = mix(c, L_('#1f2740'), m * step(.0005, -.0005, k if i == 0 else np.maximum(k, -cut_)))
    return s.done(c, .93, .55, .75)
@D('tee')
def surf(s):
    c = tiedye(s, ['#f6e7c8', '#f2a65a', '#e8686a', '#3fa7a3'], (0, 1.12)); return s.done(c, .94, .65)
@D('tee')
def hoops(s): c = s.base('#14264a'); x = np.abs(s.P[..., 0]); c = mix(c, L_('#e8b23a'), s.torso * step(.004, .0035, np.abs(x + .10 * (s.P[..., 1] - 1.25) - .128)) + s.torso * step(.0025, .002, np.abs(x + .10 * (s.P[..., 1] - 1.25) - .140))); c = lettering(s, c, '44', (0, 1.335), .140, '#f3efe4', '#e8b23a', .5); c = lettering(s, c, '44', (0, 1.335), .170, '#f3efe4', '#e8b23a', .5, False); return s.done(c, .80, .7)
@D('vest')
def boat(s): c = stripes(s, s.base('#f4f0e6'), '#d04a3c', .034, .45); return s.done(c, .93, .6, .8)
@D('slim')
def hoopshorts(s): c = s.base('#14264a'); c = side_stripe(s, c, ['#e8b23a', '#f3efe4', '#e8b23a'], .012, .003); return s.done(c, .72, .55)
@D('cargo')
def sandcargo(s): return s.done(s.base('#a58d62'), .94, 1.1)
@D('slim')
def bone(s): return s.done(s.base('#d8ceb8') * (1 + .25 * (noise(np.stack([s.u * 700, s.v * 30, s.side * 2.], -1), 1, 15) - .5))[..., None], .92, .9)
# ---- school uniforms and short skirts
def plainpleat(col, line=None):
    def f(s): c = s.base(col) * (.92 + .16 * noise(np.stack([s.u * 600, s.v * 60, s.side * 2.], -1), 1, 15))[..., None]; c = mix(c, L_(line), ~s.band * (np.abs(s.long * (1 - s.t) - .020) < .0030)) if line else c; return s.done(hemstitch(s, c), .92, .7)
    return f
DESIGNS['blackpleat'] = ('skirt', plainpleat('#1b1b1f')); DESIGNS['navypleat'] = ('skirt', plainpleat('#1b2545')); DESIGNS['milkpleat'] = ('skirt', plainpleat('#efb6c4', '#fbf4ee'))
DESIGNS['academyplaid'] = ('skirt', tartan('#4a4f63', [(.16, .20, '#1f2740', .9), (.44, .20, '#1f2740', .9), (.30, .030, '#e6ddca', .75), (.76, .05, '#8e1b2c', .9), (.84, .018, '#e6ddca', .7)], .105))
def houndsmini(s): q = .030; a, b_ = (s.u / q) % 1 < .5, (s.v / q) % 1 < .5; c = mix(s.base('#141417'), L_('#ece8df'), ((a & b_) | ((a ^ b_) & ((((s.u + s.v) / (q / 2)) % 1) < .5))) * 1.); return s.done(band(s, hemstitch(s, c), '#141417', '#b9bcc2'), .93, .7)
DESIGNS['houndsmini'] = ('skirt', houndsmini)
def zipmini(s):
    c, r = leather(s, '#17161a', .42) if False else (s.base('#17171b') * (.9 + .2 * fbm(s.P, 60, 3))[..., None], np.full(s.on.shape, .62)); x = s.a * .165; k = ~s.band * (np.abs(x) < .0085); c = mix(c, c * .5, ~s.band * step(.0014, .0004, np.abs(np.abs(x) - .0085))); teeth = np.abs(x) < .0026; c = mix(c, L_('#b9bcc2'), ~s.band * teeth * ((s.deep / .0036) % 1 < .6)); r = np.where(~s.band & teeth, .35, r)
    for sd in (1, -1): X, Y = sd * x - .078, s.deep - .055 + (sd * x - .078) * .45; m = ~s.band * (np.abs(X) < .034) * (np.abs(s.a) < 1.4); c = mix(c, L_('#b9bcc2'), m * (np.abs(Y) < .0022) * ((X / .0036) % 1 < .6)); c = mix(c, c * .4, m * (np.abs(Y) > .0022) * step(.0052, .0040, np.abs(Y)))
    return s.done(hemstitch(s, c), r, .7)
DESIGNS['zipmini'] = ('skirt', zipmini); DESIGNS['redmini'] = ('skirt', jeanskirt('#1f2a3d', '#6d86a6', True))
def sailorcloth(s):
    c = s.base('#f5f4f0')
    if s.g == 'sleeve': cu = s.arm * step(1.80, 1.803, s.t); c = mix(c, L_('#1b2545'), cu); [None for _ in ()]; d = s.arm * ((np.abs(s.t - 1.835) < .0085) | (np.abs(s.t - 1.875) < .0085)); c = mix(c, L_('#f5f4f0'), d * cu)
    else: x, y = s.P[..., 0], s.P[..., 1]; X, Y = np.abs(x - .070) - .030, np.abs(y - 1.345) - .034; e = np.maximum(X, Y); m = s.torso * (s.P[..., 2] > 0); c = mix(c, c * .72, m * step(.0010, .0003, np.abs(e))); c = mix(c, c * .80, m * step(.0010, .0003, np.abs(y - 1.366)) * (X < 0))
    return s.done(c, .84, .6, .8)
two('sailor', 'vest', 'sleeve', sailorcloth)
@D('vest')
def academy(s):
    """A knitted vest over a white blouse."""
    x, y = np.abs(s.P[..., 0]), s.P[..., 1]; front = s.torso * (s.P[..., 2] > 0); rib = .82 + .22 * (.5 + .5 * np.cos(s.u * 2 * math.pi / .0062)); knitted = s.base('#1f2740') * rib[..., None]; v = (y - 1.255) * .42 - x; k = front * step(-.0004, .0004, v) if True else 0; c = knitted; trim = front * (v > -.030) * (y > 1.235); d = -v
    for a, h in ((.0060, '#8e1b2c'), (.0130, '#e6ddca')): c = mix(c, L_(h) * rib[..., None], trim * (np.abs(d - a) < .0022))
    white = L_('#f4f1ea') * np.ones(s.on.shape + (3,)); c = mix(c, c * .45, front * step(.0022, .0002, np.abs(v))); c = mix(c, white, k); c = mix(c, white * .72, k * (x < .0006)); by = (y - 1.29) % .055 - .0275; c = mix(c, L_('#d8d2c4'), k * step(.0052, .0044, np.hypot(x, by)))
    arm = s.arm * step(.10, .115, s.t); c = mix(c, white, arm); c = mix(c, L_('#8e1b2c') * rib[..., None], s.arm * (np.abs(s.t - .075) < .010)); return s.done(c, .94, .55, .8)
@D('vest')
def berry(s):
    """Strawberries on cream."""
    c = s.base('#f8efe6'); X, Y, K, d = cells(s, .058, 91, .75); r = 9 * (d > .45) + np.hypot(X * (1.25 + .9 * np.maximum(0, -Y)), Y + .02); c = mix(c, L_('#d8344a'), step(.20, .185, r)); c = mix(c, L_('#f7d98a'), (r < .165) * step(.020, .012, np.hypot((X * 14 + np.floor(Y * 14) * .5) % 1 - .5, (Y * 14) % 1 - .5) * .09)); leaf = step(.10, .085, 9 * (d > .45) + np.hypot(X * .8, (Y - .155) * 2.0)); c = mix(c, L_('#4f8a45'), leaf); return s.done(c, .93, .55, .75)
@D('vest')
def cola(s): c = s.base('#a5121f'); x = s.P[..., 0]; c = lettering(s, c, '95', (0, 1.35), .085, '#f6efe2', None, .55); return s.done(c, .93, .55, .75)
@D('vest')
def monostripe(s): c = stripes(s, s.base('#17171b'), '#ece8df', .026, .5); return s.done(c, .93, .6, .8)
@D('vest')
def oxford(s):
    """A light blue button-down of oxford cloth."""
    c = s.base('#cbd8e8') * (.95 + .10 * noise(np.stack([s.u * 1500, s.v * 1500, s.side * 2.], -1), 1, 41))[..., None] * (.96 + .08 * fbm(s.P, 9, 3))[..., None]; x, y = s.P[..., 0], s.P[..., 1]; front = s.torso * (s.P[..., 2] > 0); back = s.torso * (s.P[..., 2] < 0); seam = lambda c, m, d: mix(mix(c, c * .70, m * step(.0010, .0003, np.abs(d))), c * .84, m * step(.0011, .0004, np.abs(np.abs(d) - .0022)))
    c = seam(c, front, np.abs(x) - .0150); by = (y - .99) % .078 - .039; r = np.hypot(x, by); c = mix(c, c * .62, front * step(.0068, .0054, r)); c = mix(c, L_('#f3f1ea'), front * step(.0054, .0048, r)); c = mix(c, L_('#8f97a5'), front * step(.0011, .0007, np.hypot(np.abs(x) - .0013, np.abs(by) - .0013))); c = seam(c, back, y - 1.395); c = seam(c, back * (y < 1.395), np.abs(x) - .016 * (1 - np.clip((1.395 - y) / .12, 0, 1)) - .0005) if False else c; c = seam(c, s.arm, s.t - .045); return s.done(c, .92, .75, .8)
