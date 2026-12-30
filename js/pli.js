// The press: one WebGL2 surface that draws the folded paper, the jewels and the plants.
// The wings are exact paper: every pleat keeps its size, only the angle between its two panels changes. Open, they
// lie flat and are the page. The same two wings, small, are the moth; thin and level, they are those of the emblem.

const FAN_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in float aCorner; // 0 to 5, the corners of the two panels
layout(location=1) in vec4 aTooth;   // start angle and half width when flat, start angle and half width on screen; widths carry the direction
layout(location=2) in vec4 aRise;    // how high the ridge stands (angle): previous pleat, this one, next one; then the wing it belongs to
layout(location=3) in vec2 aBeside;  // half width on screen of the previous and next pleat, 0 when there is none
uniform vec2 uSize, uCamera, uAnchor;
uniform vec3 uPlace;
uniform mat3 uPose[2];
uniform float uRadius, uDistance;
out vec2 vFlat;                      // the same point on the page once flat
out vec2 vWeight;                    // share of the valley and of the ridge
flat out vec3 vNormal, vAcross, vUp;
flat out vec4 vFold;                 // slope of this panel and of the facing one, their lengths per unit of radius
flat out vec4 vTurn;                 // sine and cosine of both slopes
out vec3 vGlow;                      // what the page sends back around here
uniform sampler2D uPage;
uniform vec4 uMap;
uniform float uBlank;
vec3 ray(float a, float e) { return vec3(cos(a) * cos(e), sin(a) * cos(e), sin(e)); }
void main() {
  int at = int(aCorner);
  bool second = at > 2;
  int corner = at % 3;      // 0 centre, 1 valley, 2 ridge
  float wide = aTooth.y, seen = aTooth.w;
  vec3 valley = ray(second ? aTooth.z + 2. * seen : aTooth.z, 0.), ridge = ray(aTooth.z + seen, aRise.y);
  mat3 pose = uPose[int(aRise.w)];
  vec3 p = uPlace + pose * ((corner == 0 ? vec3(0.) : corner == 1 ? valley : ridge) * uRadius);
  float flatAngle = corner == 1 ? aTooth.x + (second ? 2. * wide : 0.) : aTooth.x + wide;
  vFlat = uAnchor + (corner == 0 ? vec2(0.) : uRadius * vec2(cos(flatAngle), sin(flatAngle)));
  vWeight = vec2(corner == 1, corner == 2);
  vec3 n = cross(valley, ridge); n = normalize(n * (n.z < 0. ? -1. : 1.) + vec3(0., 0., 1e-9));
  float mid = aTooth.z + seen, way = (second ? -1. : 1.) * sign(wide);
  vNormal = pose * n; vAcross = pose * vec3(-sin(mid) * way, cos(mid) * way, 0.); vUp = pose * vec3(0., 0., 1.);
  float besideRise = second ? aRise.z : aRise.x, beside = second ? aBeside.y : aBeside.x;
  vFold = vec4(atan(sin(aRise.y), cos(aRise.y) * abs(seen)), beside > 0. ? atan(sin(besideRise), cos(besideRise) * beside) : 0., abs(wide), beside > 0. ? abs(wide) : 0.);
  vTurn = vec4(sin(vFold.x), cos(vFold.x), sin(vFold.y), cos(vFold.y));
  vec2 about = uAnchor + uRadius * (corner == 0 ? .35 : .8) * vec2(cos(aTooth.x + wide * (second ? 1.5 : .5)), sin(aTooth.x + wide * (second ? 1.5 : .5))); vGlow = uBlank > .5 ? vec3(1.) : textureLod(uPage, (about - uMap.xy) / uMap.zw, 5.).rgb; vGlow *= vGlow;
  float w = 1. - p.z / uDistance;
  vec2 q = uCamera * w + (p.xy - uCamera);
  gl_Position = vec4(q.x / uSize.x * 2. - w, w - q.y / uSize.y * 2., -p.z / uDistance * .5 * w, w);
}`;

const FAN_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vFlat;
in vec2 vWeight;
in vec3 vGlow;
flat in vec3 vNormal, vAcross, vUp;
flat in vec4 vFold, vTurn;
uniform sampler2D uPage;
uniform vec4 uMap;                   // the picture on the page
uniform float uBlank, uRadius, uPixel, uVeil;
uniform vec3 uLight, uTint, uMetal, uLamp, uHalf;
out vec4 color;
vec3 metal(vec3 c) { return c / max(1., max(c.r, max(c.g, c.b))); }   // too bright: paler, never another colour
void main() {
  float alpha = 1.;
  float sum = max(vWeight.x + vWeight.y, 1e-5), s = vWeight.y / sum, r = sum * uRadius;
  float reach = vFold.z * r, wide = reach * uPixel, steep = vTurn.x;
  // The edges of the wings are softened here, over one pixel: their rim, and the sides that touch no other pleat.
  alpha *= clamp((1. - sum) / max(fwidth(sum), 1e-5), 0., 1.);
  if (vFold.w == 0. && steep > .02) alpha *= clamp(s / max(fwidth(s), 1e-5), 0., 1.);
  // The picture is read sharp when the panel is large, softer when it is only a thread.
  vec2 dx = dFdx(vFlat), dy = dFdy(vFlat);
  float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy))) + log2(uPixel) - .35);
  vec3 lin = uBlank > .5 ? vec3(1.) : textureLod(uPage, (vFlat - uMap.xy) / uMap.zw, lod).rgb;
  lin *= lin;
  {
    float wall = vFold.w * r;
    // Cross-section of the groove: the valley at the origin, this panel on the right, the facing one on the left.
    vec2 n = vec2(-vTurn.x, vTurn.y), down = vec2(-vTurn.y, -vTurn.x);
    vec2 e = wall * vec2(-vTurn.w, vTurn.z) + down * s * reach;
    float le = length(e); e = le > 1e-3 ? e / le : down;
    float rise = dot(e, n), sky = rise > 0. ? .5 + .5 * dot(e, down) : 1.;
    vec2 l = vec2(dot(uLight, vAcross), dot(uLight, vUp));
    float lit = 1.; if (l.x < 0. && rise > 0.) lit = smoothstep(-.28, .28, atan(l.y, -l.x) - atan(e.y, -e.x));
    float relief = smoothstep(1., 9., wide), folded = smoothstep(0., .30, steep) * relief;
    // Paper is never quite plane: each panel hollows a little between its creases.
    vec3 normal = normalize(vNormal + vAcross * ((s - .5) * .55 * folded));
    float facing = max(dot(normal, uLight), 0.) / uLight.z;
    float light = 1. + ((.46 * sky * sky + .54 * facing * lit) * mix(1., .93, folded) - 1.) * relief;
    vec3 own = lin, glow = vGlow;
    lin = own * mix(uTint, vec3(1.), min(light, 1.)) * min(max(light, 1.), 1.32);
    // Light sent back by the facing panel, and light that comes through the paper on the shaded side.
    lin += own * glow * (1. - sky) * .62 * relief + own * mix(glow, vec3(1., .95, .88), .35) * (1. - min(facing * lit, 1.)) * steep * .16 * relief;
    float sheen = max(dot(normal, uHalf), 0.); sheen *= sheen; sheen *= sheen; sheen *= sheen; sheen *= sheen; sheen *= sheen;
    lin += sheen * folded * lit * .11 * mix(vec3(1.), own, .5);
    // Gilded creases. The light of a lamp above the page runs along each thread like it does along a wire: every rib
    // carries its own bright spot, and the spots travel as the wings open.
    float seen = reach * vTurn.y * uPixel, ridge = (1. - s) * seen, valley = s * wide, rim = (uRadius - r) * uPixel, groove = 1. - (1. - smoothstep(0., 3.4, valley)) * folded * .34;
    // Only the pixels beside a crease or the edge of the sheet carry gold: the others are done here.
    if (ridge > 1.25 + .35 * uPixel && seen > 2.4 && rim > 1.1 + .4 * uPixel) lin *= groove;
    else {
      vec3 along = normalize(cross(vNormal, vAcross)), lamp = normalize(vec3(uLamp.xy - vFlat, uLamp.z) + vec3(0., 0., uLamp.z));
      float glint = pow(max(1. - pow(dot(along, lamp), 2.), 0.), 26.);
      float thread = (1. - smoothstep(.45, 1.25 + .35 * uPixel, ridge)) * folded * smoothstep(14., 90., r) * smoothstep(.8, 3., seen);
      vec3 flash = mix(uMetal / max(uMetal.r, uMetal.b), vec3(1.), .36) * glint * 1.1, gold = metal(uMetal * (.20 + .46 * lit) + flash);
      lin = mix(lin, gold, thread * .92) * groove;
      // Pleats packed edge to edge show nothing but their gilded ridges: they read as a leaf of metal, until they lie flat.
      lin = mix(lin, metal(uMetal * .48 + flash * .8), (1. - smoothstep(.55, 2.4, seen)) * smoothstep(0., .30, steep));
      // The cut edge of the sheet.
      lin = mix(lin, gold, (1. - smoothstep(.4, 1.1 + .4 * uPixel, rim)) * folded * .8);
    }
  }
  color = vec4(sqrt(clamp(lin, 0., 1.)), 1.) * alpha * uVeil;
}`;

