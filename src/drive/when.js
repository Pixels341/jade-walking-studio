// Dates. A moment is kept in milliseconds as if every clock showed universal time, so 1885 reads the same everywhere.
import { stamp } from './controls.js';

/** The real date and time here, now. */
export function today() { const n = new Date(); return stamp(n.getFullYear(), n.getMonth() + 1, n.getDate(), n.getHours(), n.getMinutes()); }
export const inWords = (ms) => new Date(ms).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' });
export const isDark = (ms) => { const h = new Date(ms).getUTCHours(); return h < 6 || h >= 19; };
