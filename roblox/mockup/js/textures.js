// Texturi cu relief, calculate o singură dată: RG = înclinarea suprafeței, B = cât de deschisă (1 = 127), A = cât de mată.
import * as T from '../vendor/three.module.min.js';

const LAT = new Float32Array(65536); { let s = 20261; for (let i = 0; i < 65536; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; LAT[i] = (s >> 8 & 0xffff) / 65535; } }
const lat = (x, y, s) => LAT[(x * 7349 + y * 17929 + s * 2837) & 65535], fr = x => x - Math.floor(x), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function vn(u, v, px, py = px, s = 0) { // zgomot care se repetă fără cusătură: px, py = celule pe latură
  const x = u * px, y = v * py, ix = Math.floor(x), iy = Math.floor(y); let a = x - ix, b = y - iy; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  const x0 = (ix % px + px) % px, y0 = (iy % py + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py, p = lat(x0, y0, s), q = lat(x0, y1, s); return (p + (lat(x1, y0, s) - p) * a) * (1 - b) + (q + (lat(x1, y1, s) - q) * a) * b;
}
function fbm(u, v, p, o = 4, s = 0) { let a = 0.5, r = 0, n = 0; for (let i = 0; i < o; i++) { r += a * vn(u, v, p, p, s + i * 7); n += a; p *= 2; a *= 0.5; } return r / n; }
const CE = [0, 0, 0]; function cells(u, v, p, s = 0, j = 0.8) { const x = u * p, y = v * p, ix = Math.floor(x), iy = Math.floor(y); let d1 = 9, d2 = 9, id = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const cx = ((ix + a) % p + p) % p, cy = ((iy + b) % p + p) % p, d = Math.hypot(ix + a + 0.5 + (lat(cx, cy, s) - 0.5) * j - x, iy + b + 0.5 + (lat(cx, cy, s + 9) - 0.5) * j - y); if (d < d1) { d2 = d1; d1 = d; id = lat(cx, cy, s + 21); } else if (d < d2) d2 = d; } CE[0] = d1; CE[1] = d2; CE[2] = id; return CE; }
const scale = (u, v, c, r) => { // solzi (olane, pene): înălțime și ce rând
  const y = v * r, row = Math.floor(y), x = u * c + (row & 1) * 0.5, col = Math.floor(x), fx = x - col - 0.5, fy = y - row, e = fy - (0.35 + fx * fx * 2.2); return e > 0 ? [0.25 + 0.75 * (fy - 0.2), lat(col % c, row, 3), sm(0, 0.1, e)] : [fy + 0.95 > 1 ? 1 : fy + 0.9, lat(((u * c + ((row + r - 1) % r & 1) * 0.5) | 0) % c, (row + r - 1) % r, 3), sm(0, 0.1, -e)];
};

