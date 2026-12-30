import { createPress } from './pli.js?v=214e8b68';
import { AVIF, Stage, pace, reveal } from './feuille.js?v=214e8b68';
import { Garden, Voyage } from './voyage.js?v=214e8b68';
import { Views } from './vues.js?v=214e8b68';
import { createGuide } from './guide.js?v=214e8b68';
import { createLoupe } from './loupe.js?v=214e8b68';
import { cutStones } from './pierres.js?v=214e8b68';
import { createPurchase } from './achat.js?v=214e8b68';
import { Drawing } from './dessin.js?v=214e8b68';
import { Flight } from './envol.js?v=214e8b68';
import { createTravel } from './aller.js?v=214e8b68';

const html = document.documentElement, head = document.querySelector('.tete'), still = matchMedia('(prefers-reduced-motion: reduce)');
const store = (() => { try { sessionStorage.setItem('_', 1); return sessionStorage; } catch { return { getItem() {}, setItem() {} }; } })();

// The scrollbar of a computer may take room beside the page, above all on Windows: what is as wide as the page leaves it out.
const gutter = () => document.body.style.setProperty('--barre', `${matchMedia('(hover: hover)').matches ? Math.min(24, Math.max(0, innerWidth - html.clientWidth)) : 0}px`);
gutter(); addEventListener('resize', gutter, { passive: true });

// The drawing table: one canvas for the pages, and the pictures it uses. `rest` is the moment before which no other fan opens.
const toile = Object.assign(document.createElement('canvas'), { className: 'toile' }); toile.setAttribute('aria-hidden', 'true');
const attempt = f => { try { return f(); } catch (e) { console.error(e); return null; } };
const wait = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));
const desk = {
  press: html.classList.contains('plis') ? attempt(() => createPress(toile)) : null, pictures: new Map(), rest: 0,
  // A jewel is named without its size. `need` is the number of pixels it really takes on this screen: the smallest file that covers it is fetched.
  picture(src, mips = true, need = Math.min(devicePixelRatio || 1, 3) * (innerWidth < 900 ? innerWidth * .9 : innerHeight * .8), fit = Infinity) {
    if (!src || !this.press) return Promise.resolve();
    if (!this.pictures.has(src)) {
      const entry = {}, file = /\.\w+$/.test(src) ? src : AVIF ? `${src}-${[800, 1200, 1700, 2400].find(v => v > need * .9) || 2400}.avif` : `${src}-1200.webp`;
      entry.ready = fetch(file).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(async b => { if (b.width > fit * 1.2) { const whole = b; b = await createImageBitmap(whole, { resizeWidth: fit, resizeHeight: Math.round(whole.height * fit / whole.width), resizeQuality: 'high', premultiplyAlpha: 'premultiply' }); whole.close(); } await this.calm(); return b; }).then(b => { if (this.pictures.get(src) === entry) entry.t = this.press.texture(b, null, mips); b.close(); }).catch(() => this.pictures.delete(src));
      this.pictures.set(src, entry);
    }
    return this.pictures.get(src).ready;
  },
  // Too much for this machine, even at its coarsest: the pages follow one another plainly, for the whole visit.
  simplify() { if (this.press.lost) return; this.press.lost = true; store.setItem('simple', 1); html.classList.remove('plis'); reveal(document); },
  // A picture reaches the graphics card between two movements, never during one.
  async calm() { for (let n = 0; n < 15 && [...this.stages].some(s => s.folding); n++) await new Promise(r => setTimeout(r, 40)); },
  // Its transform belongs to the press, which may be drawing small: only the size is set here.
  show(w, h) { toile.className = 'toile passage'; toile.style.width = `${w}px`; toile.style.height = `${h}px`; if (toile.parentNode !== document.body) document.body.append(toile); },
  into(stage) { toile.className = 'toile'; toile.style.width = toile.style.height = ''; stage.view.prepend(toile); },
  hide() { toile.remove(); },
  // Gives back the memory of the pictures that no near page uses. Two stages are at work while one page takes the place of another.
  stages: new Set(),
  tidy() { const used = new Set([...this.stages].flatMap(g => [...g.items.filter((s, i) => Math.abs(i - (g.nearest || 0)) < 4).flatMap(s => [s.src, s.fire, s.shade, ...s.stands.map(x => x.src)]), ...g.garden?.sources || []])); for (const [src, e] of this.pictures) if (!used.has(src) && e.t) { this.press.forget(e.t); this.pictures.delete(src); } },
  // The menu of small screens: a white sheet behind the emblem, whose words come out of a blur like the letters of her film.
  menu: {
    get up() { return head.querySelector('.menu')?.open; },
    open() { const m = head.querySelector('.menu'); m.showModal(); m.focus({ preventScroll: true }); m.getBoundingClientRect(); m.classList.add('ouvert'); },
    async close() { const m = head.querySelector('.menu'); if (!m?.open || m.classList.contains('part')) return; m.classList.replace('ouvert', 'part'); await wait(390); m.close(); m.classList.remove('part'); },
  },
};
toile.addEventListener('webglcontextlost', () => reveal(document));
if (!desk.press) html.classList.remove('plis'); else if (desk.press.soft) { pace.soften(); html.classList.add('doux'); }
html.classList.add('pret');
// One class says that a dialog is open: a rule that looks for it in the whole page would be worked out again at every change.
new MutationObserver(() => html.classList.toggle('dialogue', !!document.querySelector('dialog[open]'))).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
head.addEventListener('focusin', e => head.classList.toggle('tenu', e.target.matches(':focus-visible'))); head.addEventListener('focusout', () => head.classList.remove('tenu'));

