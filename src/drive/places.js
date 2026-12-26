// The kinds of places you can travel to, one button for each. The pictures are photos of the places themselves.
import { stamp } from './controls.js';
import { eraOf } from './eras.js';
import { today } from './when.js';

/** id: which version of the world. at: the day you arrive, always in daylight. */
export const PLACES = [
  { id: 'wild', name: 'Old forest', year: '1200', at: [1200, 5, 1, 12, 0] },
  { id: 'west', name: 'Wild West', year: '1885', at: [1885, 9, 2, 12, 0] },
  { id: 'fifties', name: '1950s town', year: '1955', at: [1955, 7, 16, 14, 0] },
  { id: 'recent', name: '1980s town', year: '1985', at: [1985, 7, 1, 12, 0] },
  { id: 'now', name: 'Today', year: '' },
  { id: 'soon', name: 'Future city', year: '2045', at: [2045, 6, 1, 12, 0] },
  { id: 'city', name: 'Mega city', year: '2130', at: [2130, 9, 9, 15, 0] },
  { id: 'far', name: 'Far future', year: '2500', at: [2500, 1, 1, 12, 0] },
];
/** The moment you arrive at. A place that has become another kind of place since (2045, one day) moves on with the real date. */
export function arrival(p, now = today()) {
  if (!p.at) return now; const ms = stamp(...p.at); if (eraOf(ms, now) === p.id) return ms; const y = new Date(now).getUTCFullYear(); return stamp(p.id === 'soon' ? Math.min(2060, y + 10) : y, ...p.at.slice(1));
}
