// Leagă totul: scena, runda, camera, finalul cu încetinitorul și bucla de desen.
import * as T from '../vendor/three.module.min.js';
import { FlockMesh } from './pigeons.js';
import { MAPS } from './maps.js';
import { Game } from './game.js';
import { Dosar } from './clues.js';
import { Marks, ICON } from './marks.js';
import { FX } from './fx.js';
import { Beasts } from './beasts.js';
import { Stage } from './stage.js';
import { unpackMarks } from './wire.js';
import { look as describe } from './game.js';
import { save, store, earn, award } from './save.js';
import * as M from './missions.js';
import { $, app, clamp, calm, show, radios } from './app.js';
import { drawMenu, openCamp, openBrief, openFree, openHats, openMine, results as endScreen, goalList, on } from './ui.js';
import { hud, toast, feed, cue, reset } from './hud.js';
import { inp, keyboard, release, clear, fireAt, shoot } from './input.js';
import * as party from './party.js';
import { start as cloudStart } from './cloud.js';
import { sfx, initAudio, resumeAudio, setSound, setMusic, setMood, suspend, ambience, setTension } from './audio.js';

const S = party.S, stage = new Stage($('c')), { scene, cam } = stage, flock = new FlockMesh(scene, 60), fx = new FX(scene), beasts = new Beasts(scene), marks = new Marks(scene), names = new Map(), T_ = { nodraw: false }, C = app.C, V = new T.Vector3();
{ const q = window.__noauto ? 3 : stage.guess(); stage.quality(save.gfx === 'low' ? 0 : save.gfx === 'high' ? 3 : save.tr < 0 ? q : Math.min(3, save.tr + 1)); } addEventListener('resize', () => stage.size());

