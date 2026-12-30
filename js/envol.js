// The end of the home page, after the end of her film. The six planes of her emblem cross the night, beating like wings, and each
// beat leaves its lines behind: the flight itself draws a fan. In the middle the lines close one on the other, and are the emblem.
import { clamp, mix, smooth } from './pli.js?v=6b5f93b3';
import { Sign, attitude, edges, pose } from './signe.js?v=6b5f93b3';

const LAND = 5.0, OPEN = 1.6, SIGN = LAND + .25 + OPEN * .62, END = SIGN + 3.3;
const STEP = 1 / 25, LONG = 2.7, TRACES = Math.ceil(LONG / STEP) + 2;   // a line every so often, and how long it stays
const LIGHT = [.953, .937, .910];
// Its way: time, then place in shares of the section and size.
const WAY = [[-.8, -.30, .84, .62], [.0, -.11, .74, .62], [.9, .13, .60, .62], [1.8, .37, .60, .60], [2.7, .61, .56, .56], [3.45, .74, .47, .54], [4.15, .66, .41, .58], [5.0, .5, .46, .70], [6.0, .5, .46, .70]];

const between = (keys, t) => {   // a smooth way through places that are not evenly spaced in time
  let i = 1; while (i < keys.length - 3 && t > keys[i + 1][0]) i++;
  const [a, b, c, d] = [keys[i - 1], keys[i], keys[i + 1], keys[i + 2]], h = c[0] - b[0], u = clamp((t - b[0]) / h);
  return [1, 2, 3].map(n => { const m0 = (c[n] - a[n]) / (c[0] - a[0]) * h, m1 = (d[n] - b[n]) / (d[0] - b[0]) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[n] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[n] + (u3 - u2) * m1; });
};

export class Flight {
  constructor(root) { this.root = root; this.mark = root.querySelector('.embleme'); this.time = 0; }

  // Everything is made ready before it is seen.
  prepare() { return this.ready ||= this.gather().catch(() => false); }
  async gather() {
    const canvas = this.canvas = Object.assign(document.createElement('canvas'), { className: 'vol-final' }), gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return false;
    const card = gl.getExtension('WEBGL_debug_renderer_info'); if (/swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return false;
    canvas.addEventListener('webglcontextlost', () => this.finish(true));
    this.sign = new Sign(gl); this.sheet = this.sign.sheet(TRACES); this.measure(); await this.sign.ready; this.start(); this.draw(1); this.start(); return true;
  }
  start() { this.time = 0; this.traced = -STEP; this.landing = false; this.wait = 0; for (let i = 0; this.sheet && i < TRACES; i++) this.sign.keep(this.sheet, this.planes(0), -1e6, true); }

  // Measures are taken once, not at every image.
  measure() {
    const o = this.root.getBoundingClientRect(), m = this.mark.getBoundingClientRect(), w = this.w = o.width, h = this.h = o.height, k = m.width / 1812; if (!w) return;
    this.finest ??= 1; this.fine = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(6e6 / (w * h))) * this.finest); this.emblem = [m.left - o.left - 46 * k, m.top - o.top - 80 * k, k]; this.size = Math.min(h * .50, w * .56) / 410;
    const W = Math.round(w * this.fine), H = Math.round(h * this.fine); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.goal = edges(this.planes(END));
  }

  async play() {
    if (this.flying || this.over) return; const mine = this.flying = {};
    if (!await this.prepare()) return this.finish(true); if (this.flying !== mine) return;   // left while it was made ready
    const { root, canvas } = this; this.measure(); this.start(); this.draw(0); root.prepend(canvas); let last = performance.now(), late = 0;
    this.sizes?.disconnect(); this.sizes = new ResizeObserver(() => this.measure()); this.sizes.observe(root);
    const step = now => {
      if (!canvas.isConnected) return this.sizes.disconnect(); if (this.flying !== mine || this.over) return;
      const gap = now - last, dt = Math.min(gap, 50) / 1000; last = now; this.time += dt;   // a tab left and found again goes on where it was
      // Late several times: a little less fine, twice at most, never under one point for one point of the page.
      if (gap > 24 && gap < 300) { if (++late > 7 && this.finest > .6) { this.finest *= .78; late = 0; this.measure(); } } else late = Math.max(0, late - .25);
      this.draw(this.time); if (this.time > SIGN) root.classList.add('signee');
      if (this.time < END) requestAnimationFrame(step); else this.finish();
    };
    requestAnimationFrame(step);
  }
  // The lines of the emblem are now those of the page, and nothing is drawn any more.
  finish(plain) { this.over = true; this.plain ||= plain; this.root.classList.add('signee', 'posee'); requestAnimationFrame(() => this.over && this.canvas?.remove()); }
  // It has gone out of the window: the next time it starts from its first image.
  rest() { if (!this.flying || this.plain) return; this.flying = this.over = false; this.sizes?.disconnect(); this.canvas?.remove(); this.root.classList.remove('signee', 'posee'); }
  leave() { this.over = true; this.sizes?.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }

  // Where the six planes are at time t. Slow, wide strokes, quicker down than up, that die down as it lands.
  planes(t) {
    const { w, h, emblem } = this, s = Math.min(t, LAND + .6), [x, y, k] = between(WAY, s), [ax, ay] = between(WAY, s - .09), [bx, by] = between(WAY, s + .09), vx = (bx - ax) / .18 * w / h, vy = (by - ay) / .18, calm = smooth(LAND - 1.1, LAND, t), u = clamp((t - LAND - .25) / OPEN), open = u * u * u * (u * (u * 6 - 15) + 10);
    const beat = late => { const p = (s - late) * 1.28 * 2 * Math.PI; return mix(.34 + .92 * Math.sin(p + .42 * Math.sin(p)), .16, calm) * (1 - open); };
    const aim = clamp(Math.atan2(vx, -vy + .42), -1.3, 1.3) * (1 - calm), turn = attitude(aim, mix(.86, .20, calm) * (1 - open), clamp(vx * .7, -.6, .6) * (1 - calm)), heart = [emblem[0] + 952.5 * emblem[2], emblem[1] + 675 * emblem[2]];
    return pose({ at: [mix(x * w, heart[0], open), mix(y * h - Math.sin(beat(.05)) * 22 * this.size * (1 - calm), heart[1], open)], size: this.size * k, turn, beat, open, emblem });
  }

  draw(t) {
    const { gl, w, h, fine, sign, sheet } = this, close = smooth(LAND - .15, LAND + .25 + OPEN * .92, t), o = { window: [w, h], pixels: fine, ink: LIGHT };
    while (this.traced + STEP <= Math.min(t, LAND + .1)) { this.traced += STEP; sign.keep(sheet, this.planes(this.traced), this.traced, true); }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // The lines it leaves. They fade with time; when it lands they come back to it and close like a fan.
    if (close < 1) sign.draw(sheet, { ...o, now: Math.min(t, LAND) + Math.max(0, t - LAND) * .35, long: LONG, gather: close * close * (3 - 2 * close), goal: this.goal, wide: .36, veil: .50 * (1 - smooth(.42, .90, close)), solid: .016, paper: LIGHT, dark: [.45, .55, .60] });
    sign.show(this.planes(t), { ...o, wide: .55, veil: 1, solid: .78 * (1 - smooth(LAND + .5, LAND + .25 + OPEN * .88, t)), paper: LIGHT, dark: [.20, .27, .31] });
  }
}
