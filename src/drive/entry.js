// Getting in, as keyed targets for the solver in seat.js. Getting out plays the same motion backwards.
import { clamp, mix as lerp, smooth } from './map.js';
import { CARS } from './cars.js';

/** Smooth curve through keys [time, ...values]; flat where neighbouring keys are equal, never overshooting. */
export function track(keys) {
  const n = keys.length, w = keys[0].length - 1, slope = keys.map(() => new Array(w).fill(0));
  for (let c = 1; c <= w; c++) for (let i = 1; i < n - 1; i++) {
    const a = keys[i][0] - keys[i - 1][0], b = keys[i + 1][0] - keys[i][0], p = (keys[i][c] - keys[i - 1][c]) / a, q = (keys[i + 1][c] - keys[i][c]) / b;
    if (p * q > 0) { const u = 2 * b + a, v = b + 2 * a; slope[i][c - 1] = (u + v) / (u / p + v / q); }
  }
  return (t) => {
    let i = 0; while (i < n - 2 && t >= keys[i + 1][0]) i++;
    const A = keys[i], B = keys[i + 1], h = B[0] - A[0], x = clamp((t - A[0]) / h, 0, 1), x2 = x * x, x3 = x2 * x;
    return slope[i].map((m, c) => (2 * x3 - 3 * x2 + 1) * A[c + 1] + (x3 - 2 * x2 + x) * h * m + (3 * x2 - 2 * x3) * B[c + 1] + (x3 - x2) * h * slope[i + 1][c]);
  };
}
const UP = .955, FLAT = .106;
export const SECONDS = 5.9;   // for a car with doors
/** How fast the motion runs, by where it is: the door is torn open, she drops into the seat and pulls it shut. */
const PACE = [[0, 2.7], [2.0, 2.7], [2.5, 2.2], [3.5, 2.3], [4.0, 3.1], [9, 3.1]];

