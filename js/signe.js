// The butterfly, reduced to its idea: the six folded planes that are the wings of her emblem. In the air they open, at rest they
// are the emblem. Nothing else is drawn: no insect, only planes of paper and their edges.
import { build, built, clamp, mix } from './pli.js?v=de9fa147';

// Each plane: its place in the emblem (point, first end, second end, strength of its line), then the same three points in the air:
// where it is held along the body, and for both ends how far, at which angle, how late it follows the beat of the wings, and how much
// the fold it belongs to stands out.
const PLANES = [
  { goal: [[1104, 675], [1704, 606], [1649, 748]], strong: .45, foot: -8, rays: [0, 0, .50], ends: [[206, -16, .055, 0], [276, -57, .090, 0]] },
  { goal: [[1132, 676], [1614, 543], [1649, 655]], strong: .65, foot: 12, rays: [.22, 0, 1], ends: [[232, 71, .034, 0], [410, 42, .010, .30]] },
  { goal: [[1184, 675], [1706, 603], [1849, 697]], strong: 1, foot: 8, rays: [0, 0, .22], ends: [[410, 42, .010, .30], [246, 6, .064, 0]] },
];
const RAD = Math.PI / 180, LAMP = [-.44, .62, .65], HEART = 952.5;
export const REACH = 410, EDGES = 18, RIBS = 2 * PLANES.reduce((n, p) => n + p.rays.filter(Boolean).length, 0);   // length of a wing in the air, in its own units; edges of the six planes, and how many of them a trace keeps

const times = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
// Turn of the whole: it leans away from the eye (`tilt`), rolls into its curves (`bank`) and heads somewhere (`heading`).
export function attitude(heading, tilt, bank) {
  const [h, g, c, s, p, q] = [Math.cos(heading), Math.sin(heading), Math.cos(tilt), Math.sin(tilt), Math.cos(bank), Math.sin(bank)];
  return times([h, -g, 0, g, h, 0, 0, 0, 1], times([1, 0, 0, 0, c, -s, 0, s, c], [p, 0, -q, 0, 1, 0, q, 0, p]));
}

