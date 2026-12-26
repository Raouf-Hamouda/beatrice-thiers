// The drawing of a jewel builds itself: the bars take their place around the ring, the stone comes down on them, the
// chevrons open and the sapphires fall one by one. The pieces are cut out of the drawing itself, by SOURCE/dessins.py.
import { clamp, smooth } from './pli.js?v=078084ce';
const LENGTH = 4600, back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const START = { barre: p => p.n * 85, chevron: p => 1950 + p.n * 95, griffes: () => 1900, pierre: p => p.v === 'face' ? 1450 : 2650, goutte: p => 3150 + p.i * 230 };

export class Drawing {
  constructor(img, changed) {
    this.img = img; this.changed = changed; this.canvas = document.createElement('canvas'); this.canvas.className = 'trace'; this.age = 0;
    this.ready = Promise.all([fetch('/beatrice-thiers/dessin/pieces.json').then(r => r.json()), load('/beatrice-thiers/dessin/papier.webp'), load('/beatrice-thiers/dessin/pieces.webp')]).then(([plan, paper, atlas]) => {
      let drop = 0; for (const p of plan.pieces) { if (p.k === 'goutte') p.i = drop++; p.at = START[p.k](p); }
      Object.assign(this, { plan, paper, atlas }); img.closest('picture').after(this.canvas); this.draw(); changed();
    });
  }
  // Its frame may be cropped: the canvas follows the picture that lies under it.
  draw() {
    const { canvas, plan, img } = this; if (!plan) return;
    const box = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(box.width * d), H = Math.round(box.height * d); if (!W) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const x = canvas.getContext('2d'), k = Math.max(W / plan.w, H / plan.h), [px, py] = getComputedStyle(img).objectPosition.split(' ').map(n => parseFloat(n) / 100);
    x.setTransform(k, 0, 0, k, (W - plan.w * k) * px, (H - plan.h * k) * py); x.globalAlpha = 1; x.imageSmoothingQuality = 'high';
    x.drawImage(this.paper, 0, 0, plan.w, plan.h);
    const end = smooth(LENGTH - 500, LENGTH, this.age);
    if (end < 1) for (const p of plan.pieces) this.piece(x, p, this.age - p.at);
    if (end > 0 && img.complete && img.naturalWidth) { x.globalAlpha = end; x.drawImage(img, 0, 0, plan.w, plan.h); x.globalAlpha = 1; }
  }
  piece(x, p, t) {
    if (t <= 0) return;
    const [l, y, w, h] = p.b, cx = l + w / 2, cy = y + h / 2; let dx = 0, dy = 0, turn = 0, size = 1, veil = clamp(t / 260);
    if (p.k === 'barre') { const u = 1 - back(clamp(t / 620)), a = p.a * Math.PI / 180; dx = Math.sin(a) * 34 * u; dy = Math.cos(a) * 34 * u; turn = p.s * -.5 * u; }
    if (p.k === 'chevron') { const u = 1 - smooth(0, 1, t / 620); dx = -p.s * 26 * u; size = 1 - .12 * u; }
    if (p.k === 'pierre') { const u = 1 - back(clamp(t / 760)); dy = -58 * u; }
    if (p.k === 'goutte') { const q = clamp(t / 620), u = 1 - q * q * (q < 1 ? 1 : 1), hop = t > 620 ? Math.sin(clamp((t - 620) / 260) * Math.PI) * -5 : 0; dx = (437 - cx) * u; dy = (222 - cy) * u + hop; size = .55 + .45 * q; }
    x.save(); x.globalAlpha = veil; x.translate(cx + dx, cy + dy); x.rotate(turn); x.scale(size, size); x.drawImage(this.atlas, ...p.f, w, h, -w / 2, -h / 2, w, h); x.restore();
  }
  play() {
    if (this.played) return; this.played = true;
    this.ready.then(() => { const from = performance.now(), step = now => { this.age = clamp(now - from, 0, LENGTH); this.draw(); if (!this.canvas.isConnected) return; if (this.age < LENGTH) requestAnimationFrame(step); else this.changed(); }; requestAnimationFrame(step); }).catch(() => {});
  }
}
