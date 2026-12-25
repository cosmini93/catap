// Modelul porumbelului: geometrii colorate pe vertex, desenate instanțiat (6 apeluri pentru tot stolul).
import * as T from '../vendor/three.module.min.js';
import { birdMaterial } from './look.js';

const C = h => new T.Color(h);
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

// Lipește mai multe geometrii într-una singură, păstrând normalele și culorile.
export function merge(list) {
  const pos = [], nor = [], col = [], mt = [];
  for (let g of list) {
    const k = g.userData.mat || 0;
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      c ? col.push(c.getX(i), c.getY(i), c.getZ(i)) : col.push(1, 1, 1); mt.push(k);
    }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3)); out.setAttribute('mat', new T.Float32BufferAttribute(mt, 1));
  return out;
}

export function box(w, h, d, c = Math.min(0.07, w * 0.22, h * 0.22, d * 0.22)) { // cutie cu muchii teșite și normale netede
  const P = [], N = [], H = [w / 2, h / 2, d / 2], pt = (s, a) => s.map((v, i) => v * (H[i] - (i === a ? 0 : c))), nm = (s, a) => s.map((v, i) => i === a ? v : 0);
  const tri = (...q) => { const [a, b, e] = q.map(k => k.p), u = b.map((v, i) => v - a[i]), t = e.map((v, i) => v - a[i]), x = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], m = [0, 1, 2].map(i => q[0].n[i] + q[1].n[i] + q[2].n[i]); if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) q.reverse(); for (const k of q) { P.push(...k.p); N.push(...k.n); } };
  const V = (s, a) => ({ p: pt(s, a), n: nm(s, a) }), S = [-1, 1];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const s of S) { const q = (x, y) => { const v = [0, 0, 0]; v[a] = s; v[b] = x; v[e] = y; return V(v, a); }; tri(q(-1, -1), q(1, -1), q(1, 1)); tri(q(-1, -1), q(1, 1), q(-1, 1)); for (const x of S) { const r = (ax, y) => { const v = [0, 0, 0]; v[a] = s; v[b] = x; v[e] = y; return V(v, ax); }; tri(r(a, -1), r(b, -1), r(b, 1)); tri(r(a, -1), r(b, 1), r(a, 1)); } } }
  for (const x of S) for (const y of S) for (const z of S) tri(V([x, y, z], 0), V([x, y, z], 1), V([x, y, z], 2));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}

export function paint(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), f = typeof fn === 'function' ? fn : null, k = f ? null : C(fn);
  for (let i = 0; i < p.count; i++) {
    const c = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : k;
    a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  return g;
}

