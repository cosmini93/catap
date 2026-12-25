// Împachetarea stolului într-un șir scurt: 12 caractere de porumbel, ca un instantaneu să încapă în 4 KB.
import { HATS } from './pigeons.js';
const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const enc = (v, lo, hi, n) => { const m = 64 ** n - 1; let q = Math.round((Math.min(hi, Math.max(lo, v || 0)) - lo) / (hi - lo) * m), s = ''; for (let i = 0; i < n; i++) { s = A[q & 63] + s; q = Math.floor(q / 64); } return s; };
const dec = (s, p, lo, hi, n) => { let q = 0; for (let i = 0; i < n; i++) q = q * 64 + Math.max(0, A.indexOf(s[p + i])); return lo + q / (64 ** n - 1) * (hi - lo); };
const PI = Math.PI, wrap = a => a - Math.floor((a + PI) / (2 * PI)) * 2 * PI;
export const REC = 12;
export function packBirds(birds) {
  let s = '';
  for (const b of birds) {
    const vis = b.alive && !b.hidden, gun = b.gunT > 0, f = (b.air ? 1 : 0) | (gun ? 2 : 0) | (b.weapon === 'sniper' ? 4 : 0) | (b.exposed > 0 ? 8 : 0) | (vis ? 16 : 0) | (b.gone ? 32 : 0);
    s += enc(b.x, -32, 32, 2) + enc(b.z, -32, 32, 2) + enc(b.y, 0, 32, 2) + enc(wrap(b.yaw), -PI, PI, 2) + A[b.act === 'peck' ? 1 : b.act === 'coo' ? 2 : 0] + A[f] + enc(b.headYaw, -1.6, 1.6, 1) + A[gun ? Math.max(0, HATS.findIndex(h => h.id === b.hat)) : 0];
  }
  return s;
}
export function unpackBirds(s) {
  const out = []; if (typeof s !== 'string') return out;
  for (let p = 0; p + REC <= s.length && out.length < 60; p += REC) { const f = Math.max(0, A.indexOf(s[p + 9])); out.push({ x: dec(s, p, -32, 32, 2), z: dec(s, p + 2, -32, 32, 2), y: dec(s, p + 4, 0, 32, 2), yaw: dec(s, p + 6, -PI, PI, 2), act: ['', 'peck', 'coo'][A.indexOf(s[p + 8])] || '', air: f & 1, gun: f & 2, sn: f & 4, exp: f & 8, vis: f & 16, gone: f & 32, head: dec(s, p + 10, -1.6, 1.6, 1), hat: HATS[A.indexOf(s[p + 11])]?.id || 'fedora' }); }
  return out;
}
