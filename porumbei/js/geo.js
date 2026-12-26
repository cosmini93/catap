// Unelte de modelare: lipit geometrii, vopsit pe vertex și „sculptat” din forme moi care se topesc una în alta.
import * as T from '../vendor/three.module.min.js';

export const hex = h => new T.Color(h);
export const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));

// Lipește mai multe geometrii într-una singură. extra = {atribut: [dimensiune, valoare implicită]}
export function merge(list, extra = {}) {
  const spec = { position: [3, 0], normal: [3, 0], color: [3, 1], ...extra }, arr = {}; let nv = 0, ni = 0;
  for (const g of list) { const n = g.attributes.position.count; nv += n; ni += g.index ? g.index.count : n; }
  for (const k in spec) arr[k] = new Float32Array(nv * spec[k][0]);
  const mat = new Float32Array(nv), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
  for (const g of list) {
    const n = g.attributes.position.count;
    for (const k in spec) { const [s, d] = spec[k], a = g.attributes[k]; if (a) arr[k].set(a.array.subarray(0, n * s), v * s); else if (d) arr[k].fill(d, v * s, (v + n) * s); }
    mat.fill(g.userData.mat || 0, v, v + n);
    if (g.index) for (let j = 0, x = g.index.array; j < g.index.count; j++) idx[i++] = x[j] + v; else for (let j = 0; j < n; j++) idx[i++] = v + j;
    v += n;
  }
  const out = new T.BufferGeometry(); for (const k in spec) out.setAttribute(k, new T.BufferAttribute(arr[k], spec[k][0]));
  out.setAttribute('mat', new T.BufferAttribute(mat, 1)); out.setIndex(new T.BufferAttribute(idx, 1)); return out;
}

export function box(w, h, d, c = Math.min(0.07, w * 0.22, h * 0.22, d * 0.22)) { // cutie cu muchii teșite și normale netede
  const P = [], N = [], H = [w / 2, h / 2, d / 2], pt = (s, a) => s.map((v, i) => v * (H[i] - (i === a ? 0 : c))), nm = (s, a) => s.map((v, i) => i === a ? v : 0);
  const tri = (...q) => { const [a, b, e] = q.map(k => k.p), u = b.map((v, i) => v - a[i]), t = e.map((v, i) => v - a[i]), x = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], m = [0, 1, 2].map(i => q[0].n[i] + q[1].n[i] + q[2].n[i]); if (x[0] * m[0] + x[1] * m[1] + x[2] * m[2] < 0) q.reverse(); for (const k of q) { P.push(...k.p); N.push(...k.n); } };
  const V = (s, a) => ({ p: pt(s, a), n: nm(s, a) }), S = [-1, 1];
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3; for (const s of S) { const q = (x, y) => { const v = [0, 0, 0]; v[a] = s; v[b] = x; v[e] = y; return V(v, a); }; tri(q(-1, -1), q(1, -1), q(1, 1)); tri(q(-1, -1), q(1, 1), q(-1, 1)); for (const x of S) { const r = (ax, y) => { const v = [0, 0, 0]; v[a] = s; v[b] = x; v[e] = y; return V(v, ax); }; tri(r(a, -1), r(b, -1), r(b, 1)); tri(r(a, -1), r(b, 1), r(a, 1)); } } }
  for (const x of S) for (const y of S) for (const z of S) tri(V([x, y, z], 0), V([x, y, z], 1), V([x, y, z], 2));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}

