// The end of her film. A butterfly of folded paper crosses the night, flaps, glides, slows down over the middle of the page,
// and its wings unfold until they are the lines of her emblem. Every pleat is a small plane in space, with its own light.
import { clamp, mix, smooth } from './pli.js?v=0ca84380';

// A wing is made of three leaves. Each has its angles (degrees above the horizontal), its reach, and the triangle of the emblem
// it becomes: point, two ends, strength of the line. Units are those of the emblem.
const LEAVES = [
  { from: -14, to: -70, reach: 236, late: .012, lead: .16, goal: [[1104, 675], [1704, 606], [1649, 748], .45] },
  { from: 30, to: -18, reach: 276, late: .006, lead: .08, goal: [[1184, 675], [1706, 603], [1849, 697], 1] },
  { from: 70, to: 26, reach: 366, late: 0, lead: 0, goal: [[1132, 676], [1614, 543], [1649, 655], .65] },
];
const PLEATS = 8, HEART = [952, 675], LAND = 4.1, OPEN = 1.55, LIGHT = [-.42, .66, .62], RAD = Math.PI / 180;
const curve = (k, u) => { const i = clamp(Math.floor(u), 0, k.length - 2), f = u - i, [a, b, c, d] = [-1, 0, 1, 2].map(n => k[clamp(i + n, 0, k.length - 1)]); return [0, 1, 2].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f * f)); };

export class Flight {
  constructor(root) {
    this.root = root; this.mark = root.querySelector('.embleme'); this.canvas = document.createElement('canvas'); this.canvas.className = 'vol-final'; this.dust = [];
  }
  play() {
    this.root.append(this.canvas); const from = performance.now(); let last = from, t = 0;
    const step = now => {
      if (!this.canvas.isConnected) return;
      t += Math.min(now - last, 50) / 1000; const dt = Math.min(now - last, 50) / 1000; last = now;   // a tab left and found again goes on where it was
      this.draw(t, dt);
      if (t > LAND + OPEN * .62) this.root.classList.add('signee');
      if (t < LAND + OPEN + .9) requestAnimationFrame(step); else { this.root.classList.add('posee'); requestAnimationFrame(() => this.canvas.remove()); }
    };
    requestAnimationFrame(step);
  }

  // The beat of the wings: quick strokes, then a glide with the wings held open, then slower and slower strokes to land.
  // Down is quicker than up. `s` is a time in seconds; the answer is the angle of the wing above the horizontal.
  beat(s) {
    const strokes = s < 1.25 ? s * 4.6 : s < 1.85 ? 5.75 + (s - 1.25) * .75 : s < 3.1 ? 6.2 + (s - 1.85) * 4.3 : 11.575 + (s - 3.1) * 3.5 - Math.pow(Math.max(0, s - 3.1), 2) * .9;
    const hold = 1 - .78 * smooth(1.2, 1.5, s) * (1 - smooth(1.7, 1.95, s)), calm = 1 - smooth(LAND - .75, LAND + .05, s), p = strokes * 2 * Math.PI;
    return mix(.10, .44 + .66 * hold * Math.sin(p + .42 * Math.sin(p)), calm) ;
  }
  // Where it is: the way over the page, lifted a little at each stroke.
  where(s, w, h) {
    const l = HEART[0] - w / 2, t = HEART[1] - h * .5, way = [[l - 420, t + h * .60, .62], [l + w * .15, t + h * .74, .80], [l + w * .45, t + h * .66, 1.02], [l + w * .76, t + h * .46, 1.24], [l + w * .80, t + h * .38, 1.3], [l + w * .64, t + h * .36, 1.26], [HEART[0] + 30, HEART[1] - 90, 1.2], [HEART[0], HEART[1], 1.14]];
    const u = clamp(s / LAND), [x, y, k] = curve(way, (1 - Math.pow(1 - u, 1.55) * (1 - .18 * u)) * (way.length - 1));
    return [x, y - 17 * Math.sin(this.beat(s - .07) * 1.5) * (1 - smooth(LAND - .5, LAND, s)), k];
  }

