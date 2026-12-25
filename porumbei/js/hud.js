// Afișajul din timpul jocului: scop, suspiciune, mesaje, cartonașul porumbelului din țintă, sfaturile primei misiuni.
import * as T from '../vendor/three.module.min.js';
import { SUDDEN, NEED } from './game.js';
import { PLUMAGE, RINGS } from './look.js';
import { gadget } from './gadgets.js';
import { $, app, el, icon, clamp, touch } from './app.js';
import { sfx, setTension } from './audio.js';

let last = {}, tT, coach = null; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }, flag = (id, k, v) => { const n = id + k; if (last[n] !== v) { last[n] = v; $(id).classList.toggle(k, v); } };
export function toast(s, k = '') { const e = $('toast'); e.textContent = s; e.className = k; e.hidden = false; clearTimeout(tT); tT = setTimeout(() => { e.hidden = true; }, 2800); }
export function feed(by, b) { const p = el('p', '', b ? `${by.name} l-a găsit pe ${b.name}` : `${by.name} a greșit ținta`); $('feed').append(p); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => p.remove(), 5000); }
const CUE = { coo: 'Toți guguie!', lift: 'Toți zboară!', bread: 'Pâine! La masă!', hawk: 'Uliul! Nu mișca!', cat: 'Pisica! Fugi din calea ei!' };
export function cue(e) {
  const c = $('cue'); c.hidden = !e; $('b-coo').classList.toggle('cue', !!e && e.k === 'coo' && !e.ok); $('b-hop').classList.toggle('cue', !!e && e.k === 'lift' && !e.ok); if (!e) return; c.className = e.ok ? 'ok' : ''; c.firstChild.textContent = e.ok ? 'Bravo!' : e.bad ? 'Te-ai mișcat!' : CUE[e.k];
}
export function reset(game, tips) {
  last = {}; $('feed').textContent = ''; clearTimeout(tT); $('toast').hidden = true; cue(null); $('card').hidden = true; $('hud').className = ''; $('info').textContent = ''; $('ghost').textContent = ''; coach = tips || null; if (coach) coach.i = -1; $('tip').hidden = true;
  game.gear.forEach((s, i) => { const b = $('g-' + i); b.querySelector('use').setAttribute('href', '#i-' + s.id); b.setAttribute('aria-label', gadget(s.id).name); }); for (const i of [0, 1]) $('g-' + i).hidden = !game.gear[i]; $('b-fire').hidden = game.G === 'survive';
}

// ce ai de făcut, în colțul din stânga sus
const swatch = (c, r) => { const s = el('i', 'sw', icon('pana'), icon('inel')); s.style.setProperty('--p', PLUMAGE[c].c[2]); s.style.setProperty('--p2', PLUMAGE[c].c[0]); s.style.setProperty('--r', r ? RINGS[r].c : '#0000'); return s; };
function goal(g) {
  const n = g.foes(), W = g.wanted, k = g.G, key = [k, n, g.files.length, g.stats.files, g.flockLeft(), g.vip?.hp, g.boss?.hp, W?.c].join(); if (last.goal === key) return; last.goal = key; const I = $('info'), hearts = (h, ic) => { const s = el('span', 'hh'); for (let i = 0; i < h; i++) s.append(icon(ic || 'heart')); return s; }; I.textContent = '';
  if (k === 'target') I.append(swatch(W.c, W.r), el('span', '', `${PLUMAGE[W.c].name}, ${W.r ? 'inel ' + RINGS[W.r].name : 'fără inel'}`)); else if (k === 'files') I.append(icon('dosar'), el('b', '', `${g.stats.files} din ${g.stats.files + g.files.length}`), el('span', '', 'dosare')); else if (k === 'vip') I.append(icon('crown'), hearts(g.vip.hp), el('span', '', `${n} ${n === 1 ? 'agent' : 'agenți'}`));
  else if (k === 'boss') I.append(el('span', '', 'Cameleonul'), hearts(g.boss.hp)); else if (k === 'survive') I.append(icon('eye'), el('span', '', 'Rezistă până la capăt')); else I.append(el('b', '', n), el('span', '', n === 1 ? 'rival' : 'rivali'), el('b', '', g.flockLeft()), el('span', '', 'în stol'));
}

