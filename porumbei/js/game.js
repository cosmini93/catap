// Regulile jocului: stolul, agenții rivali, suspiciunea și focurile de armă. Nu desenează nimic direct.
import { HATS } from './pigeons.js';
import { HALF } from './maps.js';
import { packBirds } from './wire.js';
import { sfx } from './audio.js';

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a, b, k) => { let d = (b - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return a + clamp(d, -k, k); };
const NAMES = ['Firimitură', 'Streașină', 'Covrig', 'Cuib', 'Moț', 'Semințe', 'Gutuie', 'Pană Albă', 'Ciocănel', 'Burlan', 'Gogoașă', 'Turlă'];

export const LEVELS = [
  { id: 0, name: 'Ucenic', hp: 3, wit: 0.2, notice: 0.24, aim: 2.1, hit: 0.5, mimic: 0.45, tell: [5, 10] },
  { id: 1, name: 'Agent', hp: 2, wit: 0.32, notice: 0.42, aim: 1.5, hit: 0.66, mimic: 0.68, tell: [8, 15] },
  { id: 2, name: 'Maestru', hp: 1, wit: 0.45, notice: 0.62, aim: 1.05, hit: 0.8, mimic: 0.86, tell: [12, 22] },
];
export const SUDDEN = 60, LENGTH = 170, RIVALS = 7, FLOCK = 34;

export const dist2 = dist, turnTo = turn;
export class Game {
  constructor(world, fx, o, on) {
    this.w = world; this.fx = fx; this.o = o; this.on = on; this.multi = !!(o.players || o.mirror); this.out = []; this.seq = 0; this.nid = 1; this.evN = 0; this.agents = []; this.L = LEVELS[o.level || 0]; this.t = 0; this.left = LENGTH; this.birds = []; this.crates = []; this.bombs = []; this.ev = null; this.evT = 15; this.crateT = 22; this.crumbs = null; this.last = ''; this.over = false; this.leaveT = 42; this.stats = { kills: 0, wrong: 0, shots: 0, heads: 0 };
    if (!o.mirror) this.setup();
    this.ear = this.me;
  }
  setup() {
    const { o, w: world } = this, rem = o.players || [];
    this.spots = Array.from({ length: 5 }, () => world.spot());
    const names = [...NAMES].sort(() => Math.random() - 0.5);
    const p = o.demo ? o.hero : world.spot(0, 0, 14);
    this.me = this.add('player', p.x, p.z, { name: o.name || 'Tu', hat: o.hat, hp: this.L.hp, ammo: 6, sniper: 0, nade: 0, yaw: o.demo ? o.hero.yaw : Math.atan2(-p.x, -p.z) });
    for (const r of rem) { let q; for (let k = 0; k < 40; k++) { q = world.spot(); if (this.birds.every(b => dist(b, q) > 8)) break; } this.add('player', q.x, q.z, { remote: true, key: r.key, name: r.name, hat: HATS.some(h => h.id === r.hat) ? r.hat : 'fedora', hp: this.L.hp, nade: 0, seen: 0, aseq: 0, act: '', kills: 0 }); }
    for (let i = 0; i < (o.demo ? 26 : FLOCK); i++) { const s = this.spots[i % 5], q = world.spot(s.x, s.z, 6); this.add('npc', q.x, q.z, { hs: i % 5 }); }
    if (!o.demo) for (let i = 0; i < (o.fill === false ? 0 : RIVALS - rem.length); i++) { let q; for (let k = 0; k < 20; k++) { q = world.spot(); if (dist(q, p) > 9) break; } this.add('bot', q.x, q.z, { name: names[i], hat: pick(HATS).id, hs: i % 5, bel: new Map(), tellT: rnd(6, 14), think: Math.random() * 0.2, hp: 1, falseT: rnd(45, 150) }); }
    if (o.demo) { this.evT = 6; Object.assign(this.me, { gun: 1, hatOn: 1 }); }
    for (let i = this.birds.length - 1; i > 0 && this.multi; i--) { const j = (Math.random() * (i + 1)) | 0;[this.birds[i], this.birds[j]] = [this.birds[j], this.birds[i]]; } // ordinea nu trebuie să trădeze agenții
    this.birds.forEach((b, i) => { b.id = i; }); this.agents = this.birds.filter(b => b.kind !== 'npc'); for (const a of this.agents) a.kills = 0;
  }
  add(kind, x, z, o) { const b = { kind, id: this.birds.length, x, y: 0, z, vy: 0, yaw: rnd(0, 6.28), scale: rnd(0.93, 1.07), color: pick([0, 0, 1, 1, 2, 3, 4, 5, 6, 7]), step: 0, walk: 0, bob: 0, peck: 0, bow: 0, flap: 0, flapT: 0, air: 0, headYaw: 0, gun: 0, hatOn: 0, kick: 0, exposed: 0, susp: 0, alive: true, act: 'look', at: rnd(0.2, 3), pt: Math.random(), speed: 0, ...o }; this.birds.push(b); return b; }
  emit(...e) { if (this.o.players) this.out.push({ s: ++this.seq, t: this.t, e }); }
  get alive() { return this.agents.filter(b => b.alive); }

  // ---- mișcare și animație ----
  drive(b, dt, vx, vz) {
    b.speed = Math.hypot(vx, vz); b.x += vx * dt; b.z += vz * dt; this.w.push(b);
    const f = this.w.floor(b.x, b.z, b.y); b.vy -= 13 * dt; if (b.vy < -2.2 && b.air) b.vy = -2.2; if (b.vy > 0) { const c = this.w.ceil(b.x, b.z, b.y); b.y += b.vy * dt; if (b.y > c) { b.y = Math.max(f, c); b.vy = 0; } } else b.y += b.vy * dt;
    if (b.y <= f) { b.y = f; b.vy = 0; if (b.air) { b.air = 0; } } else if (b.y > f + 0.25) b.air = 1;
    if (b.speed > 0.15) { b.step += dt * Math.min(b.speed, 3.4) * 6.2 + dt * 2; b.walk += (1 - b.walk) * Math.min(1, dt * 12); } else b.walk *= Math.exp(-dt * 12);
    b.bob = Math.sin(b.step * 2) * b.walk;
  }
  pose(b, dt) {
    const k = Math.min(1, dt * 11); let peck = 0, bow = 0;
    if (b.act === 'peck' && !b.air) { b.pt += dt * 2.1; const c = b.pt % 1; peck = c < 0.62 ? Math.sin(c / 0.62 * Math.PI) ** 0.7 : 0; if (b === this.me && b.pc > 0.62 && c < 0.31) sfx.peck(); b.pc = c; }
    if (b.act === 'coo' && !b.air) { b.pt += dt * 1.5; bow = 0.55 + Math.sin(b.pt * 9) * 0.45; b.sway = Math.sin(b.pt * 6) * 0.12; } else b.sway = (b.sway || 0) * 0.85;
    b.peck += (peck - b.peck) * Math.min(1, dt * 24); b.bow += (bow - b.bow) * k; b.flap += ((b.air ? 1 : 0) - b.flap) * Math.min(1, dt * 14); b.flapT += dt * 34;
    const g = b.gunT > 0 || (this.o.demo && b === this.me) ? 1 : 0; b.gunT = (b.gunT || 0) - dt; b.gun += (g - b.gun) * Math.min(1, dt * (g ? 22 : 7)); b.hatOn += (g - b.hatOn) * Math.min(1, dt * (g ? 16 : 7)); b.kick *= Math.exp(-dt * 9);
    if (b.act !== 'look' && b.act !== 'stare') b.headYaw *= Math.exp(-dt * 6);
    if (b.exposed > 0) b.exposed -= dt;
  }
  flyTo(b, x, y, z, h = 2.4, T) { b.fly = { a: [b.x, b.y, b.z], b: [x, y, z], t: 0, T: T || 0.7 + Math.hypot(x - b.x, z - b.z) * 0.13, h }; b.air = 1; b.yaw = Math.atan2(x - b.x, z - b.z) || b.yaw; const d = dist(b, this.ear); sfx.flap(0.16 * clamp(1 - d / 16, 0, 1)); }
  flying(b, dt) { const f = b.fly; f.t += dt / f.T; const t = Math.min(1, f.t), s = t * t * (3 - 2 * t); b.x = f.a[0] + (f.b[0] - f.a[0]) * s; b.z = f.a[2] + (f.b[2] - f.a[2]) * s; b.y = f.a[1] + (f.b[1] - f.a[1]) * s + f.h * 4 * t * (1 - t); b.air = 1; b.speed = 0; if (t >= 1) { b.fly = null; b.air = 0; b.vy = 0; if (b.gone) { b.alive = false; b.hidden = true; } } }

  // ---- purtarea firească a unui porumbel ----
  choose(b) {
    b.path = null; const r = Math.random();
    if (b.y > 0.4 && !b.air) { if (b.perchN-- <= 0) { const s = this.spots[b.hs], q = this.w.spot(s.x, s.z, 5); this.flyTo(b, q.x, 0, q.z, 1); b.act = 'look'; b.at = 0.5; return; } b.act = r < 0.6 ? 'look' : 'coo'; b.at = rnd(1.2, 3.2); this.voice(b); return; }
    const c = this.crumbs, s = c && b.kind !== 'player' && b.eats !== false && dist(b, c) < 26 ? c : this.spots[b.hs];
    if (c === s && dist(b, c) < 3.2) { b.act = r < 0.82 ? 'peck' : 'look'; b.at = rnd(1, 3); return; }
    if (r < 0.36) { b.act = 'peck'; b.at = rnd(1.2, 4); }
    else if (r < 0.78 || c === s) { const q = this.w.spot(s.x, s.z, c === s ? 2.8 : 6); b.act = 'walk'; b.path = this.w.path(b.x, b.z, q.x, q.z); b.at = 14; b.sp = c === s ? rnd(2, 2.7) : rnd(1, 1.5); b.burst = rnd(0.8, 2.4); }
    else if (r < 0.89) { b.act = 'look'; b.at = rnd(0.7, 2.2); }
    else if (r < 0.97 || b.kind === 'bot') { b.act = 'coo'; b.at = rnd(1.2, 2.4); this.voice(b); }
    else { const p = pick(this.w.perches); if (dist(b, p) < 13) { this.flyTo(b, p.x + rnd(-p.hx, p.hx), p.y, p.z + rnd(-p.hz, p.hz)); b.act = 'look'; b.at = 1; b.perchN = 2; } }
  }
  voice(b) { const d = dist(b, this.ear); if (d < 15) sfx.coo(0.13 * (1 - d / 15), 0.85 + (b.id % 7) * 0.05); }
  follow(b, dt, sp) {
    const q = b.path?.[0]; if (!q) return false; const d = dist(b, q);
    if (d < 0.35) { b.path.shift(); b.stuck = 0; return b.path.length > 0; }
    const a = Math.atan2(q.x - b.x, q.z - b.z); b.yaw = turn(b.yaw, a, dt * 7);
    const ox = b.x, oz = b.z; let vx = Math.sin(b.yaw) * sp, vz = Math.cos(b.yaw) * sp;
    for (const o of this.birds) if (o !== b && o.alive && Math.abs(o.y - b.y) < 0.6) { const dx = b.x - o.x, dz = b.z - o.z, e = dx * dx + dz * dz; if (e < 0.6 && e > 1e-4) { const k = (0.78 - Math.sqrt(e)) * 2.4 / Math.sqrt(e); vx += dx * k; vz += dz * k; } }
    this.drive(b, dt, vx, vz); b.stuck = Math.hypot(b.x - ox, b.z - oz) < sp * dt * 0.3 ? (b.stuck || 0) + dt : 0;
    if (b.stuck > 0.7) { b.stuck = 0; return false; } return true;
  }
  natural(b, dt) {
    b.at -= dt;
    if (b.wait) { b.wait.t -= dt; if (b.wait.t <= 0) { const f = b.wait.f; b.wait = null; f(); if (b.fly) return; } }
    if (b.act === 'walk') { b.burst -= dt; if (b.burst < 0) { this.drive(b, dt, 0, 0); if (b.burst < -b.gap) { b.burst = rnd(0.8, 2.6); } } else { b.gap = 0.25 + (b.id % 5) * 0.13; if (!this.follow(b, dt, b.sp)) this.choose(b); } }
    else if (b.act === 'run') { if (!this.follow(b, dt, 3.6)) b.at = 0; }
    else { this.drive(b, dt, 0, 0); if (b.act === 'look') { b.lk = (b.lk || 0) - dt; if (b.lk < 0) { b.lk = rnd(0.3, 1); b.ly = rnd(-1.1, 1.1); } b.headYaw = turn(b.headYaw, b.ly || 0, dt * 9); } if (b.act === 'coo') b.yaw += dt * 1.5 * (b.id & 1 ? 1 : -1); }
    if (b.at <= 0) this.choose(b);
  }
  flee(b, x, z) { const a = Math.atan2(b.x - x, b.z - z) + rnd(-0.6, 0.6), q = this.w.spot(clamp(b.x + Math.sin(a) * 6, -19, 19), clamp(b.z + Math.cos(a) * 6, -19, 19), 2.5); if (b.y > 0.4 || Math.random() < 0.45) { this.flyTo(b, q.x, 0, q.z, 1.8); b.act = 'look'; b.at = rnd(1, 2); } else { b.act = 'run'; b.path = this.w.path(b.x, b.z, q.x, q.z); b.at = 1.8; } }
  panic(x, z, r, by) {
    for (const b of this.birds) { if (!b.alive || b === by || b.fly || b.kind === 'player') continue; const d = Math.hypot(b.x - x, b.z - z); if (d > r) continue;
      if (b.kind === 'npc') b.wait = { t: rnd(0, 0.22), f: () => this.flee(b, x, z) };
      else if (b.mode === 'blend') { if (Math.random() < this.L.mimic) b.wait = { t: rnd(0.35, 0.8), f: () => this.flee(b, x, z) }; else { b.act = 'stare'; b.at = 2.2; b.look = { x, z }; } } }
  }

  // ---- evenimentele stolului ----
  evEnd() { const e = this.ev, m = this.me; this.ev = null; if (!e) return; if (!this.o.demo && !this.over && e.need && m.alive && !e.ok && !(this.left <= 0)) { m.susp = clamp(m.susp + 32, 0, 100); this.on.toast('Nu ai făcut ca stolul', 'bad'); } if (e.k === 'bread') { this.crumbs = null; this.fx.setCrumbs(null); } this.on.event(null); }
  event(dt) {
    if (this.ev) { this.ev.t -= dt; if (this.ev.t <= 0) this.evEnd(); return; }
    this.evT -= dt; if (this.evT > 0) return;
    if (!this.o.demo && this.left < 12) return;
    const k = pick(['coo', 'lift', 'bread'].filter(e => e !== this.last && !(this.o.demo && e === 'lift'))); this.last = k; this.evT = this.o.demo ? 7 : rnd(13, 19); const ok = b => b.kind === 'npc' || (b.kind === 'bot' && b.mode === 'blend');
    if (k === 'bread') { const c = this.crumbs = this.w.spot(0, 0, 15); this.fx.setCrumbs(c); this.ev = { k, t: 13 }; for (const b of this.birds) if (ok(b) && b.alive) { b.eats = b.kind === 'npc' || Math.random() < this.L.mimic; if (b.eats) b.wait = { t: rnd(0, 1.4), f: () => { if (b.y < 0.4) this.choose(b); } }; } }
    else {
      this.ev = { k, t: 3.6, need: true, ok: false };
      for (const b of this.birds) if (ok(b) && b.alive && !b.fly) {
        if (b.kind === 'npc' || Math.random() < this.L.mimic) b.wait = { t: b.kind === 'npc' ? rnd(0.1, 0.9) : rnd(0.5, 1.5), f: () => { if (k === 'coo') { b.act = 'coo'; b.at = rnd(1.8, 2.6); this.voice(b); } else { const q = this.w.spot(b.x, b.z, 1.5); this.flyTo(b, b.y > 0.4 ? b.x : q.x, b.y > 0.4 ? b.y : 0, b.y > 0.4 ? b.z : q.z, rnd(1.6, 2.6), rnd(0.9, 1.4)); b.act = 'look'; b.at = 0.8; } } };
        else { b.act = 'stare'; b.at = 3; b.look = null; b.susp = Math.min(100, b.susp + 30); }
      }
    }
    this.ev.n = ++this.evN; if (!this.o.demo) { sfx.cue(); this.on.event(this.ev); }
  }

  // ---- focuri ----
  hitTest(o, d, max, by, pad = 0) {
    let best = null;
    const S = (b, x, y, z, r, head) => { const ex = x - o.x, ey = y - o.y, ez = z - o.z, t = ex * d.x + ey * d.y + ez * d.z; if (t < 0.2 || t > max) return; if (ex * ex + ey * ey + ez * ez - t * t < r * r && (!best || t < best.t - (head ? 0.3 : 0))) best = { b, t, head }; };
    for (const b of this.birds) { if (!b.alive || b === by || b.gone) continue; const s = Math.sin(b.yaw), c = Math.cos(b.yaw), dn = b.peck; S(b, b.x - s * 0.05, b.y + 0.52, b.z - c * 0.05, 0.36 + pad, false); S(b, b.x + s * (0.38 + dn * 0.12), b.y + 0.98 - dn * 0.7, b.z + c * (0.38 + dn * 0.12), 0.19 + pad * 0.7, true); }
    return best;
  }
  muzzle(b) { const s = Math.sin(b.yaw), c = Math.cos(b.yaw); return { x: b.x + s * 0.85 - c * 0.3, y: b.y + 0.62, z: b.z + c * 0.85 + s * 0.3 }; }
  playerFire(cam) {
    const m = this.me; if (!m.alive || m.cool > 0 || m.rel > 0) return false; const sn = m.sniper > 0;
    if (!sn && m.ammo <= 0) { sfx.dry(); this.reload(); return false; }
    m.weapon = sn ? 'sniper' : 'gun'; if (sn) m.sniper--; else m.ammo--; m.cool = sn ? 1.1 : 0.34; m.gunT = 2.4; m.gun = 1; m.kick = 1; m.act = ''; m.yaw = cam.yaw; m.aimPitch = cam.pitch; this.stats.shots++;
    const back = Math.hypot(cam.x - m.x, cam.z - m.z), wall = this.w.ray(cam.x, cam.y, cam.z, cam.dx, cam.dy, cam.dz, 90), h = this.hitTest(cam, { x: cam.dx, y: cam.dy, z: cam.dz }, wall, m, o_pad(cam));
    let t = h && h.t > back * 0.6 ? h.t : wall, hit = h && h.t > back * 0.6 ? h : null; const e = { x: cam.x + cam.dx * t, y: cam.y + cam.dy * t, z: cam.z + cam.dz * t }, a = this.muzzle(m);
    const hx = e.x - m.x, hy = e.y - m.y - 0.9, hz = e.z - m.z, hd = Math.hypot(hx, hy, hz), bl = this.w.ray(m.x, m.y + 0.9, m.z, hx / hd, hy / hd, hz / hd, hd); if (bl < hd - 0.35) { hit = null; e.x = m.x + hx / hd * bl; e.y = m.y + 0.9 + hy / hd * bl; e.z = m.z + hz / hd * bl; }
    this.fx.tracer(a, e); sfx.shot(0.6, sn); this.on.shake(sn ? 0.5 : 0.3); if (hit?.head) this.stats.heads++;
    this.resolve(m, hit, a, e, sn);
    if (!sn && m.ammo === 0) this.reload(); return true;
  }
  resolve(m, hit, a, e, sn) { this.emit('s', m.id, sn ? 1 : 0, ...[a.x, a.y, a.z, e.x, e.y, e.z].map(r2)); this.noise(m, hit?.b); if (hit) this.kill(hit.b, m, hit.head); else m.susp = clamp(m.susp + 45, 0, 100); }
  reload() { const m = this.me; if (m.rel > 0 || m.ammo === 6 || !m.alive) return; m.rel = 1.5; sfx.reload(); }
  noise(by, victim) { // cine vede trăgătorul află cine e
    this.panic(by.x, by.z, 7, by); if (victim) this.panic(victim.x, victim.z, 6, by); by.susp = Math.max(by.susp, 80);
    for (const b of this.agents) if (b.kind === 'bot' && b.alive && b !== by && dist(b, by) < 26 && this.w.sees(b, by)) b.bel.set(by, Math.min(1.2, (b.bel.get(by) || 0) + (by.kind === 'player' ? this.L.wit : 0.3)));
  }
  myKill(b, name, head, npc) { // urmările unui glonț al jucătorului de pe acest telefon
    const m = this.me; if (npc) { this.stats.wrong++; m.exposed = 8; m.susp = 100; sfx.bad(); this.on.toast('Porumbel nevinovat! Ești demascat 8 secunde', 'bad'); }
    else { this.stats.kills++; m.clean = true; sfx.hit(); this.on.toast(head ? `Lovitură în cap! Agentul ${name} e scos din joc` : `Agentul ${name} e scos din joc`, 'good'); }
  }
  kill(b, by, head, how) {
    if (!b.alive || this.over) return; const mine = by === this.me, m = this.me;
    if (b.kind === 'player' && how !== 'left') { if (b.inv > 0) return; b.hp--; b.inv = 0.8; if (b === m) { sfx.hurt(); this.on.hurt(by); } this.emit('h', b.id, by.id, b.hp); if (b.hp > 0) { this.fx.feathers(b.x, b.y + 0.6, b.z, 7); if (by.kind === 'player') by.clean = true; return; } }
    b.alive = false; b.hidden = true; b.place = this.alive.length + 1; this.fx.feathers(b.x, b.y + 0.6, b.z, b.kind === 'npc' ? 18 : 30, b.kind === 'npc' ? null : undefined); this.emit('k', b.id, by ? by.id : -1, head ? 1 : 0, b.kind === 'npc' ? 1 : 0, b.kind === 'npc' ? '' : b.name, by ? by.name : ''); if (how === 'left') { this.on.toast(`${b.name} a ieșit din joc`, ''); this.check(b, null); return; }
    if (b.kind === 'npc') { by.exposed = 8; by.susp = 100; if (mine) this.myKill(b, '', head, true); else this.on.feed(by, null); for (const o of this.agents) if (o.kind === 'bot' && o !== by) o.bel.set(by, Math.max(o.bel.get(by) || 0, dist(o, by) < 16 ? 0.95 : 0.6)); }
    else { if (by !== b) by.kills++; if (mine && b !== m) this.myKill(b, b.name, head, false); else if (b !== m) this.on.feed(by, b, head); }
    if (!this.o.demo) this.check(b, by);
  }
  check(b, by) {
    if (this.over) return; const n = this.alive.length;
    if (this.multi) { if (b === this.me) this.on.dead(n + 1, by); if (n <= 1 || !this.alive.some(a => a.kind === 'player')) this.close(); return; }
    if (!this.me.alive) { this.over = true; sfx.lose(); this.on.end(false, n + 1, by); } else if (n === 1) { this.over = true; this.me.gunT = 9; sfx.win(); this.on.end(true, 1); } }
  close() { this.over = true; const top = Math.max(...this.alive.map(a => a.kills), 0); this.rank = [...this.agents].sort((x, y) => (x.alive ? 0 : x.place) - (y.alive ? 0 : y.place) || y.kills - x.kills).map((a, i) => [a.alive ? a.kills === top ? 1 : i + 1 : a.place, a.name, a.kills, a.kind === 'player' ? 1 : 0, a.id]); this.on.finish(this.rank); }
  throwNade(cam) { const m = this.me; if (!m.alive || m.nade <= 0) return; m.nade--; m.susp = Math.max(m.susp, 70); m.yaw = cam.yaw; const a = this.muzzle(m); this.launch({ ...a, y: a.y + 0.4, vx: cam.dx * 9.5, vy: cam.dy * 9.5 + 4.2, vz: cam.dz * 9.5, t: 1.8, by: m }); }
  launch(b) { b.id = this.nid++; this.bombs.push(b); this.fx.addBomb(b); sfx.click(); }
  boom(b) { this.emit('b', r2(b.x), r2(b.y), r2(b.z)); sfx.boom(); this.fx.boom(b.x, b.y, b.z); this.on.shake(clamp(1.4 - dist(b, this.ear) / 14, 0.2, 1)); for (const o of [...this.birds]) if (o.alive && !o.gone && Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z) < 3.3 && this.w.sees({ x: b.x, y: b.y, z: b.z }, o, 0.35)) this.kill(o, b.by, false); this.panic(b.x, b.z, 9, b.by); }

  // ---- agenții rivali ----
  bot(b, dt) {
    if (b.fly) { this.flying(b, dt); return; } b.cool = (b.cool || 0) - dt; b.think -= dt;
    if (b.think <= 0) { b.think = 0.2; this.perceive(b, 0.2); }
    b.mode ||= 'blend';
    if (b.mode === 'hunt') return this.hunt(b, dt);
    b.tellT -= dt; const natural = !['stare', 'dash', 'beeline'].includes(b.act);
    b.susp = clamp(b.susp + dt * ({ stare: 13, dash: 26, beeline: 8 }[b.act] || (b.act === 'peck' || b.act === 'coo' ? -11 : -6)), 0, 100);
    if (natural && b.tellT <= 0 && !b.wait && b.y < 0.4 && !this.ev) {
      b.tellT = rnd(...this.L.tell); const c = this.crates.find(c => c.y < 0.1), r = Math.random();
      if (c && r < 0.55) { b.act = 'beeline'; b.path = this.w.path(b.x, b.z, c.x, c.z); b.at = 16; }
      else if (r < 0.45) { b.act = 'stare'; b.at = rnd(2, 3.4); b.look = pick(this.birds.filter(o => o.alive && o !== b && dist(o, b) < 12)) || null; }
      else if (r < 0.75) { const q = this.w.spot(b.x, b.z, 7); b.act = 'dash'; b.path = this.w.path(b.x, b.z, q.x, q.z); b.at = rnd(1.2, 2); }
      else { b.hs = (Math.random() * 5) | 0; const s = this.spots[b.hs], q = this.w.spot(s.x, s.z, 4); b.act = 'beeline'; b.path = this.w.path(b.x, b.z, q.x, q.z); b.at = 12; }
    }
    if (b.act === 'stare') { this.natural(b, dt); if (b.act === 'stare') { b.headYaw = Math.sin(this.t * 2.6 + b.id) * 0.75; if (b.look) b.yaw = turn(b.yaw, Math.atan2(b.look.x - b.x, b.look.z - b.z), dt * 3.5); } }
    else if (b.act === 'dash' || b.act === 'beeline') { b.at -= dt; if (b.wait) { b.wait.t -= dt; if (b.wait.t <= 0) { const f = b.wait.f; b.wait = null; f(); return; } } if (!this.follow(b, dt, b.act === 'dash' ? 3.5 : 1.75) || b.at <= 0) this.choose(b); }
    else this.natural(b, dt);
  }
  perceive(b, dt) {
    if (this.t < 9) return; let top = null, tv = 0; const final = this.left <= 0;
    for (const o of this.agents) {
      if (o === b || !o.alive) continue; let v = b.bel.get(o) || 0; const d = dist(b, o), pl = o.kind === 'player'; let seen = false;
      if (d < 24) { const a = Math.atan2(o.x - b.x, o.z - b.z); let da = Math.abs((a - b.yaw) % 6.2832); if (da > Math.PI) da = 6.2832 - da; seen = (da < 1.35 || d < 2.5) && this.w.sees(b, o); }
      if (seen && o.susp > 32) v += dt * this.L.notice * ((o.susp - 20) / 80) ** 1.4 * (1.25 - d / 34) * (o.gun > 0.5 ? 1.8 : 1) * (pl ? 1 : this.t < 24 ? 0 : 0.36); else v -= dt * (pl ? 0.05 : 0.07);
      if (o.exposed > 0 && d < 20) v = Math.max(v, 0.75) + dt * 0.12; if (final) v = Math.max(v, 1.05 - d * 0.004);
      v = clamp(v, 0, 1.2); b.bel.set(o, v); if (v > tv) { tv = v; top = o; }
    }
    b.falseT -= dt; if (tv < 0.6 && b.falseT < 0 && b.mode === 'blend' && this.left > 15) { b.falseT = rnd(60, 160); const c = this.birds.filter(o => o.kind === 'npc' && o.alive && !o.fly && !o.gone && dist(o, b) < 9 && dist(o, b) > 2 && this.w.sees(b, o)); if (c.length) { top = pick(c); tv = 2; } }
    if (tv >= 1 && b.mode !== 'hunt' && b.cool <= 0) { b.mode = 'hunt'; b.tgt = top; b.lost = 0; b.aim = 0; b.wait = null; b.path = null; b.shots = 0; b.act = ''; }
  }
  hunt(b, dt) {
    const g = b.tgt, quit = () => { b.mode = 'blend'; b.tgt = null; b.cool = this.left <= 0 ? 0.5 : rnd(3, 6); b.tellT = rnd(6, 12); if (g && b.bel.has(g)) b.bel.set(g, 0.45); this.choose(b); };
    if (!g || !g.alive || g.gone) return quit(); const d = dist(b, g), see = this.w.sees(b, g), range = b.aim > 0 ? 17 : 12; b.susp = clamp(b.susp + dt * 9, 0, 100);
    if (see && d < range) {
      b.lost = 0; b.yaw = turn(b.yaw, Math.atan2(g.x - b.x, g.z - b.z), dt * 6); this.drive(b, dt, 0, 0); b.aimPitch = Math.atan2(g.y - b.y, d); if (b.aim === 0 && g === this.me) { sfx.alert(); } b.aim += dt; b.gunT = 1.2; b.weapon = 'gun'; b.susp = Math.max(b.susp, 78);
      const need = this.L.aim * (g.kind === 'player' ? 1 : 0.85) * (b.shots ? 0.7 : 1);
      if (b.aim >= need) {
        b.aim = 0.01; b.shots++; b.kick = 1; const a = this.muzzle(b), p = g.kind === 'npc' ? 0.95 : clamp((g.kind === 'player' ? this.L.hit : 0.62) + 0.12 - d * 0.014 - Math.min(g.speed, 4) * 0.075 - (g.air ? 0.25 : 0) + Math.max(0, -this.left) * 0.012, 0.1, 0.95), ok = Math.random() < p;
        const e = { x: g.x + (ok ? 0 : rnd(-1, 1)), y: g.y + (ok ? 0.6 : rnd(0.2, 1.8)), z: g.z + (ok ? 0 : rnd(-1, 1)) }; this.fx.tracer(a, e, '#ffd0b0'); this.emit('s', b.id, 0, ...[a.x, a.y, a.z, e.x, e.y, e.z].map(r2)); sfx.shot(clamp(0.5 - dist(b, this.ear) * 0.012, 0.12, 0.5)); this.noise(b, ok ? g : null); if (ok) this.kill(g, b, false);
        if (b.alive && (!g.alive || b.shots >= 3)) { quit(); if (b.y < 0.4) this.flee(b, g.x, g.z); }
      }
    } else { b.aim = Math.max(0, b.aim - dt * (this.left <= 0 ? 0 : 1.5)); b.lost += dt; if (b.lost > (this.left <= 0 ? 25 : 8)) return quit(); b.rp = (b.rp || 0) - dt; if (b.rp <= 0 || !b.path?.length) { b.rp = 0.8; b.path = this.w.path(b.x, b.z, g.x, g.z); } this.follow(b, dt, this.left <= 0 ? 3.6 : 2.1); }
  }

  // ---- jucători de pe alte telefoane (doar la gazdă) ----
  receive(key, st) {
    const b = this.agents.find(a => a.key === key); if (!b || !st || !Array.isArray(st.p) || st.p.length < 7 || !st.p.every(Number.isFinite)) return; const [x, y, z, yaw, act, fl, susp] = st.p, L = HALF + 0.9;
    b.net = { x: clamp(x, -L, L), y: clamp(y, 0, 20), z: clamp(z, -L, L), yaw, act: ['', 'peck', 'coo'][act] || '', air: fl & 1, gun: fl & 2, sn: fl & 4, susp: clamp(susp, 0, 100) }; b.seen = this.t; if (!b.alive || !Array.isArray(st.a)) return;
    for (const a of st.a) {
      if (!Array.isArray(a) || !(a[0] > b.aseq) || !a.slice(2).every(Number.isFinite)) continue; b.aseq = a[0];
      if (a[1] === 's' && a.length >= 11 && this.t - (b.shotT ?? -9) > 0.15) { b.shotT = this.t; const [, , id, head, sn, ax, ay, az, bx, by, bz] = a, v = this.birds[id], ok = v && v !== b && v.alive && !v.gone && Math.hypot(v.x - bx, v.z - bz) < 2.6, p = { x: ax, y: ay, z: az }, e = { x: bx, y: by, z: bz }; b.gunT = 2; b.kick = 1; b.weapon = sn ? 'sniper' : 'gun'; this.fx.tracer(p, e); sfx.shot(clamp(0.5 - dist(b, this.ear) * 0.012, 0.12, 0.5), sn); this.resolve(b, ok ? { b: v, head: !!head } : null, p, e, sn); }
      else if (a[1] === 'n' && a.length >= 8 && b.nade > 0) { b.nade--; this.launch({ x: b.x, y: clamp(a[3], 0, 20), z: b.z, vx: clamp(a[5], -12, 12), vy: clamp(a[6], -12, 16), vz: clamp(a[7], -12, 12), t: 1.8, by: b }); }
    }
  }
  remote(b, dt) {
    b.inv = (b.inv || 0) - dt; const n = b.net; if (this.t - b.seen > 9) return this.kill(b, null, false, 'left'); if (!n) return this.drive(b, dt, 0, 0);
    const k = Math.min(1, dt * 14), ox = b.x, oz = b.z; b.x += (n.x - b.x) * k; b.y += (n.y - b.y) * k; b.z += (n.z - b.z) * k; b.yaw = turn(b.yaw, n.yaw, dt * 16); this.gait(b, dt, Math.hypot(b.x - ox, b.z - oz) / dt);
    b.act = n.act; b.air = n.air ? 1 : 0; if (n.gun) { b.gunT = 0.3; b.weapon = n.sn ? 'sniper' : 'gun'; } b.susp = b.exposed > 0 ? 100 : n.susp;
  }
  gait(b, dt, sp) { b.speed += (sp - b.speed) * Math.min(1, dt * 10); if (b.speed > 0.2 && !b.air) { b.step += dt * Math.min(b.speed, 3.4) * 6.2 + dt * 2; b.walk += (1 - b.walk) * Math.min(1, dt * 12); } else b.walk *= Math.exp(-dt * 12); b.bob = Math.sin(b.step * 2) * b.walk; }
  snapshot() {
    this.out = this.out.filter(e => this.t - e.t < 2.5).slice(-26); const E = this.ev;
    return { t: r2(this.t), l: r2(this.left), b: packBirds(this.birds), e: E ? [E.k, r2(E.t), E.n] : 0, c: this.crumbs ? [r2(this.crumbs.x), r2(this.crumbs.z)] : 0, q: this.crates.map(c => [c.id, r2(c.x), r2(c.y), r2(c.z)]), m: this.bombs.map(c => [c.id, r2(c.x), r2(c.y), r2(c.z)]), h: this.agents.filter(a => a.kind === 'player').map(a => [a.id, a.hp, a.alive ? 1 : 0]), w: this.agents.filter(a => a.mode === 'hunt' && a.alive && a.aim > 0 && a.tgt?.remote).map(a => [a.tgt.id, a.id]), n: this.alive.length, f: this.flockLeft(), x: this.out.map(o => [o.s, ...o.e]) };
  }

  // ---- jucătorul ----
  player(dt, i) {
    const m = this.me; m.cool = (m.cool || 0) - dt; m.inv = (m.inv || 0) - dt; if (m.rel > 0) { m.rel -= dt; if (m.rel <= 0) m.ammo = 6; }
    if (m.cooT > 0) m.cooT -= dt; let mag = Math.min(1, Math.hypot(i.mx, i.my)); if (mag < 0.12) mag = 0;
    if (i.coo && !m.air && !(m.cooT > 0)) { m.cooT = 1.5; m.act = 'coo'; sfx.coo(0.4); if (this.ev?.k === 'coo') this.obey(); }
    if (i.hop && !m.air) { m.vy = 6.4; m.air = 1; m.act = ''; m.cooT = 0; sfx.flap(0.3); if (this.ev?.k === 'lift') this.obey(); }
    if (m.air && i.hopHeld && m.vy < 1 && (m.glide || 0) < 0.7) { m.vy += dt * 15; m.glide = (m.glide || 0) + dt; } if (!m.air) m.glide = 0;
    if (m.act === 'coo' && (m.cooT < 0.2 || mag > 0.4)) m.act = '';
    if (i.peck && !m.air && m.act !== 'coo') { m.act = 'peck'; mag = 0; } else if (m.act === 'peck' && !i.peck) m.act = '';
    if (m.act === 'coo') mag = 0; const run = mag > 0 && i.run, sp = mag * (run ? 4.3 : 1.55) * (m.air ? (run ? 1 : 1.9) : 1), fx = Math.sin(i.yaw), fz = Math.cos(i.yaw), a = mag ? Math.atan2(fx * i.my - fz * i.mx, fz * i.my + fx * i.mx) : 0;
    this.drive(m, dt, mag ? Math.sin(a) * sp : 0, mag ? Math.cos(a) * sp : 0);
    if (m.gunT > 0.6) m.yaw = turn(m.yaw, i.yaw, dt * 14); else if (mag) m.yaw = turn(m.yaw, a, dt * 9); m.aimPitch = i.pitch;
    for (const o of this.birds) if (o !== m && o.alive && !o.fly && dist(o, m) < 0.62 && Math.abs(o.y - m.y) < 0.6) { const d = dist(o, m) || 0.1; m.x += (m.x - o.x) / d * (0.62 - d); m.z += (m.z - o.z) / d * (0.62 - d); }
    this.w.push(m);
    // suspiciunea
    m.mt = mag ? (m.mt || 0) + dt : 0; m.st = mag || m.act === 'peck' || m.act === 'coo' ? 0 : (m.st || 0) + dt; let near = 0; for (const o of this.birds) if (o !== m && o.alive && !o.gone && !o.hidden && dist(o, m) < 5) near++;
    let r = -6, why = '', cap = 100; if (m.act === 'peck') { r = near ? -19 : -10; why = 'Ciugulești cuminte'; } else if (m.act === 'coo') { r = -15; why = 'Guguiești frumos'; }
    else if (run) { r = 27; why = 'Alergi prea repede'; } else if (m.air && this.ev?.k !== 'lift') { r = 14; why = 'Zbori aiurea'; } else if (m.st > 4) { r = 8; cap = 58; why = 'Stai nemișcat'; } else if (m.mt > 5) { r = 7; cap = 58; why = 'Mergi fără oprire'; } else if (!near) { r = 4; cap = 50; why = 'Ești departe de stol'; } else why = mag ? 'Mergi ca un porumbel' : '';
    if (this.crumbs && dist(m, this.crumbs) < 4 && m.act === 'peck') r = -30; if (m.gunT > 0) { m.susp = Math.max(m.susp, 80); why = 'Ai arma la vedere'; r = 0; }
    if (m.clean && m.gunT <= 0) { m.clean = false; m.susp = Math.min(m.susp, 50); }
    if (r < 0 || m.susp < cap) m.susp = clamp(m.susp + r * dt, 0, 100); if (m.exposed > 0) { m.susp = 100; why = 'Toți știu cine ești'; } m.why = why;
  }
  obey() { const e = this.ev; if (!e || e.ok) return; e.ok = true; this.me.susp = clamp(this.me.susp - 30, 0, 100); this.on.toast('Perfect camuflat', 'good'); this.on.event(e); }

  update(dt, i) {
    this.t += dt; const demo = this.o.demo;
    if (!demo && !this.over) {
      const was = this.left; this.left -= dt; if (was > 0 && this.left <= 0) { this.on.toast('Stolul a plecat. Toți agenții sunt la vedere!', 'bad'); sfx.alert(); }
      if (this.multi && this.left < -SUDDEN) return this.close();
      if (this.left <= 0) for (const a of this.agents) { a.exposed = 1; a.susp = 100; }
      this.leaveT -= dt; if (this.leaveT <= 0) { this.leaveT = 3.9; const c = this.birds.filter(b => b.kind === 'npc' && b.alive && !b.gone && !b.fly), b = c.length && pick(c); if (b) { b.gone = true; b.wait = null; const a = rnd(0, 6.28); this.flyTo(b, b.x + Math.cos(a) * 60, 26, b.z + Math.sin(a) * 60, 3, 6); } }
      this.crateT -= dt; if (this.crateT <= 0 && this.left > 10) { this.crateT = rnd(24, 34); if (this.crates.length < 2) { const q = this.w.spot(0, 0, 17), c = { x: q.x, y: 16, z: q.z, id: this.nid++, k: pick(this.agents.some(a => a.kind === 'player' && a.alive && a.hp < this.L.hp) ? ['sniper', 'nade', 'seed', 'seed'] : ['sniper', 'nade']) }; this.crates.push(c); this.fx.addCrate(c); this.on.toast('A căzut o valiză', ''); } }
    }
    this.event(dt); if (Math.random() < dt / 16) this.spots[(Math.random() * 5) | 0] = this.w.spot();
    for (const b of this.birds) { if (!b.alive) continue; if (b.remote) this.remote(b, dt); else if (b.kind === 'npc') b.fly ? this.flying(b, dt) : this.natural(b, dt); else if (b.kind === 'bot') this.bot(b, dt); else if (demo) this.drive(b, dt, 0, 0); else if (!this.over) this.player(dt, i); else this.drive(b, dt, 0, 0); if (b.alive) this.pose(b, dt); }
    for (const c of [...this.crates]) { if (c.y > 0) c.y = Math.max(0, c.y - dt * 3.2); else for (const a of this.agents) if (a.alive && dist(a, c) < 1.05 && a.y < 1) { this.crates.splice(this.crates.indexOf(c), 1); this.fx.dropCrate(c); this.fx.smoke(c.x, 0.4, c.z, 8, '#fff6ea', 1); if (a.kind === 'player') { if (c.k === 'seed') a.hp++; if (c.k === 'nade') a.nade += 2; if (a === this.me) this.gift(c.k); } this.emit('p', a.id, c.k, r2(c.x), r2(c.z)); break; } }
    for (const b of [...this.bombs]) { b.t -= dt; b.vy -= 13 * dt; const v = Math.hypot(b.vx, b.vy, b.vz) || 1, st = v * dt, h = this.w.ray(b.x, b.y, b.z, b.vx / v, b.vy / v, b.vz / v, st + 0.18); if (h < st + 0.17) { if (b.y < 0.35) { b.vy = Math.abs(b.vy) * 0.4; b.vx *= 0.6; b.vz *= 0.6; } else { b.vx *= -0.35; b.vz *= -0.35; b.vy *= 0.4; } } else { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } b.y = Math.max(0.17, b.y); if (b.t <= 0) { this.bombs.splice(this.bombs.indexOf(b), 1); this.fx.dropBomb(b); this.boom(b); } }
  }
  gift(k) { sfx.pick(); if (k === 'sniper') this.me.sniper = 3; this.on.toast({ sniper: 'Pușcă cu lunetă, 3 gloanțe', nade: 'Două grenade', seed: 'Semințe bune: o viață în plus' }[k] || '', 'good'); }
  threats() { return this.agents.filter(b => b.kind === 'bot' && b.alive && b.mode === 'hunt' && b.tgt === this.me && b.aim > 0); }
  flockLeft() { return this.birds.reduce((n, b) => n + (b.kind === 'npc' && b.alive && !b.gone ? 1 : 0), 0); }
}
const r2 = v => Math.round(v * 100) / 100;
const o_pad = cam => cam.zoom ? 0.02 : 0.07;
