import * as T from '../vendor/three.module.min.js';
import { FlockMesh, HATS } from './pigeons.js';
import { World, MAPS } from './maps.js';
import { Game, LEVELS } from './game.js';
import { FX } from './fx.js';
import { sfx, initAudio, setSound, suspend, ambience, setTension } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'operatiunea-gugu', save = { map: 'parc', level: 0, hat: 'fedora', total: 0, wins: 0, sens: 1, sound: true, seen: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
if (!MAPS.some(m => m.id === save.map)) save.map = 'parc'; if (!LEVELS[save.level]) save.level = 0;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

// ---- scena ----
const canvas = $('c'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.18;
let dpr = Math.min(devicePixelRatio || 1, 2);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.08, 400), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target);
const flock = new FlockMesh(scene, 48), fx = new FX(scene);
let world, game, mode = 'menu', yaw = 0, pitch = 0.1, zoom = false, fov = 60, shake = 0, time = 0, endT = 0, killer = null, hurtA = 0, deadAt = null;
const HERO = { parc: { x: 2.2, z: 11.5, yaw: 0.25 }, gara: { x: 1, z: 12.5, yaw: 0.15 }, acoperis: { x: 8.5, z: 1.5, yaw: 2.4 } };

function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size); size();

function loadMap(id) {
  if (world?.id === id) return; if (world) { scene.remove(world.group); world.dispose(); }
  world = new World(id); scene.add(world.group); const l = world.light; hemi.color.set(l.sky); hemi.groundColor.set(l.ground); hemi.intensity = l.hi * 1.55; sun.color.set(l.sun); sun.intensity = l.si; scene.fog = new T.Fog(...world.fog);
}
const hooks = { toast, event: cue, feed, hurt(by) { hurtA = 1; shake = 0.7; killer = by; try { navigator.vibrate?.(80); } catch { } }, shake(v) { shake = Math.max(shake, v); }, end };

function demo() { mode = 'menu'; fx.clear(); loadMap(save.map); game = new Game(world, fx, { demo: true, hero: HERO[save.map], hat: save.hat, level: 0 }, { ...hooks, toast() { }, event() { }, feed() { }, shake() { } }); zoom = false; $('hud').hidden = true; show('menu'); drawMenu(); setTension(0); }
function start() {
  initAudio(); loadMap(save.map); fx.clear(); game = new Game(world, fx, { level: save.level, hat: save.hat }, hooks); mode = 'play'; yaw = game.me.yaw; pitch = 0.12; zoom = false; endT = 0; deadAt = null; killer = null; shake = hurtA = 0; tips = save.seen ? [] : [[1.5, 'Degetul stâng te mișcă. Mergi încet!'], [6, 'Trage cu degetul în dreapta ca să te uiți în jur'], [11, 'Ține apăsat pe Ciugulește ca să pari un porumbel'], [22, 'Rivalii se holbează, aleargă sau reacționează târziu']]; save.seen = true; store();
  for (const k in inp) inp[k] = typeof inp[k] === 'number' ? 0 : false; $('feed').textContent = ''; $('toast').className = ''; cue(null); show(null); $('hud').hidden = false; ambience(world.amb); last = {};
}
function show(id) { for (const s of ['menu', 'help', 'paused', 'end', 'load']) $(s).hidden = s !== id; }

