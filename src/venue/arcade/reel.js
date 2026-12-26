// The camera work for bowling: which shot follows which. Pure numbers, seen from the bowler: [to the right, height over the lane, down the lane from the foul line].
// Every throw gets another take: how the run-up is filmed, how the ball is followed, how the pins fall; and a strike or a spare is shown again, slowly, from a third side.
const { sin, cos, min, max, abs, sign } = Math, clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const TAKES = [{ run: 'behind', ball: 'chase', hit: 'low' }, { run: 'arc', ball: 'glide', hit: 'beside' }, { run: 'behind', ball: 'ride', hit: 'inside' }, { run: 'arc', ball: 'lead', hit: 'top' }], CALM = { run: 'behind', ball: 'ride', hit: 'beside' }, AGAIN = ['back', 'inside', 'low', 'top'];
/** Where the ball is when the camera turns to the pins, and where time slows down before they are hit. */
export const TURN_TO = 15.0, SLOW_FROM = 16.3, PACE = .27;
/** n: which throw of this game. calm: for whoever wants less motion. */
export const take = (n, calm = false) => (calm ? CALM : TAKES[n % TAKES.length]);
/** From where a hit is shown again: never from where it was just seen. */
export const again = (n, hit) => { const L = AGAIN.filter((k) => k !== hit); return L[n % L.length]; };
/** How fast time goes: it holds its breath just before the pins, and the hit itself comes at full speed. */
export const pace = (z, struck) => (struck || z > 19.1 ? 1 : 1 - .60 * ease((z - SLOW_FROM) / .6));

/** u: side: the side without the ball return (1 or -1), x, z: the ball, px, pz: the bowler's feet, aim: where the bowler stands to the side, room: whether there is a free lane on that side, t: seconds in this shot, q: power that builds up (0 to 1). */
export const SHOTS = {
  // ---- the bowler
  aim: (u) => ({ p: [u.aim * .6 + .62, 1.72 - .20 * u.q, -4.15 + .50 * u.q], t: [u.aim * .3 + .12, .72, 7.5], fov: 47 - 6 * u.q, quick: 4.5, soft: 2.2, blend: 1.4 }),
  behind: (u) => { const k = ease(u.t); return { p: [u.aim * .6 + mix(.62, .50, k), mix(1.52, 1.06, k), -3.65 + (u.pz + 2.05) * .80], t: [u.aim * .35 + .06, mix(.72, .42, k), mix(7.5, 5.2, k)], fov: mix(42, 52, k), quick: 5.5, soft: 3.4, blend: .7 }; },
  arc: (u) => { const k = ease(u.t / .95), far = u.room ? 1.85 : 1.02; return { p: [u.side * mix(.90, far, k), mix(1.42, .62, k), mix(-3.3, u.room ? .35 : .75, k)], t: [u.px + .10, mix(1.0, .74, k), mix(u.pz + .2, u.pz + .55, k)], fov: mix(47, u.room ? 52 : 60, k), quick: 6, soft: 4.4, blend: .55 }; },
  // ---- the ball on its way
  chase: (u) => { const k = ease((u.z - 1.2) / 3.4), f = ease((u.z - 9) / 6); return { p: [clamp(u.x * .8 + u.side * mix(.90, .24, k), -1.04, 1.04), mix(.74, .38, k), u.z - mix(1.35, 1.62, k)], t: [u.x * mix(.7, .4, f), mix(.20, .17, f), u.z + 3], fov: 60, roll: u.side * .030 * k, quick: 9, soft: 5, blend: .7 }; },
  glide: (u) => { const k = ease((u.z - 8) / 5.5); return { p: [u.side * mix(.86, .62, k), mix(.25, .46, k), u.z + mix(1.45, -1.5, k)], t: [u.x * mix(1, .5, k), .15, u.z + mix(0, 3, k)], fov: mix(56, 52, k), quick: 9, soft: 5.5, blend: .6 }; },
  lead: (u) => ({ p: [u.side * .30, .40, u.z + 2.7], t: [u.x * .5 + u.px * .4, .62, u.z - 2.1], fov: 46, quick: 9, soft: 6, blend: .5 }),
  ride: (u) => { const at = clamp(u.z - 3, -3, 14.4), k = clamp(u.z / 15, 0, 1); return { p: [mix(.80, -.42, ease((at - .4) / 8)), mix(1.56, .86, k), at], t: [u.x * .6 * (1 - k * .6), mix(.26, .18, k), min(18.7, max(u.z + 2.6, 4.6))], fov: 46, quick: 5, soft: 3.4, blend: .9 }; },
  // ---- the pins; s: the side the ball does not come along
  beside: (u) => ({ p: [u.s * (.62 - .06 * u.t), .84 + .02 * u.t, 16.30 + .12 * u.t], t: [0, .20, 18.68], fov: 45, quick: 4, soft: 3.4, blend: .7 }),
  low: (u) => ({ p: [u.s * .64, .16, 16.72 + .10 * u.t], t: [0, .25, 18.66], fov: 46, roll: -u.s * .035, quick: 5, soft: 3.8, blend: .7 }),
  inside: (u) => ({ p: [u.s * .70, .37 + .03 * u.t, 17.94 + .03 * u.t], t: [-u.s * .12, .16, 18.80], fov: 62, quick: 5, soft: 3.8, blend: .7 }),
  top: (u) => ({ p: [0, .925, 18.10 + .03 * u.t], t: [0, .02, 18.74], fov: 80, quick: 5, soft: 3.8, blend: .7 }),
  back: (u) => ({ p: [u.s * mix(.30, .12, ease(u.t / 3)), .60, 19.62 - .05 * u.t], t: [0, .24, 14.5], fov: 62, quick: 5, soft: 4, blend: .5 }),
  // ---- before and after
  intro: (u) => { const k = ease(u.t / 2.4); return { p: [mix(.92, -.18, k), mix(.22, .40, k), mix(16.3, 16.0, k)], t: [mix(.14, -.02, k), .22, 18.6], fov: 42, quick: 3, soft: 2.6 }; },
  face: (u) => { const k = ease(u.t / 2.2), x = u.px + u.side * mix(.95, .15, k); return { p: [u.room ? x : clamp(x, -1.06, 1.06), mix(1.02, 1.30, k), u.pz + mix(2.25, 2.0, k)], t: [u.px, 1.22, u.pz], fov: 45, quick: 5, soft: 3, blend: .6 }; },
};
export const shot = (name, u) => ({ ...SHOTS[name](u), kind: name });
