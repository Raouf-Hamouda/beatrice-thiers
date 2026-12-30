// The butterfly, as a jewel: wings of pleated mother-of-pearl held by gold wire, a diamond in each cell of their border, a body
// of polished gold. It has a real volume and one light, so it can be drawn as large as the window or as small as a thumbnail.
// Its wings can also open flat until they are the three lines on each side of her emblem.
import { build, built, mix, smooth } from './pli.js?v=63b0b49a';

const COMMON = `#version 300 es
precision highp float;
uniform vec2 uWindow;                // size of the surface, in points of the page
uniform vec4 uAt;                    // place of its heart, size of one unit, distance of the eye
uniform mat3 uTurn;
uniform vec4 uLift;                  // angle of the fore wing at its root and at its tip, then of the hind wing
uniform float uOpen, uSpread, uTime;
uniform vec4 uEmblem;                // where the emblem lies: left, top, size of one of its units
uniform vec2 uGoal[9];               // the three triangles of the emblem: point, first end, second end
const float PI = 3.14159265;
const float CELLS[3] = float[3](8., 10., 10.);
// Outline of a wing: how far it reaches at u, from its front edge, 0, to its back edge, 1.
float reachOf(int leaf, float u) {
  if (leaf == 0) return 268. * (.82 + .20 * sin(PI * pow(u, .80))) + 62. * exp(-pow((u - .8125) / .062, 2.)) - 34. * smoothstep(.86, 1., u);
  return 372. * (.93 - .39 * smoothstep(.12, .90, u) + .095 * exp(-pow((u - .15) / .13, 2.)) + .055 * smoothstep(.74, 1., u));
}
vec2 fanOf(int leaf) { return (leaf == 0 ? vec2(14., -78.) : vec2(54., -1.)) * PI / 180.; }
// A point of a wing in space, x away from the body, y to the head, z up. The wing bends: its tip and its back follow later than its root.
vec3 wing(int leaf, float side, float u, float v) {
  float cells = CELLS[leaf], c = u * cells, f = fract(c), R = reachOf(leaf, u) * (1. + .030 * sin(PI * f) * smoothstep(.7, 1., v));
  vec2 fan = fanOf(leaf); float a = mix(fan.x, fan.y, u) + uSpread * (leaf == 0 ? -.04 : .13) * (1. - u * .6), r = R * v;
  float pleat = (mod(floor(c), 2.) < .5 ? f : 1. - f) - .5;
  vec2 lift = leaf == 0 ? uLift.zw : uLift.xy;
  float angle = mix(lift.x, lift.y, v * v) + (lift.y - lift.x) * (u - .3) * .8 * v, away = r * cos(a), rise = pleat * r * .050 * (1. - uOpen) + 9. * sin(PI * v) * (1. - .5 * u) + (leaf == 0 ? -3. : 2.);
  return vec3(side * (6. + away * cos(angle) - rise * sin(angle)), (leaf == 0 ? 2. : 16.) + r * sin(a), away * sin(angle) + rise * cos(angle));
}
vec3 seen(vec3 p) { vec3 q = uTurn * p * uAt.z; float k = uAt.w / (uAt.w - q.z); return vec3(uAt.x + q.x * k, uAt.y - q.y * k, q.z); }
vec4 onScreen(vec3 s) { return vec4(s.x / uWindow.x * 2. - 1., 1. - s.y / uWindow.y * 2., -s.z / 6000., 1.); }
// The way of a point of the wing to its place in the emblem: it turns around its root while it stretches.
vec3 opened(vec3 s, int leaf, float side, float u, float v) {
  if (uOpen <= 0.) return s;
  vec3 root = seen(vec3(side * 6., leaf == 0 ? 2. : 16., 0.));
  vec2 point = uGoal[leaf * 3], end = mix(uGoal[leaf * 3 + 1], uGoal[leaf * 3 + 2], u); vec2 heart = uEmblem.xy + uEmblem.z * vec2(side > 0. ? point.x : 1904. - point.x, point.y), go = (end - point) * v * uEmblem.z, was = vec2(side * (s.x - root.x), s.y - root.y);
  float a = mix(atan(was.y, was.x + 1e-4), atan(go.y, go.x + 1e-4), uOpen), r = mix(length(was), length(go), uOpen);
  vec2 inner = mix(root.xy, heart, uOpen); return vec3(inner.x + side * cos(a) * r, inner.y + sin(a) * r, s.z * (1. - uOpen));
}`;