// ---- rundă nouă ----
const hooks = {
  toast, feed, event: cue, dead, end, shake(v) { app.shake = Math.max(app.shake, v); }, scratch() { app.hurtA = 0.6; app.shake = 0.7; buzz(60); }, finish(rk) { app.rank = rk; app.endT = 2.4; },
  hurt(by) { app.hurtA = 1; app.shake = 0.7; app.killer = by; buzz(80); }, found(b) { app.lastHit = { x: b.x, y: b.y, z: b.z }; buzz(30); }, morph(b) { app.dosar?.forget(b); },
  result(k, ...a) { // ce ți-a adus un gadget sau o valiză
    const g = app.game, D = app.dosar; if (k === 'r') toast(a[0] ? `Radar: ${a[0] === 1 ? 'un agent' : a[0] + ' agenți'} la cel mult 9 metri` : 'Radar: niciun agent în apropiere', a[0] ? 'bad' : 'good');
    else if (k === 'x') { const b = g.birds[a[0]]; if (b) { D.note(b, a[1] ? 'scan' : 'clean'); toast(a[1] ? 'Raze X: are pistol sub aripă!' : 'Raze X: e porumbel adevărat', a[1] ? 'bad' : 'good'); } }
    else if (k === 'v') { const l = a.map(i => g.birds[i]).filter(Boolean); if (!l.length) return toast('Vrabia nu a văzut nimic suspect'); beasts.chirp(g.me, l); for (const b of l) D.note(b, 'hint'); app.hint = { l, t: 16 }; toast('Vrabia bănuiește trei păsări. Una sigur e agent', 'good'); }
    else if (k === 'i') { D.intel.push({ c: a[0], r: a[1] }); toast(`Dosar: unul dintre agenți e ${describe({ color: a[0], ring: a[1] })}`, 'good'); }
  },
};
const mute = { ...hooks, toast() { }, event() { }, feed() { }, shake() { }, hurt() { }, found() { }, result() { } }, buzz = ms => { try { navigator.vibrate?.(ms); } catch { } };
function clean() { fx.clear(); marks.clear(); beasts.spy = null; app.ghost = app.deadAt = app.killer = app.cine = app.aim = app.hint = null; app.endT = 0; app.paused = false; app.zoom = false; app.shake = app.hurtA = 0; app.slow = 1; app.lastHit = null; for (const s of names.values()) s.visible = false; }
function load(id, o = {}) { const w = stage.load(id), f = o.fog || w.fog.slice(1); scene.fog.near = f[0]; scene.fog.far = f[1]; w.sky.visible = !o.fog; scene.background = o.fog ? new T.Color(w.fog[0]) : null; fx.light(w.photo); Object.assign(tune, { n: 0, a: 0, slow: 0, skip: 20 }); return w; }
const bar = v => $('load').style.setProperty('--got', v);
function fetchMap(id, go) { // aduce pozele hărții; go se cheamă doar dacă între timp nu s-a cerut altceva
  const me = app.pending = {}, end = () => setTimeout(() => requestAnimationFrame(() => { if (app.pending === me) { app.pending = null; go(); } }), 30); show('load'); bar(stage.ready(id) ? 1 : 0); stage.need(id, bar).then(end, end);
}
function demo(then) { // meniul stă pe harta deja încărcată
  const id = stage.world?.id || save.map; if (!stage.ready(id)) return fetchMap(id, () => demo(then));
  clean(); app.pending = null; app.mode = 'menu'; app.mission = null; app.dosar = null; const w = load(id), h = MAPS.find(m => m.id === id).hero; app.game = new Game(w, fx, { demo: true, hero: h, hat: save.hat, level: 0 }, mute); $('hud').hidden = true; document.exitPointerLock?.(); show('menu'); drawMenu(); setTension(0); setMood(1); then?.();
}
function begin(map, make, then) { // încărcarea unei hărți ține o clipă: întâi apare ecranul de așteptare
  initAudio(); const go = () => {
    const o = app.mission?.o || {}; load(map, o); clean(); const g = app.game = make(); app.make = make; app.map = map; app.mode = 'play'; app.yaw = g.me.yaw; app.pitch = 0.12; g.on.spawn = () => { app.yaw = g.me.yaw; }; g.on = hooks; hooks.spawn = () => { app.yaw = g.me.yaw; };
    app.dosar = new Dosar(g, (b, k, c) => { if ((g.o.level || 0) < 2 || g.o.coach) marks.pop(b, c.sure ? c.sure > 0 ? ICON.alarm : ICON.good : c.w > 0 ? ICON.bad : ICON.good); if (app.aim?.b === b) sfx.note(0.05, c.w < 0 || c.sure < 0); }); app.dosar.off = !g.help; // „fără ajutoare”: niciun dosar, nicio însemnare
    save.seen = true; store(); clear(); reset(g, o.coach && !(save.st[app.mission.id] & 1) ? {} : null); show(null); $('hud').hidden = false; ambience(map); setMood(0); then?.();
  }; if (stage.world?.id === map) { app.pending = null; return go(); } fetchMap(map, go);
}
const world = () => stage.world;
party.setup({ begin, demo, world, fx, hooks });
function play(m) { app.mission = m; const o = m.o; begin(m.map, () => new Game(world(), fx, { hat: save.hat, ...o, gear: o.gear === false ? [] : save.gear }, hooks)); }
function free() { app.mission = null; save.n = +save.n || 7; begin(save.map, () => new Game(world(), fx, { level: save.level, hat: save.hat, n: save.n, gear: save.gear, free: true }, hooks)); }
app.on = {
  home: () => { if (app.mode === 'menu') { app.game.me.hat = save.hat; show('menu'); drawMenu(); } else demo(); }, mission: play, pause, mark(b) { if (!b || !app.dosar || app.dosar.off || app.mode !== 'play' || !app.game.me.alive) return; const k = app.dosar.toggle(b); app.dosar.touched = true; if (app.game.coop) app.game.mk = app.dosar.code(); sfx.mark(1, k); buzz(12); },
  tap(x, y) { V.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(cam).sub(cam.position).normalize(); const h = pickAt(V, 0.42, 34); if (h) app.on.mark(h.b); },
};
on('go-camp', () => openCamp()); on('go-day', () => openBrief(M.daily())); on('go-free', openFree); on('go-meet', () => party.meet()); on('go-hats', openHats); on('go-mine', openMine); on('m-rank', openMine); on('go-help', () => show('help')); on('help-ok', () => show('menu')); on('f-go', free);
on('again', () => S.net ? party.hostStart() : app.mission ? play(app.mission) : free()); on('home', () => { const m = app.mission; if (S.net) return party.toLobby(); demo(); if (m && m.id !== 'zi') openCamp(m); });

