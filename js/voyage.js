// The journey that opens the home page: through the opening of the Castle ring, into the garden of her film. Every
// plant stands on its own there and sways; the moth flies among them, and opens its wings to leave.
import { clamp, mix, smooth } from './pli.js?v=46635106';

const END = 1.32;   // how far the camera goes: the ring stands at 1
// The drawings: size in the units of her film, and where the stem starts.
const KINDS = { 'feuille-a': [317.1, 496.7, .4841, .3322], 'feuille-b': [232.9, 453.8, .4315, .2689], 'feuille-c': [190.8, 326.7, .6157, .2602], 'anemone-1': [189.2, 462.5, .5419, .2184], 'anemone-2': [195, 422.5, .5308, .2391], 'anemone-3': [199.2, 504.6, .5347, .2041] };
// Where they stand in the film: drawing, foot of the head, size, mirrored, light, depth from 0, far, to 1, near.
const GARDEN = [
  ['feuille-a', 1162, 187, .95, 0, .70, .10], ['feuille-a', 449, 205, .94, 1, .74, .14], ['feuille-b', 721, 353, .95, 1, .72, .18], ['feuille-b', 1424, 365, .98, 0, .74, .20], ['feuille-a', 1530, 516, 1, 0, .70, .24],
  ['feuille-b', 1010, 298, 1, 0, .86, .36], ['feuille-a', 911, 187, 1, 0, 1, .42], ['feuille-a', 592, 291, .93, 0, .97, .46], ['feuille-a', 1278, 283, .94, 0, .98, .50], ['anemone-1', 1152, 381, 1, 0, 1, .54],
  ['feuille-a', 381, 402, 1, 0, 1, .56], ['feuille-b', 1157, 682, .98, 1, .82, .58], ['feuille-a', 787, 488, 1, 0, 1, .62], ['feuille-b', 942, 510, .92, 0, 1, .66], ['anemone-3', 1314, 537, 1, 0, 1, .70],
  ['feuille-a', 338, 575, .93, 0, .90, .72], ['anemone-2', 657, 571, 1, 0, 1, .78], ['feuille-c', 1419, 713, 1, 0, 1, .82], ['feuille-b', 860, 714, .98, 0, 1, .88], ['feuille-a', 482, 725, .80, 0, 1, .94],
];
// The way of the moth among the flowers, a loop.
const WAY = [[260, 414], [440, 330], [642, 444], [766, 300], [981, 250], [1238, 300], [1400, 400], [1330, 600], [1160, 540], [1010, 640], [820, 590], [600, 440], [420, 520]], LAP = 17000;
// Among the pine cones, in shares of the window, and through the ring, in shares of the ring.
const AMONG = [[.16, .60], [.30, .56], [.44, .50], [.58, .44], [.74, .40], [.86, .46], [.78, .56], [.60, .58], [.42, .64], [.26, .68]];
const THROUGH = [[-.42, .55], [-.12, .72], [.22, .66], [.55, .52], [.86, .40], [1.25, .22], [1.40, .50], [1.05, .95], [.50, 1.10], [-.10, 1.02]];
// The drawings of the second scene, in the units of her film.
const PINES = { 'branche-1': [999, 430], 'branche-2': [648, 280], lotus: [385, 274], palmes: [921, 470] };
const TURNS = 12;   // the angles of a diamond, over a quarter of a turn
const chance = n => [1, 2, 3].map(k => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); });   // always the same
const along = (u, WAY_ = WAY) => {
  const n = WAY_.length, x = (u - Math.floor(u)) * n, i = Math.floor(x), f = x - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => WAY_[(i + k + n) % n]);
  return [0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
};

// The garden of her film, and the opening of the ring that shows it.
export class Garden {
  constructor(stage) {
    Object.assign(this, { stage, press: stage.press }); this.sources = [...Object.keys(KINDS).map(k => `/beatrice-thiers/jardin/${k}.webp`), '/beatrice-thiers/bijoux/castle-ouverture.webp'];
    this.ready = Promise.all(this.sources.map(s => stage.desk.picture(s, !s.includes('ouverture'))));
    stage.behind = (i, r) => i === 0 && this.window(r);
  }