const QUAD_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in float aCorner;
uniform vec2 uSize;
uniform vec4 uRect;
out vec2 vAt, vUv;
void main() { int i = int(aCorner); vUv = vec2(i & 1, i >> 1); vAt = uRect.xy + vUv * uRect.zw; gl_Position = vec4(vAt.x / uSize.x * 2. - 1., 1. - vAt.y / uSize.y * 2., 0., 1.); }`;

// The page below, as it is.
const PAGE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform sampler2D uPage;
uniform vec4 uMap;
uniform float uBlank, uVeil;
out vec4 color;
void main() { color = vec4(uBlank > .5 ? vec3(1.) : texture(uPage, (vAt - uMap.xy) / uMap.zw).rgb, 1.) * uVeil; }`;

// The shadow that the open wings throw on it: laid over the page, only as far as it reaches.
const SHADE_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt;
uniform float uWindow, uReach, uStart, uHeight, uShade, uGap;
uniform vec2 uPivot, uSpread;
uniform vec3 uLight, uTint;
out vec4 color;
float under(vec2 p, float soft) {
  vec2 d = p - uPivot;
  float r = length(d), a = atan(d.y, d.x) - uStart;
  a = atan(sin(a), cos(a));
  float edge = r * sin(clamp((a >= 0. ? uSpread.x : uSpread.y) + uGap - abs(a), -1.57, 1.57)), top = r * sin(clamp(abs(a) - uGap, -1.57, 1.57));
  return smoothstep(-soft, soft, edge) * (uGap > .001 ? smoothstep(-soft, soft, top) : 1.) * smoothstep(-soft, soft, uReach - r);
}
void main() {
  float r = length(vAt - uPivot), high = 4. + uHeight * min(r, uReach); vec2 lean = uLight.xy / uLight.z;
  float shade = uShade * (.42 * under(vAt + lean * high * .9, 5. + high * .75) + .24 * under(vAt + lean * 5., 7.));
  color = uWindow > .5 ? vec4(uTint * .10, 1.) * shade * 1.15 : vec4(sqrt(mix(vec3(1.), uTint, shade)), 1.);
}`;

// Where the open wings will lie: their place is marked with plain paper, so that the card skips all that they hide.
const MASK_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in float aCorner;
layout(location=1) in vec4 aTooth;
layout(location=2) in vec4 aRise;
uniform vec2 uSize, uCamera; uniform vec3 uPlace; uniform float uRadius, uDistance;
vec3 ray(float a, float e) { return vec3(cos(a) * cos(e), sin(a) * cos(e), sin(e)); }
void main() {
  int at = int(aCorner), corner = at % 3; float seen = aTooth.w;
  vec3 p = uPlace + (corner == 0 ? vec3(0.) : corner == 1 ? ray(at > 2 ? aTooth.z + 2. * seen : aTooth.z, 0.) : ray(aTooth.z + seen, aRise.y)) * uRadius;
  float w = 1. - p.z / uDistance; vec2 q = uCamera * w + (p.xy - uCamera); gl_Position = vec4(q.x / uSize.x * 2. - w, w - q.y / uSize.y * 2., -p.z / uDistance * .5 * w, w);
}`;
const MASK_FRAGMENT = `#version 300 es
precision lowp float;
out vec4 color;
void main() { color = vec4(.945, .945, .95, 1.); }`;
// A pleat that has come to lie flat is the page itself.
const FLAT_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vFlat, vWeight;
uniform sampler2D uPage;
uniform vec4 uMap;
uniform float uBlank, uVeil;
out vec4 color;
void main() { float sum = vWeight.x + vWeight.y; color = vec4(uBlank > .5 ? vec3(1.) : textureLod(uPage, (vFlat - uMap.xy) / uMap.zw, 0.).rgb, 1.) * clamp((1. - sum) / max(fwidth(sum), 1e-5), 0., 1.) * uVeil; }`;

const LAYER_VERTEX = `#version 300 es
precision highp float;
layout(location=0) in float aCorner;
uniform vec2 uSize;
uniform vec4 uRect, uPart;           // the whole picture on the page, and the part of it that is drawn
out vec2 vAt, vUv;
void main() { int i = int(aCorner); vUv = mix(uPart.xy, uPart.zw, vec2(i & 1, i >> 1)); vAt = uRect.xy + vUv * uRect.zw; gl_Position = vec4(vAt.x / uSize.x * 2. - 1., 1. - vAt.y / uSize.y * 2., 0., 1.); }`;

// A cut-out picture: a jewel, a plant, or the shadow of either on the paper.
const LAYER_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vAt, vUv;
uniform sampler2D uPicture, uMask;
uniform vec4 uHole;                  // where the mask lies on the page
uniform float uBlur, uVeil, uShade, uShadow, uFire, uSway, uMirror, uMasked, uPlain, uLod;
uniform vec3 uTint;
uniform vec2 uGlance;
uniform vec4 uGlow;                  // a light that flies over the page: its place, how far it reaches, its strength
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
void main() {
  vec2 uv = vUv;
  if (uMirror > .5) uv.x = 1. - uv.x;
  uv.x += uSway * (1. - uv.y) * (1. - uv.y);    // a plant bends from its foot
  float mask = 1.;
  if (uMasked > .5) { vec2 m = (vAt - uHole.xy) / uHole.zw, o = abs(m - .5); mask = max(o.x, o.y) < .5 ? smoothstep(.2, .8, texture(uMask, m).r) : 0.; }
  float near = 0.; if (uGlow.w > 0.) { vec2 d = (vAt - uGlow.xy) / uGlow.z; near = max(0., 1. - dot(d, d) * .2); near *= near * near * near * near; }
  if (uPlain > .5) { color = vec4(uTint + (near > .004 ? max(vec3(.075, .112, .126) * near * uGlow.w + (hash(gl_FragCoord.xy) - .5) / 255., 0.) : vec3(0.)), 1.) * mask * uVeil; return; }
  vec2 o = abs(uv - .5);
  if (max(o.x, o.y) > .5) { color = vec4(0.); return; }
  if (uShadow > 0.) { float a = textureLod(uPicture, uv, uBlur).a * uShadow * mask; color = vec4(uTint * a, a); return; }
  vec4 c = textureLod(uPicture, uv, max(uLod, uBlur));
  if (c.a < .003) { color = vec4(0.); return; }
  // The stones answer the light: small coloured flashes on their brightest facets, which move with the hand.
  if (uFire > 0. && uMasked < .5) {
    float gem = texture(uMask, uv).r * uFire;
    if (gem > .01) {
      float lit = smoothstep(.06, .30, dot(c.rgb - textureLod(uPicture, uv, 5.5).rgb, vec3(.333)));
      vec2 g = uv * 26., w = vec2(soft(g), soft(g + 37.7));
      float turn = dot(uGlance, (w - .5) * 8.) + w.x * 6.3 + w.y * 3.1;
      vec3 flash = max(vec3(0.), cos(vec3(turn - .12, turn, turn + .12))); c.rgb += flash * flash * flash * lit * gem * .5 * c.a;
    }
  }
  c.rgb *= mix(uTint, vec3(1.), uShade); 
  // Under the light a leaf grows brighter and a white petal keeps its drawing; away from it the night is a little deeper.
  if (uGlow.w > 0.) { float more = .85 * near * uGlow.w; c.rgb *= 1. - .13 * (1. - near) * uGlow.w; c.rgb = c.rgb * (1. + more) / (1. + more * c.rgb / max(c.a, .004)); }
  color = c * uVeil * mask;
}`;