// ---- pauză și setări ----
function pause(v) { if (app.mode !== 'play' || app.paused === v) return; app.paused = v; gfx(); $('s-sound').checked = save.sound; $('s-music').checked = save.music; $('s-sens').value = save.sens; $('p-s').hidden = !app.mission; if (app.mission) goalList($('p-s'), app.mission, save.st[app.mission.id] || 0); $('retry').hidden = !!S.net; show(v ? 'paused' : null); if (!S.net) suspend(v); if (v) document.exitPointerLock?.(); release(); }
on('resume', () => pause(false)); on('quit', () => { suspend(false); if (S.net) { party.leave(); demo(); return; } const m = app.mission; demo(); if (m && m.id !== 'zi') openCamp(m); }); on('retry', () => { suspend(false); app.mission ? play(app.mission) : free(); });
$('s-sound').onchange = e => { save.sound = e.target.checked; setSound(save.sound); store(); }; $('s-music').onchange = e => { save.music = e.target.checked; setMusic(save.music); store(); }; $('s-sens').oninput = e => { save.sens = +e.target.value; store(); }; setSound(save.sound); setMusic(save.music);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (app.mode === 'play' && !S.net) pause(true); suspend(true); release(); } else if (!app.paused || S.net) suspend(false); });
addEventListener('pointerdown', () => { if (!document.hidden && !(app.paused && !S.net)) resumeAudio(); }, true);
function gfx() { radios($('s-gfx'), [{ id: 'auto', name: 'Automat' }, { id: 'high', name: 'Înaltă' }, { id: 'low', name: 'Rapidă' }], save.gfx, o => { sfx.click(); save.gfx = o.id; store(); stage.quality(o.id === 'low' ? 0 : 3); gfx(); }); }

// ---- finaluri ----
function dead(place, by) { // cu prietenii: după moarte privești ca o fantomă
  app.zoom = false; const g = app.game, m = g.me; app.deadAt = { x: m.x, y: m.y, z: m.z }; app.killer = by && by !== m ? by : null; party.bank();
  setTimeout(() => { if (app.mode !== 'play' || !S.net || app.game !== g) return; app.deadAt = null; app.ghost = { x: m.x, y: m.y + 5, z: m.z }; app.pitch = 0.45; g.ear = app.ghost; $('ghost').textContent = g.coop ? 'Ai ieșit din joc. Însemnează agenții pentru prietenii tăi.' : `Ai ieșit pe locul ${place}. Zbori ca o fantomă până la final.`; $('hud').classList.add('dead'); }, 1900);
}
function end(R) { // singur: pene, stele, inele
  const g = app.game, s = g.stats, m = app.mission; app.zoom = false; app.endT = R.win ? 2.6 : 2.6; if (!R.win && !g.me.alive) app.deadAt = { x: g.me.x, y: g.me.y, z: g.me.z }; app.killer = R.by; R.m = m; R.free = !m; R.bits = 0; R.gain = s.kills;
  if (m && R.win) { m.stars.forEach((c, i) => { if (c.f(g, R)) R.bits |= 1 << i; }); if (m.id === 'zi') { if (M.dayWin()) R.gain += 5; } else { const was = save.st[m.id] || 0, now = was | R.bits; for (let i = 0; i < 3; i++) if ((now ^ was) >> i & 1) R.gain += 3; save.st[m.id] = now; } }
  g.right = 0; for (const [id, k] of app.dosar?.mark || []) if (k === 1 && ['bot', 'player'].includes(g.birds[id]?.kind)) g.right++; save.s.rounds++; save.s.found += s.kills; save.s.wrong += s.wrong; save.s.heads += s.heads; save.s.files += s.files; for (const id in g.usedG || {}) save.used[id] = 1; if (R.win) save.wins++; Object.assign(R, earn(R.gain)); R.rings = award(g, R); g.res = R; store();
  if (R.win && !calm && app.lastHit && !['files', 'vip', 'survive'].includes(g.G)) { const h = app.lastHit, a0 = Math.atan2(h.x - g.me.x, h.z - g.me.z), free = a => Math.min(...[0, 0.25, 0.5].map(o => world().ray(h.x, h.y + 0.5, h.z, Math.sin(a + o), 0.1, Math.cos(a + o), 4.5))); let a = a0, best = -1; for (const o of [1.15, -1.65, 0.7, -1.2, 2, -2.5, 2.7, -0.2]) { const r = Math.min(4.2, free(a0 + o)) - Math.abs(o) * 0.05; if (r > best) { best = r; a = a0 + o; } } app.cine = { ...h, a, t: 0 }; sfx.slow(); } // ultimul glonț, cu încetinitorul
}
function results() { if (S.net) return party.ranking(); app.mode = 'end'; app.paused = false; document.exitPointerLock?.(); $('hud').hidden = true; endScreen(app.game.res); }

