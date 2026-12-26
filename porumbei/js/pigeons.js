// Porumbelul: o singură piele modelată; aripile, coada, gâtul și picioarele se mișcă în shader. Tot stolul = două plase, aproape și departe.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, sculpt, box, warp, hex } from './geo.js';
import { body as trunk, wing, open, tail, UV } from './bird.js';
import { birdMaterial, worldMaterial, PLUMAGE, RINGS } from './look.js';
import { HATS, hatGeo, hatMaterial, uv, slab, rev, bend, AUR, LAC, LEMN, PIELE } from './palarii.js';
import { feathers } from './assets.js';
export { PLUMAGE, RINGS, HATS }; export const need = feathers; // poza cu pene, adusă o singură dată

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
const OTEL = '#4a505a', OTEL2 = '#343941', NUC = '#4a2616';
const tun = (r, l, n = 24) => uv(cylZ(r, r, l, n), 2, 3), gol = (r, y, z) => [uv(cylZ(r, r, 0.002, 16), 1, 1), 0, y, z, '#050506', LAC];
function gunGeo() { // revolver de oțel brunat, cu mâner de nuc
  const p = [], add = (g, x, y, z, c = OTEL, m = AUR) => p.push(M(paint(at(g, x, y, z), c), m));
  add(tun(0.0205, 0.26), 0, 0.055, 0.235); add(uv(new T.TorusGeometry(0.0165, 0.0055, 8, 24), 1, 1), 0, 0.055, 0.364); add(...gol(0.0135, 0.055, 0.3655)); add(slab([[-0.13, 0], [0.128, 0], [0.128, 0.009], [-0.13, 0.013]], 0.0135, 0.002, 2, 1, false), 0, 0.0725, 0.235, OTEL2);
  add(tun(0.0095, 0.17, 14), 0, 0.024, 0.195); add(tun(0.0125, 0.016, 14), 0, 0.024, 0.286, OTEL2); add(slab([[-0.02, 0], [0.018, 0], [0.012, 0.004], [-0.012, 0.0205], [-0.02, 0.0205]], 0.0062, 0.001, 1, 1, false), 0, 0.082, 0.338, OTEL2); add(slab([[-0.009, 0], [0.009, 0], [-0.004, 0.011], [-0.009, 0.013]], 0.0068, 0.0006, 1, 1, false), 0, 0.0885, 0.336, '#8e1512', LAC);
  const b = uv(new T.CylinderGeometry(0.0495, 0.0495, 0.104, 90, 10), 2, 2); bend(b, v => { const a = Math.atan2(v.x, v.z), q = Math.hypot(v.x, v.z); if (q < 0.04) return; let d = ((a / 1.0472 + 100.5) % 1 - 0.5) * 1.0472; const k = 1 - 0.2 * Math.exp(-(d * d) / 0.03) * Math.max(0, Math.min(1, (v.y + 0.012) / 0.012)); v.x *= k; v.z *= k; }); b.rotateX(Math.PI / 2); add(b, 0, 0.035, 0.04, '#5a616c');
  for (let i = 0; i < 6; i++) { const a = (i + 0.5) * 1.0472; add(uv(new T.TorusGeometry(0.0118, 0.0018, 6, 18), 1, 1), Math.sin(a) * 0.0325, 0.035 + Math.cos(a) * 0.0325, 0.0925, OTEL2); add(uv(cylZ(0.0112, 0.0112, 0.003, 16), 1, 1), Math.sin(a) * 0.0325, 0.035 + Math.cos(a) * 0.0325, 0.0915, '#b98f45'); }
  add(slab([[-0.055, 0.082], [0.108, 0.086], [0.108, 0.098], [-0.05, 0.101], [-0.066, 0.092]], 0.03, 0.004, 1, 1, false), 0, 0, 0); add(slab([[0.096, -0.03], [0.116, -0.024], [0.118, 0.092], [0.097, 0.092]], 0.036, 0.005, 1, 1, false), 0, 0, 0); add(slab([[-0.075, -0.045], [0.1, -0.032], [0.108, -0.014], [-0.014, -0.012], [-0.02, 0.088], [-0.058, 0.095], [-0.078, 0.04]], 0.037, 0.006, 1, 1, false), 0, 0, 0);
  const tg = uv(new T.TorusGeometry(0.037, 0.0042, 7, 30, 3.6), 2, 1); tg.rotateZ(Math.PI - 0.2); tg.scale(1.12, 0.95, 1); tg.rotateY(-Math.PI / 2); add(tg, 0, -0.032, 0.028); add(slab([[-0.006, 0.02], [0.006, 0.02], [0.004, -0.004], [0.012, -0.026], [0.006, -0.03], [-0.006, -0.008]], 0.0085, 0.0025, 1, 1), 0, -0.038, 0.022, OTEL2);
  add(slab([[-0.02, 0.05], [0.0, 0.05], [0.002, 0.09], [-0.018, 0.108], [-0.05, 0.119], [-0.053, 0.11], [-0.026, 0.094]], 0.0135, 0.003, 1, 1), 0, 0, -0.045, OTEL2);
  add(slab([[-0.018, 0.035], [-0.012, -0.028], [-0.045, -0.115], [-0.062, -0.172], [-0.105, -0.176], [-0.128, -0.15], [-0.098, -0.065], [-0.076, 0.002], [-0.074, 0.038]], 0.05, 0.02, 14, 0.35), 0, 0, -0.012, NUC, LEMN); for (const s of [-1, 1]) add(uv(new T.CylinderGeometry(0.0085, 0.0085, 0.003, 16).rotateZ(Math.PI / 2), 1, 1), s * 0.0252, -0.012, -0.064, '#b98f45');
  return merge(p, { hU: [2, 0] });
}
function sniperGeo() { // pușcă cu lunetă și pat de nuc
  const p = [], add = (g, x, y, z, c = OTEL, m = AUR) => p.push(M(paint(at(g, x, y, z), c), m));
  add(uv(cylZ(0.0135, 0.0185, 0.66, 20), 2, 6), 0, 0.055, 0.56); add(tun(0.0215, 0.075, 20), 0, 0.055, 0.905, OTEL2); add(...gol(0.0085, 0.055, 0.9435)); add(tun(0.0245, 0.25), 0, 0.055, 0.105); add(slab([[-0.1, -0.02], [0.115, -0.02], [0.115, 0.022], [-0.1, 0.018]], 0.042, 0.01, 2, 1, false), 0, 0.055, 0.09, OTEL2);
  { const b = uv(cylZ(0.0052, 0.0052, 0.052, 10).rotateY(Math.PI / 2), 1, 1); b.rotateZ(-0.5); add(b, 0.046, 0.045, -0.005, '#8b929c'); add(uv(new T.SphereGeometry(0.0115, 14, 10), 1, 1), 0.071, 0.031, -0.005, '#8b929c'); }
  add(slab([[0.36, 0.05], [0.37, 0.036], [0.3, 0.016], [0.1, -0.006], [0.02, -0.018], [-0.055, -0.03], [-0.085, -0.075], [-0.115, -0.09], [-0.145, -0.075], [-0.165, -0.04], [-0.3, -0.082], [-0.44, -0.12], [-0.452, -0.1], [-0.438, 0.032], [-0.42, 0.04], [-0.28, 0.034], [-0.17, 0.02], [-0.12, 0.03], [-0.05, 0.046], [0.1, 0.05]], 0.052, 0.018, 9, 0.5), 0, 0, 0, NUC, LEMN); add(slab([[-0.462, -0.122], [-0.438, -0.118], [-0.424, 0.034], [-0.45, 0.034]], 0.05, 0.008, 1, 1), 0, 0, 0, '#17130f', PIELE);
  const tg = uv(new T.TorusGeometry(0.031, 0.0036, 7, 26, 3.4), 2, 1); tg.rotateZ(Math.PI - 0.12); tg.scale(1.25, 0.85, 1); tg.rotateY(-Math.PI / 2); add(tg, 0, -0.024, -0.015); add(slab([[-0.004, 0.014], [0.005, 0.014], [0.004, -0.004], [0.008, -0.02], [0.002, -0.022], [-0.005, -0.006]], 0.007, 0.002, 1, 1), 0, -0.028, -0.018, OTEL2);
  const lu = rev([[0.0, -0.13], [0.024, -0.13], [0.0255, -0.126], [0.0255, -0.085], [0.0165, -0.066], [0.0155, 0.05], [0.0165, 0.066], [0.0315, 0.11], [0.0325, 0.17], [0.0325, 0.186], [0.0295, 0.186], [0.0285, 0.176]], { n: 32, m: 60, u: 2, v: 4 }); lu.rotateX(Math.PI / 2); add(lu, 0, 0.133, 0.05, '#23262b'); for (const x of [0, 1]) add(uv(new T.CylinderGeometry(0.0085, 0.0085, 0.022, 16).rotateZ(x * Math.PI / 2), 1, 1), x * 0.022, 0.133 + (x ? 0 : 0.022), 0.045, '#23262b');
  { const l = new T.SphereGeometry(0.06, 22, 6, 0, 6.2832, 0, 0.5); l.rotateX(Math.PI / 2); add(uv(at(l, 0, 0, -0.054), 1, 1), 0, 0.133, 0.226, '#2a1f4d', LAC); add(uv(cylZ(0.021, 0.021, 0.002, 20), 1, 1), 0, 0.133, -0.0805, '#101a26', LAC); }
  for (const z of [0.005, 0.1]) { add(uv(new T.TorusGeometry(0.0185, 0.0042, 8, 24), 1, 1), 0, 0.133, z, OTEL2); add(slab([[-0.009, 0], [0.009, 0], [0.007, 0.05], [-0.007, 0.05]], 0.018, 0.003, 1, 1, false), 0, 0.072, z, OTEL2); }
  return merge(p, { hU: [2, 0] });
}
function glassesGeo() { // ochelarii de sârmă pe care îi pun agenții demascați
  const p = [], add = (g, c, m) => p.push(M(paint(g, c), m));
  for (const s of [-1, 1]) { const l = new T.SphereGeometry(0.0405, 22, 14); l.scale(0.22, 0.86, 1.1); l.rotateY(s * -0.2); at(l, s * 0.0835, 1.056, 0.414); add(l, '#08090c', LAC); const r = new T.TorusGeometry(0.0412, 0.0029, 8, 32); r.scale(1.1, 0.87, 1); r.rotateY(Math.PI / 2 - s * 0.2); at(r, s * 0.0885, 1.057, 0.414); add(r, '#c79a48', AUR); const t = cylZ(0.0024, 0.0024, 0.155, 7); at(t, s * 0.0868, 1.072, 0.32); add(t, '#c79a48', AUR); }
  const b = new T.TorusGeometry(0.076, 0.0029, 7, 20, 2.2); b.rotateX(Math.PI / 2); b.rotateY(-0.47); at(b, 0, 1.079, 0.398); add(b, '#c79a48', AUR); return merge(p, { hU: [2, 0] });
}

function keyGeo() { // cheia de întors de pe spatele porumbelului de tablă
  const p = [], add = (g, y) => p.push(M(paint(g.translate(0, y, 0), '#d6a540'), AUR)); add(new T.CylinderGeometry(0.018, 0.022, 0.2, 10), 0.02); add(new T.SphereGeometry(0.036, 10, 8), 0.13); for (const s of [-1, 1]) { const r = new T.TorusGeometry(0.058, 0.02, 7, 18); r.translate(s * 0.074, 0, 0); add(r, 0.15); } return merge(p, { hU: [2, 0] });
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
    const pm = this.pm = worldMaterial({ prop: true, k: 5 }), hm = hatMaterial();
    this.gun = I(gunGeo(), hm); this.rifle = I(sniperGeo(), hm); this.glass = I(glassesGeo(), hm); this.key = I(keyGeo(), hm); this.hats = {}; for (const h of HATS) this.hats[h.id] = null; this.mkHat = id => this.hats[id] ||= I(hatGeo(id), hm);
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