export function build(gl, vertex, fragment) {
  const p = gl.createProgram(); let at;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s); }
  gl.linkProgram(p);
  return { p, get at() {
    if (at) return at;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n') || gl.getProgramInfoLog(p));
    at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); at[n] = gl.getUniformLocation(p, n); }
    return at;
  } };
}
// Building a program can take a tenth of a second or more on some machines, above all on Windows. The browser does it on the side;
// this says when it is done, without making the page wait for it.
export async function built(gl, programs) {
  const side = gl.getExtension('KHR_parallel_shader_compile'); if (!side) return;
  for (const { p } of programs) for (let n = 0; n < 250 && !gl.isContextLost() && !gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR); n++) await new Promise(r => setTimeout(r, 12));
}

// Uneven widths, like pleats made by hand.
const RHYTHM = [15.83, 4.85, 8.13, 10.05, 15.79], MEAN = RHYTHM.reduce((a, b) => a + b) / 5;
// Linear colours of the metals that gild the creases.
export const GOLD = [.80, .54, .17], WHITE_GOLD = [.62, .66, .72], ROSE_GOLD = [.80, .43, .28];
const FLAT_POSE = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const hourLight = () => { const h = new Date().getHours() + new Date().getMinutes() / 60; return [-.62 * Math.cos(Math.PI * clamp((h - 7) / 14)) || -.3, -.5, .66]; };

