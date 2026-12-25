// Efecte: pene, fum, trasoare, firimituri, semne de demascare, valize și grenade.
import * as T from '../vendor/three.module.min.js';
import { merge, paint } from './pigeons.js';
const N = 220, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color();

export class FX {
  constructor(scene) {
    this.scene = scene; this.p = []; this.tr = [];
    const g = new T.PlaneGeometry(0.1, 0.3, 1, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - Math.abs(y) * 4.2)); p.setZ(i, y * y * 1.4); } g.computeVertexNormals();
    this.fe = new T.InstancedMesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide }), N);
    this.sm = new T.InstancedMesh(new T.IcosahedronGeometry(0.2, 1), new T.MeshStandardMaterial({ transparent: true, opacity: 0.85 }), N);
    for (const m of [this.fe, this.sm]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, col.set('#fff')); scene.add(m); }
    this.crumbs = new T.InstancedMesh(new T.IcosahedronGeometry(0.085, 0), new T.MeshStandardMaterial({ color: '#f0c884' }), 60); this.crumbs.count = 0; this.crumbs.frustumCulled = false; scene.add(this.crumbs);
    const c = document.createElement('canvas'); c.width = 96; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#f0343a'; x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(12, 12); x.lineTo(84, 12); x.lineTo(84, 82); x.lineTo(62, 82); x.lineTo(48, 114); x.lineTo(34, 82); x.lineTo(12, 82); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#fff'; x.fillRect(41, 22, 14, 32); x.fillRect(41, 60, 14, 13);
    this.mt = new T.CanvasTexture(c); this.mt.colorSpace = T.SRGBColorSpace; this.marks = [];
    this.flash = new T.Mesh(new T.IcosahedronGeometry(0.2, 0), new T.MeshBasicMaterial({ color: '#fff0a8' })); this.flash.visible = false; scene.add(this.flash);
    this.crates = []; this.bombs = [];
  }
  feathers(x, y, z, n, tint) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3.2; this.p.push({ k: 0, x, y, z, vx: Math.cos(a) * r, vy: 1.5 + Math.random() * 4, vz: Math.sin(a) * r, l: 2.2 + Math.random() * 1.4, t: 0, rx: Math.random() * 6, rz: Math.random() * 6, c: tint || ['#c3cad6', '#8d98ab', '#454c5c', '#eef0f4'][i & 3], s: 0.8 + Math.random() * 0.9 }); }
    this.smoke(x, y, z, 7, '#ffffff', 1.3);
  }
  smoke(x, y, z, n, c, r = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.p.push({ k: 1, x, y, z, vx: Math.cos(a) * r * Math.random() * 2, vy: Math.random() * 1.6 * r, vz: Math.sin(a) * r * Math.random() * 2, l: 0.35 + Math.random() * 0.35, t: 0, rx: 0, rz: 0, c, s: r }); } }
  boom(x, y, z) { this.smoke(x, y + 0.4, z, 22, '#ffb347', 3.2); this.smoke(x, y + 0.3, z, 16, '#ff6a3d', 2.4); this.smoke(x, y + 0.6, z, 16, '#5a5360', 3); }
  tracer(a, b, c = '#fff3b8') {
    const d = v.set(b.x - a.x, b.y - a.y, b.z - a.z).length() || 0.1, m = new T.Mesh(this.tg ||= new T.CylinderGeometry(0.018, 0.018, 1, 5), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
    m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); m.scale.y = d; this.scene.add(m); this.tr.push({ m, t: 0.14 });
    this.flash.position.set(a.x, a.y, a.z); this.flash.visible = true; this.ft = 0.06; this.smoke(b.x, b.y, b.z, 3, '#e9dfd2', 0.5);
  }
  setCrumbs(c) { if (!c) { this.crumbs.count = 0; return; } for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2.8; m4.makeRotationY(a); m4.setPosition(c.x + Math.cos(a) * r, 0.05, c.z + Math.sin(a) * r); this.crumbs.setMatrixAt(i, m4); } this.crumbs.count = 60; this.crumbs.instanceMatrix.needsUpdate = true; }
  addCrate(c) {
    const P = [], ad = (g, x, y, z, k) => { g.translate(x, y, z); P.push(paint(g, k)); };
    ad(new T.BoxGeometry(1, 0.66, 0.5), 0, 0.33, 0, '#b0683c'); ad(new T.BoxGeometry(0.1, 0.68, 0.52), 0.3, 0.33, 0, '#f1d9a4'); ad(new T.BoxGeometry(0.1, 0.68, 0.52), -0.3, 0.33, 0, '#f1d9a4'); ad(new T.BoxGeometry(0.34, 0.09, 0.1), 0, 0.72, 0, '#3a2a28');
    c.mesh = new T.Mesh(merge(P), new T.MeshStandardMaterial({ vertexColors: true })); c.mesh.castShadow = true;
    const Q = [], g = new T.SphereGeometry(1.5, 12, 6, 0, 6.3, 0, 1.25); g.translate(0, 2.1, 0); paint(g, (x, y, z) => col.set(((Math.atan2(x, z) + 3.15) / 0.785 | 0) & 1 ? '#ff5a4d' : '#fff6ea').clone()); Q.push(g);
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const r = new T.CylinderGeometry(0.012, 0.012, 2.2, 4); r.rotateZ(-a * 0.42); r.rotateX(b * 0.42); r.translate(a * 0.5, 1.6, b * 0.5); Q.push(paint(r, '#ffffff')); }
    c.para = new T.Mesh(merge(Q), new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })); c.para.castShadow = true; c.mesh.add(c.para); this.scene.add(c.mesh); this.crates.push(c);
  }
  dropCrate(c) { this.scene.remove(c.mesh); this.crates = this.crates.filter(o => o !== c); }
  addBomb(b) { b.mesh = new T.Mesh(this.bg ||= merge([paint(new T.IcosahedronGeometry(0.17, 1), '#3e5a3a'), paint(new T.CylinderGeometry(0.05, 0.05, 0.14, 8).translate(0, 0.2, 0), '#d9c36a')]), new T.MeshStandardMaterial({ vertexColors: true })); b.mesh.castShadow = true; this.scene.add(b.mesh); this.bombs.push(b); }
  dropBomb(b) { this.scene.remove(b.mesh); this.bombs = this.bombs.filter(o => o !== b); }
  update(dt, birds, cam, time, me) {
    let f = 0, s = 0;
    for (const p of this.p) {
      p.t += dt; const k = p.t / p.l;
      if (p.k === 0) { p.vy -= dt * (p.vy > -0.7 ? 7 : 0); const d = Math.exp(-dt * 2.2); p.vx *= d; p.vz *= d; if (p.y > 0.04) { p.x += p.vx * dt + Math.sin(p.t * 5 + p.rx) * dt * 0.6; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += dt * 3; } if (f < N) { e.set(p.rx, p.rz, p.rx * 0.7); const z = p.s * Math.min(1, (1 - k) * 4); this.fe.setMatrixAt(f, m4.compose(v.set(p.x, Math.max(0.04, p.y), p.z), q.setFromEuler(e), s3.set(z, z, z))); this.fe.setColorAt(f++, col.set(p.c)); } }
      else { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (s < N) { const z = p.s * Math.sin(Math.min(1, k * 1.2 + 0.15) * 3.14) + 0.01; this.sm.setMatrixAt(s, m4.compose(v.set(p.x, p.y, p.z), q.identity(), s3.set(z, z, z))); this.sm.setColorAt(s++, col.set(p.c)); } }
    }
    this.p = this.p.filter(p => p.t < p.l);
    this.fe.count = f; this.sm.count = s; for (const m of [this.fe, this.sm]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    for (const t of this.tr) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t * 6); if (t.t <= 0) { this.scene.remove(t.m); t.m.material.dispose(); } } this.tr = this.tr.filter(t => t.t > 0);
    if (this.flash.visible) { this.ft -= dt; this.flash.rotation.y += 1; if (this.ft <= 0) this.flash.visible = false; }
    let i = 0;
    for (const b of birds) if (b.alive && b.exposed > 0 && b !== me && !b.hidden) {
      const m = this.marks[i] ||= (() => { const o = new T.Sprite(new T.SpriteMaterial({ map: this.mt, depthTest: false, fog: false })); o.renderOrder = 9; this.scene.add(o); return o; })();
      const d = Math.hypot(b.x - cam.x, b.z - cam.z), k = 0.3 + d * 0.03; m.visible = true; m.position.set(b.x, b.y + 1.55 + k * 0.4 + Math.sin(time * 7) * 0.06, b.z); m.scale.set(k * 0.75, k, 1); i++;
    }
    for (; i < this.marks.length; i++) this.marks[i].visible = false;
    for (const c of this.crates) { c.mesh.position.set(c.x, c.y, c.z); c.para.visible = c.y > 0.01; c.mesh.rotation.y = c.y > 0.01 ? Math.sin(time) * 0.4 : 0.4; }
    for (const b of this.bombs) { b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += dt * 9; const z = 1 + Math.max(0, Math.sin(b.t * 18)) * 0.25; b.mesh.scale.set(z, z, z); }
  }
  clear() { for (const c of [...this.crates]) this.dropCrate(c); for (const b of [...this.bombs]) this.dropBomb(b); for (const t of this.tr) this.scene.remove(t.m); this.tr = []; this.p = []; this.setCrumbs(null); for (const m of this.marks) m.visible = false; }
}