// The six planes as they are seen: three points each, in points of the page, and how light each one is. `beat` gives the angle of
// the wings for a delay. `open` goes from 0, in the air, to 1, the emblem that lies at `emblem`, [left, top, points for one unit].
export function pose({ at: [x, y], size, turn: m, beat, open = 0, emblem = [0, 0, 1], eye = 1700 }) {
  const see = ([X, Y, Z]) => { const q = [0, 1, 2].map(r => (m[r] * X + m[3 + r] * Y + m[6 + r] * Z) * size), k = eye / (eye - q[2]); return [x + q[0] * k, y - q[1] * k, q[2]]; }, out = [];
  for (const side of [-1, 1]) for (const { goal, strong, foot, ends, rays } of PLANES) {
    const space = [[side * 5, foot, 0], ...ends.map(([r, a, late, fold]) => { const l = beat(late) + fold * (1 - open), X = r * Math.cos(a * RAD); return [side * (5 + X * Math.cos(l)), foot + r * Math.sin(a * RAD), X * Math.sin(l)]; })], seen = space.map(see);
    const [u, v] = [1, 2].map(i => seen[i].map((n, j) => n - seen[0][j])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, face = n[2] < 0 ? -1 : 1, light = clamp((n[0] * LAMP[0] - n[1] * LAMP[1] + n[2] * LAMP[2]) / l * face);
    let points = seen.map(p => [p[0], p[1]]);
    if (open > 0) {   // each end turns around its point while the plane closes
      const place = goal.map(([X, Y]) => [emblem[0] + emblem[2] * (side > 0 ? X : 2 * HEART - X), emblem[1] + emblem[2] * Y]), point = [0, 1].map(i => mix(points[0][i], place[0][i], open));
      points = [point, ...[1, 2].map(i => { const [ax, ay] = [side * (points[i][0] - points[0][0]), points[i][1] - points[0][1]], [bx, by] = [side * (place[i][0] - place[0][0]), place[i][1] - place[0][1]], a = mix(Math.atan2(ay, ax), Math.atan2(by, bx), open), r = mix(Math.hypot(ax, ay), Math.hypot(bx, by), open); return [point[0] + side * Math.cos(a) * r, point[1] + Math.sin(a) * r]; })];
    }
    out.push({ points, light, strong: mix(1, strong, open), rays, depth: (seen[1][2] + seen[2][2]) / 2 });
  }
  return out;
}

const COMMON = `#version 300 es
precision highp float;
layout(location=0) in float aCorner;
uniform vec2 uWindow; uniform float uNow, uLong, uGather; uniform vec4 uGoal[18];
out float vAlpha;
float left(float born) { float u = clamp(1. - (uNow - born) / uLong, 0., 1.); return u * u; }
vec4 onScreen(vec2 p) { return vec4(p.x / uWindow.x * 2. - 1., 1. - p.y / uWindow.y * 2., 0., 1.); }`;
const LINE_VERTEX = COMMON + `
layout(location=1) in vec4 aEnds;    // the two ends of an edge
layout(location=2) in vec3 aLife;    // when it was drawn, its strength, which edge it is
uniform float uWide, uPixel; out float vAcross;
void main() {
  vec4 e = mix(aEnds, uGoal[int(aLife.z)], uGather); int i = int(aCorner); float along = float(i & 1), across = i > 1 ? 1. : -1., w = uWide + 1. / uPixel; vec2 d = e.zw - e.xy; d = d / max(length(d), 1e-3);
  vAcross = across * w; vAlpha = aLife.y * left(aLife.x); gl_Position = onScreen(mix(e.xy, e.zw, along) + vec2(-d.y, d.x) * across * w);
}`;
const LINE_FRAGMENT = `#version 300 es
precision highp float;
in float vAlpha, vAcross; uniform float uWide, uPixel, uVeil; uniform vec3 uInk; out vec4 color;
void main() { color = vec4(uInk, 1.) * clamp((uWide - abs(vAcross)) * uPixel + .5, 0., 1.) * vAlpha * uVeil; }`;
const PLANE_VERTEX = COMMON + `
layout(location=1) in vec4 aFirst;   // the point of the plane and its first end
layout(location=2) in vec4 aSecond;  // its second end, when it was drawn, how light it is
layout(location=3) in float aEdge;
out float vLight; out float vAway;
void main() {
  int i = int(aCorner), k = int(aEdge); vec2 p = i == 0 ? mix(aFirst.xy, uGoal[k].xy, uGather) : i == 1 ? mix(aFirst.zw, uGoal[k].zw, uGather) : mix(aSecond.xy, uGoal[k + 1].zw, uGather);
  vAlpha = left(aSecond.z); vLight = aSecond.w; vAway = i == 0 ? 0. : 1.; gl_Position = onScreen(p);
}`;
const PLANE_FRAGMENT = `#version 300 es
precision highp float;
in float vAlpha, vLight, vAway; uniform float uVeil, uSolid; uniform vec3 uDark, uPaper; out vec4 color;
void main() { vec3 c = mix(uDark, uPaper, clamp(.10 + vLight * 1.02, 0., 1.) * mix(.72, 1., smoothstep(0., .8, vAway))); float a = vAlpha * uVeil * mix(uSolid * (.25 + .75 * vLight), uSolid, uSolid); color = vec4(c * a, a); }`;

const FULL = [];
export class Sign {
  // The programs are only asked for here: the browser prepares them on the side, and `ready` says when they can be used.
  constructor(gl) {
    this.gl = gl; this.line = build(gl, LINE_VERTEX, LINE_FRAGMENT); this.plane = build(gl, PLANE_VERTEX, PLANE_FRAGMENT); this.ready = built(gl, [this.line, this.plane]).then(() => { this.done = true; });
    this.corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 2, 3]), gl.STATIC_DRAW); this.one = this.sheet(1);
  }
  // Room for `count` drawings of the six planes, one after the other in time.
  sheet(count, per = EDGES) {
    const { gl } = this, make = (floats, parts) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, this.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(floats).fill(-1e6), gl.DYNAMIC_DRAW); let o = 0; parts.forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, parts.reduce((x, y) => x + y) * 4, o); gl.vertexAttribDivisor(i + 1, 1); o += n * 4; }); gl.bindVertexArray(null); return { v, b }; };
    return { count, per, next: 0, lines: make(count * per * 7, [4, 3]), planes: per === EDGES ? make(count * 6 * 9, [4, 4, 1]) : null };
  }
  // Keeps one drawing in the sheet, in the place of the oldest. A trace has only the edges that leave the body, like the ribs of a fan.
  keep(sheet, planes, born, trace) {
    const { gl } = this, at = sheet.next % sheet.count, l = [], p = []; sheet.next++;
    planes.forEach(({ points: [o, a, b], light, strong, rays }, k) => { [[o, a], [a, b], [b, o]].forEach(([s, e], j) => { if (!trace || rays[j]) l.push(...s, ...e, born, trace ? rays[j] : strong, k * 3 + j); }); p.push(...o, ...a, ...b, born, light, k * 3); });
    gl.bindBuffer(gl.ARRAY_BUFFER, sheet.lines.b); gl.bufferSubData(gl.ARRAY_BUFFER, at * sheet.per * 28, new Float32Array(l)); if (!sheet.planes) return; gl.bindBuffer(gl.ARRAY_BUFFER, sheet.planes.b); gl.bufferSubData(gl.ARRAY_BUFFER, at * 6 * 36, new Float32Array(p));
  }
  // `ink` and `edge`: colour and strength of the edges. `paper`, `dark`, `solid`: the planes in the light and in the shade, and how much they hide.
  draw(sheet, { window: [w, h], pixels = 1, now = 0, long = 1e9, gather = 0, goal = FULL, wide = .5, ink = [1, 1, 1], edge = 1, veil = 1, paper = [1, 1, 1], dark = [.5, .5, .5], solid = 0, planes = sheet.count * 6, lines = sheet.planes ? planes * 3 : sheet.count * sheet.per }) {
    const { gl } = this, use = ({ p, at: u }) => { gl.useProgram(p); gl.uniform2f(u.uWindow, w, h); gl.uniform1f(u.uNow, now); gl.uniform1f(u.uLong, long); gl.uniform1f(u.uGather, gather); if (goal.length) gl.uniform4fv(u.uGoal, goal); return u; };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    if (solid > 0) { const u = use(this.plane); gl.uniform1f(u.uVeil, veil); gl.uniform1f(u.uSolid, solid); gl.uniform3f(u.uDark, ...dark); gl.uniform3f(u.uPaper, ...paper); gl.bindVertexArray(sheet.planes.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, planes); }
    const u = use(this.line); gl.uniform1f(u.uWide, wide); gl.uniform1f(u.uPixel, pixels); gl.uniform1f(u.uVeil, veil * edge); gl.uniform3f(u.uInk, ...ink); gl.bindVertexArray(sheet.lines.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lines); gl.bindVertexArray(null);
  }
  // One butterfly, now, its planes one by one: what is in front hides what is behind.
  show(planes, o) { for (const plane of [...planes].sort((a, b) => a.depth - b.depth)) { this.one.next = 0; this.keep(this.one, [plane], 0); this.draw(this.one, { ...o, now: 0, planes: 1 }); } }
}
// The eighteen edges of a pose, one after the other: where the traces go when they close.
export const edges = planes => new Float32Array(planes.flatMap(({ points: [o, a, b] }) => [...o, ...a, ...a, ...b, ...b, ...o]));
