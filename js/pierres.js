// The purchase buttons are cut like an emerald: eight sides, a table and a crown, their edges drawn with a hairline. Each facet is as light as it faces the lamp, and the lamp is the pointer.
const REST = .5;   // light on the facets when no pointer is near
const NS = 'http://www.w3.org/2000/svg', CORNER = 11;
const outline = inset => { const k = CORNER - inset * .586; return (w, h) => [[inset + k, inset], [w - inset - k, inset], [w - inset, inset + k], [w - inset, h - inset - k], [w - inset - k, h - inset], [inset + k, h - inset], [inset, h - inset - k], [inset, inset + k]]; };
const STEPS = [0, 5].map(outline), R = Math.SQRT1_2, SIDES = [[0, -1], [R, -R], [1, 0], [R, R], [0, 1], [-R, R], [-1, 0], [-R, -R]];

function light(button, x, y, force) {
  [...button.querySelectorAll('polygon')].forEach((p, n) => {
    const inner = n > 7, [a, b] = SIDES[n % 8], c = inner ? .8 : 1, s = inner ? .6 : 0, v = a * (x * c - y * s) + b * (y * c + x * s);
    p.setAttribute('fill', v > 0 ? '#fff' : '#000');
    p.setAttribute('fill-opacity', (Math.abs(v) * (v > 0 ? .46 : .30) * (inner ? .62 : 1) * force).toFixed(3));
  });
}

function cut(button) {
  const w = button.offsetWidth, h = button.offsetHeight;
  if (!w) return;
  let svg = button.querySelector('svg.taille');
  if (!svg) {
    svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'taille'); svg.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 8; i++) svg.append(document.createElementNS(NS, 'polygon')); svg.append(document.createElementNS(NS, 'path'));
    button.append(svg);
  }
  const rings = STEPS.map(f => f(w, h));
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  [...svg.querySelectorAll('polygon')].forEach((p, n) => { const r = n >> 3, i = n % 8, j = (i + 1) % 8; p.setAttribute('points', [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]].map(q => q.map(v => v.toFixed(2)).join()).join(' ')); });
  svg.querySelector('path').setAttribute('d', `M${rings[1].map(q => q.map(v => v.toFixed(2)).join(' ')).join('L')}Z` + rings[0].map((q, i) => `M${q.map(v => v.toFixed(2)).join(' ')}L${rings[1][i].map(v => v.toFixed(2)).join(' ')}`).join(''));
  light(button, -.42, -.9, REST);
}

export function cutStones(buttons, signal) {
  const size = new ResizeObserver(list => list.forEach(e => cut(e.target)));
  buttons.forEach(b => size.observe(b));
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return size;
  let waiting = false;
  addEventListener('pointermove', e => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      for (const b of buttons) {
        const r = b.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        const near = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(dx) - r.width / 2), Math.max(0, Math.abs(dy) - r.height / 2)) / 190);
        if (near) { b.lit = true; const x = dx / (r.width / 2 + 30), y = dy / (r.height / 2 + 30), l = Math.hypot(x, y) || 1; light(b, x / l, y / l, REST + (1 - REST) * near * near * Math.min(1, l * 2.4)); }
        else if (b.lit) { b.lit = false; light(b, -.42, -.9, REST); }
      }
    });
  }, { passive: true, signal });
  return size;
}

// The same stone, drawn on a printed page.
export function drawStone(ctx, button, x, y, w, h) {
  const path = points => { ctx.beginPath(); points.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](x + a, y + b)); ctx.closePath(); };
  ctx.fillStyle = getComputedStyle(button).getPropertyValue('--pierre'); path(STEPS[0](w, h)); ctx.fill();
  const deep = ctx.createLinearGradient(0, y, 0, y + h); deep.addColorStop(0, '#ffffff1f'); deep.addColorStop(.46, '#ffffff00'); deep.addColorStop(1, '#00000024'); ctx.fillStyle = deep; ctx.fill();
  for (const p of button.querySelectorAll('polygon')) {
    ctx.globalAlpha = +p.getAttribute('fill-opacity'); ctx.fillStyle = p.getAttribute('fill');
    path(p.getAttribute('points').split(' ').map(q => q.split(',').map(Number))); ctx.fill();
  }
  const edges = button.querySelector('.taille path'); if (edges) { ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .34; ctx.lineWidth = .75; ctx.strokeStyle = getComputedStyle(edges).stroke; ctx.stroke(new Path2D(edges.getAttribute('d'))); ctx.restore(); }
  ctx.globalAlpha = 1;
}