// ---- meniul ----
function radios(box, list, cur, pickIt) { box.textContent = ''; for (const o of list) { const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o.id === cur); b.textContent = o.name; b.onclick = () => { initAudio(); sfx.click(); pickIt(o); }; box.append(b); o.el = b; } }
function drawMenu() {
  radios($('maps'), MAPS, save.map, o => { save.map = o.id; store(); demo(); });
  radios($('levels'), LEVELS, save.level, o => { save.level = o.id; store(); drawMenu(); });
  const sc = $('hats').scrollLeft;
  radios($('hats'), HATS, save.hat, o => { if (o.need > save.total) return; save.hat = o.id; store(); game.me.hat = o.id; game.me.hatOn = 0; drawMenu(); });
  for (const h of HATS) if (h.need > save.total) { h.el.setAttribute('aria-disabled', 'true'); h.el.insertAdjacentHTML('afterbegin', '<svg><use href="#i-lock"/></svg>'); h.el.append(` · ${h.need} rivali`); }
  $('hats').scrollLeft = sc;
}
$('play').onclick = start; $('again').onclick = start; $('home').onclick = demo;
$('how').onclick = () => { initAudio(); show('help'); }; $('help-ok').onclick = () => show('menu');
$('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('quit').onclick = () => { suspend(false); demo(); };
function pause(v) { if (mode !== (v ? 'play' : 'paused')) return; mode = v ? 'paused' : 'play'; $('s-sound').checked = save.sound; $('s-sens').value = save.sens; show(v ? 'paused' : null); suspend(v); if (v) document.exitPointerLock?.(); release(); }
$('s-sound').onchange = e => { save.sound = e.target.checked; setSound(save.sound); store(); }; $('s-sens').oninput = e => { save.sens = +e.target.value; store(); }; setSound(save.sound);
document.addEventListener('visibilitychange', () => { if (document.hidden) mode === 'play' ? pause(true) : suspend(true); else if (mode !== 'paused') suspend(false); });

function end(win, place, by) { endT = win ? 2.2 : 2.6; if (!win) deadAt = { x: game.me.x, y: game.me.y, z: game.me.z }; killer = by; game.res = { win, place, by }; const got = game.stats.kills, before = save.total; save.total += got; if (win) save.wins++; game.res.un = HATS.filter(h => h.need > before && h.need <= save.total); store(); zoom = false; }
function results() {
  const r = game.res, s = game.stats; mode = 'end'; document.exitPointerLock?.(); $('hud').hidden = true; show('end');
  $('e-t').textContent = r.win ? 'Ultimul agent în picioare' : `Locul ${r.place} din 8`;
  $('e-s').textContent = r.win ? 'Nimeni nu te-a deosebit de ceilalți porumbei.' : r.by && r.by !== game.me ? `Te-a găsit agentul ${r.by.name}.` : 'Ți-a explodat propria grenadă în aripi.';
  $('e-k').textContent = s.kills; $('e-w').textContent = s.wrong; $('e-a').textContent = s.shots ? Math.min(100, Math.round((s.kills + s.wrong) / s.shots * 100)) + '%' : '0%';
  const nx = HATS.find(h => h.need > save.total); $('e-h').textContent = r.un.length ? `Pălărie nouă: ${r.un.map(h => h.name).join(', ')}` : nx ? `Încă ${nx.need - save.total === 1 ? 'un rival' : nx.need - save.total + ' rivali'} până la următoarea pălărie: ${nx.name}` : 'Ai toate pălăriile.';
}

// ---- afișaj ----
let tT, last = {}, tips = [];
function toast(s, k = '') { const e = $('toast'); e.textContent = s; e.className = 'on ' + k; clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 2600); }
function feed(by, b, head) { const p = document.createElement('p'); p.textContent = b ? `${by.name} l-a găsit pe ${b.name}` : `${by.name} a greșit ținta`; $('feed').append(p); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => p.remove(), 5000); }
function cue(e) { const c = $('cue'); c.hidden = !e || (e.k === 'bread' && e.t < 9); $('b-coo').classList.toggle('cue', !!e && e.k === 'coo' && !e.ok); $('b-hop').classList.toggle('cue', !!e && e.k === 'lift' && !e.ok); if (!e) return; c.className = e.ok ? 'ok' : ''; c.firstChild.textContent = e.ok ? 'Bravo!' : { coo: 'Toți guguie!', lift: 'Toți zboară!', bread: 'Pâine! La masă!' }[e.k]; }
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  const m = game.me, s = Math.max(0, Math.ceil(game.left)); put('n-ag', game.alive.length - (m.alive ? 1 : 0)); put('n-fl', game.flockLeft()); put('clock', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); $('clock').className = s < 30 ? 'low' : '';
  const k = m.susp; $('sus-b').firstChild.style.transform = `scaleX(${(k / 100).toFixed(3)})`; const st = k > 70 ? 'hot' : k > 32 ? 'mid' : ''; if (last.st !== st) { last.st = st; $('sus').className = st; $('sus-l').textContent = { hot: 'Demascat', mid: 'Dubios', '': 'Ascuns' }[st]; } put('sus-w', m.why || '');
  put('ammo', m.sniper > 0 ? `${m.sniper}` : m.rel > 0 ? '…' : `${m.ammo}/6`); if (last.hp !== m.hp) { last.hp = m.hp; $('hp').innerHTML = '<svg><use href="#i-heart"/></svg>'.repeat(Math.max(0, m.hp)); } $('b-nade').hidden = !m.nade; $('b-zoom').classList.toggle('act', zoom); $('scope').hidden = !(zoom && fov < 30);
  if (game.ev && !$('cue').hidden) { $('cue').lastChild.style.transform = `scaleX(${clamp(game.ev.t / (game.ev.k === 'bread' ? 13 : 3.6), 0, 1)})`; if (game.ev.k === 'bread' && game.ev.t < 9) $('cue').hidden = true; }
  const th = m.alive && game.threats()[0]; $('threat').style.display = th ? 'block' : 'none'; if (th) { const a = Math.atan2(th.x - m.x, th.z - m.z); $('threat').style.transform = `rotate(${yaw - a}rad) scale(${1 + Math.sin(time * 14) * 0.07})`; if (last.th !== th.id) { last.th = th.id; toast('Te țintește cineva! Fugi!', 'bad'); } } else last.th = null;
  hurtA = Math.max(0, hurtA - dt * 1.6); $('hurt').style.opacity = hurtA; if (tips.length && game.t > tips[0][0]) toast(tips.shift()[1]);
}

