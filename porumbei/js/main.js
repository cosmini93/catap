import * as T from '../vendor/three.module.min.js';
import { FlockMesh, HATS } from './pigeons.js';
import { World, MAPS } from './maps.js';
import { Game, LEVELS, SUDDEN } from './game.js';
import { Mirror } from './mirror.js';
import * as net from './net.js';
import { FX } from './fx.js';
import { Post, clock, envFrom } from './look.js';
import { sfx, initAudio, resumeAudio, setSound, suspend, ambience, setTension } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'operatiunea-gugu', save = { map: 'parc', level: 0, hat: 'fedora', total: 0, wins: 0, sens: 1, sound: true, seen: false, gfx: 'auto', nick: '', fill: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
if (!MAPS.some(m => m.id === save.map)) save.map = 'parc'; if (!LEVELS[save.level]) save.level = 0;
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

// ---- scena ----
const canvas = $('c'), R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.18;
const post = new Post(R); let envRT = null;
// calitate: 2 = post-procesare și rezoluție mare, 1 = fără post-procesare, 0 = pentru telefoane mai lente
let q = 2, dpr = 1; const Q = [{ d: 1, s: 1024, g: 0.35 }, { d: 1.5, s: 1536, g: 0.7 }, { d: 2, s: 2048, g: 1 }];
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.08, 400), hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(hemi, sun, sun.target);
const flock = new FlockMesh(scene, 48), fx = new FX(scene);
let world, game, mode = 'menu', yaw = 0, pitch = 0.1, zoom = false, fov = 60, shake = 0, time = 0, endT = 0, killer = null, hurtA = 0, deadAt = null;
const HERO = { parc: { x: 2.2, z: 11.5, yaw: 0.25 }, gara: { x: 1, z: 12.5, yaw: 0.15 }, acoperis: { x: 8.5, z: 1.5, yaw: 2.4 } };

function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(dpr); R.setSize(w, h, false); if (q === 2) post.size(w * dpr, h * dpr); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', size);
function quality(v) {
  q = clamp(v, 0, 2); if (q === 2 && !post.ok) q = 1; dpr = Math.min(devicePixelRatio || 1, Q[q].d); const S = sun.shadow; if (S.mapSize.x !== Q[q].s) { S.mapSize.set(Q[q].s, Q[q].s); S.map?.dispose(); S.map = null; }
  if (world?.grass) { const n = world.grass.instanceMatrix.count; world.grass.count = Math.floor(n * Q[q].g); } size();
}
quality(save.gfx === 'low' ? 0 : 2);

function loadMap(id) {
  if (world?.id === id) return; if (world) { scene.remove(world.group); world.dispose(); }
  world = new World(id); scene.add(world.group); const l = world.light; hemi.color.set(l.sky); hemi.groundColor.set(l.ground); hemi.intensity = l.hi * 0.42; sun.color.set(l.sun); sun.intensity = l.si * 1.25; scene.fog = new T.Fog(...world.fog); envRT?.dispose(); envRT = envFrom(R, world.skyo, l.ground); scene.environment = envRT.texture; scene.environmentIntensity = l.env ?? 0.6; if (world.grass) world.grass.count = Math.floor(world.grass.instanceMatrix.count * Q[q].g);
}
// Telefonul poate goli memoria plăcii grafice când aplicația stă în fundal: reflexiile se refac la revenire.
R.domElement.addEventListener('webglcontextrestored', () => { if (!world) return; envRT = envFrom(R, world.skyo, world.light.ground); scene.environment = envRT.texture; sun.shadow.needsUpdate = true; size(); });
const hooks = { dead, finish(rk) { rank = rk; endT = 2.4; }, toast, event: cue, feed, hurt(by) { hurtA = 1; shake = 0.7; killer = by; try { navigator.vibrate?.(80); } catch { } }, shake(v) { shake = Math.max(shake, v); }, end };