export function rbox(w, h, d, r, n = 3) { // cutie cu muchii rotunjite cu adevărat
  const g = new T.BoxGeometry(2, 2, 2, n * 2 + 1, n * 2 + 1, n * 2 + 1), p = g.attributes.position, N = g.attributes.normal, H = [w / 2 - r, h / 2 - r, d / 2 - r], k = 2 / (n * 2 + 1);
  for (let i = 0; i < p.count; i++) { const f = [N.getX(i), N.getY(i), N.getZ(i)], v = [p.getX(i), p.getY(i), p.getZ(i)], s = v.map((x, a) => Math.abs(f[a]) > 0.5 ? Math.sign(f[a]) : x < 0 ? -1 : 1), q = v.map((x, a) => { if (Math.abs(f[a]) > 0.5) return f[a]; const j = Math.round((x + 1) / k); return j <= n ? j / n - 1 : (j - n - 1) / n; }), l = Math.hypot(...q); N.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); p.setXYZ(i, s[0] * H[0] + q[0] / l * r, s[1] * H[1] + q[1] / l * r, s[2] * H[2] + q[2] / l * r); }
  return g;
}
export function paint(g, fn) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), f = typeof fn === 'function' ? fn : null, k = f ? null : hex(fn);
  for (let i = 0; i < p.count; i++) { const c = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : k; a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
export function warp(g, fn) {
  const p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}

// ---- sculptură: fiecare formă e o distanță; k spune cât de moale se topește în celelalte ----
// {p, r|[rx,ry,rz], rx,ry,rz} elipsoid · {a, b, r, q} capsulă conică · {p, h:[x,y,z], r} cutie rotunjită · m = oglindită pe x · cut = se scade
function shape(o) {
  const col = typeof o.c === 'function' ? o.c : hex(o.c || '#ffffff'), k = o.k ?? 0.06; let f, lo, hi;
  if (o.a) {
    const [ax, ay, az] = o.a, r = o.r, q = o.q ?? r, dx = o.b[0] - ax, dy = o.b[1] - ay, dz = o.b[2] - az, l = dx * dx + dy * dy + dz * dz || 1e-9;
    f = (x, y, z) => { const px = x - ax, py = y - ay, pz = z - az; let h = (px * dx + py * dy + pz * dz) / l; h = h < 0 ? 0 : h > 1 ? 1 : h; const ex = px - dx * h, ey = py - dy * h, ez = pz - dz * h; return Math.sqrt(ex * ex + ey * ey + ez * ez) - (r + (q - r) * h); };
    lo = o.a.map((v, i) => Math.min(v - r, o.b[i] - q)); hi = o.a.map((v, i) => Math.max(v + r, o.b[i] + q));
  } else {
    const [cx, cy, cz] = o.p, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)).invert().elements, rot = o.rx || o.ry || o.rz; let g, R;
    if (o.h) { const [hx, hy, hz] = o.h, r = o.r || 0; R = Math.hypot(hx, hy, hz); g = (x, y, z) => { const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r, A = a > 0 ? a : 0, B = b > 0 ? b : 0, C = c > 0 ? c : 0; return Math.sqrt(A * A + B * B + C * C) + Math.min(Math.max(a, b, c), 0) - r; }; }
    else { const [a, b, c] = Array.isArray(o.r) ? o.r : [o.r, o.r, o.r]; R = Math.max(a, b, c); g = (x, y, z) => { const u = x / a, v = y / b, w = z / c, k0 = Math.sqrt(u * u + v * v + w * w); if (k0 < 1e-6) return -Math.min(a, b, c); const s = u / a, t = v / b, q = w / c; return k0 * (k0 - 1) / Math.sqrt(s * s + t * t + q * q); }; }
    f = rot ? (x, y, z) => { x -= cx; y -= cy; z -= cz; return g(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z); } : (x, y, z) => g(x - cx, y - cy, z - cz);
    lo = [cx - R, cy - R, cz - R]; hi = [cx + R, cy + R, cz + R]; if (!rot && Array.isArray(o.r)) { lo = o.p.map((v, i) => v - o.r[i]); hi = o.p.map((v, i) => v + o.r[i]); }
  }
  if (o.m) { const X = Math.max(Math.abs(lo[0]), Math.abs(hi[0])), F = f; lo[0] = -X; hi[0] = X; f = (x, y, z) => F(x < 0 ? -x : x, y, z); }
  return { f, k, kc: o.kc ?? Math.max(0.008, k * 0.3), col, fn: typeof col === 'function', lo, hi, cut: o.cut };
}
export function field(list) {
  const S = list.map(shape), F = (x, y, z) => { let d = 1e9; for (let i = 0; i < S.length; i++) { const s = S[i], e = s.f(x, y, z), k = s.k; if (s.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k * 0.25; } else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * 0.25; } } return d; };
  F.S = S; return F;
}
export function sculpt(list, cell) {
  const F = typeof list === 'function' ? list : field(list), S = F.S, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const s of S) if (!s.cut) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], s.lo[i]); hi[i] = Math.max(hi[i], s.hi[i]); }
  const n = [0, 1, 2].map(i => { lo[i] -= cell * 1.6; return Math.ceil((hi[i] + cell * 1.6 - lo[i]) / cell) + 1; }), [nx, ny, nz] = n, Y = nx, Z = nx * ny, V = new Float32Array(nx * ny * nz);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[q++] = F(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const id = new Int32Array(V.length).fill(-1), P = [], off = [0, 1, Y, Y + 1, Z, Z + 1, Z + Y, Z + Y + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]; let m = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + Y * j + Z * k; let neg = 0; for (let c = 0; c < 8; c++) if (V[q + off[c]] < 0) neg++; if (!neg || neg === 8) continue;
    let x = 0, y = 0, z = 0, e = 0; for (const [a, b] of E) { const u = V[q + off[a]], w = V[q + off[b]]; if ((u < 0) === (w < 0)) continue; const t = u / (u - w); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; e++; }
    P.push(lo[0] + (i + x / e) * cell, lo[1] + (j + y / e) * cell, lo[2] + (k + z / e) * cell); id[q] = m++;
  }
  const N = new Float32Array(m * 3), C = new Float32Array(m * 3), h = cell * 0.25, g = [0, 0, 0], grad = (x, y, z) => { g[0] = F(x + h, y, z) - F(x - h, y, z); g[1] = F(x, y + h, z) - F(x, y - h, z); g[2] = F(x, y, z + h) - F(x, y, z - h); const l = Math.hypot(g[0], g[1], g[2]) || 1; g[0] /= l; g[1] /= l; g[2] /= l; };
  for (let i = 0; i < m; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let r = 0; r < 2; r++) { grad(x, y, z); const d = Math.max(-cell * 0.6, Math.min(cell * 0.6, F(x, y, z))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    grad(x, y, z); P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N.set(g, i * 3);
    let d = 1e9, R = 1, G = 1, B = 1; for (const s of S) { if (s.cut) continue; const e = s.f(x, y, z), t = Math.min(1, Math.max(0, 0.5 + 0.5 * (d - e) / s.kc)); if (t > 0) { const c = s.fn ? s.col(x, y, z) : s.col; R += (c.r - R) * t; G += (c.g - G) * t; B += (c.b - B) * t; } d = Math.min(d, e); } C[i * 3] = R; C[i * 3 + 1] = G; C[i * 3 + 2] = B;
  }
  const I = [], quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const A = a * 3, D = b * 3, H = c * 3, ux = P[D] - P[A], uy = P[D + 1] - P[A + 1], uz = P[D + 2] - P[A + 2], vx = P[H] - P[A], vy = P[H + 1] - P[A + 1], vz = P[H + 2] - P[A + 2]; if ((uy * vz - uz * vy) * N[H] + (uz * vx - ux * vz) * N[H + 1] + (ux * vy - uy * vx) * N[H + 2] < 0) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = i + Y * j + Z * k, s = V[q] < 0; if (s !== V[q + 1] < 0) quad(id[q], id[q - Y], id[q - Y - Z], id[q - Z]); if (s !== V[q + Y] < 0) quad(id[q], id[q - 1], id[q - 1 - Z], id[q - Z]); if (s !== V[q + Z] < 0) quad(id[q], id[q - 1], id[q - 1 - Y], id[q - Y]); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('color', new T.BufferAttribute(C, 3)); o.setIndex(I); return o;
}
// Contur închis (în sens trigonometric, în planul xy) întins pe z; muchiile line se netezesc, colțurile rămân colțuri.
export function prism(pts, len, cap = true) {
  const P = [], N = [], I = [], n = pts.length, E = pts.map((p, i) => { const q = pts[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }), h = len / 2;
  const nm = (i, e) => { const a = E[(i + n - 1) % n], b = E[i]; if (a[0] * b[0] + a[1] * b[1] < 0.75) return E[e]; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = nm(i, i), b = nm(j, i), k = P.length / 3; P.push(...pts[i], -h, ...pts[j], -h, ...pts[j], h, ...pts[i], h); N.push(...a, 0, ...b, 0, ...b, 0, ...a, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  if (cap) { const F = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(...p)), []); for (const s of [1, -1]) { const k = P.length / 3; for (const p of pts) { P.push(...p, s * h); N.push(0, 0, s); } for (const [a, b, c] of F) I.push(k + a, ...(s > 0 ? [k + b, k + c] : [k + c, k + b])); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
// Tablă ondulată ca la containere: perete drept, cu fața spre +z, n cute adânci de d. Poza se întinde pe tot peretele.
export function corrug(w, h, n, d) {
  const q = w / n, L = [], P = [], N = [], U = [], I = []; for (let i = 0; i < n; i++) L.push([i * q, 0], [i * q + q * 0.3, 0], [i * q + q * 0.5, -d], [i * q + q * 0.8, -d]); L.push([w, 0]);
  for (let i = 0; i < L.length - 1; i++) { const [a, y] = L[i], [b, z] = L[i + 1], l = Math.hypot(b - a, z - y), k = P.length / 3; P.push(a - w / 2, -h / 2, y, b - w / 2, -h / 2, z, b - w / 2, h / 2, z, a - w / 2, h / 2, y); for (let j = 0; j < 4; j++) N.push((y - z) / l, 0, (b - a) / l); U.push(a / w, 0, b / w, 0, b / w, 1, a / w, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
