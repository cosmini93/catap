// Cele trei hărți: geometrie statică lipită într-o singură plasă + coliziuni simple (cutii și cilindri).
import * as T from '../vendor/three.module.min.js';
import { merge, paint, box } from './pigeons.js';
import { worldMaterial, skyMesh, foliage, grass, water, shafts, clock } from './look.js';

// materialul se deduce din culoare
const KIND = {};
for (const [k, l] of [[1, '#b9743c #d15b45 #7a5236 #6e4a31 #c58a4c #a87b3c #c79a4f #5a4238 #6b4f42 #a9694a #8a5a44 #c98d62'], [2, '#b2574a #a8584c #c96f5a #d99a72 #c9845f #8a4a44'], [3, '#d9d2c4 #cfc6b5 #e6cdb8 #f0dcc0 #a8604a #efe8da #8c4a3b'], [4, '#2c3b40 #26353a #1b6f69 #175e59 #17806f #3a4a55 #dfe3df #aeb8bd #8e9aa1 #4a4550 #2a2f38 #1c7f78 #9aa5a5'], [5, '#3f9a4d #4aa04e #3c8f48 #55ad50 #2f8848 #63b45a #7cbf5e #4f9a5c #6cb368 #3d8552'], [6, '#ffe9b0 #ffd98a #ffe3a0 #fff3c4 #ffe9bd #bfe8ea #f8dfa0'], [7, '#fff4e6 #2f9a93 #f3c35a #e0675a']]) for (const c of l.split(' ')) KIND[c] = k;

export const MAPS = [
  { id: 'parc', name: 'Parcul', note: 'Deschis, cu multă iarbă' },
  { id: 'gara', name: 'Gara', note: 'Coloane și bagaje' },
  { id: 'acoperis', name: 'Acoperișul', note: 'Colțuri și hornuri' },
];
export const HALF = 22;

const rnd = (a, b) => a + Math.random() * (b - a);
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); }
  return t;
}