// The studio around the jewel: a night-blue room, a large soft window up on the left, a strip on the right, a warm ground.
const STUDIO = `
uniform vec3 uLamp; uniform float uVeil;
const vec3 GOLD = vec3(1., .655, .255);
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(.050, .060, .068), vec3(.16, .20, .23), smoothstep(-.5, .9, d.y));
  c += vec3(2.7, 2.6, 2.45) * smoothstep(.52, .86, dot(d, normalize(uLamp)));
  c += vec3(.95, 1.02, 1.12) * smoothstep(.10, .02, abs(d.x - .62)) * smoothstep(-.55, .1, d.y);
  c += vec3(.62, .38, .20) * smoothstep(-.35, -.95, d.y);
  return c;
}
vec3 print(vec3 c) { c = c * (1. + c * .16) / (1. + c * .55); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
vec3 metal(vec3 n, vec3 to) { vec3 r = reflect(-to, n); float edge = pow(1. - max(dot(n, to), 0.), 4.); return studio(r) * mix(GOLD, vec3(1.), edge * .6) * 1.05 + GOLD * .055; }
// A round brilliant seen from above: p from -1 to 1 on its disc, n the plane it is set in.
vec3 brilliant(vec2 p, vec3 n, vec3 across, vec3 up, vec3 to, float own) {
  float r = length(p), a = atan(p.y, p.x) + own * 6.28, eighth = 3.14159 / 4., k = (floor(a / eighth) + .5) * eighth, h = (floor(a / (eighth * .5)) + .5) * eighth * .5, da = abs(fract(a / eighth) - .5);
  float table = step(r * cos((.5 - da) * eighth), .46), star = step(r, .70 - .24 * da) * (1. - table), girdle = step(.80, r);
  // Under the table one sees the pavilion: eight mirrors that send back light from the other side.
  float deep = own * 9. + floor(a / eighth) * 2.4 + step(.24, r) * 1.7; vec2 lean = table > .5 ? vec2(cos(deep), sin(deep)) * .34 : star > .5 ? vec2(cos(k), sin(k)) * .30 : vec2(cos(h), sin(h)) * mix(.50, .78, girdle);
  vec3 m = normalize(n + across * lean.x + up * lean.y), l = reflect(-to, m), b = studio(l) * 1.10 + pow(max(dot(l, normalize(uLamp + vec3(.3 * own, -.2, .3))), 0.), 24.) * 4.5;
  vec3 fire = .5 + .5 * cos(6.28 * (own + dot(l, vec3(1.3, .7, .4)) + vec3(0., .33, .67)));
  return b * mix(vec3(1.), fire, .26) + vec3(.13, .145, .16);
}`;

const WING_VERTEX = COMMON + `
layout(location=0) in vec2 aUv;
layout(location=1) in vec2 aLeaf;    // which wing, and which side
out vec2 vUv; out vec3 vNormal, vAcross, vOut; flat out ivec2 vLeaf; out vec3 vPoint;
void main() {
  int leaf = int(aLeaf.x); float side = aLeaf.y, u = aUv.x, v = max(aUv.y, .004), e = .012; vLeaf = ivec2(leaf, side); vUv = aUv;
  vec3 p = wing(leaf, side, u, v), s = seen(p); vPoint = uTurn * p;
  // The plane of the wing without its pleats: these are added in the drawing, where they stay sharp.
  float w = 2. / CELLS[leaf], u0 = clamp(u - w * .5, 0., 1. - w), q = max(v, .12); vec3 a = wing(leaf, side, u0, q), b = wing(leaf, side, u0 + w, q), c = wing(leaf, side, u, q + e), d = wing(leaf, side, u, q - e);
  vAcross = uTurn * normalize(b - a); vOut = uTurn * normalize(c - d); vNormal = normalize(cross(vAcross, vOut)) * -side;
  s = opened(s, leaf, side, u, v); s.z += leaf == 0 ? -3. : 0.; gl_Position = onScreen(s);
}`;

