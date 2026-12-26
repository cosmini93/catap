// Camera cu prieteni: gazda ține runda, ceilalți trimit doar ce fac.
import * as net from './net.js';
import { HATS } from './pigeons.js';
import { MAPS } from './maps.js';
import { Game, LEVELS } from './game.js';
import { Mirror } from './mirror.js';
import { GADGETS } from './gadgets.js';
import { save, store, award, earn } from './save.js';
import { $, app, el, show, radios } from './app.js';
import { gearPick, gains, on } from './ui.js';
import { toast } from './hud.js';
import { sfx, initAudio } from './audio.js';

export const S = app.S = { net: null, role: '', roster: new Map(), ph: 'lobby', gid: 0, rk: null, host: null, last: 0, sendT: 0, token: 0, stop: null };
let ctx = null; export const setup = c => { ctx = c; }; // ce primește de la main.js: begin, demo, world, fx, hooks
export const clean = v => String(v ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 12) || 'Porumbel';
export function leave() { S.token++; S.net?.leave(); S.stop?.(); Object.assign(S, { net: null, role: '', ph: 'lobby', rk: null, host: null, stop: null, st: null }); S.roster.clear(); net.advertise(null).catch(() => { }); }
export function meet(msg = '') {
  if (S.net) leave(); if (app.mode !== 'menu') ctx.demo(); show('meet'); $('nick').value = save.nick; $('m-msg').textContent = msg; busy(false); const tk = ++S.token; S.stop?.(); S.stop = null; $('open').textContent = '';
  net.browse(l => { if (tk !== S.token) return; $('open').textContent = ''; for (const o of l.slice(0, 5)) { const b = el('button', '', el('span', '', `Camera: ${o.name || 'fără nume'}`), el('span', '', `${o.n}/8`)); b.onclick = () => enter(o.code); $('open').append(b); } }).then(f => { if (tk !== S.token) f(); else S.stop = f; }).catch(() => { });
}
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
function lost(msg) { if (!S.net) return; leave(); ctx.demo(); meet(msg); }
function fromGuest(p, s) {
  if (!S.token || s?.r !== 'g') return; if (!S.roster.has(p)) { if (S.roster.size >= 7) return; S.roster.set(p, {}); } const g = S.roster.get(p), name = clean(s.n), ch = g.name !== name || g.hat !== s.h; g.name = name; g.hat = HATS.some(h => h.id === s.h) ? s.h : 'fedora'; g.at = performance.now(); if (ch) lobby(); if (S.ph === 'play' && s.g === S.gid && app.mode === 'play') app.game.receive(p, s);
}
export function hostStart() {
  if (S.role !== 'host') return; const pl = [...S.roster].slice(0, 7).map(([key, g]) => ({ key, name: g.name, hat: g.hat })); if (!pl.length && !save.fill && !save.coop) return; S.rk = null; const n = save.coop ? Math.min(9, 5 + pl.length) : 7;
  ctx.begin(save.map, () => new Game(ctx.world(), ctx.fx, { level: save.level, hat: save.hat, name: save.nick, players: pl, fill: save.fill, coop: save.coop, n, help: save.help, gear: save.help ? save.gear : [] }, ctx.hooks), () => {
    S.gid++; S.ph = 'play'; const g = app.game; S.st = { i: Object.fromEntries(g.agents.filter(a => a.key).map(a => [a.key, a.id])), c: g.birds.map(b => b.color).join(''), r: g.birds.map(b => b.ring || 0).join(''), d: g.decoy.id }; if (g.coop) { S.st.o = 1; S.st.nm = Object.fromEntries(g.agents.filter(a => a.kind === 'player').map(a => [a.id, a.name])); } tell();
  });
}
export function toLobby() { if (S.role === 'host') { S.ph = 'lobby'; S.rk = null; tell(); } ctx.demo(); show('lobby'); lobby(); }
export function tell() { // starea trimisă celorlalți
  if (!S.net) return; S.sendT = 0; const g = app.game, play = app.mode === 'play'; if (S.role === 'guest') return S.net.send({ r: 'g', n: save.nick, h: save.hat, g: S.gid, ...(play && g.outgoing && g.ready ? g.outgoing() : {}) });
  const o = { r: 'h', ph: S.ph, g: S.gid, m: save.map, l: save.level, f: save.fill ? 1 : 0, o: save.coop ? 1 : 0, a: save.help ? 1 : 0, k: (S.k = (S.k || 0) + 1) }; if (S.ph === 'lobby') o.ls = roster(); if (S.ph === 'play' && S.st) { o.st = S.st; o.s = g.snapshot(); while (o.s.x.length && JSON.stringify(o).length > 3700) o.s.x.shift(); } if (S.ph === 'end') { o.rk = S.rk; o.w = S.won ? 1 : 0; o.y = S.late ? 1 : 0; } S.net.send(o);
}
const roster = () => [[S.net.me, save.nick], ...[...S.roster].slice(0, 7).map(([k, g]) => [k, g.name])];
function fromHost(s) {
  if (!s || s.r !== 'h') return; S.last = performance.now(); S.hs = s; if (!S.net) return; const ph = s.ph, was = S.ph; S.ph = ph;
  if (ph === 'play') {
    const id = s.st?.i?.[S.net.me]; if (S.gid !== s.g) {
      if (Number.isInteger(id) && typeof s.st.c === 'string' && id >= 0 && id < s.st.c.length) { S.gid = s.g; const t = s.st, coop = !!t.o, help = s.a !== 0; ctx.begin(MAPS.some(m => m.id === s.m) ? s.m : 'parc', () => new Mirror(ctx.world(), ctx.fx, { id, colors: t.c.slice(0, 60), rings: t.r, decoy: t.d, coop, pals: t.nm, level: LEVELS[s.l] ? s.l : 0, hat: save.hat, name: save.nick, help, gear: help ? save.gear : [] }, ctx.hooks)); }
      else if (was !== 'play') lobby();
    }
    if (app.mode === 'play' && S.gid === s.g && app.game.net) app.game.net(s.s);
  } else if (ph === 'end' && was === 'play' && app.mode === 'play') { app.rank = Array.isArray(s.rk) ? s.rk : []; app.game.win = !!s.w; app.game.late = !!s.y; app.game.over = true; app.endT = 0; ranking(); }
  else if (ph === 'lobby') { if (app.mode === 'play' || app.mode === 'end' && was !== 'lobby') { ctx.demo(); show('lobby'); } lobby(); }
}
export function lobby() {
  if (!S.net) return; if (S.role === 'host') net.advertise(S.ph === 'lobby' ? { c: S.net.code, n: save.nick, k: 1 + S.roster.size } : null).catch(() => { }); if ($('lobby').hidden) return; const h = S.role === 'host', ls = h ? roster() : Array.isArray(S.hs?.ls) ? S.hs.ls.slice(0, 8) : [], coop = h ? save.coop : !!S.hs?.o, help = h ? save.help : S.hs?.a !== 0; $('l-code').textContent = S.net.code; $('l-list').textContent = '';
  for (const [k, n] of ls) $('l-list').append(el('li', '', k === S.net.me ? `${clean(n)} (tu)` : clean(n))); const fill = h ? save.fill : !!S.hs?.f; if (ls.length && ls.length < 8) $('l-list').append(el('li', 'free', coop ? `contra ${Math.min(9, 4 + ls.length)} agenți` : fill ? `+ ${8 - ls.length} artificiali` : `${8 - ls.length} locuri libere`));
  $('l-host').hidden = $('l-go').hidden = !h; if (h) {
    const tap = f => o => { sfx.click(); f(o); store(); lobby(); tell(); }; radios($('l-mode'), [{ id: 0, name: 'Fiecare pentru el' }, { id: 1, name: 'Împreună' }], save.coop ? 1 : 0, tap(o => { save.coop = !!o.id; })); radios($('l-help'), [{ id: 1, name: 'Cu ajutoare' }, { id: 0, name: 'Fără ajutoare' }], save.help ? 1 : 0, tap(o => { save.help = !!o.id; })); radios($('l-maps'), MAPS, save.map, tap(o => { save.map = o.id; })); radios($('l-levels'), LEVELS, save.level, tap(o => { save.level = o.id; })); $('l-fl').hidden = save.coop; $('l-go').disabled = !S.roster.size && !save.fill && !save.coop;
  }
  const gk = S.net.code + help; if ($('l-g').dataset.k !== gk) { $('l-g').dataset.k = gk; gearPick($('l-g'), help ? null : 'Fără ajutoare: nimeni nu are dosar, însemnări sau gadgeturi. Vă bazați doar pe ochi.'); }
  $('l-msg').textContent = h ? S.roster.size ? coop ? 'Voi toți contra agenților. Prietenii au un semn verde și nu îi poți răni.' : '' : net.viaClaude() ? 'Prietenii intră pe pagina jocului și scriu codul. Poți porni și singur.' : 'Dă-le prietenilor codul. Poți porni și singur.' : S.ph === 'play' ? 'Se joacă deja o rundă. Intri la următoarea.' : ls.length && !ls.some(l => l[0] === S.net.me) ? 'Se verifică dacă mai e loc…' : `${coop ? 'Împreună contra agenților' : 'Fiecare pentru el'}, ${help ? 'cu' : 'fără'} ajutoare, ${MAPS.find(m => m.id === S.hs?.m)?.name || 'harta aleasă de gazdă'}. Așteptăm gazda să pornească.`; if (h) tell();
}
setInterval(() => { // puls în cameră; aici se observă și cine a dispărut
  if (!S.net) return; const t = performance.now(), play = app.mode === 'play'; if (S.role === 'host') { for (const [k, g] of S.roster) if (t - g.at > 12000) { S.roster.delete(k); lobby(); } if (!(play && S.ph === 'play')) tell(); }
  else { if (document.hidden) { S.last = t; return; } if (!play) tell(); if (t - S.last > 15000) lost('Gazda nu mai răspunde.'); else if (t - S.last > 3000 && play) toast('Se așteaptă gazda…', ''); }
}, 1000);
addEventListener('pagehide', () => S.net?.leave());

