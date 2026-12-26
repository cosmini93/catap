// Playable demo of the Egg-o-Matic: choose an egg, spin the clock, hatch, walk with the pigeon.
import * as T from './vendor/three.module.min.js';
import { buildPlaza, daylight } from './js/plaza.js';
import { EGGS, PET, SEEDS, RARITY, detail, pose } from './js/buddies.js';
import { odds, left, RARE, STANDS } from './js/clock.js';
import { sound } from './js/sound.js';

const $ = s => document.querySelector(s), PI = Math.PI, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), body = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROUND = 32, CHOOSE = 10, MAXSPIN = 3; // Feathers an average round brings; spins after which you pick the pigeon yourself; free spins you can keep

// ---- what you own ----
const fresh = () => ({ f: 600, s: 2, own: [], follow: [], wait: {}, n: {}, gift: 1, mode: 'see', snd: 1 }); let st = fresh();
try { st = { ...st, ...JSON.parse(localStorage.getItem('guguEggs') || '{}') }; } catch { /* private window: play without saving */ }
st.own = st.own.filter(i => PET[i]); st.follow = st.follow.filter(i => st.own.includes(i)); const save = () => { try { localStorage.setItem('guguEggs', JSON.stringify(st)); } catch { /* same */ } };
const ranks = e => e.pets.map((p, i) => st.own.includes(p.id) ? i : -1).filter(i => i >= 0), price = e => e.id === 'classic' && st.gift ? 0 : e.price;

// ---- scene ----
const R = new T.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
const S = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.3, 420); detail(0.7);
const P = await buildPlaza(S, { env: daylight(R), lite: true }), { clock, crowd, me, sun } = P; clock.calm = calm; let ratio = Math.min(devicePixelRatio || 1, 2), W = 1, H = 1;
const size = () => { W = innerWidth; H = innerHeight; R.setPixelRatio(ratio); R.setSize(W, H, false); }; addEventListener('resize', size); size();

let egg = EGGS[0], mode = 'eggs', card = null, t = 0;

