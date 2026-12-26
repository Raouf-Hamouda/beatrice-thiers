// A harpsichord made of plucked-string models, tuned in quarter-comma meantone at A 415.
// Every fold plays one bar of La Folia, the old ground bass for variations, broken into single notes.
const FIFTH = Math.pow(5, .25), PLACE = { Eb: -6, Bb: -5, F: -4, C: -3, G: -2, D: -1, A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5 };
const STEP = { C: -9, 'C#': -8, D: -7, Eb: -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, Bb: 1, B: 2 };
const D = 'D2 A2 D3 F3 A3 D4 F4 A4 D5', A = 'A2 E3 A3 C#4 E4 A4 C#5 E5', C = 'C2 G2 C3 E3 G3 C4 E4 G4 C5', F = 'F2 C3 F3 A3 C4 F4 A4 C5';
const FOLIA = [D, A, D, C, F, C, D, A, D, A, D, C, F, C, 'A2 D3 F3 A3 C#4 E4 A4', 'D2 A2 D3 F3 A3 D4 F4 D5'].map(b => b.split(' '));

export function frequency(note) {
  const [, name, octave] = note.match(/^([A-G][#b]?)(\d)$/), ratio = Math.pow(FIFTH, PLACE[name]);
  return 415 * ratio * Math.pow(2, Math.round(STEP[name] / 12 - Math.log2(ratio))) * Math.pow(2, octave - 4);
}

// Karplus-Strong loop started by the force a plectrum leaves on the bridge.
export function string(f, rate) {
  const low = Math.min(1, Math.max(0, Math.log2(1000 / f) / 4)), length = Math.floor(rate * (1.1 + 3.2 * low)), out = new Float32Array(length);
  const add = (freq, gain, delay) => {
    const damp = .16 + .12 * (1 - low), period = rate / freq - damp, n = Math.floor(period - .3), rest = period - n, all = (1 - rest) / (1 + rest);
    const line = new Float32Array(n), bite = .09 + .05 * low, keep = Math.pow(10, -3 / (freq * (1.6 + 5 * low)));
    for (let i = 0; i < n; i++) line[i] = i / n < bite ? .5 / bite : -.5 / (1 - bite);
    let x1 = 0, y1 = 0, last = 0, p = 0;
    for (let i = delay; i < length; i++) {
      const v = line[p], y = keep * ((1 - damp) * v + damp * last); last = v;
      const z = all * y + x1 - all * y1; x1 = y; y1 = z;
      line[p] = z; p = (p + 1) % n; out[i] += v * gain;
    }
  };
  add(f, 1, 0); add(f * 1.0012, .55, Math.floor(rate * .003)); add(f * 2.0006, .34, Math.floor(rate * .006));
  for (let i = 0; i < rate * .007; i++) out[i] += (Math.random() - .5) * .5 * (1 - i / (rate * .007));
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  const fade = Math.floor(rate * .08);
  for (let i = 0; i < length; i++) out[i] *= (.9 / peak) * Math.min(1, (length - i) / fade);
  return out;
}

export function createHarpsichord() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(), notes = new Map();
  const master = ctx.createGain(), tone = ctx.createBiquadFilter(), room = ctx.createConvolver(), wet = ctx.createGain();
  master.gain.value = .5; tone.type = 'highshelf'; tone.frequency.value = 5200; tone.gain.value = -7; wet.gain.value = .3;
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { y += .35 * ((Math.random() * 2 - 1) - y); d[i] = y * Math.exp(-i / ctx.sampleRate * 2.9); } }
  room.buffer = tail; master.connect(tone); tone.connect(ctx.destination); tone.connect(room); room.connect(wet); wet.connect(ctx.destination);
  let bar = 0, fold, lastTime = 0, previous;
  const play = (name, level) => {
    if (!notes.has(name)) { const s = string(frequency(name), ctx.sampleRate), b = ctx.createBuffer(1, s.length, ctx.sampleRate); b.copyToChannel(s, 0); notes.set(name, b); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = notes.get(name); g.gain.value = level; s.connect(g); g.connect(master); s.start();
  };
  return {
    ctx,
    // `scene` is the fold being turned (-1 for a small card), `x` the place of the tooth around the fan.
    pluck(scene, x) {
      const now = ctx.currentTime;
      if (scene >= 0 ? scene !== fold : now - lastTime > .5) { fold = scene; bar = scene >= 0 ? scene % FOLIA.length : (bar + 1) % FOLIA.length; previous = null; }
      if (now - lastTime < .045) return;
      const chord = FOLIA[bar], name = chord[Math.min(chord.length - 1, Math.floor(x * chord.length))];
      if (name === previous) return;
      previous = name; lastTime = now; play(name, .26 + Math.random() * .08);
    },
    chord() { FOLIA[0].forEach((n, i) => setTimeout(() => play(n, .3), i * 85)); },
  };
}