  measure() {
    const { w, h, items } = this.stage, ring = items[0].jewel, img = this.stage.scenes[0].querySelector('.bijou img'), [u, v, uw, vh] = img.dataset.trou.split(' ').map(Number), tall = w / h < .82;
    const k = tall ? h * .54 / 907 : Math.min(w * .96 / 1728, h * (w / h < 1.35 ? .6 : .72) / 907), left = w / 2 - k * 1920 * .478, top = (tall ? h * .13 : h * .085) - k * 22;
    this.hole = [ring[0] + (u + uw / 2) * ring[2], ring[1] + (v + vh / 2) * ring[3]]; this.box = [ring[0] + u * ring[2], ring[1] + v * ring[3], uw * ring[2], vh * ring[3]];
    this.garden = [k, left, top]; this.heart = [w / 2, top + k * 455]; this.rest = this.flight(0).into;
  }
  opening() { const [x, y, w, h] = this.box; return [x - 3, y - 3, w + 6, h + 6]; }

  // Position of the camera at time p between the page and the garden: enlargement and shift of the near one and of the far one.
  flight(p) {
    const far = .34, q = p * p * (3 - 2 * p), s = END * mix(p, q, .85), deep = END / (1 - far), near = s < .999 ? 1 / (1 - s) : 1e3, back = (deep - END) / (deep - s), t = smooth(.02, .92, s), a = this.hole, b = this.heart;
    const c = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    return { s, near, out: [near, c[0] - near * a[0], c[1] - near * a[1]], into: [back, c[0] - back * b[0], c[1] - back * b[1]], blur: Math.max(0, Math.log2(1 + Math.pow(Math.max(0, near - 1.25), 1.15) * 1.1)) };
  }

  // The night and its plants, seen with `view`, inside `hole` if there is one.
  plants(view, now, { hole, mask, veil = 1 } = {}) {
    const { press } = this, { w, h, lean } = this.stage, [k, left, top] = this.garden, [z, tx, ty] = view, [hx, hy] = this.heart, wind = lean[0] * .05;
    press.layer(null, hole || [0, 0, w, h], { tint: [0, 0, 0], hole, mask });
    for (const [n, [kind, x, y, size, mirror, light, depth]] of GARDEN.entries()) {
      const t = this.stage.desk.pictures.get(`/beatrice-thiers/jardin/${kind}.webp`)?.t; if (!t) continue;
      const [W, H, u, v] = KINDS[kind], own = z * mix(1, z, (depth - .5) * .42), cx = hx * z + tx, cy = hy * z + ty, px = cx + (left + x * k - hx) * own, py = cy + (top + y * k - hy) * own, sw = W * size * k * own, sh = H * size * k * own, foot = mirror ? 1 - u : u;
      const sway = .030 * Math.sin(now / 1700 + n * 2.1) + .012 * Math.sin(now / 610 + n) + wind * (.4 + depth);
      press.layer(t, [px - foot * sw, py - v * sh, sw, sh], { mirror, sway: mirror ? -sway : sway, shade: light, tint: [.05, .09, .09], hole, mask, veil });
    }
  }

  // The garden in the opening of the ring, wherever the ring is. It comes out of the white as `lit` goes from 0 to 1.
  window(r, now = performance.now()) {
    const ring = this.stage.items[0].jewel, q = r[2] / ring[2], [z, x, y] = this.rest;
    const mask = this.stage.desk.pictures.get('/beatrice-thiers/bijoux/castle-ouverture.webp')?.t, { lit = 1 } = this;
    this.plants([z * q, r[0] + (x - ring[0]) * q, r[1] + (y - ring[1]) * q], now, { hole: r, mask });
    if (lit < 1) this.press.layer(null, r, { tint: [1, 1, 1], veil: 1 - lit, hole: r, mask });
  }
}

export class Voyage extends Garden {
  constructor(stage) {
    super(stage); this.words_ = stage.scenes[1].querySelector('.titre');
    this.last = stage.scenes.findLastIndex(s => s.matches('.sc-jardin'));   // the garden, the pine cones, the ring
    const ring = stage.scenes[this.last + 1].querySelector('.bijou img'); this.ring = { src: ring.dataset.source, r: ring.getAttribute('width') / ring.getAttribute('height') };
    this.sources.push(...Object.keys(PINES).map(k => `/beatrice-thiers/jardin/${k}.webp`)); this.ready = Promise.all([this.ready, ...this.sources.slice(-4).map(s => stage.desk.picture(s)), stage.desk.picture(this.ring.src)]); this.stones().catch(() => {}); this.sources.push(this.ring.src);
  }