function demo() { mode = 'menu'; paused = false; ghost = deadAt = killer = null; endT = 0; $('hud').classList.remove('dead'); fx.clear(); loadMap(save.map); game = new Game(world, fx, { demo: true, hero: HERO[save.map], hat: save.hat, level: 0 }, { ...hooks, toast() { }, event() { }, feed() { }, shake() { } }); game.quiet = true; zoom = false; $('hud').hidden = true; show('menu'); drawMenu(); setTension(0); }
function start() { begin(save.map, () => new Game(world, fx, { level: save.level, hat: save.hat }, hooks)); }
function begin(map, make) {
  initAudio(); loadMap(map); fx.clear(); $('hud').classList.remove('dead'); ghost = null; rank = null; paused = false; game = make(); mode = 'play'; yaw = game.me.yaw; pitch = 0.12; game.on.spawn = () => { yaw = game.me.yaw; }; zoom = false; endT = 0; deadAt = null; killer = null; shake = hurtA = 0; tips = save.seen ? [] : [[1.5, 'Degetul stâng te mișcă. Mergi încet!'], [6, 'Trage cu degetul în dreapta ca să te uiți în jur'], [11, 'Ține apăsat pe Ciugulește ca să pari un porumbel'], [22, 'Rivalii se holbează, aleargă sau reacționează târziu']]; save.seen = true; store();
  for (const k in inp) inp[k] = typeof inp[k] === 'number' ? 0 : false; $('feed').textContent = ''; $('toast').className = ''; cue(null); show(null); $('hud').hidden = false; ambience(world.amb); last = {};
}
function show(id) { for (const s of ['menu', 'help', 'paused', 'end', 'load', 'meet', 'lobby']) $(s).hidden = s !== id; }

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
$('play').onclick = start; $('again').onclick = () => S.net ? hostStart() : start(); $('home').onclick = () => S.net ? toLobby() : demo();
$('how').onclick = () => { initAudio(); show('help'); }; $('help-ok').onclick = () => show('menu');
$('pause').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('quit').onclick = () => { suspend(false); if (S.net) leave(); demo(); };
function pause(v) { if (mode !== 'play' || paused === v) return; paused = v; gfxMenu(); $('s-sound').checked = save.sound; $('s-sens').value = save.sens; show(v ? 'paused' : null); if (!S.net) suspend(v); if (v) document.exitPointerLock?.(); release(); }
$('s-sound').onchange = e => { save.sound = e.target.checked; setSound(save.sound); store(); }; $('s-sens').oninput = e => { save.sens = +e.target.value; store(); }; setSound(save.sound);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !S.net) pause(true); suspend(true); release(); } else if (!paused || S.net) suspend(false); });
addEventListener('pointerdown', () => { if (!document.hidden && !(paused && !S.net)) resumeAudio(); }, true);
function gfxMenu() { radios($('s-gfx'), [{ id: 'auto', name: 'Automat' }, { id: 'high', name: 'Înaltă' }, { id: 'low', name: 'Rapidă' }], save.gfx, o => { save.gfx = o.id; store(); quality(o.id === 'low' ? 0 : 2); gfxMenu(); }); }

