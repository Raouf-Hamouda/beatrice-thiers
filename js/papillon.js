// The butterfly that waits on every page: the blades of her emblem, open like two small fans. When it flies off, two fans of folded
// paper come out from under it: they are the next page.
import { fanFor, mix, reachAt, smooth, unfold } from './pli.js?v=214e8b68';
import { REACH, Sign, attitude, pose } from './signe.js?v=214e8b68';

const SIZE = 50;     // length of a wing at rest
const turn = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
// Turn of one paper wing: lifted around the body by `lift`, the whole leaning by `lean` and heading to `heading`.
function hinge(side, lift, lean, heading) {
  const c = Math.cos(lift), s = Math.sin(lift) * side, p = Math.cos(lean), q = Math.sin(lean), h = Math.cos(heading), g = Math.sin(heading);
  return turn([h, g, 0, -g, h, 0, 0, 0, 1], turn([1, 0, 0, 0, p, q, 0, -q, p], [c, 0, s, 0, 1, 0, -s, 0, c]));
}

export class Moth {
  constructor() { this.phase = Math.random() * 9; }

  // The angle of the wings, and how far their fans are open: they breathe at rest, with a flutter now and then; in flight they beat,
  // quicker down than up, open on the way down and closed on the way up.
  beat(now, flying) {
    const t = now / 1000 + this.phase, flutter = Math.pow(Math.max(0, Math.sin(t * .62)), 24), p = t * 13, q = p + .42 * Math.sin(p);
    return [mix(.40 + .20 * Math.sin(t * 1.5) + .34 * flutter * Math.sin(t * 34), .34 + .78 * Math.sin(q), flying), mix(.80 + .20 * Math.sin(t * 1.5 + 1) - .30 * flutter, .72 - .28 * Math.cos(q + .5), flying)];
  }

  // `night`: on a dark page its edges are light. On a white one they are ink, and it throws a small shadow.
  draw(press, at, now, { flying = 0, heading = 0, size = SIZE, veil = 1, night = false } = {}) {
    if (veil <= .003) return;
    const sign = press.sign ||= new Sign(press.gl), [w, h] = press.window, room = size * 1.2; if (!sign.done || at[0] < -room || at[0] > w + room || at[1] < -room || at[1] > h + room) return;   // still being prepared, or out of the window
    // Between the closed fan and the open one lie the blades it has passed.
    const turn = attitude(heading + (1 - flying) * .14, mix(.30, .80, flying), heading * .4 * flying), poses = [.34, .67, 1].map((k, n) => [pose({ at, size: size / REACH, turn, eye: Math.max(700, size * 6), beat: late => { const [lift, fan] = this.beat(now - late * 420, flying); return [lift, fan * k]; } }), veil * (night ? [.62, .80, 1] : [.42, .60, 1])[n]]), o = { window: press.window, pixels: press.density };
    if (!night) sign.draw(poses.slice(2), { ...o, soft: size * .13, solid: .20, dark: [.10, .08, .12], shift: [size * .08, size * .16] });
    sign.draw(poses, { ...o, wide: night ? .58 : .44, ink: night ? [1, .992, .97] : [.15, .16, .20], paper: night ? [.96, .95, .92] : [1, 1, 1], dark: night ? [.46, .55, .59] : [.80, .82, .86], solid: night ? .50 : .86 });
  }

  // The paper wings on their way to become a page: t from 0, folded around the jewel, to 1, flat.
  opening(fold, t, now) {
    const calm = 1 - smooth(.02, .22, t), lift = this.beat(now, 1) * calm * .8;
    return { state: unfold(fold, t), reach: reachAt(fold, t), gap: .34 * (1 - smooth(.04, .34, t)), pose: calm > .001 ? [hinge(1, lift, 0, 0), hinge(-1, lift, 0, 0)] : null };
  }
}
export { SIZE };
