// The end of the home page, after the end of her film. At night, a butterfly of mother-of-pearl flies through the garden; the
// plants light up where it passes. It lands in the middle, shows itself, then its wings open until they are the lines of her
// emblem, and the scales that come off them draw the ovals. Once it is over nothing is drawn any more.
import { build, built, clamp, mix, smooth } from './pli.js?v=5cf7e5d5';
import { Butterfly, attitude } from './nacre.js?v=5cf7e5d5';

const LAND = 4.7, POSE = 1.35, OPEN = 1.5, SIGN = LAND + POSE + OPEN * .42, END = SIGN + 3.4;
// Its way: time, then place in shares of the section and size, 1 being its size when it has landed.
const WAY = [[-.5, -.20, .98, .92], [.0, -.09, .80, .90], [.7, .13, .56, .80], [1.4, .37, .64, .74], [2.1, .63, .47, .62], [2.75, .83, .30, .54], [3.3, .77, .42, .64], [3.9, .60, .60, .84], [4.7, .5, .5, 1], [5.5, .5, .5, 1]];
// The garden: drawing, place of the head in shares of the section, size, turned round or not, depth from 0, far, to 1, near.
const PLANTS = [
  ['feuille-b', .225, .60, .62, 0, .10], ['feuille-a', .775, .585, .66, 1, .12], ['feuille-a', .045, .40, .74, 0, .18], ['feuille-b', .955, .37, .78, 1, .20], ['feuille-c', .325, .80, .62, 0, .22], ['feuille-c', .69, .82, .60, 1, .24],
  ['anemone-2', .165, .64, .80, 0, .42], ['feuille-a', .865, .60, .90, 0, .44], ['feuille-a', .085, .66, .98, 1, .50], ['anemone-3', .80, .735, .88, 0, .52], ['feuille-b', .25, .86, .86, 1, .56], ['anemone-1', .945, .70, .98, 1, .58],
  ['feuille-a', .015, .90, 1.30, 0, .84], ['feuille-b', .905, .955, 1.18, 0, .86], ['feuille-a', 1.0, .86, 1.75, 1, 1], ['feuille-b', .13, 1.02, 1.55, 1, .96],
];
// Each drawing in the units of her film, and where its stem starts.
const KINDS = { 'feuille-a': [317.1, 496.7, .4841, .3322], 'feuille-b': [232.9, 453.8, .4315, .2689], 'feuille-c': [190.8, 326.7, .6157, .2602], 'anemone-1': [189.2, 462.5, .5419, .2184], 'anemone-2': [195, 422.5, .5308, .2391], 'anemone-3': [199.2, 504.6, .5347, .2041] };
const SCALES = 150;

const PLANT_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 aUv;
uniform vec2 uWindow; uniform vec4 uRect; uniform float uSway, uMirror;
out vec2 vUv, vAt;
void main() { vUv = vec2(uMirror > .5 ? 1. - aUv.x : aUv.x, aUv.y); vAt = uRect.xy + aUv * uRect.zw; vAt.x += uSway * uRect.z * (1. - aUv.y) * (1. - aUv.y); gl_Position = vec4(vAt.x / uWindow.x * 2. - 1., 1. - vAt.y / uWindow.y * 2., 0., 1.); }`;
const PLANT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv, vAt;
uniform sampler2D uPicture; uniform vec3 uGlow; uniform vec3 uNight; uniform float uBlur, uVeil, uShine;
out vec4 color;
void main() {
  vec4 c = uBlur > 0. ? (textureLod(uPicture, vUv, uBlur) + textureLod(uPicture, vUv + vec2(.012, .004), uBlur) + textureLod(uPicture, vUv - vec2(.004, .010), uBlur)) / 3. : texture(uPicture, vUv, -.4);
  vec2 d = (vAt - uGlow.xy) / uGlow.z; float g = exp(-dot(d, d));
  color = vec4(c.rgb * (uNight + vec3(1.02, 1., .97) * g * uShine), c.a) * uVeil;
}`;
const HALO_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; uniform float uVeil; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() { vec2 d = vUv * 2. - 1.; float g = pow(max(0., 1. - dot(d, d)), 2.2); color = vec4(vec3(.105, .150, .165) * g * uVeil + (hash(gl_FragCoord.xy) - .5) / 255. * step(.001, g), 0.); }`;
const SCALE_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec4 aScale;   // place, size, light
layout(location=1) in float aTurn;
uniform vec2 uWindow; uniform float uPixel;
out float vLight, vTurn;
void main() { vLight = aScale.w; vTurn = aTurn; gl_Position = vec4(aScale.x / uWindow.x * 2. - 1., 1. - aScale.y / uWindow.y * 2., 0., 1.); gl_PointSize = aScale.z * uPixel; }`;
const SCALE_FRAGMENT = `#version 300 es
precision highp float;
in float vLight, vTurn; out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.; float c = cos(vTurn), s = sin(vTurn); p = vec2(p.x * c - p.y * s, (p.x * s + p.y * c) / (.45 + .55 * abs(cos(vTurn * 1.7))));
  float e = fwidth(p.x) + 1e-3, in_ = smoothstep(0., e * 1.5, .62 - max(abs(p.x) * 1.5 + p.y * .62, -p.y - .05)); vec3 tone = mix(vec3(.96, .94, .90), vec3(1., .80, .46), step(.6, fract(vTurn * 3.7)));
  color = vec4(tone * (.72 + .28 * step(0., p.x)), 1.) * in_ * vLight;
}`;