  // The words of the garden come with it and leave before it.
  words(arriving, p) { const o = arriving ? smooth(.74, .97, p) : 1 - smooth(.02, .18, p), g = this.words_.style; g.opacity = o.toFixed(3); g.transform = `scale(${(arriving ? .94 + .06 * o : 1 + .05 * (1 - o)).toFixed(4)})`; this.stage.scenes[1].classList.toggle('la', o > 0); }
  settle(i) {
    this.words_.style.opacity = this.words_.style.transform = ''; this.stage.scenes[1].classList.remove('la'); this.from = null;
    if (i < this.last) this.born = null; else if (i === this.last) this.born ??= performance.now();
  }
  // While her name stands across the page, the header does not repeat it.
  threshold(on) { document.documentElement.classList.toggle('seuil', on); }

  // The page behind the ring, kept as one picture. Says whether it had to be drawn.
  keep() {
    const { press, stage } = this, { w, h } = stage, page = stage.print(0); if (this.wall && this.wallOf === page) return false;
    press.begin(w, h, stage.quick); press.paper({ page }); stage.dress(0, { only: 'shadow' }); this.wall = press.keep(this.wall); this.wallOf = page; return true;
  }

  // Into the ring: p from 0, standing before it, to 1, standing in the garden.
  enter(p) {
    const { press, stage } = this, { w, h } = stage, now = performance.now(), f = this.flight(p), [near, ox, oy] = f.out, s = stage.items[0];
    this.keep();
    press.begin(w, h, stage.quick * (stage.pace?.fine || 1));
    if (f.s > .965) this.plants(f.into, now);
    else {
      const ring = s.jewel, r = [ring[0] * near + ox, ring[1] * near + oy, ring[2] * near, ring[3] * near], pic = src => stage.desk.pictures.get(src)?.t;
      press.layer(this.wall, [ox, oy + h * near, w * near, -h * near], { blur: 0 });
      this.plants(f.into, now, { hole: r, mask: pic('/beatrice-thiers/bijoux/castle-ouverture.webp') });
      press.layer(pic(s.src), r, { blur: f.blur, mask: pic(s.fire), fire: 1 - smooth(1.12, 1.7, near) });
      if (p < .12) stage.moth.draw(press, [s.perch[0] * near + ox, s.perch[1] * near + oy - 260 * smooth(0, .12, p)], now, { flying: 1, heading: .5, veil: 1 - smooth(.06, .12, p), light: stage.light });
    }
    stage.legible((x, y) => stage.tone(0, (x - ox) / near, (y - oy) / near));
  }

  // From one scene of her film to the next, t from 0 to 1. The moth leads: it flies out of the first, then into the second.
  pass(base, t) {
    const { press, stage } = this, { w, h } = stage, now = performance.now(), out = smooth(0, .66, t), into = smooth(.26, 1, t);
    press.begin(w, h, stage.quick * (stage.pace?.fine || 1)); press.layer(null, [0, 0, w, h], { tint: [0, 0, 0] });
    if (out < 1) this.scene(base, now, { gone: out, veil: 1 - out });
    if (into > 0) this.scene(base + 1, now, { come: into, veil: into });
    const a = this.moth(now, base), b = this.moth(now, base + 1), u = smooth(0, .5, t), v = smooth(.5, 1, t);
    if (t < .5) this.fly({ at: [mix(a.at[0], w * 1.12, u), mix(a.at[1], a.at[1] - h * .1, u)], heading: mix(a.heading, .7, Math.min(1, u * 4)), behind: 0 }, now);
    else this.fly({ at: [mix(-w * .12, b.at[0], v), mix(h * .55, b.at[1], v)], heading: mix(.7, b.heading, v) }, now);
  }
  scene(i, now, { gone = 0, come = 1, veil = 1, view } = {}) {
    if (i === 1) { const { w, h } = this.stage, k = 1 + .14 * gone; return this.plants(view || [k, w / 2 * (1 - k) - w * .10 * gone, h / 2 * (1 - k)], now, { veil }); }
    return i === 2 ? this.pines(now, gone, come, veil) : this.jewel(now, gone, come, veil, view);
  }