// The films exist in two formats. The lighter one is only worth it where a chip reads it: elsewhere the processor would do the work,
// for five films at once, and the page would not follow the hand any more. Until this is known, the one every machine reads is used.
const light = (async () => { try { return (await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.05M.08"', width: 720, height: 1280, bitrate: 700000, framerate: 30 } })).powerEfficient; } catch { return false; } })();

// Sound: off until asked for, then remembered for the visit.
let harpsichord = null, playing = false;
const onPluck = (scene, x) => harpsichord && harpsichord.ctx.state === 'running' && harpsichord.pluck(scene, x);
const soundSigns = () => document.querySelectorAll('[data-son]').forEach(b => { b.setAttribute('aria-pressed', playing); b.setAttribute('aria-label', playing ? b.dataset.off : b.dataset.on); });
async function sound(on, greet) {
  if (on && !harpsichord) harpsichord = (await import( './son.js?v=214e8b68')).createHarpsichord();
  if (harpsichord) await (on ? harpsichord.ctx.resume() : harpsichord.ctx.suspend());
  if (on && greet) harpsichord.chord();
  playing = on; store.setItem('son', on ? 1 : 0); soundSigns();
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-son]')) sound(!playing, true);
  if (e.target.closest('[data-menu]')) desk.menu.open();
  else if (e.target.closest('.menu [data-ferme]')) desk.menu.close();
});
// On a phone the header leaves on the way down and comes back on the way up: the page has the whole window.
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY, d = y - lastY; if (Math.abs(d) < 6) return; lastY = y;
  head.classList.toggle('cache', d > 0 && y > 160 && !(html.classList.contains('sur-feuille') && html.classList.contains('plis') && !html.classList.contains('hors-feuille')));
}, { passive: true });
head.addEventListener('cancel', e => { e.preventDefault(); desk.menu.close(); }, true);