const between = (keys, t) => {   // a smooth way through places that are not evenly spaced in time
  let i = 1; while (i < keys.length - 3 && t > keys[i + 1][0]) i++;
  const [a, b, c, d] = [keys[i - 1], keys[i], keys[i + 1], keys[i + 2]], h = c[0] - b[0], u = clamp((t - b[0]) / h);
  return [1, 2, 3].map(n => { const m0 = (c[n] - a[n]) / (c[0] - a[0]) * h, m1 = (d[n] - b[n]) / (d[0] - b[0]) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[n] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[n] + (u3 - u2) * m1; });
};
// The outer oval of the emblem, from its top, the way its line is drawn.
const oval = q => { const r = 342, x = 611 + r, y0 = 88 + r, y1 = 967 - r, arc = Math.PI * r / 2, side = y1 - y0, l = q * (4 * arc + 2 * side); if (l < arc) return [x + r * Math.sin(l / r), y0 - r * Math.cos(l / r)]; if (l < arc + side) return [x + r, y0 + l - arc]; if (l < 3 * arc + side) { const a = (l - arc - side) / r; return [x + r * Math.cos(a), y1 + r * Math.sin(a)]; } if (l < 3 * arc + 2 * side) return [x - r, y1 - (l - 3 * arc - side)]; const a = (l - 3 * arc - 2 * side) / r; return [x - r * Math.cos(a), y0 - r * Math.sin(a)]; };

export class Flight {
  constructor(root) { this.root = root; this.mark = root.querySelector('.embleme'); this.time = 0; this.scales = []; }

