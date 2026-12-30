// The end of the home page, after the end of her film. At night the wings of her emblem fly through the garden like a butterfly:
// each is a fan of long blades, that opens and closes. The flowers light up where it passes. In the middle the fans close for the
// last time, and are the emblem. The garden stays around it.
import { build, built, clamp, mix, smooth } from './pli.js?v=214e8b68';
import { REACH, Sign, attitude, pose } from './signe.js?v=214e8b68';

const LAND = 4.9, REST = .75, OPEN = 1.5, SIGN = LAND + REST + OPEN * .62, END = SIGN + 3.3, RIBS = 7;   // blades of one fan between closed and open
const LIGHT = [.953, .937, .910];
// Its way: time, then place in shares of the section and size, 1 being its size when it has landed.
const WAY = [[-.7, -.26, .90, .84], [.0, -.12, .78, .84], [.8, .12, .58, .84], [1.6, .35, .62, .80], [2.4, .60, .52, .72], [3.1, .78, .43, .62], [3.7, .73, .44, .68], [4.3, .60, .48, .86], [4.9, .5, .46, 1], [5.9, .5, .46, 1]];
// The garden: drawing, place of the head in shares of the section, size, turned round or not, depth from 0, far, to 1, near.
const PLANTS = [
  ['feuille-b', .225, .60, .62, 0, .10], ['feuille-a', .775, .585, .66, 1, .12], ['feuille-a', .045, .40, .74, 0, .18], ['feuille-b', .955, .37, .78, 1, .20], ['feuille-c', .325, .80, .62, 0, .22], ['feuille-c', .69, .82, .60, 1, .24],
  ['anemone-2', .165, .64, .80, 0, .42], ['feuille-a', .865, .60, .90, 0, .44], ['feuille-a', .085, .66, .98, 1, .50], ['anemone-3', .80, .735, .88, 0, .52], ['feuille-b', .25, .86, .86, 1, .56], ['anemone-1', .945, .70, .98, 1, .58],
  ['feuille-a', .015, .90, 1.30, 0, .84], ['feuille-b', .905, .955, 1.18, 0, .86], ['feuille-a', 1.0, .86, 1.75, 1, 1], ['feuille-b', .13, 1.02, 1.55, 1, .96],
];
// Each drawing in the units of her film, where its stem starts, and the two parts of it that hold something: the head, then the stem.
const KINDS = { 'feuille-a': [317.1, 496.7, .4841, .3322, [.02, .01, .975, .34], [.465, .34, .54, 1]], 'feuille-b': [232.9, 453.8, .4315, .2689, [.045, .01, .96, .25], [.38, .25, .55, 1]], 'feuille-c': [190.8, 326.7, .6157, .2602, [.05, .02, .96, .27], [.60, .27, .70, 1]], 'anemone-1': [189.2, 462.5, .5419, .2184, [.06, .005, .95, .28], [.465, .28, .575, 1]], 'anemone-2': [195, 422.5, .5308, .2391, [.055, .01, .955, .29], [.468, .29, .645, 1]], 'anemone-3': [199.2, 504.6, .5347, .2041, [.06, .005, .952, .25], [.43, .25, .578, 1]] };

