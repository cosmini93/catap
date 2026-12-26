// Forma porumbelului, măsurată după fotografii: trup, aripă strânsă, aripă deschisă, coadă. Penele „coapte” în img/pene.webp folosesc exact aceleași suprafețe.
const cr = (K, t) => { // curbă netedă prin toate punctele din K, t între 0 și 1
  const n = K.length - 1, x = Math.min(n - 1e-7, Math.max(0, t * n)), i = x | 0, f = x - i, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n, i + 2)];
  return b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * f + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * f * f + (3 * v - a[k] - 3 * c[k] + d[k]) * f * f * f));
};
export const mix = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// trupul: inele de la cioc la coadă · [spinare z, y, burtă z, y, jumătate de lățime, unde e mai lat (+ sus, - jos)]
const B = [
  [0.470, 1.030, 0.462, 0.996, 0.024, 0], [0.455, 1.083, 0.441, 0.966, 0.05, 0.1], [0.421, 1.126, 0.416, 0.944, 0.068, 0.12], [0.362, 1.150, 0.387, 0.920, 0.08, 0.1], [0.300, 1.136, 0.364, 0.883, 0.083, 0.05], [0.246, 1.086, 0.351, 0.829, 0.084, 0],
  [0.206, 1.030, 0.345, 0.763, 0.088, 0], [0.167, 0.971, 0.342, 0.688, 0.1, -0.03], [0.122, 0.914, 0.337, 0.600, 0.126, -0.05], [0.062, 0.870, 0.321, 0.508, 0.163, -0.05], [-0.014, 0.838, 0.277, 0.415, 0.2, -0.03], [-0.108, 0.795, 0.183, 0.322, 0.227, 0],
  [-0.216, 0.733, 0.050, 0.250, 0.234, 0], [-0.326, 0.652, -0.105, 0.216, 0.216, 0], [-0.426, 0.572, -0.265, 0.223, 0.176, 0], [-0.516, 0.506, -0.405, 0.276, 0.13, 0.05], [-0.595, 0.462, -0.510, 0.330, 0.096, 0.1], [-0.660, 0.432, -0.600, 0.362, 0.074, 0.1]];
export function body(s, a) { // s de la cioc (0) la coadă (1), a de la spinare (0) la burtă (π)
  const [Tz, Ty, Bz, By, W, e] = cr(B, s), c = Math.cos(a), q = Math.sin(a); return [W * Math.sign(q) * Math.abs(q) ** 0.94 * (1 + e * c), (Ty + By) / 2 + (Ty - By) / 2 * c, (Tz + Bz) / 2 + (Tz - Bz) / 2 * c];
}
// distanța de la axul trupului până la piele, într-o felie z = constant, sub unghiul f (0 = sus)
const RZ = 72, RF = 40, RT = (() => {
  const t = new Float32Array((RZ + 1) * (RF + 1)), S = 160, A = 64;
  for (let i = 0; i <= RZ; i++) { const z = mix(-0.6, 0.3, i / RZ), yc = axis(z), P = []; for (let j = 0; j <= A; j++) { const a = j / A * Math.PI; let p = null, o = body(0.3, a); for (let k = 1; k <= S; k++) { const n = body(0.3 + 0.7 * k / S, a); if ((o[2] - z) * (n[2] - z) <= 0 && o[2] !== n[2]) { const f = (z - o[2]) / (n[2] - o[2]); p = [mix(o[0], n[0], f), mix(o[1], n[1], f)]; } o = n; } if (p) P.push([Math.atan2(p[0], p[1] - yc), Math.hypot(p[0], p[1] - yc)]); } P.sort((x, y) => x[0] - y[0]); for (let j = 0; j <= RF; j++) { const f = j / RF * Math.PI; let k = P.findIndex(q => q[0] >= f); if (k < 0) k = P.length - 1; const b = P[k], c = P[Math.max(0, k - 1)], w = b[0] - c[0]; t[i * (RF + 1) + j] = w > 1e-6 ? mix(c[1], b[1], Math.min(1, Math.max(0, (f - c[0]) / w))) : b[1]; } } return t;
})();
function axis(z) { return z > -0.2 ? 0.56 : 0.56 - (z + 0.2) * -0.3; }
function hug(z, f, off) { const x = Math.min(RZ - 1e-4, Math.max(0, (z + 0.6) / 0.9 * RZ)), y = Math.min(RF - 1e-4, Math.max(0, f / Math.PI * RF)), i = x | 0, j = y | 0, u = x - i, v = y - j, q = i * (RF + 1) + j, r = mix(mix(RT[q], RT[q + 1], v), mix(RT[q + RF + 1], RT[q + RF + 2], v), u) + off, n = f; return [Math.sin(n) * r, axis(z) + Math.cos(n) * r, z]; }
// aripa strânsă: u de la umăr (0) la vârf (1), v de la spinare (0) la marginea de jos (1)
const WF = [ // z, unghi sus, unghi jos, cât stă peste trup sus, la mijloc, jos
  [0.150, 0.98, 1.38, -0.03, -0.028, -0.03], [0.075, 0.6, 1.85, -0.008, 0.004, -0.012], [-0.015, 0.34, 2.06, 0.004, 0.022, 0.006], [-0.115, 0.22, 2.13, 0.007, 0.031, 0.012], [-0.220, 0.17, 2.13, 0.009, 0.036, 0.015], [-0.330, 0.15, 2.07, 0.012, 0.04, 0.018], [-0.440, 0.15, 1.98, 0.016, 0.046, 0.024], [-0.550, 0.2, 1.9, 0.02, 0.05, 0.03]];
