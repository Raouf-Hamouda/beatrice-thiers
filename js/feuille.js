// A stage is a pile of pages. The jewel of a page stands in front of the paper and never folds; name and words are
// printed on the paper. Scrolling makes the moth of the page open its wings: they are the next page, and carry its jewel.
import { drawStone } from './pierres.js?v=fd9077e9';
import { Moth, SIZE } from './papillon.js?v=fd9077e9';
import { GOLD, ROSE_GOLD, WHITE_GOLD, clamp, fanFor, flatten, hourLight, mix, smooth } from './pli.js?v=fd9077e9';

const METALS = { or: GOLD, blanc: WHITE_GOLD, rose: ROSE_GOLD }, SEED = .042;   // the jewel between the wings of the moth, before it grows
const PIXELS = 7e6;   // the drawing is as fine as the screen, up to this many pixels; less without a graphics card
const SOFT_PIXELS = 2.9e6;

// Finesse of the drawing while things move; at rest it is always full. It goes down by itself when the machine is busy,
// quickly if it is very late, and comes back when it breathes again. `tired` counts how often even the coarsest drawing came late.
const LEAST = devicePixelRatio > 2 ? .8 : devicePixelRatio > 1.4 ? .66 : .75;   // the letters stay sharp on every screen: below this it would show
export const pace = {
  fine: 1, most: 1, slow: 0, fast: 0, tired: 0, tried: 0, least: LEAST,
  soften() { this.most = .62; this.fine = .5; this.least = .42; },   // no graphics card
  frame(dt) {
    if (dt > 30 && dt < 37) return;   // half the images, evenly: a phone that saves its battery, not one that is late
    if (dt > 26 && dt < 1000) {
      this.fast = 0; this.slow += dt > 45 ? 2 : 1;
      if (this.slow > 4) {
        // Late again just after a finer drawing was tried: this machine has found its place, and keeps it for the visit.
        if (this.tried && this.fine > this.least) this.most = Math.max(this.least, this.tried); this.tried = 0;
        if (this.fine === this.least) this.tired++; this.fine = Math.max(this.least, this.fine * (dt > 45 ? .72 : .85)); this.slow = 0;
      }
    } else if (++this.fast > 150) { this.tried = this.fine < this.most ? this.fine : 0; this.fine = Math.min(this.most, this.fine * 1.15); this.fast = this.slow = this.tired = 0; }
  },
};
const TOUCH = matchMedia('(hover: none)');
const APART = 1500;    // no fan opens within this time of another
const FAN = 950, SLIDE = 420, JOURNEY = 1250;   // the least time a fan, a plain slide and the way into the ring take, however brisk the gesture
const AWAKE = 20000;   // how long the small lives of a page at rest go on after the last gesture
const finest = (w, h, pixels) => Math.min(devicePixelRatio || 1, 3, Math.sqrt(pixels / (w * h)));

