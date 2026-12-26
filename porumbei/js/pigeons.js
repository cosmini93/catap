// Porumbelul: o singură piele modelată; aripile, coada, gâtul și picioarele se mișcă în shader. Tot stolul = două plase, aproape și departe.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, sculpt, box, warp, hex } from './geo.js';
import { body as trunk, wing, open, tail, UV } from './bird.js';
import { birdMaterial, worldMaterial, PLUMAGE, RINGS } from './look.js';
import { feathers } from './assets.js';
export { PLUMAGE, RINGS }; export const need = feathers; // poza cu pene, adusă o singură dată

// ---- pielea: fiecare bucată are locul ei în poza cu pene (aU = coordonate în poză, bucata, cât urmează capul) ----
const at = (g, x, y, z) => g.translate(x, y, z), tag = (g, part, w = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4 + 2] = part; a[i * 4 + 3] = w; } g.setAttribute('aU', new T.BufferAttribute(a, 4)); return g; };
const atlas = (r, x, y) => [(r[0] + 0.5 + x * (r[2] - 1)) / 1024, (r[1] + 0.5 + y * (r[3] - 1)) / 1024];
function grid(nu, nv, loop, fn, flip) { // fn(i, j) → [poziție, poziție a doua, coordonate în poză, bucata, greutate]
  const P = [], O = [], M = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j < (loop ? nv : nv + 1); j++) { const [p, o, t, part, w] = fn(i, j); P.push(...p); O.push(...(o || p)); M.push(...t, part, w); }
  const m = loop ? nv : nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = a + m, d = b + m; I.push(...(flip ? [a, b, c, b, d, c] : [a, c, b, b, c, d])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new T.Float32BufferAttribute(O, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(M, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const LEG = [0.088, -0.07], tube = (pts, n) => { // [y, z, rază, înălțime relativă] de sus în jos
  const P = [], I = []; pts.forEach(([x, y, z, r, e = 1]) => { for (let j = 0; j < n; j++) { const a = j / n * 6.2832; P.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r * e); } }); for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
function skin(near) {
  const parts = [], [S, A] = near ? [44, 28] : [18, 14], pi = Math.PI;
  parts.push(grid(S, A, true, (i, j) => { const s = i / S, a = j / A * 2 * pi, f = a > pi ? 2 * pi - a : a, p = trunk(s, f); return [[a > pi ? -p[0] : p[0], p[1], p[2]], 0, atlas(UV.body, f / pi, s), 0, s]; }, true));
  const F = near ? [24, 9] : [9, 4], O = near ? [18, 6] : [8, 3], C = near ? [6, 14] : [3, 6];
  for (const sd of [-1, 1]) {
    parts.push(grid(...F, false, (i, j) => { const u = i / F[0], v = j / F[1], p = wing(u, v); return [[p[0] * sd, p[1], p[2]], 0, atlas(UV.wing, v, u), sd < 0 ? 2 : 3, u]; }, sd > 0));
    parts.push(grid(...O, false, (i, j) => { const u = i / O[0], v = j / O[1], p = open(u, v); return [[p[0] * sd, p[1], p[2]], 0, atlas(UV.open, u, v), sd < 0 ? 9 : 10, u]; }, sd < 0));
  }
  parts.push(grid(...C, false, (i, j) => { const v = i / C[0], q = j / C[1] * 2 - 1, k = Math.abs(q), sg = Math.sign(q), a = tail(k, v, 0), b = tail(k, v, 1); return [[a[0] * sg, a[1], a[2]], [b[0] * sg, b[1], b[2]], atlas(UV.tail, v, k), 4, v]; }, true));
  // cioc și ceară
  const bk = near ? sculpt([{ a: [0, 1.016, 0.452], b: [0, 1.0065, 0.516], r: 0.0185, q: 0.0108, c: '#3a383c', k: 0.02 }, { a: [0, 1.0065, 0.514], b: [0, 0.9885, 0.5405], r: 0.0102, q: 0.0036, c: '#2e2c30', k: 0.014 }, { a: [0, 0.998, 0.452], b: [0, 0.9905, 0.517], r: 0.0145, q: 0.0052, c: '#4d474a', k: 0.003 }, { p: [0.0078, 1.0275, 0.4785], r: [0.0092, 0.0078, 0.0155], rx: 0.3, m: 1, c: '#d9d5ce', k: 0.004, kc: 0.0025 }], 0.0058)
    : paint(warp(new T.ConeGeometry(0.02, 0.105, 6), v => { const y = v.y; v.y = 1.006 + v.z - (y + 0.05) * 0.2; v.z = y + 0.492; }), (x, y, z) => hex(z < 0.485 && y > 1.008 ? '#d9d5ce' : '#3a383c'));
  parts.push(tag(bk, 1));
  for (const s of [-1, 1]) {
    const e = (r, x, y, z, part, sx, n) => { const g = new T.SphereGeometry(r, near ? n : 6, near ? n * 0.75 | 0 : 5).rotateZ(-pi / 2), p = g.attributes.position, w = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { w[i * 4] = Math.acos(Math.min(1, Math.max(-1, p.getX(i) / r))) / (pi / 2); w[i * 4 + 2] = part; w[i * 4 + 3] = part === 1 ? 0 : 0; } g.setAttribute('aU', new T.BufferAttribute(w, 4)); if (part === 1) paint(g, '#6d7178'); g.scale(sx * s, 1, 1); if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.computeVertexNormals(); } at(g, s * x, y, z); parts.push(g); };
    e(0.0262, 0.0672, 1.056, 0.405, 1, 0.42, 14); e(0.0212, 0.0705, 1.056, 0.4055, 7, 0.46, 16);
    // picioare: coapsa cu puf, fluierul și degetele cu solzi
    const L = s < 0 ? 5 : 6, [lx, lz] = LEG, x = s * lx, col = '#b0525a';
    const th = tube(near ? [[x * 0.86, 0.36, lz - 0.03, 0.075, 1.7], [x * 0.93, 0.29, lz - 0.02, 0.066, 1.5], [x * 0.98, 0.24, lz - 0.014, 0.05, 1.3], [x, 0.205, lz - 0.012, 0.037, 1.2], [x, 0.178, lz - 0.011, 0.029, 1.15], [x, 0.158, lz - 0.01, 0.0235, 1.1], [x, 0.146, lz - 0.01, 0.0175, 1.1]] : [[x * 0.9, 0.32, lz - 0.02, 0.066, 1.5], [x, 0.21, lz - 0.012, 0.037, 1.2], [x, 0.148, lz - 0.01, 0.019, 1.05]], near ? 14 : 6), n = th.attributes.position.count, u = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const y = th.attributes.position.getY(i), a = Math.atan2(th.attributes.position.getX(i) - x, th.attributes.position.getZ(i) - lz); u.set([...atlas(UV.body, 0.72 + Math.sin(a) * 0.2, 0.62 + (0.36 - y) * 0.9), s < 0 ? 12 : 13, 0], i * 4); } th.setAttribute('aU', new T.BufferAttribute(u, 4)); parts.push(th);
    parts.push(tag(paint(tube(near ? [[x, 0.185, lz - 0.012, 0.018], [x, 0.15, lz - 0.01, 0.0185, 1.15], [x, 0.1, lz - 0.004, 0.0165, 1.1], [x, 0.055, lz, 0.0172, 1.1], [x, 0.03, lz + 0.002, 0.0205, 1.2], [x, 0.012, lz + 0.004, 0.016, 1.2]] : [[x, 0.17, lz - 0.01, 0.0185], [x, 0.02, lz, 0.018]], near ? 9 : 5), col), L));
    for (const [a, l] of [[-0.62, 0.118], [0.03, 0.142], [0.62, 0.112], [pi - 0.2, 0.066]]) {
      const N = near ? 7 : 2, T1 = [], n1 = near ? 7 : 4; for (let i = 0; i <= N; i++) { const t = i / N, k = Math.abs(Math.sin(t * pi * (l > 0.1 ? 3 : 2))); T1.push([t * l, 0.0135 + Math.sin(t * pi) * 0.004 - t * 0.002, (0.0142 - 0.0055 * t) * (near ? 0.86 + 0.18 * (1 - k) : 1)]); }
      const P = [], I = []; T1.forEach(([z, y, r]) => { for (let j = 0; j < n1; j++) { const b = j / n1 * 2 * pi; P.push(Math.cos(b) * r, Math.max(0.001, y + Math.sin(b) * r * 0.92), z); } }); for (let i = 0; i < N; i++) for (let j = 0; j < n1; j++) { const p = i * n1 + j, q = i * n1 + (j + 1) % n1; I.push(p, q, p + n1, q, q + n1, p + n1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.rotateY(a); at(g, x, 0, lz + 0.004); parts.push(tag(paint(g, col), L, 1));
      if (near) { const c = new T.ConeGeometry(0.0072, 0.034, 6); c.rotateX(pi / 2 + 0.32); at(c, 0, 0.0085, l + 0.012); c.rotateY(a); at(c, x, 0, lz + 0.004); parts.push(tag(paint(c, '#2f2a2b'), L, 1)); }
    }
    if (s < 0) parts.push(tag(paint(at(new T.CylinderGeometry(0.0252, 0.0252, 0.038, near ? 14 : 7), x, 0.096, lz - 0.004), '#ffffff'), 8));
  }
  for (const g of parts) if (g.index && !g.attributes.normal) g.computeVertexNormals(); const g = merge(parts, { aO: [3, 0], aU: [4, 0] }); g.deleteAttribute('mat'); return g;
}

// porumbelul în picioare, fără aripile deschise și fără inel: din el se toarnă statuile
export function statue() { const g = skin(true), t = g.attributes.aU, I = g.index.array, o = []; for (let i = 0; i < I.length; i += 3) { const p = t.getZ(I[i]); if (p < 8 || p > 11) o.push(I[i], I[i + 1], I[i + 2]); } g.setIndex(o); return g; }

// ---- arme ----
const cylZ = (a, b, l, n = 12) => new T.CylinderGeometry(a, b, l, n).rotateX(Math.PI / 2);
const M = (g, m) => { g.userData.mat = m; return g; };
function gunGeo() {
  const p = [], add = (g, x, y, z, c, m = 4) => p.push(M(paint(at(g, x, y, z), c), m));
  add(cylZ(0.024, 0.024, 0.27), 0, 0.055, 0.225, '#565c69', 13); add(cylZ(0.03, 0.03, 0.03), 0, 0.055, 0.35, '#3a3f4a', 13); add(cylZ(0.052, 0.052, 0.11, 6), 0, 0.035, 0.04, '#7d8492', 13); for (let i = 0; i < 6; i++) add(cylZ(0.012, 0.012, 0.114, 6), Math.cos(i * 1.047) * 0.036, 0.035 + Math.sin(i * 1.047) * 0.036, 0.04, '#23262e', 13);
  add(box(0.034, 0.03, 0.29), 0, 0.09, 0.15, '#4a505d', 13); add(box(0.04, 0.1, 0.075), 0, 0.03, -0.05, '#565c69', 13); add(box(0.012, 0.03, 0.02), 0, 0.115, 0.33, '#ff5a45', 0); const h = box(0.02, 0.045, 0.03); h.rotateX(-0.5); add(h, 0, 0.1, -0.085, '#3a3f4a', 13);
  const gr = box(0.05, 0.17, 0.07, 0.02); gr.rotateX(0.42); add(gr, 0, -0.07, -0.1, '#9a5a35', 1); const tg = new T.TorusGeometry(0.03, 0.006, 5, 10, 3.4); tg.rotateY(Math.PI / 2); tg.rotateX(2.9); add(tg, 0, -0.012, 0.0, '#3a3f4a', 13);
  return merge(p);
}
function sniperGeo() {
  const p = [], add = (g, x, y, z, c, m = 13) => p.push(M(paint(at(g, x, y, z), c), m));
  add(cylZ(0.017, 0.021, 0.66), 0, 0.055, 0.52, '#3c414c'); add(cylZ(0.03, 0.03, 0.09), 0, 0.055, 0.87, '#2a2e37'); add(box(0.055, 0.075, 0.44, 0.018), 0, 0.02, 0.05, '#8f5432', 1); const st = box(0.05, 0.14, 0.24, 0.02); st.rotateX(0.16); add(st, 0, -0.02, -0.26, '#8f5432', 1); add(box(0.052, 0.16, 0.025, 0.01), 0, -0.035, -0.385, '#2a2528', 7);
  add(cylZ(0.024, 0.024, 0.2), 0, 0.135, 0.06, '#23262e'); add(cylZ(0.036, 0.026, 0.07), 0, 0.135, 0.19, '#23262e'); add(cylZ(0.033, 0.033, 0.012), 0, 0.135, 0.222, '#7fd0ff', 12); add(cylZ(0.03, 0.03, 0.05), 0, 0.135, -0.06, '#23262e'); for (const z of [0, 0.12]) add(box(0.02, 0.05, 0.03), 0, 0.095, z, '#3c414c'); const gr = box(0.045, 0.12, 0.05, 0.015); gr.rotateX(0.35); add(gr, 0, -0.07, -0.1, '#8f5432', 1);
  return merge(p);
}

// ---- pălării: originea e pe creștet, aproximativ 0.3 lățime ----
export const HATS = [ // need = câte pene
  { id: 'fedora', name: 'Fedora', need: 0 }, { id: 'chipiu', name: 'Chipiu de gară', need: 5 }, { id: 'bereta', name: 'Beretă', need: 9 }, { id: 'caciula', name: 'Căciulă', need: 12 }, { id: 'paie', name: 'Pălărie de paie', need: 18 }, { id: 'joben', name: 'Joben', need: 25 }, { id: 'bucatar', name: 'Bucătar', need: 35 },
  { id: 'coif', name: 'Coif de ziar', need: 45 }, { id: 'marinar', name: 'Marinar', need: 55 }, { id: 'detectiv', name: 'Detectiv', need: 66 }, { id: 'coroana', name: 'Coroană', need: 80 }, { id: 'mos', name: 'Moș Crăciun', need: 95 }, { id: 'pilot', name: 'Cască de pilot', need: 110 }, { id: 'vrajitor', name: 'Vrăjitor', need: 130 },
];
const lathe = (pts, n = 28, a = 0, l = Math.PI * 2) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n, a, l);
const visor = (r, w, d, a = 1.1) => warp(lathe([[r, 0.012], [r + w * 0.55, 0.006], [r + w, -0.004], [r + w * 0.98, -0.013], [r + w * 0.5, -0.006], [r, -0.002]], 22, -a, a * 2), v => { const R = Math.hypot(v.x, v.z), f = Math.atan2(v.x, v.z), k = (R - r) / w, n = r + (R - r) * Math.sqrt(Math.max(0.02, 1 - (f / a) ** 2)); v.y -= k * k * d * (0.4 + 0.6 * Math.cos(f)); v.x = Math.sin(f) * n; v.z = Math.cos(f) * n; }); // cozoroc prins de marginea șepcii
export function hatGeo(id) {
  const parts = [], add = (g, y, c, m = 7) => parts.push(M(paint(at(g, 0, y, 0), c), m)), cyl = (a, b, h, n = 24) => new T.CylinderGeometry(a, b, h, n), ball = (r, x, y, z, c, m, sy = 1) => { const g = new T.SphereGeometry(r, 12, 9); g.scale(1, sy, 1); add(at(g, x, 0, z), y, c, m); };
  if (id === 'fedora') {
    const br = lathe([[0.13, 0], [0.2, -0.008], [0.262, 0.006], [0.268, 0.014], [0.262, 0.02], [0.2, 0.008], [0.13, 0.016]], 36); warp(br, v => { v.y += Math.abs(v.x) ** 1.5 * 0.42 - Math.max(0, v.z) ** 1.5 * 0.4; }); add(br, 0, '#6a5145');
    const cr = lathe([[0.158, 0], [0.156, 0.06], [0.148, 0.14], [0.13, 0.172], [0.09, 0.178], [0, 0.172]], 36); warp(cr, v => { if (v.y > 0.1) v.y -= Math.max(0, 0.075 - Math.abs(v.x)) * 0.62 * (v.y - 0.1) / 0.07; if (v.z > 0.06 && v.y > 0.06) v.x *= 1 - (v.z - 0.06) * 2.4; }); add(cr, 0.005, '#755a4c'); add(lathe([[0.1625, 0.004], [0.163, 0.045], [0.157, 0.048]], 36), 0.005, '#d8433a');
  } else if (id === 'chipiu') {
    add(lathe([[0.166, 0], [0.17, 0.085], [0.225, 0.13], [0.222, 0.15], [0.12, 0.166], [0, 0.17]], 32), 0, '#c8372f'); add(lathe([[0.171, 0], [0.175, 0.07], [0.165, 0.075]], 32), 0.004, '#24346b'); add(lathe([[0.175, 0.002], [0.177, 0.018], [0.17, 0.02]], 32), 0.004, '#f3c64b', 13); add(visor(0.158, 0.13, 0.022), 0.008, '#15171d', 12); ball(0.026, 0, 0.09, 0.182, '#f3c64b', 13);
  } else if (id === 'bereta') { const g = new T.SphereGeometry(0.215, 24, 14); g.scale(1, 0.36, 1); g.rotateZ(-0.2); at(g, 0.035, 0, 0.01); add(g, 0.072, '#b3263a'); add(new T.TorusGeometry(0.152, 0.02, 8, 24).rotateX(Math.PI / 2), 0.012, '#8d1c2d'); add(cyl(0.01, 0.014, 0.05, 6), 0.155, '#8d1c2d'); }
  else if (id === 'caciula') { const g = new T.SphereGeometry(0.18, 24, 12, 0, 6.3, 0, 1.7); g.scale(1, 1.28, 1); add(g, 0.03, '#d8473d'); for (const [y, r] of [[0.1, 0.171], [0.16, 0.149]]) add(new T.TorusGeometry(r, 0.012, 6, 24).rotateX(Math.PI / 2), y, '#f6efe2'); add(warp(new T.TorusGeometry(0.168, 0.044, 10, 28).rotateX(Math.PI / 2), v => { v.y *= 1.25 + Math.sin(Math.atan2(v.x, v.z) * 14) * 0.08; }), 0.02, '#f6efe2'); const p = new T.IcosahedronGeometry(0.066, 2); warp(p, v => { v.multiplyScalar(1 + Math.sin(v.x * 90) * Math.sin(v.y * 80) * 0.07); }); add(p, 0.29, '#f6efe2'); }
  else if (id === 'paie') { const b = lathe([[0.14, 0], [0.24, -0.012], [0.3, 0.004], [0.3, 0.012], [0.22, 0.004], [0.14, 0.014]], 36); warp(b, v => { v.y += Math.sin(Math.atan2(v.x, v.z) * 5) * 0.008; }); add(b, 0, '#e8c479', 1); add(lathe([[0.16, 0], [0.152, 0.09], [0.12, 0.13], [0, 0.14]], 30), 0.004, '#edcd86', 1); add(lathe([[0.1645, 0], [0.161, 0.045], [0.155, 0.047]], 30), 0.006, '#2a7de0'); }
  else if (id === 'joben') { const b = lathe([[0.13, 0], [0.24, 0], [0.262, 0.018], [0.256, 0.026], [0.235, 0.012], [0.13, 0.014]], 36); warp(b, v => { v.y += Math.abs(v.x) * 0.1; }); add(b, 0, '#25242d'); add(lathe([[0.158, 0], [0.15, 0.12], [0.165, 0.3], [0.172, 0.31], [0.165, 0.316], [0, 0.314]], 34), 0.004, '#2b2a35'); add(lathe([[0.163, 0], [0.159, 0.06], [0.15, 0.062]], 34), 0.008, '#14907e'); }
  else if (id === 'bucatar') { add(lathe([[0.155, 0], [0.158, 0.1], [0.15, 0.105]], 30), 0, '#f3f1ec'); const g = new T.SphereGeometry(0.215, 28, 16); warp(g, v => { const a = Math.atan2(v.x, v.z), k = 1 + Math.abs(Math.sin(a * 4)) * 0.09; v.x *= k; v.z *= k; v.y *= 0.62; }); add(g, 0.19, '#ffffff'); }
  else if (id === 'coif') { // coif împăturit din ziar
    const foaie = (k, L, W, y0, y1, u, o, nu = 14, nv = 5) => { const g = new T.PlaneGeometry(2, 1, nu, nv); warp(g, v => { const t = v.y + 0.5, y = y0 + (y1 - y0) * t, h = 1 - y / 0.25, q = v.x * u; v.set(q * L * h, y, k * (W * h * (1 - q * q) + o)); }); return g.rotateY(Math.PI / 2); };
    for (const k of [-1, 1]) { add(foaie(k, 0.27, 0.15, 0, 0.246, 1, 0), 0, '#f1ede2', 14); add(foaie(k, 0.285, 0.165, 0, 0.062, 1, 0.004, 14, 1), 0, '#ded7c6', 14); for (let i = 0; i < 4; i++) add(foaie(k, 0.27, 0.15, 0.08 + i * 0.028, 0.09 + i * 0.028, 0.62 - i * 0.05, 0.003, 8, 1), 0, '#77736c', 14); }
  } else if (id === 'marinar') { add(lathe([[0.15, 0], [0.165, 0.09], [0.2, 0.1], [0.198, 0.125], [0.1, 0.14], [0, 0.142]], 30), 0, '#fbfaf6'); add(lathe([[0.168, 0.015], [0.1715, 0.05], [0.16, 0.052]], 30), 0, '#1f3a73'); ball(0.05, 0, 0.15, 0, '#d8323a', 7, 0.8); for (const s of [-1, 1]) { const r = new T.PlaneGeometry(0.035, 0.2, 1, 5); warp(r, v => { v.z = -Math.sin((0.1 - v.y) * 7) * 0.04; }); r.rotateZ(s * 0.12); at(r, s * 0.03, 0, -0.17); add(r, -0.06, '#1f3a73'); } }
  else if (id === 'detectiv') { const g = new T.SphereGeometry(0.18, 26, 12, 0, 6.3, 0, 1.6); g.scale(1, 0.95, 1.05); add(g, 0.0, '#9c7b52'); for (const k of [0, Math.PI]) add(visor(0.17, 0.115, 0.022, 1.2).rotateY(k), 0.0, '#7d6140'); for (let i = 0; i < 6; i++) { const t = new T.TorusGeometry(0.1815, 0.0035, 4, 24, Math.PI); t.scale(1, 0.95, 1); t.rotateY(i * Math.PI / 6); add(t, 0.0, i & 1 ? '#c9a877' : '#6b5236'); } const b = new T.TorusGeometry(0.03, 0.013, 6, 12); b.scale(1.3, 0.8, 1); add(b, 0.182, '#5d4630'); }
  else if (id === 'mos') { const g = new T.ConeGeometry(0.172, 0.42, 24, 10); warp(g, v => { const t = (v.y + 0.21) / 0.42; v.x += t * t * 0.2; v.y -= t * t * t * 0.22; }); add(g, 0.21, '#d5262f'); const t = new T.TorusGeometry(0.162, 0.048, 10, 28).rotateX(Math.PI / 2); warp(t, v => { v.multiplyScalar(1 + Math.sin(v.x * 70) * Math.sin(v.z * 66) * 0.02); }); add(t, 0.018, '#fbf8f2'); const p = new T.IcosahedronGeometry(0.055, 2); at(p, 0.215, 0, 0); add(p, 0.19, '#fbf8f2'); }
  else if (id === 'pilot') { const g = new T.SphereGeometry(0.183, 26, 14, 0, 6.3, 0, 1.9); add(g, -0.02, '#7a4a2c', 1); for (const s of [-1, 1]) { const e = new T.SphereGeometry(0.07, 12, 9); e.scale(0.45, 1.2, 1); at(e, s * 0.17, 0, 0.0); add(e, -0.1, '#5d3822', 1); const l = cyl(0.056, 0.056, 0.03, 18); l.rotateX(Math.PI / 2 - 0.35); at(l, s * 0.065, 0, 0.158); add(l, 0.075, '#c9a24a', 13); const k = cyl(0.045, 0.045, 0.034, 18); k.rotateX(Math.PI / 2 - 0.35); at(k, s * 0.065, 0, 0.16); add(k, 0.075, '#8fd4ea', 12); } { const t = new T.TorusGeometry(0.182, 0.014, 6, 28, 4.5); t.rotateZ(Math.PI / 2 - 2.25); t.rotateX(-Math.PI / 2); add(warp(t, v => { v.y += v.z * 0.12; }), 0.05, '#2a2528'); } }
  else if (id === 'vrajitor') { const b = lathe([[0.12, 0], [0.24, -0.01], [0.3, 0.012], [0.24, 0.006], [0.12, 0.014]], 34); add(b, 0, '#3f3490'); const c = new T.ConeGeometry(0.158, 0.46, 24, 12); warp(c, v => { const t = (v.y + 0.23) / 0.46; v.z -= t * t * 0.13; v.x += Math.sin(t * 5) * 0.022; }); add(c, 0.23, '#4a3da8'); add(lathe([[0.163, 0], [0.152, 0.045], [0.145, 0.046]], 30), 0.004, '#f2c23c'); for (const [x, y, z] of [[0.07, 0.13, 0.095], [-0.075, 0.2, 0.05], [0.03, 0.28, 0.045], [-0.09, 0.1, -0.06], [0.08, 0.2, -0.05]]) { const s = new T.OctahedronGeometry(0.02); s.scale(1, 1.3, 0.5); at(s, x, 0, z); add(s, y, '#ffe27a', 13); } }
  else { const g = lathe([[0.162, 0], [0.172, 0.08], [0.16, 0.08], [0.152, 0.004]], 34); add(g, 0, '#f3b92f', 13); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, s = new T.ConeGeometry(0.046, 0.12, 4); s.scale(1, 1, 0.4); s.rotateY(a); at(s, Math.sin(a) * 0.166, 0, Math.cos(a) * 0.166); add(s, 0.125, '#f7c84a', 13); ball(0.02, Math.sin(a) * 0.17, 0.19, Math.cos(a) * 0.17, '#ffe9a8', 13); ball(0.02, Math.sin(a) * 0.172, 0.04, Math.cos(a) * 0.172, i & 1 ? '#e02b45' : '#2f8dff', 12); } add(new T.SphereGeometry(0.15, 18, 9, 0, 6.3, 0, 1.6).scale(1, 0.7, 1), 0.03, '#b3263a'); }
  return merge(parts);
}
function glassesGeo() { // ochelarii pe care îi pun agenții demascați
  const p = [], add = (g, c, m) => p.push(M(paint(g, c), m));
  for (const s of [-1, 1]) { const l = new T.SphereGeometry(0.043, 18, 12); l.scale(0.26, 0.84, 1.1); l.rotateY(s * -0.2); at(l, s * 0.083, 1.056, 0.414); add(l, '#0c0d13', 12); const r = new T.TorusGeometry(0.0415, 0.0048, 7, 24); r.scale(1.1, 0.86, 1); r.rotateY(Math.PI / 2 - s * 0.2); at(r, s * 0.0885, 1.057, 0.414); add(r, '#c9a24a', 13); const t = box(0.006, 0.0075, 0.15); at(t, s * 0.0855, 1.072, 0.322); add(t, '#c9a24a', 13); }
  const b = new T.TorusGeometry(0.076, 0.0052, 6, 18, 2.2); b.rotateX(Math.PI / 2); b.rotateY(-0.47); at(b, 0, 1.079, 0.398); add(b, '#c9a24a', 13); return merge(p);
}

function keyGeo() { // cheia de întors de pe spatele porumbelului de tablă
  const p = [], add = (g, y) => p.push(M(paint(g.translate(0, y, 0), '#e2b23c'), 13)); add(new T.CylinderGeometry(0.018, 0.022, 0.2, 10), 0.02); add(new T.SphereGeometry(0.036, 10, 8), 0.13); for (const s of [-1, 1]) { const r = new T.TorusGeometry(0.058, 0.02, 7, 18); r.translate(s * 0.074, 0, 0); add(r, 0.15); } return merge(p);
}

// ---- stolul ----
const V = (x, y, z) => new T.Vector3(x, y, z), m1 = new T.Matrix4(), m2 = new T.Matrix4(), root = new T.Matrix4(), body = new T.Matrix4(), head = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), pv = V(), sv = V(), HID = new T.Matrix4().makeScale(0, 0, 0), ONE = V(1, 1, 1);
const trs = (m, x, y, z, rx, ry, rz, s = 1) => { e.set(rx, ry, rz, 'YXZ'); return m.compose(pv.set(x, y, z), q.setFromEuler(e), sv.set(s, s, s)); };
const about = (m, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return m.set(1, 0, 0, 0, 0, c, -s, y - c * y + s * z, 0, s, c, z - s * y - c * z, 0, 0, 0, 1); }; // rotație pe X în jurul punctului (y, z)
let blobT;
function blobTex() { if (blobT) return blobT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(12,12,13,.72)'); g.addColorStop(0.5, 'rgba(12,12,13,.34)'); g.addColorStop(1, 'rgba(12,12,13,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return blobT = new T.CanvasTexture(c); }

export class FlockMesh {
  constructor(scene, max) {
    this.max = max; const mat = birdMaterial(), dep = birdMaterial(true), I = (g, m, o = {}) => { const k = new T.InstancedMesh(g, m, max); k.frustumCulled = false; k.castShadow = k.receiveShadow = true; k.count = 0; Object.assign(k, o); scene.add(k); return k; };
    this.lod = [skin(true), skin(false)].map(g => { for (const n of ['iA', 'iB', 'iC', 'iD', 'iE']) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)); return I(g, mat, { customDepthMaterial: dep }); });
    const pm = this.pm = worldMaterial({ prop: true, k: 5 }), hm = this.hm = worldMaterial({ prop: true, k: 5 }); hm.side = T.DoubleSide;
    this.gun = I(gunGeo(), pm); this.rifle = I(sniperGeo(), pm); this.glass = I(glassesGeo(), pm); this.key = I(keyGeo(), pm); this.hats = {}; for (const h of HATS) this.hats[h.id] = null; this.mkHat = id => this.hats[id] ||= I(hatGeo(id), hm);
    this.blob = I(new T.PlaneGeometry(0.95, 1.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { castShadow: false, renderOrder: 1 });
  }
  get tris() { return this.lod.reduce((s, m) => s + m.geometry.index.count / 3 * m.count, 0); }
  // b: {x,y,z,yaw,scale,peck,bob,headYaw,flap,flapT,air,step,walk,bow,gun,weapon,hat,color,ring,seed,alive,sway,drop,preen}
  update(birds, cam, time = 0, near = 9) {
    const n = [0, 0], cnt = {}; let bl = 0; const put = (m, k, a) => { const c = cnt[k] || 0; m.setMatrixAt(c, a); cnt[k] = c + 1; };
    for (const b of birds) {
      if (b.hidden || bl >= this.max) continue;
      const s = b.scale || 1, air = b.air || 0, peck = b.peck || 0, bow = b.bow || 0, fl = b.flap || 0, pr = b.preen || 0, gun = b.gun || 0, drop = (b.drop || 0) - bow * 0.03 - peck * 0.035 + Math.abs(Math.sin(b.step || 0)) * 0.016 * (b.walk || 0) - (b.land || 0) * 0.1, seed = b.seed ??= Math.random();
      const gy = b.gy ?? b.y, bs = Math.max(0.01, 1 - (b.y - gy) * 0.9); trs(root, b.x, gy + 0.025, b.z, 0, b.yaw, 0, s * bs); this.blob.setMatrixAt(bl++, root);
      trs(root, b.x, b.y, b.z, 0, b.yaw, 0, s);
      const breathe = Math.sin(time * 2.6 + seed * 40) * 0.5 + 0.5, pitch = peck * 0.62 + bow * 0.2 - fl * 0.34 * (b.vyN ?? 0.6) + (b.kick || 0) * -0.14, nk = peck * 1.62 + bow * 0.85 + pr * 0.62 + fl * 0.16 - pitch * (peck > 0.05 ? 0 : 0.8) + (b.look3 || 0), yaw = (b.headYaw || 0) * (1 - pr) + pr * (seed > 0.5 ? 2.25 : -2.25), roll = (b.sway || 0) + (b.bank || 0) * fl, bob = (b.bob || 0) * 0.07 + bow * 0.02;
      const fT = b.flapT || 0, beat = Math.sin(fT), up = Math.max(0, Math.cos(fT)), sw = (b.walk || 0) * (1 - fl), a = Math.sin(b.step || 0) * 0.52 * sw, li = Math.cos(b.step || 0), bt = (time * 0.31 + seed * 9) % 1, blink = bt > 0.965 ? Math.sin((bt - 0.965) / 0.035 * Math.PI) : 0;
      const L = cam && (b.x - cam.x) ** 2 + (b.y - cam.y) ** 2 + (b.z - cam.z) ** 2 > near * near ? 1 : 0, m = this.lod[L], g = m.geometry.attributes, i = n[L]++;
      m.setMatrixAt(i, root); g.iA.setXYZW(i, yaw, nk, bob, Math.min(1.4, bow * 1.1 + breathe * 0.1 + (b.puff || 0)));
      g.iB.setXYZW(i, fl, beat * 0.95 * (b.glide ? 0.12 : 1) + 0.12 + (b.glide ? 0.12 : 0), Math.min(1, fl * (0.35 + (b.land || 0) * 0.65) + bow * 0.75), pitch); g.iC.setXYZW(i, a, -a, fl, Math.max(blink, b.shut || 0)); g.iD.setXYZW(i, b.color % 8, b.ring || 0, seed, roll); g.iE.setXYZW(i, drop + fl * up * 0.03 + breathe * 0.003, gun * 0.3, Math.max(0, -li) * 0.055 * sw, Math.max(0, li) * 0.055 * sw);
      // corpul și capul, aceleași rotații ca în shader, pentru armă, ochelari și pălărie
      if (gun > 0.02 || (b.hatOn || 0) > 0.02 || b.tin) {
        m1.makeTranslation(0, drop, 0); trs(m2, 0, 0.4, 0, 0, 0, roll); m1.multiply(m2).multiply(m2.makeTranslation(0, -0.4, 0)).multiply(about(m2, 0.4, -0.02, pitch)); body.multiplyMatrices(root, m1); if (b.tin) { trs(m1, 0, 0.7, -0.09, -0.25, time * 3.2, 0); put(this.key, 'k', m2.multiplyMatrices(body, m1)); }
        if (gun > 0.02) { trs(m1, 0.268, 0.545 - (1 - gun) * 0.2, 0.235 - (b.kick || 0) * 0.12, pitch * -1 - (b.aimPitch || 0) - (b.kick || 0) * 0.6, 0, 0, gun * 1.25); put(b.weapon === 'sniper' ? this.rifle : this.gun, b.weapon === 'sniper' ? 'r' : 'g', m2.multiplyMatrices(body, m1)); }
        if ((b.hatOn || 0) > 0.02) { head.copy(body).multiply(m1.makeTranslation(0, 0, bob)).multiply(m1.makeTranslation(0, 0, 0.24)).multiply(m1.makeRotationY(yaw)).multiply(m1.makeTranslation(0, 0, -0.24)).multiply(about(m1, 0.7, 0.17, nk * 0.7)).multiply(about(m1, 1, 0.33, nk * 0.3)); if (b.hatOn > 0.3) put(this.glass, 'o', head); trs(m1, 0, 1.128 + (1 - b.hatOn) * 0.5, 0.352, -0.1, (1 - b.hatOn) * 4, 0, 0.18 + 0.58 * b.hatOn); const id = b.hat in this.hats ? b.hat : 'fedora'; put(this.mkHat(id), id, m2.multiplyMatrices(head, m1)); }
      }
    }
    this.lod.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iB', 'iC', 'iD', 'iE']) m.geometry.attributes[k].needsUpdate = true; });
    this.blob.count = bl; this.blob.instanceMatrix.needsUpdate = true; for (const [m, k] of [[this.gun, 'g'], [this.rifle, 'r'], [this.glass, 'o'], [this.key, 'k'], ...Object.entries(this.hats).map(([k, m]) => [m, k])]) if (m) { m.count = cnt[k] || 0; m.instanceMatrix.needsUpdate = true; }
  }
}