// Wings for a w by h page: their centre, the direction they open from, the pleats of each and the radius that covers the page.
export function fanFor(w, h, pivot, { count = Math.min(w, h) < 560 ? 24 : 32, start = -Math.PI / 2, uneven = .35 } = {}) {
  const far = Math.max(...[[0, 0], [w, 0], [w, h], [0, h]].map(([x, y]) => Math.hypot(x - pivot[0], y - pivot[1]))), widths = [];
  for (let i = 0, sum = 0; i < count; i++) { widths.push(1 + uneven * (RHYTHM[i % 5] / MEAN - 1)); sum += widths[i]; if (i === count - 1) widths.forEach((v, j) => { widths[j] = v / sum * Math.PI / 2; }); }
  return { pivot, start, widths, radius: far / Math.cos(Math.max(...widths)) * 1.04 };
}

// Radius at time t: the wings grow out of the moth, then their edge leaves the page. They follow the hand evenly, from its first movement.
export const reachAt = (f, t) => f.radius * (.5 - .5 * Math.cos(Math.PI * clamp(t / .86)));

// State of the two wings at time t, 1 being flat. They are born a quarter open. The pleats nearest the start lie down
// first, the others follow; the second wing is a breath behind the first.
export function unfold(f, t, { follow = .62, late = .07, born = .3 } = {}) {
  const n = f.widths.length, out = [], open = t + born * Math.pow(1 - t, 3);
  for (const side of [1, -1]) {
    const own = clamp(side > 0 ? open * (1 + late) : open * (1 + late) - late), list = [];
    let angle = 0;
    for (let i = 0; i < n; i++) {
      const x = clamp(own * (1 + follow) - follow * i / (n - 1)), g = x * x * (3 - 2 * x), slope = Math.PI / 2 * (1 - g) * .985, d = f.widths[i];
      const rise = Math.asin(Math.sin(d) * Math.sin(slope)), seen = Math.acos(Math.min(1, Math.cos(d) / Math.cos(rise)));
      list.push({ d, rise, seen: g > .9995 ? d : seen, up: g > .9995 ? 0 : rise, angle }); angle += 2 * list[i].seen;
    }
    out.push({ side, list, spread: angle });
  }
  return out;
}