/** A door that swings out: she opens it, steps back round it, steps in, sits down and pulls it shut. */
function swingDoor(s, car) {
  const T = SECONDS, m = car.mark, o = car.open, HIP = [.370, .475, -.235];                     // worked out for the convertible, then moved to fit the other car
  const near = (x) => { const k = clamp((1.28 - x) / .78, 0, 1); return k * k * (3 - 2 * k); };
  const hips = (list) => list.map(([t, x, y, z]) => { const k = near(x); return [t, x + car.step[0] * (1 - k) + (s.hips[0] - HIP[0]) * k, y + (car.hip.y - HIP[1]) * k, z + car.step[1] * (1 - k) + (s.hips[2] - HIP[2]) * k]; });
  const feet = (list) => list.map(([t, x, y, z, p, w]) => { const k = near(x); return [t, x + car.step[0] * (1 - k) + (car.hip.x - HIP[0]) * k, y > .35 ? y + car.tuck * .6 : y, z + car.step[1] * (1 - k) + (car.hip.z - HIP[2]) * k + (y > .35 ? car.tuck : 0), p, w]; });
  return {
    hips: track([[0, m.x, UP, m.z], ...hips([[.55, 1.25, .935, -.91], [1.35, 1.45, .945, -.93], [2.05, 1.30, .945, -.60], [2.55, 1.12, .915, -.46], [2.95, .93, .80, -.42], [3.35, .60, .585, -.33]]), [3.70, ...s.hips], [T, ...s.hips]]),
    pelvis: track([[0, .01, -.95, 0], [.55, .12, -.95, 0], [1.35, .02, -.62, 0], [2.05, .03, -.42, 0], [2.55, .10, -.30, .05], [2.95, .22, -.16, .06], [3.35, .06, -.05, .02], [3.75, ...s.pelvis], [4.45, -.28, .10, -.05], [5.2, ...s.pelvis], [T, ...s.pelvis]]),
    torso: track([[0, .02, -.95, 0], [.55, .33, -.98, -.02], [1.35, .10, -.45, 0], [2.05, .10, -.22, 0], [2.55, .20, -.18, .06], [2.95, .38, -.05, .02], [3.35, .22, .10, -.02], [3.80, -.10, .18, -.06], [4.45, -.02, .46, -.26], [5.0, -.14, .10, -.03], [5.5, ...s.torso], [T, ...s.torso]]),
    neck: track([[0, .05, -.92, 0], [.55, .32, -.86, 0], [1.35, .22, -.30, 0], [2.05, .22, -.30, 0], [2.95, .34, -.15, 0], [3.45, .12, .05, 0], [4.40, .08, .55, -.12], [5.1, .0, .10, 0], [5.6, ...s.neck], [T, ...s.neck]]),
    head: track([[0, .10, -.90, 0], [.50, .42, -.78, 0], [1.35, .36, -.12, 0], [2.05, .40, -.42, 0], [2.95, .36, -.20, 0], [3.45, .14, .02, 0], [4.30, .22, .82, -.08], [4.95, .16, .40, 0], [5.6, ...s.head], [T, ...s.head]]),
    left: track([...feet([[0, 1.345, FLAT, -.865, 0, -.85], [.95, 1.345, FLAT, -.865, 0, -.85], [1.12, 1.43, .165, -.855, .18, -.75], [1.32, 1.51, FLAT, -.845, 0, -.62], [1.55, 1.51, FLAT, -.845, .10, -.62], [1.78, 1.36, .185, -.58, .20, -.45], [2.00, 1.21, FLAT, -.36, 0, -.22], [3.55, 1.20, FLAT, -.35, 0, -.05], [3.68, 1.17, .20, -.31, .30, .02], [3.92, 1.00, .47, -.06, .05, .05], [4.18, .76, .47, .24, -.25, .08]]), [4.50, ...s.left], [T, ...s.left]]),
    right: track([...feet([[0, 1.255, FLAT, -1.095, 0, -1.05], [.68, 1.255, FLAT, -1.095, 0, -1.05], [.84, 1.36, .165, -1.10, .18, -.95], [1.02, 1.46, FLAT, -1.105, 0, -.85], [1.75, 1.46, FLAT, -1.10, .22, -.80], [1.92, 1.42, .18, -.92, .22, -.60], [2.12, 1.36, FLAT, -.74, 0, -.38], [2.28, 1.35, FLAT + .02, -.73, .22, -.38], [2.50, 1.12, .50, -.40, .18, -.30], [2.74, .80, .50, -.02, -.05, -.20], [3.05, .42, .315, .30, -.10, -.12], [3.70, .30, .300, .40, -.40, -.10]]), [4.00, ...s.right], [T, ...s.right]]),
    door: track([[0, 0], [.62, 0], [.80, .06], [1.35, .46 * o], [1.95, o], [2.90, o], [3.65, .60], [4.42, .54], [4.62, .47], [5.02, .03], [5.08, 0], [T, 0]]),
  };
}
/** A swinging door in a closed car: she steps in with the inner foot, sits down sideways with her head bent under the roof, then brings in the other leg. */
function roofDoor(s, car) {
  const p = swingDoor(s, car), T = SECONDS, m = car.mark, o = car.open, D = { set: .15, bend: 1, mid: .52, pitch2: .86, nod2: .92, roll2: .95, ...car.duck }, h = car.hip, zg = D.z;
  p.hips = track([[0, m.x, UP, m.z], [.55, m.x - .01, .935, m.z - .02], [1.35, m.x + .17, .945, m.z - .03], [2.00, m.x + .06, .945, lerp(m.z, zg, .45)], [2.50, D.x + .16, .86, zg + D.back], [2.90, D.x, D.y, zg + D.back], [3.22, lerp(D.x, h.x, D.mid), h.y + D.set, zg], [3.50, h.x + .10, h.y + .035, h.z + .01], [3.75, ...s.hips], [T, ...s.hips]]);
  p.pelvis = track([[0, .01, -.95, 0], [.55, .12, -.95, 0], [1.35, .02, -.62, 0], [2.00, .05, -.34, 0], [2.50, .24, -.20, .06], [2.90, .30, -.10, .10], [3.22, .12, -.02, .08], [3.55, -.06, 0, .03], [3.80, ...s.pelvis], [4.45, -.28, .10, -.05], [5.2, ...s.pelvis], [T, ...s.pelvis]]);
  p.torso = track([[0, .02, -.95, 0], [.55, .33, -.98, -.02], [1.35, .10, -.45, 0], [2.00, .22, -.24, .02], [2.50, D.pitch * .76 * D.bend, -.16, D.roll * .55], [2.90, D.pitch, -.04, D.roll], [3.22, D.pitch * D.pitch2, .04, D.roll * D.roll2], [3.55, D.pitch * .38, .06, D.roll * .35], [3.90, -.08, .16, -.04], [4.45, -.02, .46, -.26], [5.0, -.14, .10, -.03], [5.5, ...s.torso], [T, ...s.torso]]);
  p.neck = track([[0, .05, -.92, 0], [.55, .32, -.86, 0], [1.35, .22, -.30, 0], [2.00, .30, -.26, 0], [2.50, D.nod * .76 * D.bend, -.16, D.roll * .6], [2.90, D.nod, -.06, D.roll * 1.15], [3.22, D.nod * D.nod2, .02, D.roll * 1.1 * D.roll2], [3.55, D.nod * .42, .05, D.roll * .4], [3.95, .04, .10, 0], [4.40, .06, .55, -.12], [5.1, .0, .10, 0], [5.6, ...s.neck], [T, ...s.neck]]);
  p.head = track([[0, .10, -.90, 0], [.50, .42, -.78, 0], [1.35, .36, -.12, 0], [2.00, .42, -.34, 0], [2.50, D.nod * .84 * D.bend, -.16, D.roll * .65], [2.90, D.nod * 1.12, -.06, D.roll * 1.3], [3.22, D.nod * 1.12 * D.nod2, .02, D.roll * 1.25 * D.roll2], [3.55, D.nod * .48, .05, D.roll * .4], [3.95, .06, .10, 0], [4.30, .20, .82, -.08], [4.95, .16, .40, 0], [5.6, ...s.head], [T, ...s.head]]);
  return p;
}
/** The door has opened by itself: she walks up, steps in and sits down, and it shuts behind her. Nothing for the hands to hold but the seat. */
function autoDoor(s, car) {
  const p = roofDoor(s, car), T = SECONDS, m = car.mark, D = { set: .15, bend: 1, mid: .52, pitch2: .86, nod2: .92, roll2: .95, ...car.duck }, h = car.hip, zg = D.z, h0 = -.235;
  p.hips = track([[0, m.x, UP, m.z], [1.40, m.x, UP, m.z], [2.00, lerp(m.x, D.x + .16, .45), .935, lerp(m.z, zg, .5)], [2.50, D.x + .16, .86, zg + D.back], [2.90, D.x, D.y, zg + D.back], [3.22, lerp(D.x, h.x, D.mid), h.y + D.set, zg], [3.50, h.x + .10, h.y + .035, h.z + .01], [3.75, ...s.hips], [T, ...s.hips]]);
  p.pelvis = track([[0, .01, -.95, 0], [1.40, .01, -.95, 0], [2.00, .08, -.40, 0], [2.50, .24, -.20, .06], [2.90, .30, -.10, .10], [3.22, .12, -.02, .08], [3.55, -.06, 0, .03], [3.80, ...s.pelvis], [T, ...s.pelvis]]);
  p.torso = track([[0, .02, -.95, 0], [1.40, .02, -.95, 0], [2.00, .16, -.34, .02], [2.50, D.pitch * .76 * D.bend, -.16, D.roll * .55], [2.90, D.pitch, -.04, D.roll], [3.22, D.pitch * D.pitch2, .04, D.roll * D.roll2], [3.55, D.pitch * .38, .06, D.roll * .35], [3.90, -.08, .10, -.02], [4.70, ...s.torso], [T, ...s.torso]]);
  p.neck = track([[0, .05, -.92, 0], [1.40, .05, -.92, 0], [2.00, .24, -.32, 0], [2.50, D.nod * .76 * D.bend, -.16, D.roll * .6], [2.90, D.nod, -.06, D.roll * 1.15], [3.22, D.nod * D.nod2, .02, D.roll * 1.1 * D.roll2], [3.55, D.nod * .42, .05, D.roll * .4], [3.95, .04, .10, 0], [4.70, ...s.neck], [T, ...s.neck]]);
  p.head = track([[0, .10, -.90, 0], [1.40, .12, -.90, 0], [2.00, .34, -.40, 0], [2.50, D.nod * .84 * D.bend, -.16, D.roll * .65], [2.90, D.nod * 1.12, -.06, D.roll * 1.3], [3.22, D.nod * 1.12 * D.nod2, .02, D.roll * 1.25 * D.roll2], [3.55, D.nod * .48, .05, D.roll * .4], [3.95, .10, .30, 0], [4.25, .10, .34, 0], [4.70, ...s.head], [T, ...s.head]]);
  const zs = car.hip.z - h0, sill = car.sill ?? .47, L0 = [m.x + .045, FLAT, m.z + .025, 0, -.85], R0 = [m.x - .045, FLAT, m.z - .205, 0, -1.05];
  p.left = track([[0, ...L0], [1.45, ...L0], [1.68, m.x + .03, .185, m.z + .16, .20, -.50], [1.92, m.x - .02, FLAT, -.36 + zs, 0, -.22], [3.55, m.x - .03, FLAT, -.35 + zs, 0, -.05], [3.68, 1.17, .20, -.31 + zs, .30, .02], [3.92, 1.00, sill, -.06 + zs, .05, .05], [4.18, .76, sill, .24 + zs, -.25, .08], [4.46, ...s.left], [T, ...s.left]]);
  p.right = track([[0, ...R0], [1.95, ...R0], [2.15, m.x + .02, .20, m.z - .06, .22, -.60], [2.46, 1.12, .50, -.40 + zs, .18, -.30], [2.72, .80, .50, -.02 + zs, -.05, -.20], [3.05, .42, .335, .30 + zs, -.10, -.12], [3.60, .31, .325, .42 + zs, -.40, -.10], [3.95, ...s.right], [T, ...s.right]]);
  p.door = track([[0, car.open], [4.30, car.open], [4.31, 0], [T, 0]]); return p;
}
/** A door hinged in the roof: she bends to the handle, pushes it up, ducks under it, sits and pulls it down. */
function gullDoor(s, car) {
  const T = SECONDS, m = car.mark, o = car.open;
  return {
    hips: track([[0, m.x, UP, m.z], [.50, 1.21, .760, -.95], [.66, 1.21, .760, -.95], [1.12, 1.27, .905, -.97], [1.62, 1.30, .950, -.94], [2.05, 1.30, .940, -.72], [2.45, 1.16, .870, -.54], [2.85, .95, .720, -.46], [3.30, .62, .470, -.36], [3.70, ...s.hips], [T, ...s.hips]]),
    pelvis: track([[0, .01, -.95, 0], [.50, .32, -.95, 0], [.66, .32, -.95, 0], [1.12, .06, -.85, 0], [1.62, .0, -.65, 0], [2.05, .05, -.42, 0], [2.45, .18, -.28, .05], [2.85, .26, -.14, .05], [3.30, .04, -.04, .02], [3.75, ...s.pelvis], [4.40, -.32, .10, -.05], [5.2, ...s.pelvis], [T, ...s.pelvis]]),
    torso: track([[0, .02, -.95, 0], [.50, .82, -.98, -.02], [.66, .82, -.98, -.02], [1.12, .20, -.90, 0], [1.62, -.06, -.70, 0], [2.05, .14, -.35, 0], [2.45, .46, -.20, .04], [2.85, .62, -.08, .04], [3.30, .36, .08, 0], [3.80, -.12, .16, -.05], [4.32, -.16, .40, -.24], [5.0, -.20, .10, -.03], [5.5, ...s.torso], [T, ...s.torso]]),
    neck: track([[0, .05, -.92, 0], [.50, .62, -.88, 0], [.66, .62, -.88, 0], [1.12, .08, -.85, 0], [1.62, -.20, -.60, 0], [2.05, .22, -.30, 0], [2.85, .52, -.12, 0], [3.40, .24, .05, 0], [4.25, -.06, .48, -.10], [5.1, -.04, .10, 0], [5.6, ...s.neck], [T, ...s.neck]]),
    head: track([[0, .10, -.90, 0], [.45, .72, -.80, 0], [.68, .70, -.80, 0], [1.15, .02, -.80, 0], [1.62, -.36, -.55, 0], [2.10, .34, -.40, 0], [2.90, .52, -.20, 0], [3.45, .22, .02, 0], [4.20, -.26, .78, -.08], [4.95, .08, .40, 0], [5.6, ...s.head], [T, ...s.head]]),
    left: track([[0, 1.305, FLAT, -.885, 0, -.85], [1.58, 1.305, FLAT, -.885, 0, -.85], [1.80, 1.33, .185, -.64, .20, -.50], [2.00, 1.22, FLAT, -.43, 0, -.25], [3.50, 1.21, FLAT, -.42, 0, -.05], [3.66, 1.18, .20, -.37, .30, .02], [3.92, 1.00, .455, -.15, .05, .05], [4.20, .75, .455, .13, -.25, .08], [4.52, ...s.left], [T, ...s.left]]),
    right: track([[0, 1.215, FLAT, -1.115, 0, -1.05], [1.70, 1.215, FLAT, -1.115, .10, -1.00], [1.92, 1.32, .18, -.94, .22, -.60], [2.12, 1.36, FLAT, -.80, 0, -.38], [2.26, 1.35, FLAT + .02, -.79, .22, -.38], [2.48, 1.12, .455, -.48, .18, -.30], [2.72, .80, .455, -.13, -.05, -.20], [3.02, .42, .335, .20, -.10, -.12], [3.65, .28, .310, .36, -.40, -.10], [4.00, ...s.right], [T, ...s.right]]),
    door: track([[0, 0], [.62, 0], [.85, .10], [1.35, .62], [1.95, 1.28], [2.35, o], [3.40, o], [4.25, .66], [4.55, .47], [5.02, .03], [5.08, 0], [T, 0]]),
  };
}