// ---- shop panel ----
const icon = n => `<svg aria-hidden="true"><use href="#${n}"/></svg>`, src = (k, i) => `./img/${k}/${i}.webp`, pct = v => (Number.isInteger(v) ? v : v.toFixed(1)) + '%';
$('#carton').innerHTML = EGGS.map(e => `<button class="egg${e.kind === 'robux' ? ' r' : ''}" role="tab" data-e="${e.id}" aria-label="${e.name}, ${e.price} ${e.kind === 'robux' ? 'Robux' : 'Feathers'}"><img src="${src('eggs', e.id)}" alt="" draggable="false"><span></span></button>`).join('');
const toast = s => { const k = $('#toast'); k.textContent = s; k.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => k.classList.remove('show'), 2600); };
const bump = i => { const p = $(i).parentElement; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump'); };
const button = (el, text, fn, off) => { el.hidden = !text; el.textContent = text || ''; el.disabled = !!off; el.onclick = fn ? () => { sound.start(); fn(); } : null; };
function paint() {
  $('#nF').textContent = st.f.toLocaleString('en-US'); $('#nS').textContent = st.s; $('#nS').nextElementSibling.textContent = st.s === 1 ? 'spin' : 'spins'; $('#nA').textContent = `${st.own.length}/30`; $('#uS').setAttribute('href', st.snd ? '#on' : '#off');
  for (const b of document.querySelectorAll('.egg')) { const e = EGGS.find(q => q.id === b.dataset.e), c = price(e); b.setAttribute('aria-selected', e === egg); b.querySelector('span').innerHTML = e.kind === 'robux' ? `${e.price} Robux` : c ? c + icon('feather') : 'Free'; b.querySelector('em')?.remove(); if (ranks(e).length === 5) b.insertAdjacentHTML('beforeend', '<em>✓</em>'); }
  const own = ranks(egg), o = odds(own), rob = egg.kind === 'robux', see = rob && st.mode === 'see', w = st.wait[egg.id], n = st.n[egg.id] || 0, pick = see && n >= CHOOSE && own.length < 5;
  $('#eName').textContent = egg.name; $('#eFound').textContent = own.length ? `${own.length} of 5 found` : `${SEEDS.reduce((a, b) => a + b)} seeds on the wheel`; $('#odds').className = pick ? 'pick' : '';
  $('#odds').innerHTML = egg.pets.map((p, i) => `<li style="--c:${RARE[i]}" class="${own.includes(i) ? 'own' : p.id === w && pick ? 'now' : ''}" data-p="${i}" title="${p.name}, ${RARITY[i]}"><img src="${src('pets', p.id)}" alt="${p.name}" draggable="false"><b>${own.includes(i) ? 'Yours' : pct(o[i])}</b></li>`).join('');
  $('#shop').hidden = !!card; $('#card').hidden = !card; if (card) return; const go = $('#go'), more = $('#more'); let note = '';
  const round = () => { st.f += ROUND; st.s = Math.min(MAXSPIN, st.s + 1); save(); paint(); bump('#nF'); bump('#nS'); sound.feathers(); toast(`Round finished: +${ROUND} Feathers, +1 free spin`); };
  if (own.length === 5) { button(go, 'Walk the whole gang', () => { st.follow = egg.pets.map(p => p.id); save(); walk(); }); button(more); note = 'You found all five. They follow you in a row.'; }
  else if (!rob) { const c = price(egg), ok = st.f >= c; button(go, !c ? 'Spin: your first egg is free' : ok ? `Spin for ${c} Feathers` : `You need ${c - st.f} more Feathers`, spin, !ok); button(more, 'Play a round (demo)', round); }
  else if (!see) { button(go, `Spin for ${egg.price} Robux`, spin); button(more); note = 'You pay before you know which pigeon comes out.'; }
  else if (w) { button(go, `Hatch ${PET[w].name} for ${egg.price} Robux`, hatch); if (st.s) button(more, `Spin again (${st.s} free)`, spin); else button(more, 'Play a round for a free spin (demo)', round); note = pick ? `${CHOOSE} spins done: tap any pigeon above to swap.` : `It waits in the nest until you spin this egg again. ${n} of ${CHOOSE} spins, then you choose.`; }
  else { button(go, st.s ? 'Free spin' : 'Finish a round to get a free spin', spin, !st.s); button(more, st.s < MAXSPIN ? 'Play a round (demo)' : '', round); note = `See the pigeon first. Hatch it for ${egg.price} Robux only if you want it.`; }
  $('#note').textContent = note;
}
$('#carton').onclick = ev => { const b = ev.target.closest('.egg'); if (!b || clock.busy) return; sound.start(); sound.tap(); choose(EGGS.find(e => e.id === b.dataset.e)); };
$('#odds').onclick = ev => { const l = ev.target.closest('li'); if (!l || !$('#odds').classList.contains('pick') || l.classList.contains('own')) return; const id = egg.pets[+l.dataset.p].id; st.wait[egg.id] = id; save(); sound.start(); sound.clear(); choose(egg); };
function choose(e) { egg = e; card = null; clock.view = 'idle'; clock.setEgg(e, ranks(e), st.wait[e.id]); if (st.wait[e.id]) clock.view = 'pet'; paint(); }

// The server would do this part: pay, pick one seed at random, save, and only then let the wheel turn.
function spin() {
  if (clock.busy) return; const own = ranks(egg), o = odds(own), n = left(own).reduce((a, b) => a + b, 0), rob = egg.kind === 'robux', see = rob && st.mode === 'see', c = rob ? 0 : price(egg); if (!n || see && !st.s || c > st.f) return sound.no();
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] % n, id = egg.pets[clock.seedPig[seed]].id;
  if (see) { st.s--; st.n[egg.id] = (st.n[egg.id] || 0) + 1; st.wait[egg.id] = id; } else { st.f -= c; if (egg.id === 'classic') st.gift = 0; st.own.push(id); if (rob) toast('Demo: no Robux spent'); } save(); paint(); busy(1);
  clock.spin(seed, { see, laid: (id, r) => { busy(0); card = { id, r, o: o[r], asleep: 1 }; showCard(); }, hatched: (id, r) => { busy(0); card = { id, r, o: o[r] }; showCard(); } });
}
function hatch() { const id = st.wait[egg.id], r = PET[id].rank; if (clock.busy || !id) return; delete st.wait[egg.id]; st.n[egg.id] = 0; st.own.push(id); save(); toast('Demo: no Robux spent'); busy(1); clock.hatch(id, r, () => { busy(0); card = { id, r }; showCard(); }); }
const busy = v => body.classList.toggle('busy', !!v);
function showCard() {
  const { id, r, asleep } = card, p = PET[id], k = $('#cRare'); k.textContent = `${RARITY[r]}${card.o ? `, ${pct(card.o)} chance` : ''}`; k.style.setProperty('--c', RARE[r]); $('#cName').textContent = p.name; $('#cText').textContent = asleep ? `Asleep inside the egg. ${p.trick}` : p.trick;
  if (asleep) { button($('#cYes'), `Hatch for ${egg.price} Robux`, () => { card = null; hatch(); }); button($('#cNo'), 'Leave it in the nest', () => { card = null; paint(); }); }
  else { const all = ranks(egg).length === 5; button($('#cYes'), all ? 'Walk the whole gang' : 'Take it for a walk', () => { st.follow = all ? egg.pets.map(p => p.id) : [id]; save(); walk(); }); button($('#cNo'), 'Back to the eggs', () => choose(egg)); } paint();
}