// ---- comenzi ----
const inp = { mx: 0, my: 0, run: false, peck: false, coo: false, hop: false, hopHeld: false, fire: false, nade: false }, keys = {}, stick = $('stick'), knob = stick.firstElementChild; let sp = null, lp = null;
function look(dx, dy) { const near = game.birds?.length ? slow : 1, k = 0.0056 * save.sens * (fov / 62) * near; yaw -= dx * k; pitch = clamp(pitch + dy * k * 0.8, -0.75, 1.1); }
function release() { sp = lp = null; inp.mx = inp.my = 0; inp.run = inp.peck = inp.hopHeld = inp.fire = false; for (const k in keys) keys[k] = false; stick.style.cssText = ''; stick.className = ''; knob.style.transform = ''; for (const b of $('btns').children) b.classList.remove('dn'); }
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'play') return; e.preventDefault(); const mouse = e.pointerType === 'mouse';
  if (mouse && document.pointerLockElement) { if (e.button === 2) zoom = !zoom; else inp.fire = true; return; }
  if (mouse) { try { canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } }
  try { canvas.setPointerCapture(e.pointerId); } catch { }
  if (!mouse && !sp && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.3) { sp = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.style.left = e.clientX - 62 + 'px'; stick.style.top = e.clientY - 62 + 'px'; stick.style.bottom = 'auto'; }
  else if (!lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (mode !== 'play') return; if (document.pointerLockElement) return look(e.movementX * 0.55, e.movementY * 0.55);
  if (sp && e.pointerId === sp.id) { let dx = e.clientX - sp.x, dy = e.clientY - sp.y; const d = Math.hypot(dx, dy), m = Math.min(1, d / 50); if (d > 50) { dx *= 50 / d; dy *= 50 / d; } const u = d || 1; inp.mx = (e.clientX - sp.x) / u * m; inp.my = -(e.clientY - sp.y) / u * m; inp.run = d > 66; stick.className = inp.run ? 'run' : ''; knob.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (lp && e.pointerId === lp.id) { look(e.clientX - lp.x, e.clientY - lp.y); lp.x = e.clientX; lp.y = e.clientY; }
});
const up = e => { if (e.pointerType === 'mouse') inp.fire = false; if (sp?.id === e.pointerId) { sp = null; inp.mx = inp.my = 0; inp.run = false; stick.style.cssText = ''; stick.className = ''; knob.style.transform = ''; } if (lp?.id === e.pointerId) lp = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { if (mode === 'play') release(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault()); canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('hud').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
function btn(id, dn, upf) { const b = $(id); b.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('dn'); dn(); if (id === 'b-fire' && !lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); const f = () => { b.classList.remove('dn'); upf?.(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); }
btn('b-fire', () => inp.fire = true, () => inp.fire = false); btn('b-peck', () => inp.peck = true, () => inp.peck = false); btn('b-coo', () => inp.coo = true); btn('b-hop', () => inp.hop = inp.hopHeld = true, () => inp.hopHeld = false); btn('b-zoom', () => { zoom = !zoom; sfx.click(); }); btn('b-nade', () => inp.nade = true); $('pause').addEventListener('touchend', e => { e.preventDefault(); pause(true); });
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(true); else if (mode === 'paused') pause(false); return; } if (mode !== 'play' || e.repeat) return; keys[e.code] = true; if (e.code === 'KeyQ') inp.coo = true; if (e.code === 'Space') { inp.hop = true; e.preventDefault(); } if (e.code === 'KeyF') inp.fire = true; if (e.code === 'KeyZ') zoom = !zoom; if (e.code === 'KeyR') game.reload(); if (e.code === 'KeyG') inp.nade = true; });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyF') inp.fire = false; });
function keyboard() { const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const o = { ...inp, yaw, pitch: -pitch }; if (x || y) { const l = Math.hypot(x, y); o.mx = x / l; o.my = y / l; o.run = keys.ShiftLeft || keys.ShiftRight; } o.peck = inp.peck || keys.KeyE; o.hopHeld = inp.hopHeld || keys.Space; return o; }