const v = new T.Vector3(); let shown = null, cx = 0, cy = 0;
function card(cam) { // cartonașul de deasupra porumbelului din țintă
  const b = app.aim?.b, D = app.dosar, c = $('card'), on = !!b && !!D && app.game.me.alive && !app.game.over; if (!on) { if (shown) { shown = null; c.hidden = true; } return; }
  const k = D.card(b), mk = D.mark.get(b.id) || 0, key = [b.id, k.v, k.note, k.match, app.zoom, mk].join(); if (last.card !== key || !shown) { last.card = key; const [t, n, l] = c.children; t.textContent = mk === 1 ? 'Suspect' : mk === 2 ? 'Nevinovat' : k.title; n.textContent = k.match ? 'Se potrivește descrierii' : k.note; l.textContent = k.look; l.hidden = !app.zoom && !D.want && !D.intel.length; c.className = (mk === 1 ? 'hot' : mk === 2 ? 'ok' : k.k) + (k.match ? ' match' : ''); }
  v.set(b.x, b.y + 1.5, b.z).project(cam); const x = (v.x * 0.5 + 0.5) * innerWidth, y = (0.5 - v.y * 0.5) * innerHeight, f = shown === b ? 0.5 : 1; cx += (x - cx) * f; cy += (y - cy) * f; if (!shown) c.hidden = false; const w = c.offsetWidth / 2 + 8, low = innerHeight <= 480, side = low && !$('scope').hidden, top = (low ? 64 : 188) + c.offsetHeight, X = side ? innerWidth / 2 - innerHeight * 0.43 - w : clamp(cx, w, innerWidth - w), Y = side ? innerHeight * 0.42 : clamp(cy, top, innerHeight - 40); c.classList.toggle('side', side); c.style.transform = `translate(${Math.max(w, X).toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%)`; shown = b; // în luneta de pe ecranul culcat stă alături, ca să nu acopere pasărea
}

// sfaturile primei misiuni: fiecare rămâne pe ecran până faci ce scrie
export const COACH = [
  { t: touch ? 'Pune degetul în stânga și mergi încet.' : 'Mergi încet cu W A S D.', f: g => (coach.d = (coach.d || 0) + Math.min(0.2, g.me.speed * 0.016)) > 1.6 },
  { t: touch ? 'Trage cu degetul în dreapta ca să te uiți în jur.' : 'Mișcă mouse-ul ca să te uiți în jur.', f: () => { const a = Math.abs(app.yaw - (coach.y ?? app.yaw)); coach.y = app.yaw; return (coach.a = (coach.a || 0) + a) > 1.8; } },
  { t: touch ? 'Ține apăsat pe Ciugulește. Bara de sus arată cât de dubios pari.' : 'Ține apăsat E ca să ciugulești. Bara de sus arată cât de dubios pari.', f: (g, dt) => g.me.act === 'peck' && (coach.p = (coach.p || 0) + dt) > 1.3 },
  { t: 'Pune ținta pe un porumbel și privește-l. Vezi ce observi despre el.', f: (g, dt) => app.aim?.b && (coach.l = (coach.l || 0) + dt) > 1.6 },
  { t: touch ? 'Atinge un porumbel ca să-l însemnezi: roșu e suspect, verde e nevinovat.' : 'Apasă T ca să însemnezi porumbelul din țintă: roșu e suspect, verde e nevinovat.', f: () => app.dosar.mark.size > 0 || app.dosar.touched },
  { t: 'Când stolul guguie sau zboară, apasă repede butonul care pulsează.', in: g => { g.evT = Math.min(g.evT, 1.5); }, f: g => g.stats.obey > 0 },
  { t: 'Cine face altfel decât stolul e agent. Când ești sigur, trage!', in: g => { g.o.grace = g.t + 14; for (const b of g.agents) if (b.kind === 'bot') b.tellT = Math.min(b.tellT, 1 + Math.random() * 4); }, f: g => g.stats.kills > 0 },
  { t: 'Bravo! Mai e unul. Dacă te țintește cineva, fugi după un copac.', f: (g, dt) => (coach.z = (coach.z || 0) + dt) > 6 },
];
function teach(g, dt) {
  if (!coach || g.over || !g.me.alive) { if (coach) { $('tip').hidden = true; coach = null; } return; } if (coach.hold > 0) { coach.hold -= dt; if (coach.hold <= 0) next(g); return; } if (coach.i < 0) return next(g); if (COACH[coach.i].f(g, dt)) { sfx.note(0.14, 1); $('tip').classList.add('ok'); coach.hold = 0.7; }
}
function next(g) { const s = COACH[++coach.i]; $('tip').classList.remove('ok'); if (!s) { $('tip').hidden = true; coach = null; return; } $('tip').hidden = false; $('tip').firstElementChild.textContent = s.t; $('tip').style.setProperty('--k', (coach.i + 1) / COACH.length); s.in?.(g); }

