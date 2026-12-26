// The outfits of the four people -> wear/outfits.json. wear: garment -> [cloth, how it is cut]. own: what of their own clothes stays, and how it is dyed. extra: collar, socks.
import fs from 'node:fs';
const shirt = (c, arms = c + '-arms', o = {}) => ({ vest: [c, { drop: .075, ...o }], sleeve: [arms, { set: 1 }] }), layer = (c, arms) => ({ vest: [c, { drop: .065 }], sleeve: [arms, {}] });
// a dress: the same cloth above and below, sewn together with a narrow band. arms: false for short sleeves over bare arms
const dress = (c, skirt, { arms = true, drop = .075 } = {}) => ({ vest: [c, { drop }], ...(arms ? { sleeve: [c + '-arms', { set: 1 }] } : { arms: ['skin', {}] }), skirt: [c + '-skirt', { band: .010, proud: .0016, ...skirt }] });
const crew = (a, b, top = 1.62) => ({ top, cols: [a, b], bars: [[1.2, 1.9], [2.6, 3.3]] }), high = (a, b = a, top = 1.13) => ({ top, cols: [a, b], bars: [[1.4, 2.3], [3.1, 4.0]] }), bare = (socks) => ({ legs: ['skin', socks ? { socks } : {}] }), tights = (c, thin = .06) => ({ legs: [c, { tights: c, thin, under: c }] }), shoes = (kind, col, o = {}) => ({ shoes: [col, { kind, col, ...o }] });
const O = {
  jade: {
    desert: { name: 'Desert Ops', own: 'desert' }, arctic: { name: 'Arctic Ops', own: 'arctic' },
    street: { name: 'Moonlight', wear: { hoodie: ['candy', {}], slim: ['coalpants', {}], sneak: ['blush', {}] }, socks: ['#f2eff0', '#e36a9b'] },
    racer: { name: 'Flame Racer', wear: { ...shirt('flame'), slim: ['flamepants', {}], boots: ['blackboot', {}] }, collar: ['stand', '#0f0f11', .45] },
    weekend: { name: 'Seaside', wear: { ...shirt('breton'), slim: ['blue', {}], sneak: ['cherry', {}] }, socks: ['#f4f1ea', '#b01c26'] },
    trail: { name: 'Trailhead', wear: { hoodie: ['trail', {}], cargo: ['stone', {}], boots: ['tanboot', {}] } },
    starry: { name: 'Night Sky', wear: { ...shirt('starry'), slim: ['hide', {}], dshoe: ['silver', {}] }, socks: ['#1a1b2c', '#1a1b2c'] },
    plaid: { name: 'Plaid Pleats', wear: { ...shirt('inkknit'), skirt: ['redplaid', { kind: 'pleat', hem: .385, n: 30 }], ...tights('#131316'), boots: ['blackboot', {}] } },
    rose: { name: 'Midnight Rose', wear: { ...dress('rose', { kind: 'drape', full: .95, hem: .30 }), ...tights('#131216', .09), ...shoes('mary', '#141317') } },
    denim: { name: 'Denim Days', wear: { vest: ['moonphase', { drop: .075 }], arms: ['skin', {}], skirt: ['jeanskirt', { kind: 'aline', hem: .385, flare: .02 }], ...bare(crew('#f3f1ea', '#1f2740')), sneak: ['cherry', {}] } },
    wine: { name: 'Evening Wine', wear: { ...dress('wine', { kind: 'drape', full: .62, hem: .075, bend: 8e-5 }), ...tights('#17120f', .12), ...shoes('ballet', '#8c6a2f', { rough: .30 }) } },
    office: { name: 'City Lights', wear: { ...shirt('ivory'), skirt: ['pinstripe', { kind: 'pencil', hem: .300 }], ...tights('#1b1a1d', .42), ...shoes('ballet', '#121114') }, collar: ['shirt', 'ivory'] },
    snow: { name: 'Snow Day', wear: { ...dress('snow', { kind: 'aline', hem: .395, flare: .015, wave: .004, thick: .0035 }), ...tights('#6a5a4c'), ...shoes('tall', '#4a2b17', { sole: '#20140c', rough: .45 }) }, collar: ['stand', '#e6ddcc', .62] },
    court: { name: 'Match Point', wear: { vest: ['polo', { drop: .075 }], arms: ['skin', {}], skirt: ['tennis', { kind: 'pleat', hem: .425, n: 26, deep: .016 }], ...bare(crew('#f6f5f0', '#1c2f57')), sneak: ['court', {}] }, collar: ['shirt', '#f4f2ec'] },
    sailor: { name: 'Sailor Uniform', wear: { ...shirt('sailor'), skirt: ['navypleat', { kind: 'pleat', hem: .350, n: 24, deep: .017 }], ...bare(high('#1b2140', '#1b2140', 1.15)), ...shoes('loafer', '#4a2414', { sole: '#1b110b', rough: .30 }) }, collar: ['sailor', '#1b2545', '#f5f4f0'], tie: ['scarf', '#c2182b'] },
    bell: { name: 'After Class', wear: { vest: ['oxford', { drop: .075 }], arms: ['skin', {}], skirt: ['blackpleat', { kind: 'pleat', hem: .385, n: 22, deep: .018 }], ...bare(high('#151518', '#151518', 1.13)), ...shoes('loafer', '#121114', { sole: '#0a090a', rough: .34 }) }, collar: ['shirt', '#cbd8e8'], tie: ['necktie', '#1c1f3d', '#8f2c40', '#e4dfda', '#c9a35a'], rolled: '#cbd8e8', tied: '#a6a8ab', bag: '#1c2442' },
    mini: { name: 'After Dark', wear: { ...shirt('inkknit'), skirt: ['zipmini', { kind: 'aline', hem: .415, flare: .012 }], ...tights('#131316', .03), boots: ['blackboot', {}] }, collar: ['stand', '#1a1a1e', .62] },
    check: { name: 'Check Mini', wear: { vest: ['cola', { drop: .075 }], arms: ['skin', {}], skirt: ['houndsmini', { kind: 'pleat', hem: .415, n: 22, band: .034 }], ...bare(high('#17171b', '#17171b', 1.12)), boots: ['blackboot', {}] } },
  },
  d: {
    classic: { name: 'Classic', wear: { tee: ['white', {}], slim: ['blue', {}], sneak: ['court', {}] }, socks: ['#f3f2ee', '#f3f2ee'], bare: true },
    varsity: { name: 'Varsity', wear: { hoodie: ['varsity', {}], jeans: ['raw', {}], sneak: ['court', {}] } },
    lumber: { name: 'Lumberjack', wear: { ...shirt('lumber'), slim: ['indigo', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'lumber'] },
    aloha: { name: 'Aloha', wear: { tee: ['aloha', { drop: .08 }], slim: ['khaki', {}], dshoe: ['sandshoe', {}] }, collar: ['shirt', 'aloha'], socks: ['#e9dfc8', '#e9dfc8'], bare: true },
    bolt: { name: 'Bolt Racer', wear: { ...shirt('bolt'), slim: ['boltpants', {}], boots: ['blackboot', {}] }, collar: ['stand', '#12418f', .45] },
    woodland: { name: 'Woodland', wear: { hoodie: ['coal', {}], cargo: ['woodland', {}], boots: ['blackboot', {}] } },
    gym: { name: 'Gym Day', wear: { tee: ['gym', {}], slim: ['track', {}], dshoe: ['volt', {}] }, socks: ['#f3f2ee', '#c6ee3a'], bare: true },
    kilt: { name: 'Highland', wear: { ...shirt('oat'), skirt: ['highland', { kind: 'kilt', hem: .305, n: 34, band: .045 }], ...bare(high('#e9e0cb', '#1d4a34', 1.16)), boots: ['brownboot', {}] } },
    hoops: { name: 'Court King', wear: { tee: ['hoops', {}], slim: ['hoopshorts', { cut: .93, wide_at: .022 }], ...bare(crew('#f4f3ee', '#e8b23a', 1.55)), dshoe: ['chunkwhite', {}] }, bare: true },
    beach: { name: 'Beach Day', wear: { tee: ['surf', { drop: .08 }], cargo: ['sandcargo', { cut: .86, wide_at: .008 }], ...bare(crew('#efe7d4', '#efe7d4', 1.78)), dshoe: ['sandshoe', {}] }, bare: true },
    biker: { name: 'Road Captain', wear: { ...shirt('biker'), slim: ['indigo', {}], boots: ['blackboot', {}] }, collar: ['shirt', '#141315', .42] },
    fjord: { name: 'Fisherman', wear: { ...shirt('fjord'), slim: ['bone', {}], boots: ['tanboot', {}] }, collar: ['stand', '#1b2a42', .55] },
  },
  pixels: {
    monster: { name: 'High Score', wear: { hoodie: ['monster', {}], jeans: ['black', {}], sneak: ['neon', {}] } },
    camo: { name: 'Pixel Camo', wear: { hoodie: ['pixelcamo', {}], cargo: ['shade', {}], boots: ['tanboot', {}] } },
    heart: { name: 'Extra Life', wear: { ...layer('pixheart', 'bars'), slim: ['coalpants', {}], sneak: ['cherry', {}] }, socks: ['#17181c', '#e9e5dc'] },
    moss: { name: 'Moss Flannel', wear: { ...shirt('moss'), slim: ['indigo', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'moss'] },
    seventies: { name: 'Seventies', wear: { hoodie: ['seventies', {}], slim: ['cord', {}], sneak: ['suede', {}] }, socks: ['#d9822b', '#6a3a1c'] },
    glitch: { name: 'Night Shift', wear: { vest: ['glitch', {}], sleeve: ['ink', {}], slim: ['coalpants', {}], sneak: ['midnight', {}] }, socks: ['#101113', '#39d47b'] },
    denim: { name: 'Double Denim', wear: { ...shirt('chambray'), slim: ['indigo', {}], sneak: ['suede', {}] }, collar: ['shirt', 'chambray'], socks: ['#efe4c8', '#efe4c8'] },
    summer: { name: 'Summer LAN', wear: { vest: ['ghost', { drop: .065 }], arms: ['skin', {}], cargo: ['shade', { cut: .88, wide_at: .010 }], ...bare(high('#f2f0ea', '#e2447a', 1.22)), sneak: ['neon', {}] } },
    kilt: { name: 'Night Kilt', wear: { vest: ['glitch', {}], sleeve: ['ink', {}], skirt: ['nightkilt', { kind: 'kilt', hem: .325, n: 30, band: .045 }], ...bare(high('#17181c', '#39d47b', 1.20)), boots: ['blackboot', {}] } },
    wizard: { name: 'Pixel Wizard', wear: { hoodie: ['wizard', {}], skirt: ['wizard-skirt', { kind: 'drape', full: .42, hem: .055, bend: 2.5e-4 }], ...tights('#17142c'), boots: ['brownboot', {}] } },
    arcade: { name: 'Arcade Jacket', wear: { ...shirt('arcade'), slim: ['coalpants', {}], sneak: ['neon', {}] }, collar: ['stand', '#e2447a', .42] },
    retro: { name: 'Retro Stripe', wear: { ...shirt('retro'), slim: ['bone', {}], sneak: ['suede', {}] }, collar: ['shirt', '#e8d5a8'], socks: ['#e8d5a8', '#d9822b'] },
  },
  robin: {
    cherry: { name: 'Cherry Zip', own: 'cherry' }, varsity: { name: 'Team Robin', wear: { hoodie: ['varsityr', {}], jeans: ['washed', {}], sneak: ['navyshoe', {}] } },
    meadow: { name: 'Meadow', wear: { ...shirt('meadow'), slim: ['sky', {}], sneak: ['blush', {}] }, socks: ['#f6f3ec', '#e79bb2'] },
    breton: { name: 'Harbor', wear: { ...shirt('breton'), slim: ['cream', {}], sneak: ['navyshoe', {}] }, socks: ['#f4f1ea', '#1c2b4d'] },
    autumn: { name: 'Autumn', wear: { ...shirt('rust'), slim: ['forest', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'rust'] },
    swirl: { name: 'Lavender Swirl', wear: { hoodie: ['swirl', {}], jeans: ['fog', {}], sneak: ['court', {}] } },
    denim: { name: 'Blue Note', wear: { ...shirt('chambray'), slim: ['coalpants', {}], boots: ['tanboot', {}] }, collar: ['shirt', 'chambray'] },
    sunny: { name: 'Sunflower', wear: { ...dress('sunny', { kind: 'drape', full: 1.0, hem: .325 }, { arms: false }), ...bare(), ...shoes('mary', '#efe9dc', { sole: '#b98a55', rough: .42 }) } },
    polka: { name: 'Polka Swing', wear: { ...dress('polka', { kind: 'drape', full: 1.35, hem: .300, band: .036, proud: .0032 }, { arms: false }), ...bare(), ...shoes('mary', '#a3101c') }, collar: ['shirt', '#f3eee3'] },
    lilac: { name: 'Lavender Pleats', wear: { ...shirt('lilacknit'), skirt: ['lilac', { kind: 'pleat', hem: .395, n: 28 }], ...bare(high('#f5f2ee', '#a98fd0')), ...shoes('mary', '#1d1a22') } },
    boho: { name: 'Wildflower', wear: { ...shirt('linen'), skirt: ['folk', { kind: 'drape', full: .16, gather: 1.15, tiers: [[.30, 1.28], [.64, 1.26]], hem: .085, bend: 1e-4 }], ...bare(), ...shoes('chelsea', '#6a3f22', { sole: '#24160d', rough: .5 }) } },
    chestnut: { name: 'Chestnut', wear: { ...shirt('mustard'), skirt: ['chestnut', { kind: 'aline', hem: .375, flare: .025 }], ...tights('#33241c'), ...shoes('chelsea', '#3a2214', { sole: '#17100a', rough: .5 }) }, collar: ['stand', '#b87f1a', .62] },
    picnic: { name: 'Picnic', wear: { ...dress('gingham', { kind: 'drape', full: .85, hem: .335, band: .030, proud: .003 }, { arms: false }), ...bare(crew('#f6f3ec', '#f6f3ec', 1.80)), sneak: ['court', {}] }, collar: ['shirt', '#f5f2ea'] },
    garden: { name: 'Garden Party', wear: { ...dress('sage', { kind: 'drape', full: .70, hem: .185 }), ...bare(), ...shoes('ballet', '#c9a27c', { sole: '#6b4a30', rough: .5 }) } },
    boardwalk: { name: 'Boardwalk', wear: { vest: ['boat', { drop: .065 }], arms: ['skin', {}], slim: ['sky', { cut: .56, wide_at: .010 }], ...bare(crew('#f4f1ea', '#d04a3c', 1.80)), sneak: ['cherry', {}] } },
    academy: { name: 'Sakura Academy', wear: { vest: ['academy', { drop: .075 }], sleeve: ['ivory-arms', { set: 1 }], skirt: ['academyplaid', { kind: 'pleat', hem: .350, n: 26 }], ...bare(high('#f4f1ea', '#f4f1ea', 1.14)), ...shoes('loafer', '#2a1510', { sole: '#120b08', rough: .28 }) }, collar: ['shirt', '#f4f1ea'], tie: ['bow', '#a3182c'] },
    bell: { name: 'Last Bell', wear: { vest: ['oxford', { drop: .075 }], arms: ['skin', {}], skirt: ['blackpleat', { kind: 'pleat', hem: .385, n: 22, deep: .018 }], ...bare(high('#151518', '#151518', 1.13)), ...shoes('loafer', '#121114', { sole: '#0a090a', rough: .34 }) }, collar: ['shirt', '#cbd8e8'], tie: ['necktie', '#1c1f3d', '#8f2c40', '#e4dfda', '#c9a35a'], rolled: '#cbd8e8', tied: '#a6a8ab', bag: '#1c2442' },
    milk: { name: 'Strawberry Milk', wear: { vest: ['berry', { drop: .075 }], arms: ['skin', {}], skirt: ['milkpleat', { kind: 'pleat', hem: .410, n: 24 }], ...bare(high('#fbf4ee', '#e88fa6', 1.16)), sneak: ['court', {}] } },
    cola: { name: 'Denim Mini', wear: { vest: ['monostripe', { drop: .075 }], arms: ['skin', {}], skirt: ['redmini', { kind: 'aline', hem: .410, flare: .015 }], ...bare(crew('#f4f1ea', '#b3121f')), sneak: ['cherry', {}] } },
  } };
fs.writeFileSync('wear/outfits.json', JSON.stringify(Object.fromEntries(Object.entries(O).map(([p, l]) => [p, Object.fromEntries(Object.entries(l).map(([id, o]) => { const { wear = {}, ...rest } = o; return [id, { ...rest, wear: Object.fromEntries(Object.entries(wear).map(([g, [, k]]) => [g, k])), cloth: Object.fromEntries(Object.entries(wear).map(([g, [c]]) => [g, c])) }]; }))])), null, 1));
// the app's own list says the same
const kind = (o) => (o.wear?.skirt ? 'skirt' : Object.values(o.wear ?? {}).some((g) => g[1]?.cut) ? 'shorts' : 'pants');
const file = 'src/outfit/list.js', q = (t) => `'${t}'`, text = fs.readFileSync(file, 'utf8'), a = text.indexOf('export const OUTFITS = {'), b = text.indexOf('\n};', a); fs.writeFileSync(file, text.slice(0, a) + 'export const OUTFITS = {\n' + Object.entries(O).map(([p, l]) => `  ${p}: [${Object.entries(l).map(([id, o]) => `{ id: ${q(id)}, name: ${q(o.name)}${o.own ? ', dye: true' : ''}${o.tie ? ', tie: true' : ''}${o.bag ? ', bag: true' : ''}, kind: ${q(kind(o))} }`).join(', ')}],`).join('\n') + text.slice(b));
console.log(Object.entries(O).map(([p, l]) => p + ' ' + Object.keys(l).length).join(', '));
