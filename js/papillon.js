// The moth of her film. Two small wings of pleated paper around a jewel, like the emblem: letters between two wings.
// It waits on every page; when it opens its wings, they are the next one.
import { fanFor, mix, reachAt, smooth, unfold } from './pli.js?v=0590ca88';

const SIZE = 38;     // length of a wing at rest
const turn = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
// Turn of one wing: lifted around the body by `lift`, the whole moth leaning by `lean` and heading to `heading`.
function hinge(side, lift, lean, heading) {
  const c = Math.cos(lift), s = Math.sin(lift) * side, p = Math.cos(lean), q = Math.sin(lean), h = Math.cos(heading), g = Math.sin(heading);
  return turn([h, g, 0, -g, h, 0, 0, 0, 1], turn([1, 0, 0, 0, p, q, 0, -q, p], [c, 0, s, 0, 1, 0, -s, 0, c]));
}

export class Moth {
  constructor() { this.fold = fanFor(60, 60, [0, 0], { count: 5, uneven: .25 }); this.still = unfold(this.fold, .43, { born: 0, follow: .06, late: 0 }); this.phase = Math.random() * 9; }

  // How far the wings are lifted: they breathe at rest, with a flutter now and then, and beat in flight.
  beat(now, flying) {
    const t = now / 1000 + this.phase, flutter = Math.pow(Math.max(0, Math.sin(t * .62)), 24);
    return mix(.42 + .20 * Math.sin(t * 1.5) + .42 * flutter * Math.sin(t * 34), .62 + .60 * Math.sin(t * 25), flying);
  }

  draw(press, at, now, { flying = 0, heading = 0, size = SIZE, veil = 1, light, metal } = {}) {
    const lift = this.beat(now, flying), pose = [hinge(1, lift, .35, heading), hinge(-1, lift, .35, heading)], gap = .34, fold = { ...this.fold, pivot: at };
    press.paper({ page: 'window', fold, state: this.still, reach: size * Math.cos(lift * .7), place: [at[0] + 5, at[1] + 9], gap, tint: [.2, .2, .25], light, shade: .55 * veil });
    press.fan({ fold, state: this.still, page: press.sheet, reach: size, place: [...at, 30], pose, gap, light: [-.75, -.45, .48], tint: [.21, .21, .235], metal, veil, camera: at, distance: 420 });
  }

  // The wings on their way to become a page: t from 0, folded around the jewel, to 1, flat.
  opening(fold, t, now) {
    const calm = 1 - smooth(.02, .22, t), lift = this.beat(now, 1) * calm * .8;
    return { state: unfold(fold, t), reach: reachAt(fold, t), gap: .34 * (1 - smooth(.04, .34, t)), pose: calm > .001 ? [hinge(1, lift, 0, 0), hinge(-1, lift, 0, 0)] : null };
  }
}
export { SIZE };
