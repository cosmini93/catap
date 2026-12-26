// Ecranele: meniu, clasorul cu misiuni, dosarul misiunii, joc liber, pălării, dosarul meu, final.
import { HATS } from './pigeons.js';
import { MAPS } from './maps.js';
import { LEVELS } from './game.js';
import { GADGETS, gadget } from './gadgets.js';
import { save, store, own, rank, pene, nextUnlock, RINGS_WON } from './save.js';
import * as M from './missions.js';
import { cloud } from './cloud.js';
import { $, app, el, icon, show, radios } from './app.js';
import { sfx, initAudio } from './audio.js';

const press = f => e => { initAudio(); sfx.click(); f(e); };
export const on = (id, f) => { $(id).onclick = press(f); };
const pick = f => o => { initAudio(); sfx.click(); f(o); }; // pentru grupurile de butoane

// ---- timbrul: poza unui loc, numele misiunii, stelele și ștampila ----
function stamp(o) {
  const b = el('button', 'stamp'), ph = el('span', 'ph'), im = new Image(); im.src = o.img; im.alt = ''; im.decoding = 'async'; ph.append(im); b.append(ph, el('b', '', o.name));
  if (o.n !== undefined) { const s = el('span', 'st'); for (let i = 0; i < 3; i++) { const k = icon('star'); if (i < o.n) k.classList.add('on'); s.append(k); } b.append(s); } if (o.lock) { b.classList.add('lock'); ph.append(icon('lock')); b.setAttribute('aria-disabled', 'true'); } if (o.n > 0) { const p = icon('stamp'); p.classList.add('pm'); b.append(p); } return b;
}
// ---- alegerea celor două gadgeturi ----
export function gearPick(box, off, chg) {
  box.textContent = ''; box.hidden = false; if (off) { box.hidden = off !== true && !off.length; if (typeof off === 'string') box.append(el('p', 'hint', off)); return; }
  const row = el('div', 'gads'), info = el('p', 'hint'), say = g => { info.textContent = own(g) ? `${g.name}, ${g.n === 1 ? 'o dată' : `de ${g.n} ori`}. ${g.d}` : `${g.name} se deblochează la ${pene(g.need)}. ${g.d}`; };
  for (const g of GADGETS) { const b = el('button', '', icon(own(g) ? g.id : 'lock')); b.setAttribute('aria-label', g.name); b.setAttribute('aria-pressed', save.gear.includes(g.id)); if (!own(g)) b.setAttribute('aria-disabled', 'true'); b.onclick = press(() => { if (own(g)) { const i = save.gear.indexOf(g.id); if (i >= 0) save.gear.splice(i, 1); else { save.gear.push(g.id); while (save.gear.length > 2) save.gear.shift(); } store(); chg?.(); [...row.children].forEach((c, k) => c.setAttribute('aria-pressed', save.gear.includes(GADGETS[k].id))); } say(g); }); row.append(b); }
  const p = save.gear.map(gadget); info.textContent = p.length ? `Iei cu tine: ${p.map(g => g.name.toLowerCase()).join(' și ')}.` : 'Poți lua cu tine două gadgeturi.'; box.append(row, info);
}
const goals = (ul, m, got = 0) => { ul.textContent = ''; m.stars.forEach((s, i) => { const li = el('li', got >> i & 1 ? 'on' : '', icon('star'), el('span', '', s.t)); ul.append(li); }); };

