// Oamenii din jurul stolului: trupuri MakeHuman (CC0) cu oase, haine și mers. Fiecare are o plasă și o singură poză cu toate suprafețele.
import * as T from '../vendor/three.module.min.js';
import { human, live } from './assets.js';
import { peopleMaterial, peopleDepth } from './look.js';

export const NB = 21, B = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 4, clavL: 5, armL: 6, foreL: 7, handL: 8, clavR: 9, armR: 10, foreR: 11, handR: 12, thighL: 13, shinL: 14, footL: 15, toeL: 16, thighR: 17, shinR: 18, footR: 19, toeR: 20 };
const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19], models = {};

function decode(o) {
  const s = atob(o.d), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); let at = 0; const take = (C, n) => { const a = new C(u.buffer, at, n); at += n * C.BYTES_PER_ELEMENT; return a; }, n = o.n, g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(take(Uint16Array, n * 3), 3, true)); g.setAttribute('uv', new T.BufferAttribute(take(Uint16Array, n * 2), 2, true)); g.setAttribute('aB', new T.Float32BufferAttribute(Float32Array.from(take(Uint16Array, n)), 1)); g.setAttribute('aWt', new T.BufferAttribute(take(Uint8Array, n * 2), 2, true)); g.setAttribute('aN', new T.BufferAttribute(take(Int8Array, n * 2), 2, true)); g.setAttribute('aM', new T.BufferAttribute(take(Uint8Array, n * 2), 2)); g.setIndex(new T.BufferAttribute(take(Uint16Array, o.t * 3), 1)); if (o.f) g.setAttribute('aF', new T.BufferAttribute(take(Int8Array, n * 2), 2, true));
  g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
  // cât de jos ajunge șezutul: după el se potrivește omul cu banca
  const P = g.attributes.position.array; let low = 9; for (let i = 0; i < n; i++) { const x = P[i * 3] / 65535 * o.sz[0] + o.lo[0], y = P[i * 3 + 1] / 65535 * o.sz[1] + o.lo[1], z = P[i * 3 + 2] / 65535 * o.sz[2] + o.lo[2]; if (Math.abs(x) < 0.5 && z < 0.25 && z > -0.5 && y > 0.6) low = Math.min(low, y); } o.low = low; return g;
}
// aduce trupul și poza lui; se cheamă înainte ca harta să fie construită
export async function need(R, kinds) { await Promise.all(kinds.map(async k => { if (!models[k]) models[k] = import(`./om/${k}.js`).then(m => ({ ...m.default, geo: decode(m.default) })).catch(() => null); const m = models[k] = await models[k]; if (m) m.tex = await human(R, k); })); }
export const model = k => models[k], has = k => !!models[k]?.geo;

const q = new T.Quaternion(), e = new T.Euler(), G = Array.from({ length: NB }, () => new T.Quaternion()), X = Array.from({ length: NB }, () => new T.Vector3()), v = new T.Vector3(), m4 = new T.Matrix4(), one = new T.Vector3(1, 1, 1);

