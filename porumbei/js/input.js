// Comenzi: degetul stâng merge, cel drept privește, o atingere scurtă însemnează. Pe calculator, taste și mouse.
import { $, app, clamp } from './app.js';
import { save } from './save.js';
import { sfx } from './audio.js';

export const inp = { mx: 0, my: 0, run: false, peck: false, coo: false, hop: false, hopHeld: false, fire: false, nade: false, gad: -1 }, keys = {};
const canvas = $('c'), stick = $('stick'), knob = stick.firstElementChild; let sp = null, lp = null; export let fireAt = 0;
const playing = () => app.mode === 'play' && !app.paused, NOTYPE = e => /INPUT/.test(e.target?.tagName || '') && e.target.type !== 'checkbox' && e.target.type !== 'range';
function look(dx, dy) { const k = 0.0056 * save.sens * (app.fov / 62) * app.slow; app.yaw -= dx * k; app.pitch = clamp(app.pitch + dy * k * 0.8, -0.75, 1.1); }
export function shoot() { inp.fire = true; fireAt = app.time; } // o apăsare, un glonț
export function release() { sp = lp = null; inp.mx = inp.my = 0; inp.run = inp.peck = inp.hopHeld = inp.fire = false; for (const k in keys) keys[k] = false; stick.style.cssText = ''; stick.className = ''; knob.style.transform = ''; for (const b of document.querySelectorAll('#hud .dn')) b.classList.remove('dn'); }
export function clear() { release(); inp.coo = inp.hop = inp.nade = false; inp.gad = -1; }
export function keyboard() { const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), o = { ...inp, yaw: app.yaw, pitch: -app.pitch }; if (x || y) { const l = Math.hypot(x, y); o.mx = x / l; o.my = y / l; o.run = keys.ShiftLeft || keys.ShiftRight; } o.peck = inp.peck || keys.KeyE; o.hopHeld = inp.hopHeld || keys.Space; return o; }

canvas.addEventListener('pointerdown', e => {
  if (!playing()) return; e.preventDefault(); const mouse = e.pointerType === 'mouse';
  if (mouse && document.pointerLockElement) { if (e.button === 2) app.zoom = !app.zoom; else if (e.button === 1) app.on.mark(app.aim?.b); else shoot(); return; }
  if (mouse) { try { canvas.requestPointerLock?.()?.catch?.(() => { }); } catch { } } try { canvas.setPointerCapture(e.pointerId); } catch { }
  if (!mouse && !sp && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.3) { sp = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; stick.style.left = e.clientX - 62 + 'px'; stick.style.top = e.clientY - 62 + 'px'; stick.style.bottom = 'auto'; }
  else if (!lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0, tap: !mouse };
});
addEventListener('pointermove', e => {
  if (!playing()) return; if (document.pointerLockElement) return look(e.movementX * 0.55, e.movementY * 0.55);
  if (sp && e.pointerId === sp.id) { let dx = e.clientX - sp.x, dy = e.clientY - sp.y; const d = Math.hypot(dx, dy), m = Math.min(1, d / 50); sp.far = Math.max(sp.far, d); if (d > 50) { dx *= 50 / d; dy *= 50 / d; } const u = d || 1; inp.mx = (e.clientX - sp.x) / u * m; inp.my = -(e.clientY - sp.y) / u * m; inp.run = d > 66; stick.className = inp.run ? 'run' : ''; knob.style.transform = `translate(${dx}px,${dy}px)`; }
  else if (lp && e.pointerId === lp.id) { lp.far = Math.max(lp.far, Math.hypot(e.clientX - lp.x0, e.clientY - lp.y0)); look(e.clientX - lp.x, e.clientY - lp.y); lp.x = e.clientX; lp.y = e.clientY; }
});
const quick = (e, p) => e.type === 'pointerup' && playing() && performance.now() - p.t < 260 && p.far < 11;
const up = e => {
  if (sp?.id === e.pointerId) { if (quick(e, sp) && (sp.x > 164 || sp.y < innerHeight - 206)) app.on.tap(sp.x, sp.y); sp = null; inp.mx = inp.my = 0; inp.run = false; stick.style.cssText = ''; stick.className = ''; knob.style.transform = ''; }
  if (lp?.id === e.pointerId) { const p = lp; lp = null; if (p.tap && quick(e, p)) app.on.tap(e.clientX, e.clientY); }
};
addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('blur', () => { if (app.mode === 'play') release(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, e => e.preventDefault()); for (const n of [canvas, $('hud')]) n.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
function btn(id, dn, upf) {
  const b = $(id); b.addEventListener('pointerdown', e => { if (!playing() || !app.game.me.alive) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('dn'); dn(e); if ((id === 'b-fire' || id === 'card') && !lp) lp = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: 0, far: 0 }; });
  const f = () => { b.classList.remove('dn'); upf?.(); }; b.addEventListener('pointerup', f); b.addEventListener('pointercancel', f);
}
btn('b-fire', shoot); btn('b-peck', () => { inp.peck = true; }, () => { inp.peck = false; }); btn('b-coo', () => { inp.coo = true; }); btn('b-hop', () => { inp.hop = inp.hopHeld = true; }, () => { inp.hopHeld = false; }); btn('b-zoom', () => { app.zoom = !app.zoom; sfx.click(); }); btn('b-nade', () => { inp.nade = true; }); btn('g-0', () => { inp.gad = 0; }); btn('g-1', () => { inp.gad = 1; }); btn('card', () => app.on.mark(app.aim?.b));
$('pause').addEventListener('touchend', e => { e.preventDefault(); app.on.pause(true); }); $('pause').onclick = () => app.on.pause(true);
addEventListener('keydown', e => {
  if (NOTYPE(e)) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (app.mode === 'play') app.on.pause(!app.paused); return; } if (!playing() || e.repeat) return; keys[e.code] = true; const f = { KeyQ: () => { inp.coo = true; }, Space: () => { inp.hop = true; }, KeyF: shoot, KeyZ: () => { app.zoom = !app.zoom; }, KeyR: () => app.game.reload(), KeyG: () => { inp.nade = true; }, KeyT: () => app.on.mark(app.aim?.b), Digit1: () => { inp.gad = 0; }, Digit2: () => { inp.gad = 1; } }[e.code]; if (f) { e.preventDefault(); f(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
