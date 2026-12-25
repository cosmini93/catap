// Toate sunetele sunt sintetizate; nu există fișiere audio.
let ac, out, music, amb, noiseBuf, ambNode, timer, step = 0, next = 0, place = '', ambT = 0;
export const audio = { on: true, music: true };

export function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); ac.resume().catch(() => {});
  out = ac.createGain(); out.gain.value = audio.on ? 0.8 : 0; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
  music = ac.createGain(); music.gain.value = audio.music ? 0.2 : 0; music.connect(out); amb = ac.createGain(); amb.gain.value = 1; amb.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(tick, 40); next = ac.currentTime + 0.1; if (place) { const k = place; place = ''; ambience(k); }
}
export function resumeAudio() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
export function setMusic(v) { audio.music = v; if (music) music.gain.setTargetAtTime(v ? 0.2 : 0, ac.currentTime, 0.05); }
export function setSound(v) { audio.on = v; if (out) out.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.03); }
export function suspend(v) { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); }

function env(v, a, d, t, dst = out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(dst); return g; }
function tone(type, f0, f1, v, a, d, t = ac.currentTime, dst) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(env(v, a, d, t, dst)); o.start(t); o.stop(t + a + d + 0.05); return o; }
function noise(f, q, v, a, d, t = ac.currentTime, type = 'bandpass', dst, f1) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + a + d); b.Q.value = q; s.connect(b); b.connect(env(v, a, d, t, dst)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }
// glas: un oscilator cu mai multe înălțimi, trecut printr-un filtru; pentru uliu, pisică și pescăruși
function voice(type, pts, v, t, { f = 1800, q = 1, vib = 0, rate = 30, dst } = {}) {
  const T = pts.at(-1)[0], o = ac.createOscillator(), b = ac.createBiquadFilter(); o.type = type; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; o.frequency.setValueAtTime(pts[0][1], t); for (const [x, h] of pts.slice(1)) o.frequency.linearRampToValueAtTime(h, t + x);
  if (vib) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = rate; g.gain.value = vib; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + T + 0.05); } o.connect(b); b.connect(env(v, T * 0.18, T * 0.8, t, dst)); o.start(t); o.stop(t + T + 0.05);
}

