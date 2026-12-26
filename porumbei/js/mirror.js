// Jocul văzut de un invitat: stolul vine de la gazdă, propriul porumbel se mișcă local, fără întârziere.
import { Game, SUDDEN, EVENTS, NEED, dist2 as dist, turnTo as turn } from './game.js';
import { GADGETS } from './gadgets.js';
import { HATS } from './pigeons.js';
import { unpackBirds } from './wire.js';
import { sfx } from './audio.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), LAG = 0.16, r2 = v => Math.round(v * 100) / 100, num = v => Number.isFinite(v) ? v : 0, txt = v => String(v ?? '').slice(0, 24), CUE = { ...NEED, bread: 4, cat: 3.4 };

export class Mirror extends Game {
  constructor(world, fx, o, on) { // o: {id, colors, rings, level, hat, name, coop, pals:{id:nume}, decoy, gear}
    super(world, fx, { ...o, mirror: true }, on); const n = Math.min(60, o.colors.length), rings = String(o.rings || '');
    for (let i = 0; i < n; i++) this.add('x', 0, 0, { color: +o.colors[i] || 0, ring: Math.min(4, +rings[i] || 0), hidden: true, act: '', scale: 0.93 + (i * 37 % 15) / 100 });
    if (this.coop) for (const [i, name] of Object.entries(o.pals || {})) if (this.birds[i]) Object.assign(this.birds[i], { kind: 'player', name: txt(name) }); this.decoy = this.birds[o.decoy]; if (this.decoy) this.decoy.tin = 1;
    this.me = this.birds[o.id]; Object.assign(this.me, { kind: 'player', name: o.name, hat: o.hat, hp: this.L.hp, ammo: 6, sniper: 0, nade: 0, armed: true }); this.ear = this.me; this.buf = []; this.acts = []; this.an = 0; this.es = 0; this.wait = 0; this.nAlive = 8; this.nFoes = 7; this.nFlock = 34; this.thr = []; this.evSeen = 0;
  }
  get alive() { return { length: this.nAlive }; }
  foes() { return this.nFoes; }
  flockLeft() { return this.nFlock; }
  threats() { return this.thr; }
  killers() { return []; }
  net(s) { // un instantaneu nou de la gazdă
    if (!s || !Number.isFinite(s.t) || (this.buf.length && s.t <= this.buf.at(-1).t)) return; const birds = unpackBirds(s.b); if (birds.length !== this.birds.length) return;
    const m = this.me; this.buf.push({ t: s.t, birds }); while (this.buf.length > 20) this.buf.shift(); this.wait = 0;
    if (!this.ready) { const b = birds[m.id]; Object.assign(m, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, hidden: false }); this.ready = true; this.left = num(s.l); this.on.spawn?.(); }
    const wasL = this.left; if (Math.abs(this.left - num(s.l)) > 0.4) this.left = num(s.l); if (wasL > 0 && this.left <= 0) this.fin(); this.nAlive = num(s.n); this.nFlock = num(s.f); this.nFoes = num(s.o);
    for (const h of Array.isArray(s.h) ? s.h : []) if (h[0] === m.id) { m.hp = num(h[1]); if (!h[2] && m.alive) this.die(null); }
    this.thr = (Array.isArray(s.w) ? s.w : []).filter(w => w[0] === m.id).map(w => this.birds[w[1]]).filter(Boolean); if (this.thr.length && !this.hadThr) sfx.alert(); this.hadThr = this.thr.length > 0;
    if (Array.isArray(s.e) && s.e[2] > this.evSeen) { if (this.ev) this.evEnd(); this.evSeen = s.e[2]; const k = EVENTS.includes(s.e[0]) ? s.e[0] : 'bread', t = clamp(num(s.e[1]), 0, CUE[k]); this.ev = { k, t, age: CUE[k] - t, need: k in NEED, ok: false, n: s.e[2] }; if (k === 'hawk') this.hawk = { t: this.ev.age / 4.8, a: s.e[2] * 2.4 }; k === 'hawk' ? sfx.hawk() : k === 'cat' ? sfx.meow(0.6) : sfx.cue(); this.on.event(this.ev); }
    const c = Array.isArray(s.c) ? { x: num(s.c[0]), z: num(s.c[1]), t: num(s.c[2]), r: 26 } : null; if (!c !== !this.crumbs || c && (c.x !== this.crumbs.x || c.z !== this.crumbs.z)) { this.crumbs = c; this.fx.setCrumbs(c); } else if (c) this.crumbs.t = c.t;
    this.sync(this.crates, s.q, c => { this.fx.addCrate(c); this.on.toast('A căzut o valiză', ''); }, c => this.fx.dropCrate(c)); this.sync(this.bombs, s.m, b => { b.t = b.k ? 1 : 1.8; this.fx.addBomb(b); }, b => this.fx.dropBomb(b));
    const z = Array.isArray(s.z) ? s.z.slice(0, 12) : []; for (const [id, x, zz, t] of z) { const p = this.puffs.find(p => p.id === id); if (p) p.t = num(t); else this.puffs.push({ id, x: num(x), z: num(zz), t: num(t), r: 3.3 }); }
    if (Array.isArray(s.y) && s.y.length >= 7 && s.y.every(Number.isFinite)) { const [x, y, zc, yaw, speed, crouch, p] = s.y; this.cat ||= { x, y, z: zc, yaw, step: 0, speed, crouch, pitch: 0 }; Object.assign(this.cat, { to: [x, y, zc, yaw], speed, crouch, m: p ? 'pounce' : 'stalk' }); } else this.cat = null;
    this.team = typeof s.mk === 'string' ? s.mk : ''; for (const e of Array.isArray(s.x) ? s.x : []) if (e[0] > this.es) { this.es = e[0]; this.hear(e); }
  }
  sync(list, src, add, drop) { src = Array.isArray(src) ? src.slice(0, 12) : []; for (const [id, x, y, z, k] of src) { let c = list.find(o => o.id === id); if (!c) { c = { id, x: num(x), y: num(y), z: num(z), t: 0, k: k ? 1 : 0 }; list.push(c); add(c); } c.to = [num(x), num(y), num(z)]; } for (const c of [...list]) if (!src.some(q => q[0] === c.id)) { list.splice(list.indexOf(c), 1); drop(c); } }
  fright(x, z, r, by) { for (const b of this.birds) if (b !== this.me && b !== by && b.alive && !b.hidden && !b.air && Math.hypot(b.x - x, b.z - z) <= r) b.sc = this.t; } // aceleași sperieturi ca la gazdă, doar pentru dosar
  hear([, k, ...a]) {
    const m = this.me, B = i => this.birds[i];
    if (k === 's' && a.slice(2).every(Number.isFinite)) { const p = { x: a[2], y: a[3], z: a[4] }, b = B(a[0]); this.fright(p.x, p.z, 7, b); this.fright(a[5], a[7], 5, b); if (a[0] === m.id) return; this.fx.tracer(p, { x: a[5], y: a[6], z: a[7] }); if (b) b.kick = 1; sfx.shot(clamp(0.5 - Math.hypot(p.x - this.ear.x, p.z - this.ear.z) * 0.012, 0.12, 0.5), a[1]); }
    else if (k === 'h' && a[0] === m.id) { this.stats.hurt++; sfx.hurt(); this.on.hurt(B(a[1])); m.hp = num(a[2]); if (m.hp > 0) this.fx.feathers(m.x, m.y + 0.6, m.z, 7); }
    else if (k === 'h' && B(a[0])) { const b = B(a[0]); if (a[2] > 0) this.fx.feathers(b.x, b.y + 0.6, b.z, 7); if (a[1] === m.id) m.clean = true; }
    else if (k === 'k' && B(a[0])) {
      const b = B(a[0]), by = B(a[1]), npc = !!a[3], name = txt(a[4]); if (b.dead) return; b.dead = true; this.fx.feathers(b.x, b.y + 0.6, b.z, npc ? 18 : 30); if (!npc && by) this.fx.dropHat(HATS[a[6]]?.id || 'fedora', b.x, b.y + 1.1, b.z);
      if (b === m) return this.die(by && a[1] !== m.id ? { ...by, name: txt(a[5]) } : null); b.hidden = true; b.alive = false;
      if (!by) this.on.toast(`${name} a ieșit din joc`, ''); else if (by === m) this.myKill(b, name, a[2], npc); else this.on.feed({ name: txt(a[5]) }, npc ? null : { name }, a[2]);
    } else if (k === 'b' && a.every(Number.isFinite)) { sfx.boom(); this.fx.boom(a[0], a[1], a[2]); this.fright(a[0], a[2], 9); this.on.shake(clamp(1.4 - Math.hypot(a[0] - this.ear.x, a[2] - this.ear.z) / 14, 0.2, 1)); }
    else if (k === 'c' && a.every(Number.isFinite)) { this.crack({ x: a[0], y: a[1], z: a[2] }); this.fright(a[0], a[2], 9); }
    else if (k === 'p') { this.fx.smoke(num(a[2]), 0.4, num(a[3]), 8, '#fff6ea', 1); if (a[0] === m.id) { if (a[1] === 'nade') m.nade += 2; this.gift(a[1]); } }
    else if (k === 'g' && B(a[0]) && GADGETS[a[1]] && a[0] !== m.id) this.show(B(a[0]), GADGETS[a[1]].id, { x: num(a[2]), z: num(a[3]) });
    else if (k === 'a' && a[0] === m.id) this.on.result(...a.slice(1)); else if (k === 't' && B(a[0])) { const b = B(a[0]); this.fx.tin(b.x, b.y + 0.5, b.z); sfx.tin(clamp(0.5 - dist(b, this.ear) * 0.015, 0.1, 0.5)); }
  }
  die(by) { const m = this.me; if (!m.alive) return; m.alive = false; m.dead = true; m.hidden = true; if (by) this.killer = by; this.on.dead(this.nAlive + 1, by); }
  fin() { this.on.toast(`Stolul a plecat. Se termină în ${SUDDEN} de secunde!`, 'bad'); sfx.alert(); }
  act(...a) { this.acts.push([++this.an, ...a.map(v => typeof v === 'number' ? r2(v) : v)]); while (this.acts.length > 8) this.acts.shift(); }
  resolve(m, hit, a, e, sn) { this.act('s', hit ? hit.b.id : -1, hit?.head ? 1 : 0, sn ? 1 : 0, a.x, a.y, a.z, e.x, e.y, e.z); m.susp = clamp(Math.max(80, m.susp + (hit ? 0 : 45)), 0, 100); }
  launch(b) { this.act('n', b.x, b.y, b.z, b.vx, b.vy, b.vz); sfx.click(); }
  apply(by, id, p) { this.act('g', GADGETS.findIndex(g => g.id === id), p.x, p.z, p.id); }
  outgoing() { const m = this.me, o = { p: [r2(m.x), r2(m.y), r2(m.z), r2(m.yaw), m.act === 'peck' ? 1 : m.act === 'coo' ? 2 : 0, (m.air ? 1 : 0) | (m.gunT > 0 ? 2 : 0) | (m.weapon === 'sniper' ? 4 : 0), Math.round(m.susp)], a: this.acts }; if (this.coop) o.mk = this.mk || ''; return o; }
  update(dt, i) {
    this.t += dt; this.wait += dt; if (!this.ready) return; const L = this.buf.at(-1), m = this.me; const was = this.left; if (this.wait < 1.5) this.left -= dt; if (was > 0 && this.left <= 0) this.fin(); if (this.left <= 0) m.exposed = Math.max(m.exposed, 0.5);
    this.rt = this.rt === undefined || Math.abs(L.t - LAG - this.rt) > 0.8 ? L.t - LAG : Math.min(L.t, this.rt + dt + (L.t - LAG - this.rt) * Math.min(1, dt * 2));
    let a = this.buf[0], b = L; for (let k = 0; k < this.buf.length - 1; k++) if (this.buf[k].t <= this.rt && this.buf[k + 1].t >= this.rt) { a = this.buf[k]; b = this.buf[k + 1]; break; } if (this.rt >= L.t) a = L; const f = b.t > a.t ? clamp((this.rt - a.t) / (b.t - a.t), 0, 1) : 1;
    this.birds.forEach((q, n) => {
      if (q === m) return; const A = a.birds[n], B = b.birds[n], ox = q.x, oz = q.z, first = q.hidden; q.alive = !q.dead && !!B.vis; q.hidden = !q.alive || Math.abs(B.x) > 31 || Math.abs(B.z) > 31; q.x = A.x + (B.x - A.x) * f; q.y = A.y + (B.y - A.y) * f; q.z = A.z + (B.z - A.z) * f; if (q.hidden) return;
      q.yaw = first ? B.yaw : turn(q.yaw, B.yaw, dt * 14); if (!q.air && B.air) sfx.flap(0.16 * clamp(1 - dist(q, this.ear) / 16, 0, 1)); q.air = B.air ? 1 : 0; q.gone = !!B.gone; if (B.act === 'coo' && q.act !== 'coo') this.voice(q); q.act = B.act; q.headYaw = turn(q.headYaw, B.head, dt * 9); if (B.gun) { q.gunT = 0.25; q.hat = B.hat; q.weapon = B.sn ? 'sniper' : 'gun'; } q.exposed = B.exp ? 0.3 : 0; this.gait(q, dt, first ? 0 : Math.hypot(q.x - ox, q.z - oz) / dt);
      const h = q.headYaw; this.pose(q, dt); q.headYaw = h;
    });
    for (const c of [...this.crates, ...this.bombs]) if (c.to) { const k = Math.min(1, dt * 14); c.x += (c.to[0] - c.x) * k; c.y += (c.to[1] - c.y) * k; if (c.to[1] === 0 && c.y < 0.05) c.y = 0; c.z += (c.to[2] - c.z) * k; c.t -= dt; }
    if (this.ev) { this.ev.t -= dt; this.ev.age += dt; if (this.ev.t <= 0) this.evEnd(); } if (this.hawk && (this.hawk.t += dt / 4.8) > 1) this.hawk = null; this.fogStep(dt);
    const C = this.cat; if (C?.to) { const k = Math.min(1, dt * 11); C.x += (C.to[0] - C.x) * k; C.y += (C.to[1] - C.y) * k; C.z += (C.to[2] - C.z) * k; C.yaw = turn(C.yaw, C.to[3], dt * 8); C.step += dt * C.speed * 2.6; for (const b of this.birds) if (b !== m && b.alive && !b.air && b.y < 0.7 && !(b.catT > this.t) && dist(b, C) < 4.2) { b.catT = this.t + 3; b.sc = this.t; } }
    if (m.alive) { if (this.over) this.drive(m, dt, 0, 0); else this.player(dt, i); this.pose(m, dt); }
  }
}
