// The butterfly: the wings of her emblem themselves, three long blades on each side, drawn in line. In the air they open and close
// like a fan; at rest they are the emblem. Nothing else is drawn.
import { build, built, clamp, mix } from './pli.js?v=214e8b68';

// Each blade: its place in the emblem (point, first end, second end), the strength of its line, how far it turns when the fan is
// open, in degrees, and how late each of its ends follows the beat of the wing.
const BLADES = [
  { goal: [[1104, 675], [1704, 606], [1649, 748]], strong: .45, turn: -30, late: [.050, .075] },
  { goal: [[1132, 676], [1614, 543], [1649, 655]], strong: .65, turn: 34, late: [.030, .018] },
  { goal: [[1184, 675], [1706, 603], [1849, 697]], strong: 1, turn: 6, late: [.012, .034] },
];
const RAD = Math.PI / 180, LAMP = [-.44, .62, .65], HEART = 952.5;
const LONG = .55, RAISED = 20;   // length of a blade in the air against the emblem; how far the whole wing stays raised in the air, in degrees
export const REACH = 420;        // length of a wing in the air, in its own units

const times = (a, b) => [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]));
// Turn of the whole: it leans away from the eye (`tilt`), rolls into its curves (`bank`) and heads somewhere (`heading`).
export function attitude(heading, tilt, bank) {
  const [h, g, c, s, p, q] = [Math.cos(heading), Math.sin(heading), Math.cos(tilt), Math.sin(tilt), Math.cos(bank), Math.sin(bank)];
  return times([h, -g, 0, g, h, 0, 0, 0, 1], times([1, 0, 0, 0, c, -s, 0, s, c], [p, 0, -q, 0, 1, 0, q, 0, p]));
}

// The six blades as they are seen: three points each, in points of the page, and how light each one is. `beat` gives, for a delay,
// the angle of the wings and how far the fan is open. `open` goes from 0, in the air, to 1, the emblem that lies at `emblem`,
// [left, top, points for one unit].
export function pose({ at: [x, y], size, turn: m, beat, open = 0, emblem = [0, 0, 1], eye = 1700 }) {
  const see = ([X, Y, Z]) => { const q = [0, 1, 2].map(r => (m[r] * X + m[3 + r] * Y + m[6 + r] * Z) * size), k = eye / (eye - q[2]); return [x + q[0] * k, y - q[1] * k, q[2]]; }, out = [];
  for (const side of [-1, 1]) for (const { goal, strong, turn, late } of BLADES) {
    const foot = 8 + (goal[0][0] - 1104) * LONG * .5, seen = [0, 0, 1].map((i, n) => {
      if (!n) return [side * foot, 0, 0];
      const [lift, fan] = beat(late[i]), a = (RAISED * (1 - open) + turn * fan) * RAD, [dx, dy] = [(goal[n][0] - goal[0][0]) * LONG, (goal[0][1] - goal[n][1]) * LONG], X = foot + dx * Math.cos(a) - dy * Math.sin(a);
      return [side * X * Math.cos(lift), dx * Math.sin(a) + dy * Math.cos(a), X * Math.sin(lift)];
    }).map(see);
    const [u, v] = [1, 2].map(i => seen[i].map((n, j) => n - seen[0][j])), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, light = clamp((n[0] * LAMP[0] - n[1] * LAMP[1] + n[2] * LAMP[2]) / l * (n[2] < 0 ? -1 : 1));
    let points = seen.map(p => [p[0], p[1]]);
    if (open > 0) {   // each end turns around the point of the blade while it takes its place
      const place = goal.map(([X, Y]) => [emblem[0] + emblem[2] * (side > 0 ? X : 2 * HEART - X), emblem[1] + emblem[2] * Y]), point = [0, 1].map(i => mix(points[0][i], place[0][i], open));
      points = [point, ...[1, 2].map(i => { const [ax, ay] = [side * (points[i][0] - points[0][0]), points[i][1] - points[0][1]], [bx, by] = [side * (place[i][0] - place[0][0]), place[i][1] - place[0][1]], a = mix(Math.atan2(ay, ax), Math.atan2(by, bx), open), r = mix(Math.hypot(ax, ay), Math.hypot(bx, by), open); return [point[0] + side * Math.cos(a) * r, point[1] + Math.sin(a) * r]; })];
    }
    out.push({ points, light, strong, depth: (seen[1][2] + seen[2][2]) / 2 });
  }
  return out.sort((a, b) => a.depth - b.depth);   // what is further away first
}

