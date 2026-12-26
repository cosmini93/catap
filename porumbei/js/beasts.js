// Uliul, pisica și vrabia informatoare: trec de la o hartă la alta împreună cu jocul.
import { Life } from './life.js';
const mixv = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);

export class Beasts {
  constructor(scene) {
    this.g = null; this.spy = null; const L = this.life = new Life(3); L.cat(() => this.g?.cat || null);
    L.bird('uliu', t => { // coboară peste piață, plutește deasupra stolului și urcă la loc
      const h = this.g?.hawk; if (!h) return null; const k = h.t, u = k * 2 - 1, c = Math.cos(h.a), s = Math.sin(h.a), d = u * 34, bend = Math.sin(k * Math.PI) * 5, X = (this.g.me?.x || 0) * 0.45, Z = (this.g.me?.z || 0) * 0.45, y = 6.6 + 14 * u * u, up = Math.max(0, u);
      return { x: X + s * d + c * bend, y, z: Z + c * d - s * bend, ry: Math.atan2(s * 34 + c * Math.cos(k * Math.PI) * 7.8, c * 34 - s * Math.cos(k * Math.PI) * 7.8), roll: Math.sin(k * Math.PI * 2) * 0.35, pitch: -u * 0.32, flap: up > 0.12 ? Math.sin(t * 13) * 0.62 * Math.min(1, up * 3) + 0.1 : Math.sin(t * 2.2) * 0.05 + 0.12, tuck: Math.min(0.8, Math.max(0, -u - 0.22) * 1.3), brake: Math.exp(-9 * u * u), s: 2.5 }; // vine cu aripile strânse, le desface deasupra stolului
    });
    L.bird('vrabie', (t, dt) => { // trece pe deasupra celor trei suspecți și dispare
      const S = this.spy; if (!S) return null; S.t += dt / 0.62; const i = Math.floor(S.t), P = S.p; if (i >= P.length - 1) { this.spy = null; return null; } const a = P[i], b = P[i + 1], k = ease(S.t - i), at = o => o.b ? [o.b.x, o.b.y + 1.9, o.b.z] : o, A = at(a), B = at(b);
      return { x: mixv(A[0], B[0], k), y: mixv(A[1], B[1], k) + Math.sin(k * Math.PI) * 0.7, z: mixv(A[2], B[2], k), ry: Math.atan2(B[0] - A[0], B[2] - A[2]) || 0, roll: 0, pitch: -0.1, flap: Math.sin(t * 46) * 0.9, s: 1.25 };
    });
    scene.add(L.group);
  }
  chirp(me, list) { this.spy = { t: 0, p: [[me.x - 5, me.y + 8, me.z - 5], ...list.map(b => ({ b })), [me.x + 7, me.y + 11, me.z + 6]] }; }
  update(g, t, dt) { this.g = g; this.life.group.visible = !!(g.cat || g.hawk || this.spy); if (this.life.group.visible) this.life.update(t, dt); }
}
