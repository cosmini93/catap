// Toate sunetele sunt sintetizate; nu există fișiere audio.
let ac, out, music, noiseBuf, ambNode, timer, step = 0;
export const audio = { on: true };

export function initAudio() {
  if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); ac.resume().catch(() => {});
  out = ac.createGain(); out.gain.value = audio.on ? 0.8 : 0; const cp = ac.createDynamicsCompressor(); out.connect(cp); cp.connect(ac.destination);
  music = ac.createGain(); music.gain.value = 0.2; music.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  timer = setInterval(tick, 40); next = ac.currentTime + 0.1;
}
export function resumeAudio() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
export function setSound(v) { audio.on = v; if (out) out.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.03); }
export function suspend(v) { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); }

function env(v, a, d, t, dst = out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(dst); return g; }
function tone(type, f0, f1, v, a, d, t = ac.currentTime, dst) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); o.connect(env(v, a, d, t, dst)); o.start(t); o.stop(t + a + d + 0.05); return o; }
function noise(f, q, v, a, d, t = ac.currentTime, type = 'bandpass', dst) { const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(env(v, a, d, t, dst)); s.start(t, Math.random()); s.stop(t + a + d + 0.05); }

export const sfx = {
  coo(v = 0.3, p = 1) { if (!ac || v < 0.01) return; const t = ac.currentTime; for (const [dt, f, g, len] of [[0, 330, 370, 0.16], [0.21, 400, 340, 0.34], [0.62, 330, 300, 0.24]]) { const o = tone('triangle', f * p, g * p, v, 0.05, len, t + dt); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 27; lg.gain.value = 24; l.connect(lg); lg.connect(o.frequency); l.start(t + dt); l.stop(t + dt + len + 0.1); } },
  shot(v = 0.6, big) { if (!ac || v < 0.01) return; noise(big ? 900 : 1500, 0.6, v, 0.002, big ? 0.5 : 0.22); noise(300, 0.7, v * 0.8, 0.002, big ? 0.7 : 0.3, undefined, 'lowpass'); tone('square', 190, 45, v * 0.35, 0.002, 0.13); },
  boom() { if (!ac) return; noise(420, 0.4, 0.9, 0.005, 0.9, undefined, 'lowpass'); tone('sine', 110, 28, 0.8, 0.004, 0.6); },
  flap(v = 0.2) { if (!ac || v < 0.01) return; for (let i = 0; i < 4; i++) noise(620 + i * 60, 0.9, v, 0.02, 0.06, ac.currentTime + i * 0.085); },
  peck() { if (!ac) return; noise(2600, 3, 0.1, 0.002, 0.03); tone('sine', 900, 500, 0.06, 0.002, 0.03); },
  click() { if (!ac) return; noise(3200, 4, 0.22, 0.001, 0.025); },
  dry() { if (!ac) return; noise(2100, 5, 0.3, 0.001, 0.03); },
  reload() { if (!ac) return; for (let i = 0; i < 6; i++) noise(2600 + i * 120, 5, 0.2, 0.001, 0.03, ac.currentTime + 0.15 + i * 0.17); noise(1500, 2, 0.35, 0.001, 0.07, ac.currentTime + 1.3); },
  hurt() { if (!ac) return; tone('sawtooth', 420, 120, 0.3, 0.005, 0.25); noise(800, 0.7, 0.4, 0.002, 0.14); },
  hit() { if (!ac) return; const t = ac.currentTime; tone('triangle', 660, 660, 0.3, 0.005, 0.1, t); tone('triangle', 990, 990, 0.32, 0.005, 0.22, t + 0.09); },
  bad() { if (!ac) return; const t = ac.currentTime; tone('sawtooth', 220, 196, 0.22, 0.01, 0.22, t); tone('sawtooth', 165, 139, 0.24, 0.01, 0.42, t + 0.2); },
  alert() { if (!ac) return; const t = ac.currentTime; tone('square', 880, 880, 0.1, 0.004, 0.07, t); tone('square', 1175, 1175, 0.1, 0.004, 0.09, t + 0.1); },
  cue() { if (!ac) return; const t = ac.currentTime;[523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.18, 0.005, 0.13, t + i * 0.08)); },
  pick() { if (!ac) return; const t = ac.currentTime;[392, 587, 784, 1175].forEach((f, i) => tone('square', f, f, 0.08, 0.004, 0.09, t + i * 0.06)); },
  win() { if (!ac) return; const t = ac.currentTime;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.3, 0.01, i > 4 ? 0.7 : 0.16, t + i * 0.13)); },
  lose() { if (!ac) return; const t = ac.currentTime;[392, 370, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.28, 0.01, i > 2 ? 0.8 : 0.24, t + i * 0.24)); },
};

// Un mic trio de jazz „de spion”: contrabas, fușcător, câte o notă de vibrafon.
let next = 0; const BASS = [38, 41, 43, 44, 45, 43, 41, 37, 38, 45, 50, 48, 46, 45, 41, 40];
let tension = 0; export const setTension = v => { tension = v; };
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tick() {
  if (!ac || ac.state !== 'running') return;
  if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.12) {
    const beat = 60 / (104 + tension * 34), s = step % 32, on = !(s & 1);
    if (on) { const n = BASS[(s >> 1) % 16]; tone('triangle', hz(n), hz(n) * 0.995, 0.75, 0.01, 0.3, next, music); }
    if (s % 4 === 2) { noise(7500, 0.8, 0.2, 0.002, 0.07, next, 'highpass', music); }
    if (s % 4 === 3 || s % 4 === 0) noise(8200, 0.8, 0.09, 0.002, 0.04, next, 'highpass', music);
    if (Math.random() < 0.1 + tension * 0.12) { const n = [62, 65, 68, 69, 72, 74][(Math.random() * 6) | 0]; tone('sine', hz(n), hz(n), 0.2, 0.005, 0.7, next, music); tone('sine', hz(n) * 4, hz(n) * 4, 0.04, 0.003, 0.15, next, music); }
    next += on ? beat * 0.62 : beat * 0.38; step++;
  }
}
export function ambience(kind) {
  if (!ac) return; if (ambNode) { ambNode.stop(); ambNode = null; }
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = { parc: 520, gara: 260, acoperis: 380 }[kind] || 400; const g = ac.createGain(); g.gain.value = kind === 'gara' ? 0.07 : 0.035; s.connect(f); f.connect(g); g.connect(out); s.start(); ambNode = s;
}
