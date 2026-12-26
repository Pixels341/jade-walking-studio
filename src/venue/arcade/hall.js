// Heights and colors that every part of the arcade shares. On its own, so that no two files need each other.
export const FLOOR = .15, CLOTH = FLOOR + .79, ICE = FLOOR + .80, FONT = '"Segoe UI", system-ui, sans-serif', PINK = '#ff2f8e', CYAN = '#1fd0ff', AMBER = '#ffb340';
const HUES = ['#f4f0e6', '#f2b90f', '#1746b0', '#d02323', '#53268a', '#e8661b', '#13773f', '#7d1a24', '#141416'];
export const colourOf = (n) => HUES[n > 8 ? n - 8 : n];