// Everything a page needs once it is on screen. Returns what puts it away.
function mount(page, stage) {
  if (!stage) reveal(page);
  const bin = new AbortController(), { signal } = bin, eyes = [], all = q => [...page.querySelectorAll(q)], eye = (f, o) => { const e = new IntersectionObserver(f, o); eyes.push(e); return e; };
  const stones = cutStones(all('.pierre'), signal);

  // A film starts by itself when it is reached, from its first image, and rests as soon as it is left. A click pauses or resumes it.
  // The one that ends stays on its last image until it is reached again.
  // Those of the row that slides are fetched before it is reached, start before they come into view, and go on where they were.
  // They hold still while the row slides: a browser that plays films gives the finger only half its images.
  const films = all('video'), row = page.querySelector('.reels'), slides = v => !!row?.contains(v), visible = new Set(), beside = new Set(), left = new Set(), paused = new Set(still.matches ? films : []);
  const refresh = () => films.forEach(v => {
    const scene = v.closest('.plis .feuille > .scene'), here = (slides(v) ? row.here && !row.moves && beside.has(v) : visible.has(v)) && (!scene || scene.classList.contains('visible'));
    if (!here) { left.add(v); v.pause(); } else if (paused.has(v)) v.pause();
    else if (v.paused) {
      if (left.delete(v) && v.readyState && !slides(v)) v.currentTime = 0; else if (v.ended) return;
      v.play().then(() => v.classList.add('joue')).catch(e => e.name === 'NotAllowedError' && v.closest('.film').classList.add('arrete'));
    }
  });
  const watch = eye(list => { list.forEach(({ target: v, intersectionRatio: r }) => { if (r >= (v.loop ? .15 : .45)) visible.add(v); else if (r < .15) visible.delete(v); }); refresh(); }, { threshold: [0, .15, .45] });
  if (row) {
    const near = eye(([e]) => { if (e.isIntersecting) { near.disconnect(); if (!still.matches) row.querySelectorAll('video').forEach(v => { v.preload = 'auto'; v.load(); }); } }, { rootMargin: '120% 0px' }); near.observe(row);
    eye(([e]) => { row.here = e.isIntersecting; refresh(); }, { rootMargin: '10% 0px' }).observe(row);
    let rest; row.addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(() => { row.moves = false; if (!signal.aborted) refresh(); }, 140); if (!row.moves) { row.moves = true; refresh(); } }, { passive: true, signal });
    const neighbours = eye(list => { list.forEach(e => e.isIntersecting ? beside.add(e.target) : beside.delete(e.target)); refresh(); }, { root: row, rootMargin: '0px 75%' }); row.querySelectorAll('video').forEach(v => neighbours.observe(v));
  }
  light.then(yes => { if (yes) films.forEach(v => { const s = v.querySelector('source[src*=".av1."]'); if (s && v.paused && v.networkState !== 2 && s !== v.firstElementChild) { v.prepend(s); if (v.readyState || v.preload !== 'none') v.load(); } }); });
  if (still.matches) films.forEach(v => v.closest('.film').classList.add('arrete'));
  films.forEach(v => { if (!slides(v)) watch.observe(v); const b = v.closest('.film').querySelector('button'); b?.addEventListener('click', () => { if (v.ended) { left.add(v); return refresh(); } paused.has(v) ? paused.delete(v) : paused.add(v); refresh(); b.setAttribute('aria-label', paused.has(v) ? b.dataset.lecture : b.dataset.pause); }, { signal }); });
  stage?.root.addEventListener('scene', refresh, { signal });

  // The end of a page builds itself when it is reached.
  all('[data-nait]').forEach(s => { s.querySelectorAll('.detail > .titre, dt, dd, .voisine > .petit, .voisine > .nom').forEach((e, i) => e.style.setProperty('--n', i)); const e = eye(([x]) => { if (x.isIntersecting) { e.disconnect(); s.classList.add('la'); } }, { rootMargin: '0px 0px -22% 0px' }); e.observe(s); });
  // The closing film is made ready while the page above it is read, and starts when half of it is in the window. Like every film
  // of the site it stops as soon as it is left, and starts from its first image when it is reached again.
  const flights = still.matches ? [] : all('[data-finale]').map(s => {
    const film = new Flight(s), near = eye(([x]) => { if (x.isIntersecting) { near.disconnect(); film.prepare(); } }, { rootMargin: '250% 0px' }), here = eye(list => { const x = list.at(-1); if (!x.isIntersecting) film.rest(); else if (x.intersectionRatio >= .5) film.play(); }, { threshold: [0, .5] });
    near.observe(s); here.observe(s); return film;
  });
  // On a phone the tile under the finger shows its other picture, without a press, and takes back the first one when the finger is elsewhere.
  const tiles = all('.tuile'); let under = null;
  if (tiles.length && matchMedia('(hover: none)').matches) for (const type of ['touchstart', 'touchmove']) page.addEventListener(type, e => {
    const f = e.touches[0], t = document.elementFromPoint(f.clientX, f.clientY)?.closest('.tuile') || null;
    if (t === under) return; under?.changeView?.(0); under = t; t?.changeView?.(1);
  }, { passive: true, signal });

  const views = all('[data-vues]').map(f => new Views(f, signal)); createGuide(page, signal);

  const glass = page.querySelector('.loupe'), loupe = glass && createLoupe(glass);
  all('[data-loupe]').forEach(b => b.addEventListener('click', e => loupe.open(b.parentElement.querySelector('img'), e.detail ? [e.clientX, e.clientY] : null), { signal }));

  // Purchase: every "buy" button opens the sheet of the piece. On phones a bar keeps one within reach of the thumb.
  const sheet = page.querySelector('.feuille-achat'), purchase = sheet && createPurchase(sheet), bar = page.querySelector('.barre');
  if (purchase) page.addEventListener('click', e => {
    const b = e.target.closest('[data-achat]'); if (!b || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); purchase.open();
  }, { signal });
  if (bar) {
    const near = new Set(), show = () => bar.classList.toggle('la', !near.size && (stage ? stage.current > 0 : scrollY > innerHeight * .7));
    const end = eye(list => { list.forEach(x => x.isIntersecting ? near.add(x.target) : near.delete(x.target)); show(); }); all('.fiche dl, .pied').forEach(x => end.observe(x));
    stage?.root.addEventListener('scene', show, { signal }); addEventListener('scroll', show, { passive: true, signal });
  }

  // Contact form: writes the e-mail, the visitor sends it.
  page.querySelector('[data-courrier]')?.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(e.target), subject = `${d.get('sujet')}, ${d.get('nom')}`;
    location.href = `mailto:${e.target.dataset.courrier}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(d.get('message') + '\n\n' + d.get('nom'))}`;
  }, { signal });
  const about = new URLSearchParams(location.search).get('piece'), message = page.querySelector('[name=message]');
  if (about && message) { const option = [...page.querySelectorAll('[name=sujet] option')][2]; if (option) option.selected = true; message.value = `${about.slice(0, 80)}\n\n`; }

  return { stage, leave() { bin.abort(); eyes.forEach(e => e.disconnect()); stones?.disconnect(); views.forEach(v => v.leave()); films.forEach(v => v.pause()); flights.forEach(f => f.leave()); } };
}
mount.stage = (root, header) => {
  const s = new Stage(root, desk, { onPluck, head: header }); desk.stages.add(s); s.pace = pace; s.onLeave = gone => html.classList.toggle('hors-feuille', gone);
  const sketch = root.querySelector('img[src*="sm-dessin"], img[data-src*="sm-dessin"]');
  if (sketch) { const i = s.scenes.indexOf(sketch.closest('.scene')), d = new Drawing(sketch, () => s.stale(i)); d.ready.catch(() => {}); root.addEventListener('scene', e => { if (e.detail === i) d.play(); }); new ResizeObserver(() => d.draw()).observe(sketch.closest('figure')); }
  if (root.querySelector('.sc-jardin')) s.voyage = s.garden = new Voyage(s); else if (root.querySelector('[data-trou]')) s.garden = new Garden(s);
  return s;
};

// First page of the visit: her emblem draws itself, then its wings open and are the page. Afterwards a page is simply there.
const page = document.querySelector('.page'), root = page.querySelector('[data-scenes]'), stage = desk.press && root ? mount.stage(root, head) : null;
const live = mount(page, stage), travel = createTravel(desk, mount); travel.start(live);
if (stage) {
  const crest = html.classList.contains('premiere') && scrollY < 40 ? document.querySelector('.ouverture') : null;
  stage.measure(true); store.setItem('vu', 1);
  if (!crest) { const y = scrollY; html.classList.remove('premiere'); stage.openAtOnce(true).then(() => { html.classList.add('ouvert'); if (y) scrollTo({ top: y, behavior: 'instant' }); }); }
  else {
    stage.withHead = true;
    Promise.all([document.fonts.ready.then(() => stage.measure(true)), stage.prepare(0), new Promise(r => setTimeout(r, Math.max(0, 1750 - performance.now())))])
      .then(() => { crest.classList.add('part'); return stage.open({ duration: 1600, under: 'window' }); })
      .then(() => { stage.withHead = false; stage.stale(0); html.classList.remove('premiere'); html.classList.add('ouvert'); });
  }
} else { html.classList.remove('premiere'); html.classList.add('ouvert'); }