export class World {
  constructor(id) {
    this.id = id; this.group = new T.Group(); this.cols = []; this.perches = []; this.parts = []; this.blobs = []; this.anim = [];
    this[id]();
    const m = new T.Mesh(merge(this.parts), worldMaterial());
    m.castShadow = m.receiveShadow = true; this.group.add(m); this.parts = null;
    this.contact(...this.gt); this.buildGrid(); if (this.blobs.length) this.group.add(foliage(this.blobs)); this.finish?.();
  }
  update(dt, t) { for (const f of this.anim) f(t, dt); }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }

  // ---- construcție ----
  geo(g, x, y, z, color, ry = 0) { if (ry) g.rotateY(ry); g.translate(x, y, z); g.userData.mat = KIND[color] || 0; this.parts.push(paint(g, color)); }
  box(x, z, w, d, y0, h, color, o = {}) {
    this.geo(Math.min(w, h, d) > 0.13 && !o.sharp ? box(w, h, d) : new T.BoxGeometry(w, h, d), x, y0 + h / 2, z, color);
    if (o.solid !== false) this.cols.push({ x, z, hx: w / 2, hz: d / 2, y0, y1: y0 + h });
    if (o.perch) this.perches.push({ x, z, y: y0 + h, hx: w / 2 - 0.4, hz: d / 2 - 0.4 });
  }
  cyl(x, z, r0, r1, y0, h, color, o = {}) {
    this.geo(new T.CylinderGeometry(r1, r0, h, o.n || 18), x, y0 + h / 2, z, color);
    if (o.solid !== false) this.cols.push({ x, z, r: Math.max(r0, r1), y0, y1: y0 + h });
    if (o.perch) this.perches.push({ x, z, y: y0 + h, hx: r1 * 0.5, hz: r1 * 0.5 });
  }
  ball(x, y, z, r, color, sy = 1, n = 0) { if (KIND[color] === 5) { this.blobs.push({ x, y, z, r, sy, color, n: n || Math.round(26 + r * r * 13) }); r *= 0.86; } const g = new T.IcosahedronGeometry(r, KIND[color] === 5 ? 2 : 3); g.scale(1, sy, 1); this.geo(g, x, y, z, color); if (KIND[color] === 5) { const c = g.attributes.color.array; for (let i = 0; i < c.length; i++) c[i] *= 0.55; } }
  ground(t, size, y = 0) {
    const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshStandardMaterial({ map: t, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; this.group.add(m); return m;
  }
  sign(t, w, h, x, y, z, ry, glow) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), glow ? new T.MeshBasicMaterial({ map: t }) : new T.MeshLambertMaterial({ map: t }));
    m.position.set(x, y, z); m.rotation.y = ry; this.group.add(m);
  }
  // umbre moi, coapte în textura podelei, sub tot ce atinge solul
  contact(size, tm) {
    const c = tm.image, g = c.getContext('2d'), k = c.width / size, o = 5000; g.save(); g.shadowColor = 'rgba(38,22,30,.62)'; g.shadowBlur = 0.75 * k; g.shadowOffsetX = o; g.fillStyle = '#000';
    for (const q of this.cols) { if (q.y0 > 0.9) continue; const x = (q.x + size / 2) * k - o, y = (q.z + size / 2) * k; g.beginPath(); if (q.r) g.arc(x, y, (q.r + 0.12) * k, 0, 7); else g.rect(x - (q.hx + 0.1) * k, y - (q.hz + 0.1) * k, (q.hx + 0.1) * 2 * k, (q.hz + 0.1) * 2 * k); g.fill(); }
    g.restore(); tm.needsUpdate = true;
  }
  sky(top, mid, low) {
    const l = this.light; this.skyo = { top, mid, low, sun: l.pos, sunColor: l.sun, clouds: this.id === 'gara' ? 0.35 : 0.9, cloudColor: { parc: '#ffffff', gara: '#fff2dd', acoperis: '#ffb9a0' }[this.id] }; this.group.add(skyMesh(this.skyo));
  }
  bench(x, z, rot, wood = '#b9743c') { // rot: 0 = pe axa x, 1 = pe axa z
    const w = 6, d = 1.9, B = (dx, dz, bw, bd, y, h, c, o) => rot ? this.box(x + dz, z + dx, bd, bw, y, h, c, o) : this.box(x + dx, z + dz, bw, bd, y, h, c, o);
    for (let i = 0; i < 3; i++) B(0, -0.6 + i * 0.62, w, 0.54, 1.5, 0.16, wood, { solid: false });
    for (let i = 0; i < 2; i++) B(0, -1.05, w, 0.14, 2.1 + i * 0.62, 0.5, wood, { solid: false });
    for (const s of [-1, 1]) { B(s * 2.4, 0, 0.22, 1.7, 0, 1.5, '#2c3b40'); B(s * 2.4, -1.02, 0.2, 0.16, 1.5, 1.8, '#2c3b40', { solid: false }); }
    const c = rot ? { x, z, hx: d / 2, hz: w / 2 } : { x, z, hx: w / 2, hz: d / 2 };
    this.cols.push({ ...c, y0: 1.5, y1: 1.66 }); this.perches.push({ ...c, hx: c.hx - 0.5, hz: c.hz - 0.5, y: 1.66 });
  }
  bin(x, z, c) { this.cyl(x, z, 0.75, 0.9, 0, 2.1, c); this.cyl(x, z, 0.98, 0.98, 2.1, 0.16, '#2a2f38', { perch: true }); }

  // ---- hărți ----
  parc() {
    this.light = { sky: '#cfefff', ground: '#7fa05a', sun: '#fff1cf', si: 2.7, hi: 1.75, pos: [16, 26, 10] };
    this.fog = ['#cdebe6', 38, 105]; this.sky('#3fa7d8', '#a9e0ea', '#e4f2d6'); this.amb = 'parc';
    const t = tex(2048, 2048, (g, W) => {
      g.fillStyle = '#7fb24c'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 22000; i++) { g.fillStyle = ['#8cc056', '#74a744', '#98c95f', '#6a9c3f'][i & 3]; g.fillRect(Math.random() * W, Math.random() * W, 2 + Math.random() * 3, 4 + Math.random() * 5); }
      const k = W / 60, c = W / 2;
      const path = () => { g.beginPath(); g.arc(c, c, 10.5 * k, 0, 7); g.rect(c - 2.6 * k, 0, 5.2 * k, W); g.rect(0, c - 2.6 * k, W, 5.2 * k); };
      g.save(); g.lineWidth = 0.7 * k; g.strokeStyle = '#c3ab86'; path(); g.stroke(); path(); g.fillStyle = '#e3cda6'; g.fill(); path(); g.clip();
      for (let r = 0; r < 44; r++) { const R = r * 0.62 * k, n = Math.max(6, Math.round(R / 18)); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r; g.fillStyle = ['#d8bf95', '#ecd9b6', '#cdb28a', '#e6d2ad'][(i * 7 + r) & 3]; g.beginPath(); g.arc(c + Math.cos(a) * R, c + Math.sin(a) * R, 8, 0, 7); g.fill(); } }
      g.restore();
    });
    this.gt = [60, t]; this.ground(t, 60);
    const far = this.ground(tex(8, 8, g => { g.fillStyle = '#6f9f42'; g.fillRect(0, 0, 8, 8); }), 400, -0.05); far.receiveShadow = false;
    // fântâna
    this.cyl(0, 0, 4.1, 4.1, 0, 0.95, '#d9d2c4', { n: 28 }); { const w = water(3.62, '#2fa6b8'); w.position.y = 0.86; this.group.add(w); }
    this.cyl(0, 0, 0.55, 0.4, 0.95, 1.7, '#cfc6b5'); this.cyl(0, 0, 0.6, 1.8, 2.5, 0.45, '#d9d2c4', { perch: true }); this.cyl(0, 0, 0.3, 0.18, 2.95, 1.1, '#cfc6b5'); this.ball(0, 4.3, 0, 0.36, '#d9d2c4');
    this.perches.push({ x: 3.85, z: 0, y: 0.95, hx: 0.05, hz: 1.2 }, { x: -3.85, z: 0, y: 0.95, hx: 0.05, hz: 1.2 });
    this.bench(-8, -8.6, 0); this.bench(9, 8.4, 0); this.bench(-11, 6, 1); this.bench(12, -7, 1, '#d15b45');
    this.bin(-4, -10.4, '#17806f'); this.bin(13.6, 7.4, '#17806f'); this.bin(-13, 11, '#d8473d');
    // copaci
    for (const [x, z, s] of [[-15, -14, 1.2], [16, -15, 1], [-16, 15, 1], [15.5, 16, 1.25], [4.5, -17, 0.9], [-5, 17.5, 0.95], [18, 1.8, 0.85]]) {
      this.cyl(x, z, 0.95 * s, 0.6 * s, 0, 6 * s, '#7a5236'); this.cyl(x, z, 1.5 * s, 0.8 * s, 0, 0.5, '#6e4a31', { solid: false, n: 9 });
      const g = ['#3f9a4d', '#55ad50', '#2f8848']; this.ball(x, 7.6 * s, z, 3.1 * s, g[0], 0.85); this.ball(x + 1.9 * s, 6.8 * s, z + 1, 2.1 * s, g[1], 0.85); this.ball(x - 1.8 * s, 7 * s, z - 1.1, 2.2 * s, g[2], 0.85); this.ball(x + 0.3, 9.4 * s, z + 0.4, 1.9 * s, g[1], 0.9);
    }
    // straturi cu flori
    for (const [x, z, w, d] of [[-8, 13.5, 6, 2.4], [8, -13.4, 6, 2.4], [-18.5, -3, 2.4, 6]]) {
      this.box(x, z, w, d, 0, 0.5, '#c98d62', { perch: true });
      for (let i = 0; i < 26; i++) { const fx = x + rnd(-w / 2 + 0.3, w / 2 - 0.3), fz = z + rnd(-d / 2 + 0.3, d / 2 - 0.3), h = rnd(0.35, 0.75); this.box(fx, fz, 0.05, 0.05, 0.5, h, '#3f9a4d', { solid: false }); this.geo(new T.IcosahedronGeometry(0.16, 0), fx, 0.55 + h, fz, ['#ff5f6d', '#ffd23f', '#ffffff', '#d86bd1'][i & 3]); }
    }
    // chioșc de covrigi
    this.box(8.5, 15.5, 5, 3, 0.7, 3, '#f7f1e3'); this.box(8.5, 13.95, 4.4, 0.12, 2.5, 0.12, '#c8372f', { solid: false });
    for (const s of [-1, 1]) { for (const [r, c, o] of [[0.75, '#2c3b40', 0], [0.5, '#f3c35a', 0.03], [0.14, '#2c3b40', 0.06]]) { const w = new T.CylinderGeometry(r, r, 0.2 + o, 18); w.rotateX(Math.PI / 2); this.geo(w, 8.5 + s * 1.6, 0.75, 13.85, c); } } this.cols.push({ x: 8.5, z: 15.5, hx: 2.5, hz: 1.5, y0: 0, y1: 0.7 });
    for (let i = 0; i < 7; i++) this.box(5.75 + i * 0.92, 15.2, 0.92, 4.6, 5.4, 0.2, i & 1 ? '#fff6ea' : '#d8473d', { solid: false });
    for (const s of [-1, 1]) this.box(8.5 + s * 2.4, 15.5, 0.14, 0.14, 3.7, 1.8, '#2c3b40', { solid: false });
    this.sign(tex(512, 160, (g, w, h) => { g.fillStyle = '#d8473d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6ea'; g.font = '400 92px "Paytone One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COVRIGI', w / 2, h / 2 + 6); }), 4, 1.25, 8.5, 1.75, 13.98, Math.PI);
    // felinare
    for (const [x, z] of [[-10.5, -3.6], [10.5, 3.6], [3.6, -11], [-3.6, 10.6]]) { this.cyl(x, z, 0.38, 0.26, 0, 0.8, '#26353a'); this.cyl(x, z, 0.13, 0.1, 0.8, 7, '#26353a'); this.ball(x, 8.2, z, 0.55, '#fff3c4'); }
    // o masă de șah
    this.cyl(-13.5, -8.2, 0.35, 0.35, 0, 1.9, '#d9d2c4'); this.box(-13.5, -8.2, 2.6, 2.6, 1.9, 0.18, '#efe8da', { perch: true });
    for (let i = 0; i < 32; i++) { const r = i >> 2, c = (i & 3) * 2 + (r & 1); this.box(-13.5 - 1.05 + c * 0.3, -8.2 - 1.05 + r * 0.3, 0.3, 0.3, 2.08, 0.012, '#3b4048', { solid: false }); }
    // gard viu și fundal
    for (let i = -22; i <= 22; i += 2.2) for (const s of [-1, 1]) { this.ball(i, 0.8, s * 23.4, 1.65, i % 4 ? '#3c8f48' : '#4aa04e', 0.9); this.ball(s * 23.4, 0.8, i, 1.65, i % 4 ? '#4aa04e' : '#3c8f48', 0.9); }
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, r = rnd(36, 48); this.cyl(Math.cos(a) * r, Math.sin(a) * r, 0.7, 0.5, 0, 5, '#6e4a31', { solid: false, n: 7 }); const s = rnd(3.4, 5.4); this.ball(Math.cos(a) * r, 5 + s * 0.6, Math.sin(a) * r, s, ['#4aa04e', '#3c8f48', '#63b45a', '#7cbf5e'][i & 3]); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + 0.1, h = rnd(10, 22); this.building(Math.cos(a) * 74, Math.sin(a) * 74, rnd(12, 17), 10, 0, h, ['#e9d3bd', '#dfc3b4', '#efe0c5', '#cfd8d6'][i & 3], '#8fb2bd', a); }
  }

  parcEnd() {
    const pts = []; for (let i = 0; i < 9000 && pts.length < 4200; i++) { const x = rnd(-27, 27), z = rnd(-27, 27); if (Math.hypot(x, z) < 11 || Math.abs(x) < 3 || Math.abs(z) < 3 || this.cols.some(c => c.y0 < 0.5 && this.inside(c, x, z, 0.15))) continue; pts.push({ x, z }); }
    this.grass = grass(pts, '#7fb346'); this.group.add(this.grass);
    const N = 150, d = new T.InstancedMesh(new T.IcosahedronGeometry(0.05, 0), new T.MeshStandardMaterial({ color: '#dff6ff', roughness: 0.1, transparent: true, opacity: 0.8 }), N), m = new T.Matrix4(); d.frustumCulled = false; this.group.add(d);
    this.anim.push(t => { for (let i = 0; i < N; i++) { const top = i < 50, a = i * 2.399, f = (t * (top ? 0.9 : 0.75) + i * 0.618) % 1; let r, y; if (top) { r = f * 1.3; y = 4.1 + 2.2 * f - 3.6 * f * f; } else { r = 1.75 + f * 0.75; y = 2.85 + 0.35 * f - 2.35 * f * f; } const s = 0.7 + (i % 5) * 0.16; m.makeScale(s, s * 1.5, s); m.setPosition(Math.cos(a) * r, y, Math.sin(a) * r); d.setMatrixAt(i, m); } d.instanceMatrix.needsUpdate = true; });
    const bf = new T.InstancedMesh(new T.PlaneGeometry(0.2, 0.26), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.7 }), 16), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), one = new T.Vector3(1, 1, 1); bf.frustumCulled = false; for (let i = 0; i < 16; i++) bf.setColorAt(i, new T.Color(['#ffd23f', '#ffffff', '#ff8fa0', '#9fd8ff'][i >> 2])); this.group.add(bf);
    this.anim.push(t => { for (let i = 0; i < 16; i++) { const b = i >> 1, w = i & 1 ? 1 : -1, x = Math.sin(t * 0.23 + b * 2) * (7 + b), z = Math.cos(t * 0.19 + b * 1.3) * (9 - b * 0.6) + b, y = 1.6 + Math.sin(t * 1.7 + b) * 0.6, a = Math.sin(t * 16 + b) * 0.9; e.set(-1.57, w * (0.35 + a * 0.8), t * 0.5 + b, 'YXZ'); q.setFromEuler(e); bf.setMatrixAt(i, m.compose(v.set(x + w * 0.09 * Math.cos(a), y, z), q, one)); } bf.instanceMatrix.needsUpdate = true; });
  }
  garaEnd() {
    this.group.add(shafts([[-14, -12, 3.6], [-6, -3, 3.2], [2, 6, 3.6], [9, -7, 3.2], [-9, 13, 3.6], [14, 12, 3]], '#8a6231'));
    const N = 110, d = new T.InstancedMesh(new T.IcosahedronGeometry(0.018, 0), new T.MeshBasicMaterial({ color: '#ffe9c4', transparent: true, opacity: 0.7 }), N), m = new T.Matrix4(); d.frustumCulled = false; this.group.add(d);
    this.anim.push(t => { for (let i = 0; i < N; i++) { m.makeTranslation(((i * 7.13 + t * 0.12) % 40) - 20 + Math.sin(t * 0.4 + i), 0.5 + ((i * 1.7 + t * 0.06) % 6), ((i * 11.7) % 40) - 20 + Math.cos(t * 0.3 + i)); d.setMatrixAt(i, m); } d.instanceMatrix.needsUpdate = true; });
  }
  acoperisEnd() {
    const N = 60, d = new T.InstancedMesh(new T.IcosahedronGeometry(0.4, 1), new T.MeshStandardMaterial({ color: '#ffe3d6', roughness: 1, transparent: true, opacity: 0.2, depthWrite: false }), N), m = new T.Matrix4(), S = [[2, 3, 5], [13, 4, 5.4], [-15, 16.5, 4.8], [2.5, -17, 4.6]]; d.frustumCulled = false; this.group.add(d);
    this.anim.push(t => { for (let i = 0; i < N; i++) { const [x, z, y] = S[i & 3], f = (t * 0.17 + i * 0.618) % 1, s = 0.3 + f * 2; m.makeScale(s, s, s); m.setPosition(x + f * f * 2.6 + Math.sin(i * 3 + t) * 0.15, y + f * 4.2, z + Math.cos(i * 5) * 0.2 * f); d.setMatrixAt(i, m); } d.instanceMatrix.needsUpdate = true; });
  }
  finish() { this[this.id + 'End'](); }
  building(x, z, w, d, y0, h, c, win, a = 0) {
    const g = new T.BoxGeometry(w, h, d); g.rotateY(-a + Math.PI / 2); this.geo(g, x, y0 + h / 2, z, c); g.userData.mat = 3;
    const r = new T.BoxGeometry(w * 1.04, 0.5, d * 1.04); r.rotateY(-a + Math.PI / 2); this.geo(r, x, y0 + h, z, c);
    for (let yy = 2; yy < h - 1.5; yy += 2.6) for (let xx = -w / 2 + 1.4; xx < w / 2 - 0.8; xx += 2.3) {
      const q = new T.PlaneGeometry(1.1, 1.5); q.translate(xx, y0 + yy + 0.4, d / 2 + 0.06); q.rotateY(-a - Math.PI / 2); q.translate(x, 0, z);
      const k = Array.isArray(win) ? win[(Math.random() * win.length) | 0] : win; q.userData.mat = k === '#8fb2bd' ? 4 : KIND[k] || 0; this.parts.push(paint(q, k));
    }
  }

  gara() {
    this.light = { sky: '#ffe9c9', ground: '#8a7f86', sun: '#ffe2b0', si: 2.5, hi: 1.65, pos: [-11, 26, 14] };
    this.fog = ['#efd9bd', 45, 120]; this.sky('#e9b98a', '#f6d9ae', '#f3e3cc'); this.amb = 'gara';
    const t = tex(2048, 2048, (g, W) => {
      const n = 20, s = W / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) & 1 ? '#e7d8c2' : '#d3bfa6'; if (i % 5 === 2 && j % 5 === 2) g.fillStyle = '#a8483c'; g.fillRect(i * s, j * s, s, s); g.fillStyle = `rgba(70,40,30,${Math.random() * 0.07})`; g.fillRect(i * s, j * s, s, s); }
      g.strokeStyle = 'rgba(90,65,50,.35)'; g.lineWidth = 2; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
    }); this.gt = [60, t]; this.ground(t, 60).material.roughness = 0.42;
    // trenul, pe margine
    this.box(-24.6, 0, 4, 62, 0.9, 6.2, '#1c7f78'); this.box(-24.6, 0, 4.1, 62, 2, 0.35, '#f5ecd9', { solid: false }); this.box(-24.6, 0, 4.4, 62, 7.1, 0.5, '#e8e1d3', { solid: false });
    this.box(-24.8, 0, 3.4, 62, 0, 0.9, '#2b2c33'); this.box(-22.3, 0, 0.5, 62, 0, 0.03, '#f3c13a', { solid: false });
    for (let z = -28; z <= 28; z += 4) { const door = Math.round(z / 4) % 4 === 0; this.box(-22.56, z, 0.08, door ? 2.2 : 2.8, door ? 1.1 : 3.4, door ? 5.2 : 2, door ? '#145f5a' : '#ffe9b0', { solid: false }); if (door) this.box(-22.5, z, 0.08, 1.4, 3.6, 1.9, '#ffe9b0', { solid: false }); }
    // peretele cu arcade
    this.box(24.5, 0, 2, 62, 0, 13, '#d99a72');
    this.box(23.4, 0, 0.3, 62, 0, 1.3, '#a8604a', { solid: false }); this.box(23.3, 0, 0.5, 62, 11.4, 0.6, '#f0dcc0', { solid: false });
    for (let z = -24; z <= 24; z += 8) { this.box(23.42, z, 0.2, 4.2, 1.3, 6, '#7d4a3c', { solid: false }); const g = new T.CylinderGeometry(2.1, 2.1, 0.2, 20, 1, false, 0, Math.PI); g.rotateX(Math.PI / 2); g.rotateY(Math.PI / 2); this.geo(g, 23.42, 7.3, z, '#7d4a3c'); this.box(23.3, z, 0.1, 3.4, 1.8, 5, '#f8dfa0', { solid: false }); this.box(23.22, z, 0.1, 0.14, 1.8, 5, '#7d4a3c', { solid: false }); this.box(23.22, z, 0.1, 3.4, 4.6, 0.14, '#7d4a3c', { solid: false }); }
    for (const s of [-1, 1]) { this.box(0, s * 27, 56, 1, 0, 13, '#c9845f'); this.box(0, s * 26.4, 56, 0.2, 0, 1.3, '#a8604a', { solid: false }); }
    // coloane și acoperiș deschis
    for (const x of [-10, 10]) for (const z of [-15, -5, 5, 15]) { this.cyl(x, z, 1.15, 1.15, 0, 0.7, '#8c4a3b'); this.cyl(x, z, 0.8, 0.72, 0.7, 10.5, '#1b6f69'); this.cyl(x, z, 0.72, 1.3, 11.2, 0.8, '#f0dcc0'); }
    for (const z of [-25, -15, -5, 5, 15, 25]) { this.box(0, z, 48, 0.5, 12, 0.6, '#175e59', { solid: false }); for (let x = -20; x < 20; x += 4) { const g = new T.BoxGeometry(5, 0.22, 0.25); g.rotateZ((x / 4) & 1 ? 0.62 : -0.62); this.geo(g, x + 2, 13.8, z, '#1b6f69'); } this.box(0, z, 48, 0.4, 15.2, 0.4, '#175e59', { solid: false }); }
    // panoul de plecări
    this.box(0, -15, 10, 0.5, 7.2, 4.2, '#1d2024', { solid: false }); const rows = [['12:05', 'CUIBUL VECHI', '1'], ['12:20', 'STREAȘINA', '3'], ['12:47', 'PIAȚA MARE', '2'], ['13:00', 'GUGU SUD', '5']];
    const bt = tex(1024, 430, (g, w, h) => { g.fillStyle = '#1d2024'; g.fillRect(0, 0, w, h); g.font = '700 74px "Barlow Semi Condensed",sans-serif'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('PLECĂRI', 40, 52); g.fillText('LINIA', 830, 52); rows.forEach((r, i) => { const y = 140 + i * 78; g.fillStyle = '#2c3036'; g.fillRect(24, y - 34, w - 48, 68); g.fillStyle = '#ffd35a'; g.fillText(r[0], 40, y + 3); g.fillText(r[1], 270, y + 3); g.fillText(r[2], 890, y + 3); }); });
    this.sign(bt, 9.6, 4, 0, 9.3, -14.72, 0, true); this.sign(bt, 9.6, 4, 0, 9.3, -15.28, Math.PI, true);
    // bănci, bagaje, automate
    this.bench(-4, 9.5, 0, '#c58a4c'); this.bench(4.5, -9.5, 0, '#c58a4c'); this.bench(15.8, 1, 1, '#c58a4c'); this.bench(-16, -4, 1, '#c58a4c');
    const bag = (x, z, w, d, h, c, y = 0) => { this.box(x, z, w, d, y, h, c, { perch: true }); this.box(x, z, w + 0.06, 0.16, y, h + 0.03, '#f2d7a6', { solid: false }); this.box(x, z, 0.8, 0.14, y + h, 0.22, '#3a2a28', { solid: false }); };
    bag(-1.5, 0, 2.6, 1.3, 1.7, '#c8372f'); bag(0.9, 0.8, 1.6, 1.2, 1.1, '#2c5d8f'); bag(-1.3, 0, 1.6, 1, 0.9, '#e0a13a', 1.7);
    bag(13.4, 11, 2.4, 1.3, 1.5, '#17806f'); bag(15.4, 12.2, 1.4, 1.4, 2, '#8a3f6e'); bag(-14.5, 13.5, 2.8, 1.4, 1.6, '#e0a13a'); bag(-12.2, 14.4, 1.3, 1.1, 1, '#c8372f'); bag(-14, -13.5, 2, 1.4, 1.9, '#2c5d8f'); bag(5.5, 16.2, 2.2, 1.2, 1.3, '#8a3f6e');
    this.box(20.6, -10, 2, 3, 0, 5, '#d8473d'); this.box(19.56, -10, 0.1, 2.2, 1.7, 2.6, '#ffe9b0', { solid: false }); this.box(20.6, -14, 2, 3, 0, 5, '#2c5d8f'); this.box(19.56, -14, 0.1, 2.2, 2.4, 1.6, '#bfe8ea', { solid: false });
    this.bin(-8, -10, '#3a4a55'); this.bin(8, 9.6, '#3a4a55'); this.bin(18.6, 17.5, '#3a4a55');
    // căruciorul cu bagaje
    this.box(4, 4.5, 4.4, 2.4, 0.8, 0.25, '#a87b3c', { perch: true }); this.box(6.1, 4.5, 0.14, 2.4, 1.05, 2.4, '#c79a4f'); for (const a of [-1.5, 1.5]) for (const s of [-1, 1]) this.cyl(4 + a, 4.5 + s, 0.3, 0.3, 0, 0.8, '#2b2c33');
    // ceasul
    this.sign(tex(256, 256, g => { g.fillStyle = '#175e59'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = '#24211f'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.lineWidth = i % 3 ? 5 : 11; g.beginPath(); g.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); g.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102); g.stroke(); } g.lineWidth = 11; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 72); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(170, 60); g.stroke(); }), 3.6, 3.6, 0, 9.4, 26.3, Math.PI);
  }

  acoperis() {
    this.light = { sky: '#ffc9a8', ground: '#6d5a78', sun: '#ffb27a', si: 3, hi: 1.55, pos: [-20, 15, -13] };
    this.fog = ['#f2a48a', 50, 150]; this.sky('#5a4a8c', '#ee8f86', '#ffd09a'); this.amb = 'acoperis';
    const t = tex(2048, 2048, (g, W) => {
      g.fillStyle = '#b99c95'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 60000; i++) { g.fillStyle = ['#c9ada3', '#a68a86', '#d8bdb0', '#8f7678'][i & 3]; g.fillRect(Math.random() * W, Math.random() * W, 3, 3); }
      g.strokeStyle = 'rgba(80,56,66,.4)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * W / 5, 0); g.lineTo(i * W / 5, W); g.stroke(); }
    }); this.gt = [46.4, t]; this.ground(t, 46.4);
    for (const s of [-1, 1]) { this.box(0, s * 23, 47.2, 1.2, 0, 1.5, '#a8584c'); this.box(s * 23, 0, 1.2, 47.2, 0, 1.5, '#a8584c'); this.box(0, s * 23, 47.6, 1.6, 1.5, 0.22, '#e6cdb8', { solid: false }); this.box(s * 23, 0, 1.6, 47.6, 1.5, 0.22, '#e6cdb8', { solid: false }); this.perches.push({ x: 0, z: s * 22.7, y: 1.72, hx: 18, hz: 0.1 }); }
    this.cols.push({ x: 0, z: 23, hx: 24, hz: 0.8, y0: 1.5, y1: 1.72 }, { x: 0, z: -23, hx: 24, hz: 0.8, y0: 1.5, y1: 1.72 }, { x: 23, z: 0, hx: 0.8, hz: 24, y0: 1.5, y1: 1.72 }, { x: -23, z: 0, hx: 0.8, hz: 24, y0: 1.5, y1: 1.72 });
    this.box(0, 0, 47, 47, -30.05, 30, '#8a4a44', { solid: false });
    // casa scării
    this.box(-12, -12, 7, 6, 0, 6, '#c96f5a'); this.box(-12, -12, 7.6, 6.6, 6, 0.4, '#e6cdb8', { solid: false }); this.box(-12, -8.95, 2.4, 0.12, 0, 4.2, '#2c6e74', { solid: false }); this.box(-11.2, -8.86, 0.16, 0.1, 2, 0.16, '#ffd766', { solid: false }); this.box(-12, -8.9, 2.8, 0.1, 4.2, 0.24, '#e6cdb8', { solid: false });
    // aer condiționat
    const ac = (x, z) => { this.box(x, z, 3, 2.6, 0.25, 1.8, '#dfe3df', { perch: true }); this.cols.push({ x, z, hx: 1.5, hz: 1.3, y0: 0, y1: 0.25 }); for (const s of [-1, 1]) this.box(x + s * 1.1, z, 0.2, 2.4, 0, 0.25, '#4a4550', { solid: false }); this.cyl(x, z, 0.95, 0.95, 2.05, 0.05, '#4a4550', { solid: false }); for (let i = 0; i < 5; i++) this.box(x, z + 1.31, 2.4, 0.04, 0.5 + i * 0.3, 0.1, '#9aa5a5', { solid: false }); };
    ac(6, -9); ac(10.2, -9); ac(-5, 13.5); ac(16, 14); ac(-17, 6);
    // hornuri
    for (const [x, z, h] of [[2, 3, 4], [-8, 2.5, 3.2], [13, 4, 4.4], [2.5, -17, 3.6], [-15, 16.5, 3.8]]) { this.box(x, z, 1.9, 1.9, 0, h, '#b2574a'); this.box(x, z, 2.3, 2.3, h, 0.3, '#e6cdb8', { perch: true }); for (const s of [-0.45, 0.45]) this.cyl(x + s, z, 0.3, 0.24, h + 0.3, 0.7, '#d98a5e', { solid: false }); for (let i = 0; i < h - 0.5; i += 0.8) this.box(x, z, 1.94, 1.94, i + 0.5, 0.06, '#94463c', { solid: false }); }
    // țevi de ventilație
    this.box(8, 9.5, 9, 1.2, 0.5, 1.1, '#aeb8bd', { perch: true }); for (let i = 0; i < 5; i++) { this.box(4.2 + i * 1.9, 9.5, 0.16, 1.34, 0.44, 1.22, '#8e9aa1', { solid: false }); } this.box(4, 9.5, 0.5, 0.8, 0, 0.5, '#4a4550'); this.box(12, 9.5, 0.5, 0.8, 0, 0.5, '#4a4550');
    // rezervorul de apă
    for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(17 + a * 1.5, -16 + b * 1.5, 0.35, 0.35, 0, 3.4, '#5a4238'); this.box(17, -16, 4, 4, 3.4, 0.25, '#6b4f42'); this.cyl(17, -16, 2.2, 2.1, 3.65, 4, '#a9694a', { n: 22 }); this.geo(new T.ConeGeometry(2.5, 1.5, 22), 17, 8.4, -16, '#5a3f4c'); for (const y of [4.4, 6.6]) this.cyl(17, -16, 2.24, 2.22, y, 0.14, '#4a3a38', { solid: false, n: 22 });
    // luminator
    this.box(-3, -4.5, 5, 3, 0, 0.6, '#e6cdb8', { perch: true }); this.box(-3, -4.5, 4.4, 2.4, 0.6, 0.06, '#ffe3a0', { solid: false }); for (const s of [-0.75, 0.75]) this.box(-3 + s, -4.5, 0.12, 2.5, 0.6, 0.12, '#6b4f5a', { solid: false });
    // rufe la uscat: ecrane bune pentru ascuns
    const wash = (x0, x1, z, cs) => { for (const x of [x0, x1]) this.box(x, z, 0.22, 0.22, 0, 5, '#e8ded2'); this.box((x0 + x1) / 2, z, x1 - x0, 0.05, 4.75, 0.05, '#fff', { solid: false }); const w = (x1 - x0) / cs.length; cs.forEach((c, i) => c && this.box(x0 + w * (i + 0.5), z, w * 0.84, 0.09, 1.25, 3.5, c)); };
    wash(-18, -9, 11, ['#fff4e6', '#2f9a93', '#fff4e6']); wash(8, 18, -2.5, ['#f3c35a', '#fff4e6', 0, '#e0675a']);
    for (const [x, z] of [[-19, -4], [19.5, 7], [-2, 19]]) { this.box(x, z, 2.4, 2.4, 0, 1.3, '#8a5a44', { perch: true }); for (let i = 0; i < 12; i++) this.ball(x + rnd(-0.9, 0.9), 1.6 + rnd(0, 0.7), z + rnd(-0.9, 0.9), rnd(0.25, 0.5), ['#4f9a5c', '#6cb368', '#3d8552'][i % 3]); }
    this.box(-20, -19, 0.16, 0.16, 0, 9, '#4a4550'); for (let i = 0; i < 5; i++) this.box(-20, -19, 3.4 - i * 0.5, 0.08, 6 + i * 0.6, 0.08, '#4a4550', { solid: false });
    // orașul
    const win = ['#ffd98a', '#ffd98a', '#7a4f66', '#7a4f66', '#7a4f66', '#ffe9bd'];
    for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i & 1 ? rnd(44, 54) : rnd(70, 96), h = i & 1 ? rnd(18, 31) : rnd(30, 52); this.building(Math.cos(a) * r, Math.sin(a) * r, rnd(9, 14), rnd(8, 12), -30, h, ['#a65a5c', '#8a4e64', '#c4725f', '#74486a'][(i * 7) & 3], win, a); }
  }

  // ---- coliziuni ----
  inside(c, x, z, r = 0) { return c.r ? Math.hypot(x - c.x, z - c.z) < c.r + r : Math.abs(x - c.x) < c.hx + r && Math.abs(z - c.z) < c.hz + r; }
  floor(x, z, y) { let h = 0; for (const c of this.cols) if (c.y1 <= y + 0.35 && c.y1 > h && this.inside(c, x, z, 0.12)) h = c.y1; return h; }
  ceil(x, z, y) { let h = 99; for (const c of this.cols) if (c.y0 >= y + 0.9 && c.y0 < h && this.inside(c, x, z, 0.3)) h = c.y0; return h - 0.96; }
  push(p, r = 0.36) {
    for (const c of this.cols) {
      if (p.y >= c.y1 - 0.3 || p.y + 0.95 <= c.y0 || !this.inside(c, p.x, p.z, r)) continue;
      const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r) { const d = Math.hypot(dx, dz) || 0.01, k = (c.r + r) / d; p.x = c.x + dx * k; p.z = c.z + dz * k; }
      else { const ox = c.hx + r - Math.abs(dx), oz = c.hz + r - Math.abs(dz); if (ox < oz) p.x += dx < 0 ? -ox : ox; else p.z += dz < 0 ? -oz : oz; }
    }
    const L = this.id === 'acoperis' && p.y > 1.3 ? 22.9 : HALF - 0.3; p.x = Math.min(L, Math.max(-L, p.x)); p.z = Math.min(L, Math.max(-L, p.z));
  }
  // distanța până la primul obstacol de-a lungul razei (direcție normalizată)
  ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max;
    if (dy < -1e-5) { const t = -oy / dy; if (t < best) best = t; }
    for (const c of this.cols) {
      let a = 0, b = best;
      if (Math.abs(dy) < 1e-6) { if (oy < c.y0 || oy > c.y1) continue; } else { let t0 = (c.y0 - oy) / dy, t1 = (c.y1 - oy) / dy; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) continue; }
      if (c.r) {
        const ex = ox - c.x, ez = oz - c.z, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - c.r * c.r;
        if (A < 1e-9) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const s = Math.sqrt(D); a = Math.max(a, (-B - s) / A); b = Math.min(b, (-B + s) / A); }
      } else {
        let ok = true;
        for (const [o, d, h] of [[ox - c.x, dx, c.hx], [oz - c.z, dz, c.hz]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) ok = false; } else { let t0 = (-h - o) / d, t1 = (h - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); } }
        if (!ok) continue;
      }
      if (a <= b && a < best && b > 0) best = Math.max(0, a);
    }
    return best;
  }
  sees(a, b, ha = 0.85, hb = 0.7) { const dx = b.x - a.x, dy = b.y + hb - a.y - ha, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 0.01; return this.ray(a.x, a.y + ha, a.z, dx / d, dy / d, dz / d, d) >= d - 0.05; }

  // ---- drumuri ----
  buildGrid() {
    const n = this.n = HALF * 2; this.block = new Uint8Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i - HALF + 0.5, z = j - HALF + 0.5; if (this.cols.some(c => c.y0 < 0.95 && c.y1 > 0.3 && this.inside(c, x, z, 0.42))) this.block[i * n + j] = 1; }
  }
  free(x, z) { const n = this.n, i = Math.floor(x + HALF), j = Math.floor(z + HALF); return i >= 0 && j >= 0 && i < n && j < n && !this.block[i * n + j]; }
  spot(cx = 0, cz = 0, r = HALF - 1.5) { for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1 && this.free(x, z)) return { x, z }; } return this.free(cx, cz) || r > HALF ? { x: 0, z: 6 } : this.spot(0, 0, HALF - 1); }
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / 0.4); for (let i = 1; i <= k; i++) if (!this.free(ax + (bx - ax) * i / k, az + (bz - az) * i / k)) return false; return true; }
  path(ax, az, bx, bz) {
    if (this.clear(ax, az, bx, bz)) return [{ x: bx, z: bz }];
    const n = this.n, I = v => Math.min(n - 1, Math.max(0, Math.floor(v + HALF))), s = I(ax) * n + I(az), g = I(bx) * n + I(bz);
    const from = new Int32Array(n * n).fill(-1), q = [s]; from[s] = s;
    for (let h = 0; h < q.length && from[g] < 0; h++) { const c = q[h], i = (c / n) | 0, j = c % n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b, k = x * n + y; if (x < 0 || y < 0 || x >= n || y >= n || from[k] >= 0 || (this.block[k] && k !== g)) continue; if (a && b && (this.block[i * n + y] || this.block[x * n + j])) continue; from[k] = c; q.push(k); } }
    if (from[g] < 0) return [{ x: bx, z: bz }];
    const pts = []; for (let c = g; c !== s; c = from[c]) pts.unshift({ x: ((c / n) | 0) - HALF + 0.5, z: (c % n) - HALF + 0.5 });
    const out = []; let px = ax, pz = az;
    for (let i = 0; i < pts.length;) { let k = i; for (let t = pts.length - 1; t > i; t--) if (this.clear(px, pz, pts[t].x, pts[t].z)) { k = t; break; } out.push(pts[k]); px = pts[k].x; pz = pts[k].z; i = k + 1; }
    return out;
  }
}