  // Everything heavy is done before it is seen: the drawing programs, the plants, and one first image.
  prepare() { return this.ready ||= this.gather().catch(() => false); }
  async gather() {
    const canvas = this.canvas = Object.assign(document.createElement('canvas'), { className: 'vol-final' }), gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    const card = gl.getExtension('WEBGL_debug_renderer_info'); if (/swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return false;
    canvas.addEventListener('webglcontextlost', () => this.finish(true));
    this.butterfly = new Butterfly(gl); this.programs = Object.fromEntries([['plant', PLANT_VERTEX, PLANT_FRAGMENT], ['halo', PLANT_VERTEX, HALO_FRAGMENT], ['scale', SCALE_VERTEX, SCALE_FRAGMENT]].map(([n, a, b]) => [n, build(gl, a, b)]));
    this.square = gl.createVertexArray(); gl.bindVertexArray(this.square); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.cloud = gl.createVertexArray(); this.cloudData = gl.createBuffer(); gl.bindVertexArray(this.cloud); gl.bindBuffer(gl.ARRAY_BUFFER, this.cloudData); gl.bufferData(gl.ARRAY_BUFFER, SCALES * 20, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 16); gl.bindVertexArray(null);
    this.measure(); this.pictures = {}; const programs = built(gl, Object.values(this.programs));
    await Promise.all(Object.keys(KINDS).map(async k => {
      const [, high] = KINDS[k], blob = await (await fetch(`/beatrice-thiers/jardin/${k}.webp`)).blob(), whole = await createImageBitmap(blob), need = Math.ceil(high * this.k * Math.max(...PLANTS.filter(p => p[0] === k && p[5] < .8).map(p => p[3])) * this.fine * 1.1), t = this.pictures[k] = gl.createTexture();
      let b = whole; if (need < whole.height * .8) { b = await createImageBitmap(whole, { resizeWidth: Math.round(whole.width * need / whole.height), resizeHeight: need, resizeQuality: 'high' }); whole.close(); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); b.close(); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    }));
    await programs; await this.butterfly.ready;
    for (const t of [1, LAND + POSE + OPEN * .5]) this.draw(t, 0); this.scales = [];
    return true;
  }

  // Measures are taken once, not at every image.
  measure() {
    const o = this.root.getBoundingClientRect(), m = this.mark.getBoundingClientRect(), w = this.w = o.width, h = this.h = o.height, k = m.width / 1812; if (!w) return;
    this.finest ??= 1; this.fine = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(5.4e6 / (w * h))) * this.finest);
    this.emblem = [m.left - o.left - 46 * k, m.top - o.top - 80 * k, k]; this.size = Math.min(.74 * h / 600, .86 * w / 560); this.k = Math.max(h * (w < h * 1.1 ? .62 : .86) / 907, w * .34 / 907);
    const W = Math.round(w * this.fine), H = Math.round(h * this.fine); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
  }

  async play() {
    if (this.flying || this.over) return; const mine = this.flying = {};
    if (!await this.prepare()) return this.finish(true); if (this.flying !== mine) return;   // left while it was made ready
    const { root, canvas } = this; this.measure(); this.lead = null; this.draw(0, 0); root.prepend(canvas); let last = performance.now(), late = 0; this.time = 0;
    this.sizes?.disconnect(); this.sizes = new ResizeObserver(() => { this.measure(); if (this.over) this.draw(END, 0); }); this.sizes.observe(root);
    const step = now => {
      if (!canvas.isConnected) return this.sizes.disconnect(); if (this.flying !== mine || this.over) return;
      const gap = now - last, dt = Math.min(gap, 50) / 1000; last = now; this.time += dt;   // a tab left and found again goes on where it was
      // It lands once the place where it lands is in the window: until then it stays in the air.
      if (this.time > LAND - .75 && !this.landing) { const r = this.mark.getBoundingClientRect(); if (r.top > -r.height * .3 && r.bottom < innerHeight + r.height * .3) this.landing = true; else { this.time -= dt; this.wait = (this.wait || 0) + dt; } }
      // Late several times: a little less fine, twice at most, never under one point for one point of the page.
      if (gap > 24 && gap < 300) { if (++late > 7 && this.finest > .6) { this.finest *= .78; late = 0; this.measure(); } } else late = Math.max(0, late - .25);
      this.draw(this.time, dt);
      if (this.time > SIGN) root.classList.add('signee');
      if (this.time < END) requestAnimationFrame(step); else this.finish();
    };
    requestAnimationFrame(step);
  }
  // The lines of the emblem are now those of the page. The garden stays as a still image behind them.
  finish(plain) { this.over = true; this.plain ||= plain; this.root.classList.add('signee', 'posee'); if (plain) this.canvas?.remove(); else { this.scales = []; this.draw(END, 0); } }
  // It has gone out of the window: nothing is drawn any more, and the next time it starts from its first image.
  rest() {
    if (!this.flying || this.plain) return; this.flying = this.over = this.called = this.landing = false; this.time = this.wait = this.owed = 0; this.scales = []; this.lead = this.heading = null;
    this.sizes?.disconnect(); this.canvas?.remove(); this.root.classList.remove('signee', 'posee');
  }
  leave() { this.over = true; this.sizes?.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }

  // The wings: quick strokes, a glide in the turn, slower strokes to land, then a slow breath. Down is quicker than up.
  beat(s) {
    const q = s + (this.wait || 0), strokes = q * 4.3 - .9 * smooth(2.2, 3.0, s) - 1.4 * Math.max(0, s - 3.9) * (s < LAND ? 1 : 0), p = strokes * 2 * Math.PI, glide = smooth(2.25, 2.5, s) * (1 - smooth(2.95, 3.15, s)), calm = smooth(LAND - .75, LAND + .1, s);
    return mix(mix(.36 + .88 * Math.sin(p + .38 * Math.sin(p)), .26, glide * .88), .10 + .07 * Math.sin((s - LAND) * 2.4), calm);
  }
  at(s) {
    const { w, h, size } = this, [x, y, k] = between(WAY, s), air = 1 - smooth(LAND - .8, LAND, s), drift = this.wait || 0;
    return [x * w + Math.sin(drift * 1.7) * w * .05 * air, y * h - Math.sin(this.beat(s - .05)) * 26 * size * k * air + Math.sin(drift * 2.3) * h * .03 * air, k * size];
  }

  draw(t, dt) {
    const { gl, w, h, fine, emblem, butterfly } = this, s = Math.min(t, LAND + POSE + OPEN), u = clamp((t - LAND - POSE) / OPEN), open = u * u * u * (u * (u * 6 - 15) + 10), calm = smooth(LAND - 1.0, LAND, t);
    const [x, y, size] = this.at(s), [ax, ay] = this.at(s - .07), [bx, by] = this.at(s + .07), vx = (bx - ax) / .14 / h, vy = (by - ay) / .14 / h, heart = [emblem[0] + 953 * emblem[2], emblem[1] + 640 * emblem[2]], at = [mix(x, heart[0], open), mix(y, heart[1], open)];
    // It heads where it goes, leans into its curves, and stands up to land. The heading follows gently, like a body with a weight.
    const aim = clamp(Math.atan2(vx, -vy + .32), -1.25, 1.25) * (1 - calm); this.heading = dt ? mix(this.heading ?? aim, aim, 1 - Math.exp(-dt * 7)) : aim;
    const roll = clamp(vx * .55, -.5, .5) * (1 - calm), tilt = mix(.92 + .10 * Math.sin(t * 9), .10 + .05 * Math.sin((t - LAND) * 1.6), calm) * (1 - open), turn = attitude(this.heading * (1 - open), tilt, (roll + .12 * Math.sin((t - LAND) * 1.15) * calm) * (1 - open));
    const lift = [this.beat(s), this.beat(s - .036), this.beat(s - .020) * .86, this.beat(s - .052) * .86].map(v => v * (1 - open));
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    const lamp = [mix(-.62, .62, smooth(LAND - .1, LAND + POSE + .5, t)), .60, .58], glow = [at[0], at[1], h * mix(.40, .62, calm)], shine = mix(1, .30, smooth(LAND + POSE, SIGN + 1.6, t)) * smooth(-.1, .5, t), pan = (this.lead = mix(this.lead ?? .5, at[0] / w, dt ? 1 - Math.exp(-dt * 1.4) : 0)) - .5;
    this.halo(at, h * .62 * size / this.size, (1 - open) * .9 + .25);
    this.plants(t, 0, .6, glow, shine, pan); if (!this.over) butterfly.draw({ window: [w, h], at, size, turn, lift, open, spread: smooth(LAND - .3, LAND + .5, t) * .5, emblem, time: t, lamp, pixels: fine, flash: 1 }); this.plants(t, .6, 2, glow, shine, pan);
    this.dust(t, dt, at, size, vx * h, vy * h, open);
  }

  halo([x, y], r, veil) { const { gl } = this, { p, at: u } = this.programs.halo; gl.useProgram(p); gl.bindVertexArray(this.square); gl.uniform2f(u.uWindow, this.w, this.h); gl.uniform4f(u.uRect, x - r, y - r, 2 * r, 2 * r); gl.uniform1f(u.uSway, 0); gl.uniform1f(u.uMirror, 0); gl.uniform1f(u.uVeil, veil); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // The plants of one depth range. They rise a little when the film starts and sway from their foot.
  plants(t, from, to, glow, shine, pan) {
    const { gl, w, h, k } = this, { p, at: u } = this.programs.plant, tall = w < h * 1.1; gl.useProgram(p); gl.bindVertexArray(this.square); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uPicture, 0); gl.uniform2f(u.uWindow, w, h); gl.uniform3f(u.uGlow, ...glow);
    for (const [n, [kind, px, py, size, mirror, depth]] of PLANTS.entries()) {
      if (depth < from || depth >= to) continue;
      const [W, H, fu, fv] = KINDS[kind], z = size * k, rise = 1 - smooth(-.2 + depth * .3, 1.5 + depth * .3, t), x = (tall ? .5 + (px - .5) * 1.12 : px) * w - pan * w * .10 * (.25 + depth), y = (tall ? .16 + py * .90 : py) * h + rise * h * .16 * (.5 + depth), foot = mirror ? 1 - fu : fu, night = depth > .8 ? .20 : mix(.15, .32, depth);
      gl.bindTexture(gl.TEXTURE_2D, this.pictures?.[kind] || null); gl.uniform4f(u.uRect, x - foot * W * z, y - fv * H * z, W * z, H * z); gl.uniform1f(u.uMirror, mirror); gl.uniform1f(u.uSway, .026 * Math.sin(t * .9 + n * 2.1) + .010 * Math.sin(t * 2.3 + n)); gl.uniform1f(u.uBlur, depth > .8 ? 3.1 + depth : 0); gl.uniform3f(u.uNight, night * .72, night * .98, night * 1.06); gl.uniform1f(u.uShine, shine * (depth > .8 ? .35 : mix(.55, 1, depth))); gl.uniform1f(u.uVeil, (1 - rise) * (depth > .8 ? .78 : 1)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  // Scales come off its wings and float behind it. When it opens they rise and take their place on the oval, just before its line is drawn.
  dust(t, dt, [x, y], size, vx, vy, open) {
    const { gl, scales, emblem, w, h } = this, unit = Math.max(1, Math.min(w, h) / 620); this.owed = (this.owed || 0) + dt * (t < LAND - .3 ? 30 : t < LAND + POSE ? 7 : 0);
    while (this.owed > 1) { this.owed--; if (scales.length < SCALES) { const a = Math.random() * 6.3, r = Math.random() * 210 * size; scales.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * .8, vx: vx * .16 + (Math.random() - .5) * 50, vy: vy * .16 + 6 + Math.random() * 26, age: 0, life: 1.3 + Math.random() * 1.7, r: (2.2 + Math.random() * 3.4) * unit, f: Math.random() * 6.3, s: (Math.random() - .5) * 5 }); } }
    if (dt && open > .04 && !this.called) { this.called = true; for (let i = 0; i < 72; i++) { const q = (i + Math.random() * .6) / 72, [ox, oy] = oval(q), side = i % 2 ? 1 : -1; scales.push({ from: [x + side * (90 + Math.random() * 250) * size, y + (Math.random() - .6) * 330 * size], to: [emblem[0] + ox * emblem[2], emblem[1] + oy * emblem[2]], age: 0, life: SIGN - t + .16 + 1.42 * mix(q, smooth(0, 1, q), .4) + .1, r: (2 + Math.random() * 2.6) * unit, f: Math.random() * 6.3, s: (Math.random() - .5) * 8 }); } }
    const data = []; this.scales = scales.filter(p => (p.age += dt) < p.life);
    for (const p of this.scales) {
      const q = p.age / p.life; let light = Math.sin(Math.PI * Math.min(1, q * 1.02)) * (.62 + .38 * Math.sin(p.age * 8 + p.f));
      if (p.to) { const g = q * q * (3 - 2 * q), curl = Math.sin(Math.PI * g) * 70 * emblem[2] * 4; p.x = mix(p.from[0], p.to[0], g) + Math.cos(p.f + q * 5) * curl; p.y = mix(p.from[1], p.to[1], g) + Math.sin(p.f + q * 5) * curl; light = smooth(0, .2, q) * (1 - smooth(.94, 1, q)); }
      else { p.vx *= 1 - dt * .9; p.x += (p.vx + Math.sin(p.age * 3 + p.f) * 18) * dt; p.y += p.vy * dt; }
      data.push(p.x, p.y, p.r * (p.to ? 1.3 : 1.5), light, p.f + p.age * p.s);
    }
    if (!data.length) return; const { p, at: u } = this.programs.scale; gl.useProgram(p); gl.bindVertexArray(this.cloud); gl.bindBuffer(gl.ARRAY_BUFFER, this.cloudData); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); gl.uniform2f(u.uWindow, w, h); gl.uniform1f(u.uPixel, this.fine); gl.drawArrays(gl.POINTS, 0, data.length / 5); gl.bindVertexArray(null);
  }
}