// ---- mersul: unghiurile articulațiilor într-un pas întreg, de la atingerea călcâiului la următoarea (grade) ----
const RAD = Math.PI / 180, TAU = Math.PI * 2, cyc = a => f => { const n = a.length, x = (f - Math.floor(f)) * n, i = x | 0, t = x - i, p = a[(i + n - 1) % n], q = a[i % n], r = a[(i + 1) % n], w = a[(i + 2) % n]; return q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - w + t * (3 * (q - r) + w - p))); };
const HIP = cyc([30, 26, 17, 7, -3, -10, -4, 14, 29, 33]), KNEE = cyc([5, 16, 17, 10, 5, 9, 36, 61, 47, 14]), ANK = cyc([0, -5, 3, 7, 10, 6, -17, -8, 1, 2]), TOE = cyc([0, 0, 0, 0, 5, 20, 24, 3, 0, 0]);
const set = (r, b, x, y = 0, z = 0) => { r[b * 3] = x * RAD; r[b * 3 + 1] = y * RAD; r[b * 3 + 2] = z * RAD; }, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// f = unde se află pasul (0…1), A = cât de larg pășește
function walk(p, f, A, t) {
  const r = p.rot, c = Math.cos(f * TAU), n = Math.sin(f * TAU), yaw = -5 * c * A, list = 3.2 * n * A; set(r, B.pelvis, 2, yaw, list); p.dx = 0.05 * n; p.dy = 0;
  for (const [k, T, S, F, O] of [[0, B.thighL, B.shinL, B.footL, B.toeL], [0.5, B.thighR, B.shinR, B.footR, B.toeR]]) { const q = f + k, h = 9 + (HIP(q) - 9) * A; set(r, T, -h - 2, -yaw, -list); set(r, S, KNEE(q) * (0.45 + 0.55 * A)); set(r, F, -ANK(q) * A); set(r, O, -TOE(q) * A); }
  set(r, B.spine, 1.5, -yaw * 0.8 + 2 * c * A, -list * 0.6); set(r, B.chest, 0.5, -yaw * 0.8 + 3 * c * A, -list * 0.5);
  const look = 16 * Math.sin(t * 0.31 + p.seed) * sm(0.1, 0.7, Math.sin(t * 0.17 + p.seed * 2)); set(r, B.neck, 1, -2 * c * A + look * 0.4); set(r, B.head, 1 + 1.5 * Math.cos(2 * f * TAU), -3 * c * A + look * 0.6);
  for (const [s, C, U, E, H] of [[1, B.clavL, B.armL, B.foreL, B.handL], [-1, B.clavR, B.armR, B.foreR, B.handR]]) { const w = -s * Math.cos(f * TAU - 0.15); set(r, C, 0, w * -3 * A); set(r, U, -(4 + 19 * w) * A, 0, s * 2); set(r, E, -(7 + 9 * A * (1 + w))); set(r, H, -4 * w, 0, 0); }
}
// stă pe loc: respiră, își lasă greutatea de pe un picior pe altul, se uită în jur; g = câtă poftă de vorbă are
function idle(p, t, o) {
  const r = p.rot, s = p.seed, br = Math.sin(t * 1.5 + s), w = Math.sin(t * 0.23 + s) * 1.6 + Math.sin(t * 0.11 + s * 3) * 1.2, sit = o.sit, id = o.idle; r.fill(0); p.dx = p.dy = 0;
  if (!sit) { set(r, B.pelvis, 0, w * 0.6, w * 0.8); for (const [T, S] of [[B.thighL, 1], [B.thighR, -1]]) set(r, T, 0, -w * 0.6, -w * 0.8); p.dx = w * 0.022; }
  set(r, B.spine, 0.6 + br * 0.3, sit ? 0 : -w * 0.5, -w * 0.5); set(r, B.chest, -br * 0.8, 0, -w * 0.3); set(r, B.clavL, 0, 0, br * 0.7); set(r, B.clavR, 0, 0, -br * 0.7);
  const u = t * 0.21 + s, k = Math.floor(u), e = sm(0, 0.12, u - k), h = i => Math.sin(i * 127.1 + s * 31.7) * (id === 'read' ? 5 : 24), v = i => Math.sin(i * 61.7 + s * 17.3) * (id === 'read' ? 2 : 6), ly = h(k) + (h(k + 1) - h(k)) * e, lx = v(k) + (v(k + 1) - v(k)) * e; // privirea sare dintr-un loc în altul, apoi se oprește
  const talk = id === 'chat' ? sm(-0.2, 0.5, Math.sin(t * 0.43 + s) + 0.3 * Math.sin(t * 0.97 + s)) : 0, nod = talk * Math.sin(t * 3.1 + s) * 2; set(r, B.neck, lx * 0.4 + 2, ly * 0.4); set(r, B.head, lx * 0.6 + nod + (sit ? 5 : 3), ly * 0.6, Math.sin(t * 0.37 + s) * 2);
  const q = o.held; if (talk) { const a = Math.sin(t * 1.9 + s), b = Math.sin(t * 2.7 + s * 2); set(r, B.armR, -(14 + 5 * a) * talk, 0, (-4 - 3 * b) * talk); set(r, B.foreR, -(sit ? 26 + 9 * b : 58 + 13 * b) * talk, 0, (sit ? 4 : 10) * talk); set(r, B.handR, -8 * a * talk, 0, 8 * b * talk); if (!q) { set(r, B.armL, -(6 + 4 * b) * talk, 0, 3 * talk); set(r, B.foreL, -(sit ? 10 + 6 * a : 34 + 9 * a) * talk, 0, -5 * talk); } }
  if (id === 'toss') { const y = (t * 0.27 + s) % 1, up = sm(0, 0.1, y) * (1 - sm(0.12, 0.17, y)), go = sm(0.12, 0.17, y) * (1 - sm(0.22, 0.4, y)); set(r, B.armR, -10 * up - 38 * go, 0, -8 * up - 6 * go); set(r, B.foreR, -34 * up + 12 * go, 0, 22 * up - 12 * go); set(r, B.handR, 20 * up - 24 * go); r[B.head * 3] += 4 * RAD * (up + go); set(r, B.chest, 5 * go - br * 0.8); }
  if (id === 'wave') { const y = Math.sin(t * 0.55 + s), g = sm(-0.15, 0.25, y), a = Math.sin(t * 6.2); set(r, B.clavR, 0, 0, -9 * g); set(r, B.armR, -16 * g, 0, -58 * g); set(r, B.foreR, -6 * g, 0, (-104 + 15 * a) * g); set(r, B.handR, 0, 0, 10 * Math.sin(t * 6.2 - 0.9) * g); p.tw = g * 88 * RAD; } else p.tw = 0;
  if (sit && p.seat) for (const [T, S] of [[B.thighL, B.shinL], [B.thighR, B.shinR]]) { r[T * 3] += p.seat; r[S * 3] -= p.seat; }
}