// Whether this browser reads AVIF, the light format of the pictures.
export const AVIF = await (async () => { try { const i = new Image(); i.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKW1kYXQSAAoIGAAGiAhoNCAyExxHh4Xd0000wsAAAJA1jjx9F1A='; await i.decode(); return true; } catch { return false; } })();

// Proportions of a photograph and place of its jewel: width, height, x, y.
export const shape = img => `${img.getAttribute('width')} ${img.getAttribute('height')} ${img.dataset.pierre || img.dataset.coeur || '.5 .5'}`.split(' ').map(Number);
// The version of a photograph the browser shows: its files and `sizes`.
export const version = img => { const e = AVIF && img.closest('picture')?.querySelector('source') || img; return { srcset: e.srcset || e.dataset.srcset || '', sizes: e.sizes }; };
// The pictures of a stage are only named in the page: they are asked for when their turn comes.
export const reveal = root => root.querySelectorAll('[data-srcset], [data-src]').forEach(e => { for (const n of ['srcset', 'src']) if (e.dataset[n]) { e[n] = e.dataset[n]; delete e.dataset[n]; } });
// The smallest file of a photograph that is sharp when it is shown `pixels` wide.
export const fileFor = (img, pixels) => { const files = version(img).srcset.split(', ').map(f => f.split(' ')); return files.length > 1 ? (files.find(f => parseInt(f[1]) >= pixels * .9) || files.at(-1))[0] : img.getAttribute('src') || img.dataset.src; };
// How a photograph sits in its frame: its enlargement, then where the room that is left goes. It fills the frame, or is shown whole.
function seat(img, width, height, [nw, nh] = shape(img)) {
  const c = getComputedStyle(img), [x, y] = c.objectPosition.split(' ').map(v => parseFloat(v) / 100);
  return [(c.objectFit === 'contain' ? Math.min : Math.max)(width / nw, height / nh), x, y];
}

// Place of a whole photograph on the page: left, top, width, height.
export function placed(img, box, origin) {
  const [nw, nh] = shape(img), [k, px, py] = seat(img, box.width, box.height);
  return [box.left - origin.left + (box.width - nw * k) * px, box.top - origin.top + (box.height - nh * k) * py, nw * k, nh * k];
}

// Decodes a photograph away from the main thread, at the size it is shown, and keeps the result on the element.
export async function develop(img, scale) {
  const r = img.getBoundingClientRect(), [nw, nh] = shape(img), k = Math.min(1, seat(img, r.width, r.height)[0] * scale);
  const size = [Math.round(nw * k), Math.round(nh * k)], key = size.join();
  if (!r.width || img.developed?.key === key) return;
  img.loading = 'eager';
  try {
    await img.decode();
    const blob = await (await fetch(img.currentSrc || img.src)).blob();
    const bitmap = await createImageBitmap(blob, { resizeWidth: size[0], resizeHeight: size[1], resizeQuality: 'high' });
    img.developed?.bitmap.close(); img.developed = { key, bitmap };
  } catch { /* the element itself is drawn instead */ }
}

function drawMedia(ctx, element, origin) {
  const media = element.developed?.bitmap || element;
  // A prepared bitmap is rounded to whole pixels: its place is worked out from the true proportions of the photograph.
  const natural = media === element ? [media.naturalWidth || media.videoWidth, media.naturalHeight || media.videoHeight] : shape(element);
  if (!natural[0]) return false;
  const r = element.getBoundingClientRect(), [k, px, py] = seat(element, r.width, r.height, natural), w = natural[0] * k, h = natural[1] * k, x = r.left - origin.left, y = r.top - origin.top;
  // The whole picture is drawn behind a clip: a source rectangle would depend on which size of the picture the browser chose.
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, r.width, r.height); ctx.clip();
  ctx.drawImage(media, x + (r.width - w) * px, y + (r.height - h) * py, w, h);
  ctx.restore();
  return true;
}

function drawBorders(ctx, root, origin) {
  for (const e of root.querySelectorAll('a, button, input, select, textarea, [data-trait]')) {
    const c = getComputedStyle(e), r = e.getBoundingClientRect(), x = r.left - origin.left, y = r.top - origin.top;
    if (!r.width) continue;
    if (e.classList.contains('pierre')) { drawStone(ctx, e, x, y, r.width, r.height); continue; }
    const [t, right, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(s => parseFloat(c[`border${s}Width`]) || 0);
    ctx.fillStyle = c.borderBottomColor;
    if (b) ctx.fillRect(x, y + r.height - b, r.width, b);
    if (t) ctx.fillRect(x, y, r.width, t);
    if (l) ctx.fillRect(x, y, l, r.height);
    if (right) ctx.fillRect(x + r.width - right, y, right, r.height);
    if (e.matches('[aria-current]')) ctx.fillRect(x, y + r.height, r.width, 4);
  }
}

// Line drawings of the page: the emblem and the small signs.
function drawSigns(ctx, root, origin) {
  for (const svg of root.querySelectorAll('svg:not(.taille)')) {
    const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal;
    if (!r.width || !v.width) continue;
    const k = Math.min(r.width / v.width, r.height / v.height);
    for (const e of svg.querySelectorAll('path, rect')) {
      const m = e.getCTM(), c = getComputedStyle(e), p = new Path2D();
      if (e.tagName === 'path') p.addPath(new Path2D(e.getAttribute('d'))); else { const [x, y, w, h, rx] = ['x', 'y', 'width', 'height', 'rx'].map(n => e[n].baseVal.value); p.roundRect(x, y, w, h, rx); }
      ctx.save(); ctx.translate(r.left - origin.left, r.top - origin.top); ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      if (c.fill !== 'none') { ctx.fillStyle = c.fill; ctx.fill(p); }
      if (c.stroke !== 'none') { ctx.globalAlpha = +c.strokeOpacity; ctx.strokeStyle = c.stroke; ctx.lineWidth = parseFloat(c.strokeWidth) * (c.vectorEffect === 'non-scaling-stroke' ? 1 / k : 1); ctx.lineJoin = 'round'; ctx.stroke(p); }
      ctx.restore();
    }
  }
}

// Sets the text exactly where the browser placed it, line by line.
function drawText(ctx, root, origin, bottom = Infinity) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange();
  for (let node; (node = walker.nextNode());) {
    if (!node.data.trim()) continue;
    const parent = node.parentElement, c = getComputedStyle(parent);
    if (c.display === 'none' || parent.closest('[hidden], .vh, option, script, dialog, video, textarea')) continue;
    ctx.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
    ctx.letterSpacing = c.letterSpacing === 'normal' ? '0px' : c.letterSpacing;
    ctx.fontKerning = 'normal'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = c.color;
    const m = ctx.measureText('x'), ascent = Math.round(m.fontBoundingBoxAscent), height = ascent + Math.round(m.fontBoundingBoxDescent);
    let line = null;
    const flush = () => line && ctx.fillText(line.text.replace(/ +$/, ''), line.x, line.y);
    // Only ordinary spaces part the words: the narrow and no-break ones belong to the text.
    for (const word of node.data.matchAll(/[^ \t\n\r]+[ \t\n\r]*/g)) {
      const solid = word[0].replace(/[ \t\n\r]+$/, '');
      range.setStart(node, word.index); range.setEnd(node, word.index + solid.length);
      const r = range.getClientRects()[0];
      if (!r) continue;
      if (r.top - origin.top > bottom) break;
      const y = Math.round(r.top - origin.top + (r.height - height) / 2 + ascent);
      if (line && Math.abs(line.y - y) < 2) line.text += word[0].replace(/[ \t\n\r]+$/, ' ');
      else { flush(); line = { x: r.left - origin.left, y, text: word[0].replace(/[ \t\n\r]+$/, ' ') }; }
    }
    flush();
  }
}

// One canvas serves for every print. It sits in the page, unseen, so that its text inherits the page's font smoothing.
let paper;
function printed(press, w, h, scale, draw, old) {
  paper ||= Object.assign(document.createElement('canvas'), { className: 'encrier' }); if (!paper.isConnected) document.body.append(paper);
  const x = paper.getContext('2d'); paper.width = Math.round(w * scale); paper.height = Math.round(h * scale);
  x.setTransform(scale, 0, 0, scale, 0, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
  draw(x);
  return press.texture(paper, old);
}
function printHead(x, head, o) { if (head) { drawBorders(x, head, o); drawSigns(x, head, o); drawText(x, head, o); } }

export class Stage {
  constructor(root, desk, { onPluck, head } = {}) {
    Object.assign(this, { root, desk, press: desk.press, onPluck, head, view: root.querySelector('.feuille'), scenes: [...root.querySelectorAll('.scene')], bin: new AbortController() });
    this.prints = new Map(); this.shown = 0; this.opened = false; this.lastScroll = 0; this.light = hourLight(); this.lean = [0, 0]; this.items = []; this.words = [];
    this.moth = new Moth(); root.stage = this;
    const { signal } = this.bin;
    this.scenes.forEach((s, i) => {
      s.addEventListener('focusin', () => this.opened && Math.round(this.shown) !== i && s.matches(':has(:focus-visible)') && this.goTo(i), { signal });
      for (const m of s.querySelectorAll('figure img')) m.addEventListener('load', () => this.stale(i), { once: true, signal });
    });
    root.addEventListener('click', e => e.target.closest('.envol') && this.goTo(Math.round(this.shown) + 1, true), { signal });
    addEventListener('scroll', () => { this.lastScroll = this.touched = performance.now(); this.wake(); }, { passive: true, signal });
    // A finger that rests on the glass still holds the page: nothing finishes by itself under it.
    for (const n of ['touchstart', 'touchend', 'touchcancel']) addEventListener(n, e => { this.held = e.touches.length > 0; this.lastScroll = this.touched = performance.now(); this.wake(); }, { passive: true, signal });
    addEventListener('pointermove', e => { this.touched = performance.now(); if (e.pointerType === 'mouse') this.lean = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; if (!this.running) this.wake(); }, { passive: true, signal });
    // The keys that scroll turn one page at a time, like one notch of a wheel.
    addEventListener('keydown', e => {
      const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key], y = -this.root.getBoundingClientRect().top / this.h, last = this.scenes.length - 1;
      if (!way || !this.opened || this.gone || this.press.lost || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || y > last + .01 || document.querySelector('dialog[open]') || e.target.closest?.(e.key === ' ' ? 'a, button, input, select, textarea' : 'input, select, textarea')) return;
      const next = Math.round(y) + way; if (next < 0 || next > last) return;
      e.preventDefault(); this.goTo(next, true);
    }, { signal });
    document.addEventListener('visibilitychange', () => { this.painted = ''; this.wake(); }, { signal });
    let wait; this.sizes = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => this.measure(), 90); }); this.sizes.observe(this.view);
  }

  // The garden is dark up to the clock and down to the foot of the glass.
  dark(on) { if (document.documentElement.classList.contains('nuit') === on) return; document.documentElement.classList.toggle('nuit', on); document.querySelector('meta[name=theme-color]')?.setAttribute('content', on ? '#000000' : '#ffffff'); }

  leave() { if (this.voyage) this.dark(false); for (const w of this.words) w.e.classList.remove('clair'); this.gone = true; this.desk.stages.delete(this); this.bin.abort(); this.sizes.disconnect(); clearTimeout(this.later); for (const t of [...this.prints.values(), this.frozen, this.night, this.reel]) this.press.forget(t); this.prints.clear(); this.frozen = null; }

  measure(force) {
    const w = this.view.clientWidth, h = this.view.clientHeight;
    if (!w || (!force && w === this.w && h === this.h)) return;
    this.w = w; this.h = h; this.settled = undefined;
    this.quick = finest(w, h, this.press.soft ? SOFT_PIXELS : PIXELS); this.fine = this.press.fine = this.press.soft ? this.quick * pace.most : this.quick;
    const low = parseFloat(getComputedStyle(this.view).scrollPaddingBottom) || 0;   // what the bar of the browser can cover
    const o = this.view.getBoundingClientRect(), box = r => [r.left - o.left, r.top - o.top, r.width, r.height], on = ([x, y, wide, high], place) => { const [u, v] = place.split(' ').map(Number); return [x + u * wide, y + v * high]; };
    this.items = this.scenes.map(el => {
      const jewel = el.querySelector('.bijou img'), c = getComputedStyle(el), dark = c.getPropertyValue('--teinte').trim() || '#4b5468';
      const s = { el, metal: METALS[el.dataset.metal] || GOLD, tint: [1, 3, 5].map(j => Math.pow(parseInt(dark.slice(j, j + 2), 16) / 255, 2.2)) };
      s.plates = [...el.querySelectorAll('figure[data-tons]')].map(f => { const r = f.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height, tones: f.dataset.tons, all: placed(f.querySelector('img'), r, o) }; });
      if (jewel) {
        s.jewel = box(jewel.closest('figure').getBoundingClientRect()); s.src = jewel.dataset.source; s.fire = jewel.dataset.eclat; s.shade = jewel.dataset.ombre; s.need = Math.max(s.jewel[2], s.jewel[3]) * this.fine; s.heart = on(s.jewel, jewel.dataset.coeur);
        // The strip of the name falls on whole pixels, or its letters would be blurred.
        const name = el.querySelector('.lettres').getBoundingClientRect(), tall = parseFloat(getComputedStyle(el.querySelector('.ligne')).fontSize); s.band = [0, Math.max(0, Math.floor(name.top - o.top - tall * .36)), w, Math.ceil(name.height + tall * .58)]; s.perch = on(s.jewel, jewel.dataset.perchoir);
        const next = el.querySelector('.envol'); if (next) next.style.cssText = `left:${s.perch[0]}px;top:${s.perch[1] - 10}px`;
      } else { s.heart = [w / 2, h * 1.02]; s.perch = [w / 2, h - 40 - low]; }
      // A jewel photographed on white stands in front of the paper as well: it comes with the moth and never folds.
      s.stands = [...el.querySelectorAll('figure:not(.bijou) img.blanc')].map(img => { const box = placed(img, img.getBoundingClientRect(), o); return { box, src: fileFor(img, box[2] * this.fine) }; });
      if (s.stands.length) { const [x, y, wide, high] = s.stands.reduce((a, b) => b.box[2] * b.box[3] > a[2] * a[3] ? b.box : a, [0, 0, 0, 0]); s.heart = [x + wide / 2, y + high / 2]; }
      s.fold = fanFor(w, h, s.heart);
      return s;
    });
    this.words = [...this.head?.querySelectorAll('.nav a, .nav button, .ouvre-menu, .ouvre-son') || []].map(e => ({ e, r: e.getBoundingClientRect(), clear: e.classList.contains('clair') })).filter(x => x.r.width);
    this.garden?.measure(); this.press.forget(this.night); this.night = null; this.brow = Math.max(0, this.head?.getBoundingClientRect().bottom || 0);
    for (const t of this.prints.values()) this.press.forget(t);
    this.prints.clear(); this.frozenOf = null; this.wake();
    if (this.opened) this.load();
  }

  stale(i) { for (const [k, t] of this.prints) if (parseInt(k) === i) { this.press.forget(t); this.prints.delete(k); } this.frozenOf = null; this.painted = ''; this.wake(); }

  // The paper of page i with all its words, or, with `part` 'lettres', only the name that stands behind the jewel.
  print(i, part = '') {
    const s = this.scenes[i]; if (!s) return null;
    const name = part ? `${i} ${part}` : i;
    if (this.prints.has(name)) return this.prints.get(name);
    const o = this.view.getBoundingClientRect(), band = part && this.items[i].band, t = printed(this.press, this.w, band ? band[3] : this.h, part ? this.fine : this.quick, x => {
      if (part) return drawText(x, s.querySelector('.lettres'), { left: o.left, top: o.top + band[1] });
      for (const f of s.querySelectorAll('figure:not(.bijou)')) { const r = f.getBoundingClientRect(); x.fillStyle = getComputedStyle(f).backgroundColor; x.fillRect(r.left - o.left, r.top - o.top, r.width, r.height); }
      for (const m of s.querySelectorAll('figure:not(.bijou) img:not(.blanc)')) drawMedia(x, m, o);
      for (const c of s.querySelectorAll('canvas.trace')) { const r = c.getBoundingClientRect(); if (c.width) x.drawImage(c, r.left - o.left, r.top - o.top, r.width, r.height); }
      if (i === this.filming) for (const v of s.querySelectorAll('video.joue')) if (v.readyState > 1) drawMedia(x, v, o);
      drawBorders(x, s, o); drawText(x, s, o);
      if (this.withHead) printHead(x, this.head, { left: 0, top: 0 });
    });
    if (band) t.box = band; else for (const m of s.querySelectorAll('img:not(.blanc)')) { m.developed?.bitmap.close(); m.developed = null; }
    this.prints.set(name, t);
    for (const [j, old] of this.prints) if (`${j}`.includes('lettres') && Math.abs(parseInt(j) - i) > 1) { this.press.forget(old); this.prints.delete(j); }
    return t;
  }

  // Everything that stands in front of the paper of page i. `k` is its size, `at` the place of its heart, while it arrives.
  dress(i, { k = 1, at, now = performance.now(), only, veil = 1 } = {}) {
    const s = this.items[i], { press, desk } = this; if (!s) return;
    const [hx, hy] = s.heart, [x, y] = at || s.heart, move = ([l, t, w, h]) => [x + (l - hx) * k, y + (t - hy) * k, w * k, h * k], picture = src => src && desk.pictures.get(src)?.t;
    for (const { src, box } of s.stands) { const t = picture(src); if (t) press.layer(t, move(box), { veil }); }
    const jewel = picture(s.src), r = jewel && move(s.jewel);
    if (jewel) {
      const g = .22; if (only !== 'jewel') press.layer(picture(s.shade), [r[0] - r[2] * g, r[1] - r[3] * g, r[2] * (1 + 2 * g), r[3] * (1 + 2 * g)], { shadow: .52 * veil, tint: [.10, .08, .12] });
      if (only !== 'shadow') { this.behind?.(i, r); press.layer(jewel, r, { veil, mask: picture(s.fire), fire: picture(s.fire) ? 1 : 0, glance: [this.lean[0] * 7 + Math.sin(now / 1900) * .9, this.lean[1] * 7 + Math.cos(now / 2300) * .9] }); }
    }
  }

  // Page i as it stands. Its photographs are elements of the page and lie over the canvas, unless `whole` asks for a picture of everything.
  still(i, { whole, now, only } = {}) {
    const s = this.items[i];
    if (this.night_(i)) return this.voyage.draw(0, now, i);
    this.press.paper({ page: whole ? this.print(i) : s.jewel ? this.print(i, 'lettres') : null });
    if (whole && i === this.current) this.filmed(i);
    this.dress(i, { now, only });
  }

  // A film that plays stops at the image it was at when its page is left: a print only has its first one.
  filmed(i) {
    const { press } = this, o = this.view.getBoundingClientRect();
    for (const v of this.scenes[i].querySelectorAll('video.joue')) {
      if (v.readyState < 2) continue;
      const r = v.getBoundingClientRect(), k = Math.max(r.width / v.videoWidth, r.height / v.videoHeight), [px, py] = getComputedStyle(v).objectPosition.split(' ').map(n => parseFloat(n) / 100), w = v.videoWidth * k, h = v.videoHeight * k;
      this.reel = press.texture(v, this.reel, false); press.only(r.left - o.left, r.top - o.top, r.width, r.height); press.layer(this.reel, [r.left - o.left + (r.width - w) * px, r.top - o.top + (r.height - h) * py, w, h]); press.only(0, 0, this.w, this.h);
    }
  }

  // Page i arrives on the wings of the moth, t from 0 to 1, from the point `from`, over `under`.
  arrive(i, t, from, under, { silent, beneath } = {}) {
    const s = this.items[i], { press, w, h } = this, now = performance.now(), { state, reach, gap, pose } = this.moth.opening(s.fold, t, now), go = smooth(.02, .62, t);
    const place = [mix(from[0], s.heart[0], go), mix(from[1], s.heart[1], go), 0], light = [this.light[0] + this.lean[0] * .5, this.light[1] + this.lean[1] * .3, this.light[2]], page = this.print(i), small = 1 - smooth(.05, .15, t);
    press.begin(w, h, this.quick * pace.fine);
    // What the open wings will cover is not drawn at all.
    if (!pose) press.hide({ fold: s.fold, state, reach, place, gap });
    if (beneath) beneath();
    press.paper({ page: beneath ? 'window' : under, fold: s.fold, state, reach, place, gap, light, tint: s.tint }); press.shown();
    press.fan({ fold: s.fold, state, reach, place, gap, pose, page, light, tint: s.tint, metal: s.metal });
    if (small > 0) this.moth.draw(press, place, now, { flying: smooth(0, .03, t), size: this.perched() * (1 + .5 * t), veil: small, night: beneath !== undefined });
    this.dress(i, { k: mix(SEED, 1, smooth(.03, .84, t)), at: place, now, veil: smooth(.004, .05, t), only: t < .02 ? 'jewel' : undefined });
    if (this.onPluck && !silent && t > 0 && t < 1) this.pluck(state, i);
    return { state, reach, place, fold: s.fold };
  }

  // Page i as it was left, kept as one picture while the wings open over it.
  key(i) { return `${i} ${this.w} ${this.h}`; }
  freeze(i) {
    const key = this.key(i);
    if (this.frozenOf !== key) { this.press.begin(this.w, this.h, this.quick); this.still(i, { whole: true }); this.frozen = this.press.keep(this.frozen); this.frozenOf = key; }
    return this.frozen;
  }

  // The pages of her film, from the garden to the ring: they are drawn whole, on black.
  night_(i) { return this.voyage && i >= 1 && i <= this.voyage.last; }

  // How light page i is at a point: white paper, or the photograph that lies there.
  tone(i, x, y) {
    if (this.night_(i)) return 0;
    for (const { x: l, y: t, w, h, tones, all } of this.items[i]?.plates || []) if (x > l && x < l + w && y > t && y < t + h) {
      const n = Math.sqrt(tones.length), [u, v] = [(x - all[0]) / all[2], (y - all[1]) / all[3]].map(q => clamp(Math.floor(q * n), 0, n - 1));
      return parseInt(tones[v * n + u], 16) / 15;
    }
    return 1;
  }
  // Each word of the header turns light or dark with what passes beneath it.
  legible(tone) {
    for (const w of this.words) {
      const { left, width, top, height } = w.r, y = top + height / 2, v = [.15, .5, .85].reduce((sum, k) => sum + tone(left + width * k, y), 0) / 3, clear = v < (w.clear ? .54 : .44);
      if (clear !== w.clear) w.e.classList.toggle('clair', w.clear = clear);
    }
  }
  over(a, b, { state, reach, place, fold }) { const dx = place[0] - fold.pivot[0], dy = place[1] - fold.pivot[1]; this.legible((x, y) => { const q = flatten(fold, state, reach, x - dx, y - dy); return q ? this.tone(b, ...q) : a(x, y); }); }

  // From page `base` to the next.
  turn(base, t) {
    const { voyage } = this;
    if (voyage && base === 0) { voyage.words(true, t); return voyage.enter(t); }
    if (voyage && base < voyage.last) { if (base === 1) voyage.words(false, t); this.legible(() => 0); return voyage.pass(base, t); }
    if (this.soft) return this.slide(base, t);
    if (voyage && base === voyage.last) return this.over(() => 0, base + 1, this.arrive(base + 1, t, voyage.leaving(t), null, { beneath: () => voyage.draw(t, performance.now(), base) }));
    this.over((x, y) => this.tone(base, x, y), base + 1, this.arrive(base + 1, t, this.items[base].perch, this.freeze(base)));
  }

  // The same without a fan: the two pages go up together, as in any other page, below the header.
  slide(base, t) {
    const { press, w, h, voyage } = this, next = base + 1, up = h * smooth(0, 1, t), now = performance.now(), garden = voyage && base === voyage.last, top = garden ? 0 : this.brow, paper = garden ? this.night ||= this.photograph(() => voyage.draw(0, now, base)) : this.freeze(base);
    press.begin(w, h, this.quick * pace.fine); press.paper({}); press.only(0, top, w, h - top);
    press.layer(paper, [0, h - up, w, -h]); press.layer(this.print(next), [0, h - up, w, h]);
    const [x, y] = this.items[next].heart; this.dress(next, { now, at: [x, y + h - up] });
    this.legible((x, y) => y < top ? 1 : y < h - up ? this.tone(base, x, y + up) : this.tone(next, x, y - h + up));
  }
  // What `draw` draws, kept as one picture.
  photograph(draw) { this.press.begin(this.w, this.h, this.quick); draw(); return this.press.keep(); }

  // One string for every other pleat: it sounds when the pleat is half open.
  pluck(state, b) {
    if (this.stringsOf !== b) { this.stringsOf = b; this.strings = null; }
    const up = state.flatMap(w => w.list.map(k => k.seen > k.d * .7));
    if (this.strings) up.forEach((v, i) => v !== this.strings[i] && i % 2 === 0 && this.onPluck(b, i / up.length));
    this.strings = up;
  }

  // Calls `draw` at every image with the time gone by, from 0 to 1.
  play(duration, draw) {
    const start = performance.now(); let last = start;
    return new Promise(done => {
      const step = now => {
        pace.frame(now - last); last = now;
        const x = clamp((now - start) / duration);
        if (this.gone) return done();
        draw(x);
        if (x < 1) requestAnimationFrame(step); else done();
      };
      requestAnimationFrame(step);
    });
  }

  // The first page opens, from the point `from`. `under` is what the wings cover: nothing, or 'window', what is behind the canvas.
  async open({ duration = 1250, from, under = null, silent } = {}) {
    await this.prepare(0); if (this.gone) return;
    this.desk.rest = performance.now() + APART; this.print(0); this.desk.show(this.w, this.h); this.ready(0); await new Promise(requestAnimationFrame);
    await this.play(duration, x => this.arrive(0, x, from || [this.w / 2, this.h * .46], under, { silent }));
    this.settle();
  }
  // The first page comes with the jewel of the tile that was touched: it goes from the box of the tile, [left, top, side], to its
  // place, and its name appears behind it. A tile shows its jewel as large as SOURCE/bijoux.py sets it.
  async bring([left, top, side], started) {
    await this.prepare(0); if (this.gone) return;
    const { press, w, h } = this, s = this.items[0], [l, t, wide, high] = s.jewel, [hx, hy] = s.heart, r = wide / high, pend = s.el.matches('.pend');
    const share = pend ? Math.min(.66, .94 * r) : Math.min(.84, .74 * r), k = side * share / wide, x0 = left + side * (1 - share) / 2 + (hx - l) * k, y0 = top + (pend ? 0 : side * (1 - share / r) / 2) + (hy - t) * k, name = this.print(0, 'lettres');
    this.desk.into(this);
    await this.play(320, x => {
      const u = smooth(0, 1, 1 - (1 - x) * (1 - x));   // leaves at once, lands softly
      // Its words come with the name. Without a graphics card they wait: there the page at rest carries its own jewel.
      if (x > .3 && !press.soft) { this.view.classList.add('ouverte'); this.scenes[0].classList.add('visible'); }
      if (this.garden) this.garden.lit = smooth(.05, .7, x);
      press.begin(w, h, this.quick * pace.fine); press.paper({}); press.paper({ page: name, veil: smooth(.3, .95, x) });
      this.dress(0, { k: mix(k, 1, u), at: [mix(x0, hx, u), mix(y0, hy, u)] }); started?.();
    });
    this.settle();
  }
  // Without ceremony: the page is simply there. `softly`: it comes out of the white.
  async openAtOnce(softly) { this.shown = this.place(); await this.prepare(Math.round(this.shown)); if (softly) this.view.classList.add('parait'); this.settle(); }
  settle() { if (this.gone) return; this.desk.into(this); this.opened = true; this.view.classList.add('ouverte'); this.shown = this.led = this.placed = this.place(); this.painted = ''; this.wake(); this.load(); }

  async prepare(i) {
    const s = this.items[i]; if (!s) return;
    if (this.press.soft) reveal(this.scenes[i]); else for (const e of this.scenes[i].querySelectorAll('picture:not(:has(.blanc))')) reveal(e);
    await Promise.all([document.fonts.ready, this.press.ready, i < 5 ? this.garden?.ready : null, ...this.prints.has(i) ? [] : [...this.scenes[i].querySelectorAll('figure:not(.bijou) img:not(.blanc)')].map(m => develop(m, this.quick)), ...[s.src, s.fire, s.shade, ...s.stands.map(x => x.src)].filter(Boolean).map(src => this.desk.picture(src, true, s.need))]);
  }

  // Pages within reach of page i, nearest first, those to come before those already seen.
  around(i, reach = 2) { return this.scenes.map((s, j) => j).filter(j => Math.abs(j - i) <= reach).sort((a, b) => Math.abs(a - i - .1) - Math.abs(b - i - .1)); }

  // Brings in what the visitor is about to see, one page after the other. What is far behind leaves the memory.
  async load() {
    const here = this.nearest = Math.round(this.shown), round = this.round = {};
    for (const i of this.around(here)) {
      await this.prepare(i); if (this.gone || this.round !== round) return;
      if (Math.abs(i - this.shown) < 2) { if (Math.round(this.shown) === i) this.painted = ''; this.ahead(); this.wake(); }
    }
    this.desk.tidy(); for (const [name, t] of this.prints) if (Math.abs(parseInt(name) - here) > this.reach()) { this.press.forget(t); this.prints.delete(name); }
  }

  // How many pages on each side are kept printed. A print weighs as much as the screen: a phone and a very large screen keep fewer.
  reach() { return TOUCH.matches || this.w * this.h * this.quick * this.quick > 3.2e6 ? 1 : 2; }

  place() { return clamp(-this.root.getBoundingClientRect().top / this.h, 0, this.scenes.length - 1); }
  // A finger can catch a page that was finishing by itself, ahead of the scroll or behind it. The gesture then goes on from what is
  // seen, always the way of the finger, and the two meet again at the next page.
  follow(place) {
    const from = this.placed ?? place, at = this.led ?? from, last = this.scenes.length - 1, d = place - from;
    if (Math.abs(d) < 1e-6) return at;
    const meet = d > 0 ? Math.min(last, Math.floor(Math.max(at, from) + 1e-3) + 1) : Math.max(0, Math.ceil(Math.min(at, from) - 1e-3) - 1), left = meet - from;
    return left * d <= 0 || Math.abs(d) >= Math.abs(left) ? place : meet - (meet - at) * (meet - place) / left;
  }
  goTo(i, soft) { scrollTo({ top: this.root.getBoundingClientRect().top + scrollY + i * this.h, behavior: soft ? 'smooth' : 'instant' }); }

  // Pages about to be shown are drawn by the browser beforehand, all but transparent: no blank frame when the wings are flat,
  // and no large photograph to decode while they move.
  ready(...list) { this.scenes.forEach((s, j) => s.classList.toggle('prete', list.includes(j))); }

  rest(i) {
    if (this.current === i && !this.folding) return;
    if (this.folding && !this.soft) this.desk.rest = Math.max(this.desk.rest, performance.now() + APART / 3);
    if (this.filming !== undefined) { const f = this.filming; this.filming = undefined; this.stale(f); }
    this.current = i; this.arrived = performance.now(); this.folding = this.breathed = false; this.painted = ''; this.view.classList.remove('plie');
    // Without a graphics card a page at rest is shown by the browser itself, at full sharpness: the drawing only serves to move.
    this.plain = this.press.soft && !this.night_(i); if (this.night_(i)) { this.press.forget(this.night); this.night = null; } this.view.classList.toggle('nette', this.plain);
    this.scenes.forEach((s, j) => s.classList.toggle('visible', j === i)); this.ready(i); this.voyage?.settle(i); this.legible((x, y) => this.tone(i, x, y));
    this.root.dispatchEvent(new CustomEvent('scene', { detail: i }));
  }

  // Prints the neighbours while nothing moves, so the wings never open on a slow frame.
  ahead() {
    clearTimeout(this.later);
    const wanted = () => this.around(this.current, this.reach()).filter(j => !this.night_(j) && !this.prints.has(j) && [this.items[j].src, ...this.items[j].stands.map(x => x.src)].every(src => !src || this.desk.pictures.get(src)?.t));
    this.later = setTimeout(() => {
      if (this.folding || !this.opened || this.gone || this.press.lost) return;
      const j = wanted()[0], i = this.current; if (j !== undefined) { this.print(j); return this.ahead(); }
      // The page that is about to be covered is kept as one picture, then drawn again as it stands.
      const kept = this.voyage && i <= this.voyage.last ? i === 0 && this.voyage.keep() : i < this.scenes.length - 1 && this.frozenOf !== this.key(i) && this.freeze(i);
      if (this.rehearse(i) || kept) { this.painted = ''; this.wake(); if (!this.plain) { this.press.begin(this.w, this.h, this.fine); this.still(i); } }
      this.ready(i - 1, i, i + 1);
    }, 140);
  }

  // The first movements are drawn once, unseen, while nobody touches anything: a machine needs time to learn a drawing, and
  // would take it in the middle of the first gesture.
  rehearse(i) {
    if (this.learned || i >= this.scenes.length - 1) return false;
    this.learned = true;
    for (const base of this.voyage && i === 0 ? [0, 1, 2, this.voyage.last] : [i]) for (const t of [.1, .5]) { this.stringsOf = null; this.turn(base, t); }
    this.voyage?.settle(i); this.legible((x, y) => this.tone(i, x, y)); return true;
  }

  wake() { if (!this.running && !this.gone) { this.running = true; this.before = performance.now(); requestAnimationFrame(t => this.tick(t)); } }

  perched() { return this.w < 700 ? 40 : SIZE; }   // size of the butterfly that waits on a jewel

  // Small lives of a page at rest: the wings of the moth, and the garden behind the opening of the ring.
  breathe(i, now) {
    const s = this.items[i], { press } = this, last = i === this.scenes.length - 1, garden = this.night_(i);
    if (garden) { press.begin(this.w, this.h, this.quick * pace.fine); return this.voyage.draw(0, now, i); }
    const spots = [], cue = s.jewel && !last; if (cue) { const r = this.perched() * 1.4; spots.push([s.perch[0] - r, s.perch[1] - r, 2 * r, 2 * r]); }
    if (this.garden && i === 0) spots.push(this.garden.opening());
    press.begin(this.w, this.h, this.fine, { clear: false });
    for (const [n, spot] of spots.entries()) {
      press.only(...spot); this.still(i, { now });
      if (cue && n === 0) this.moth.draw(press, s.perch, now, { size: this.perched() });
    }
  }

  tick(now) {
    if (!this.opened || this.press.lost || this.gone) { this.running = false; return; }
    // The time given to a frame can be earlier than the moment that asked for it: never step backwards.
    const lapse = now - this.before, dt = clamp(lapse, 0, 64), last = this.scenes.length - 1; this.before = now;
    const place = this.place(), moved = place - (this.placed ?? place), idle = now - this.lastScroll > (TOUCH.matches ? 220 : 140) && !this.held, gone = -this.root.getBoundingClientRect().top / this.h > last + .002, led = this.led = TOUCH.matches && !gone ? this.follow(place) : place; this.placed = place;
    if (Math.abs(moved) > 1e-4) { this.towards = Math.sign(moved); this.settled = undefined; }
    // When scrolling stops between two pages the one it was going to comes. A short gesture is enough: a tenth of the way for a
    // finger, one notch of the wheel of a mouse.
    const ahead = TOUCH.matches ? .9 : 1 - clamp(36 / this.h, .025, .2);
    if (!idle) this.settled = undefined; else this.settled ??= clamp(this.towards < 0 ? Math.ceil(led - ahead) : Math.floor(led + ahead), 0, last);
    const goal = idle ? this.settled : led;
    // The drawing follows the hand, but never so fast that a movement becomes a flash. Whoever goes far is not kept waiting: the
    // further the hand is, the quicker the pages follow it.
    const least = dt * Math.max(1, (Math.abs(goal - this.shown) - .35) * 1.9) / (!this.folding ? FAN : this.voyage && this.between < this.voyage.last ? (this.between ? 850 : JOURNEY) : this.soft ? SLIDE : FAN);
    this.shown = clamp(this.shown + clamp((goal - this.shown) * (1 - Math.exp(-dt / (idle ? (TOUCH.matches ? 190 : 140) : 75))), -least, least), 0, last);
    if (Math.abs(goal - this.shown) < (TOUCH.matches && idle ? .05 : .0008)) this.shown = goal;   // the wings are flat before the count is round
    if (TOUCH.matches && idle && !gone && Math.abs(this.shown - place) < 1) this.led = this.shown;   // where a finger would catch it
    // Once the page is there the scrollbar joins it, unseen: the next gesture starts from the page itself.
    if (idle && this.shown === goal && !gone) { if (Math.abs(place - goal) > .002) this.goTo(goal); this.led = goal; this.placed = this.place(); }
    if (Math.round(this.shown) !== this.nearest) this.load();
    // Once the stage is out of sight nobody needs the pages in between: it is at its end at once, and the rest of the page is white.
    if (gone && this.root.getBoundingClientRect().bottom <= 0) this.shown = goal;
    this.voyage?.threshold(this.shown < .5); if (this.voyage) this.dark(!gone && this.shown > .45 && this.shown < this.voyage.last + .5);
    const base = Math.min(Math.floor(this.shown), this.scenes.length - 1), f = this.shown - base, t = clamp((f - .06) / .88);
    const box = this.view.getBoundingClientRect(), seen = box.bottom > 0 && box.top < innerHeight && !document.hidden;
    this.onLeave?.(box.top < -1);
    if (seen || this.current === undefined) {
      if (t <= 0 || t >= 1) {
        const i = t >= 1 ? base + 1 : base, garden = this.night_(i); this.rest(i);
        // Full finesse only once the hand has stopped: a page that is merely crossed stays as light as the movement.
        const finesse = idle ? this.fine : Math.min(this.fine, this.quick * pace.fine), state = `${i} ${this.w} ${this.h} ${finesse}`;
        if (this.plain) this.breathed = true;
        else if (this.painted !== state) { this.press.begin(this.w, this.h, finesse); this.still(i); this.painted = state; }
        // A busy machine keeps its breath for what the visitor asks: the small lives stop.
        if (!this.plain && !this.desk.menu.up && (idle || garden) && (pace.fine >= LEAST || !this.breathed) && now - (this.breath || 0) > (garden ? 14 : 30)) { this.breath = now; this.breathe(i, now); this.breathed = true; }
      } else {
        this.painted = ''; if (this.folding) pace.frame(lapse);
        if (this.between !== base || !this.folding) {
          this.between = base; this.ready(base, base + 1);
          // The page that is left may hold a film: it leaves with the image the film was at.
          const here = this.current; if (here !== undefined && this.scenes[here].querySelector('video.joue')) { if (here === base) this.frozenOf = null; else { this.filming = here; this.stale(here); } }
          // Two gestures in a row: the first page opens as a fan, the next one simply follows.
          const fan = !(this.voyage && base < this.voyage.last); this.soft = fan && now < this.desk.rest; if (fan && !this.soft) this.desk.rest = now + APART;
        }
        this.turn(base, t);
        if (!this.folding) { this.folding = true; this.view.classList.add('plie'); this.view.classList.remove('nette'); this.root.dispatchEvent(new CustomEvent('scene', { detail: -1 })); }
      }
    }
    if (this.shown === goal && idle && !this.calm) { this.calm = true; this.ahead(); } else if (this.shown !== goal || !idle) this.calm = false;
    // Nothing moves and nobody has touched anything for a while: no more drawing until the next gesture.
    const asleep = this.shown === goal && idle && this.breathed && (pace.tired > 1 || now - Math.max(this.touched || 0, this.arrived || 0) > AWAKE);
    if ((seen && !asleep) || this.shown !== goal || !idle) requestAnimationFrame(x => this.tick(x)); else this.running = false;
    if (pace.tired > 3) this.desk.simplify();
  }
}