function end(win, place, by) { endT = win ? 2.2 : 2.6; if (!win) deadAt = { x: game.me.x, y: game.me.y, z: game.me.z }; killer = by; game.res = { win, place, by }; const got = game.stats.kills, before = save.total; save.total += got; if (win) save.wins++; game.res.un = HATS.filter(h => h.need > before && h.need <= save.total); store(); zoom = false; }
// ---- camera cu prieteni ----
const S = { net: null, role: '', roster: new Map(), ph: 'lobby', gid: 0, rk: null, host: null, last: 0, sendT: 0, token: 0, stop: null };
let paused = false, ghost = null, rank = null;
const clean = v => String(v ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 12) || 'Porumbel';
function dead(place, by) { if (!by) by = null; zoom = false; const m = game.me; deadAt = { x: m.x, y: m.y, z: m.z }; killer = by && by !== m ? by : null; setTimeout(() => { if (mode !== 'play' || !S.net || game.me !== m) return; deadAt = null; ghost = { x: m.x, y: m.y + 5, z: m.z }; pitch = 0.45; game.ear = ghost; $('ghost').textContent = `Ai ieșit pe locul ${Math.min(8, place)}. Zbori ca o fantomă până la final.`; $('hud').classList.add('dead'); }, 1900); bank(); }
function bank() { if (game.banked) return; game.banked = true; const before = save.total; save.total += game.stats.kills; game.un = HATS.filter(h => h.need > before && h.need <= save.total); store(); }
function leave() { S.token++; S.net?.leave(); S.stop?.(); Object.assign(S, { net: null, role: '', ph: 'lobby', rk: null, host: null, stop: null }); S.roster.clear(); net.advertise(null).catch(() => { }); }
function meet(msg = '') { if (S.net) leave(); if (mode !== 'menu') demo(); show('meet'); $('nick').value = save.nick; $('m-msg').textContent = msg; busy(false); const tk = ++S.token; S.stop?.(); S.stop = null; $('open').textContent = ''; net.browse(l => { if (tk !== S.token) return; $('open').textContent = ''; for (const o of l.slice(0, 5)) { const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('span'); a.textContent = `Camera: ${o.name || "fără nume"}`; c.textContent = `${o.n}/8`; b.append(a, c); b.onclick = () => enter(o.code); $('open').append(b); } }).then(f => { if (tk !== S.token) f(); else S.stop = f; }).catch(() => { }); }
function busy(v, msg) { for (const i of ['mk', 'go']) $(i).disabled = v; for (const b of $('open').children) b.disabled = v; if (msg !== undefined) $('m-msg').textContent = msg; }
const nick = () => { save.nick = clean($('nick').value); store(); return save.nick; };
async function create() {
  initAudio(); nick(); busy(true, 'Se deschide camera…'); const tk = ++S.token; S.stop?.(); S.stop = null;
  try { const n = await net.open({ state: fromGuest, left: p => { S.roster.delete(p); lobby(); }, down: () => lost('S-a pierdut legătura cu camera.') }); if (tk !== S.token) return n.leave(); Object.assign(S, { net: n, role: 'host', ph: 'lobby' }); $('l-fill').checked = save.fill; show('lobby'); lobby(); }
  catch (e) { if (tk === S.token) meet(e.message || 'Camera nu s-a putut deschide.'); }
}
async function enter(code) {
  initAudio(); nick(); code = net.cleanCode(code); if (code.length !== 4) { $('m-msg').textContent = 'Codul are 4 litere.'; return; } busy(true, 'Se caută camera…'); const tk = ++S.token; S.stop?.(); S.stop = null; S.last = performance.now(); S.hs = null;
  try { const n = await net.join(code, { state: (p, s) => { if (tk === S.token) fromHost(s); }, left: () => { if (tk === S.token) lost('Gazda a închis camera.'); }, down: () => { if (tk === S.token) lost('S-a pierdut legătura cu camera.'); } }); if (tk !== S.token) return n.leave(); Object.assign(S, { net: n, role: 'guest', host: n.host, ph: 'lobby', gid: 0 }); show('lobby'); lobby(); tell(); }
  catch (e) { if (tk === S.token) meet(e.message || 'Nu am putut intra în cameră.'); }
}
function lost(msg) { if (!S.net) return; leave(); demo(); meet(msg); }
function fromGuest(p, s) { if (S.token && s?.r === 'g') { if (!S.roster.has(p)) { if (S.roster.size >= 7) return; S.roster.set(p, {}); } const g = S.roster.get(p), name = clean(s.n), ch = g.name !== name || g.hat !== s.h; g.name = name; g.hat = HATS.some(h => h.id === s.h) ? s.h : 'fedora'; g.at = performance.now(); if (ch) lobby(); if (S.ph === 'play' && s.g === S.gid && mode === 'play') game.receive(p, s); } }
function hostStart() {
  if (S.role !== 'host') return; const pl = [...S.roster].slice(0, 7).map(([key, g]) => ({ key, name: g.name, hat: g.hat })); if (!pl.length && !save.fill) return; S.gid++; S.ph = 'play'; S.rk = null;
  begin(save.map, () => new Game(world, fx, { level: save.level, hat: save.hat, name: save.nick, players: pl, fill: save.fill }, hooks)); S.st = { i: Object.fromEntries(game.agents.filter(a => a.key).map(a => [a.key, a.id])), c: game.birds.map(b => b.color).join('') }; tell();
}
function toLobby() { if (S.role === 'host') { S.ph = 'lobby'; S.rk = null; tell(); } demo(); show('lobby'); lobby(); }
function tell() { // starea trimisă celorlalți
  if (!S.net) return; S.sendT = 0; if (S.role === 'guest') return S.net.send({ r: 'g', n: save.nick, h: save.hat, g: S.gid, ...(mode === 'play' && game.outgoing && game.ready ? game.outgoing() : {}) });
  const o = { r: 'h', ph: S.ph, g: S.gid, m: save.map, l: save.level, f: save.fill ? 1 : 0, k: (S.k = (S.k || 0) + 1) }; if (S.ph === 'lobby') o.ls = roster(); if (S.ph === 'play') { o.st = S.st; o.s = game.snapshot(); while (o.s.x.length && JSON.stringify(o).length > 3700) o.s.x.shift(); } if (S.ph === 'end') o.rk = S.rk; S.net.send(o);
}
const roster = () => [[S.net.me, save.nick], ...[...S.roster].slice(0, 7).map(([k, g]) => [k, g.name])];
function fromHost(s) {
  if (!s || s.r !== 'h' || !S.net && !s) return; S.last = performance.now(); S.hs = s; if (!S.net) return; const ph = s.ph, was = S.ph; S.ph = ph;
  if (ph === 'play') {
    const id = s.st?.i?.[S.net.me]; if (S.gid !== s.g) { if (Number.isInteger(id) && typeof s.st.c === 'string' && id >= 0 && id < s.st.c.length) { S.gid = s.g; begin(MAPS.some(m => m.id === s.m) ? s.m : 'parc', () => new Mirror(world, fx, { id, colors: s.st.c.slice(0, 60), level: LEVELS[s.l] ? s.l : 0, hat: save.hat, name: save.nick }, hooks)); } else if (was !== 'play') lobby(); }
    if (mode === 'play' && S.gid === s.g && game.net) game.net(s.s);
  } else if (ph === 'end' && was === 'play' && mode === 'play') { rank = Array.isArray(s.rk) ? s.rk : []; game.over = true; endT = 0; results(); }
  else if (ph === 'lobby') { if (mode === 'play' || mode === 'end' && was !== 'lobby') { demo(); show('lobby'); } lobby(); }
}
function lobby() {
  if (!S.net) return; if (S.role === 'host') net.advertise(S.ph === 'lobby' ? { c: S.net.code, n: save.nick, k: 1 + S.roster.size } : null).catch(() => { }); if ($('lobby').hidden) return; const h = S.role === 'host', ls = h ? roster() : Array.isArray(S.hs?.ls) ? S.hs.ls.slice(0, 8) : []; $('l-code').textContent = S.net.code; $('l-list').textContent = '';
  for (const [k, n] of ls) { const li = document.createElement('li'); li.textContent = k === S.net.me ? `${clean(n)} (tu)` : clean(n); $('l-list').append(li); } const fill = h ? save.fill : !!S.hs?.f; if (ls.length && ls.length < 8) { const li = document.createElement('li'); li.className = 'free'; li.textContent = fill ? `+ ${8 - ls.length} artificiali` : `${8 - ls.length} locuri libere`; $('l-list').append(li); }
  $('l-host').hidden = $('l-go').hidden = !h; if (h) { radios($('l-maps'), MAPS, save.map, o => { save.map = o.id; store(); demo(); show('lobby'); lobby(); tell(); }); radios($('l-levels'), LEVELS, save.level, o => { save.level = o.id; store(); lobby(); tell(); }); $('l-go').disabled = !S.roster.size && !save.fill; }
  $('l-msg').textContent = h ? S.roster.size ? '' : 'Dă-le prietenilor codul. Poți porni și singur.' : S.ph === 'play' ? 'Se joacă deja o rundă. Intri la următoarea.' : ls.length && !ls.some(l => l[0] === S.net.me) ? 'Se verifică dacă mai e loc…' : `Harta: ${MAPS.find(m => m.id === S.hs?.m)?.name || ''}. Așteptăm gazda să pornească.`; if (h) tell();
}
setInterval(() => { // puls în cameră; aici se observă și cine a dispărut
  if (!S.net) return; const t = performance.now(); if (S.role === 'host') { for (const [k, g] of S.roster) if (t - g.at > 12000) { S.roster.delete(k); lobby(); } if (!(mode === 'play' && S.ph === 'play')) tell(); }
  else { if (document.hidden) { S.last = t; return; } if (mode !== 'play') tell(); if (t - S.last > 15000) lost('Gazda nu mai răspunde.'); else if (t - S.last > 3000 && mode === 'play') toast('Se așteaptă gazda…', ''); }
}, 1000);
addEventListener('pagehide', () => S.net?.leave());
$('friends').onclick = () => { initAudio(); sfx.click(); meet(); }; $('mk').onclick = create; $('jf').onsubmit = e => { e.preventDefault(); document.activeElement?.blur(); enter($('code').value); }; $('m-back').onclick = () => { S.token++; S.stop?.(); S.stop = null; show('menu'); }; $('l-back').onclick = () => { leave(); demo(); }; $('l-go').onclick = hostStart; $('l-fill').onchange = e => { save.fill = e.target.checked; store(); lobby(); };
$('l-copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(S.net.code); ok = true; } catch { } $('l-copy').textContent = ok ? 'Copiat' : 'Ține apăsat pe cod'; setTimeout(() => { $('l-copy').textContent = 'Copiază'; }, 1800); };

function results() {
  if (S.net) return ranking(); $('rank').textContent = ''; $('again').hidden = false; $('again').textContent = 'Încă o dată'; $('home').textContent = 'Meniu'; paused = false;
  const r = game.res, s = game.stats; mode = 'end'; document.exitPointerLock?.(); $('hud').hidden = true; show('end');
  $('e-t').textContent = r.win ? 'Ultimul agent în picioare' : `Locul ${r.place} din 8`;
  $('e-s').textContent = r.win ? 'Nimeni nu te-a deosebit de ceilalți porumbei.' : r.by && r.by !== game.me ? `Te-a găsit agentul ${r.by.name}.` : 'Ți-a explodat propria grenadă în aripi.';
  $('e-k').textContent = s.kills; $('e-w').textContent = s.wrong; $('e-a').textContent = s.shots ? Math.min(100, Math.round((s.kills + s.wrong) / s.shots * 100)) + '%' : '0%';
  const nx = HATS.find(h => h.need > save.total); $('e-h').textContent = r.un.length ? `Pălărie nouă: ${r.un.map(h => h.name).join(', ')}` : nx ? `Încă ${nx.need - save.total === 1 ? 'un rival' : nx.need - save.total + ' rivali'} până la următoarea pălărie: ${nx.name}` : 'Ai toate pălăriile.';
}

function ranking() {
  const s = game.stats, rk = (rank || []).slice(0, 8), mine = game.me.id, row = rk.find(r => r[4] === mine); if (S.role === 'host') { S.ph = 'end'; S.rk = rk; tell(); } bank(); mode = 'end'; paused = false; document.exitPointerLock?.(); $('hud').hidden = true; show('end'); if (game.me.alive) row && row[0] === 1 ? sfx.win() : 0;
  $('e-t').textContent = row && row[0] === 1 ? 'Ultimul agent în picioare' : row ? `Locul ${+row[0] || 8} din ${rk.length}` : 'Runda s-a încheiat'; const w = rk.filter(r => r[0] === 1); $('e-s').textContent = w.length === 1 ? w[0][4] === mine ? 'Nimeni nu te-a deosebit de ceilalți porumbei.' : `A câștigat ${clean(w[0][1])}.` : 'Au câștigat agenții calculatorului.';
  $('e-k').textContent = s.kills; $('e-w').textContent = s.wrong; $('e-a').textContent = s.shots ? Math.min(100, Math.round((s.kills + s.wrong) / s.shots * 100)) + '%' : '0%'; $('rank').textContent = '';
  for (const r of rk) { const li = document.createElement('li'), v = [`${+r[0] || ''}.`, clean(r[1]) + (r[3] ? '' : ' (calculator)'), `${+r[2] || 0} ${+r[2] === 1 ? 'rival' : 'rivali'}`]; for (const t of v) { const x = document.createElement('span'); x.textContent = t; li.append(x); } li.className = r[4] === mine ? 'me' : r[3] ? '' : 'bot'; $('rank').append(li); }
  $('e-h').textContent = game.un?.length ? `Pălărie nouă: ${game.un.map(h => h.name).join(', ')}` : S.role === 'host' ? '' : 'Gazda pornește runda următoare.'; $('again').hidden = S.role !== 'host'; $('again').textContent = 'Încă o rundă'; $('home').textContent = 'În cameră';
}

// ---- afișaj ----
var tT, last = {}, tips = [];
function toast(s, k = '') { const e = $('toast'); e.textContent = s; e.className = 'on ' + k; clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), 2600); }
function feed(by, b, head) { const p = document.createElement('p'); p.textContent = b ? `${by.name} l-a găsit pe ${b.name}` : `${by.name} a greșit ținta`; $('feed').append(p); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => p.remove(), 5000); }
function cue(e) { const c = $('cue'); c.hidden = !e || (e.k === 'bread' && e.t < 9); $('b-coo').classList.toggle('cue', !!e && e.k === 'coo' && !e.ok); $('b-hop').classList.toggle('cue', !!e && e.k === 'lift' && !e.ok); if (!e) return; c.className = e.ok ? 'ok' : ''; c.firstChild.textContent = e.ok ? 'Bravo!' : { coo: 'Toți guguie!', lift: 'Toți zboară!', bread: 'Pâine! La masă!' }[e.k]; }
const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud(dt) {
  const m = game.me, s = Math.max(0, Math.ceil(game.left > 0 || !S.net ? game.left : SUDDEN + game.left)); if (S.role === 'guest' && !game.ready) return; put('n-ag', game.alive.length - (m.alive ? 1 : 0)); put('n-fl', game.flockLeft()); put('clock', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); $('clock').className = game.left < 30 ? 'low' : '';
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
  if (mode !== 'play' || paused) return; e.preventDefault(); const mouse = e.pointerType === 'mouse';
  if (mouse && document.pointerLockElement) { if (e.button === 2) zoom = !zoom; else shoot(); return; }
  if (mouse) { try { canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } }
  try { canvas.setPointerCapture(e.pointerId); } catch { }
  if (!mouse && !sp && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.3) { sp = { id: e.pointerId, x: e.clientX, y: e.clientY }; stick.style.left = e.clientX - 62 + 'px'; stick.style.top = e.clientY - 62 + 'px'; stick.style.bottom = 'auto'; }
  else if (!lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (mode !== 'play' || paused) return; if (document.pointerLockElement) return look(e.movementX * 0.55, e.movementY * 0.55);
  if (sp && e.pointerId === sp.id) { let dx = e.clientX - sp.x, dy = e.clientY - sp.y; const d = Math.hypot(dx, dy), m = Math.min(1, d / 50); if (d > 50) { dx *= 50 / d; dy *= 50 / d; } const u = d || 1; inp.mx = (e.clientX - sp.x) / u * m; inp.my = -(e.clientY - sp.y) / u * m; inp.run = d > 66; stick.className = inp.run ? 'run' : ''; knob.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (lp && e.pointerId === lp.id) { look(e.clientX - lp.x, e.clientY - lp.y); lp.x = e.clientX; lp.y = e.clientY; }
});
const up = e => { if (sp?.id === e.pointerId) { sp = null; inp.mx = inp.my = 0; inp.run = false; stick.style.cssText = ''; stick.className = ''; knob.style.transform = ''; } if (lp?.id === e.pointerId) lp = null; };
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { if (mode === 'play') release(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault()); canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); $('hud').addEventListener('touchstart', e => e.preventDefault(), { passive: false });
let fireAt = 0; function shoot() { inp.fire = true; fireAt = time; } // o apăsare, un glonț
function btn(id, dn, upf) { const b = $(id); b.addEventListener('pointerdown', e => { if (mode !== 'play' || paused || !game.me.alive) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('dn'); dn(); if (id === 'b-fire' && !lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY }; }); const f = () => { b.classList.remove('dn'); upf?.(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f); }
btn('b-fire', shoot); btn('b-peck', () => inp.peck = true, () => inp.peck = false); btn('b-coo', () => inp.coo = true); btn('b-hop', () => inp.hop = inp.hopHeld = true, () => inp.hopHeld = false); btn('b-zoom', () => { zoom = !zoom; sfx.click(); }); btn('b-nade', () => inp.nade = true); $('pause').addEventListener('touchend', e => { e.preventDefault(); pause(true); });
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') pause(!paused); return; } if (mode !== 'play' || paused || e.repeat || /INPUT/.test(e.target?.tagName || '')) return; keys[e.code] = true; if (e.code === 'KeyQ') inp.coo = true; if (e.code === 'Space') { inp.hop = true; e.preventDefault(); } if (e.code === 'KeyF') shoot(); if (e.code === 'KeyZ') zoom = !zoom; if (e.code === 'KeyR') game.reload(); if (e.code === 'KeyG') inp.nade = true; });
addEventListener('keyup', e => { keys[e.code] = false; });
function keyboard() { const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); const o = { ...inp, yaw, pitch: -pitch }; if (x || y) { const l = Math.hypot(x, y); o.mx = x / l; o.my = y / l; o.run = keys.ShiftLeft || keys.ShiftRight; } o.peck = inp.peck || keys.KeyE; o.hopHeld = inp.hopHeld || keys.Space; return o; }

// ---- camera ----
let slow = 1; const T_ = { nodraw: false }; const f = new T.Vector3(), C = { x: 0, y: 0, z: 0 };
function camera(dt) {
  const tall = innerHeight > innerWidth;
  if (mode === 'menu' && game.o.demo) {
    const h = game.me, a = h.yaw + 0.42 + (calm ? 0 : Math.sin(time * 0.3) * 0.1), d = tall ? 3.9 : 3; cam.fov = tall ? 50 : 42; cam.position.set(h.x + Math.sin(a) * d, 0.98, h.z + Math.cos(a) * d); cam.lookAt(h.x, 0.86, h.z);
    const w = innerWidth, H = innerHeight; if (tall) cam.setViewOffset(w, H, 0, H * 0.13, w, H); else cam.setViewOffset(w, H, -Math.min(200, w * 0.24), -H * 0.09, w, H); h.headYaw = Math.sin(time * 0.8) * 0.45; return;
  }
  if (cam.view) cam.clearViewOffset(); if (ghost && mode !== 'menu') { const i = keyboard(), v = dt * (i.run ? 14 : 8), s = Math.sin(yaw), c = Math.cos(yaw); if (!paused && mode === 'play') { ghost.x = clamp(ghost.x + (s * i.my - c * i.mx) * v, -21, 21); ghost.z = clamp(ghost.z + (c * i.my + s * i.mx) * v, -21, 21); } ghost.y += (6.5 - ghost.y) * Math.min(1, dt * 2); cam.fov = tall ? 70 : 56; const p = Math.cos(pitch); cam.position.set(ghost.x, ghost.y, ghost.z); cam.lookAt(ghost.x + s * p, ghost.y - Math.sin(pitch), ghost.z + c * p); slow = 1; return; }
  const m = game.me, sn = zoom && m.sniper > 0, base = tall ? 70 : 56, want = zoom ? (sn ? base * 0.24 : base * 0.42) : base; fov += (want - fov) * Math.min(1, dt * 12); cam.fov = fov; cam.updateProjectionMatrix();
  const cp = Math.cos(pitch); f.set(Math.sin(yaw) * cp, -Math.sin(pitch), Math.cos(yaw) * cp); const rx = -Math.cos(yaw), rz = Math.sin(yaw), px = deadAt ? deadAt.x : m.x, py = (deadAt ? deadAt.y : m.y) + 1.28, pz = deadAt ? deadAt.z : m.z;
  if (deadAt && killer && killer !== m) { const a = Math.atan2(killer.x - px, killer.z - pz); let d = (a - yaw) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; yaw += d * Math.min(1, dt * 5); }
  const side = zoom ? 0.5 : tall ? 0.36 : 0.62, ox = px + rx * side * world.ray(px, py, pz, rx, 0, rz, 1), oz = pz + rz * side * world.ray(px, py, pz, rx, 0, rz, 1), D = zoom ? 1.1 : 3.5, l = Math.hypot(f.x, f.y - 0.1, f.z), bx = -f.x / l, by = (-f.y + 0.1) / l, bz = -f.z / l, d = Math.max(0.25, Math.min(D, world.ray(ox, py, oz, bx, by, bz, D + 0.3) - 0.3));
  shake = Math.max(0, shake - dt * 2.4); const s = calm ? 0 : shake * 0.09, j = () => (Math.random() - 0.5) * s; cam.position.set(ox + bx * d + j(), Math.max(0.16, py + by * d + j()), oz + bz * d + j()); cam.lookAt(cam.position.x + f.x, cam.position.y + f.y, cam.position.z + f.z); m.ghost = d < 0.9;
  Object.assign(C, { x: cam.position.x, y: cam.position.y, z: cam.position.z, dx: f.x, dy: f.y, dz: f.z, yaw, pitch: -pitch, zoom });
  const h = mode === 'play' && game.hitTest(C, { x: f.x, y: f.y, z: f.z }, 40, m, 0.35); slow = h ? 0.55 : 1; // încetinește la orice porumbel, ca să nu trădeze agenții
}

// ---- bucla ----
let slowN = 0, prev = performance.now(), acc = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000, dt = Math.min(0.05, raw); prev = now; if (document.hidden) return;
  if (paused && !S.net) return; time += dt;
  if (mode === 'play') {
    game.update(dt, keyboard()); inp.coo = inp.hop = false; if (inp.fire && (game.over || game.playerFire(C) || time - fireAt > 0.28)) inp.fire = false; if (inp.nade) { if (!game.over) game.throwNade(C); inp.nade = false; }
    setTension(clamp((170 - Math.max(-20, game.left)) / 190 + (game.threats().length ? 0.4 : 0), 0, 1)); hud(dt); if (S.net && (S.sendT += dt) > 0.062) tell(); if (endT > 0) { endT -= dt; if (endT <= 0) results(); }
  } else game.update(dt, { mx: 0, my: 0, yaw, pitch: 0 });
  camera(dt); cam.updateProjectionMatrix();
  const c = mode === 'menu' ? game.me : { x: (ghost || game.me).x + Math.sin(yaw) * 9, z: (ghost || game.me).z + Math.cos(yaw) * 9 }, p = world.light.pos, sx = Math.round(c.x * 12) / 12, sz = Math.round(c.z * 12) / 12; sun.target.position.set(sx, 0, sz); sun.position.set(sx + p[0], p[1], sz + p[2]);
  const me = game.me, hid = me.hidden; if (me.ghost && mode === 'play') me.hidden = true; const cl = mode === 'play' ? game.birds.filter(b => !b.hidden && b !== me && Math.hypot(b.x - cam.position.x, b.y + 0.6 - cam.position.y, b.z - cam.position.z) < 1.25) : []; for (const b of cl) b.hidden = true; for (const b of game.birds) b.gy = b.air ? world.floor(b.x, b.z, b.y) : b.y; flock.update(game.birds); for (const b of cl) b.hidden = false; me.hidden = hid; fx.update(dt, game.birds, cam.position, time, me); clock.value = time; world.update(dt, time); if (T_.nodraw) ; else if (q === 2) post.render(scene, cam); else { R.setRenderTarget(null); R.render(scene, cam); }
  acc += raw; if (++frames === 60) { const fps = frames / acc; slowN = fps < 28 && acc < 20 ? slowN + 1 : 0; if (slowN > 1 && q > 0 && (save.gfx || 'auto') === 'auto' && !window.__noauto) { { slowN = 0; quality(q - 1); } } acc = frames = 0; }
}
if (location.hash === '#test') window.__g = { get game() { return game; }, get C() { return C; }, inp, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, set zoom(v) { zoom = v; }, get mode() { return mode; }, info: R.info, T: T_, S, step(n, dt = 0.05) { for (let i = 0; i < n && mode === 'play'; i++) game.update(dt, keyboard()); } };
(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('400 40px "Paytone One"', 'aț'), document.fonts.load('700 40px "Barlow Semi Condensed"', 'ĂȘ')]), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => { }).then(() => { demo(); requestAnimationFrame(frame); });
