// A close look: the picture grows from its place on the page, follows the pointer, and goes back to its place. A cross leaves it.
import { fileFor, placed, shape } from './feuille.js?v=078084ce';

export function createLoupe(dialog) {
  const image = dialog.querySelector('img'), still = matchMedia('(prefers-reduced-motion: reduce)'), sharp = () => Math.min(devicePixelRatio || 1, 2);
  let source, size, place, goal, held, busy = false, gliding = false;

  const clampTo = (v, room) => room > 0 ? room / 2 : Math.min(0, Math.max(room, v));   // smaller than the window: in its middle
  const move = (x, y) => { place = [clampTo(x, innerWidth - size[0]), clampTo(y, innerHeight - size[1])]; image.style.transform = `translate(${place[0]}px, ${place[1]}px)`; };

  // The place of the picture on the page, and the part of it that its frame shows.
  function home() {
    const b = (source.closest('.bijou') || source).getBoundingClientRect(), [l, t, w, h] = placed(source, b, { left: 0, top: 0 }), k = w / size[0], cut = [b.top - t, l + w - b.right, t + h - b.bottom, b.left - l].map(v => `${Math.max(0, v / k)}px`);
    return { left: l, top: t, width: w, height: h, frame: { transform: `translate(${l}px, ${t}px) scale(${k})`, clipPath: `inset(${cut.join(' ')})` } };
  }
  const travel = (from, to, duration, easing) => image.animate([from, to], { duration: still.matches ? 0 : duration, easing, fill: 'both' }).finished.catch(() => {});
  const here = () => ({ transform: image.style.transform, clipPath: 'inset(0px 0px 0px 0px)' });
  const free = () => image.getAnimations().forEach(a => a.cancel());

  // The picture glides after the pointer instead of jumping to it.
  function glide(x, y) {
    goal = [x, y];
    if (gliding) return;
    gliding = true;
    const step = () => {
      const dx = goal[0] - place[0], dy = goal[1] - place[1];
      if (busy || !dialog.open || still.matches || Math.hypot(dx, dy) < .4) { if (!busy && dialog.open) move(...goal); gliding = false; return; }
      move(place[0] + dx * .11, place[1] + dy * .11); requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // `point`: what was touched on the page. It comes to the middle; without it, the heart of the jewel does.
  async function open(picture, point) {
    if (busy || dialog.open) return;
    busy = true; source = picture;
    const [nw, nh, jx, jy] = shape(source);
    // A jewel on white comes twice as near; a photograph covers the window.
    const whole = source.matches('.blanc, .bijou img'), width = whole ? Math.min(Math.min(innerWidth, innerHeight * nw / nh) * 1.9, nw) : Math.max(innerWidth, innerHeight * nw / nh, Math.min(nw / 1.25, innerWidth * 2.4)) * 1.04;
    size = [width, width * nh / nw]; image.style.width = `${size[0]}px`; image.style.height = `${size[1]}px`; image.alt = source.alt;
    // It leaves with the file the page already has; the fine one takes over as soon as it is there.
    const start = home(), near = fileFor(source, start.width * sharp()), fine = fileFor(source, width * sharp());
    image.src = near; await image.decode().catch(() => {});
    const [u, v] = point ? [(point[0] - start.left) / start.width, (point[1] - start.top) / start.height] : [jx, jy];
    move(innerWidth / 2 - u * size[0], innerHeight / 2 - v * size[1]);
    dialog.showModal(); dialog.getBoundingClientRect(); dialog.classList.add('ouvert');
    const arrived = travel(start.frame, here(), 620, 'cubic-bezier(.3, 0, .1, 1)');
    if (fine !== near) { const i = new Image(); i.src = fine; i.decode().then(() => arrived).then(() => { if (dialog.open && image.getAttribute('src') === near) image.src = fine; }).catch(() => {}); }
    await arrived; free(); busy = false;
  }

  async function close() {
    if (busy || !dialog.open) return;
    busy = true; dialog.classList.replace('ouvert', 'part');
    await travel(here(), home().frame, 380, 'cubic-bezier(.4, 0, .2, 1)');
    dialog.close(); dialog.classList.remove('part'); free(); image.removeAttribute('src'); busy = false;
  }

  dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
  dialog.addEventListener('click', e => { if (e.target.closest('[data-ferme]')) close(); });
  dialog.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; held = { x: e.clientX, y: e.clientY, from: place, far: false }; dialog.setPointerCapture(e.pointerId); });
  dialog.addEventListener('pointermove', e => {
    if (busy) return;
    if (e.pointerType === 'mouse') return glide((innerWidth - size[0]) * (e.clientX / innerWidth), (innerHeight - size[1]) * (e.clientY / innerHeight));
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y; held.far ||= Math.hypot(dx, dy) > 8; move(held.from[0] + dx, held.from[1] + dy);
  });
  dialog.addEventListener('pointerup', () => { const tap = held && !held.far; held = null; if (tap) close(); });
  dialog.addEventListener('pointercancel', () => { held = null; });
  dialog.addEventListener('keydown', e => {
    const step = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
    if (step && !busy) { e.preventDefault(); const from = gliding ? goal : place; glide(clampTo(from[0] + step[0], innerWidth - size[0]), clampTo(from[1] + step[1], innerHeight - size[1])); }
  });
  return { open };
}