// The point of the flat page that shows at x, y while the wings are open; nothing beside them.
export function flatten(f, state, reach, x, y) {
  const dx = x - f.pivot[0], dy = y - f.pivot[1], r = Math.hypot(dx, dy), turn = Math.atan2(dy, dx) - f.start;
  if (r > reach) return null;
  for (const { side, list, spread } of state) {
    const a = side * turn - 2 * Math.PI * Math.floor(side * turn / (2 * Math.PI));
    if (a > spread) continue;
    let flat = 0;
    for (const k of list) { if (a <= k.angle + 2 * k.seen) { flat += (a - k.angle) * k.d / k.seen; break; } flat += 2 * k.d; }
    return [f.pivot[0] + r * Math.cos(f.start + side * flat), f.pivot[1] + r * Math.sin(f.start + side * flat)];
  }
  return null;
}

const WHOLE = [[0, 0, 1, 1]];
export function createPress(canvas) {
  const press = { lost: false, canvas, fine: 1, scale: '' };
  // Phones sometimes take the graphics surface back: the page then falls back to its plain layout.
  canvas.addEventListener('webglcontextlost', () => { press.lost = true; document.documentElement.classList.remove('plis'); });
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  // Without a graphics card the processor does this work: the page is told, so that it asks for less while things move.
  const card = gl.getExtension('WEBGL_debug_renderer_info'); press.soft = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(gl.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const fanP = build(gl, FAN_VERTEX, FAN_FRAGMENT), pageP = build(gl, QUAD_VERTEX, PAGE_FRAGMENT), shadeP = build(gl, QUAD_VERTEX, SHADE_FRAGMENT), maskP = build(gl, MASK_VERTEX, MASK_FRAGMENT), flatP = build(gl, FAN_VERTEX, FLAT_FRAGMENT), layerP = build(gl, LAYER_VERTEX, LAYER_FRAGMENT);
  press.ready = built(gl, [fanP, pageP, shadeP, maskP, flatP, layerP]);
  const buffer = gl.createBuffer(), teeth = gl.createVertexArray(), none = gl.createVertexArray(), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const corners = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 2, 3, 4, 5]), gl.STATIC_DRAW);
  for (const v of [none, teeth]) { gl.bindVertexArray(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0); }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([i, size, offset]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, 40, offset); gl.vertexAttribDivisor(i, 1); });
  const white = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  // The paper of the moth, a shade under the white of the page so that its wings are seen on it.
  press.sheet = { tex: gl.createTexture() };
  gl.bindTexture(gl.TEXTURE_2D, press.sheet.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([244, 244, 245, 255]));
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);
  let W = 1, H = 1, DPR = 1, port = [0, 0, 1, 1];

  function sampling(mips) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (aniso && mips) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  function texture(source, old, mips = true) {
    const t = old || { tex: gl.createTexture() }; t.w = source.videoWidth || source.width; t.h = source.videoHeight || source.height;
    gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
    if (!old) sampling(mips);
    return t;
  }
  // Keeps what has just been drawn, to lay it under the wings without drawing it again at every frame.
  function keep(old) {
    const t = old || { tex: gl.createTexture(), upside: true };
    gl.bindTexture(gl.TEXTURE_2D, t.tex); { const pw = Math.round(W * DPR), ph = Math.round(H * DPR); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, canvas.height - ph, pw, ph, 0); }
    if (!old) sampling(false);
    return t;
  }
  const bind = (unit, at, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t ? t.tex : white); gl.uniform1i(at, unit); };
  const unit = l => { const k = Math.hypot(...l); return l.map(v => v / k); };
  // A print may cover only a strip of the page: `box` says where; its white edge goes on beyond it.
  const mapOf = t => t?.box ? t.box : t?.upside ? [0, H, W, -H] : [0, 0, W, H];

  // The surface of the page keeps one size, `press.fine` pixels for one of the page: changing it in the middle of a movement
  // would cost an image. A quicker drawing uses only its corner, which is enlarged to the whole page.
  function begin(w, h, dpr, { clear = true } = {}) {
    W = w; H = h; DPR = Math.min(dpr, press.fine);
    const pw = Math.round(w * DPR), ph = Math.round(h * DPR), cw = Math.round(w * press.fine), ch = Math.round(h * press.fine), scale = pw === cw ? '' : `scale(${cw / pw}, ${ch / ph})`;
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (press.scale !== scale) canvas.style.transform = press.scale = scale;
    gl.viewport(...port = [0, canvas.height - ph, pw, ph]); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, canvas.height - ph, pw, ph);
    if (clear) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  }
  // Limits the next strokes to a part of the page.
  const only = (x, y, w, h) => gl.scissor(Math.floor(x * DPR), Math.floor(canvas.height - (y + h) * DPR), Math.ceil(w * DPR), Math.ceil(h * DPR));

  // The flat page: `page` a texture, null for blank paper, 'window' for what lies behind the canvas. The wings throw their shadow on it.
  // `veil` lets what is already drawn show through.
  function paper(o) {
    const { fold, state, page = null } = o, win = page === 'window', reach = o.reach || 0, place = o.place || fold?.pivot || [0, 0];
    gl.bindVertexArray(none);
    if (!win) { const u = pageP.at; gl.useProgram(pageP.p); gl.uniform2f(u.uSize, W, H); gl.uniform4f(u.uRect, 0, 0, W, H); gl.uniform4f(u.uMap, ...mapOf(page)); gl.uniform1f(u.uVeil, o.veil ?? 1); gl.uniform1f(u.uBlank, page ? 0 : 1); bind(0, u.uPage, page); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const shade = state ? (o.shade ?? 1) * clamp(reach / 90) : 0; if (shade <= 0) return;
    const u = shadeP.at, light = unit(o.light || [-.5, -.5, .7]), height = Math.sin(Math.max(...state.map(s => s.list.at(-1).up))), lean = Math.hypot(light[0], light[1]) / light[2], far = reach + (4 + height * reach) * (lean * .9 + .75) + lean * 5 + 12, l = Math.max(0, place[0] - far), t = Math.max(0, place[1] - far);
    gl.useProgram(shadeP.p); gl.uniform2f(u.uSize, W, H); gl.uniform4f(u.uRect, l, t, Math.min(W, place[0] + far) - l, Math.min(H, place[1] + far) - t); gl.uniform1f(u.uWindow, win ? 1 : 0); gl.uniform1f(u.uReach, reach); gl.uniform1f(u.uStart, fold.start); gl.uniform2f(u.uSpread, state[0].spread, state[1].spread);
    gl.uniform1f(u.uHeight, height); gl.uniform2f(u.uPivot, place[0], place[1]); gl.uniform1f(u.uShade, shade); gl.uniform1f(u.uGap, o.gap || 0); gl.uniform3f(u.uLight, ...light); gl.uniform3f(u.uTint, ...o.tint || [.3, .33, .4]);
    if (!win) gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  const buffers = (f, state, gap) => {
    const n = f.widths.length, data = new Float32Array(n * 20);
    state.forEach(({ side, list }, w) => {
      let flat = 0;
      list.forEach((k, i) => {
        const before = list[i - 1] || (gap ? null : state[1 - w]?.list[0]), after = list[i + 1];
        data.set([f.start + side * flat, side * k.d, f.start + side * (gap + k.angle), side * k.seen, before ? before.up : 0, k.up, after ? after.up : 0, w, before ? before.seen : 0, after ? after.seen : 0], (w * n + i) * 10);
        flat += 2 * k.d;
      });
    });
    return data;
  };

  // Of all the pleats, those that `keep` chooses. A pleat takes ten numbers.
  const some = (data, keep) => { const n = data.length / 20, out = []; for (let w = 0; w < 2; w++) for (let i = 0; i < n; i++) { const at = (w * n + i) * 10; if (keep(i, n, data[at + 5])) out.push(data.subarray(at, at + 10)); } const all = new Float32Array(out.length * 10); out.forEach((x, i) => all.set(x, i * 10)); return all; };

  // Marks where the wings will lie, a little inside their edges, which are soft. Until `shown` what is drawn is skipped there.
  function hide({ fold, state, gap = 0, reach, place }) {
    const u = maskP.at, data = some(buffers(fold, state, gap), (i, n) => i < n - 1 && (i || !gap)); if (!data.length || reach < 40) return;
    gl.useProgram(maskP.p); gl.bindVertexArray(teeth); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.uniform2f(u.uSize, W, H); gl.uniform2f(u.uCamera, W / 2, H / 2); gl.uniform1f(u.uDistance, 1700); gl.uniform3f(u.uPlace, place[0], place[1], 0); gl.uniform1f(u.uRadius, reach - 4);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, data.length / 10); gl.depthMask(false);
  }
  const shown = () => { gl.depthMask(true); gl.disable(gl.DEPTH_TEST); };

  // The wings, with `page` printed on them. `place` is where their centre stands, `pose` the turn of each wing in space.
  function fan(o) {
    const { fold, state, page = null, gap = 0 } = o, place = o.place || [...fold.pivot, 0], data = buffers(fold, state, gap), light = unit(o.light || [-.5, -.5, .7]), pose = new Float32Array([...o.pose ? o.pose[0] : FLAT_POSE, ...o.pose ? o.pose[1] : FLAT_POSE]);
    gl.bindVertexArray(teeth); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const [{ p, at: u }, list] of [[flatP, some(data, (i, n, up) => up === 0)], [fanP, some(data, (i, n, up) => up !== 0)]]) {
      if (!list.length) continue;
      gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list, gl.DYNAMIC_DRAW);
      gl.uniform2f(u.uSize, W, H); gl.uniform2f(u.uCamera, ...o.camera || [W / 2, H / 2]); gl.uniform1f(u.uDistance, o.distance || 1700);
      gl.uniform2f(u.uAnchor, ...fold.pivot); gl.uniform3f(u.uPlace, place[0], place[1], place[2] || 0); gl.uniformMatrix3fv(u.uPose, false, pose);
      gl.uniform1f(u.uRadius, o.reach ?? fold.radius); gl.uniform1f(u.uPixel, DPR); gl.uniform1f(u.uVeil, o.veil ?? 1); gl.uniform4f(u.uMap, ...mapOf(page)); gl.uniform1f(u.uBlank, page ? 0 : 1);
      if (p === fanP.p) { gl.uniform3f(u.uLight, ...light); gl.uniform3f(u.uHalf, ...unit([light[0], light[1], light[2] + 1])); gl.uniform3f(u.uTint, ...o.tint || [.3, .33, .4]); gl.uniform3f(u.uMetal, ...o.metal || GOLD); gl.uniform3f(u.uLamp, W * .42, H * .30, Math.max(W, H) * .30); }
      bind(0, u.uPage, page); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, list.length / 10);
    }
    gl.disable(gl.DEPTH_TEST);
  }

  // A square surface with smooth edges, `side` pixels wide, for a small subject that has a volume. `draw` fills it; the picture it
  // returns is laid on the page like any other.
  let small;
  function aside(side, draw, mips = true) {
    if (!small || small.side !== side) {
      if (small) { gl.deleteFramebuffer(small.many); gl.deleteFramebuffer(small.one); gl.deleteRenderbuffer(small.color); gl.deleteRenderbuffer(small.depth); gl.deleteTexture(small.tex); }
      const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); small = { side, w: side, h: side, many: gl.createFramebuffer(), one: gl.createFramebuffer(), color: gl.createRenderbuffer(), depth: gl.createRenderbuffer(), tex: gl.createTexture() };
      gl.bindRenderbuffer(gl.RENDERBUFFER, small.color); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, side, side); gl.bindRenderbuffer(gl.RENDERBUFFER, small.depth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT16, side, side);
      gl.bindFramebuffer(gl.FRAMEBUFFER, small.many); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, small.color); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, small.depth);
      gl.bindTexture(gl.TEXTURE_2D, small.tex); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(side)), gl.RGBA8, side, side); sampling(true); gl.bindFramebuffer(gl.FRAMEBUFFER, small.one); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small.tex, 0);
    }
    gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, small.many); gl.viewport(0, 0, side, side); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, small.many); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, small.one); gl.blitFramebuffer(0, 0, side, side, 0, 0, side, side, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, small.tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, mips ? 1000 : 0); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.viewport(...port); gl.enable(gl.SCISSOR_TEST); gl.disable(gl.DEPTH_TEST); return small;
  }

  // A cut-out at [x, y, width, height]. `shadow` draws its shadow, `hole` keeps it inside a mask, `fire` lights the stones that `mask` shows.
  function layer(t, rect, o = {}) {
    const u = layerP.at;
    gl.useProgram(layerP.p); gl.bindVertexArray(none);
    gl.uniform2f(u.uSize, W, H); gl.uniform4f(u.uRect, ...rect); gl.uniform4f(u.uHole, ...o.hole || [0, 0, 1, 1]); gl.uniform1f(u.uMasked, o.hole ? 1 : 0); gl.uniform1f(u.uPlain, t ? 0 : 1);
    gl.uniform1f(u.uBlur, o.blur || 0); gl.uniform1f(u.uVeil, o.veil ?? 1); gl.uniform1f(u.uShade, o.shade ?? 1); gl.uniform1f(u.uShadow, o.shadow || 0); gl.uniform1f(u.uFire, o.fire || 0);
    gl.uniform1f(u.uSway, o.sway || 0); gl.uniform1f(u.uMirror, o.mirror ? 1 : 0); gl.uniform3f(u.uTint, ...o.tint || [0, 0, 0]); gl.uniform2f(u.uGlance, ...o.glance || [0, 0]); gl.uniform4f(u.uGlow, ...o.glow || [0, 0, 1, 0]);
    gl.uniform1f(u.uLod, t?.w ? Math.max(0, Math.log2(t.w / Math.abs(rect[2]) / DPR) - .4) : 0);
    bind(0, u.uPicture, t); bind(1, u.uMask, o.mask); gl.activeTexture(gl.TEXTURE0);
    // `parts`: where the picture holds something, [left, top, right, bottom] in shares of it. A plant that bends needs a little room.
    for (const [a, b, c, d] of o.parts || WHOLE) { const room = o.parts ? Math.abs(o.sway || 0) * (1 - b) * (1 - b) + .006 : 0, l = o.mirror ? 1 - c : a, r = o.mirror ? 1 - a : c; gl.uniform4f(u.uPart, l - room, b, r + room, d); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  return Object.defineProperties(press, Object.getOwnPropertyDescriptors({ gl, texture, keep, begin, get density() { return DPR; }, get window() { return [W, H]; }, only, paper, hide, shown, fan, layer, aside, forget: t => t && gl.deleteTexture(t.tex) }));
}