const S = f => (v, ...a) => { if (ac && !(v < 0.01)) f(v, ac.currentTime, ...a); };
export const sfx = {
  coo: S((v = 0.3, t, p = 1) => { for (const [dt, f, g, len] of [[0, 330, 370, 0.16], [0.21, 400, 340, 0.34], [0.62, 330, 300, 0.24]]) { const o = tone('triangle', f * p, g * p, v, 0.05, len, t + dt), l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 27; lg.gain.value = 24; l.connect(lg); lg.connect(o.frequency); l.start(t + dt); l.stop(t + dt + len + 0.1); } }),
  shot: S((v = 0.6, t, big) => { noise(big ? 900 : 1500, 0.6, v, 0.002, big ? 0.5 : 0.22); noise(300, 0.7, v * 0.8, 0.002, big ? 0.7 : 0.3, t, 'lowpass'); tone('square', 190, 45, v * 0.35, 0.002, 0.13); noise(700, 0.4, v * 0.16, 0.05, big ? 1.3 : 0.8, t + 0.05, 'lowpass'); }),
  boom: S((v, t) => { noise(420, 0.4, 0.9, 0.005, 0.9, t, 'lowpass'); tone('sine', 110, 28, 0.8, 0.004, 0.6); noise(1800, 0.5, 0.25, 0.01, 0.35); }),
  crack: S((v = 0.6, t) => { for (let i = 0; i < 3; i++) noise(2400 - i * 500, 0.7, v * (1 - i * 0.25), 0.001, 0.09, t + [0, 0.055, 0.14][i]); tone('square', 260, 60, v * 0.3, 0.002, 0.09); }),
  flap: S((v = 0.2, t) => { for (let i = 0; i < 4; i++) noise(620 + i * 60, 0.9, v, 0.02, 0.06, t + i * 0.085); }),
  peck: S((v, t) => { noise(2600, 3, 0.1, 0.002, 0.03); tone('sine', 900, 500, 0.06, 0.002, 0.03); }),
  click: S(() => { noise(3200, 4, 0.22, 0.001, 0.025); }), dry: S(() => { noise(2100, 5, 0.3, 0.001, 0.03); }),
  reload: S((v, t) => { for (let i = 0; i < 6; i++) noise(2600 + i * 120, 5, 0.2, 0.001, 0.03, t + 0.15 + i * 0.17); noise(1500, 2, 0.35, 0.001, 0.07, t + 1.3); }),
  hurt: S(() => { tone('sawtooth', 420, 120, 0.3, 0.005, 0.25); noise(800, 0.7, 0.4, 0.002, 0.14); }),
  hit: S((v, t) => { tone('triangle', 660, 660, 0.3, 0.005, 0.1, t); tone('triangle', 990, 990, 0.32, 0.005, 0.22, t + 0.09); }),
  bad: S((v, t) => { tone('sawtooth', 220, 196, 0.22, 0.01, 0.22, t); tone('sawtooth', 165, 139, 0.24, 0.01, 0.42, t + 0.2); }),
  alert: S((v, t) => { tone('square', 880, 880, 0.1, 0.004, 0.07, t); tone('square', 1175, 1175, 0.1, 0.004, 0.09, t + 0.1); }),
  cue: S((v, t) => { [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.18, 0.005, 0.13, t + i * 0.08)); }),
  pick: S((v, t) => { [392, 587, 784, 1175].forEach((f, i) => tone('square', f, f, 0.08, 0.004, 0.09, t + i * 0.06)); }),
  win: S((v, t) => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { tone('triangle', f, f, 0.3, 0.01, i > 4 ? 0.7 : 0.16, t + i * 0.13); if (i > 3) tone('triangle', f * 0.75, f * 0.75, 0.16, 0.01, 0.5, t + i * 0.13); }); }),
  lose: S((v, t) => { [392, 370, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.28, 0.01, i > 2 ? 0.8 : 0.24, t + i * 0.24)); }),
  star: S((v, t, i = 0) => { const f = [784, 988, 1319][i] || 1319; tone('triangle', f, f, 0.26, 0.004, 0.5, t); tone('sine', f * 2, f * 2, 0.12, 0.004, 0.7, t + 0.02); noise(6500, 1.5, 0.07, 0.004, 0.25, t); }),
  note: S((v = 0.1, t, good) => { tone('sine', good ? 880 : 620, good ? 1180 : 560, v, 0.004, 0.09, t); }),
  mark: S((v, t, k) => { noise(3000, 4, 0.2, 0.001, 0.02); tone('triangle', k === 1 ? 520 : k ? 780 : 400, k === 1 ? 500 : k ? 800 : 330, 0.16, 0.004, 0.09, t + 0.01); }),
  ping: S((v = 0.5, t) => { for (let i = 0; i < 2; i++) { tone('sine', 1250, 1190, v * (i ? 0.25 : 0.6), 0.004, 0.75, t + i * 0.24); tone('sine', 2500, 2380, v * 0.1, 0.004, 0.3, t + i * 0.24); } }),
  throw: S((v = 0.3, t) => { noise(500, 1.2, v, 0.05, 0.16, t, 'bandpass', undefined, 1700); }),
  hiss: S((v = 0.4, t) => { noise(3800, 0.5, v, 0.05, 1.5, t, 'highpass'); noise(500, 0.5, v * 0.7, 0.02, 0.5, t, 'lowpass'); }),
  tin: S((v = 0.3, t) => { for (const [f, d] of [[1130, 0], [1780, 0.01], [2570, 0.02], [1130, 0.12], [2110, 0.13]]) tone('square', f, f * 0.985, v * 0.22, 0.001, 0.16, t + d); noise(4200, 2, v * 0.6, 0.001, 0.07); }),
  scan: S((v = 0.4, t) => { tone('sawtooth', 240, 1900, v * 0.2, 0.02, 0.42, t); tone('sine', 1400, 1400, v * 0.5, 0.005, 0.1, t + 0.46); tone('sine', 1400, 1400, v * 0.5, 0.005, 0.16, t + 0.6); }),
  chirp: S((v = 0.3, t) => { for (let i = 0; i < 5; i++) { const f = 3300 + (i % 2) * 700 + Math.random() * 250; tone('sine', f, f * (i & 1 ? 0.72 : 1.25), v * 0.55, 0.006, 0.055, t + i * 0.1 + (i > 2 ? 0.09 : 0)); } }),
  paper: S((v, t) => { for (let i = 0; i < 4; i++) noise(2600 + i * 700, 0.8, 0.2, 0.01, 0.06, t + i * 0.05 + Math.random() * 0.02); tone('triangle', 587, 587, 0.16, 0.004, 0.1, t + 0.18); tone('triangle', 880, 880, 0.18, 0.004, 0.22, t + 0.28); }),
  hawk: S((v = 0.4, t) => { voice('sawtooth', [[0, 2500], [0.12, 3050], [0.75, 1950]], 0.5, t, { f: 2700, q: 1.4, vib: 130, rate: 38 }); voice('sawtooth', [[0, 2300], [0.1, 2800], [0.5, 1800]], 0.22, t + 0.95, { f: 2500, q: 1.4, vib: 120, rate: 36 }); noise(500, 0.6, 0.22, 0.7, 1.4, t + 0.5, 'bandpass', undefined, 260); }),
  meow: S((v = 0.6, t) => { voice('sawtooth', [[0, 480], [0.13, 800], [0.32, 710], [0.6, 430]], v * 0.6, t, { f: 1250, q: 1.6, vib: 9, rate: 7 }); }),
  heart: S((v = 0.3, t) => { tone('sine', 72, 44, v, 0.008, 0.13, t); tone('sine', 62, 40, v * 0.7, 0.008, 0.14, t + 0.17); }),
  slow: S((v, t) => { tone('sine', 190, 42, 0.5, 0.02, 0.9, t); noise(900, 0.5, 0.3, 0.02, 0.8, t, 'lowpass', undefined, 120); }),
};