  // The branches come from the edge they grow from, the lotus and the palms from the ground; seeds of light drift between them.
  pines(now, gone, come, veil) {
    const { press } = this, { w, h, lean } = this.stage, tall = w / h < .82, k = tall ? Math.min(w / 320 * .38, h / 1250) : Math.min(h / 1080, w / 1767), g = tall ? k * .9 : k, off = 1 - come + gone * .6, b = tall ? w / 320 * .32 : k, out = tall ? 112 / .32 * b : 0;
    const put = { 'branche-1': [(tall ? 353 : 440) * b - out, 0, b, -1, -1, .5], 'branche-2': [-out, 255 * b, b, -1, -.4, .8], lotus: tall ? [w * .04, h * .54, g * 1.15, -.3, 1, .9] : [Math.min(400 * k, w - 1000 * k - 390 * k), h - 280 * k, k, -.2, 1, .9], palmes: [w - (tall ? 850 : 995) * g, h - 469 * g, g, .3, 1, 1] };
    for (const [n, [name, [x, y, z, dx, dy, near]]] of Object.entries(put).entries()) {
      const t = this.stage.desk.pictures.get(`/beatrice-thiers/jardin/${name}.webp`)?.t; if (!t) continue;
      const [W, H] = PINES[name], bob = Math.sin(now / 1900 + n * 1.7), ground = dy > 0;
      press.layer(t, [x + dx * off * w * .16 * near - (ground ? lean[0] * 16 * near : 0), y + dy * off * h * .20 * near + (ground ? 0 : (bob - 1) * 3.5 * near), W * z, H * z], { veil, sway: ground ? .012 * bob + lean[0] * .03 : 0 });
    }
    for (let n = 0; n < 26; n++) {
      const [a, b, c] = chance(n), u = (now / (9000 + 5000 * a) + b) % 1, x = w * (tall ? .3 + .8 * u : .5 + .6 * u), y = h * (tall ? .62 : .68) - h * .20 * c - h * .10 * u + Math.sin(now / 700 + n) * 5;
      this.seed(x, y, (3.5 + 4 * a) * Math.max(1, h / 900), veil * Math.sin(Math.PI * u) * .9);
    }
  }
  // A scale of folded paper, as small as a seed.
  seed(x, y, size, veil) {
    const { press } = this; this.scale ||= press.texture((() => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 32, 0); c.width = c.height = 32; g.addColorStop(0, '#fff'); g.addColorStop(.5, '#fff'); g.addColorStop(.52, '#b9bcc4'); g.addColorStop(1, '#e8e9ee'); x.fillStyle = g; x.moveTo(3, 5); x.lineTo(29, 8); x.lineTo(14, 28); x.fill(); return c; })());
    if (veil > .01) press.layer(this.scale, [x - size / 2, y - size / 2, size, size], { veil });
  }
  spot(name, stops) {
    return (this.spots ||= {})[name] ||= this.press.texture((() => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); c.width = c.height = 256; for (const [at, colour] of stops) g.addColorStop(at, colour); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return c; })());
  }

  // The blue night of her film, around the ring. An opaque picture that ends in black, with a grain finer than its steps.
  glow() {
    return this.glow_ ||= this.press.texture((() => {
      const N = 384, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = N; const d = x.createImageData(N, N);
      for (let i = 0; i < N * N; i++) { const r = Math.hypot(i % N - N / 2 + .5, Math.floor(i / N) - N / 2 + .5) / (N / 2), q = Math.pow(1 - smooth(0, 1, r), 1.15); [38, 55, 63].forEach((v, k) => { d.data[i * 4 + k] = v * q + Math.random(); }); d.data[i * 4 + 3] = 255; }
      x.putImageData(d, 0, 0); return c;
    })());
  }

  // Éventail II, whole. The seeds of light come one group after the other, and each leaves a diamond in its place.
  place() { const { w, h } = this.stage, r = this.ring.r, high = Math.min(h * .60, w * .70 / r); return [w * (w / h < .82 ? .5 : .52) - high * r / 2, h * (w / h < .82 ? .60 : .54) - high / 2, high * r, high]; }
  jewel(now, gone, come, veil, view = [1, 0, 0]) {
    const { press, stage } = this, { w, h, lean } = stage, [z, ox, oy] = view, grow = z * (mix(.94, 1, come) + .06 * gone), [l, t, wide, high] = this.place(), cx = (l + wide / 2) * z + ox, cy = (t + high / 2) * z + oy, W = wide * grow, H = high * grow, x0 = cx - W / 2, y0 = cy - H / 2;
    const tall = w / h < .82, picture = stage.desk.pictures.get(this.ring.src)?.t, age = this.born ? now - this.born : -1;
    const glow = this.glow(), G = Math.max(H * 1.35, 200);
    press.layer(glow, [cx - Math.min(G * 1.7, w * 1.1), cy - G, Math.min(G * 3.4, w * 2.2), G * 2], { veil });
    const m = gone || come < 1 || view[0] !== 1 ? null : this.moth(now, this.last); if (m?.behind) this.fly(m, now);
    if (!picture) return;
    press.layer(picture, [x0, y0, W, H], { veil, glance: [lean[0] * 7 + Math.sin(now / 1900) * .9, lean[1] * 7 + Math.cos(now / 2300) * .9] });
    const { set } = this; if (set) for (let n = 0; n < 7; n++) {
      const s = set[n], x = x0 + s.u * W, y = y0 + s.v * H, d = s.w * W, at = 350 + n * 430, f = clamp((age - at) / 1050), home = clamp((age - at - 1050) / 260);
      if (home < 1) press.layer(s.seat, [x - d / 2, y - d / 2, d, d], { veil: veil * (1 - smooth(.2, 1, home)) });
      if (home >= 1) { this.glint(x, y, d, (age - at - 1150) / 700); continue; }
      // It waits on the rib of a fan around the ring, turning on itself, then comes forward, slows down and goes down into its seat.
      const a = tall ? (-62 + 20.6 * n) * Math.PI / 180 : (-122 + 13 * n) * Math.PI / 180, R = (tall ? .70 : .82) * H, wx = cx + Math.sin(a) * R * (tall ? .92 : 1), wy = cy - Math.cos(a) * R + Math.sin(now / 1100 + n * .9) * 5, u = f * f * (3 - 2 * f), arc = Math.sin(Math.PI * u) * H * .10;
      const big = d * (f < 1 ? mix(1.15, 1, u) + .75 * Math.sin(Math.PI * u) : 1), turn = f < 1 ? Math.round((1 - u) * 9 + (1 - f) * (now / 160 + n * 2)) % TURNS : 0, px = mix(wx, x, u), py = mix(wy, y, u) - arc;
      if (f > .55) press.layer(this.spot('ombre', [[0, 'rgba(0,0,0,1)'], [.5, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]), [x - big * .62 + (px - x) * .3, y - big * .5 + (py - y) * .3 + big * .08, big * 1.24, big * 1.24], { veil: .45 * smooth(.55, .9, f) * (1 - home) });
      press.layer(s.turned[turn], [px - big / 2, py - big / 2, big, big], { veil: veil * (1 - smooth(.3, 1, home)) });
      if (f < 1) this.glint(px + big * .12, py - big * .16, big * .75, ((now / 1500 + n * .37) % 1) * 1.6);
    }
    if (m && !m.behind) this.fly(m, now);
  }
  // A brief light on a facet, t from 0 to 1: two hairlines that open and close, without a halo.
  glint(x, y, d, t) {
    if (t <= 0 || t >= 1) return;
    const ray = this.ray ||= this.press.texture((() => { const c = document.createElement('canvas'), x = c.getContext('2d'), I = x.createImageData(256, 32); c.width = 256; c.height = 32; for (let i = 0; i < 256 * 32; i++) { const u = Math.abs(i % 256 - 127.5) / 128, v = Math.abs(Math.floor(i / 256) - 15.5) / 16; I.data.fill(255, i * 4, i * 4 + 3); I.data[i * 4 + 3] = 255 * Math.pow(1 - u, 2.2) * Math.exp(-Math.pow(v / (.05 + .30 * Math.pow(1 - u, 5)), 2)); } x.putImageData(I, 0, 0); return c; })());
    const l = d * 1.5 * Math.sin(Math.PI * Math.sqrt(t)), o = Math.sin(Math.PI * t);
    this.press.layer(ray, [x - l / 2, y - l / 16, l, l / 8], { veil: o }); this.press.layer(this.upright ||= this.press.texture(this.turnedRay()), [x - l * .055, y - l * .42, l * .11, l * .84], { veil: o });
  }
  turnedRay() { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 32; c.height = 256; const I = x.createImageData(32, 256); for (let i = 0; i < 32 * 256; i++) { const v = Math.abs(i % 32 - 15.5) / 16, u = Math.abs(Math.floor(i / 32) - 127.5) / 128; I.data.fill(255, i * 4, i * 4 + 3); I.data[i * 4 + 3] = 255 * Math.pow(1 - u, 2.2) * Math.exp(-Math.pow(v / (.05 + .30 * Math.pow(1 - u, 5)), 2)); } x.putImageData(I, 0, 0); return c; }

  // Her seven diamonds, each out of its seat, drawn at every angle it takes while it turns. SOURCE/diamants.py cuts them out.
  async stones() {
    const [plan, atlas] = await Promise.all([fetch('/beatrice-thiers/voyage/diamants.json').then(r => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = '/beatrice-thiers/voyage/diamants.webp'; })]), C = 300;
    const cell = (n, row, size, turn = 0) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = size; x.imageSmoothingQuality = 'high'; x.translate(size / 2, size / 2); x.rotate(turn); x.drawImage(atlas, n * C, row * C, C, C, -size / 2, -size / 2, size, size); return this.press.texture(c); };
