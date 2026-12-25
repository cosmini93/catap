// Porumbelul: o singură piele modelată; aripile, coada, gâtul și picioarele se mișcă în shader. Tot stolul = două plase, aproape și departe.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, sculpt, field, box, warp, hex } from './geo.js';
import { birdMaterial, worldMaterial, PLUMAGE, RINGS } from './look.js';
export { PLUMAGE, RINGS };

// ---- pielea ----
const BODY = [
  { p: [0, 0.55, -0.06], r: [0.232, 0.222, 0.385], rx: -0.3, k: 0.1 }, { p: [0, 0.615, 0.165], r: [0.222, 0.232, 0.205], k: 0.12 },
  { a: [0, 0.5, -0.28], b: [0, 0.482, -0.55], r: 0.135, q: 0.05, k: 0.1 }, { a: [0, 0.73, 0.2], b: [0, 0.965, 0.312], r: 0.162, q: 0.098, k: 0.1 },
  { p: [0, 1.045, 0.365], r: [0.106, 0.106, 0.127], k: 0.045 }, { p: [0, 1.032, 0.44], r: [0.066, 0.064, 0.08], k: 0.04 }, { p: [0.105, 0.39, -0.02], r: [0.072, 0.11, 0.085], m: 1, k: 0.07 }];
