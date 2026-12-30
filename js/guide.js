// The butterfly of folded paper that shows which pictures can be changed. It waits on one of them, wings beating; once the
// picture has been changed it flutters down to the next one, even if that one is further down the page. It follows the visitor
// both ways: whoever goes back up finds it on the picture that comes back.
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
  const cards = [...page.querySelectorAll('figure[data-vues]')], used = new Set(); let home = moth.closest('figure'), flight, away = false, left = null, last = scrollY, timer;
  const next = () => cards.slice(cards.indexOf(home) + 1).find(c => !used.has(c) && c.getBoundingClientRect().bottom > 130);
  const showing = c => { const r = c.getBoundingClientRect(); return r.bottom > 130 && r.top < innerHeight; };   // enough of it below the header

  // To the picture `to`, from where it is, or from above the window when it had gone.
  async function fly(to) {
    const from = away ? { left: innerWidth * .6, top: -120 } : moth.getBoundingClientRect(); flight?.cancel();
    home = to; away = false; moth.style.visibility = ''; to.querySelector('.pose').prepend(moth);
    if (still.matches) return;
    const here = moth.getBoundingClientRect(), dx = from.left - here.left, dy = Math.max(-innerHeight, Math.min(innerHeight, from.top - here.top)), mine = moth.animate(fall(dx, dy), { duration: Math.min(2600, 1100 + Math.abs(dy) * 1.1) });
    flight = mine; moth.classList.add('vole'); await mine.finished.catch(() => {}); if (flight === mine) moth.classList.remove('vole');
  }

  // After the last picture it goes out through the top of the window.
  async function goOut() {
    const { top } = moth.getBoundingClientRect(); flight?.cancel(); away = true;
    if (!still.matches) {
      const mine = flight = moth.animate([{ transform: 'none' }, { transform: 'translate(-30px, 26px) rotate(-14deg)', offset: .16 }, { transform: `translate(120px, ${-top * .5}px) rotate(16deg)`, offset: .6 }, { transform: `translate(60px, ${-top - 120}px) rotate(-6deg)` }], { duration: 1500, easing: 'ease-in-out' });
      moth.classList.add('vole'); await mine.finished.catch(() => {}); if (flight !== mine) return;
      moth.classList.remove('vole');
    }
    if (away) moth.style.visibility = 'hidden';
  }

  // Whoever scrolls past the picture without touching it finds the butterfly on the next one; whoever comes back up, on the one
  // that comes back. The picture it has just left because it was changed does not call it again while it stays in sight.
  function follow() {
    const up = scrollY < last; if (Math.abs(scrollY - last) < 2) return; last = scrollY;
    if (left && !showing(left)) left = null;
    const { top, bottom } = home.getBoundingClientRect();
    if (!up) { if (!away && bottom <= 100) { const to = next(); if (to) fly(to); } return; }
    if (!away && top < innerHeight * .6 && bottom > 100) return;
    const to = (away ? cards : cards.slice(0, cards.indexOf(home))).findLast(c => c !== left && showing(c)); if (to) fly(to);
  }
  // Its wings rest while it is out of the window.
  const sight = new IntersectionObserver(([e]) => moth.classList.toggle('dort', !e.isIntersecting)); sight.observe(moth); signal.addEventListener('abort', () => sight.disconnect());
  addEventListener('scroll', () => { timer ||= setTimeout(() => { timer = 0; if (!signal.aborted) follow(); }, 120); }, { passive: true, signal });
  page.addEventListener('vue', e => { used.add(e.target); if (e.target !== home || away) return; left = home; const to = next(); to ? fly(to) : goOut(); }, { signal });
}
