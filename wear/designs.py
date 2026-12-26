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