  draw(t, dt) {
    const { canvas, root } = this, d = Math.min(devicePixelRatio || 1, 2), W = root.clientWidth, H = root.clientHeight;
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const o = root.getBoundingClientRect(), m = this.mark.getBoundingClientRect(), k = m.width / 1812, x = canvas.getContext('2d'), w = W / k, h = H / k;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, canvas.width, canvas.height); x.setTransform(k * d, 0, 0, k * d, (m.left - o.left - 46 * k) * d, (m.top - o.top - 80 * k) * d); x.lineJoin = 'round'; this.px = 1 / k;
    const s = Math.min(t, LAND), [cx, cy, size] = this.where(s, w, h), [ax, ay] = this.where(Math.max(0, s - .06), w, h), [bx, by] = this.where(Math.min(LAND, s + .06), w, h), vx = (bx - ax) / .12, vy = (by - ay) / .12, calm = smooth(LAND - 1.0, LAND, t);
    // It leans into its way, and stands up again to land.
    const turn = clamp(vx / 1500, -1, 1) * .82 * (1 - calm) + Math.sin(t * 2.1) * .05 * (1 - calm), bank = clamp((vx * .5 + vy) / 1900, -.5, .5) * (1 - calm), tilt = mix(.58, .14, calm);
    const see = ([X, Y, Z]) => { const c = Math.cos(tilt), n = Math.sin(tilt), q = X * Math.cos(bank) + Z * Math.sin(bank), z = Z * Math.cos(bank) - X * Math.sin(bank), y = Y * c + z * n, e = z * c - Y * n, p = 1500 / (1500 - e * size), a = Math.cos(turn), b = Math.sin(turn); return [cx + (q * a + y * b) * size * p, cy + (q * b - y * a) * size * p, e]; };
    this.scatter(x, t, dt, cx, cy, size);
    const faces = [];
    for (const side of [-1, 1]) for (const [n, leaf] of LEAVES.entries()) this.leaf(faces, leaf, n, side, t, see, { cx, cy, size });
    // The far wing first. Inside a wing the leaves lie on one another like tiles.
    faces.sort((a, b) => a.depth - b.depth);
    for (const f of faces) f.paint(x);
    this.body(x, t, see, size);
  }

  leaf(faces, { from, to, reach, late, lead, goal }, n, side, t, see, { cx, cy }) {
    const u = smooth(0, 1, clamp((t - LAND - lead) / OPEN)), lift = this.beat(Math.min(t, LAND + 1) - late), tip = this.beat(Math.min(t, LAND + 1) - late - .014), close = 1 - .10 * Math.max(0, Math.sin(lift)), space = [], flat = [];
    const [[gx, gy], p1, p2, strength] = goal, point = (r, a, rise, angle) => { const X = r * Math.cos(a), Y = r * Math.sin(a); return [side * (X * Math.cos(angle) - rise * Math.sin(angle)), Y, X * Math.sin(angle) + rise * Math.cos(angle)]; };
    const hinge = (from + to) / 2 * RAD, root3 = point(9, hinge, 0, lift), root2 = see(root3), ex = side > 0 ? gx : 2 * HEART[0] - gx, inner = [mix(root2[0], ex, u), mix(root2[1], gy, u)];
    for (let j = 0; j <= PLEATS; j++) {
      const f = j / PLEATS, a = (mix(from, to, f) * close + (n === 2 ? 3 : 0)) * RAD, r = reach * (n === 2 ? .80 + .20 * Math.sin(Math.PI * Math.pow(f, .55)) : n === 1 ? .90 + .10 * Math.sin(Math.PI * f) : .80 + .20 * Math.sin(Math.PI * Math.pow(f, 1.25))) * (j % 2 ? .972 : 1), rise = (j % 2 ? 1 : -1) * r * .052 * (1 - u), q = point(r, a, rise, mix(lift, tip, .8)), s = see(q); space.push(q);
      // From a pleat in space to a point of the emblem: it turns around its hinge while it stretches.
      const tx = side * (mix(p1[0], p2[0], f) - gx), ty = mix(p1[1], p2[1], f) - gy, sx = side * (s[0] - root2[0]), sy = s[1] - root2[1], a0 = Math.atan2(sy, sx), a1 = Math.atan2(ty, side * tx), r0 = Math.hypot(sx, sy), r1 = Math.hypot(tx, ty), A = mix(a0, a1, u), R = mix(r0, r1, u);
      flat.push([inner[0] + side * Math.cos(A) * R, inner[1] + Math.sin(A) * R]);
    }
    const paper = 1 - smooth(.42, .96, u), depth = space.reduce((z, q) => z + see(q)[2], 0) / space.length, px = this.px;
    const paint = x => {
      if (paper > 0) for (let j = 0; j < PLEATS; j++) {
        const [a, b] = [space[j], space[j + 1]], N = [(a[1] - root3[1]) * (b[2] - root3[2]) - (a[2] - root3[2]) * (b[1] - root3[1]), (a[2] - root3[2]) * (b[0] - root3[0]) - (a[0] - root3[0]) * (b[2] - root3[2]), (a[0] - root3[0]) * (b[1] - root3[1]) - (a[1] - root3[1]) * (b[0] - root3[0])], l = Math.hypot(...N) || 1, facing = N[2] < 0 ? -1 : 1;
        const lit = clamp((N[0] * LIGHT[0] + N[1] * LIGHT[1] + N[2] * LIGHT[2]) / l * facing), glow = mix(clamp(.34 + .80 * Math.pow(lit, 1.3)), .95, u * .6), tone = g => `rgb(${mix(112, 255, g) | 0},${mix(122, 253, g) | 0},${mix(136, 248, g) | 0})`;
        // Paper is darker near the hinge, where the folds are close, and lets a little light through at its edge.
        const mid = [(flat[j][0] + flat[j + 1][0]) / 2, (flat[j][1] + flat[j + 1][1]) / 2], g = x.createLinearGradient(...inner, ...mid); g.addColorStop(0, tone(glow * .58)); g.addColorStop(.32, tone(glow * .90)); g.addColorStop(1, tone(Math.min(1, glow * 1.06)));
        x.globalAlpha = paper * mix(.97, .5, smooth(.1, .6, u)); x.fillStyle = x.strokeStyle = g; x.lineWidth = px * .5; x.beginPath(); x.moveTo(...inner); x.lineTo(...flat[j]); x.lineTo(...flat[j + 1]); x.closePath(); x.fill(); if (u < .1) x.stroke();
      }
      if (paper > 0) {
        x.globalAlpha = paper * .85; x.strokeStyle = '#d8b56c'; x.lineWidth = px * .9; x.beginPath(); flat.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](...p)); x.stroke();
        x.globalAlpha = paper * .5; x.strokeStyle = '#ffffff'; x.lineWidth = px * .5; x.beginPath(); for (let j = 1; j < PLEATS; j += 2) { x.moveTo(...inner); x.lineTo(...flat[j]); } x.stroke();
      }
      const line = smooth(.30, .92, u) * strength; if (line > 0) { x.globalAlpha = line; x.strokeStyle = '#f3efe8'; x.lineWidth = px * 1.25; x.beginPath(); x.moveTo(...inner); x.lineTo(...flat[0]); x.lineTo(...flat[PLEATS]); x.closePath(); x.stroke(); }
      x.globalAlpha = 1;
    };
    faces.push({ depth: depth + n * .001, paint });
  }

  // A thin body of gold with its two antennae. It goes back into the paper as the wings part.
  body(x, t, see, size) {
    const o = 1 - smooth(LAND + .02, LAND + .42, t); if (o <= 0) return;
    const px = this.px, head = see([0, 58, 6]), tail = see([0, -74, 2]), mid = see([0, 4, 10]), r = 7.5 * size, a = Math.atan2(tail[1] - head[1], tail[0] - head[0]), g = x.createLinearGradient(mid[0] - Math.sin(a) * r, mid[1] + Math.cos(a) * r, mid[0] + Math.sin(a) * r, mid[1] - Math.cos(a) * r);
    g.addColorStop(0, '#6e4c17'); g.addColorStop(.42, '#d9b061'); g.addColorStop(.62, '#fff1c9'); g.addColorStop(1, '#a87a30');
    x.globalAlpha = o; x.strokeStyle = '#d8b56c'; x.lineWidth = Math.max(px * .8, 2.2); x.lineCap = 'round';
    for (const s of [-1, 1]) { const sway = Math.sin(t * 5 + s) * 4, c = see([s * 12, 104, 16]), e = see([s * 46 + sway, 138, 26]); x.beginPath(); x.moveTo(...head.slice(0, 2)); x.quadraticCurveTo(c[0], c[1], e[0], e[1]); x.stroke(); x.fillStyle = '#ecd092'; x.beginPath(); x.arc(e[0], e[1], Math.max(px * 1.1, 3.6), 0, 7); x.fill(); }
    x.fillStyle = g; x.beginPath(); x.moveTo(...head.slice(0, 2)); const n = [Math.sin(a) * r, -Math.cos(a) * r], at = f => [mix(head[0], tail[0], f), mix(head[1], tail[1], f)], [p, q] = [at(.12), at(.45)];
    x.bezierCurveTo(p[0] + n[0] * 1.2, p[1] + n[1] * 1.2, q[0] + n[0] * 1.1, q[1] + n[1] * 1.1, tail[0], tail[1]); x.bezierCurveTo(q[0] - n[0] * 1.1, q[1] - n[1] * 1.1, p[0] - n[0] * 1.2, p[1] - n[1] * 1.2, head[0], head[1]); x.fill(); x.globalAlpha = 1;
  }

  // A little gold comes off the wings and falls behind it.
  scatter(x, t, dt, cx, cy, size) {
    this.owed = (this.owed || 0) + dt * (t < LAND ? 13 : t < LAND + .5 ? 34 : 0);
    while (this.owed > 1) { this.owed--; const a = Math.random() * 6.3, r = Math.random() * 170 * size; this.dust.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * .6, vx: (Math.random() - .5) * 40, vy: 10 + Math.random() * 30, age: 0, life: .9 + Math.random() * 1.1, r: .5 + Math.random() * .8, f: Math.random() * 6 }); }
    this.dust = this.dust.filter(p => (p.age += dt) < p.life);
    for (const p of this.dust) { p.x += (p.vx + Math.sin(p.age * 4 + p.f) * 22) * dt; p.y += p.vy * dt; const q = p.age / p.life; x.globalAlpha = Math.sin(Math.PI * q) * (.45 + .4 * Math.sin(p.age * 14 + p.f)); x.fillStyle = '#f0d79c'; x.beginPath(); x.arc(p.x, p.y, p.r * this.px, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
}
