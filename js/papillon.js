// The butterfly that waits on every page: the jewel of the closing film, as small as a brooch. When it flies off, two wings of
// folded paper come out from under it: they are the next page.
import { fanFor, mix, reachAt, smooth, unfold } from './pli.js?v=5cf7e5d5';
import { Butterfly, REACH, attitude } from './nacre.js?v=5cf7e5d5';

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

  draw(press, at, now, { flying = 0, heading = 0, size = SIZE, veil = 1, shadow = 1 } = {}) {
    if (veil <= .003) return;
    const jewel = press.butterfly ||= new Butterfly(press.gl), unit = size / REACH; if (!jewel.done) return;   // still being prepared by the browser: it comes a moment later
    const half = size * 1.36, [w, h] = press.window; if (at[0] < -half || at[0] > w + half || at[1] < -half || at[1] > h + half) return;   // out of the window
    const fine = half * 2 * press.density, side = [96, 128, 192, 256, 384, 512, 768].find(s => s >= fine) || 1024, [a, b, c, d] = [0, 36, 20, 52].map(late => this.beat(now - late, flying));
    const picture = press.aside(side, () => jewel.draw({ window: [half * 2, half * 2], at: [half, half], size: unit, pixels: side / half / 2, turn: attitude(heading + (1 - flying) * .22, mix(.42, .90, flying), heading * .4 * flying), lift: [a, b, c * .86, d * .86], time: now / 1000, eye: size * 5 })), r = [at[0] - half, at[1] - half, half * 2, half * 2];
    if (shadow) press.layer(picture, [r[0] + size * .10, r[1] + r[3] + size * .20, r[2], -r[3]], { shadow: .34 * veil * shadow, tint: [.10, .08, .12], blur: Math.max(0, Math.log2(side / 40)) });
    press.layer(picture, [r[0], r[1] + r[3], r[2], -r[3]], { veil });
  }

  // The paper wings on their way to become a page: t from 0, folded around the jewel, to 1, flat.
  opening(fold, t, now) {
    const calm = 1 - smooth(.02, .22, t), lift = this.beat(now, 1) * calm * .8;
    return { state: unfold(fold, t), reach: reachAt(fold, t), gap: .34 * (1 - smooth(.04, .34, t)), pose: calm > .001 ? [hinge(1, lift, 0, 0), hinge(-1, lift, 0, 0)] : null };
  }
}
export { SIZE };