/** Onto something you sit astride: hands on the bars, one foot down (or up on the footboard), the other leg swings over behind. */
function mount(s, car) {
  const { over, time: T, board } = car.mount, m = car.mark, h = car.hip, w = m.yaw, L0 = [m.x - .10, FLAT, m.z + .10, 0, w * .6], R0 = [m.x - .02, FLAT, m.z - .15, 0, w * 1.2], normal = (x) => [x, .9, 1];
  if (board) return {
    hips: track([[0, m.x, UP, m.z], [.34, m.x - .06, .945, m.z], [.80, .56, 1.02, h.z * .4], [1.15, .36, h.y + .25, h.z * .8], [1.50, .16, h.y + .22, h.z], [1.85, .03, h.y + .08, h.z], [2.20, ...s.hips], [T, ...s.hips]]),
    pelvis: track([[0, .01, w, 0], [.34, .08, w * .8, 0], [.80, .34, w * .6, .04], [1.15, .40, -.22, .12], [1.50, .30, -.10, .06], [1.90, .08, -.02, 0], [2.20, ...s.pelvis], [T, ...s.pelvis]]),
    torso: track([[0, .02, w, 0], [.34, .22, w, 0], [.80, .52, w * .6, .05], [1.15, .50, -.18, .10], [1.50, .40, -.04, .05], [1.90, .26, 0, 0], [2.25, ...s.torso], [T, ...s.torso]]),
    neck: track([[0, .03, w, 0], [.80, .36, w * .5, .02], [1.50, .24, 0, .02], [2.25, ...s.neck], [T, ...s.neck]]),
    head: track([[0, .08, w * 1.1, 0], [.45, .40, w * .8, 0], [1.20, .34, -.05, 0], [1.70, .22, .0, 0], [2.30, ...s.head], [T, ...s.head]]),
    left: track([[0, ...L0], [.10, ...L0], [.32, m.x - .16, s.left[1] * .85, m.z + .08, .25, w * .4], [.56, s.left[0] + .05, s.left[1] + .035, s.left[2], .05, s.left[4]], [.68, ...s.left], [T, ...s.left]]),
    right: track([[0, ...R0], [.66, ...R0], [.80, m.x - .02, .20, m.z - .16, .60, w], [1.05, .62, .72, h.z - .30, 1.0, -.45], [1.28, .34, over, h.z - .24, 1.0, -.35], [1.50, -.10, over, h.z - .18, .75, -.15], [1.74, -.40, .90, h.z + .02, .35, -.05], [2.05, s.right[0] - .03, s.right[1] + .04, s.right[2], .10, s.right[4]], [2.18, ...s.right], [T, ...s.right]]),
    poleL: track([[0, ...normal(.14)], [.5, ...normal(.35)], [1.9, ...normal(.8)], [2.2, ...normal(car.knee)], [T, ...normal(car.knee)]]),
    poleR: track([[0, ...normal(-.14)], [.80, -.20, .5, 1], [1.05, -.45, -.25, .8], [1.28, -.95, -.25, .35], [1.50, -1, .15, .6], [1.80, -1, .8, .9], [2.15, ...normal(-car.knee)], [T, ...normal(-car.knee)]]), door: track([[0, 0], [T, 0]]),
  };
  return {
    hips: track([[0, m.x, UP, m.z], [.40, m.x - .08, .945, m.z], [.85, .36, .955, h.z - .02], [1.20, .22, h.y + .03, h.z - .03], [1.52, .09, h.y + .06, h.z - .01], [1.86, ...s.hips], [T, ...s.hips]]),
    pelvis: track([[0, .01, w, 0], [.40, .12, w * .8, 0], [.85, .42, w * .5, .10], [1.20, .48, -.20, .16], [1.52, .26, -.08, .07], [1.88, ...s.pelvis], [T, ...s.pelvis]]),
    torso: track([[0, .02, w, 0], [.40, .26, w, 0], [.85, .58, w * .5, .08], [1.20, .58, -.12, .10], [1.52, .42, 0, .04], [1.95, ...s.torso], [T, ...s.torso]]),
    neck: track([[0, .03, w, 0], [.85, .36, w * .4, .02], [1.52, .20, 0, .02], [1.95, ...s.neck], [T, ...s.neck]]),
    head: track([[0, .08, w * 1.1, 0], [.45, .40, w * .8, 0], [1.10, .30, -.05, 0], [1.55, .16, 0, 0], [2.0, ...s.head], [T, ...s.head]]),
    left: track([[0, ...L0], [1.62, ...L0], [1.80, (L0[0] + s.left[0]) / 2, Math.max(s.left[1], FLAT) + .06, (L0[2] + s.left[2]) / 2, .30, .10], [2.00, ...s.left], [T, ...s.left]]),
    right: track([[0, ...R0], [.55, ...R0], [.70, m.x, .22, m.z - .24, .65, w], [.92, .48, .80, h.z - .50, 1.05, -.45], [1.14, .20, over, h.z - .58, 1.15, -.35], [1.36, -.16, over - .02, h.z - .46, .85, -.15], [1.58, -.33, .84, h.z - .16, .40, 0], [1.84, s.right[0] - .03, s.right[1] + .05, s.right[2], .10, s.right[4]], [2.00, ...s.right], [T, ...s.right]]),
    poleL: track([[0, ...normal(.14)], [1.6, ...normal(.25)], [2.0, ...normal(car.knee)], [T, ...normal(car.knee)]]),
    poleR: track([[0, ...normal(-.14)], [.70, -.20, .4, 1], [.92, -.40, -.35, .8], [1.14, -.95, -.35, .25], [1.36, -1, .10, .6], [1.62, -1, .8, .9], [2.0, ...normal(-car.knee)], [T, ...normal(-car.knee)]]), door: track([[0, 0], [T, 0]]),
  };
}