const WING_FRAGMENT = COMMON + STUDIO + `
in vec2 vUv; in vec3 vNormal, vAcross, vOut; flat in ivec2 vLeaf; in vec3 vPoint;
uniform float uFine;                 // points of the surface for one unit
uniform float uGain;                 // more light on a small one
out vec4 color;
float wire(float d, float half_) { float px = 1. / uFine; return clamp((half_ - d) / px + .5, 0., 1.) * min(1., 2. * half_ / px); }
void main() {
  int leaf = vLeaf.x; float cells = CELLS[leaf], u = vUv.x, v = vUv.y, c = u * cells, id = min(floor(c), cells - 1.), f = c - id, R = reachOf(leaf, u); vec2 fan = fanOf(leaf); float wide = (fan.x - fan.y) / cells * R * v;
  bool even = mod(id, 2.) < .5; vec3 to = vec3(0., 0., 1.), n = normalize(vNormal), across = normalize(vAcross), out_ = normalize(vOut);
  float face = n.z < 0. ? -1. : 1.; n *= face;
  float slope = (even ? 1. : -1.) * .40 * (1. - uOpen) * smoothstep(.02, .25, v);
  // The wires: one on every fold, those in between only from the edge of the inner cell; that cell, the border, and the rim.
  float inner = .43 + .05 * sin(PI * u) + (leaf == 0 ? -.05 : 0.), border = .775 + .042 * sin(PI * f), left = f * wide, right = (1. - f) * wide, thick = max(mix(3.1, 1.5, v), .42 / uFine);
  bool fromInner = v > inner; float dl = (even || fromInner || id == 0.) ? left : 1e3, dr = (!even || fromInner || id == cells - 1.) ? right : 1e3, d1 = min(dl, dr), d2 = abs(v - inner) * R, d3 = abs(v - border) * R, d4 = (1. - v) * R * (1. + .030 * sin(PI * f));
  if (id == 0.) thick = mix(5.4, 2.2, v), d1 = min(left, dr);
  float rib = wire(d1, thick), ring = max(wire(d2, 1.35), wire(d3, 1.35)), rim = wire(d4, 2.1), gold = max(max(rib, ring), rim);
  vec3 paper = normalize(n + across * slope * face), beam = normalize(uLamp) * 640. - vPoint; float near = 640. / length(beam), l1 = dot(paper, normalize(beam)) * near * near;
  // Mother-of-pearl: fine lines of growth, colours of a thin layer that turn with the light, and light that comes through.
  vec2 g = vec2(u * cells * .55 + id * 3.7, v * 7.); float wave = soft(g * 1.3 + 9.) * 1.6 + soft(g * 3.1) * .7, growth = .5 + .5 * sin((v * 46. + wave * 6.5 + u * 5.) * 1.7), look = max(dot(paper, to), 0.);
  growth *= smoothstep(.0, .9, uFine * 2.4);
  vec3 half_ = normalize(normalize(beam) + to); float shine = pow(max(dot(normalize(paper + (growth - .5) * .10 * out_), half_), 0.), 16.);
  vec3 irid = .5 + .5 * cos(6.2832 * (look * 1.25 + wave * .26 + v * .42 + u * .35 + float(leaf) * .15 + (even ? 0. : .09) + vec3(.04, .36, .66)));
  vec3 pearl = mix(vec3(.94, .925, .90), irid * vec3(1., .93, .97) + .10, .19 + .22 * pow(1. - look, 1.5)) * (.90 + .13 * growth);
  float direct = max(l1, 0.), through = max(-l1, 0.);
  vec3 body = pearl * (vec3(.125, .135, .160) + vec3(1.02, .975, .90) * direct + vec3(.62, .66, .66) * through * .6) + mix(vec3(1.), irid, .55) * shine * .70 + studio(reflect(-to, paper)) * mix(.05, .16, 1. - look) * pearl;
  body *= mix(.34, 1., smoothstep(.0, .50, v)) * (even ? 1. : .90);                              // closer and darker at the root
  body *= 1. - .30 * (1. - smoothstep(0., 9., min(d1, min(d2, d3))));         // the wire stands above the pearl
  // The border: night-blue enamel that lets the light through, with a diamond in each cell.
  float in_ = step(border, v); vec3 enamel = vec3(.004, .024, .034) + vec3(.008, .125, .150) * (direct * .42 + through * 1.5 + .10) * (.7 + .3 * wave) + studio(reflect(-to, normalize(mix(n, paper, .35)))) * (.018 + .55 * pow(1. - look, 4.)) + vec3(.5, .56, .58) * pow(max(dot(paper, half_), 0.), 60.) * .30;
  vec3 c0 = mix(body, enamel, in_) * uGain; float alpha = mix(.985, .90, in_);
  float at_ = .900, uc = (id + .5) / cells, Rc = reachOf(leaf, uc) * at_, size = min(15.5, min((fan.x - fan.y) / cells * Rc * .27, (at_ - .815) * reachOf(leaf, uc) * .70)) * (leaf == 0 && id > 6.5 ? 0. : 1.), turn = (uc - u) * (fan.x - fan.y); vec2 p = vec2(R * v * sin(-turn), R * v * cos(turn) - Rc); float r = length(p) / size, own = hash(vec2(id, float(leaf) + 2.));
  if (size > 0. && r < 1.5) { float px = 1. / (uFine * size), stone = clamp((1. - r) / px + .5, 0., 1.), seat = clamp((1.26 - r) / px + .5, 0., 1.); vec3 b = metal(normalize(n + (across * p.x + out_ * p.y) / size * (r > 1.13 ? .8 : -.8)), to); c0 = mix(c0, b, seat); c0 = mix(c0, brilliant(p / size, n, across, out_, to, own), stone); alpha = max(alpha, seat); }
  // Gold wire, round: its light runs along it as the wing beats.
  float q = rib > max(ring, rim) ? (d1 == dl || d1 == left ? left : -right) / thick : 0.; vec3 roundn = rib > max(ring, rim) ? normalize(n + across * q * 1.1) : d4 < 3. ? normalize(n + out_ * (1. - d4 / 2.1) * .9) : normalize(n + out_ * (d2 < d3 ? (v - inner) : (v - border)) * R * .8);
  c0 = mix(c0, metal(roundn, to), gold); alpha = max(alpha, gold);
  vec3 shown = print(c0);
  // On the way to the emblem the pearl thins out and only the outline of each triangle stays.
  float thin = 1. - smoothstep(.34, .92, uOpen);
  vec2 dv = vec2(length(vec2(dFdx(v), dFdy(v))), length(vec2(dFdx(u), dFdy(u)))); float line = max(clamp(1.15 - (1. - v) / max(dv.x, 1e-6), 0., 1.), clamp(1.15 - min(u, 1. - u) / max(dv.y, 1e-6), 0., 1.)) * smoothstep(.22, .80, uOpen) * (leaf == 0 ? .45 : leaf == 1 ? 1. : .65);
  if (leaf == 2) { color = vec4(vec3(.953, .937, .910), 1.) * line * uVeil; return; }
  float a_ = alpha * thin; color = vec4(shown * a_, a_); color = mix(color, vec4(.953, .937, .910, 1.), line) * uVeil;
}`;

