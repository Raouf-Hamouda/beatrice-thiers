// The journey that opens the home page: through the opening of the Castle ring, into the garden of her film. Every
// plant stands on its own there and sways; the moth flies among them, and opens its wings to leave.
import { clamp, mix, smooth } from './pli.js?v=02a1ab2d';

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
const along = u => {
  const n = WAY.length, x = (u - Math.floor(u)) * n, i = Math.floor(x), f = x - i, [a, b, c, d] = [-1, 0, 1, 2].map(k => WAY[(i + k + n) % n]);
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
  plants(view, now, { hole, mask } = {}) {
    const { press } = this, { w, h, lean } = this.stage, [k, left, top] = this.garden, [z, tx, ty] = view, [hx, hy] = this.heart, wind = lean[0] * .05;
    press.layer(null, hole || [0, 0, w, h], { tint: [0, 0, 0], hole, mask });
    for (const [n, [kind, x, y, size, mirror, light, depth]] of GARDEN.entries()) {
      const t = this.stage.desk.pictures.get(`/beatrice-thiers/jardin/${kind}.webp`)?.t; if (!t) continue;
      const [W, H, u, v] = KINDS[kind], own = z * mix(1, z, (depth - .5) * .42), cx = hx * z + tx, cy = hy * z + ty, px = cx + (left + x * k - hx) * own, py = cy + (top + y * k - hy) * own, sw = W * size * k * own, sh = H * size * k * own, foot = mirror ? 1 - u : u;
      const sway = .030 * Math.sin(now / 1700 + n * 2.1) + .012 * Math.sin(now / 610 + n) + wind * (.4 + depth);
      press.layer(t, [px - foot * sw, py - v * sh, sw, sh], { mirror, sway: mirror ? -sway : sway, shade: light, tint: [.05, .09, .09], hole, mask });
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
  constructor(stage) { super(stage); this.words_ = stage.scenes[1].querySelector('.titre'); }

  // The words of the garden come with it and leave before it.
  words(arriving, p) { const o = arriving ? smooth(.74, .97, p) : 1 - smooth(.02, .18, p), g = this.words_.style; g.opacity = o.toFixed(3); g.transform = `scale(${(arriving ? .94 + .06 * o : 1 + .05 * (1 - o)).toFixed(4)})`; this.stage.scenes[1].classList.toggle('la', o > 0); }
  // The words go up with the page, when it leaves without a fan.
  follow(y) { const g = this.words_.style; g.opacity = 1; g.transform = `translateY(${y}px)`; this.stage.scenes[1].classList.add('la'); }
  settle(i) { this.words_.style.opacity = this.words_.style.transform = ''; this.stage.scenes[1].classList.remove('la'); this.from = null; }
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

  moth(now) {
    const [k, left, top] = this.garden, { w, h } = this.stage, p = along(now / LAP), q = along(now / LAP + .004), to = ([x, y]) => [clamp(left + x * k, w * .08, w * .92), clamp(top + y * k, h * .12, h * .88)], a = to(p), b = to(q);
    return { at: a, heading: clamp((b[0] - a[0]) * .10, -1.1, 1.1) };
  }
  leaving(t) { return this.from ||= this.moth(performance.now()).at; }

  // The garden itself; once the moth starts to leave, the camera leans towards it.
  draw(t = 0, now = performance.now()) {
    const { press, stage } = this, k = 1 + .30 * smooth(0, 1, t), [x, y] = this.from || [0, 0];
    this.plants([k, x * (1 - k), y * (1 - k)], now);
    if (t <= 0) { const m = this.moth(now); stage.moth.draw(press, m.at, now, { flying: 1, heading: m.heading, size: 38, light: stage.light, metal: stage.items[2].metal }); }
  }
}