/** Up into the helicopter, which has no doors: the outer foot on the step, the inner one onto the floor, round and down into the seat. */
function stepUp(s, car) {
  const T = 2.5, m = car.mark, h = car.hip, w = m.yaw, [sx, sy, sz] = car.copter.step, fl = car.copter.floor + FLAT, L0 = [m.x + .02, FLAT, m.z + .11, 0, w * .9], R0 = [m.x + .04, FLAT, m.z - .12, 0, w * 1.1], pole = (x) => [x, .9, 1];
  return {
    hips: track([[0, m.x, UP, m.z], [.30, m.x - .10, .940, m.z], [.62, sx + .22, 1.02, sz - .06], [.92, sx + .02, 1.22, sz - .10], [1.20, sx - .22, 1.19, h.z + .02], [1.48, h.x + .12, 1.02, h.z + .04], [1.78, ...s.hips], [T, ...s.hips]]),
    pelvis: track([[0, .01, w, 0], [.30, .08, w * .8, 0], [.62, .30, w * .55, .04], [.92, .28, w * .35, .06], [1.20, .30, w * .2, .05], [1.48, .16, -.10, .02], [1.82, ...s.pelvis], [T, ...s.pelvis]]),
    torso: track([[0, .02, w, 0], [.30, .22, w * .9, 0], [.62, .46, w * .6, .04], [.92, .60, w * .4, .14], [1.20, .74, w * .2, .18], [1.48, .46, -.05, .08], [1.90, ...s.torso], [T, ...s.torso]]),
    neck: track([[0, .05, w, 0], [.62, .36, w * .5, .02], [1.20, .52, w * .1, .12], [1.60, .16, 0, .02], [1.95, ...s.neck], [T, ...s.neck]]),
    head: track([[0, .10, w, 0], [.35, .42, w * .7, 0], [.92, .42, w * .2, .08], [1.25, .50, 0, .12], [1.65, .14, 0, 0], [2.05, ...s.head], [T, ...s.head]]),
    left: track([[0, ...L0], [.08, ...L0], [.26, (m.x + sx) / 2 + .06, sy + .16, (m.z + sz) / 2, .22, w * .6], [.46, sx, sy + FLAT, sz, 0, -.45], [1.42, sx, sy + FLAT, sz, .06, -.30], [1.60, sx - .10, fl + .16, sz + .22, .16, -.10], [1.82, h.x + .22, fl + .10, s.left[2] - .10, -.10, .02], [2.02, ...s.left], [T, ...s.left]]),
    right: track([[0, ...R0], [.50, ...R0], [.72, m.x - .22, .55, m.z - .10, .50, w * .8], [.92, sx - .24, fl + .20, sz + .02, .20, -.45], [1.12, h.x + .04, fl, h.z + .46, 0, -.20], [1.62, h.x + .02, fl, h.z + .46, 0, -.14], [1.80, (h.x + s.right[0]) / 2, fl + .08, (h.z + .46 + s.right[2]) / 2, -.15, -.10], [1.98, ...s.right], [T, ...s.right]]),
    poleL: track([[0, ...pole(.14)], [T, ...pole(.24)]]), poleR: track([[0, ...pole(-.14)], [T, ...pole(-.24)]]), door: track([[0, 0], [T, 0]]),
  };
}