const q2 = new T.Quaternion(), ax = new T.Vector3();
// Toți oamenii unei hărți împart o textură cu matricile oaselor: un rând pentru fiecare om, trei puncte pentru fiecare os.
export class People {
  constructor(max = 12) { this.data = new Float32Array(64 * max * 4); this.tex = new T.DataTexture(this.data, 64, max, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true; this.max = max; this.n = 0; this.list = []; this.group = new T.Group(); }
  add(kind, fur = 0) { // fur = câte straturi de fire are blana
    const m = models[kind]; if (!m?.geo || this.n >= this.max) return null; const row = this.n++, u = { uJ: { value: this.tex }, uRow: { value: row }, uLo: { value: new T.Vector3(...m.lo) }, uSz: { value: new T.Vector3(...m.sz) }, uC: { value: m.tex?.a || null }, uN: { value: m.tex?.b || null }, uK: { value: m.k } };
    const o = new T.Mesh(m.geo, peopleMaterial(u, m.pene ? 3 : m.f && fur ? 1 : 0)); if (m.f && fur) { const g = new T.InstancedBufferGeometry(); for (const k in m.geo.attributes) g.setAttribute(k, m.geo.attributes[k]); g.setIndex(m.geo.index); g.setAttribute('aL', new T.InstancedBufferAttribute(new Float32Array(8), 1)); g.boundingSphere = m.geo.boundingSphere; const h = new T.Mesh(g, peopleMaterial(u, 2)); h.receiveShadow = true; h.frustumCulled = false; o.add(h); o.userData.fur = h; this.fur(o, fur); } o.customDepthMaterial = peopleDepth(u); o.castShadow = o.receiveShadow = true; this.group.add(o); o.boundingSphere = new T.Sphere(new T.Vector3(), 4); const p = { row, m, mesh: o, rot: new Float32Array(NB * 3), seed: (row * 2.399 + 1.3) % 6.28, dx: 0, dy: 0, tw: 0, seat: 0 }; this.list.push(p); return p;
  }
  fur(o, n) { const h = o.userData.fur; if (!h || h.userData.n === n) return; h.userData.n = n; h.visible = n > 0; const g = h.geometry, L = g.attributes.aL; for (let i = 0; i < 8; i++) L.array[i] = (i + 1) / (n + 0.5); L.needsUpdate = true; g.instanceCount = n; }
  // rot = trei unghiuri pentru fiecare os, față de poziția de repaus; (x, y, z, yaw, s) = locul omului
  put(p, x, y, z, yaw, s = 1, roll = 0, feet = false) {
    const J = p.m.J, r = p.rot, d = this.data, K = p.m.P || PAR; let off = p.row * 256;
    for (let b = 0; b < NB; b++) { const a = K[b]; q.setFromEuler(e.set(r[b * 3], r[b * 3 + 1], r[b * 3 + 2], 'YXZ')); if (p.tw && (b === 11 || b === 12)) q.multiply(q2.setFromAxisAngle(ax.set(J[12][0] - J[11][0], J[12][1] - J[11][1], J[12][2] - J[11][2]).normalize(), p.tw * (b === 11 ? 0.45 : 0.55))); if (a < 0) { G[b].copy(q); X[b].set(J[b][0] + p.dx, J[b][1] + p.dy, J[b][2]); } else { G[b].copy(G[a]).multiply(q); X[b].set(J[b][0] - J[a][0], J[b][1] - J[a][1], J[b][2] - J[a][2]).applyQuaternion(G[a]).add(X[a]); } }
    let low = 0; if (feet) { low = 1e9; for (const [f, t] of [[15, 16], [19, 20]]) { const h = J[f][1]; for (const [dy, dz] of [[-h, -h * 0.62], [-h, J[t][2] - J[f][2]]]) { v.set(0, dy, dz).applyQuaternion(G[f]); low = Math.min(low, X[f].y + v.y); } v.set(0, -J[t][1], h * 0.7).applyQuaternion(G[t]); low = Math.min(low, X[t].y + v.y); } }
    const c = Math.cos(yaw) * s, n = Math.sin(yaw) * s, O = p.mesh.boundingSphere; O.center.set(x, y + 3 * s, z); O.radius = 3.9 * s;
    for (let b = 0; b < NB; b++) { m4.compose(X[b], G[b], one); const t = m4.elements, j = J[b], tx = t[12] - (t[0] * j[0] + t[4] * j[1] + t[8] * j[2]), ty = t[13] - (t[1] * j[0] + t[5] * j[1] + t[9] * j[2]) - low, tz = t[14] - (t[2] * j[0] + t[6] * j[1] + t[10] * j[2]);
      d[off++] = c * t[0] + n * t[2]; d[off++] = c * t[4] + n * t[6]; d[off++] = c * t[8] + n * t[10]; d[off++] = c * tx + n * tz + x; d[off++] = s * t[1]; d[off++] = s * t[5]; d[off++] = s * t[9]; d[off++] = s * ty + y; d[off++] = -n * t[0] + c * t[2]; d[off++] = -n * t[4] + c * t[6]; d[off++] = -n * t[8] + c * t[10]; d[off++] = -n * tx + c * tz + z; }
    this.tex.needsUpdate = true;
  }
  // omul de pe hartă: o = { idle, walk: [[x, z], …], speed, sit, seat: înălțimea băncii }
  actor(kind, x, z, ry, o = {}) {
    const p = this.add(kind), a = { x, z, ry, y: o.y || 0, kind, p, update: () => { } }; if (!p) return a; const s = o.scale || 1, J = p.m.J, leg = (J[B.thighL][1] - J[B.footL][1]) * s, sp = o.speed || 2.6, T0 = Math.min(1.22 * Math.sqrt(leg / 2.9), 1.2 * leg / sp), A = Math.min(1.12, sp * T0 * 0.93 / leg), P = o.walk; let f = p.seed / TAU, i = 0; o = { ...o, held: kind === 'ospatar' };
    if (o.sit) p.seat = Math.asin(Math.max(-0.3, Math.min(0.6, ((o.seat || 1.62) / s - p.m.low) / Math.hypot(J[14][1] - J[13][1], J[14][2] - J[13][2]))));
    a.update = (t, dt) => {
      if (P) { const q = P[i % P.length], dx = q[0] - a.x, dz = q[1] - a.z, d = Math.hypot(dx, dz); if (d < 0.25) i++; else { let k = (Math.atan2(dx, dz) - a.ry) % TAU; if (k > Math.PI) k -= TAU; if (k < -Math.PI) k += TAU; a.ry += k * Math.min(1, dt * 4); const v = sp * dt * (Math.abs(k) > 1 ? 0.7 : 1); a.x += dx / d * v; a.z += dz / d * v; f = (f + dt / T0) % 1; } walk(p, f, A, t); } else idle(p, t, o);
      this.put(p, a.x, a.y, a.z, a.ry, s, 0, true);
    }; a.update(0, 0.016); return a;
  }
  dispose() { this.tex.dispose(); for (const p of this.list) { const h = p.mesh.userData.fur; if (h) { h.geometry.dispose(); h.material.dispose(); } p.mesh.material.dispose(); p.mesh.customDepthMaterial.dispose(); } this.list = []; }
}