// ---- camera ----
const f = V.clone(); let hero = 3.6;
function pickAt(d, pad, max) { const c = cam.position, h = app.game.hitTest(c, d, max, app.game.me, pad); return h && world().ray(c.x, c.y, c.z, d.x, d.y, d.z, h.t) > h.t - 0.45 ? h : null; }
function camera(dt) {
  const w = innerWidth, H = innerHeight, tall = H > w, g = app.game, W = world(), time = app.time;
  if (app.mode === 'menu') { // porumbelul tău, în partea liberă a ecranului
    const h = g.me, a = h.yaw + 0.42 + (calm ? 0 : Math.sin(time * 0.3) * 0.1), sh = $(app.screen || 'menu')?.querySelector('.sheet'), r = sh && ['menu', 'hats'].includes(app.screen) ? sh.getBoundingClientRect() : null; cam.fov = tall ? 50 : 42; const top = tall && app.screen === 'menu' ? 118 : 24, room = Math.max(120, (tall && r ? r.top : H) - top), d = clamp(1.32 * H / (2 * Math.tan(cam.fov * 0.00873) * Math.min(room, H * (tall ? 0.42 : 0.62))), 2.6, 7); hero += (d - hero) * Math.min(1, dt * 9);
    cam.position.set(h.x + Math.sin(a) * hero, 0.98, h.z + Math.cos(a) * hero); cam.lookAt(h.x, 0.72, h.z); if (tall) cam.setViewOffset(w, H, 0, H / 2 - (top + room * 0.53), w, H); else cam.setViewOffset(w, H, -(r ? r.right : 0) / 2, -H * 0.06, w, H); h.headYaw = Math.sin(time * 0.8) * 0.45; return;
  }
  if (cam.view) cam.clearViewOffset(); const { yaw, pitch } = app;
  if (app.cine) { const c = app.cine, k = Math.min(1, (c.t += dt) * 0.5), a = c.a + k * 0.5, y = c.y + 0.75, d = Math.max(0.9, Math.min(3.4, W.ray(c.x, y, c.z, Math.sin(a), 0.12, Math.cos(a), 3.8) - 0.3)); cam.fov = tall ? 58 : 44; cam.position.set(c.x + Math.sin(a) * d, y + 0.25 + d * 0.1, c.z + Math.cos(a) * d); cam.lookAt(c.x, c.y + 0.7, c.z); app.aim = null; return; }
  if (app.ghost) { const G = app.ghost, i = keyboard(), v = dt * (i.run ? 14 : 8), s = Math.sin(yaw), c = Math.cos(yaw); if (!app.paused && app.mode === 'play') { G.x = clamp(G.x + (s * i.my - c * i.mx) * v, -21, 21); G.z = clamp(G.z + (c * i.my + s * i.mx) * v, -21, 21); } G.y += (6.5 - G.y) * Math.min(1, dt * 2); cam.fov = tall ? 73 : 58.6; const p = Math.cos(pitch); cam.position.set(G.x, G.y, G.z); cam.lookAt(G.x + s * p, G.y - Math.sin(pitch), G.z + c * p); app.slow = 1; app.aim = null; return; }
  const m = g.me, D0 = app.deadAt, K = app.killer, sn = app.zoom && m.sniper > 0, base = tall ? 73 : 58.6, want = app.zoom ? (sn ? base * 0.24 : base * 0.42) : base; app.fov += (want - app.fov) * Math.min(1, dt * 12); cam.fov = app.fov; cam.updateProjectionMatrix();
  const cp = Math.cos(pitch); f.set(Math.sin(yaw) * cp, -Math.sin(pitch), Math.cos(yaw) * cp); const rx = -Math.cos(yaw), rz = Math.sin(yaw), px = D0 ? D0.x : m.x, py = (D0 ? D0.y : m.y) + 1.28, pz = D0 ? D0.z : m.z;
  if (D0 && K && K !== m) { const a = Math.atan2(K.x - px, K.z - pz); let d = (a - yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; app.yaw += d * Math.min(1, dt * 5); }
  const side = app.zoom ? 0.5 : tall ? 0.36 : 0.62, sr = W.ray(px, py, pz, rx, 0, rz, 1), ox = px + rx * side * sr, oz = pz + rz * side * sr, D = app.zoom ? 1.1 : 3.64, l = Math.hypot(f.x, f.y - 0.1, f.z), bx = -f.x / l, by = (-f.y + 0.1) / l, bz = -f.z / l, d = Math.max(0.25, Math.min(D, W.ray(ox, py, oz, bx, by, bz, D + 0.3) - 0.3));
  app.shake = Math.max(0, app.shake - dt * 2.4); const s = calm ? 0 : app.shake * 0.09, j = () => (Math.random() - 0.5) * s; cam.position.set(ox + bx * d + j(), Math.max(0.16, py + by * d + j()), oz + bz * d + j()); cam.lookAt(cam.position.x + f.x, cam.position.y + f.y, cam.position.z + f.z); m.ghost = d < 0.9; Object.assign(C, { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: f.x, dy: f.y, dz: f.z, yaw, pitch: -pitch, zoom: app.zoom });
  const near = app.mode === 'play' ? g.hitTest(C, f, 40, m, 0.35) : null; app.slow = near ? 0.55 : 1; const h = near && m.alive ? pickAt(f, 0.35, app.zoom ? 38 : 21) : null; app.aim = h && !g.pal(h.b) ? h : null; // încetinește la orice porumbel, ca să nu trădeze agenții
}

// ---- semnele de deasupra păsărilor ----
function tag(b) { // numele prietenilor, în modul împreună
  let s = names.get(b.name); if (!s) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 64; x.font = '700 38px "Barlow Semi Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#07514b'; x.strokeText(b.name, 128, 34); x.fillStyle = '#fff'; x.fillText(b.name, 128, 34); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, fog: false, transparent: true })); s.renderOrder = 21; scene.add(s); names.set(b.name, s); }
  const d = Math.hypot(b.x - cam.position.x, b.z - cam.position.z), k = (0.36 + Math.max(0, d - 4) * 0.045) * (cam.fov / 65); s.scale.set(k * 4, k, 1); s.position.set(b.x, b.y + 1.95 + k * 0.5, b.z); s.visible = true;
}
function symbols(dt) {
  const g = app.game, D = app.dosar, me = g.me, t = app.time, zoom = app.zoom, team = g.coop ? unpackMarks(g.o.mirror ? g.team : g.agents.map(a => a.mk || '').join('')) : null; for (const s of names.values()) s.visible = false; marks.begin(Math.tan(cam.fov * 0.00873) / 0.7); if (app.hint && (app.hint.t -= dt) <= 0) app.hint = null;
  if (D && !app.cine) for (const b of g.birds) {
    if (!b.alive || b.hidden && !b.nearCam || b === me) continue; const y = b.y + 1.5; if (g.pal(b)) { marks.put(ICON.pal, b.x, b.y + 1.42, b.z, 0.36); tag(b); continue; } const k = D.off ? 0 : D.mark.get(b.id) || team?.get(b.id); if (b.exposed > 0) marks.put(ICON.alarm, b.x, y + Math.sin(t * 7) * 0.06, b.z, 0.56); else if (b.vip) marks.put(ICON.crown, b.x, y - 0.02, b.z, 0.5);
    else if (app.hint?.l.includes(b) && !k) marks.put(ICON.ask, b.x, y, b.z, 0.5, Math.min(1, app.hint.t)); else if (k) marks.put(k === 1 ? ICON.red : ICON.green, b.x, y, b.z, 0.5); else if (zoom && !D.off) { const v = D.verdict(b); if (v && D.r.get(b.id)?.vis) marks.put(v < 0 ? ICON.dotOk : v === 1 ? ICON.dotMid : ICON.dotRed, b.x, y - 0.1, b.z, 0.34); }
  }
  for (const o of g.files) marks.put(ICON.file, o.x, 1.55 + Math.sin(t * 2.4 + o.id) * 0.08, o.z, 0.5); marks.end(dt);
}