const WR = [[-0.440, 0.036, 0.63, 0.28, 0.6, 0.175, 0.312], [-0.550, 0.04, 0.568, 0.222, 0.548, 0.152, 0.333], [-0.660, 0.048, 0.516, 0.17, 0.503, 0.128, 0.353], [-0.770, 0.053, 0.474, 0.128, 0.462, 0.103, 0.369], [-0.875, 0.05, 0.441, 0.09, 0.432, 0.08, 0.381], [-0.975, 0.04, 0.412, 0.054, 0.408, 0.056, 0.39]];
export function wing(u, v) {
  const h = () => { const [z, a, b, o0, o1, o2] = cr(WF, Math.min(1, u / 0.62)); return hug(z, mix(a, b, v), mix(mix(o0, o1, step(0, 0.35, v)), o2, step(0.6, 1, v))); }, r = () => { const [z, x0, y0, x1, y1, x2, y2] = cr(WR, (u - 0.532) / 0.468), a = (1 - v) ** 2, b = 2 * v * (1 - v), c = v * v; return [x0 * a + x1 * b + x2 * c, y0 * a + y1 * b + y2 * c, z]; };
  const k = step(0.535, 0.62, u); if (k <= 0) return h(); if (k >= 1) return r(); const p = h(), q = r(); return p.map((x, i) => mix(x, q[i], k));
}
// aripa deschisă, față de umăr: u de la umăr la vârf, v de la marginea din față la vârful penelor
export const ARM = 0.4, SHOULDER = [0.13, 0.74, 0.1];
export function open(u, v) {
  const h = u > ARM, q = h ? (u - ARM) / (1 - ARM) : u / ARM, L = h ? [0.4 + 0.5 * q, 0.035 - 0.02 * q, 0.13 - 0.2 * q ** 1.7] : [0.4 * q, 0.035 * q, 0.13 * Math.sin(q * 1.5)], f = h ? 0.16 + 1.12 * q ** 1.2 : 0.02 + 0.14 * q, l = h ? 0.46 + 0.14 * Math.sin(Math.PI * q * 0.9) : 0.4 + 0.06 * q;
  return [L[0] + l * v * Math.sin(f), L[1] + 0.055 * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (1 - 0.6 * u) - 0.035 * v, L[2] - l * v * Math.cos(f)];
}
// coada: k de la mijloc (0) la pana din margine (1), v de la rădăcină la vârf, s = cât e desfăcută (0…1)
export function tail(k, v, s) { const w = Math.min(1, k * 3) * 0.045 + Math.max(0, k * 6 - 1) / 5 * 0.022, a = k * mix(0.05, 0.95, s), l = 0.515 - 0.035 * k * k; return [mix(w * (0.8 + 0.5 * v), k * 0.03, s) + Math.sin(a) * l * v, 0.436 + 0.02 * (1 - k * k) - 0.006 * k * 6 * (1 - s) - v * (0.1 + 0.05 * s) + v * v * 0.02, -0.5 - Math.cos(a) * l * v]; }
// unde stă fiecare bucată în poza cu pene (din 1024 x 1024): x, y, lățime, înălțime
export const UV = { body: [2, 2, 508, 1020], wing: [516, 2, 504, 660], open: [516, 668, 504, 176], tail: [516, 850, 504, 170] };
