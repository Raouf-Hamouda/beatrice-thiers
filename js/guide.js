// The butterfly of folded paper that shows which pictures can be changed. It waits on one of them, wings beating; once the
// picture has been changed it flutters down to the next one, even if that one is further down the page.
const still = matchMedia('(prefers-reduced-motion: reduce)');

// The way down, from where it was, [dx, dy] away, to its new place: a hop, then the fall of a leaf.
function fall(dx, dy) {
  const n = 40, turns = Math.min(3, 1.5 + Math.abs(dy) / 900), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = Math.max(0, (t - .08) / .92), go = u * u * (3 - 2 * u), quiet = Math.sin(Math.PI * t), a = 2 * Math.PI * turns * t;
    out.push({ transform: `translate(${(dx * (1 - go) + 46 * Math.sin(a) * quiet).toFixed(1)}px, ${(dy * (1 - go) - 30 * Math.sin(Math.PI * Math.min(1, t / .3)) * (t < .3) - 9 * Math.cos(2 * a) * quiet).toFixed(1)}px) rotate(${(17 * Math.cos(a) * quiet).toFixed(1)}deg)` });
  }
  return out;
}

export function createGuide(page, signal) {
  const moth = page.querySelector('.papillon'); if (!moth) return;
  const cards = [...page.querySelectorAll('figure[data-vues]')], used = new Set(); let home = moth.closest('figure'), flight;
  const next = () => cards.slice(cards.indexOf(home) + 1).find(c => !used.has(c) && c.getBoundingClientRect().bottom > 0);

  async function leave() {
    const to = next(), from = moth.getBoundingClientRect(); flight?.cancel();
    if (!to) {   // the last one: it goes out through the top of the window
      if (still.matches) return moth.remove();
      moth.classList.add('vole'); flight = moth.animate([{ transform: 'none' }, { transform: 'translate(-30px, 26px) rotate(-14deg)', offset: .16 }, { transform: `translate(120px, ${-from.top * .5}px) rotate(16deg)`, offset: .6 }, { transform: `translate(60px, ${-from.top - 120}px) rotate(-6deg)` }], { duration: 1500, easing: 'ease-in-out' });
      await flight.finished.catch(() => {}); return moth.remove();
    }
    home = to; to.querySelector('.pose').prepend(moth); watch();
    if (still.matches) return;
    const here = moth.getBoundingClientRect(), dx = from.left - here.left, dy = from.top - here.top, mine = moth.animate(fall(dx, dy), { duration: Math.min(2600, 1100 + Math.abs(dy) * 1.1) });
    flight = mine; moth.classList.add('vole'); await mine.finished.catch(() => {}); if (flight === mine) moth.classList.remove('vole');
  }

  // Whoever scrolls past the picture without touching it finds the butterfly on the next one.
  const eye = new IntersectionObserver(([e]) => { if (!e.isIntersecting && e.boundingClientRect.bottom < 0 && next()) leave(); });
  const watch = () => { eye.disconnect(); eye.observe(home); };
  page.addEventListener('vue', e => { used.add(e.target); if (e.target === home) leave(); }, { signal });
  signal.addEventListener('abort', () => eye.disconnect()); watch();
}