const F0 = field(BODY);
function side(z, a, off) { // punctul de pe corp aflat pe raza care pleacă din șira spinării sub unghiul a
  const ay = z > -0.28 ? 0.53 + (z + 0.28) * 0.2 : 0.505 + (z + 0.28) * 0.08, s = Math.sin(a), c = Math.cos(a); let r = 0.6; for (let i = 0; i < 30 && r > 0.045; i++) { const d = F0(s * r, ay + c * r, z); if (d < 0.002) break; r -= Math.max(d * 0.85, 0.002); }
  r = Math.max(r, 0.045) + off; return [s * r, ay + c * r, z];
}
const lerp = (a, b, t) => a + (b - a) * t, ARM = 0.42;
function fold(u, v) {
  if (u <= ARM) { const q = u / ARM; return side(lerp(0.13 + 0.12 * Math.sin(q * 2.5), -0.47 + 0.13 * q, v), lerp(0.36 + q * 1.24, 0.17 + q * 1.24, v), -0.016 + 0.044 * Math.min(1, v * 4.5) ** 0.6 + 0.016 * Math.sin(Math.PI * v) + 0.008 * (1 - q) - 0.016 * Math.max(0, v - 0.8) * 5 * (1 - q)); }
  const q = (u - ARM) / (1 - ARM); return side(lerp(0.235 - 0.12 * q, -0.34 - 0.42 * q, v), lerp(1.62 - 0.12 * q, 1.41 - 1.08 * q, v), 0.013 - 0.007 * q);
}
function open(u, v) {
  const h = u > ARM, q = h ? (u - ARM) / (1 - ARM) : u / ARM, L = h ? [0.36 + 0.5 * q, 0.03 - 0.02 * q, 0.11 - 0.22 * q ** 1.6] : [0.36 * q, 0.03 * q, 0.11 * Math.sin(q * 1.57)], f = h ? 0.2 + 1.02 * q ** 1.15 : 0.03 + 0.17 * q, l = h ? 0.4 + 0.07 * Math.sin(Math.PI * q) : 0.35 + 0.05 * q;
  return [L[0] + l * v * Math.sin(f), L[1] + 0.05 * Math.sin(Math.PI * v) * (1 - 0.6 * u) - 0.03 * v, L[2] - l * v * Math.cos(f)];
}
function sheet(nu, nv, part, rest, alt, up) { // o foaie de pene cu două poziții: strânsă și deschisă
  const P = [], O = [], M = [], I = [], sd = part === 2 ? -1 : 1, mir = part < 4;
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, a = rest(u, v), b = alt(u, v); P.push(mir ? a[0] * sd : a[0], a[1], a[2]); O.push(mir ? b[0] * sd : b[0], b[1], b[2]); M.push(u, v, part, 0); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(...(sd * up > 0 ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new T.Float32BufferAttribute(O, 3)); g.setAttribute('aU', new T.Float32BufferAttribute(M, 4)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const tail = s => (u, v) => { const k = (u - 0.5) * 2, a = k * s, l = 0.43 - 0.03 * k * k; return [Math.sin(a) * l * v + k * 0.035, 0.505 + 0.016 * (1 - k * k) - v * (0.045 + (s > 0.5 ? 0.05 : 0)), -0.42 - Math.cos(a) * l * v]; };
const tag = (g, part, u = 0, v = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = u; a[i * 4 + 1] = v; a[i * 4 + 2] = part; } g.setAttribute('aU', new T.BufferAttribute(a, 4)); return g; };
const at = (g, x, y, z) => g.translate(x, y, z);
function skin(near) {
  const parts = [tag(sculpt(BODY, near ? 0.031 : 0.062), 0)], S = near ? [18, 6] : [8, 4];
  parts.push(sheet(...S, 2, fold, open, 1), sheet(...S, 3, fold, open, 1), sheet(near ? 12 : 6, near ? 4 : 2, 4, tail(0.13), tail(0.8), 1));
  // cioc și ceară
  const bk = near ? sculpt([{ a: [0, 1.042, 0.468], b: [0, 1.024, 0.555], r: 0.031, q: 0.016, c: '#33323b', k: 0.02 }, { a: [0, 1.026, 0.55], b: [0, 1.003, 0.582], r: 0.017, q: 0.007, c: '#23222a', k: 0.02 }, { a: [0, 1.02, 0.468], b: [0, 1.004, 0.553], r: 0.02, q: 0.008, c: '#4b4650', k: 0.008 }, { p: [0.0135, 1.064, 0.494], r: [0.0165, 0.0125, 0.026], m: 1, c: '#dcd5cf', k: 0.01, kc: 0.004 }], 0.0095)
    : paint(warp(new T.ConeGeometry(0.036, 0.15, 6), v => { const y = v.y; v.y = 1.03 + v.z - (y + 0.05) * 0.22; v.z = y + 0.505; }), (x, y, z) => hex(z < 0.5 && y > 1.045 ? '#dcd5cf' : '#33323b'));
  parts.push(tag(bk, 1));
  for (const s of [-1, 1]) {
    const e = (r, x, y, z, c, part, sx, n) => { const g = new T.SphereGeometry(r, near ? n : 5, near ? n * 0.7 | 0 : 4); g.scale(sx, 1, 1); at(g, s * x, y, z); parts.push(tag(paint(g, c), part)); };
    e(0.037, 0.0885, 1.075, 0.405, '#7c828e', 1, 0.36, 11); e(0.0305, 0.0935, 1.075, 0.406, '#f0761a', 7, 0.5, 12); e(0.0165, 0.1035, 1.075, 0.409, '#0a0709', 7, 0.5, 10); if (near) e(0.0046, 0.1115, 1.0825, 0.4155, '#ffffff', 7, 0.6, 5);
    // picioare
    const L = s < 0 ? 5 : 6, c1 = '#d9574f', c2 = '#b8433f', x = s * 0.105, sh = new T.CylinderGeometry(0.028, 0.0185, 0.3, near ? 8 : 5); parts.push(tag(paint(at(sh, x, 0.185, -0.02), (X, y) => hex(near && ((y * 40) | 0) & 1 ? c2 : c1)), L));
    if (near) parts.push(tag(paint(at(new T.CylinderGeometry(0.06, 0.03, 0.11, 9), x, 0.325, -0.02), '#8d97a8'), L));
    for (const a of [-0.6, 0, 0.6, Math.PI]) { const l = a > 3 ? 0.085 : 0.135, t = new T.CylinderGeometry(0.009, 0.0165, l, near ? 6 : 4); t.rotateX(Math.PI / 2); at(t, 0, 0, l / 2); const k = near && new T.ConeGeometry(0.0085, 0.032, 5); if (k) { k.rotateX(Math.PI / 2 + 0.3); at(k, 0, -0.003, l + 0.012); } for (const [g, c] of [[t, c1], [k, '#2b2528']]) if (g) { g.rotateY(a); at(g, x, 0.02, -0.02); parts.push(tag(paint(g, c), L, 0, 1)); } }
    if (s < 0) parts.push(tag(paint(at(new T.CylinderGeometry(0.036, 0.036, 0.05, near ? 12 : 7), x, 0.17, -0.02), '#ffffff'), 8));
  }
  const g = merge(parts, { aO: [3, 0], aU: [4, 0] }); g.deleteAttribute('mat'); return g;
}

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
  for (const s of [-1, 1]) { const l = new T.SphereGeometry(0.052, 16, 12); l.scale(0.28, 0.86, 1.12); l.rotateY(s * -0.18); at(l, s * 0.106, 1.072, 0.415); add(l, '#0c0d13', 12); const r = new T.TorusGeometry(0.05, 0.0065, 6, 20); r.scale(1.12, 0.88, 1); r.rotateY(Math.PI / 2 - s * 0.18); at(r, s * 0.114, 1.073, 0.415); add(r, '#d9b24a', 13); const t = box(0.008, 0.01, 0.17); at(t, s * 0.112, 1.09, 0.3); add(t, '#d9b24a', 13); }
  const b = new T.TorusGeometry(0.1, 0.007, 6, 18, 2.2); b.rotateX(Math.PI / 2); b.rotateY(-0.47); at(b, 0, 1.095, 0.4); add(b, '#d9b24a', 13); return merge(p);
}

function keyGeo() { // cheia de întors de pe spatele porumbelului de tablă
  const p = [], add = (g, y) => p.push(M(paint(g.translate(0, y, 0), '#e2b23c'), 13)); add(new T.CylinderGeometry(0.018, 0.022, 0.2, 10), 0.02); add(new T.SphereGeometry(0.036, 10, 8), 0.13); for (const s of [-1, 1]) { const r = new T.TorusGeometry(0.058, 0.02, 7, 18); r.translate(s * 0.074, 0, 0); add(r, 0.15); } return merge(p);
}

// ---- stolul ----
const V = (x, y, z) => new T.Vector3(x, y, z), m1 = new T.Matrix4(), m2 = new T.Matrix4(), root = new T.Matrix4(), body = new T.Matrix4(), head = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), pv = V(), sv = V(), HID = new T.Matrix4().makeScale(0, 0, 0), ONE = V(1, 1, 1);
const trs = (m, x, y, z, rx, ry, rz, s = 1) => { e.set(rx, ry, rz, 'YXZ'); return m.compose(pv.set(x, y, z), q.setFromEuler(e), sv.set(s, s, s)); };
const about = (m, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return m.set(1, 0, 0, 0, 0, c, -s, y - c * y + s * z, 0, s, c, z - s * y - c * z, 0, 0, 0, 1); }; // rotație pe X în jurul punctului (y, z)
let blobT;
function blobTex() { if (blobT) return blobT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(18,14,26,.66)'); g.addColorStop(0.5, 'rgba(18,14,26,.32)'); g.addColorStop(1, 'rgba(18,14,26,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return blobT = new T.CanvasTexture(c); }

export class FlockMesh {
  constructor(scene, max) {
    this.max = max; const mat = birdMaterial(), dep = birdMaterial(true), I = (g, m, o = {}) => { const k = new T.InstancedMesh(g, m, max); k.frustumCulled = false; k.castShadow = k.receiveShadow = true; k.count = 0; Object.assign(k, o); scene.add(k); return k; };
    this.lod = [skin(true), skin(false)].map(g => { for (const n of ['iA', 'iB', 'iC', 'iD', 'iE']) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage)); return I(g, mat, { customDepthMaterial: dep }); });
    const pm = this.pm = worldMaterial({ prop: true, k: 5 }), hm = this.hm = worldMaterial({ prop: true, k: 5 }); hm.side = T.DoubleSide;
    this.gun = I(gunGeo(), pm); this.rifle = I(sniperGeo(), pm); this.glass = I(glassesGeo(), pm); this.key = I(keyGeo(), pm); this.hats = {}; for (const h of HATS) this.hats[h.id] = null; this.mkHat = id => this.hats[id] ||= I(hatGeo(id), hm);
    this.blob = I(new T.PlaneGeometry(1.15, 1.45).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { castShadow: false, renderOrder: 1 });
  }
  get tris() { return this.lod.reduce((s, m) => s + m.geometry.index.count / 3 * m.count, 0); }
  // b: {x,y,z,yaw,scale,peck,bob,headYaw,flap,flapT,air,step,walk,bow,gun,weapon,hat,color,ring,seed,alive,sway,drop,preen}
  update(birds, cam, time = 0, near = 9) {
    const n = [0, 0], cnt = {}; let bl = 0; const put = (m, k, a) => { const c = cnt[k] || 0; m.setMatrixAt(c, a); cnt[k] = c + 1; };
    for (const b of birds) {
      if (b.hidden || bl >= this.max) continue;
      const s = b.scale || 1, air = b.air || 0, peck = b.peck || 0, bow = b.bow || 0, fl = b.flap || 0, pr = b.preen || 0, gun = b.gun || 0, drop = (b.drop || 0) - bow * 0.03 - peck * 0.035 + Math.abs(Math.sin(b.step || 0)) * 0.016 * (b.walk || 0) - (b.land || 0) * 0.1, seed = b.seed ??= Math.random();
      const gy = b.gy ?? b.y, bs = Math.max(0.01, 1 - (b.y - gy) * 0.3); trs(root, b.x, gy + 0.025, b.z, 0, b.yaw, 0, s * bs); this.blob.setMatrixAt(bl++, root);
      trs(root, b.x, b.y, b.z, 0, b.yaw, 0, s);
      const breathe = Math.sin(time * 2.6 + seed * 40) * 0.5 + 0.5, pitch = peck * 0.62 + bow * 0.2 - fl * 0.34 * (b.vyN ?? 0.6) + (b.kick || 0) * -0.14, nk = peck * 1.62 + bow * 0.85 + pr * 0.62 + fl * 0.16 - pitch * (peck > 0.05 ? 0 : 0.8) + (b.look3 || 0), yaw = (b.headYaw || 0) * (1 - pr) + pr * (seed > 0.5 ? 2.25 : -2.25), roll = (b.sway || 0) + (b.bank || 0) * fl, bob = (b.bob || 0) * 0.07 + bow * 0.02;
      const fT = b.flapT || 0, beat = Math.sin(fT), up = Math.max(0, Math.cos(fT)), sw = (b.walk || 0) * (1 - fl), a = Math.sin(b.step || 0) * 0.52 * sw, li = Math.cos(b.step || 0), bt = (time * 0.31 + seed * 9) % 1, blink = bt > 0.965 ? Math.sin((bt - 0.965) / 0.035 * Math.PI) : 0;
      const L = cam && (b.x - cam.x) ** 2 + (b.y - cam.y) ** 2 + (b.z - cam.z) ** 2 > near * near ? 1 : 0, m = this.lod[L], g = m.geometry.attributes, i = n[L]++;
      m.setMatrixAt(i, root); g.iA.setXYZW(i, yaw, nk, bob, Math.min(1.4, bow * 1.1 + breathe * 0.1 + (b.puff || 0)));
      g.iB.setXYZW(i, fl, beat * 0.95 * (b.glide ? 0.12 : 1) + 0.12 + (b.glide ? 0.12 : 0), Math.min(1, fl * (0.35 + (b.land || 0) * 0.65) + bow * 0.75), pitch); g.iC.setXYZW(i, a, -a, fl, Math.max(blink, b.shut || 0)); g.iD.setXYZW(i, b.color % 8, b.ring || 0, seed, roll); g.iE.setXYZW(i, drop + fl * up * 0.03 + breathe * 0.003, gun * 0.3, Math.max(0, -li) * 0.055 * sw, Math.max(0, li) * 0.055 * sw);
      // corpul și capul, aceleași rotații ca în shader, pentru armă, ochelari și pălărie
      if (gun > 0.02 || (b.hatOn || 0) > 0.02 || b.tin) {
        m1.makeTranslation(0, drop, 0); trs(m2, 0, 0.4, 0, 0, 0, roll); m1.multiply(m2).multiply(m2.makeTranslation(0, -0.4, 0)).multiply(about(m2, 0.4, -0.02, pitch)); body.multiplyMatrices(root, m1); if (b.tin) { trs(m1, 0, 0.7, -0.09, -0.25, time * 3.2, 0); put(this.key, 'k', m2.multiplyMatrices(body, m1)); }
        if (gun > 0.02) { trs(m1, 0.285, 0.565 - (1 - gun) * 0.2, 0.33 - (b.kick || 0) * 0.12, pitch * -1 - (b.aimPitch || 0) - (b.kick || 0) * 0.6, 0, 0, gun * 1.25); put(b.weapon === 'sniper' ? this.rifle : this.gun, b.weapon === 'sniper' ? 'r' : 'g', m2.multiplyMatrices(body, m1)); }
        if ((b.hatOn || 0) > 0.02) { head.copy(body).multiply(m1.makeTranslation(0, 0, bob)).multiply(m1.makeTranslation(0, 0, 0.24)).multiply(m1.makeRotationY(yaw)).multiply(m1.makeTranslation(0, 0, -0.24)).multiply(about(m1, 0.7, 0.17, nk * 0.7)).multiply(about(m1, 1, 0.33, nk * 0.3)); if (b.hatOn > 0.3) put(this.glass, 'o', head); trs(m1, 0, 1.128 + (1 - b.hatOn) * 0.5, 0.352, -0.1, (1 - b.hatOn) * 4, 0, 0.18 + 0.58 * b.hatOn); const id = b.hat in this.hats ? b.hat : 'fedora'; put(this.mkHat(id), id, m2.multiplyMatrices(head, m1)); }
      }
    }
    this.lod.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iB', 'iC', 'iD', 'iE']) m.geometry.attributes[k].needsUpdate = true; });
    this.blob.count = bl; this.blob.instanceMatrix.needsUpdate = true; for (const [m, k] of [[this.gun, 'g'], [this.rifle, 'r'], [this.glass, 'o'], [this.key, 'k'], ...Object.entries(this.hats).map(([k, m]) => [m, k])]) if (m) { m.count = cnt[k] || 0; m.instanceMatrix.needsUpdate = true; }
  }
}