// ---- album and options ----
const album = $('#album'), opts = $('#opts');
function sets() { $('#sets').innerHTML = EGGS.map(e => { const all = ranks(e).length === 5; return `<div class="set"><img src="${src('eggs', e.id)}" alt="${e.name}">${e.pets.map((p, i) => { const h = st.own.includes(p.id); return `<button class="pet" style="--c:${RARE[i]}" data-p="${p.id}" ${h ? '' : 'disabled'} aria-pressed="${st.follow.includes(p.id)}"><img src="${src('pets', p.id)}" alt="" loading="lazy">${p.name}</button>`; }).join('')}${all ? `<button class="alt gang" data-g="${e.id}">Take the whole ${e.name.replace(' Egg', '')} gang</button>` : ''}</div>`; }).join(''); $('#aWalk').disabled = !st.follow.length; $('#aWalk').textContent = st.follow.length ? 'Walk in the plaza' : 'Hatch an egg first'; }
$('#sets').onclick = ev => { const p = ev.target.closest('.pet'), g = ev.target.closest('.gang'); if (p) st.follow = st.follow.length === 1 && st.follow[0] === p.dataset.p ? [] : [p.dataset.p]; else if (g) st.follow = EGGS.find(e => e.id === g.dataset.g).pets.map(q => q.id); else return; sound.start(); sound.tap(); save(); sets(); };
$('#bAlbum').onclick = () => { if (clock.busy) return; sets(); album.showModal(); }; $('#aWalk').onclick = () => { album.close(); sound.start(); walk(); }; for (const d of [album, opts]) d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('[data-close]')) d.close(); }); album.addEventListener('close', () => mode === 'walk' && pets());
$('#bSound').onclick = () => { st.snd = st.snd ? 0 : 1; save(); sound.start(); sound.set(!!st.snd); if (st.snd) sound.tap(); paint(); }; sound.set(!!st.snd);
$('#bOpt').onclick = () => { if (clock.busy) return; for (const r of opts.querySelectorAll('input')) r.checked = r.value === st.mode; opts.showModal(); }; opts.onchange = ev => { st.mode = ev.target.value; save(); choose(egg); };
$('#oPlus').onclick = () => { st.f += 1000; st.s = 3; save(); paint(); opts.close(); bump('#nF'); bump('#nS'); }; $('#oZero').onclick = () => { const { mode: m, snd } = st; st = { ...fresh(), mode: m, snd }; save(); opts.close(); choose(EGGS[0]); };