export function drawRank(p) { // rangul, penele și ce urmează
  const u = nextUnlock(); $(p + '-r').textContent = rank(); $(p + '-p').textContent = save.total; $(p + '-n').textContent = u ? `Încă ${pene(u.left)} până la ${u.o.name}` : 'Ai deblocat tot.'; $(p === 'm' ? 'm-rank' : 'mine').querySelector('.bar i').style.transform = `scaleX(${u ? u.k : 1})`;
}
export function drawMenu() {
  drawRank('m'); const n = M.nextMission(), d = M.daily(), first = !Object.keys(save.st).length; $('m-c').textContent = first ? 'Începe campania' : 'Campanie'; $('m-cs').textContent = n ? `${first ? 'Prima misiune' : 'Urmează'}: ${n.name}` : `${M.total()} din 54 de stele`;
  $('m-d').textContent = M.dayDone() ? 'făcută azi' : M.placeName(d.map); $('m-f').textContent = 'alegi tu'; $('go-day').classList.toggle('done', M.dayDone());
}
export function openCamp(at) {
  const A = $('album'); A.textContent = ''; $('c-n').textContent = `${M.total()} din 54`; const nx = M.nextMission(); let to = null;
  for (const m of MAPS) { const s = el('section', '', el('h3', '', m.name), el('p', '', M.PLACES[m.id])), r = el('div', 'strip'); for (const q of M.MISSIONS.filter(q => q.map === m.id)) { const ok = M.open(q), t = stamp({ img: q.img, name: q.name, n: M.count(q), lock: !ok }); if (q === nx) { t.classList.add('next'); t.append(el('i', 'flag', 'Urmează')); } if (q === (at || nx)) to = s; t.onclick = press(() => ok ? openBrief(q) : lockMsg(t)); r.append(t); } s.append(r); A.append(s); }
  show('camp'); if (to && to !== A.firstChild) $('camp').scrollTop = to.offsetTop - 70;
}
function lockMsg(t) { t.classList.remove('no'); void t.offsetWidth; t.classList.add('no'); }
let briefed = null, backTo = null;
export function openBrief(m, back) {
  briefed = m; backTo = back || (() => m.id === 'zi' ? app.on.home() : openCamp(m)); const im = new Image(); im.src = m.img; im.alt = ''; $('br-img').replaceChildren(el('span', 'ph', im)); $('br-t').textContent = m.name; $('br-p').textContent = m.id === 'zi' ? `${M.placeName(m.map)}, ${m.mod}` : `${M.placeName(m.map)}, ${LEVELS[m.o.level].name.toLowerCase()}`;
  $('br-d').textContent = m.text; goals($('br-s'), m, m.id === 'zi' ? 0 : save.st[m.id] || 0); if (m.id === 'zi') $('br-s').append(el('li', 'gift', icon('pana'), el('span', '', M.dayDone() ? 'Premiul de azi e luat. Poți juca din nou de plăcere.' : save.day.run > 0 ? `Cinci pene. Ai ${save.day.run === 1 ? 'o zi' : save.day.run + ' zile'} la rând.` : 'Cinci pene, o dată pe zi')));
  gearPick($('br-g'), m.o.coach ? 'Prima misiune se joacă fără gadgeturi.' : m.o.gear === false ? 'Azi se joacă fără gadgeturi.' : null); show('brief');
}
on('br-go', () => app.on.mission(briefed)); on('br-x', () => backTo());