export function hud(dt, cam) {
  const g = app.game, m = g.me, S = app.S; if (g.o.mirror && !g.ready) return; const s = Math.max(0, Math.ceil(g.left > 0 || !S?.net ? g.left : SUDDEN + g.left)); goal(g); put('clock', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`); flag('clock', 'low', g.left < 30);
  flag('hud', 'cine', !!app.cine); const k = m.susp, st = k > 70 ? 'hot' : k > 32 ? 'mid' : ''; $('sus-b').firstChild.style.transform = `scaleX(${(k / 100).toFixed(3)})`; if (last.st !== st) { last.st = st; $('sus').className = st; $('sus-l').textContent = { hot: 'Demascat', mid: 'Dubios', '': 'Ascuns' }[st]; if (st === 'hot') sfx.heart(0.4); } put('sus-w', m.why || '');
  put('ammo', m.sniper > 0 ? `${m.sniper}` : m.rel > 0 ? '…' : `${m.ammo}/${g.mag}`); if (last.hp !== m.hp) { last.hp = m.hp; $('hp').replaceChildren(...Array.from({ length: Math.max(0, m.hp) }, () => icon('heart'))); } $('b-nade').hidden = !m.nade; flag('b-zoom', 'act', app.zoom); $('scope').hidden = !(app.zoom && app.fov < 30);
  g.gear.forEach((s, i) => { put2(i, s.n); flag('g-' + i, 'off', s.n <= 0 || s.cd > 0); }); if (g.ev && !$('cue').hidden) $('cue').lastChild.style.transform = `scaleX(${clamp(g.ev.t / (NEED[g.ev.k] || 4), 0, 1)})`;
  const th = m.alive && g.threats()[0], vp = !th && g.killers()[0], a = th || vp; $('threat').style.display = a ? 'block' : 'none'; if (a) { flag('threat', 'vip', !!vp); const an = Math.atan2(a.x - m.x, a.z - m.z); $('threat').style.transform = `rotate(${app.yaw - an}rad) scale(${1 + Math.sin(app.time * 14) * 0.07})`; } if (th && last.th !== th.id) { last.th = th.id; toast('Te țintește cineva! Fugi!', 'bad'); } if (!th) last.th = null;
  if (th && (last.hb = (last.hb || 0) - dt) <= 0) { last.hb = 0.62; sfx.heart(0.35); } app.hurtA = Math.max(0, app.hurtA - dt * 1.6); $('hurt').style.opacity = app.hurtA; setTension(clamp(1 - Math.max(0, g.left) / (g.time || 170) * 0.9 + (th ? 0.4 : 0), 0, 1)); card(cam); teach(g, dt);
}
const put2 = (i, n) => { const k = 'gn' + i; if (last[k] !== n) { last[k] = n; $('g-' + i).lastElementChild.textContent = n; } };