// Un mic combo de jazz „de spion”: contrabas, fușcător, vibrafon și o trompetă cu surdină care știe o singură melodie.
const BASS = [[38, 41, 43, 44, 45, 43, 41, 37, 38, 45, 50, 48, 46, 45, 41, 40], [43, 46, 50, 46, 43, 41, 40, 39, 38, 41, 45, 41, 45, 46, 45, 37]], TUNE = [[0, 74, 0.5], [3, 77, 0.3], [4, 76, 0.3], [6, 73, 0.9], [12, 74, 0.4], [14, 69, 1], [20, 70, 0.3], [22, 72, 0.3], [24, 70, 0.3], [26, 69, 1.2]];
let tension = 0, mood = 0; export const setTension = v => { tension = v; }; export const setMood = v => { mood = v; }; // 1 = meniu
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tick() {
  if (!ac || ac.state !== 'running') return; const now = ac.currentTime; if (next < now - 0.5) next = now + 0.05;
  while (next < now + 0.12) {
    const beat = 60 / (104 + tension * 34), s = step % 32, bar = (step >> 5) % 8, on = !(s & 1), part = bar > 3 && bar < 6 ? 1 : 0;
    if (on) { const n = BASS[part][(s >> 1) % 16]; tone('triangle', hz(n), hz(n) * 0.995, 0.75, 0.01, 0.3, next, music); if (s % 8 === 0) noise(1800, 2, 0.05, 0.001, 0.03, next, 'bandpass', music); }
    if (s % 4 === 2) noise(7500, 0.8, 0.2, 0.002, 0.07, next, 'highpass', music); if (s % 4 === 3 || s % 4 === 0) noise(8200, 0.8, 0.09, 0.002, 0.04, next, 'highpass', music); if (s % 16 === 12) noise(1500, 0.6, 0.13, 0.002, 0.13, next, 'bandpass', music);
    if (bar % 4 === (mood ? 1 : 2) || mood && bar % 4 === 3) for (const [k, n, d] of TUNE) if (k === s) voice('sawtooth', [[0, hz(n) * 0.97], [0.05, hz(n)], [d * beat * 1.6 + 0.08, hz(n) * 0.995]], 0.5, next, { f: 1500, q: 2.2, vib: 5, rate: 5.5, dst: music });
    if (Math.random() < 0.1 + tension * 0.12) { const n = [62, 65, 68, 69, 72, 74][(Math.random() * 6) | 0]; tone('sine', hz(n), hz(n), 0.2, 0.005, 0.7, next, music); tone('sine', hz(n) * 4, hz(n) * 4, 0.04, 0.003, 0.15, next, music); }
    next += on ? beat * 0.62 : beat * 0.38; step++;
  }
  if (now > ambT) { ambT = now + 2.5 + Math.random() * 6; AMB[place]?.[2]?.(now, Math.random()); }
}
// fundalul fiecărei hărți: [filtru, putere, sunete rare]
const AMB = {
  parc: [520, 0.035, (t, r) => { const f = 2600 + r * 1500; for (let i = 0; i < 2 + r * 4; i++) tone('sine', f * (1 + (i % 3) * 0.12), f * 0.9, 0.02, 0.01, 0.07, t + i * 0.13, amb); }],
  piata: [700, 0.045, (t, r) => { if (r < 0.25) for (let i = 0; i < 3; i++) for (const k of [1, 2.76, 5.4]) tone('sine', 392 * k, 392 * k, 0.05 / k, 0.005, 2.2 / k, t + i * 1.1, amb); else for (let i = 0; i < 5; i++) voice('sawtooth', [[0, 130 + r * 80 + i * 9], [0.13, 150 + Math.random() * 60]], 0.02, t + i * 0.17, { f: 700, q: 2, dst: amb }); }],
  gara: [260, 0.07, (t, r) => { if (r < 0.3) { for (const f of [311, 370, 466]) tone('sawtooth', f, f * 0.99, 0.02, 0.1, 1.3, t, amb); } else if (r < 0.6) [659, 523, 587, 392].forEach((f, i) => tone('triangle', f, f, 0.035, 0.01, 0.6, t + i * 0.36, amb)); else for (let i = 0; i < 6; i++) noise(190, 1.5, 0.09, 0.004, 0.07, t + i * 0.32 + (i & 1) * 0.1, 'bandpass', amb); }],
  acoperis: [380, 0.045, (t, r) => { noise(300, 1.2, 0.09, 1.2, 1.8, t, 'bandpass', amb, 620); if (r < 0.3) { tone('square', 370, 370, 0.012, 0.02, 0.25, t, amb); tone('square', 440, 440, 0.012, 0.02, 0.3, t + 0.02, amb); } }],
  port: [900, 0.06, (t, r) => { noise(420, 0.7, 0.12, 1.1, 1.7, t, 'lowpass', amb); if (r < 0.25) { tone('sawtooth', 87, 86, 0.06, 0.15, 2.4, t, amb); tone('sawtooth', 110, 109, 0.04, 0.15, 2.4, t, amb); } else if (r < 0.65) for (let i = 0; i < 3; i++) voice('sawtooth', [[0, 1150], [0.1, 1450], [0.36, 900]], 0.05, t + i * 0.42, { f: 1700, q: 1.2, vib: 40, rate: 24, dst: amb }); }],
  iarna: [300, 0.04, (t, r) => { if (r < 0.6) for (let i = 0; i < 8; i++) for (const f of [2350, 3140]) tone('sine', f, f, 0.012, 0.002, 0.16, t + i * 0.21, amb); else noise(520, 1.4, 0.07, 1.4, 2, t, 'bandpass', amb, 330); }],
};
export function ambience(kind) {
  if (place === kind && ambNode) return; place = kind; if (!ac) return; if (ambNode) { ambNode.stop(); ambNode = null; } const A = AMB[kind] || AMB.parc;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = A[0]; const g = ac.createGain(); g.gain.value = A[1]; s.connect(f); f.connect(g); g.connect(amb); s.start(); ambNode = s; ambT = ac.currentTime + 2;
}