// Straturile pentru obiecte: [lățime, înălțime în unități de joc, relief, u,v → [înălțime, luminozitate, mat]]
const LAYERS = [
  [3, 3, 1, (u, v) => { const f = fbm(u, v, 8); return [0.02 * f, 0.93 + 0.14 * fbm(u, v, 4, 3, 5), 0.6 + 0.2 * f]; }], // 0 vopsea
  [3, 1.5, 1, (u, v) => { const w = vn(u, v, 2, 5, 3) * 0.05, g = vn(u, v + w, 3, 40, 1), h = vn(u, v + w, 7, 104, 2), k = Math.abs(Math.sin((v + fbm(u, v, 2, 3, 4) * 0.22) * 31.4)); return [0.008 * g + 0.006 * h, 0.72 + 0.26 * g + 0.14 * h + 0.14 * k, 0.55 + 0.25 * g]; }], // 1 lemn
  [3.28, 2.4, 1, (u, v) => { const y = v * 8, r = Math.floor(y), x = u * 4 + (r & 1) * 0.5, c = Math.floor(x) % 4, a = fr(x), b = y - r, m = sm(0.012, 0.045, Math.min(Math.min(a, 1 - a) * 0.82, Math.min(b, 1 - b) * 0.3)), f = fbm(u, v, 16, 3, 2); return [0.04 * m + 0.012 * f * m, m * (0.76 + 0.36 * lat(c, r, 5)) * (0.86 + 0.28 * f) + (1 - m) * 1.2, 1 - 0.2 * m]; }], // 2 cărămidă
  [2.6, 2.6, 1, (u, v) => { const f = fbm(u, v, 6, 5), p = vn(u, v, 72, 72, 3); return [0.03 * f - 0.008 * sm(0.8, 0.95, p), 0.8 + 0.3 * fbm(u, v, 4, 4, 9) + 0.12 * (p - 0.5), 0.68 + 0.24 * f]; }], // 3 piatră
  [2, 2, 1, (u, v) => { const f = fbm(u, v, 5, 4), s = sm(0.86, 0.97, vn(u, v, 4, 90, 6)) * vn(u, v, 9, 9, 7); return [0.004 * f - 0.004 * s, 0.94 + 0.1 * f + 0.12 * s, 0.26 + 0.26 * f + 0.15 * s]; }], // 4 metal vopsit
  [1.6, 1.6, 1, (u, v) => { const [d, , i] = cells(u, v, 9, 1, 0.9); return [0.09 * (1 - d), 0.55 + 0.4 * (1 - d) + 0.2 * i, 0.85]; }], // 5 frunze
  [1, 1, 1, () => [0, 1, 0.4]], // 6 lumină
  [0.8, 0.8, 1, (u, v) => { const w = Math.sin(u * 201) * Math.sin(v * 201), f = fbm(u, v, 3, 3); return [0.0016 * w + 0.02 * f, 0.92 + 0.05 * w + 0.1 * f, 0.92]; }], // 7 pânză
  [2.4, 2.4, 1, (u, v) => { const [h, i, e] = scale(u, v, 6, 6); return [0.07 * h, (0.62 + 0.42 * i) * (0.62 + 0.38 * e) * (0.85 + 0.3 * fbm(u, v, 12, 3)), 0.8]; }], // 8 olane-solzi
  [1.6, 1.6, 1, (u, v) => { const f = fr(u * 4), p = sm(0.08, 0.26, f) * (1 - sm(0.6, 0.78, f)), r = sm(0.62, 0.9, vn(u, v, 20, 2, 4)) * fbm(u, v, 6, 3, 8); return [0.085 * p, 0.8 + 0.24 * p - 0.3 * r, 0.4 + 0.4 * r]; }], // 9 tablă cutată
  [2.4, 2.4, 1, (u, v) => { const y = v * 4, b = Math.floor(y), f = y - b, e = sm(0.02, 0.07, Math.min(f, 1 - f)), g = vn(u + lat(b, 0, 3), v, 3, 56, 2), k = vn(u + lat(b, 1, 3), v, 8, 128, 4); return [0.035 * e + 0.009 * g, (0.66 + 0.24 * lat(b, 2, 3) + 0.24 * g + 0.12 * k) * (0.45 + 0.55 * e), 0.62 + 0.2 * g]; }], // 10 scânduri
  [4, 4, 1, (u, v) => { const f = fbm(u, v, 6, 5), s = sm(0.55, 0.95, vn(u, v, 22, 2, 6)) * vn(u, v, 5, 3, 2), c = cells(u, v, 4, 5, 1), k = 1 - sm(0, 0.025, c[1] - c[0]); return [0.035 * f - 0.02 * k * sm(0.5, 0.7, vn(u, v, 3, 3, 8)), 0.88 + 0.16 * f - 0.14 * s, 0.86]; }], // 11 tencuială veche
  [2, 2, 1, (u, v) => [0.002 * fbm(u, v, 3, 2), 1, 0.06]], // 12 sticlă
  [2, 2, 1, (u, v) => { const f = fbm(u, v, 7, 4); return [0.012 * f, 0.78 + 0.36 * f, 0.24 + 0.26 * f]; }], // 13 bronz, alamă
  [1.2, 1.2, 1, (u, v) => { const f = fbm(u, v, 5, 3); return [0.008 * f, 0.95 + 0.08 * f, 0.78]; }], // 14 oameni, haine
];
// Podele: aceeași idee, la rezoluție mai mare
const FLOORS = {
  cobble: [4.4, (u, v) => { // piatră cubică: rânduri decalate, colțuri rotunjite, cu mici abateri
    const n = 12, wu = (vn(u, v, 3, 3, 4) - 0.5) * 0.05, wv = (vn(u, v, 4, 4, 9) - 0.5) * 0.09, y = (v + wv + 1) * n, r = Math.floor(y), x = (u + wu + 1) * n + (r & 1) * 0.5 + (lat(r % n, 3, 2) - 0.5) * 0.5, c = Math.floor(x), id = lat(c % n, r % n, 5), i2 = lat(c % n, r % n, 6), a = Math.abs(x - c - 0.5) * (1.02 + 0.1 * id), b = Math.abs(y - r - 0.5) * (1.02 + 0.1 * i2);
    const d = Math.hypot(Math.max(0, a - 0.27), Math.max(0, b - 0.27)), m = 1 - sm(0.12, 0.215, d), f = fbm(u, v, 20, 3, 2); return [0.07 * m * (1 - 0.45 * (a * a + b * b) * 2) + 0.01 * f * m + 0.012 * (id - 0.5) * m, m * (0.76 + 0.4 * i2) * (0.84 + 0.3 * f) + (1 - m) * 0.42, 0.95 - 0.36 * m + 0.14 * f * m]; }],
  gravel: [3, (u, v) => { const [a, b, i] = cells(u, v, 34, 2, 0.9), m = sm(0.02, 0.3, b - a); return [0.034 * m * (1 - a), (0.5 + 0.92 * i) * (0.45 + 0.55 * m) * (0.9 + 0.2 * fbm(u, v, 4, 3)) + 0.1, 0.95]; }],
  tile: [6, (u, v) => { const x = fr(u * 2), y = fr(v * 2), e = sm(0.003, 0.012, Math.min(x, 1 - x, y, 1 - y)), [a, , i] = cells(u, v, 84, 3, 1), s = a < 0.3 ? (i - 0.5) * 0.3 : 0; return [0.02 * e + 0.0012 * fbm(u, v, 5, 3), (1 + s) * (0.5 + 0.5 * e), 0.6 - 0.44 * e + 0.16 * fbm(u, v, 7, 4)]; }],
  asphalt: [4, (u, v) => { const g = vn(u, v, 170, 170, 2), f = fbm(u, v, 5, 5), c = cells(u, v, 5, 8, 1), k = (1 - sm(0, 0.02, c[1] - c[0])) * sm(0.45, 0.6, vn(u, v, 4, 4, 5)); return [0.012 * g + 0.02 * f - 0.03 * k, (0.84 + 0.2 * g + 0.14 * f) * (1 - 0.4 * k), 0.92]; }],
  snow: [7, (u, v) => { const f = fbm(u, v, 5, 5), g = fbm(u, v, 40, 3, 4); return [0.3 * f + 0.022 * g, 0.93 + 0.1 * f, 0.72 + 0.16 * g]; }],
  lawn: [2.4, (u, v) => { const g = vn(u, v, 70, 30, 1), h = vn(u, v, 34, 80, 5); return [0.03 * g + 0.03 * h, 0.7 + 0.32 * g + 0.26 * h, 0.95]; }],
};
function bake(N, w, h, f, out, o) {
  const H = new Float32Array(N * N); for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q++) { const r = f(i / N, j / N), p = o + q * 4; H[q] = r[0]; out[p + 2] = Math.min(255, r[1] * 127); out[p + 3] = Math.min(255, r[2] * 255); }
  const kx = N / (2 * w), ky = N / (2 * h), pk = v => Math.round(Math.min(1, Math.max(-1, v)) * 127 + 128);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = o + (j * N + i) * 4; out[p] = pk((H[j * N + (i + N - 1) % N] - H[j * N + (i + 1) % N]) * kx); out[p + 1] = pk((H[((j + N - 1) % N) * N + i] - H[((j + 1) % N) * N + i]) * ky); }
}
function setup(t) { t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = T.NoColorSpace; t.needsUpdate = true; return t; }
let arr; const fl = {};
export const SCALES = LAYERS.map(l => [1 / l[0], 1 / l[1]]);
export function layers() { if (arr) return arr; const N = 256, d = new Uint8Array(N * N * 4 * LAYERS.length); LAYERS.forEach((l, i) => bake(N, l[0], l[1], l[3], d, i * N * N * 4)); return arr = setup(new T.DataArrayTexture(d, N, N, LAYERS.length)); }
export function floor(kind) { if (fl[kind]) return fl[kind]; const N = 512, [w, f] = FLOORS[kind], d = new Uint8Array(N * N * 4); bake(N, w, w, f, d, 0); const t = setup(new T.DataTexture(d, N, N)); t.k = 1 / w; return fl[kind] = t; }
// Penele: rânduri rotunjite care se suprapun, cu fire fine. RG = relief, B = luminozitate, A = marginea penei.
let plumeT; export function plume() {
  if (plumeT) return plumeT; const N = 512, d = new Uint8Array(N * N * 4), C = 7, R = 9;
  const one = (u, v, row) => { const x = u * C + (row & 1) * 0.5, c = Math.floor(x), fx = x - c - 0.5, id = lat(((c % C) + C) % C, ((row % R) + R) % R, 11), y = v * R - row + (id - 0.5) * 0.22, tip = 1.62 - fx * fx * 2.6; return [fx, y, tip, id]; };
  bake(N, 1, 1.25, (u, v) => { // v crește spre vârful penei; pana de deasupra e cea cu rândul mai mic
    const r0 = Math.floor(v * R); let q = null, row = 0; for (let k = 1; k >= -1 && !q; k--) { const o = one(u, v, r0 - k); if (o[1] >= 0 && o[1] < o[2]) { q = o; row = r0 - k; } } if (!q) q = one(u, v, r0);
    const [fx, y, tip, id] = q, e = sm(0, 0.16, tip - y), barb = Math.sin((y * 26 + Math.abs(fx) * 34) + id * 9) * 0.5 + 0.5, sh = 1 - sm(0, 0.05, Math.abs(fx)), l = y / tip;
    return [0.03 * (0.35 + 0.65 * (1 - l)) * e + 0.0016 * barb * e - fx * fx * 0.03, (0.8 + 0.22 * l) * (0.74 + 0.26 * e) * (0.94 + 0.12 * id) + 0.05 * (barb - 0.5) * e + 0.05 * sh * e, 1 - e];
  }, d, 0);
  return plumeT = setup(new T.DataTexture(d, N, N));
}
// Textura de lumină: petele calde ale felinarelor, citite de podea, ziduri și porumbei.
export function lamps(list, size) { // list: [x, z, rază, culoare, putere]
  const N = 128, d = new Uint8Array(N * N * 4), c = new T.Color(); const L = list.map(([x, z, r, k, p = 1]) => { c.set(k); return [x, z, r, c.r * p, c.g * p, c.b * p]; });
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) { const x = ((i + 0.5) / N - 0.5) * size, z = ((j + 0.5) / N - 0.5) * size; let r = 0, g = 0, b = 0; for (const l of L) { const e = 1 - Math.hypot(x - l[0], z - l[1]) / l[2]; if (e > 0) { const k = e * e * (3 - 2 * e); r += l[3] * k; g += l[4] * k; b += l[5] * k; } } d[q] = Math.min(255, r * 128); d[q + 1] = Math.min(255, g * 128); d[q + 2] = Math.min(255, b * 128); d[q + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