// ---- camera ----
let slow = 1; const f = new T.Vector3(), C = { x: 0, y: 0, z: 0 };
function camera(dt) {
  const tall = innerHeight > innerWidth;
  if (mode === 'menu' && game.o.demo) {
    const h = game.me, a = h.yaw + 0.42 + (calm ? 0 : Math.sin(time * 0.3) * 0.1), d = tall ? 3.3 : 3; cam.fov = tall ? 50 : 42; cam.position.set(h.x + Math.sin(a) * d, 0.98, h.z + Math.cos(a) * d); cam.lookAt(h.x, 0.86, h.z);
    const w = innerWidth, H = innerHeight; if (tall) cam.setViewOffset(w, H, 0, H * 0.085, w, H); else cam.setViewOffset(w, H, -Math.min(200, w * 0.24), -H * 0.09, w, H); h.headYaw = Math.sin(time * 0.8) * 0.45; return;
  }
  if (cam.view) cam.clearViewOffset(); const m = game.me, sn = zoom && m.sniper > 0, base = tall ? 70 : 56, want = zoom ? (sn ? base * 0.24 : base * 0.42) : base; fov += (want - fov) * Math.min(1, dt * 12); cam.fov = fov; cam.updateProjectionMatrix();
  const cp = Math.cos(pitch); f.set(Math.sin(yaw) * cp, -Math.sin(pitch), Math.cos(yaw) * cp); const rx = -Math.cos(yaw), rz = Math.sin(yaw), px = deadAt ? deadAt.x : m.x, py = (deadAt ? deadAt.y : m.y) + 1.28, pz = deadAt ? deadAt.z : m.z;
  if (deadAt && killer && killer !== m) { const a = Math.atan2(killer.x - px, killer.z - pz); let d = (a - yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; yaw += d * Math.min(1, dt * 5); }
  const side = zoom ? 0.5 : tall ? 0.36 : 0.62, ox = px + rx * side * world.ray(px, py, pz, rx, 0, rz, 1), oz = pz + rz * side * world.ray(px, py, pz, rx, 0, rz, 1), D = zoom ? 1.1 : 3.5, l = Math.hypot(f.x, f.y - 0.1, f.z), bx = -f.x / l, by = (-f.y + 0.1) / l, bz = -f.z / l, d = Math.max(0.25, Math.min(D, world.ray(ox, py, oz, bx, by, bz, D + 0.3) - 0.3));
  shake = Math.max(0, shake - dt * 2.4); const s = calm ? 0 : shake * 0.09, j = () => (Math.random() - 0.5) * s; cam.position.set(ox + bx * d + j(), Math.max(0.16, py + by * d + j()), oz + bz * d + j()); cam.lookAt(cam.position.x + f.x, cam.position.y + f.y, cam.position.z + f.z); m.ghost = d < 0.9;
  Object.assign(C, { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: f.x, dy: f.y, dz: f.z, yaw, pitch: -pitch, zoom });
  const h = mode === 'play' && game.hitTest(C, { x: f.x, y: f.y, z: f.z }, 40, m, 0.35); slow = h ? 0.55 : 1; // încetinește la orice porumbel, ca să nu trădeze agenții
}

// ---- bucla ----
let prev = performance.now(), acc = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = Math.min(0.05, raw); prev = now; if (document.hidden) return;
  if (mode === 'paused') return; time += dt;
  if (mode === 'play') {
    game.update(dt, keyboard()); inp.coo = inp.hop = false; if (inp.fire && !game.over) game.playerFire(C); if (inp.nade) { game.throwNade(C); inp.nade = false; }
    setTension(clamp((170 - game.left) / 190 + (game.threats().length ? 0.4 : 0), 0, 1)); hud(dt); if (endT > 0) { endT -= dt; if (endT <= 0) results(); }
  } else game.update(dt, { mx: 0, my: 0, yaw, pitch: 0 });
  camera(dt); cam.updateProjectionMatrix();
  const c = mode === 'menu' ? game.me : { x: game.me.x + Math.sin(yaw) * 9, z: game.me.z + Math.cos(yaw) * 9 }, p = world.light.pos, q = 40 / 2048 * 4, sx = Math.round(c.x / q) * q, sz = Math.round(c.z / q) * q; sun.target.position.set(sx, 0, sz); sun.position.set(sx + p[0], p[1], sz + p[2]);
  const me = game.me, hid = me.hidden; if (me.ghost && mode === 'play') me.hidden = true; const cl = mode === 'play' ? game.birds.filter(b => !b.hidden && b !== me && Math.hypot(b.x - cam.position.x, b.y + 0.6 - cam.position.y, b.z - cam.position.z) < 1.25) : []; for (const b of cl) b.hidden = true; flock.update(game.birds); for (const b of cl) b.hidden = false; me.hidden = hid; fx.update(dt, game.birds, cam.position, time); R.render(scene, cam);
  acc += raw; if (++frames === 60) { const fps = frames / acc; if (fps < 42 && acc < 20 && mode !== 'end') { if (dpr > 1) { dpr = Math.max(1, dpr - 0.35); size(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } } acc = frames = 0; }
}
if (location.hash === '#test') window.__g = { get game() { return game; }, get C() { return C; }, inp, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, set zoom(v) { zoom = v; }, get mode() { return mode; }, info: R.info, step(n, dt = 0.05) { for (let i = 0; i < n && mode === 'play'; i++) game.update(dt, keyboard()); } };
(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('400 40px "Paytone One"', 'aț'), document.fonts.load('700 40px "Barlow Semi Condensed"', 'ĂȘ')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => { }).then(() => { demo(); requestAnimationFrame(frame); });
