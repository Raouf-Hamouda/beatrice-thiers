// Pictures with several views. A card is a small strip that slides under the finger, the wheel or its buttons: the browser moves
// it, so that a picture is always whole. A tile of the catalogue simply changes while it is pointed at.
export class Views {
  constructor(figure, signal) {
    Object.assign(this, { figure, frame: figure.querySelector('.cadre'), eyes: [], at: 0 });
    this.images = [...this.frame.querySelectorAll('img')];
    if (figure.dataset.vues === 'survol') return this.follow(figure.closest('a') || figure);
    const { frame } = this, still = matchMedia('(prefers-reduced-motion: reduce)');
    this.buttons = [...figure.querySelectorAll('[data-vue]')];
    const step = () => this.images.length > 1 ? frame.children[1].offsetLeft - frame.children[0].offsetLeft : frame.clientWidth;
    this.go = i => { frame.scrollTo({ left: i * step(), behavior: still.matches ? 'instant' : 'smooth' }); };
    this.buttons.forEach((b, i) => b.addEventListener('click', () => this.go(i), { signal }));
    frame.addEventListener('click', () => this.go((this.at + 1) % this.images.length), { signal });
    frame.addEventListener('scroll', () => { const i = Math.round(frame.scrollLeft / step()); if (i !== this.at) this.show(i); }, { passive: true, signal });
    // Every view is there before it is needed.
    const near = this.eye(([e]) => { if (e.isIntersecting) { near.disconnect(); this.images.forEach(m => { m.loading = 'eager'; }); } }, { rootMargin: '60% 0px' });
    near.observe(frame);
  }

  leave() { this.eyes.forEach(e => e.disconnect()); }
  eye(f, o) { const e = new IntersectionObserver(f, o); this.eyes.push(e); return e; }
  show(i) { this.at = i; this.figure.dispatchEvent(new CustomEvent('vue', { bubbles: true })); this.buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i)); }

  // The second picture of the tiles in the window is fetched as soon as one of them is pointed at.
  follow(link) {
    const turn = async i => {
      this.at = i; const m = this.images[i]; if (!m) return;
      if (i) { document.querySelectorAll('[data-vues=survol]').forEach(f => { const r = f.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) f.classList.add('eveillee'); }); await m.decode().catch(() => {}); }
      if (this.at === i) this.images.forEach((x, j) => x.classList.toggle('vue', j === i));
    };
    link.changeView = i => { if (this.at !== i) turn(i); };
    if (!matchMedia('(hover: hover)').matches) return;
    for (const [type, i] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0], ['click', 0]]) link.addEventListener(type, () => turn(i));
  }
}
