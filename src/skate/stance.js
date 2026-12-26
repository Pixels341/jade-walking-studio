// How somebody stands on a skateboard, as a row of numbers for the body (see prone.js): sideways, knees bent, arms out.
// The board points along z, the left foot stands in front and the chest looks to -x. dir: 1 rolling towards +z, -1 towards -z, in between while turning round.
import { F } from '../prone.js';

const { PI, abs, cos, max, min, sin, sign } = Math, mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x); }, SIDE = PI / 2;
/** Height of the deck over the ground. */
export const TOP = .112;
/** p: { dir, crouch 0..1, push 0..1 with kick 0..1 (where the foot is), lean -1..1, air, tuck, grab, slide 0..1, size, t }. Gives { row, toes: [left, right] }. */
export function stance({ dir = 1, crouch = .2, push = 0, kick = 0, lean = 0, air = 0, tuck = 0, grab = 0, slide = 0, size = 1, t = 0 }) {
  const board = TOP / size, w = push, ahead = sign(dir) || 1, sway = .012 * sin(t * 2.3), down = crouch, hipY = .845 - .37 * down + board - .02 * w, back = .055 + .17 * down, lift = .10 * tuck, x = (v) => v;
  // the foot that pushes: off the toe side of the board, down in front, along the ground, and back on
  const bi = ahead > 0 ? 1 : 0, feet = [{ x: .055, y: .10 + board, z: .215, yaw: -SIDE + .34 * max(0, dir) }, { x: .055, y: .10 + board, z: -.215, yaw: -SIDE - .34 * max(0, -dir) }], b = feet[bi], f = feet[1 - bi]; let foot = 0;
  if (w > .001) {
    const q = kick, home = { x: b.x, y: b.y, z: b.z }; let g; if (q < .2) { const u = soft(q / .2); g = { x: mix(home.x, -.17, u), y: mix(home.y, .10, u) + .07 * sin(PI * u), z: mix(home.z, .16 * ahead, u) }; } else if (q < .56) { const u = (q - .2) / .36; g = { x: -.17, y: .10 + .05 * max(0, u - .75) * 4, z: mix(.16, -.52, u) * ahead }; foot = .75 * max(0, u - .55) / .45; } else { const u = soft((q - .56) / .44); g = { x: mix(-.17, home.x, u ** 1.6), y: mix(.15, home.y, u) + .16 * sin(PI * u), z: mix(-.52 * ahead, home.z, u) }; foot = .75 * (1 - u); }
    for (const n of ['x', 'y', 'z']) b[n] = mix(b[n], g[n], w); const on = q < .56 ? min(1, q / .15) : 1 - soft((q - .56) / .44); b.yaw = mix(b.yaw, -SIDE + 1.45 * ahead, w * on); f.yaw = mix(f.yaw, -SIDE + 1.05 * ahead, w); f.z = mix(f.z, .17 * ahead, w); f.x = mix(f.x, .03, w);
  }
  for (const s of feet) { s.y += lift; s.z *= 1 + .10 * tuck; }
  const turn = dir * mix(.34, 1.12, w), hips = [.12 + .50 * down - .20 * lean + .10 * w, -SIDE + turn * .8, 0], chest = [.20 + .80 * down - .16 * lean + .22 * w, -SIDE + dir * mix(.62, 1.30, w) - .12 * slide, 0], head = [.06 + .16 * down, -SIDE + dir * mix(1.28, 1.52, w), 0];
  const hip = [mix(back, .03, w) + .11 * lean + sway * .5, hipY + lift * .4, .05 * w * ahead];
  // hands: out for balance, one down to the edge of the board for a grab, swinging along while pushing
  const spread = max(air, slide), out = mix(.40, .60, spread), high = hipY + mix(.16, .34, spread) - .06 * down, swing = w * sin((kick - .2) * 2 * PI) * .16, hand = (e) => ({ x: -.13 - .06 * down + .05 * spread - (e * ahead > 0 ? swing : -swing) * .4, y: high + (e * lean > 0 ? .02 : 0) + sway * e, z: e * out * mix(1, .72, w) + swing * .5 }), hands = [hand(1), hand(-1)];
  if (grab > .001) { const h = hands[bi], u = soft(grab); h.x = mix(h.x, -.15, u); h.y = mix(h.y, board + .03 + lift, u); h.z = mix(h.z, -.03 * ahead, u); const o = hands[1 - bi]; o.y = mix(o.y, high + .32, u); o.z = mix(o.z, ahead * .55, u); }
  // knees over the toes, a little apart
  const knee = (e, i) => { const own = i === bi ? w : 0; return [mix(-1, -.35, i === bi ? own : w * .7), .1, e * .30 + ahead * (i === bi ? own : w * .7) * 1.0]; }, K = [knee(1, 0), knee(-1, 1)], S = [1, -1];
  const row = F({ hip: hip.map(x), hips, chest, head, feet: feet.map((s, i) => [S[i] * s.x, s.y, s.z, i === bi ? foot * w : 0, 0]), knees: K.map((k, i) => [S[i] * k[0], k[1], k[2], 0]), hands: hands.map((h, i) => [S[i] * h.x, h.y, h.z, 0]), elbows: S.map((e, i) => [e * .75, -.65, S[i] * .45, 0]), fist: .22 + .5 * grab }); void abs; void cos; return { row, toes: feet.map((s) => s.yaw) };
}