// ---- walking ----
if (matchMedia('(pointer: fine)').matches) $('#hint').textContent = 'Walk with WASD or the arrows, drag to look around';
const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, look = { id: null, x: 0 }, keys = {}; let yaw = 0, moved = 0;
const scene = w => { me.hide = !w; if (!w) me.x = 40; clock.sign.visible = !!w; P.people.visible = !!w; }; // while you look at the clock, the crowd behind you is not drawn
const pets = () => { crowd.drop(me); st.follow.forEach(id => crowd.give(me, id)); };
function walk() { mode = 'walk'; card = null; body.classList.add('walking'); $('#walk').hidden = false; $('#hint').style.opacity = 1; moved = 0; const a = 2.72; Object.assign(me, { x: 3.4, z: 9.2, yaw: a, sp: 0, trail: [] }); scene(1); for (let i = 0; i < 60; i++) me.trail.push([3.4 - Math.sin(a + i * 0.012) * i * 0.13, 9.2 - Math.cos(a + i * 0.012) * i * 0.13]); yaw = a; far = 1; pets(); eyeAt(cam.position); aim.set(me.x, 1.4, me.z); clock.stop(); clock.clearPet(); clock.view = 'idle'; paint(); }
$('#bBack').onclick = () => { mode = 'eggs'; body.classList.remove('walking'); $('#walk').hidden = true; crowd.drop(me); scene(0); choose(egg); }; $('#bCoo').onclick = () => { sound.start(); me.pets.forEach((q, i) => { sound.coo(i * 0.13, 1.2 - i * 0.07); q.idle = 0.62 - 1e-3; q.cheer = 1.1; }); me.jump = 0.5; };
const cv = R.domElement; cv.onpointerdown = e => { sound.start(); if (mode === 'eggs') { if (clock.busy) clock.rate = 2.6; return; } cv.setPointerCapture(e.pointerId); if (stick.id === null && (e.pointerType !== 'mouse' && e.clientX < W * 0.62)) { Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); const s = $('#stick'); s.style.cssText = `left:${e.clientX - 58}px;top:${e.clientY - 58}px;opacity:1`; } else if (look.id === null) Object.assign(look, { id: e.pointerId, x: e.clientX }); };
cv.onpointermove = e => { if (e.pointerId === stick.id) { let x = (e.clientX - stick.x) / 46, y = (e.clientY - stick.y) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.dx = x; stick.dy = y; $('#stick i').style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (e.pointerId === look.id) { yaw -= (e.clientX - look.x) * 0.006; look.x = e.clientX; } };
cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('#stick').style.opacity = 0; $('#stick i').style.transform = ''; } if (e.pointerId === look.id) look.id = null; }; addEventListener('keydown', e => { keys[e.code] = 1; }); addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
const SOLID = [[0, 0, 4.9], [0, 18.4, 5.1], ...[0.8, 2.35, 3.93, 5.5].map(a => [Math.sin(a) * 6.6, Math.cos(a) * 6.6, 1.15]), ...STANDS.flatMap(([x, z]) => [[x, 18.4 - z, 1.4], [-x, 18.4 - z, 1.4]]), [12.7, 12.1, 2.6], [-12.4, 12.3, 1.8]], GATES = [[-0.62, 17.5, 'Solo'], [-0.22, 17.5, 'Duo'], [0.22, 17.5, 'Squad'], [0.66, 18, 'Big Flock']].map(([a, r, n]) => [Math.sin(a) * (r - 3.1), -Math.cos(a) * (r - 3.1), n]); let gate = '';
function stroll(dt) {
  let x = stick.dx + (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = stick.dy + (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); const l = Math.min(1, Math.hypot(x, y)); if (l > 0.12) { const a = Math.atan2(-x, -y) + yaw; me.yaw += Math.atan2(Math.sin(a - me.yaw), Math.cos(a - me.yaw)) * Math.min(1, dt * 10); me.sp += (5.2 * l - me.sp) * Math.min(1, dt * 8); me.x += Math.sin(me.yaw) * me.sp * dt; me.z += Math.cos(me.yaw) * me.sp * dt; moved += dt; if (moved > 1.2) $('#hint').style.opacity = 0; if (look.id === null) yaw += Math.atan2(Math.sin(me.yaw - yaw), Math.cos(me.yaw - yaw)) * Math.min(1, dt * 0.9 * (1 - Math.abs(Math.cos((me.yaw - yaw) / 2)) < 0.9 ? 1 : 0)); } else me.sp += -me.sp * Math.min(1, dt * 12);
  const r = Math.hypot(me.x, me.z); if (r > 16.2) { me.x *= 16.2 / r; me.z *= 16.2 / r; } for (const [a, b, q] of SOLID) { const dx = me.x - a, dz = me.z - b, d = Math.hypot(dx, dz); if (d < q) { me.x = a + dx / (d || 1) * q; me.z = b + dz / (d || 1) * q; } } if (me.jump > 0) { me.jump -= dt; me.y = Math.sin(cl(1 - me.jump / 0.5) * PI) * 0.8; } else me.y = 0;
  const g = GATES.find(([a, b]) => Math.hypot(me.x - a, me.z - b) < 1.7)?.[2] || ''; if (g && g !== gate) toast(`${g}: in the game, a round starts here`); gate = g;
}

// ---- camera and loop ----
let far = 1; const eyeAt = v => { const d = (W > H ? 7.2 : 8.4) + Math.max(0, me.pets.length - 1) * 0.4; let f = 1; for (; f > 0.3; f -= 0.05) { const x = me.x - Math.sin(yaw) * d * f, z = me.z - Math.cos(yaw) * d * f; if (Math.hypot(x, z) < 17.4 && Math.hypot(x, z - 18.4) > 4.2 && Math.hypot(x, z) > 2.6) break; } far = f; return v.set(me.x - Math.sin(yaw) * d * f, 4.3 + (1 - f) * 5.4, me.z - Math.cos(yaw) * d * f); }; // the camera never backs into a wall
const VIEW = { idle: [5.85, 10.9, 7, 1], spin: [7.1, 7.2, 5.4, 1], all: [6.1, 11.8, 7.2, 1], egg: [2.6, 4.9, 4, 2.7], pet: [2.3, 3.4, 2.9, 2.75] }, C = [...VIEW.idle], eye = new T.Vector3(), aim = new T.Vector3(); let snap = 1;
function frame(dt) {
  if (mode === 'eggs') {
    const v = VIEW[clock.view] || VIEW.idle, E = $('#panel'), k = snap ? 1 : 1 - Math.exp(-dt * (clock.view === 'egg' ? 7 : 3.6) * (clock.rate > 1 ? 1.7 : 1)); for (let i = 0; i < 4; i++) C[i] += (v[i] - C[i]) * k; const p = !body.classList.contains('busy'), side = W > H, x1 = side && p ? E.offsetLeft : W, y1 = side ? H : p ? E.offsetTop : H - 8, y0 = side ? 8 : p && clock.view === 'idle' ? 22 : 56, fw = x1, fh = y1 - y0;
    frame.x = frame.x === undefined || snap ? x1 / 2 : frame.x + (x1 / 2 - frame.x) * k; const cy = (y0 + y1) / 2; frame.y = frame.y === undefined || snap ? cy : frame.y + (cy - frame.y) * k; const ppu = Math.min(fh / C[1], fw / C[2]); frame.p = frame.p === undefined || snap ? ppu : frame.p + (ppu - frame.p) * Math.min(1, k * 1.6);
    cam.fov = 36; const d = H / (2 * Math.tan(cam.fov * PI / 360) * frame.p), sway = calm ? 0 : Math.sin(t * 0.4) * 0.02; aim.set(0, C[0], 18.4 - C[3]); cam.position.set(Math.sin(sway) * d, C[0] + d * 0.07, 18.4 - C[3] - d); cam.setViewOffset(W, H, W / 2 - frame.x, H / 2 - frame.y, W, H); cam.lookAt(aim); cam.near = Math.max(0.3, d - 9.5); snap = 0;
    sun.position.set(-13, 27, -4); sun.target.position.set(0, 4, 18.4); shadow(10.5);
  } else {
    stroll(dt); cam.clearViewOffset(); cam.near = 0.3; cam.fov = W > H ? 50 : 62; eyeAt(eye); const k = 1 - Math.exp(-dt * 6); cam.position.lerp(eye, k); aim.lerp(new T.Vector3(me.x + Math.sin(yaw) * 2.2, W > H ? 1.7 : 1.05, me.z + Math.cos(yaw) * 2.2), k); cam.lookAt(aim);
    sun.position.set(me.x - 20, 28, me.z + 17); sun.target.position.set(me.x + Math.sin(yaw) * 5, 0, me.z + Math.cos(yaw) * 5); shadow(15);
  }
  cam.aspect = W / H; cam.updateProjectionMatrix();
}
let sh = 0; const shadow = s => { if (sh === s) return; sh = s; Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 70 }); sun.shadow.camera.updateProjectionMatrix(); };
let last = 0, slow = 0, seen = 0, weak = 0, tickN = 0;
function loop(ms) { requestAnimationFrame(loop); const raw = (ms - last) / 1000; last = ms; step(cl(raw, 0, 0.05)); if (document.hidden || raw > 0.5) return; seen++; slow += (raw - slow) * 0.04; if (seen > 90 && slow > 0.027 && ratio > 0.8) { ratio = Math.max(0.8, ratio - 0.3); size(); seen = 0; slow = 0.016; if (ratio < 1.2) weak = 1; } if (seen > 200) seen = 91; }
function step(dt) { t += dt; clock.update(t, dt); if (mode === 'walk') P.tick(t, dt, cam); else P.stands(t); if (mode === 'walk') for (const q of me.pets) { const f = q.P.fx; if (f) clock.fx.trail(f, clock.root.worldToLocal(eye.set(q.x, me.y, q.z)).toArray(), dt, q.sp > 0.5); } frame(dt); if (weak) { R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = tickN++ % 3 === 0; } R.render(S, cam); }

scene(0); clock.setEgg(egg, ranks(egg), st.wait[egg.id]); paint(); step(0); await new Promise(r => setTimeout(r, 30)); body.classList.remove('loading'); clock.hello(); requestAnimationFrame(ms => { last = ms; loop(ms); });
window.demo = { get st() { return st; }, set st(v) { st = v; }, clock, P, cam, R, step, choose, spin, hatch, walk, paint, save, fresh, get mode() { return mode; }, get egg() { return egg; }, get card() { return card; }, stick }; window.ready = 1;