// Two at a time, between two images: preparing them never holds back a movement.
    const set = []; let n = 0; const breath = () => new Promise(r => setTimeout(r, 24));
    for (const [u, v, w] of plan) { const s = { u, v, w, seat: cell(n, 1, 256), turned: [] }; for (let k = 0; k < TURNS; k++) { s.turned.push(cell(n, 0, k ? 128 : 256, k / TURNS * Math.PI / 2)); if (k % 2) await breath(); } set.unshift(s); n++; }
    this.set = set;
  }

  // Where the moth is in each scene. In the last one it flies through the ring: behind the bar, then in front of the band.
  moth(now, i = 1) {
    const { w, h } = this.stage, turn = (way, lap, to) => { const p = to(along(now / lap, way)), q = to(along(now / lap + .004, way)); return { at: p, heading: clamp((q[0] - p[0]) * .10, -1.1, 1.1) }; };
    if (i === 1) { const [k, left, top] = this.garden; return turn(WAY, LAP, ([x, y]) => [clamp(left + x * k, w * .08, w * .92), clamp(top + y * k, h * .12, h * .88)]); }
    if (i === 2) return turn(AMONG, 15000, ([x, y]) => [x * w, y * h]);
    const [l, t, wide, high] = this.place(), m = turn(THROUGH, 14000, ([x, y]) => [clamp(l + x * wide, 30, w - 30), t + y * high]), x = (m.at[0] - l) / wide; m.behind = m.heading > 0 && x < .5; return m;
  }
  fly(m, now) { const { stage } = this; stage.moth.draw(this.press, m.at, now, { flying: 1, heading: m.heading, size: stage.w < 700 ? 30 : 38, light: stage.light, metal: stage.items[this.last + 1].metal }); }
  leaving() { return this.from ||= this.moth(performance.now(), this.last).at; }

  // A scene at rest; once the moth starts to leave the last one, the camera leans towards it.
  draw(t = 0, now = performance.now(), i = 1) {
    const { press, stage } = this, k = 1 + .30 * smooth(0, 1, t), [x, y] = this.from || [0, 0];
    press.layer(null, [0, 0, stage.w, stage.h], { tint: [0, 0, 0] });
    this.scene(i, now, t > 0 ? { view: [k, x * (1 - k), y * (1 - k)] } : {});
    if (t <= 0 && i < this.last) this.fly(this.moth(now, i), now);
  }
}