export function bank() { // penele se trec o singură dată pe rundă, chiar dacă ieși mai devreme
  const g = app.game; if (g.banked) return; g.banked = true; const s = g.stats; save.s.rounds++; save.s.found += s.kills; save.s.wrong += s.wrong; save.s.heads += s.heads; for (const id in g.usedG || {}) save.used[id] = 1; g.gain = s.kills; g.earned = earn(s.kills); store();
}
export function ranking() { // finalul unei runde cu prietenii
  const g = app.game, s = g.stats, rk = (app.rank || []).slice(0, 10), mine = g.me.id, row = rk.find(r => r[4] === mine), top = rk.filter(r => r[0] === 1), none = !!g.late && !top.some(r => r[2] > 0), first = !!row && row[0] === 1 && !none, tie = first && top.length > 1, win = g.coop ? !!g.win : first; if (S.role === 'host') { S.ph = 'end'; S.rk = rk; S.won = g.win; S.late = g.late; tell(); } bank(); const ids = new Set(rk.map(r => r[4])); g.right = 0; for (const [id, k] of app.dosar?.mark || []) if (k === 1 && ids.has(id)) g.right++; const R = { win, friends: rk.filter(r => r[3]).length > 1 }; if (win && !g.counted) { g.counted = 1; save.wins++; }
  const rings = award(g, R); store(); app.mode = 'end'; app.paused = false; document.exitPointerLock?.(); $('hud').hidden = true; if (win) sfx.win(); $('e-g').hidden = true; $('next').hidden = true; $('e-d').hidden = false;
  const late = g.late ? 'A trecut timpul. ' : ''; $('e-t').textContent = g.coop ? win ? 'Stolul e în siguranță' : 'Agenții au scăpat' : none ? 'Niciun câștigător' : tie ? 'Egalitate pe primul loc' : first ? g.late ? 'Cei mai mulți rivali găsiți' : 'Ultimul agent în picioare' : row ? `Locul ${+row[0] || 8} din ${rk.length}` : 'Runda s-a încheiat';
  $('e-s').textContent = late + (g.coop ? win ? 'I-ați găsit pe toți, împreună.' : `Au mai rămas ${g.foes()} agenți în stol.` : none ? 'Nimeni nu a găsit vreun agent.' : tie || top.length > 1 ? `La egalitate: ${top.map(r => clean(r[1])).join(', ')}.` : first ? g.late ? 'Tu ai găsit cei mai mulți agenți.' : 'Nimeni nu te-a deosebit de ceilalți porumbei.' : top.length ? `A câștigat ${clean(top[0][1])}.` : 'Au câștigat agenții calculatorului.');
  $('e-k').textContent = s.kills; $('e-w').textContent = s.wrong; $('e-a').textContent = s.shots ? Math.min(100, Math.round((s.kills + s.wrong) / s.shots * 100)) + '%' : '0%'; $('rank').textContent = '';
  for (const r of rk) $('rank').append(el('li', r[4] === mine ? 'me' : r[3] ? '' : 'bot', el('span', '', `${+r[0] || ''}.`), el('span', '', clean(r[1]) + (r[3] ? '' : ' (calculator)')), el('span', '', `${+r[2] || 0} ${+r[2] === 1 ? 'rival' : 'rivali'}`)));
  gains({ gain: g.gain, got: g.earned?.got, rank: g.earned?.rank, rings }); if (S.role !== 'host') $('e-u').append(el('p', 'plain', 'Gazda pornește runda următoare.')); $('again').hidden = S.role !== 'host'; $('again').className = 'big'; $('again').textContent = 'Încă o rundă'; $('home').textContent = 'În cameră'; show('end');
}
$('mk').onclick = () => { sfx.click(); create(); }; $('jf').onsubmit = e => { e.preventDefault(); document.activeElement?.blur(); enter($('code').value); }; on('m-back', () => { S.token++; S.stop?.(); S.stop = null; app.on.home(); }); on('l-back', () => { leave(); ctx.demo(); }); on('l-go', hostStart); $('l-fill').onchange = e => { save.fill = e.target.checked; store(); lobby(); };
$('l-copy').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText(S.net.code); ok = true; } catch { } $('l-copy').textContent = ok ? 'Copiat' : 'Ține apăsat pe cod'; setTimeout(() => { $('l-copy').textContent = 'Copiază'; }, 1800); };