// The body, turned like a small baluster: abdomen, thorax, head. Seven diamonds go down its back, like those of Éventail II.
const BODY_VERTEX = COMMON + `
layout(location=0) in vec2 aUv;
out vec2 vUv; out vec3 vN, vX; out float vR;
float girth(float s) { return 13.5 * sqrt(max(0., s / .60)) * pow(max(0., 1. - pow(max(s, 0.) / .64, 6.)), .5) * (1. - .16 * smoothstep(.22, 0., s)) + 17. * pow(max(0., 1. - pow((s - .70) / .135, 2.)), .5) * step(abs(s - .70), .135) * .92 + 0.; }
float shapeOf(float s) { float ab = s < .60 ? 12.5 * pow(sin(PI * clamp(s / .60, 0., 1.) * .5 + .0), .62) * (1. - .30 * smoothstep(.42, .60, s)) : 0., th = 15.5 * sqrt(max(0., 1. - pow((s - .69) / .125, 2.))), he = 10.5 * sqrt(max(0., 1. - pow((s - .895) / .085, 2.))); return max(max(ab, th), he); }
void main() {
  float s = aUv.x, a = aUv.y * 2. * PI, r = shapeOf(s) * 1.18, e = .006, sl = (shapeOf(min(s + e, 1.)) - shapeOf(max(s - e, 0.))) / (2. * e * 205.); vUv = aUv; vR = r;
  vec3 out_ = vec3(sin(a), 0., cos(a)), p = vec3(out_.x * r, -122. + s * 205., out_.z * r + 3. - 9. * pow(1. - s, 2.)); vN = uTurn * normalize(out_ - vec3(0., sl, 0.)); vX = uTurn * vec3(cos(a), 0., -sin(a));
  vec3 q = seen(p); q.z += 2.; gl_Position = onScreen(q);
}`;
const BODY_FRAGMENT = COMMON + STUDIO + `
in vec2 vUv; in vec3 vN, vX; in float vR; out vec4 color;
void main() {
  float s = vUv.x, a = vUv.y < .5 ? vUv.y : vUv.y - 1.; vec3 n = normalize(vN), to = vec3(0., 0., 1.), up = normalize(uTurn * vec3(0., 1., 0.));
  float ring = s < .58 ? sin(s * 58.) : 0.; n = normalize(n + up * ring * .26 * smoothstep(.05, .12, s));
  vec3 c = metal(n, to) * (s < .58 ? .80 + .20 * smoothstep(-.9, .2, ring) : 1.);
  // The diamonds of its back, smaller and smaller, and the one it wears between its wings.
  float k = floor(s / .076), at_ = (k + .5) * .076; vec2 p = vec2(a * 6.2832 * vR, (s - at_) * 205.); float size = s < .56 && k > 0. ? mix(3.6, 6.2, s / .56) : 1e-3; float own = hash(vec2(k, 3.));
  if (s > .585 && s < .80) { p = vec2(a * 6.2832 * vR, (s - .69) * 205.); size = 11.; own = .3; }
  float r = length(p) / size; if (r < 1.25) c = r < 1. ? brilliant(p / size, normalize(vN), normalize(vX), up, to, own) : metal(normalize(normalize(vN) + (vX * p.x + up * p.y) / size * .7), to);
  color = vec4(print(c), 1.) * uVeil * (1. - smoothstep(.02, .30, uOpen));
}`;