function warp(g, fn) {
  const p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

const GREY = C('#8d98ab'), PALE = C('#b9c1cd'), DARK = C('#343a49'), CHEST = C('#8d7c9c'), GREEN = C('#1f8f72'), PLUM = C('#8a3f8f'), HEAD = C('#5c6a80');

function bodyGeo() {
  const b = warp(new T.SphereGeometry(1, 28, 20), v => {
    const back = Math.max(0, -v.z);
    const w = 0.33 * (1 - 0.45 * back * back), h = 0.31 * (1 - 0.42 * back);
    v.set(v.x * w, v.y * h + 0.04 * back + 0.1 * Math.max(0, v.z), v.z * (v.z < 0 ? 0.56 : 0.42));
  });
  paint(b, (x, y, z) => {
    let c = mix(GREY, PALE, (y + 0.05) * 1.6 - z * 0.3);
    if (z > 0.08) c = mix(c, CHEST, (z - 0.08) * 3.4);
    if (z < -0.3) c = mix(c, PALE, 0.5);
    return c;
  });
  const t = warp(new T.BoxGeometry(1, 1, 1, 4, 1, 5), v => {
    const l = 0.5 - v.z;
    v.set(v.x * (0.16 + 0.15 * l), v.y * 0.05 - Math.abs(v.x) * 0.05 + 0.05 - l * 0.05, -0.42 - l * 0.42);
  });
  paint(t, (x, y, z) => z < -0.74 ? DARK : z < -0.7 ? PALE : GREY);
  const g = merge([b, t]);
  g.rotateX(-0.2);
  return g;
}

function headGeo() { // originea e la baza gâtului
  const neck = new T.CylinderGeometry(0.112, 0.262, 0.5, 20, 9, true);
  warp(neck, v => { const f = Math.max(0, 0.02 - v.y) * 1.1; v.x *= 1 - f * 0.35; v.z *= 1 - f * 0.5; v.y += 0.085; v.z += 0.1 * (v.y - 0.05) - 0.03; });
  paint(neck, (x, y, z) => {
    const s = Math.sin(y * 15 + z * 7) * 0.5 + 0.5;
    return mix(CHEST, mix(mix(PLUM, GREEN, s), HEAD, (y - 0.22) * 9), (y + 0.13) * 7);
  });
  const sk = warp(new T.SphereGeometry(0.16, 20, 16), v => { v.z *= 1.14; v.y = v.y * 0.98 + 0.37; v.z += 0.06; });
  paint(sk, HEAD);
  const beak = warp(new T.ConeGeometry(0.055, 0.22, 8), v => { const y = v.y; v.y = v.z * 0.9 + 0.345 - (y + 0.08) * 0.25; v.z = y + 0.31; });
  paint(beak, '#5b4d55');
  const cere = new T.SphereGeometry(0.034, 8, 6); cere.scale(1.1, 0.62, 1); cere.translate(0, 0.374, 0.246); paint(cere, '#f1ece6');
  const parts = [neck, sk, beak, cere];
  for (const s of [-1, 1]) {
    const w = new T.SphereGeometry(0.054, 10, 8); w.scale(0.45, 1, 1); w.translate(s * 0.139, 0.405, 0.1); parts.push(paint(w, '#a9b0b8'));
    const gl = new T.SphereGeometry(0.009, 6, 5); gl.translate(s * 0.172, 0.417, 0.113); parts.push(paint(gl, '#ffffff'));
    const e = new T.SphereGeometry(0.046, 10, 8); e.scale(0.5, 1, 1); e.translate(s * 0.142, 0.405, 0.1); paint(e, '#ff8a1f');
    const p = new T.SphereGeometry(0.024, 8, 6); p.scale(0.5, 1, 1); p.translate(s * 0.162, 0.405, 0.104); paint(p, '#120c10');
    parts.push(e, p);
  }
  return merge(parts);
}

function wingGeo(s) { // originea e la umăr
  const g = warp(new T.SphereGeometry(1, 14, 12), v => {
    const back = Math.max(0, -v.z);
    v.set(v.x * 0.055 * (1 - back * 0.5) , v.y * 0.21 * (1 - 0.72 * back * back), v.z * 0.44);
    v.z -= 0.3; v.y -= 0.05 + back * -0.03;
  });
  paint(g, (x, y, z) => {
    if (z < -0.6) return DARK;
    const d = -z + y * 0.55;
    if ((d > 0.34 && d < 0.4) || (d > 0.46 && d < 0.52)) return DARK;
    return mix(PALE, GREY, 0.25 + d);
  });
  // pene lungi, așezate în evantai spre coadă
  const parts = [g];
  for (let i = 0; i < 5; i++) { const f = warp(new T.SphereGeometry(1, 8, 6), v => { v.set(v.x * 0.014, v.y * 0.04, v.z * 0.25); }); f.rotateX(0.05 + i * 0.05); f.translate(s * (0.012 + i * 0.006), 0.03 - i * 0.042, -0.62 + i * 0.045); paint(f, (x, y, z) => mix(DARK, GREY, (z + 0.72) * 3)); parts.push(f); }
  return merge(parts);
}

function legGeo() { // originea la șold
  const L = '#e2574f', up = new T.CylinderGeometry(0.032, 0.026, 0.3, 6); up.translate(0, -0.14, 0); paint(up, L);
  const parts = [up];
  for (const a of [-0.55, 0, 0.55, Math.PI]) {
    const t = new T.BoxGeometry(0.032, 0.022, a > 3 ? 0.08 : 0.15); t.translate(0, 0, a > 3 ? 0.04 : 0.075);
    t.rotateY(a); t.translate(0, -0.285, 0); paint(t, L); parts.push(t);
  }
  return merge(parts);
}

function gunGeo() {
  const m = '#3b3f4a', parts = [];
  const add = (g, x, y, z, c) => { g.translate(x, y, z); parts.push(paint(g, c)); };
  const br = new T.CylinderGeometry(0.028, 0.028, 0.32, 8); br.rotateX(Math.PI / 2); add(br, 0, 0.05, 0.22, m);
  const cy = new T.CylinderGeometry(0.058, 0.058, 0.12, 8); cy.rotateX(Math.PI / 2); add(cy, 0, 0.03, 0.03, '#6b7180');
  add(new T.BoxGeometry(0.045, 0.09, 0.2), 0, 0.03, 0, m);
  const gr = new T.BoxGeometry(0.05, 0.17, 0.075); gr.rotateX(0.35); add(gr, 0, -0.08, -0.1, '#8a4b2a');
  add(new T.BoxGeometry(0.012, 0.03, 0.02), 0, 0.09, 0.36, '#ff5a45');
  return merge(parts);
}

function sniperGeo() {
  const parts = [], add = (g, x, y, z, c) => { g.translate(x, y, z); parts.push(paint(g, c)); };
  const br = new T.CylinderGeometry(0.022, 0.026, 0.75, 8); br.rotateX(Math.PI / 2); add(br, 0, 0.05, 0.45, '#2f333d');
  add(new T.BoxGeometry(0.06, 0.09, 0.42), 0, 0.02, -0.02, '#8a4b2a');
  const st = new T.BoxGeometry(0.055, 0.14, 0.2); st.rotateX(0.2); add(st, 0, -0.03, -0.28, '#8a4b2a');
  const sc = new T.CylinderGeometry(0.035, 0.035, 0.24, 8); sc.rotateX(Math.PI / 2); add(sc, 0, 0.13, 0.05, '#1c1f26');
  return merge(parts);
}

// Pălăriile stau cu originea pe creștet.
export const HATS = [
  { id: 'fedora', name: 'Fedora', need: 0 },
  { id: 'chipiu', name: 'Chipiu de gară', need: 5 },
  { id: 'caciula', name: 'Căciulă', need: 12 },
  { id: 'joben', name: 'Joben', need: 25 },
  { id: 'coif', name: 'Coif de ziar', need: 45 },
  { id: 'coroana', name: 'Coroană', need: 80 },
];
export function hatGeo(id) {
  const parts = [], add = (g, y, c) => { g.translate(0, y, 0); parts.push(paint(g, c)); };
  const cyl = (a, b, h, n = 18) => new T.CylinderGeometry(a, b, h, n);
  if (id === 'fedora') {
    const br = warp(cyl(0.27, 0.27, 0.025, 22), v => { v.y += Math.abs(v.x) * 0.16 - Math.max(0, v.z) * 0.12; }); add(br, 0, '#4a3b36');
    const cr = warp(cyl(0.13, 0.165, 0.18), v => { if (v.y > 0) v.y -= (0.13 - Math.abs(v.x)) * 0.35; }); add(cr, 0.1, '#5a4842');
    add(cyl(0.17, 0.172, 0.045), 0.035, '#e2473c');
  } else if (id === 'chipiu') {
    add(cyl(0.17, 0.165, 0.1), 0.04, '#24346b'); add(cyl(0.225, 0.18, 0.07), 0.12, '#c8372f'); add(cyl(0.172, 0.172, 0.025), 0.02, '#f3c64b');
    const v = new T.BoxGeometry(0.24, 0.018, 0.12); v.rotateX(0.35); v.translate(0, 0, 0.2); add(v, 0, '#15171d');
  } else if (id === 'caciula') {
    add(warp(new T.SphereGeometry(0.19, 16, 10, 0, 6.3, 0, 1.6), v => { v.y *= 1.25; }), 0.02, '#d8473d'); add(new T.TorusGeometry(0.17, 0.05, 8, 18).rotateX(Math.PI / 2), 0.02, '#f6efe2');
    add(new T.SphereGeometry(0.065, 10, 8), 0.29, '#f6efe2');
  } else if (id === 'joben') {
    add(cyl(0.27, 0.27, 0.022, 22), 0, '#1d1c24'); add(cyl(0.18, 0.16, 0.32), 0.16, '#24232d'); add(cyl(0.165, 0.163, 0.06), 0.045, '#14806f');
  } else if (id === 'coif') {
    const c = new T.ConeGeometry(0.24, 0.3, 4, 1); c.rotateY(Math.PI / 4); c.scale(0.62, 1, 1.15); add(c, 0.12, '#f2efe6');
    const b = new T.BoxGeometry(0.24, 0.07, 0.42); add(b, 0.0, '#dcd7c9');
  } else {
    add(cyl(0.18, 0.165, 0.1, 18), 0.04, '#f3b92f');
    for (let i = 0; i < 6; i++) { const s = new T.ConeGeometry(0.045, 0.13, 6), a = i / 6 * 6.283; s.translate(Math.sin(a) * 0.15, 0.14, Math.cos(a) * 0.15); parts.push(paint(s, i % 2 ? '#f3b92f' : '#ffd766')); }
  }
  // ochelari de soare pentru toți agenții demascați
  for (const s of [-1, 1]) { const l = new T.BoxGeometry(0.025, 0.085, 0.13); l.scale(1.3, 1.15, 1.1); l.translate(s * 0.178, -0.115, 0.05); parts.push(paint(l, '#0d0d12')); }
  const bar = new T.BoxGeometry(0.37, 0.03, 0.03); bar.translate(0, -0.08, 0.125); parts.push(paint(bar, '#0d0d12'));
  return merge(parts);
}

export const PLUMAGE = [[1, 1, 1], [0.95, 1, 1.08], [0.62, 0.64, 0.7], [1.12, 0.9, 0.78], [1.42, 1.4, 1.38], [0.82, 0.86, 0.95], [1.1, 1.08, 1.05], [0.78, 0.62, 0.55]];

const M = () => new T.Matrix4();
const base = M(), loc = M(), tmp = M(), e = new T.Euler(), q = new T.Quaternion(), pv = new T.Vector3(), sv = new T.Vector3(), HID = M().makeScale(0, 0, 0);
function trs(m, x, y, z, rx, ry, rz, s = 1) { e.set(rx, ry, rz, 'YXZ'); q.setFromEuler(e); return m.compose(pv.set(x, y, z), q, sv.set(s, s, s)); }

export class FlockMesh {
  constructor(scene, max) {
    this.max = max;
    const M = { body: birdMaterial('body'), head: birdMaterial('head'), wing: birdMaterial('wing'), plain: birdMaterial('plain') };
    const mk = (g, col, mat = M.plain) => {
      const m = new T.InstancedMesh(g, mat, max); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true;
      if (col) m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3);
      scene.add(m); return m;
    };
    this.body = mk(bodyGeo(), 1, M.body); this.head = mk(headGeo(), 1, M.head); this.wl = mk(wingGeo(-1), 1, M.wing); this.wr = mk(wingGeo(1), 1, M.wing);
    this.ll = mk(legGeo()); this.lr = mk(legGeo());
    this.gun = mk(gunGeo()); this.rifle = mk(sniperGeo());
    this.all = [this.body, this.head, this.wl, this.wr, this.ll, this.lr, this.gun, this.rifle];
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(20,14,24,.62)'); gr.addColorStop(0.55, 'rgba(20,14,24,.3)'); gr.addColorStop(1, 'rgba(20,14,24,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    this.blob = new T.InstancedMesh(new T.PlaneGeometry(1.15, 1.45).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), max); this.blob.frustumCulled = false; this.blob.renderOrder = 1; scene.add(this.blob); this.all.push(this.blob);
    this.hats = {};
    for (const h of HATS) { const m = mk(hatGeo(h.id)); this.hats[h.id] = m; this.all.push(m); }
  }
  // b: {x,y,z,yaw,scale,peck,bob,headYaw,flap,air,step,bow,gun,weapon,hat,color,alive,tilt}
  update(birds) {
    let n = 0;
    for (const b of birds) {
      if (b.hidden || n >= this.max) continue;
      const s = b.scale || 1, air = b.air || 0, peck = b.peck || 0, bow = b.bow || 0;
      const sq = b.squash || 0;
      const gy = b.gy ?? b.y, bs = Math.max(0.01, 1 - (b.y - gy) * 0.3); trs(base, b.x, gy + 0.025, b.z, 0, b.yaw, 0, s * bs); this.blob.setMatrixAt(n, base);
      trs(base, b.x, b.y, b.z, 0, b.yaw, 0, s);
      // corp
      trs(loc, 0, 0.53 - peck * 0.05 - bow * 0.06 + Math.abs(Math.sin(b.step)) * 0.018 + sq, 0, peck * 0.42 + bow * 0.24 + air * 0.12, 0, (b.sway || 0));
      const body = tmp.multiplyMatrices(base, loc).clone();
      this.body.setMatrixAt(n, body);
      // cap: se retrage și împinge înainte la fiecare pas
      trs(loc, 0, 0.13, 0.27 + (b.bob || 0) * 0.075, peck * 1.45 + bow * 0.55 - 0.05, b.headYaw || 0, 0, 1 + bow * 0.12);
      const head = new T.Matrix4().multiplyMatrices(body, loc);
      this.head.setMatrixAt(n, head);
      // aripi
      const f = b.flap || 0, fa = Math.sin(b.flapT || 0) * f;
      for (const [m, sd] of [[this.wl, -1], [this.wr, 1]]) {
        trs(loc, sd * (0.27 + f * 0.05), 0.1, 0.16, -0.12 - f * 0.1, sd * -f * 0.35, sd * (f * 1.35 + fa * 1.1));
        m.setMatrixAt(n, tmp.multiplyMatrices(body, loc));
      }
      // picioare
      const w = Math.sin(b.step) * 0.6 * (b.walk || 0);
      trs(loc, -0.11, 0.3, 0.02, air ? 1.1 : w, 0, 0); this.ll.setMatrixAt(n, tmp.multiplyMatrices(base, loc));
      trs(loc, 0.11, 0.3, 0.02, air ? 1.1 : -w, 0, 0); this.lr.setMatrixAt(n, tmp.multiplyMatrices(base, loc));
      // armă și pălărie
      const g = b.gun || 0;
      trs(loc, 0.3, 0.02 - (1 - g) * 0.2, 0.42 - (b.kick || 0) * 0.12, 0.2 - (b.aimPitch || 0) - (b.kick || 0) * 0.6, 0, 0, g * 1.15);
      const gm = tmp.multiplyMatrices(body, loc);
      this.gun.setMatrixAt(n, g > 0.02 && b.weapon !== 'sniper' ? gm : HID);
      this.rifle.setMatrixAt(n, g > 0.02 && b.weapon === 'sniper' ? gm : HID);
      for (const id in this.hats) {
        const on = b.hat === id && (b.hatOn || 0) > 0.02;
        if (on) { trs(loc, 0, 0.52 + (1 - b.hatOn) * 0.5, 0.045, -0.08, (1 - b.hatOn) * 4, 0, 0.3 + 0.75 * b.hatOn); this.hats[id].setMatrixAt(n, tmp.multiplyMatrices(head, loc)); }
        else this.hats[id].setMatrixAt(n, HID);
      }
      const c = PLUMAGE[b.color % PLUMAGE.length];
      for (const m of [this.body, this.head, this.wl, this.wr]) m.instanceColor.setXYZ(n, c[0], c[1], c[2]);
      n++;
    }
    for (const m of this.all) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
