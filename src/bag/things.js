// What you can carry: names, pictures and what using it does. Scripts add their own with GameAPI.registerItem.
const svg = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
export const PICTURES = {
  rifle: svg('<path d="M3 21h9l3-3h17v2h12v3H32l-2 3h-6l-2 9h-5l2-9h-6l-4 6H4z" fill="#8d95a6"/><path d="M24 26l3 9h5l-2-9z" fill="#5d6474"/><path d="M19 13h9v3h-9z" fill="#c3c9d6"/>'),
  sniper: svg('<path d="M1 24h8l3-3h13v1.5h20v2.5H28v3h-9l-2 8h-4l2-8h-4l-5 4H1z" fill="#7f8a78"/><path d="M28 22.5h18v2H28z" fill="#aab1c0"/><path d="M10 14h4l2 1h8l3-1.6h5v6h-5L24 18h-8l-2 1h-4z" fill="#343947"/><path d="M15 18h2v3h-2zM22 18h2v3h-2z" fill="#5d6474"/>'),
  pistol: svg('<path d="M7 15h33v8H24l-1 4h-6l-3 11H6l3-14z" fill="#8d95a6"/><path d="M7 15h33v3H7z" fill="#c3c9d6"/><path d="M8 27h6l-2.5 8H6z" fill="#4b5160"/>'),
  knife: svg('<path d="M20 27L39 7c2 8-4 17-14 24z" fill="#cfd5e0"/><path d="M20 27L39 7l-15 21z" fill="#f2f5fa"/><path d="M17 25l8 8-3 2-7-7z" fill="#5d6474"/><path d="M15 29l5 5-8 8-5-5z" fill="#343947"/>'),
  claymore: svg('<path d="M8 17q16-8 32 0v13q-16-7-32 0z" fill="#6d8a54"/><path d="M8 17q16-8 32 0v3q-16-8-32 0z" fill="#93b173"/><path d="M13 29l-4 11M17 28l3 11M31 28l-3 11M35 29l4 11" stroke="#4b5160" stroke-width="2.2" fill="none"/>'),
  bandage: svg('<rect x="7" y="15" width="34" height="20" rx="5" fill="#f4f0ea"/><path d="M21.5 19h5v4h4v5h-4v4h-5v-4h-4v-5h4z" fill="#e5484d"/><path d="M7 20h5v10H7zM36 20h5v10h-5z" fill="#d9d2c6"/>'),
  burger: svg('<path d="M7 21C8 12 16 9 24 9s16 3 17 12z" fill="#d9923f"/><path d="M6 24q4.5-3 9 0t9 0 9 0 9 0v3H6z" fill="#7ac05a"/><path d="M7 28h34v5H7z" fill="#7a4326"/><path d="M8 34h32c0 4-2 6-5 6H13c-3 0-5-2-5-6z" fill="#e3a655"/><path d="M17 14h2M24 12.5h2M30 15h2" stroke="#fbe9c6" stroke-width="2" stroke-linecap="round"/>'),
  soda: svg('<path d="M15 9h18l2 4v25l-2 3H15l-2-3V13z" fill="#e5484d"/><path d="M15 9h18l2 4H13z" fill="#cfd5e0"/><path d="M13 20q11 8 22-1v8q-11 9-22 1z" fill="#fff"/><path d="M15 41h18l2-3H13z" fill="#aab1c0"/>'),
  towel: svg('<path d="M10 8h28v28H10z" fill="#7fb4ea"/><path d="M10 13h28v4H10zM10 30h28v3H10z" fill="#e9f3fd"/><path d="M12 36v4M17 36v4M22 36v4M27 36v4M32 36v4M36.5 36v4" stroke="#7fb4ea" stroke-width="2"/>'),
  iron: svg('<path d="M9 30l5-11h20l5 11v6H9z" fill="#7d8494"/><path d="M14 19h20l5 11H9z" fill="#a9b0c0"/>'),
  gold: svg('<path d="M9 30l5-11h20l5 11v6H9z" fill="#c98f1c"/><path d="M14 19h20l5 11H9z" fill="#f7cf4f"/>'),
};
/** gun: which weapon of the game it is. heal: how much health it gives. note: said under the name. */
export const THINGS = [
  { id: 'rifle', name: 'Rifle', kind: 'weapon', stack: 1, gun: 'goshawk', note: 'Key 1' }, { id: 'pistol', name: 'Pistol', kind: 'weapon', stack: 1, gun: 'nightjar', note: 'Key 2' }, { id: 'knife', name: 'Knife', kind: 'weapon', stack: 1, gun: 'talon', note: 'Key 3' }, { id: 'sniper', name: 'Sniper rifle', kind: 'weapon', stack: 1, gun: 'lanner', note: 'Key 4' },
  { id: 'claymore', name: 'Claymore', kind: 'weapon', stack: 10, note: 'Key Q sets one' }, { id: 'bandage', name: 'Bandage', kind: 'use', stack: 10, heal: 45, note: 'Health +45' }, { id: 'burger', name: 'Burger', kind: 'use', stack: 10, heal: 25, note: 'Health +25' }, { id: 'soda', name: 'Soda', kind: 'use', stack: 10, heal: 10, note: 'Health +10' }, { id: 'towel', name: 'Towel', kind: 'use', stack: 5, note: 'Wipes you clean' },
];
/** What everybody starts with. */
export const START_BAG = [['rifle', 1], ['pistol', 1], ['knife', 1], ['sniper', 1], ['claymore', 2], ['bandage', 3], ['burger', 2], ['soda', 2], ['towel', 1]], START_STASH = [['bandage', 5], ['soda', 6], ['burger', 4], ['claymore', 4]];