// Its antennae: two gold threads that end in a pearl.
const THREAD_VERTEX = COMMON + `
layout(location=0) in vec2 aUv;
layout(location=1) in vec2 aLeaf;
out vec2 vAt; out float vEnd;
vec3 way(float t, float side) { float sway = .05 * sin(uTime * 3.1 + side); return vec3(side * (5. + 74. * pow(t, 1.35) + 60. * sway * t), 76. + 118. * t - 26. * t * t, 10. + 46. * t - 18. * t * t); }
void main() {
  float t = aUv.x < .5 ? aUv.x * 1.86 : .93 + (aUv.x - .5) * .14, side = aLeaf.y, end = smoothstep(.93, .97, t); vec3 a = seen(way(t, side)), b = seen(way(min(t, .94) + .01, side)), a1 = seen(way(min(t, .94), side)); vec2 d = normalize(b.xy - a1.xy + 1e-5), n = vec2(-d.y, d.x); float wide = max(uAt.z * mix(1.9, 1.05, t), .55) + end * uAt.z * 4.4 * sqrt(max(0., 1. - pow((t - .965) / .036, 2.)));
  vAt = vec2(aUv.y, t); vEnd = end; a.xy += n * wide * aUv.y; a.z += 4.; gl_Position = onScreen(a);
}`;
const THREAD_FRAGMENT = COMMON + STUDIO + `
in vec2 vAt; in float vEnd; out vec4 color;
void main() { vec3 n = normalize(vec3(vAt.x * .9, .25, sqrt(max(.05, 1. - vAt.x * vAt.x)))); vec3 c = mix(metal(n, vec3(0., 0., 1.)), vec3(.85, .83, .80) * (.35 + .8 * max(dot(n, normalize(uLamp)), 0.)), vEnd * .8); color = vec4(print(c), 1.) * uVeil * (1. - smoothstep(.02, .24, uOpen)); }`;

