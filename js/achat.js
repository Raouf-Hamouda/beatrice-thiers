// The purchase sheet: version, ring size, payment in the shop or order by e-mail.

const CARD = 53.98;   // short side of a bank card, in millimetres
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window */ } } };

export function createPurchase(sheet) {
  const $ = s => sheet.querySelector(s), size = $('[name=taille]'), pay = $('[data-payer]'), send = $('[data-envoi]'), order = $('[data-commande]'), text = sheet.dataset;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  function refresh() {
    const version = $('[name=version]:checked'), piece = [text.nom, version?.dataset.nom].filter(Boolean).join(', '), price = version?.dataset.prix || text.prix || '', chosen = size?.value;
    const mail = (subject, hello, lines) => `mailto:${text.mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${hello}\n\n${lines.filter(Boolean).join('\n')}\n`)}`;
    const details = [piece + (price ? `, ${price}` : ''), chosen && `${text.motTaille} ${chosen}`];
    if (pay && version) pay.href = version.dataset.boutique;
    if (order) order.href = mail(piece, text.bonjour, details);
    if (send) { send.href = mail(`${piece}, ${text.motTaille} ${chosen}`, text.paye, details); send.closest('p').hidden = !chosen; }
    if (chosen) keep.set('taille', chosen);
  }

  function open() {
    if (sheet.open) return;
    sheet.showModal(); sheet.getBoundingClientRect(); sheet.classList.add('ouvert');
  }
  async function close() {
    if (!sheet.classList.contains('ouvert')) return;
    sheet.classList.replace('ouvert', 'part'); await new Promise(r => setTimeout(r, still.matches ? 0 : 370)); sheet.close(); sheet.classList.remove('part');
  }
  sheet.addEventListener('cancel', e => { e.preventDefault(); close(); });
  sheet.addEventListener('click', e => { if (e.target.closest('[data-ferme]')) close(); });
  sheet.addEventListener('change', refresh);

  // Ring size: the screen is scaled with a bank card, then a circle is fitted inside a ring the visitor already wears.
  const scale = $('[name=echelle]'), width = $('[name=diametre]');
  if (scale) {
    const card = $('.carte'), circle = $('.cercle i'), result = $('.mesure output');
    scale.value = keep.get('echelle') || (innerWidth < 800 ? 6 : 5);
    const draw = () => {
      const px = +scale.value, d = +width.value, n = Math.round(d * Math.PI);
      card.style.width = `${CARD * px}px`; circle.style.width = circle.style.height = `${d * px}px`;
      result.textContent = text.resultat.replace('{n}', n).replace('{d}', d.toLocaleString(document.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })); result.value = result.textContent; width.dataset.taille = n;
    };
    for (const r of [scale, width]) r.addEventListener('input', draw);
    scale.addEventListener('change', () => keep.set('echelle', scale.value));
    $('[data-choisir]').addEventListener('click', () => { size.value = width.dataset.taille; $('.mesure').open = false; refresh(); size.focus(); });
    draw();
  }
  if (size && keep.get('taille')) size.value = keep.get('taille');
  refresh();
  return { open, close };
}