// ---- calitatea automată: coboară câte o treaptă când telefonul nu ține pasul ----
const tune = { n: 0, a: 0, slow: 0, from: 0, cap: 0, skip: 20 }; // primele cadre după o schimbare nu se pun la socoteală
function quality(raw) {
  if (tune.skip > 0) { tune.skip--; return; } if (raw > 1) return; tune.a += raw; if (++tune.n < 45 && tune.a < 2.5) return; const fps = tune.n / tune.a; tune.n = tune.a = 0; if (save.gfx !== 'auto' || window.__noauto || fps < 1.5) return; const set = q => { tune.skip = 12; save.tr = stage.quality(q); store(); };
  if (tune.from) { const was = tune.from; tune.from = 0; if (was > 26 && was < 34 && fps < was * 1.12 && !tune.cap) { tune.cap = 1; set(stage.q + 1); return; } } // 30 de cadre fixe: telefonul economisește bateria, nu e prea slab
  tune.slow = fps < (tune.cap ? 24 : [0, 28, 36, 42][stage.q]) ? tune.slow + 1 : 0; if (tune.slow > 1 && stage.q > 0) { tune.slow = 0; tune.from = fps; set(stage.q - (fps < 14 ? 2 : 1)); }
}

// ---- bucla ----
let prev = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, real = Math.min(0.05, raw); prev = now; if (document.hidden || !app.game || app.pending || app.paused && !S.net) return; const dt = app.cine && app.cine.t < 1.5 ? real * 0.22 : real; app.time += dt; const g = app.game;
  if (app.mode === 'play') {
    const i = keyboard(); g.update(dt, i); inp.coo = inp.hop = false; if (inp.fire && (g.over || g.playerFire(C) || app.time - fireAt > 0.28)) inp.fire = false; if (inp.nade) { if (!g.over) g.throwNade(C); inp.nade = false; }
    if (inp.gad >= 0) { const s = g.gear[inp.gad], a = app.aim && Math.hypot(app.aim.b.x - g.me.x, app.aim.b.z - g.me.z) < 15 ? app.aim.b : null; if (s && g.use(inp.gad, { yaw: app.yaw, b: a })) (g.usedG ||= {})[s.id] = 1; inp.gad = -1; }
    if (S.net && (S.sendT += real) > 0.062) party.tell();
  } else g.update(dt, { mx: 0, my: 0, yaw: app.yaw, pitch: 0 });
  camera(real); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (app.mode === 'play') { const ty = Math.tan(cam.fov * 0.0087266); if (g.me.alive && !g.over && !app.dosar.off && (!g.o.mirror || g.ready)) app.dosar.update(dt, { x: C.x, y: C.y, z: C.z, yaw: app.yaw, pitch: app.pitch, ty, tx: ty * cam.aspect, zoom: app.zoom }); hud(real); if (app.endT > 0 && (app.endT -= real) <= 0) results(); }
  const me = g.me, hid = me.hidden, P = cam.position, c = app.mode === 'menu' ? me : app.cine || { x: (app.ghost || me).x + Math.sin(app.yaw) * 9, z: (app.ghost || me).z + Math.cos(app.yaw) * 9 }; if (me.ghost && app.mode === 'play' && !app.cine) me.hidden = true; const cl = app.mode === 'play' ? g.birds.filter(b => !b.hidden && b !== me && Math.hypot(b.x - P.x, b.y + 0.6 - P.y, b.z - P.z) < 1.25) : []; for (const b of cl) b.hidden = b.nearCam = true;
  for (const b of g.birds) b.gy = b.air ? world().floor(b.x, b.z, b.y) : b.y; flock.update(g.birds, P, app.time, stage.t.near); symbols(dt); for (const b of cl) b.hidden = b.nearCam = false; me.hidden = hid; fx.update(dt, g, P, app.time); beasts.update(g, app.time, dt); if (!T_.nodraw) stage.render(c.x, c.z, app.time, dt); quality(raw);
}
if (location.hash === '#test') window.__g = { app, S, C, inp, T: T_, stage, save, M, party, beasts, fx, marks, info: stage.R.info, play, free, demo, begin, results, shoot, get game() { return app.game; }, get mode() { return app.mode; }, set yaw(v) { app.yaw = v; }, set pitch(v) { app.pitch = v; }, set zoom(v) { app.zoom = v; }, step(n, dt = 0.05) { for (let i = 0; i < n && app.mode === 'play'; i++) app.game.update(dt, keyboard()); } };
(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('400 40px "Paytone One"', 'aț'), document.fonts.load('700 40px "Barlow Semi Condensed"', 'ĂȘ')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => { }).then(() => {
  demo(); requestAnimationFrame(frame); const redraw = { menu() { app.game.me.hat = save.hat; drawMenu(); }, camp: () => openCamp(), mine: openMine, hats: openHats }; cloudStart(() => { if (app.mode === 'menu') redraw[app.screen]?.(); });
});