export class Entry {
  /** seated: targets for the seated pose at rest, so the last key lands exactly on it. guest: she takes the passenger's seat. */
  constructor(seated, car = CARS[0], guest = false) {
    this.seconds = SECONDS; if (car.saddle) { const T = this.seconds = car.mount.time, rest = seated.hands[0][0], sat = car.mount.board ? 1.85 : 1.55; this.begin = .12; this.end = T - .12; this.quick = 1.7; this.tracks = mount(seated, car); this.hands = guest ? [[[.15, .55, 'rail'], [T - .75, T - .2, rest]], [[.22, .62, 'near'], [sat - .3, sat + .15, 'free'], [T - .75, T - .2, rest]]] : [[[.12, .50, 'bar']], [[.20, .62, 'near'], [sat - .25, sat + .30, 'bar']]]; this.moments = { latch: -1, slam: -1, seat: sat + .15 }; return; }
    if (car.copter) { const [l, r] = seated.hands; this.seconds = 2.5; this.begin = .08; this.end = 2.32; this.quick = 1.45; this.tracks = stepUp(seated, car); this.hands = [[[.30, .62, 'post'], [1.50, 1.98, l[0]]], [[1.60, 2.08, r[0]]]]; this.moments = { latch: -1, seat: 1.76, slam: -1 }; return; }
    this.tracks = (car.auto ? autoDoor : car.gull ? gullDoor : car.duck ? roofDoor : swingDoor)(seated, car);
    if (car.auto) { this.hands = [[[3.60, 4.20, 'lap']], [[2.75, 3.20, 'console'], [4.05, 4.60, 'lap']]]; this.moments = { latch: -1, seat: 3.62, slam: -1 }; this.begin = 1.30; this.end = 4.72; return; }
    // each hand: [start, end, what it reaches for]
    const rest = guest ? 'lap' : 'rim', steady = guest ? 'console' : 'rimTop';
    this.hands = car.gull
      ? [[[.10, .50, 'handle'], [1.12, 1.40, 'lift'], [2.02, 2.42, 'free'], [3.98, 4.32, 'pull'], [5.10, 5.62, rest]], [[2.80, 3.25, steady], [4.55, 5.00, rest]]]
      : [[[.12, .56, 'handle'], [1.28, 1.58, 'edge'], [4.02, 4.42, 'pull'], [5.10, 5.62, rest]], [[2.85, 3.30, steady], [4.55, 5.00, rest]]];
    this.moments = { latch: .64, seat: 3.62, slam: 5.06 }; this.begin = .46; this.end = 5.16;
  }
  /** Seconds of the motion that pass in one second. */
  pace(t) { if (this.quick) return this.quick; let i = 0; while (i < PACE.length - 2 && t >= PACE[i + 1][0]) i++; const [a, x] = PACE[i], [b, y] = PACE[i + 1]; return x + (y - x) * clamp((t - a) / (b - a), 0, 1); }
  sample(t, breath = 0) {
    const P = { turn: 0, breath }; for (const k in this.tracks) P[k] = this.tracks[k](t); if (P.poleL) P.poles = [P.poleL, P.poleR], P.seat = clamp((t - this.moments.seat + .55) / .5, 0, 1);
    P.door = P.door[0];
    P.hands = this.hands.map((list) => { let from = 'free', now = ['free', 'free', 1]; for (const [a, b, to] of list) { if (t >= a) now = [from, to, clamp((t - a) / (b - a), 0, 1)]; from = to; } return now[2] >= 1 ? [now[1], now[1], 1] : now; });
    return P;
  }
}
/** Shortest way round the car to a point, as a list of corners. All in the car's frame: [x, z]. */
export function wayRound(from, to, half = CARS[0].half) {
  const [w, l] = [half[0] + .38, half[1] + .38], corners = [[w + .08, l + .08], [-w - .08, l + .08], [-w - .08, -l - .08], [w + .08, -l - .08]];
  const clear = (a, b) => { for (let i = 1; i < 40; i++) { const t = i / 40, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (Math.abs(x) < w && Math.abs(z) < l) return false; } return true; };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (clear(from, to)) return [to];
  let best = null; const go = (at, path, cost, used) => { if (best && cost >= best.cost) return; if (clear(at, to)) { const c = cost + far(at, to); if (!best || c < best.cost) best = { cost: c, path: [...path, to] }; return; } corners.forEach((c, i) => { if (!used.includes(i) && clear(at, c)) go(c, [...path, c], cost + far(at, c), [...used, i]); }); };
  go(from, [], 0, []); return best?.path ?? [to];
}
export { smooth };