// Short flashes on the diamonds, each when its own facet meets the light.
const FLASH_VERTEX = COMMON + `
layout(location=1) in vec4 aStone;   // wing, side, cell, own chance
uniform float uPoint, uFlash;
out float vGlow;
void main() {
  int leaf = int(aStone.x); float u = (aStone.z + .5) / CELLS[leaf], v = .908; vec3 p = wing(leaf, aStone.y, u, v), a = wing(leaf, aStone.y, u + .03, v), b = wing(leaf, aStone.y, u, v - .05), n = uTurn * normalize(cross(a - p, b - p)); n *= n.z < 0. ? -1. : 1.;
  float turn = dot(n, vec3(5.1, 3.7, 1.9)) * 2.2 + aStone.w * 40. + uTime * .9; vGlow = pow(max(0., sin(turn)), 34.) * uFlash * smoothstep(.12, .5, n.z);
  vec3 s = opened(seen(p), leaf, aStone.y, u, v); s.z += 30.; gl_Position = onScreen(s); gl_PointSize = vGlow > .02 ? uPoint * uAt.z * (26. + 58. * vGlow) : 0.;
}`;
const FLASH_FRAGMENT = `#version 300 es
precision highp float;
in float vGlow; uniform float uVeil; out vec4 color;
void main() { vec2 p = abs(gl_PointCoord * 2. - 1.); float ray = exp(-p.y * 34.) * pow(max(0., 1. - p.x), 2.4) + exp(-p.x * 34.) * pow(max(0., 1. - p.y), 2.4), heart = exp(-dot(p, p) * 46.); color = vec4(vec3(1., .985, .95) * (ray * .85 + heart) * vGlow * uVeil, 0.); }`;

// Turn of the whole butterfly: it leans (`tilt`, away from the eye), rolls into its curves (`bank`) and heads somewhere (`heading`).
const times = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
export function attitude(heading, tilt, bank) {
  const [h, g, c, s, p, q] = [Math.cos(heading), Math.sin(heading), Math.cos(tilt), Math.sin(tilt), Math.cos(bank), Math.sin(bank)];
  return times([h, -g, 0, g, h, 0, 0, 0, 1], times([1, 0, 0, 0, c, -s, 0, s, c], [p, 0, -q, 0, 1, 0, q, 0, p]));
}
const GOALS = [[1104, 675], [1704, 606], [1649, 748], [1184, 675], [1706, 603], [1849, 697], [1132, 676], [1614, 543], [1649, 655]].flat();
export const REACH = 372;   // length of a fore wing, in its own units