const PLANT_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 aUv;
uniform vec2 uWindow; uniform vec4 uRect, uPart; uniform float uSway, uMirror;
out vec2 vUv, vAt;
void main() { vec2 q = mix(uPart.xy, uPart.zw, aUv); vUv = vec2(uMirror > .5 ? 1. - q.x : q.x, q.y); vAt = uRect.xy + q * uRect.zw; vAt.x += uSway * uRect.z * (1. - q.y) * (1. - q.y); gl_Position = vec4(vAt.x / uWindow.x * 2. - 1., 1. - vAt.y / uWindow.y * 2., 0., 1.); }`;
const PLANT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv, vAt;
uniform sampler2D uPicture; uniform vec3 uGlow; uniform vec3 uNight; uniform float uBlur, uVeil, uShine;
out vec4 color;
void main() {
  vec4 c = uBlur > 0. ? (textureLod(uPicture, vUv, uBlur) + textureLod(uPicture, vUv + vec2(.012, .004), uBlur) + textureLod(uPicture, vUv - vec2(.004, .010), uBlur)) / 3. : texture(uPicture, vUv, -.4);
  if (uBlur > 0.) { vec2 e = min(vUv, 1. - vUv); c *= smoothstep(0., .20, e.x) * smoothstep(0., .14, e.y); }   // a blurred leaf has no straight edge
  vec2 d = (vAt - uGlow.xy) / uGlow.z; float g = max(0., 1. - dot(d, d) * .2); g *= g * g * g * g; color = vec4(min(c.rgb * (uNight + vec3(1.02, 1., .97) * g * uShine), vec3(c.a)), c.a) * uVeil;
}`;
// A colour is never brighter than it is opaque: Safari would lose it where nothing else is drawn, and show the edges of every plant.
const HALO_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv; uniform float uVeil; out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() { vec2 d = vUv * 2. - 1.; float g = max(0., 1. - dot(d, d)), a = g * g * uVeil * .30 + (hash(gl_FragCoord.xy) - .5) / 255.; a = max(a, 0.) * step(.001, g); color = vec4(vec3(.42, .61, .68) * a, a); }`;

const between = (keys, t) => {   // a smooth way through places that are not evenly spaced in time
  let i = 1; while (i < keys.length - 3 && t > keys[i + 1][0]) i++;
  const [a, b, c, d] = [keys[i - 1], keys[i], keys[i + 1], keys[i + 2]], h = c[0] - b[0], u = clamp((t - b[0]) / h);
  return [1, 2, 3].map(n => { const m0 = (c[n] - a[n]) / (c[0] - a[0]) * h, m1 = (d[n] - b[n]) / (d[0] - b[0]) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[n] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[n] + (u3 - u2) * m1; });
};

export class Flight {
  constructor(root) { this.root = root; this.mark = root.querySelector('.embleme'); this.time = 0; }

  // Everything is made ready before it is seen: the drawing programs, the plants, and one first image.
  prepare() { return this.ready ||= this.gather().catch(() => false); }
  async gather() {
    const canvas = this.canvas = Object.assign(document.createElement('canvas'), { className: 'vol-final' }), gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) return false;
    const card = gl.getExtension('WEBGL_debug_renderer_info'); if (/swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return false;
    canvas.addEventListener('webglcontextlost', () => this.finish(true));
    this.sign = new Sign(gl); this.plant = build(gl, PLANT_VERTEX, PLANT_FRAGMENT); this.glow = build(gl, PLANT_VERTEX, HALO_FRAGMENT); const programs = built(gl, [this.plant, this.glow]);
    this.square = gl.createVertexArray(); gl.bindVertexArray(this.square); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.measure(); this.pictures = {};
    await Promise.all(Object.keys(KINDS).map(async k => {
      const [, high] = KINDS[k], blob = await (await fetch(`/beatrice-thiers/jardin/${k}.webp`)).blob(), whole = await createImageBitmap(blob), need = Math.ceil(high * this.k * Math.max(...PLANTS.filter(p => p[0] === k && p[5] < .8).map(p => p[3])) * this.fine * 1.1), t = this.pictures[k] = gl.createTexture();
      let b = whole; if (need < whole.height * .8) { b = await createImageBitmap(whole, { resizeWidth: Math.round(whole.width * need / whole.height), resizeHeight: need, resizeQuality: 'high' }); whole.close(); }
      gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); b.close(); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    }));
    await programs; await this.sign.ready; this.draw(1, 0); return true;
  }

  // Measures are taken once, not at every image.
  measure() {
    const o = this.root.getBoundingClientRect(), m = this.mark.getBoundingClientRect(), w = this.w = o.width, h = this.h = o.height, k = m.width / 1812; if (!w) return;
    this.finest ??= 1; this.fine = Math.max(1, Math.min(devicePixelRatio || 1, 3, Math.sqrt(6e6 / (w * h))) * this.finest);
    this.emblem = [m.left - o.left - 46 * k, m.top - o.top - 80 * k, k]; this.size = Math.min(h * .46, w * .42) / REACH; this.k = Math.max(h * (w < h * 1.1 ? .62 : .86) / 907, w * .34 / 907);
    const W = Math.round(w * this.fine), H = Math.round(h * this.fine); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
  }

  async play() {
    if (this.flying || this.over) return; const mine = this.flying = {};
    if (!await this.prepare()) return this.finish(true); if (this.flying !== mine) return;   // left while it was made ready
    const { root, canvas } = this; this.measure(); this.time = 0; this.lead = null; this.draw(0, 0); root.prepend(canvas); let last = performance.now(), late = 0;
    this.sizes?.disconnect(); this.sizes = new ResizeObserver(() => { this.measure(); if (this.over) this.draw(END, 0); }); this.sizes.observe(root);
    const step = now => {
      if (!canvas.isConnected) return this.sizes.disconnect(); if (this.flying !== mine || this.over) return;
      const gap = now - last, dt = Math.min(gap, 50) / 1000; last = now; this.time += dt;   // a tab left and found again goes on where it was
      // Late several times: a little less fine, twice at most, never under one point for one point of the page.
      if (gap > 24 && gap < 300) { if (++late > 7 && this.finest > .6) { this.finest *= .78; late = 0; this.measure(); } } else late = Math.max(0, late - .25);
      this.draw(this.time, dt); if (this.time > SIGN) root.classList.add('signee');
      if (this.time < END) requestAnimationFrame(step); else this.finish();
    };
    requestAnimationFrame(step);
  }
  // The lines of the emblem are now those of the page. The garden stays as a still image behind them.
  finish(plain) { this.over = true; this.plain ||= plain; this.root.classList.add('signee', 'posee'); if (plain) this.canvas?.remove(); else this.draw(END, 0); }
  // It has gone out of the window: nothing is drawn any more, and the next time it starts from its first image.
  rest() { if (!this.flying || this.plain) return; this.flying = this.over = false; this.sizes?.disconnect(); this.canvas?.remove(); this.root.classList.remove('signee', 'posee'); }
  leave() { this.over = true; this.sizes?.disconnect(); this.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }

  // The fans at time t: slow, wide strokes, quicker down than up, open on the way down and closed on the way up. When it lands they
  // open one last time, whole, then close. Between the closed blades and the open ones lie those the fan has passed.
  fans(t) {
    const { w, h, emblem } = this, s = Math.min(t, LAND + .6), [x, y, k] = between(WAY, s), [ax, ay] = between(WAY, s - .09), [bx, by] = between(WAY, s + .09), vx = (bx - ax) / .18 * w / h, vy = (by - ay) / .18, calm = smooth(LAND - 1.0, LAND, t), u = clamp((t - LAND - REST) / OPEN), open = u * u * u * (u * (u * 6 - 15) + 10), shut = 1 - smooth(0, .8, u);
    const beat = late => { const p = (s - late) * 1.22 * 2 * Math.PI, q = p + .42 * Math.sin(p); return [mix(.32 + .78 * Math.sin(q), .10, calm) * (1 - open), mix(.66 - .34 * Math.cos(q + .5), 1, calm) * shut]; };
    const aim = clamp(Math.atan2(vx, -vy + .42), -1.2, 1.2) * (1 - calm), turn = attitude(aim, mix(.78, .12, calm) * (1 - open), clamp(vx * .6, -.5, .5) * (1 - calm)), heart = [emblem[0] + 952.5 * emblem[2], emblem[1] + 675 * emblem[2]], at = [mix(x * w, heart[0], open), mix(y * h - Math.sin(beat(.05)[0]) * 20 * this.size * (1 - calm), heart[1], open)];
    return { at, calm, poses: Array.from({ length: RIBS }, (_, n) => { const far = (RIBS - 1 - n) / (RIBS - 1); return [pose({ at, size: this.size * k, turn, open, emblem, beat: late => { const [lift, fan] = beat(late + far * .10); return [lift, fan * (1 - far)]; } }), n === RIBS - 1 ? 1 : mix(.42, .24, far) * (1 - smooth(.35, .95, u))]; }) };
  }

  draw(t, dt) {
    const { gl, w, h, fine } = this, { at, calm, poses } = this.fans(t); this.lead = mix(this.lead ?? at[0] / w, at[0] / w, dt ? 1 - Math.exp(-dt * 1.4) : 0);
    const glow = [at[0], at[1], h * mix(.38, .60, calm)], shine = mix(1, .52, smooth(LAND + REST, SIGN + 1.6, t)) * smooth(-.1, .6, t), pan = (this.over ? .5 : this.lead) - .5;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.halo(at, h * mix(.42, .66, calm), mix(1, .55, smooth(LAND + REST, SIGN + 1, t)) * smooth(-.1, .5, t)); this.plants(t, 0, .6, glow, shine, pan);
    if (!this.over) this.sign.draw(poses, { window: [w, h], pixels: fine, wide: .56, ink: LIGHT, paper: LIGHT, dark: [.30, .40, .45], solid: .055 * (1 - smooth(LAND + REST, LAND + REST + OPEN * .8, t)) });
    this.plants(t, .6, 2, glow, shine, pan);
  }
  halo([x, y], r, veil) { const { gl } = this, { p, at: u } = this.glow; gl.useProgram(p); gl.bindVertexArray(this.square); gl.uniform2f(u.uWindow, this.w, this.h); gl.uniform4f(u.uRect, x - r, y - r, 2 * r, 2 * r); gl.uniform4f(u.uPart, 0, 0, 1, 1); gl.uniform1f(u.uSway, 0); gl.uniform1f(u.uMirror, 0); gl.uniform1f(u.uVeil, veil); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // The plants of one depth range. They rise a little when the film starts and sway from their foot.
  plants(t, from, to, glow, shine, pan) {
    const { gl, w, h, k } = this, { p, at: u } = this.plant, tall = w < h * 1.1; gl.useProgram(p); gl.bindVertexArray(this.square); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uPicture, 0); gl.uniform2f(u.uWindow, w, h); gl.uniform3f(u.uGlow, ...glow);
    for (const [n, [kind, px, py, size, mirror, depth]] of PLANTS.entries()) {
      if (depth < from || depth >= to) continue;
      const [W, H, fu, fv, ...parts] = KINDS[kind], z = size * k, rise = 1 - smooth(-.2 + depth * .3, 1.5 + depth * .3, t), x = (tall ? .5 + (px - .5) * 1.12 : px) * w - pan * w * .10 * (.25 + depth), y = (tall ? .16 + py * .90 : py) * h + rise * h * .16 * (.5 + depth), foot = mirror ? 1 - fu : fu, night = depth > .8 ? .20 : mix(.15, .32, depth);
      gl.bindTexture(gl.TEXTURE_2D, this.pictures?.[kind] || null); gl.uniform4f(u.uRect, x - foot * W * z, y - fv * H * z, W * z, H * z); gl.uniform1f(u.uMirror, mirror); gl.uniform1f(u.uSway, .026 * Math.sin(t * .9 + n * 2.1) + .010 * Math.sin(t * 2.3 + n)); gl.uniform1f(u.uBlur, depth > .8 ? 3.1 + depth : 0); gl.uniform3f(u.uNight, night * .72, night * .98, night * 1.06); gl.uniform1f(u.uShine, shine * (depth > .8 ? .35 : mix(.55, 1, depth))); gl.uniform1f(u.uVeil, (1 - rise) * (depth > .8 ? .78 : 1));
      for (const [a, b, c, d] of depth > .8 ? [[0, 0, 1, 1]] : parts) { gl.uniform4f(u.uPart, mirror ? 1 - c : a, b, mirror ? 1 - a : c, d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    gl.bindVertexArray(null);
  }
}