export function openFree() {
  const r = $('f-maps'); r.textContent = ''; for (const m of MAPS) { const t = stamp({ img: `img/${m.id}-1.webp`, name: m.name }); t.setAttribute('role', 'radio'); t.setAttribute('aria-checked', m.id === save.map); t.onclick = press(() => { save.map = m.id; store(); for (const c of r.children) c.setAttribute('aria-checked', c === t); }); r.append(t); }
  const L = () => radios($('f-levels'), LEVELS, save.level, pick(o => { save.level = o.id; store(); L(); })), N = () => radios($('f-n'), [3, 5, 7, 9].map(n => ({ id: n, name: n })), save.n, pick(o => { save.n = o.id; store(); N(); })); L(); N(); gearPick($('f-g')); show('free');
}
export function openHats() {
  const L = $('h-list'), say = h => { $('h-m').textContent = own(h) ? h.xmas && h.need > save.total ? 'Cadou de Crăciun. Se poartă până pe 7 ianuarie.' : h.name : `${h.name} se deblochează la ${pene(h.need)}.`; }; L.textContent = ''; $('h-p').textContent = save.total;
  for (const h of HATS) { const b = el('button', ''), im = new Image(); im.src = `img/h-${h.id}.webp`; im.alt = h.name; b.append(im); if (!own(h)) { b.setAttribute('aria-disabled', 'true'); b.append(icon('lock')); } b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', h.id === save.hat); b.onclick = press(() => { say(h); app.game.me.hat = h.id; app.game.me.hatOn = 0; if (!own(h)) return; save.hat = h.id; store(); for (const c of L.children) c.setAttribute('aria-checked', c === b); }); L.append(b); } say(HATS.find(h => h.id === save.hat)); show('hats');
}
export function openMine() {
  drawRank('d'); $('d-c').textContent = cloud.ok ? 'Progresul e salvat în contul tău Claude, așa că îl găsești și pe alt telefon.' : 'Progresul e salvat în browserul acesta.'; const s = save.s, D = $('d-s'); D.textContent = ''; for (const [k, v] of [['Rivali găsiți', s.found], ['Runde câștigate', save.wins], ['Stele', M.total()], ['Lovituri în cap', s.heads], ['Dosare strânse', s.files], ['Nevinovați loviți', s.wrong]]) D.append(el('div', '', el('dt', '', k), el('dd', '', v)));
  const R = $('d-i'); R.textContent = ''; for (const b of RINGS_WON) { const li = el('li', save.rings[b.id] ? 'on' : '', icon('inel'), el('p', '', el('b', '', b.name), b.d)); li.style.setProperty('--r', b.c); R.append(li); } show('mine');
}
for (const b of document.querySelectorAll('.back')) b.onclick = press(() => app.on.home());

// ---- finalul unei misiuni sau al unui joc liber ----
const WHY = { timp: 'A trecut timpul și agenții rămași au scăpat.', vip: 'Protejatul a fost scos din joc.', vipme: 'Ai lovit chiar porumbelul pe care îl apărai.' };
const TIP = { all: 'Privește-i pe cei din jur câteva secunde înainte să tragi.', target: 'Caută penele și inelul scrise sus, apoi așteaptă o greșeală.', files: 'Mergi încet de la un dosar la altul și oprește-te lângă stol.', vip: 'Stai aproape de protejat. Agenții se opresc și îl privesc înainte să tragă.', survive: 'Fă exact ce face stolul și oprește-te des să ciugulești.', boss: 'După fiecare glonț, caută-l printre porumbeii care reacționează târziu.' };
export function results(R) { // R: {win, why, by, place, m, bits, was, gain, got, rank, rings}
  const g = app.game, s = g.stats, m = R.m; $('rank').textContent = ''; $('e-d').hidden = false; $('e-t').textContent = m ? R.win ? 'Misiune îndeplinită' : 'Misiune ratată' : R.win ? R.why === 'puncte' ? 'Cei mai mulți rivali găsiți' : 'Ultimul agent în picioare' : `Locul ${R.place || 1} din ${g.agents.length}`;
  $('e-s').textContent = R.win ? m ? `${m.name}, ${M.placeName(m.map)}. Timp: ${Math.floor(g.t / 60)}:${String(Math.floor(g.t % 60)).padStart(2, '0')}.` : R.why === 'puncte' ? 'A trecut timpul, iar tu ai găsit cei mai mulți agenți.' : 'Nimeni nu te-a deosebit de ceilalți porumbei.' : `${WHY[R.why] || (R.by && R.by !== g.me ? `Te-a găsit agentul ${R.by.name}.` : 'Ți-a explodat propria grenadă în aripi.')} ${TIP[g.G]}`;
  $('e-g').textContent = ''; if (m) goals($('e-g'), m, 0); $('e-g').hidden = !m; if (m && R.win) m.stars.forEach((_, i) => { if (R.bits >> i & 1) setTimeout(() => { if (app.screen !== 'end') return; $('e-g').children[i]?.classList.add('on', 'pop'); sfx.star(1, i); }, 380 + i * 420); });
  $('e-k').textContent = s.kills; $('e-w').textContent = s.wrong; $('e-a').textContent = s.shots ? Math.min(100, Math.round((s.kills + s.wrong) / s.shots * 100)) + '%' : '0%'; if (g.G === 'survive') $('e-d').hidden = true;
  gains(R); const nx = R.win && m && m.id !== 'zi' ? M.after(m) : null; $('next').hidden = !nx; $('next').onclick = press(() => openBrief(nx)); $('again').hidden = false; $('again').className = nx ? 'alt' : 'big'; $('again').textContent = 'Încă o dată'; $('home').textContent = m && m.id !== 'zi' ? 'Campanie' : 'Meniu'; show('end');
}
export function gains(R) { // pene, deblocări, inele, rang nou
  const U = $('e-u'); U.textContent = ''; const row = (ic, t, c) => { const p = el('p', '', ic, el('span', '', t)); if (c) p.style.setProperty('--r', c); U.append(p); }; if (R.gain) row(icon('pana'), `Ai primit ${pene(R.gain)}.`); if (R.rank) row(icon('star'), `Rang nou: ${R.rank}`);
  for (const o of R.got || []) { const hat = HATS.includes(o); let ic = icon(o.id); if (hat) { ic = new Image(); ic.src = `img/h-${o.id}.webp`; ic.alt = ''; } row(ic, `${hat ? 'Pălărie nouă' : 'Gadget nou'}: ${o.name}`); } for (const b of R.rings || []) row(icon('inel'), `Inel câștigat: ${b.name}`, b.c);
  const u = nextUnlock(); if (!R.got?.length && u) row(icon(HATS.includes(u.o) ? 'lock' : u.o.id), `Încă ${pene(u.left)} până la ${u.o.name}`);
}
export const goalList = goals;