export class Butterfly {
  // The programs are only asked for here. The browser prepares them on the side; `ready` says when they can be used.
  constructor(gl) {
    this.gl = gl; this.programs = [[WING_VERTEX, WING_FRAGMENT], [BODY_VERTEX, BODY_FRAGMENT], [THREAD_VERTEX, THREAD_FRAGMENT], [FLASH_VERTEX, FLASH_FRAGMENT]].map(s => build(gl, ...s));
    const grid = (a, b, f) => { const d = []; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) d.push(...f((i + x) / a, (j + y) / b)); return new Float32Array(d); };
    const mesh = (data, each) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); if (data) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); } if (each) { gl.bindBuffer(gl.ARRAY_BUFFER, each[0]); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, each[1], gl.FLOAT, false, 0, 0); if (data) gl.vertexAttribDivisor(1, 1); } return { v, n: data ? data.length / 2 : 0 }; };
    const list = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
    this.leaves = gl.createBuffer(); this.wings = { 0: mesh(grid(64, 16, (u, v) => [u, v]), [this.leaves, 2]), 1: mesh(grid(60, 18, (u, v) => [u, v]), [this.leaves, 2]) };
    this.body = mesh(grid(56, 28, (s, a) => [s, a])); this.threads = mesh(grid(40, 1, (t, x) => [t, x * 2 - 1]), [list([0, -1, 0, 1]), 2]);
    const stones = []; for (const leaf of [0, 1]) for (const side of [-1, 1]) for (let i = 0; i < [7, 10][leaf]; i++) stones.push(leaf, side, i, (Math.sin(i * 12.9 + leaf * 7 + side * 3.3) * 43758.5) % 1); this.stones = mesh(null, [list(stones), 4]); this.stones.n = stones.length / 4;
    gl.bindVertexArray(null); this.ready = built(gl, this.programs).then(() => { this.done = true; });
  }

  // `at`: its heart, in points of the page. `size`: points for one unit. `lift`: angles of the wings. `open`: from 0, a butterfly,
  // to 1, the emblem that lies at `emblem`, [left, top, points for one unit]. `part`: only the wings of these sides, or the 'body'.
  draw({ window: [w, h], at, size, turn, lift, open = 0, spread = 0, emblem = [0, 0, 1], time = 0, veil = 1, lamp = [-.50, .62, .60], flash = 1, pixels = 1, eye = 1500, part }) {
    const { gl } = this, use = ({ p, at: u }) => {
      gl.useProgram(p); gl.uniform2f(u.uWindow, w, h); gl.uniform4f(u.uAt, at[0], at[1], size, eye); gl.uniformMatrix3fv(u.uTurn, false, turn); gl.uniform4f(u.uLift, ...lift); gl.uniform1f(u.uOpen, open); gl.uniform1f(u.uSpread, spread); gl.uniform1f(u.uTime, time); gl.uniform4f(u.uEmblem, ...emblem, 0); gl.uniform2fv(u.uGoal, GOALS); gl.uniform3f(u.uLamp, ...lamp); gl.uniform1f(u.uVeil, veil); gl.uniform1f(u.uFine, size * pixels); gl.uniform1f(u.uGain, mix(1.55, 1, smooth(.15, .7, size))); gl.uniform1f(u.uPoint, pixels); gl.uniform1f(u.uFlash, flash); return u;
    };
    const [wing, body, thread, spark] = this.programs, solid = open < .3;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
    if (!solid) gl.disable(gl.DEPTH_TEST);
    // The wing that is further away is drawn first, each hind wing before its fore wing.
    use(wing); const far = turn[2] * (Math.cos(lift[0])) > 0 ? -1 : 1;
    const wings = (leaf, side) => { const m = this.wings[leaf ? 1 : 0]; gl.bindVertexArray(m.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.leaves); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([leaf, side]), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, 1); };
    for (const side of part === 'body' ? [] : part || [far, -far]) { wings(0, side); wings(1, side); if (open > .1) wings(2, side); }
    if (solid && (!part || part === 'body')) { use(body); gl.bindVertexArray(this.body.v); gl.drawArrays(gl.TRIANGLES, 0, this.body.n); use(thread); gl.bindVertexArray(this.threads.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, this.threads.n, 2); }
    gl.disable(gl.DEPTH_TEST);
    if (flash > 0 && open < .5) { use(spark); gl.bindVertexArray(this.stones.v); gl.drawArrays(gl.POINTS, 0, this.stones.n); }
    gl.bindVertexArray(null);
  }
}
