import { OneEuroBank } from './filters.js';

// Small camera preview with the tracked points drawn on top.
const POSE_LINES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
  [15, 17], [15, 19], [17, 19], [16, 18], [16, 20], [18, 20],
];
const HAND_LINES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];

export class Preview {
  constructor(canvas, placeholder) {
    this.canvas = canvas;
    this.placeholder = placeholder;
    this.ctx = canvas.getContext('2d');
    this.points = new Map();
  }

  _stable(key, points, time) {
    if (!points?.length) { this.points.delete(key); return points; }
    let group = this.points.get(key);
    if (!group || group.bank.size !== 2 * points.length || time - group.time > 0.25) {
      const bank = new OneEuroBank(2 * points.length);
      bank.setParams(2.4, 25, 0.0022);
      group = { bank, scratch: new Float64Array(2 * points.length) };
      this.points.set(key, group);
    }
    if (group.source !== points) {
      points.forEach((p, i) => { group.scratch[i * 2] = p.x; group.scratch[i * 2 + 1] = p.y; });
      const xy = group.bank.filter(group.scratch, time);
      group.landmarks = points.map((p, i) => ({ ...p, x: xy[i * 2], y: xy[i * 2 + 1] }));
      group.source = points;
      group.time = time;
    }
    return group.landmarks;
  }

  draw(video, result, { mirror, landmarks, active, steady }) {
    const c = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(c.clientWidth * dpr);
    const ch = Math.round(c.clientHeight * dpr);
    if (c.width !== cw || c.height !== ch) {
      c.width = cw;
      c.height = ch;
    }
    const ctx = this.ctx;
    this.placeholder.classList.toggle('hidden', active);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    if (!active || !video.videoWidth) { this.points.clear(); return; }

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(cw / vw, ch / vh);
    const dw = vw * scale;
    const dh = vh * scale;
    const ox = (cw - dw) / 2;
    const oy = (ch - dh) / 2;
    if (mirror) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, ox, oy, dw, dh);
    if (!landmarks || !result) { this.points.clear(); return; }
    if (!steady) this.points.clear();
    const time = performance.now() / 1000;
    if (steady && !result.pose) this.points.delete('pose');
    if (steady && !result.face) this.points.delete('face');

    const X = (p) => ox + p.x * dw;
    const Y = (p) => oy + p.y * dh;
    const lines = (pts, pairs, color, width, minVis = 0) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width * dpr;
      ctx.beginPath();
      for (const [a, b] of pairs) {
        const pa = pts[a];
        const pb = pts[b];
        if (!pa || !pb) continue;
        if ((pa.visibility ?? 1) < minVis || (pb.visibility ?? 1) < minVis) continue;
        ctx.moveTo(X(pa), Y(pa));
        ctx.lineTo(X(pb), Y(pb));
      }
      ctx.stroke();
    };
    const dots = (pts, color, r, step = 1, minVis = 0) => {
      ctx.fillStyle = color;
      for (let i = 0; i < pts.length; i += step) {
        const p = pts[i];
        if ((p.visibility ?? 1) < minVis) continue;
        ctx.fillRect(X(p) - r, Y(p) - r, r * 2, r * 2);
      }
    };

    if (result.pose) {
      const pose = steady ? this._stable('pose', result.pose.landmarks, time) : result.pose.landmarks;
      lines(pose, POSE_LINES, 'rgba(124,140,255,0.9)', 2, 0.4);
      dots(pose.slice(11), 'rgba(255,255,255,0.9)', 1.6 * dpr, 1, 0.4);
    }
    for (const [i, hand] of (result.hands ?? []).entries()) {
      const k = hand.label && result.hands.filter((h) => h.label === hand.label).length === 1 ? hand.label : String(i);
      const pts = steady ? this._stable('hand:' + k, hand.landmarks, time) : hand.landmarks;
      lines(pts, HAND_LINES, 'rgba(61,220,151,0.95)', 1.5);
    }
    if (result.face) dots(steady ? this._stable('face', result.face.landmarks, time) : result.face.landmarks, 'rgba(255,200,90,0.8)', 0.7 * dpr, 4);
  }
}
