// The outfits of every person: what they are called. How each is cut and what it is made of is in wear/outfits.mjs; those with dye are the person's own clothes in other colours (dye.js).
export const OUTFITS = {
  jade: [{ id: 'desert', name: 'Desert Ops', dye: true }, { id: 'arctic', name: 'Arctic Ops', dye: true }, { id: 'street', name: 'Moonlight' }, { id: 'racer', name: 'Flame Racer' }, { id: 'weekend', name: 'Seaside' }, { id: 'trail', name: 'Trailhead' }, { id: 'starry', name: 'Night Sky' }],
  d: [{ id: 'classic', name: 'Classic' }, { id: 'varsity', name: 'Varsity' }, { id: 'lumber', name: 'Lumberjack' }, { id: 'aloha', name: 'Aloha' }, { id: 'bolt', name: 'Bolt Racer' }, { id: 'woodland', name: 'Woodland' }, { id: 'gym', name: 'Gym Day' }],
  pixels: [{ id: 'monster', name: 'High Score' }, { id: 'camo', name: 'Pixel Camo' }, { id: 'heart', name: 'Extra Life' }, { id: 'moss', name: 'Moss Flannel' }, { id: 'seventies', name: 'Seventies' }, { id: 'glitch', name: 'Night Shift' }, { id: 'denim', name: 'Double Denim' }],
  robin: [{ id: 'cherry', name: 'Cherry Zip', dye: true }, { id: 'varsity', name: 'Team Robin' }, { id: 'meadow', name: 'Meadow' }, { id: 'breton', name: 'Harbor' }, { id: 'autumn', name: 'Autumn' }, { id: 'swirl', name: 'Lavender Swirl' }, { id: 'denim', name: 'Blue Note' }],
};
/** null: there is no such outfit for this person. */
export const outfitOf = (person, id) => (Object.hasOwn(OUTFITS, person) ? OUTFITS[person].find((o) => o.id === id) : null) ?? null;
/** All a person can choose from: first what they came in. */
export const choices = (person) => [{ id: '', name: 'Own clothes' }, ...(Object.hasOwn(OUTFITS, person) ? OUTFITS[person] : [])];
