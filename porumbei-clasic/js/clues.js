// Dosarul: ce ai observat despre fiecare porumbel. Se uită doar la ce se vede pe ecran, deci merge la fel și pentru invitați.
import { look } from './game.js';
import { packMarks } from './wire.js';

// w = cât cântărește (plus = dubios, minus = porumbel), sure = dovadă sigură
export const CLUES = {
  gun: { w: 0, sure: 1, t: 'Are pistol!' }, scan: { w: 0, sure: 1, t: 'Razele X arată un pistol' }, clean: { w: 0, sure: -1, t: 'Razele X: porumbel adevărat' },
  preen: { w: 0, sure: -1, t: 'Își curăță penele' }, quick: { w: -32, t: 'A reacționat imediat' }, late: { w: 34, t: 'A reacționat târziu' }, none: { w: 52, t: 'N-a făcut ca stolul' },
  froze: { w: -30, t: 'A încremenit sub uliu' }, moved: { w: 55, t: 'S-a mișcat sub uliu' }, fled: { w: -28, t: 'S-a speriat imediat' }, slow: { w: 32, t: 'S-a speriat târziu' }, brave: { w: 44, t: 'Nu s-a speriat deloc' },
  dash: { w: 42, t: 'A fugit din senin' }, stare: { w: 34, t: 'Se holbează' }, crate: { w: 42, t: 'Merge drept la valiză' }, brisk: { w: 26, t: 'Merge fără să se oprească' }, bread: { w: -12, t: 'A venit la pâine' }, nobread: { w: 24, t: 'N-a venit la pâine' }, hint: { w: 24, t: 'Vrabia bănuiește pe unul din trei' },
};
export const VERDICT = { '-2': ['Porumbel sigur', 'ok'], '-1': ['Pare porumbel', 'ok'], 0: ['Nu știi încă', ''], 1: ['Dubios', 'mid'], 2: ['Foarte dubios', 'hot'], 3: ['Agent sigur', 'hot'] };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Dosar {
  constructor(game, on) { this.g = game; this.on = on; this.r = new Map(); this.mark = new Map(); this.E = null; this.k = 0; this.right = 0; this.lag = game.o.mirror ? 0.19 : 0; this.slag = game.o.mirror ? 0.26 : 0; this.want = game.wanted || null; this.intel = []; }
  rec(b) { let r = this.r.get(b.id); if (!r) this.r.set(b.id, r = { s: 0, sure: 0, n: [], px: b.x, pz: b.z, v: 0, still: 0, run: 0, bee: 0, pr: 0, e: 0, ve: 0, lm: 0, sc: b.sc, los: false, vis: false, bv: 0 }); return r; }
  note(b, k) {
    const r = this.rec(b), c = CLUES[k]; if (r.sure) return; const again = r.n.filter(x => x === k).length; r.s = clamp(r.s + c.w * 0.75 ** again, -100, 100); if (c.sure) r.sure = c.sure; r.n.push(k); if (r.n.length > 8) r.n.shift(); this.on?.(b, k, c);
  }
  forget(b) { this.r.delete(b.id); this.mark.delete(b.id); }
  verdict(b) { const r = this.r.get(b.id); return !r ? 0 : r.sure ? r.sure > 0 ? 3 : -2 : r.s >= 70 ? 2 : r.s >= 30 ? 1 : r.s <= -28 ? -1 : 0; }
  matches(b) { return (this.want ? [this.want, ...this.intel] : this.intel).some(w => b.color % 8 === w.c && (b.ring || 0) === w.r); }
  card(b) { const v = this.verdict(b), r = this.r.get(b.id), n = r?.n.at(-1); return { v, title: VERDICT[v][0], k: VERDICT[v][1], note: n ? CLUES[n].t : 'Privește-l câteva secunde', look: look(b), match: this.matches(b) }; }
  toggle(b) { const k = ((this.mark.get(b.id) || 0) + 1) % 3; if (k) this.mark.set(b.id, k); else this.mark.delete(b.id); return k; }
  code() { return packMarks(this.mark); }

  // eye: {x,y,z, yaw,pitch, tx,ty (tangentele jumătăților de unghi), zoom}
  update(dt, eye) {
    const g = this.g, m = g.me, ev = g.ev; if (dt <= 0) return; this.k++;
    if (ev && ev.need && ev.n !== this.E?.n) { this.E = { n: ev.n, k: ev.k, t0: g.t - ev.age, done: false }; for (const r of this.r.values()) { r.e = r.ve = r.lm = 0; r.mv0 = undefined; } }
    const E = this.E, age = E ? g.t - E.t0 - this.lag : 99, close = E && !E.done && age > 2.7, cp = Math.cos(eye.pitch), sp = Math.sin(eye.pitch), sy = Math.sin(eye.yaw), cy = Math.cos(eye.yaw), R = eye.zoom ? 34 : 18, C = g.crumbs, eyeP = { x: eye.x, y: eye.y, z: eye.z };
    if (C !== this.C && (!C || !this.C || C.x !== this.C.x)) { for (const [id, r] of this.r) { if (this.C && this.Ct > 8.5 && r.bv > 3.5 && r.b0 > 5 && r.b0 < 13 && r.bm > 4.6 && g.birds[id]?.alive) this.note(g.birds[id], 'nobread'); r.bv = 0; r.b0 = undefined; r.bm = 99; r.bd = false; } this.C = C; this.Ct = 0; } if (C) this.Ct += dt;
    for (const b of g.birds) {
      if (b === m || !b.alive || b.hidden || b.gone || g.pal(b)) continue; const r = this.rec(b), dx = b.x - eye.x, dy = b.y + 0.6 - eye.y, dz = b.z - eye.z;
      const raw = Math.hypot(b.x - r.px, b.z - r.pz) / dt, act = b.act, busy = act === 'peck' || act === 'coo' || act === 'preen'; r.px = b.x; r.pz = b.z; if (raw < 14) r.v += (raw - r.v) * Math.min(1, dt * 12);
      const zf = dx * sy * cp - dy * sp + dz * cy * cp, xr = -dx * cy + dz * sy, yu = dx * sy * sp + dy * cp + dz * cy * sp, near = Math.hypot(dx, dz) < R && zf > 0.4 && Math.abs(xr) < zf * eye.tx * 0.97 && Math.abs(yu) < zf * eye.ty * 0.97; if (near && (this.k + b.id) % 5 === 0 || near && !r.near) r.los = g.w.sees(eyeP, b, 0); r.near = near; const vis = r.vis = near && r.los;
      if (vis && b.gun > 0.5 && b.gunT > 0) this.note(b, 'gun'); if (vis && act === 'preen') { if ((r.pr += dt) > 0.6) this.note(b, 'preen'); } else r.pr = 0; if (r.sure) continue;
      // reacția la un eveniment al stolului
      if (E && !E.done && age >= 0) {
        if (vis) r.ve += dt; const upset = b.sc > E.t0 - 0.6;
        if (E.k === 'hawk') { const mv = r.v > 0.45 || busy || b.air; r.mv0 ??= mv; if (mv) r.lm = age; } else if (!r.e && (E.k === 'coo' ? act === 'coo' : b.air)) { r.e = 1; if (age > 0.09 && vis && !upset) age < 0.45 ? this.note(b, 'quick') : age > 0.97 && this.note(b, 'late'); }
        if (close && r.ve > 1.5 && !upset) { if (E.k !== 'hawk') { if (!r.e) this.note(b, 'none'); } else if (r.lm > 1.8) this.note(b, 'moved'); else if (r.lm > 1) this.note(b, 'late'); else if (r.mv0) this.note(b, 'froze'); }
      }
      // reacția la o sperietură: foc de armă, petardă, pisică
      if (b.sc && b.sc !== r.sc) { r.sc = b.sc; r.so = 1; } if (r.so) { const a = g.t - b.sc - this.slag; if (a >= 0) { if (r.v > 2.2 || b.air) { r.so = 0; if (vis) a < 0.34 ? this.note(b, 'fled') : a > 0.45 && this.note(b, 'slow'); } else if (a > 1.35) { r.so = 0; if (vis && b.y < 0.5) this.note(b, 'brave'); } } }
      // purtare ciudată când nu se întâmplă nimic
      const calm = !(b.sc > g.t - 3), ground = !b.air && b.y < 0.4, hawk = E?.k === 'hawk' && age < 6.5;
      if (vis && ground && calm && !hawk && r.v < 0.14 && !busy) { if ((r.still += dt) > 2.5) { this.note(b, 'stare'); r.still = -4; } } else if (r.v > 0.14 || busy || hawk) r.still = Math.min(0, r.still);
      if (vis && ground && calm && r.v > 2.9) { if ((r.run += dt) > 0.28) { this.note(b, 'dash'); r.run = -3; } } else if (r.run > 0) r.run = Math.max(0, r.run - dt);
      if (vis && ground && calm && !C && r.v > 1.6 && r.v < 2.1) {
        r.bee += dt; if (r.bee > 1.2) { const c = [...g.crates.filter(c => c.y < 0.2), ...g.files].find(c => { const ex = c.x - b.x, ez = c.z - b.z, d = Math.hypot(ex, ez); return d > 0.8 && d < 16 && (ex * Math.sin(b.yaw) + ez * Math.cos(b.yaw)) / d > 0.95; }); if (c && !c.p && c.p !== 0) { this.note(b, 'crate'); r.bee = -3; } else if (r.bee > 2.4) { this.note(b, 'brisk'); r.bee = -3; } }
      } else if (r.bee > 0) r.bee = Math.max(0, r.bee - dt * 3);
      if (C) { const d = Math.hypot(b.x - C.x, b.z - C.z); r.b0 ??= d; r.bm = Math.min(r.bm ?? 99, d); if (vis) { r.bv += dt; if (!r.bd && r.b0 > 5 && d < 3.4 && this.Ct < 11) { r.bd = true; this.note(b, 'bread'); } } }
    }
    if (close) E.done = true;
  }
}