// A blade is drawn in one stroke, paper and edge together, by its distance to its three sides: sharp at any size, without any
// surface beside the page. With `uSoft` the same blade is the shadow it throws.
const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in float aCorner;
layout(location=1) in vec4 aFirst;   // the point of the blade and its first end
layout(location=2) in vec4 aSecond;  // its second end, the strength of its edge, how light its paper is
layout(location=3) in float aVeil;
uniform vec2 uWindow, uShift; uniform float uRoom;
out vec2 vAt; out float vAlong; flat out vec4 vFirst; flat out vec2 vSecond; flat out vec3 vLook;
void main() {
  vec2 o = aFirst.xy + uShift, a = aFirst.zw + uShift, b = aSecond.xy + uShift, x = (a + b) * .5 - o; float l = max(length(x), 1e-3); x /= l; vec2 y = vec2(-x.y, x.x), p = vec2(dot(a - o, x), dot(a - o, y)), q = vec2(dot(b - o, x), dot(b - o, y));
  int i = int(aCorner); vec2 s = mix(min(vec2(0.), min(p, q)) - uRoom, max(vec2(0.), max(p, q)) + uRoom, vec2(i & 1, i >> 1));
  vAt = o + x * s.x + y * s.y; vAlong = s.x / l; vFirst = vec4(o, a); vSecond = b; vLook = vec3(aSecond.zw, aVeil); gl_Position = vec4(vAt.x / uWindow.x * 2. - 1., 1. - vAt.y / uWindow.y * 2., 0., 1.);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt; in float vAlong; flat in vec4 vFirst; flat in vec2 vSecond; flat in vec3 vLook;
uniform float uWide, uPixel, uSolid, uSoft; uniform vec3 uInk, uPaper, uDark;
out vec4 color;
float far(vec2 a, vec2 b) { vec2 d = b - a, q = vAt - a; return length(q - d * clamp(dot(q, d) / max(dot(d, d), 1e-4), 0., 1.)); }
float turn(vec2 a, vec2 b) { vec2 d = b - a, q = vAt - a; return d.x * q.y - d.y * q.x; }
void main() {
  vec2 o = vFirst.xy, a = vFirst.zw, b = vSecond; float d = min(far(o, a), min(far(a, b), far(b, o))); vec3 t = vec3(turn(o, a), turn(a, b), turn(b, o)); float away = all(greaterThanEqual(t, vec3(0.))) || all(lessThanEqual(t, vec3(0.))) ? -d : d;
  if (uSoft > 0.) { float s = uSolid * smoothstep(uSoft, -uSoft, away) * vLook.z; color = vec4(uDark * s, s); return; }
  float paper = uSolid * clamp(.5 - away * uPixel, 0., 1.), edge = clamp((uWide - d) * uPixel + .5, 0., 1.) * vLook.x; vec3 c = mix(uDark, uPaper, clamp(.12 + vLook.y, 0., 1.) * mix(.70, 1., smoothstep(0., .8, vAlong)));
  color = (vec4(uInk, 1.) * edge + vec4(c, 1.) * paper * (1. - edge)) * vLook.z;
}`;

export class Sign {
  // The program is only asked for here: the browser prepares it on the side, and `ready` says when it can be used.
  constructor(gl) {
    this.gl = gl; this.blade = build(gl, VERTEX, FRAGMENT); this.ready = built(gl, [this.blade]).then(() => { this.done = true; });
    const fill = (target, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, target); if (data) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); }, corners = gl.createBuffer(); this.sheet = gl.createVertexArray(); this.data = gl.createBuffer();
    gl.bindVertexArray(this.sheet); fill(corners, [0, 1, 2, 3]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0); fill(this.data);
    [[1, 4, 0], [2, 4, 16], [3, 1, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null);
  }
  // Several poses, one over the other: [blades, how present they are]. `ink`, `wide`: colour and half width of the edges. `paper`,
  // `dark`, `solid`: the blade in the light and in the shade, and how much it hides. `soft`: their shadow instead, moved by `shift`.
  draw(poses, { window: [w, h], pixels = 1, wide = .5, ink = [1, 1, 1], paper = [1, 1, 1], dark = [.5, .5, .5], solid = 0, soft = 0, shift = [0, 0] }) {
    const { gl, blade: { p, at: u } } = this, data = []; for (const [blades, veil] of poses) if (veil > .002) for (const { points: [o, a, b], strong, light } of blades) data.push(...o, ...a, ...b, strong, light, veil);
    if (!data.length) return; gl.useProgram(p); gl.bindVertexArray(this.sheet); gl.bindBuffer(gl.ARRAY_BUFFER, this.data); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.uniform2f(u.uWindow, w, h); gl.uniform2f(u.uShift, ...shift); gl.uniform1f(u.uRoom, soft || wide + 1 / pixels); gl.uniform1f(u.uWide, wide); gl.uniform1f(u.uPixel, pixels); gl.uniform1f(u.uSolid, solid); gl.uniform1f(u.uSoft, soft); gl.uniform3f(u.uInk, ...ink); gl.uniform3f(u.uPaper, ...paper); gl.uniform3f(u.uDark, ...dark);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 9); gl.bindVertexArray(null);
  }
}
