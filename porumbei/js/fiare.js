// Pisica, uliul, pescărușii și vrabia: trupuri cu oase (om/*.js), mișcate după cum calcă și cum bat din aripi cele adevărate.
import * as T from '../vendor/three.module.min.js';
import { has } from './oameni.js';

export const opt = { fur: 7 }; // câte straturi de fire are blana pisicii (stage.js alege după telefon)
const TAU = Math.PI * 2, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mixv = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), fr = x => x - Math.floor(x);
const E = new T.Euler(), Q = [0, 1, 2].map(() => new T.Quaternion()), X = [0, 1, 2].map(() => new T.Vector3()), q = new T.Quaternion(), v = new T.Vector3(), w = new T.Vector3();
const set = (r, b, x, y = 0, z = 0) => { r[b * 3] = x; r[b * 3 + 1] = y; r[b * 3 + 2] = z; };

// două oase care duc un picior într-un punct (z, y față de prima încheietură); s = încotro se îndoaie: 1 genunchiul în față, -1 cotul în spate
function leg(r, J, b, z, y, s) {
  const y1 = J[b + 1][1] - J[b][1], z1 = J[b + 1][2] - J[b][2], y2 = J[b + 2][1] - J[b + 1][1], z2 = J[b + 2][2] - J[b + 1][2], l1 = Math.hypot(y1, z1), l2 = Math.hypot(y2, z2), D = clamp(Math.hypot(y, z), Math.abs(l1 - l2) + 0.05, l1 + l2 - 0.006), aT = Math.atan2(z, -y);
  const A = Math.acos(clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1)), B = Math.acos(clamp((l2 * l2 + D * D - l1 * l1) / (2 * l2 * D), -1, 1)), t1 = Math.atan2(z1, -y1) - (aT + s * A), t2 = Math.atan2(z2, -y2) - (aT - s * B);
  r[b * 3] = t1; r[b * 3 + 3] = t2 - t1; return t2; // cât s-a rotit cu totul al doilea os
}
// Pisica: get() întoarce { x, y, z, yaw, step, speed, crouch, pitch } sau null
export function cat(people, get) {
  let p = null, k = 0, air = 0, sp = 0, low = 0;
  return { update(t, dt) {
    const c = get(); if (!c) { if (p) p.mesh.visible = false; return; } if (!p) { if (!has('pisica')) return; p = people.add('pisica', opt.fur); if (!p) return; } p.mesh.visible = true; people.fur(p.mesh, opt.fur);
    const J = p.m.J, r = p.rot, S = 1.04, u = Math.min(1, dt * 9); sp += ((c.speed || 0) - sp) * u; k += ((c.crouch || 0) - k) * u; air += (sm(0.02, 0.3, c.y || 0) - air) * Math.min(1, dt * 16); low += ((sp < 0.25 ? 1 : 0) - low) * Math.min(1, dt * 3);
    const f = c.step / TAU * 1.36, go = sm(0.1, 0.9, sp) * (1 - air), trot = sm(2.4, 3.4, sp), duty = mixv(0.64, 0.5, trot), L = 1.78 / S * duty * go * mixv(1, 0.8, k), br = Math.sin(t * 2.1) * 0.012, cy = Math.cos(f * TAU), sy = Math.sin(f * TAU), c2 = Math.cos(f * 2 * TAU + 0.6); r.fill(0);
    // trupul: coboară la pândă, se leagănă ușor la fiecare pas
    p.dy = -0.24 * k - 0.03 * go + 0.014 * c2 * go; p.dx = 0.012 * sy * go;
    set(r, 0, -(c.pitch || 0) + 0.02 * k, 0.05 * cy * go, 0.035 * sy * go); set(r, 1, br + 0.03 * k, -0.05 * cy * go, -0.02 * sy * go); set(r, 2, 0.03 * k - br, -0.05 * cy * go, -0.03 * sy * go);
    // gâtul și capul: întinse înainte la pândă, cu privirea dreaptă
    const lk = (1 - k) * (0.35 * Math.sin(t * 0.7) * sm(0, 0.6, Math.sin(t * 0.31 + 1)) * (0.4 + 0.6 * low)); set(r, 3, 0.3 * k + 0.03 * c2 * go - 0.05 * go, lk * 0.45); set(r, 4, -0.36 * k - 0.03 * c2 * go + (c.pitch || 0) * 0.6, lk * 0.6, 0.05 * Math.sin(t * 0.53) * (1 - k));
    // coada: lăsată în jos la pândă, cu vârful neliniștit; altfel ridicată puțin și legănată
    const tw = Math.sin(t * 1.6), tip = Math.sin(t * 5.2) * sm(0.2, 0.8, Math.sin(t * 0.9)) * (0.3 + 0.7 * k); set(r, 5, 0.42 * (1 - k) + 0.12 * k + 0.05 * tw - 0.3 * air, 0.12 * Math.sin(t * 1.1) - 0.05 * cy * go); set(r, 6, 0.1 * (1 - k) + 0.05 * tw, 0.2 * Math.sin(t * 1.1 - 0.7)); set(r, 7, 0.28 * (1 - k) + 0.04, 0.28 * Math.sin(t * 1.1 - 1.4) + 0.12 * tip); set(r, 8, 0.4 * (1 - k) + 0.1 * tip, 0.34 * Math.sin(t * 1.1 - 2.1) + 0.5 * tip);
    // unde au ajuns bazinul și pieptul
    for (let b = 0; b < 3; b++) { q.setFromEuler(E.set(r[b * 3], r[b * 3 + 1], r[b * 3 + 2], 'YXZ')); if (!b) { Q[0].copy(q); X[0].set(J[0][0] + p.dx, J[0][1] + p.dy, J[0][2]); } else { Q[b].copy(Q[b - 1]).multiply(q); X[b].set(J[b][0] - J[b - 1][0], J[b][1] - J[b - 1][1], J[b][2] - J[b - 1][2]).applyQuaternion(Q[b - 1]).add(X[b - 1]); } }
    for (let i = 0; i < 4; i++) {
      const fore = i < 2, side = i & 1, b = (fore ? 9 : 15) + side * 3, m = fore ? 2 : 0, ph = fr(f + (fore ? mixv(0.25, 0.5, trot) : 0) + side * 0.5), st = ph < duty, s = st ? ph / duty : (ph - duty) / (1 - duty), e = sm(0, 1, s);
      const z0 = fore ? J[b + 2][2] + 0.03 : J[b + 2][2] + 0.1, zf = z0 + (st ? 0.5 - s : e - 0.5) * L, lift = st ? 0 : Math.sin(Math.PI * Math.pow(s, 0.85)) * (fore ? 0.17 : 0.13) * go * (1 - 0.35 * k); // pe pământ laba stă, trupul trece peste ea
      let tz, ty, a3; if (fore) { a3 = st ? -0.5 * sm(0.72, 1, s) * go : mixv(-0.5, 0, sm(0.55, 1, s)) * go - Math.sin(Math.PI * Math.min(1, s * 1.25)) * 0.9 * go; tz = zf; ty = J[b + 2][1] + lift + 0.1 * Math.max(0, -a3) * 0.6; }
      else { a3 = st ? 0.08 * go - 0.85 * sm(0.3, 1, s) * go : mixv(-0.77, 0.08, sm(0.1, 0.9, s)) * go; const lz = 0.075, ly = J[b + 2][1] - 0.03, ca = Math.cos(a3), sa = Math.sin(a3); tz = zf + lz - (lz * ca + ly * sa); ty = 0.03 + lift + ly * ca - lz * sa; } // glezna urcă pe măsură ce călcâiul se ridică
      v.set(J[b][0] - J[m][0], J[b][1] - J[m][1], J[b][2] - J[m][2]).applyQuaternion(Q[m]).add(X[m]); w.set(J[b + 2][0], ty, tz).sub(v); if (air > 0.001) { w.y = mixv(w.y, fore ? -0.42 : -0.5, air); w.z = mixv(w.z, fore ? 0.5 : -0.62, air); w.x *= 1 - air; }
      w.applyQuaternion(q.copy(Q[m]).invert()); const total = leg(r, J, b, w.z, w.y, fore ? -1 : 1); r[b * 3 + 2] = clamp(Math.atan2(w.x - (J[b + 2][0] - J[b][0]), -w.y), -0.3, 0.3);
      r[b * 3 + 6] = -total - a3 * (1 - air) + air * (fore ? 0.5 : 0.9) + (c.pitch || 0) * (1 - air);
    }
    people.put(p, c.x, (c.y || 0) + 0.005, c.z, c.yaw, S);
  } };
}
// Uliul, pescărușul și vrabia. path(t, dt) întoarce { x, y, z, ry, roll, pitch, flap, tuck, s } sau null; flap = cât de sus sunt aripile, tuck = cât de strânse
export function bird(people, kind, path) {
  let p = null, lag = 0, old = 0, up = 0; const sm1 = kind === 'vrabie' ? 0.35 : 1;
  return { update(t, dt) {
    const o = path(t, dt); if (!o) { if (p) p.mesh.visible = false; return; } if (!p) { if (!has(kind)) return; p = people.add(kind); if (!p) return; p.mesh.receiveShadow = false; } p.mesh.visible = true;
    const r = p.rot, f = o.flap || 0, roll = o.roll || 0, k = Math.min(1, dt * 15), k2 = o.tuck || 0, sp = clamp((f - old) / Math.max(dt, 0.004) / 6, -1, 1); old = f; lag += (f - lag) * k; up += (Math.max(0, sp) - up) * Math.min(1, dt * 20); r.fill(0);
    const hand = clamp((lag - f) * 1.5, -0.7, 0.7) - 0.1 - 0.12 * k2, sw = 0.22 * up * sm1 + 0.5 * k2, bk = 0.5 * up * sm1 + 0.95 * k2, tip = clamp((lag - f) * 0.8, -0.4, 0.4) + 0.06; p.dy = -f * 0.07 * sm1;
    set(r, 0, o.pitch || 0, 0, roll); set(r, 1, -(o.pitch || 0) * 0.5, 0, -roll * 0.6); set(r, 2, 0.05 + (o.brake || 0) * 0.5, 0, -roll * 0.35 + 0.05 * Math.sin(t * 1.7));
    for (const [b, s] of [[3, 1], [6, -1]]) { set(r, b, 0.1 * sp * sm1, s * (-0.35 * k2 + sw * 0.6), s * f); set(r, b + 1, 0, s * bk, s * hand); set(r, b + 2, 0, s * bk * 0.35, s * tip); }
    people.put(p, o.x, o.y, o.z, o.ry, o.s || 1);
  } };
}
