// Starea comună a jocului, folosită de ecrane, comenzi, cameră și camera cu prieteni.
export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches;
export const app = {
  mode: 'menu', // menu, play, end
  game: null, dosar: null, mission: null, make: null, paused: false, screen: 'load', time: 0, yaw: 0, pitch: 0.12, zoom: false, fov: 62, slow: 1, aim: null, ghost: null, deadAt: null, killer: null, cine: null, shake: 0, hurtA: 0, endT: 0,
  C: { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 1, yaw: 0, pitch: 0, zoom: false }, S: null, on: {}, // on: funcțiile pe care le dă main.js
};
export function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }
export const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#i-' + id); s.append(u); s.setAttribute('aria-hidden', 'true'); return s; };
const SCREENS = [...document.querySelectorAll('.screen')].map(s => s.id);
export function show(id) { app.screen = id; for (const s of SCREENS) $(s).hidden = s !== id; if (id) { const s = $(id); s.scrollTop = 0; } }
export function radios(box, list, cur, pick) { // grup de butoane din care se alege unul
  box.textContent = ''; for (const o of list) { const b = el('button', '', o.name); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', o.id === cur); b.onclick = () => pick(o); box.append(b); }
}
