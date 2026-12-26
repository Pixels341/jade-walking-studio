// The outfits of the four people -> wear/outfits.json. wear: garment -> [cloth, how it is cut]. own: what of their own clothes stays, and how it is dyed. extra: collar, socks.
import fs from 'node:fs';
const shirt = (c, arms = c + '-arms', o = {}) => ({ vest: [c, { drop: .075, ...o }], sleeve: [arms, { set: 1 }] }), layer = (c, arms) => ({ vest: [c, { drop: .065 }], sleeve: [arms, {}] });
const O = {
  jade: {
    desert: { name: 'Desert Ops', own: 'desert' }, arctic: { name: 'Arctic Ops', own: 'arctic' },
    street: { name: 'Moonlight', wear: { hoodie: ['candy', {}], slim: ['coalpants', {}], sneak: ['blush', {}] }, socks: ['#f2eff0', '#e36a9b'] },
    racer: { name: 'Flame Racer', wear: { ...shirt('flame'), slim: ['flamepants', {}], boots: ['blackboot', {}] }, collar: ['stand', '#0f0f11', .45] },
    weekend: { name: 'Seaside', wear: { ...shirt('breton'), slim: ['blue', {}], sneak: ['cherry', {}] }, socks: ['#f4f1ea', '#b01c26'] },
    trail: { name: 'Trailhead', wear: { hoodie: ['trail', {}], cargo: ['stone', {}], boots: ['tanboot', {}] } },
    starry: { name: 'Night Sky', wear: { ...shirt('starry'), slim: ['hide', {}], dshoe: ['silver', {}] }, socks: ['#1a1b2c', '#1a1b2c'] },
  },
  d: {
    classic: { name: 'Classic', wear: { tee: ['white', {}], slim: ['blue', {}], sneak: ['court', {}] }, socks: ['#f3f2ee', '#f3f2ee'], bare: true },
    varsity: { name: 'Varsity', wear: { hoodie: ['varsity', {}], jeans: ['raw', {}], sneak: ['court', {}] } },
    lumber: { name: 'Lumberjack', wear: { ...shirt('lumber'), slim: ['indigo', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'lumber'] },
    aloha: { name: 'Aloha', wear: { tee: ['aloha', { drop: .08 }], slim: ['khaki', {}], dshoe: ['sandshoe', {}] }, collar: ['shirt', 'aloha'], socks: ['#e9dfc8', '#e9dfc8'], bare: true },
    bolt: { name: 'Bolt Racer', wear: { ...shirt('bolt'), slim: ['boltpants', {}], boots: ['blackboot', {}] }, collar: ['stand', '#12418f', .45] },
    woodland: { name: 'Woodland', wear: { hoodie: ['coal', {}], cargo: ['woodland', {}], boots: ['blackboot', {}] } },
    gym: { name: 'Gym Day', wear: { tee: ['gym', {}], slim: ['track', {}], dshoe: ['volt', {}] }, socks: ['#f3f2ee', '#c6ee3a'], bare: true },
  },
  pixels: {
    monster: { name: 'High Score', wear: { hoodie: ['monster', {}], jeans: ['black', {}], sneak: ['neon', {}] } },
    camo: { name: 'Pixel Camo', wear: { hoodie: ['pixelcamo', {}], cargo: ['shade', {}], boots: ['tanboot', {}] } },
    heart: { name: 'Extra Life', wear: { ...layer('pixheart', 'bars'), slim: ['coalpants', {}], sneak: ['cherry', {}] }, socks: ['#17181c', '#e9e5dc'] },
    moss: { name: 'Moss Flannel', wear: { ...shirt('moss'), slim: ['indigo', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'moss'] },
    seventies: { name: 'Seventies', wear: { hoodie: ['seventies', {}], slim: ['cord', {}], sneak: ['suede', {}] }, socks: ['#d9822b', '#6a3a1c'] },
    glitch: { name: 'Night Shift', wear: { vest: ['glitch', {}], sleeve: ['ink', {}], slim: ['coalpants', {}], sneak: ['midnight', {}] }, socks: ['#101113', '#39d47b'] },
    denim: { name: 'Double Denim', wear: { ...shirt('chambray'), slim: ['indigo', {}], sneak: ['suede', {}] }, collar: ['shirt', 'chambray'], socks: ['#efe4c8', '#efe4c8'] },
  },
  robin: {
    cherry: { name: 'Cherry Zip', own: 'cherry' }, varsity: { name: 'Team Robin', wear: { hoodie: ['varsityr', {}], jeans: ['washed', {}], sneak: ['navyshoe', {}] } },
    meadow: { name: 'Meadow', wear: { ...shirt('meadow'), slim: ['sky', {}], sneak: ['blush', {}] }, socks: ['#f6f3ec', '#e79bb2'] },
    breton: { name: 'Harbor', wear: { ...shirt('breton'), slim: ['cream', {}], sneak: ['navyshoe', {}] }, socks: ['#f4f1ea', '#1c2b4d'] },
    autumn: { name: 'Autumn', wear: { ...shirt('rust'), slim: ['forest', {}], boots: ['brownboot', {}] }, collar: ['shirt', 'rust'] },
    swirl: { name: 'Lavender Swirl', wear: { hoodie: ['swirl', {}], jeans: ['fog', {}], sneak: ['court', {}] } },
    denim: { name: 'Blue Note', wear: { ...shirt('chambray'), slim: ['coalpants', {}], boots: ['tanboot', {}] }, collar: ['shirt', 'chambray'] },
  } };
fs.writeFileSync('wear/outfits.json', JSON.stringify(Object.fromEntries(Object.entries(O).map(([p, l]) => [p, Object.fromEntries(Object.entries(l).map(([id, o]) => { const { wear = {}, ...rest } = o; return [id, { ...rest, wear: Object.fromEntries(Object.entries(wear).map(([g, [, k]]) => [g, k])), cloth: Object.fromEntries(Object.entries(wear).map(([g, [c]]) => [g, c])) }]; }))])), null, 1));
console.log(Object.entries(O).map(([p, l]) => p + ' ' + Object.keys(l).length).join(', '));
