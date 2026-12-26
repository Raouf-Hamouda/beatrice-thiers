// From one page to another. The next page is fetched and prepared unseen, then takes the place of the one that is left through
// a breath of white: the fans belong to the pages one scrolls through. When both show the same jewel, it stays, or goes to its place.
import { develop, version } from './feuille.js?v=02a1ab2d';

const wait = ms => new Promise(r => setTimeout(r, ms)), pathOf = url => { const u = new URL(url, location.href); return u.pathname + u.search; };

export function createTravel(desk, mount) {
  const pages = new Map(), head = document.querySelector('.tete'); let live, busy = false, wanted = null, here = pathOf(location.href);
  history.scrollRestoration = 'manual';

  const fetched = path => {
    if (!pages.has(path)) pages.set(path, fetch(path).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')).catch(e => { pages.delete(path); throw e; }));
    return pages.get(path);
  };
  // As soon as a link is aimed at, its page and its first picture are brought in.
  async function foresee(path) {
    try {
      const doc = await fetched(path), jewel = doc.querySelector('.scene .bijou img, main .bijou img');
      if (jewel) { desk.picture(jewel.dataset.source); desk.picture(jewel.dataset.eclat); desk.picture(jewel.dataset.ombre); return; }
      const first = doc.querySelector('main img'); if (!first) return;
      const i = new Image(), v = version(first); i.sizes = v.sizes; i.srcset = v.srcset;
    } catch { /* the link still works by itself */ }
  }

  function dressHead(doc) {
    const other = doc.querySelector('.tete');
    if (doc.documentElement.lang !== document.documentElement.lang) head.innerHTML = other.innerHTML;
    else for (const [i, a] of [...head.querySelectorAll('a')].entries()) { const b = other.querySelectorAll('a')[i]; if (!b) continue; a.href = b.getAttribute('href'); b.hasAttribute('aria-current') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }
    const html = document.documentElement; html.lang = doc.documentElement.lang; html.style.cssText = doc.documentElement.style.cssText; for (const c of ['sur-feuille', 'seuil']) html.classList.toggle(c, doc.documentElement.classList.contains(c)); document.title = doc.title;
    document.querySelector('link[rel=canonical]')?.setAttribute('href', doc.querySelector('link[rel=canonical]')?.getAttribute('href') || '');
  }

  async function go(url, { push = true, y = 0, tile } = {}) {
    const path = pathOf(url);
    if (busy) { wanted = [url, { push, y }]; return; }
    busy = true; document.documentElement.classList.add('attente');
    let doc; try { doc = await fetched(path); } catch { location.href = url; return; }
    const old = document.querySelector('.page'), next = document.importNode(doc.querySelector('.page'), true), leaving = live.stage;
    if (push) { history.replaceState({ y: scrollY }, ''); history.pushState({ y: 0 }, '', url); }
    here = path; next.classList.add('cachee', 'dessous'); old.after(next);
    const root = next.querySelector('[data-scenes]'), stage = root && desk.press && !desk.press.lost ? mount.stage(root, head) : null, jewel = root?.querySelector('.scene .bijou img')?.dataset.source;
    const same = stage && y === 0 && jewel && leaving?.items[leaving.current]?.src === jewel && leaving.view.getBoundingClientRect().top > -1;
    if (stage) { stage.measure(true); await Promise.race([stage.prepare(0), wait(700)]); }
    else await Promise.race([Promise.all([document.fonts.ready, ...[...next.querySelectorAll('main img')].slice(0, 4).map(m => develop(m, Math.min(devicePixelRatio || 1, 1.5)))]), wait(350)]);
    // The menu stays up while the next page takes its place behind it, then lets it be seen. Otherwise the page goes into the white,
    // and the next one comes out of it. The jewel of a tile remains, and goes to its place.
    if (doc.documentElement.lang !== document.documentElement.lang) await desk.menu.close();
    const hidden = desk.menu.up; let flight = null;
    if (!hidden && !same) {
      const frame = stage && jewel && tile?.querySelector('.cadre'), box = frame?.getBoundingClientRect(), seen = frame?.querySelector('img');
      if (seen?.currentSrc?.includes(`${jewel}-tuile`)) { const c = Object.assign(new Image(), { src: seen.currentSrc, className: 'emporte' }); c.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`; document.body.append(c); flight = { from: [box.left, box.top, box.width], copy: c }; }
      old.classList.add('efface'); await wait(70);
    }
    leaving?.leave(); live.leave(); dressHead(doc); next.classList.remove('dessous'); old.remove(); scrollTo({ top: y, behavior: 'instant' });
    if (y) await new Promise(requestAnimationFrame);
    if (stage) stage.measure(true);
    if (flight) { next.classList.remove('cachee'); next.classList.add('douce'); await stage.bring(flight.from, () => flight.copy.remove()); }
    else { if (stage) await stage.openAtOnce(); next.classList.remove('cachee'); if (hidden) await desk.menu.close(); else next.classList.add(same ? 'douce' : 'parait'); }
    live = mount(next, stage); desk.tidy();
    document.documentElement.classList.remove('attente'); busy = false;
    const title = next.querySelector('h1'); if (title && push) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
    setTimeout(ahead, 600);
    if (wanted) { const [u, o] = wanted; wanted = null; if (pathOf(u) !== here) go(u, o); }
  }

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.matches('[data-achat]') || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || /\.\w+$/.test(a.pathname)) return;
    if (pathOf(a.href) === here) { if (!a.hash) { e.preventDefault(); if (desk.menu.up) desk.menu.close(); scrollTo({ top: 0, behavior: 'smooth' }); } return; }
    e.preventDefault(); a.classList.add('choisi'); go(a.href, { tile: a.closest('.tuile') }).finally(() => a.classList.remove('choisi'));
  });
  addEventListener('popstate', e => { if (pathOf(location.href) !== here) go(location.href, { push: false, y: e.state?.y || 0 }); });
  for (const type of ['pointerover', 'touchstart', 'focusin']) document.addEventListener(type, e => { const a = e.target.closest?.('a[href]'); if (a && a.origin === location.origin && !a.target && !/\.\w+$/.test(a.pathname) && pathOf(a.href) !== here) foresee(pathOf(a.href)); }, { passive: true });
  // The pages this one leads to are fetched once it is quiet, the other language first: a link then answers at once.
  function ahead() {
    if (navigator.connection?.saveData) return;
    const links = [...new Set([...head.querySelectorAll('a[hreflang], .nav a, .menu a'), ...document.querySelectorAll('.page a')].filter(a => a.origin === location.origin && !a.target && !a.matches('[data-achat]') && !/\.\w+$/.test(a.pathname)).map(a => pathOf(a.href)))].filter(p => p !== here && !pages.has(p));
    (async () => { for (const p of links) { if (busy) return; await fetched(p).catch(() => {}); } })();
  }
  return { start(first) { live = first; setTimeout(ahead, 1200); } };
}
