// Blocky avatars (one draw call per body part for the whole crowd) and the buddies that waddle behind them.
import * as T from '../vendor/three.module.min.js';
import { box, merge, paint } from './geo.js';
import { hatGeo } from './pigeons.js';
import { buddy, pose } from './buddies.js';

const PI = Math.PI, A = new T.Matrix4(), B = new T.Matrix4(), E = new T.Euler(), C = new T.Color(), O = new T.Object3D();
export const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const hatM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide });
const blob = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(30,24,50,.5)'); g.addColorStop(1, 'rgba(30,24,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); })();

export class Crowd {
  constructor(S, max = 24) {
    this.S = S; this.list = []; const I = (g, n, col) => { const k = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.75, vertexColors: !col }), max * n); k.castShadow = k.receiveShadow = true; k.frustumCulled = false; k.count = 0; S.add(k); return k; };
    const eye = s => paint(new T.SphereGeometry(0.045, 10, 8).translate(s * 0.13, 0.34, 0.28), '#1d1f2a'), mouth = paint(new T.TorusGeometry(0.1, 0.018, 6, 14, PI).rotateZ(PI).translate(0, 0.24, 0.285), '#1d1f2a');
    this.body = I(box(0.86, 0.9, 0.44), 1, 1); this.head = I(box(0.6, 0.56, 0.56).translate(0, 0.28, 0), 1, 1); this.arm = I(box(0.38, 0.88, 0.4).translate(0, -0.36, 0), 2, 1); this.hand = I(box(0.385, 0.2, 0.405).translate(0, -0.73, 0), 2, 1); this.leg = I(box(0.4, 0.9, 0.42).translate(0, -0.42, 0), 2, 1); this.face = I(merge([eye(-1), eye(1), mouth]), 1);
  }
  /* o: name (sprite or null), skin, shirt, pants, hat, wave, y, path [[x, z, wait]], pets [ids] */
  add(x, z, yaw, o) {
    const p = { x, z, y: 0, yaw, sp: 0, st: 0, seed: Math.random() * 9, leg: 0, wait: 0, trail: [], ...o, pets: [] }, i = this.list.push(p) - 1; const set = (m, k, c) => m.setColorAt(k, C.set(c)); set(this.body, i, p.shirt); set(this.head, i, p.skin); for (const s of [0, 1]) { set(this.arm, i * 2 + s, p.shirt); set(this.hand, i * 2 + s, p.skin); set(this.leg, i * 2 + s, p.pants); }
    if (p.hat) { p.cap = new T.Mesh(hatGeo(p.hat), hatM); p.cap.castShadow = true; p.cap.matrixAutoUpdate = false; this.S.add(p.cap); } if (p.name) this.S.add(p.name); (o.pets || []).forEach(id => this.give(p, id)); return p;
  }
  give(p, id) { const P = buddy(id), k = p.pets.length + 1; P.root.scale.setScalar(0.82); const q = { P, x: p.x - Math.sin(p.yaw) * 1.5 * k, z: p.z - Math.cos(p.yaw) * 1.5 * k, yaw: p.yaw, st: 0, sp: 0, hop: 0, idle: 0 }; P.blob = new T.Mesh(new T.PlaneGeometry(1.25, 1.25).rotateX(-PI / 2), blob); this.S.add(P.root, P.blob); p.pets.push(q); return q; }
  drop(p) { for (const q of p.pets) { this.S.remove(q.P.root, q.P.blob); q.P.root.traverse(o => o.isMesh && o.geometry.dispose()); } p.pets = []; }
  update(t, dt, busy) {
    const N = this.list.length; for (const k of ['body', 'head', 'face']) this[k].count = N; for (const k of ['arm', 'hand', 'leg']) this[k].count = N * 2;
    this.list.forEach((p, i) => {
      if (p.path && dt) { if (p.wait > 0) { p.wait -= dt; p.sp = 0; } else { const [x, z, w = 0] = p.path[p.leg], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); p.yaw = turn(p.yaw, Math.atan2(dx, dz), dt * 5); p.sp = 2.3; p.x += Math.sin(p.yaw) * p.sp * dt; p.z += Math.cos(p.yaw) * p.sp * dt; if (d < 0.5) { p.leg = (p.leg + 1) % p.path.length; p.wait = w; } } }
      p.st += p.sp * dt * 2.1; const w = Math.min(1, p.sp / 2.2), sw = Math.sin(p.st) * w, br = Math.sin(t * 2 + p.seed) * 0.02 * (1 - w), y = p.y + Math.abs(Math.cos(p.st)) * 0.06 * w, L = p.hide ? 0 : 1;
      const base = new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x, y, p.z); if (!L) base.scale(new T.Vector3(0, 0, 0)); const put = (m, k, px, py, rx, rz = 0, ry = 0) => { A.makeRotationFromEuler(E.set(rx, ry, rz)).setPosition(px, py, 0); m.setMatrixAt(k, B.multiplyMatrices(base, A)); };
      put(this.body, i, 0, 1.35 + br * 0.5, w * 0.05); const lk = Math.sin(t * 0.7 + p.seed) * 0.35 * (1 - w); put(this.head, i, 0, 1.82 + br, 0, 0, lk); if (p.cap) { p.cap.visible = !!L; A.makeTranslation(0, 0.54, 0).scale(O.scale.setScalar(2.1)); p.cap.matrix.multiplyMatrices(B, A); p.cap.matrixWorldNeedsUpdate = true; } this.head.getMatrixAt(i, B); this.face.setMatrixAt(i, B);
      for (const s of [0, 1]) { const q = s ? 1 : -1, wv = p.wave && s ? 1 : 0, a = wv ? -2.75 : -q * sw * 0.75, z = wv ? 0.25 + Math.sin(t * 7 + p.seed) * 0.22 : q * (0.04 + br); put(this.arm, i * 2 + s, q * 0.615, 1.71 + br, a, z); put(this.hand, i * 2 + s, q * 0.615, 1.71 + br, a, z); put(this.leg, i * 2 + s, q * 0.215, 0.87, q * sw * 0.8); }
      if (p.name) { p.name.visible = !!L; p.name.position.set(p.x, y + (p.hat ? 3.15 : 2.72), p.z); }
      const T0 = p.trail, last = T0[0]; if (!last || Math.hypot(p.x - last[0], p.z - last[1]) > 0.12) { T0.unshift([p.x, p.z]); if (T0.length > 160) T0.pop(); }
      p.pets.forEach((q, k) => this.pet(p, q, k, t, dt));
    });
    for (const k of ['body', 'head', 'face', 'arm', 'hand', 'leg']) this[k].instanceMatrix.needsUpdate = true;
  }
  pet(p, q, k, t, dt) { // walks where its human walked, a little behind
    let need = 1.45 + k * 1.05, x = p.x, z = p.z; for (const [a, b] of p.trail) { const d = Math.hypot(a - x, b - z); if (need <= d) { const f = need / (d || 1); x += (a - x) * f; z += (b - z) * f; need = 0; break; } need -= d; x = a; z = b; } if (need > 0) { x -= Math.sin(p.yaw) * need; z -= Math.cos(p.yaw) * need; }
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), run = d > 0.12 ? Math.min(7, d * 3.4) : 0; q.sp += (run - q.sp) * Math.min(1, dt * 9); if (d > 9) { q.x = x; q.z = z; } else if (d > 0.01) { const s = Math.min(d, q.sp * dt); q.x += dx / d * s; q.z += dz / d * s; }
    const walk = Math.min(1, q.sp / 1.6), side = k % 2 ? 1 : -1; q.yaw = turn(q.yaw, d > 0.25 ? Math.atan2(dx, dz) : Math.atan2(p.x - q.x, p.z - q.z) + side * 0.25, dt * 8); q.st += dt * (5 + q.sp * 2.6) * (walk > 0.05 ? 1 : 0); q.idle = walk < 0.1 ? q.idle + dt : 0;
    const cy = (q.idle + k * 1.3) % 6.5, j = q.idle > 0.6 && cy < 1 ? Math.sin(cy * PI * 3) ** 2 : 0, pk = q.idle > 1 && cy > 3 && cy < 4.4 ? Math.sin((cy - 3) / 1.4 * PI) * (0.6 + 0.4 * Math.cos(cy * 18)) : 0;
    pose(q.P, { t, walk, step: q.st, look: q.idle > 0 ? Math.sin(t * 0.9 + k) * 0.4 : 0, hop: j * 0.35, flap: j > 0.05 ? 0.8 : walk > 0.95 ? 0.35 : 0, happy: j > 0.05, peck: pk, y: p.y }); const r = q.P.root; r.position.x = q.x; r.position.z = q.z; r.rotation.y = q.yaw; r.visible = q.P.blob.visible = !p.hide; q.P.blob.position.set(q.x, p.y + 0.02, q.z);
  }
}
