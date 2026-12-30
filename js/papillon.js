// The butterfly that waits on every page: the six folded planes of her emblem, no larger than a stamp. When it flies off, two wings
// of folded paper come out from under it: they are the next page.
import { fanFor, mix, reachAt, smooth, unfold } from './pli.js?v=de9fa147';
import { REACH, Sign, attitude, pose } from './signe.js?v=de9fa147';

const SIZE = 50;     // length of a wing at rest
const turn = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
// Turn of one paper wing: lifted around the body by `lift`, the whole leaning by `lean` and heading to `heading`.
function hinge(side, lift, lean, heading) {
  const c = Math.cos(lift), s = Math.sin(lift) * side, p = Math.cos(lean), q = Math.sin(lean), h = Math.cos(heading), g = Math.sin(heading);
  return turn([h, g, 0, -g, h, 0, 0, 0, 1], turn([1, 0, 0, 0, p, q, 0, -q, p], [c, 0, s, 0, 1, 0, -s, 0, c]));
}

export class Moth {
  constructor() { this.phase = Math.random() * 9; }

  // How far the wings are lifted: they breathe at rest, with a flutter now and then, and beat in flight, quicker down than up.
  beat(now, flying) {
    const t = now / 1000 + this.phase, flutter = Math.pow(Math.max(0, Math.sin(t * .62)), 24), p = t * 25;
    return mix(.52 + .30 * Math.sin(t * 1.5) + .42 * flutter * Math.sin(t * 34), .38 + .84 * Math.sin(p + .38 * Math.sin(p)), flying);
  }

  // `night`: on a dark page its edges are light. On a white one they are ink, and the paper throws a small shadow.
  draw(press, at, now, { flying = 0, heading = 0, size = SIZE, veil = 1, night = false } = {}) {
    if (veil <= .003) return;
    const sign = press.sign ||= new Sign(press.gl); if (!sign.done) return;   // still being prepared by the browser: it comes a moment later
    const half = size * 1.2, [w, h] = press.window; if (at[0] < -half || at[0] > w + half || at[1] < -half || at[1] > h + half) return;   // out of the window
    const fine = half * 2 * press.density, side = [96, 128, 192, 256, 384, 512, 768].find(s => s >= fine) || 1024, planes = pose({ at: [half, half], size: size / REACH, turn: attitude(heading + (1 - flying) * .16, mix(.34, .84, flying), heading * .4 * flying), beat: late => this.beat(now - late * 420, flying), eye: size * 5 });
    const picture = press.aside(side, () => sign.show(planes, { window: [half * 2, half * 2], pixels: side / half / 2, solid: night ? .94 : .97, paper: night ? [.985, .975, .955] : [1, 1, 1], dark: night ? [.34, .42, .46] : [.70, .725, .77], ink: night ? [1, 1, 1] : [.17, .18, .22], wide: night ? .30 : .42, edge: night ? .85 : .92 }), !night), r = [at[0] - half, at[1] - half, half * 2, half * 2];
    if (!night) press.layer(picture, [r[0] + size * .09, r[1] + r[3] + size * .17, r[2], -r[3]], { shadow: .30 * veil, tint: [.10, .08, .12], blur: Math.max(0, Math.log2(side / 44)) });
    press.layer(picture, [r[0], r[1] + r[3], r[2], -r[3]], { veil });
  }

  // The paper wings on their way to become a page: t from 0, folded around the jewel, to 1, flat.
  opening(fold, t, now) {
    const calm = 1 - smooth(.02, .22, t), lift = this.beat(now, 1) * calm * .8;
    return { state: unfold(fold, t), reach: reachAt(fold, t), gap: .34 * (1 - smooth(.04, .34, t)), pose: calm > .001 ? [hinge(1, lift, 0, 0), hinge(-1, lift, 0, 0)] : null };
  }
}
export { SIZE };
