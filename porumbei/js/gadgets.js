// Gadgeturile: ce sunt, câte folosiri au și ce se întâmplă când sunt folosite.
// Efectul se hotărăște mereu la gazdă (sau pe telefonul tău, când joci singur).
import { sfx } from './audio.js';

// need = câte pene îți trebuie ca să-l primești
export const GADGETS = [
  { id: 'radar', name: 'Radar', n: 3, need: 0, d: 'Numără agenții aflați la cel mult 9 metri de tine.' },
  { id: 'paine', name: 'Pâine', n: 2, need: 0, d: 'Arunci o felie. Porumbeii adevărați vin la masă, agenții uită.' },
  { id: 'petarda', name: 'Petardă', n: 2, need: 8, d: 'Sperie stolul. Cine fuge târziu nu e porumbel.' },
  { id: 'vrabie', name: 'Vrabia', n: 1, need: 16, d: 'O vrabie informatoare îți arată trei păsări. Una sigur e agent.' },
  { id: 'fum', name: 'Fum', n: 2, need: 26, d: 'Un nor de fum te ascunde câteva secunde.' },
  { id: 'momeala', name: 'Momeală', n: 1, need: 40, d: 'Un porumbel de tablă. Agenții trag în el și se dau de gol.' },
  { id: 'razex', name: 'Raze X', n: 1, need: 60, d: 'Îți spune sigur ce e pasărea din țintă.' },
];
export const gadget = id => GADGETS.find(g => g.id === id);
export const RADAR = 9, SMOKE = { r: 3.3, t: 8 };

const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// g = jocul, by = cine îl folosește, p = {x, z, id}: locul țintit și pasărea din țintă
export function effect(g, by, id, p) {
  const foe = b => b.kind !== 'npc' && b.kind !== 'decoy' && b !== by && b.alive && !(g.coop && b.kind === 'player');
  if (id === 'radar') g.reply(by, 'r', g.birds.filter(b => foe(b) && dist(b, by) <= RADAR).length);
  else if (id === 'paine') g.feed(p.x, p.z, 13, 15);
  else if (id === 'petarda') g.launch({ x: by.x, y: by.y + 1, z: by.z, vx: (p.x - by.x) * 0.95, vy: 5.2, vz: (p.z - by.z) * 0.95, t: 1.05, by, k: 1 });
  else if (id === 'fum') { g.puffs.push({ x: by.x, z: by.z, r: SMOKE.r, t: SMOKE.t, id: g.nid++ }); }
  else if (id === 'momeala') g.lure(by);
  else if (id === 'razex') { const b = g.birds[p.id]; if (b) g.reply(by, 'x', b.id, foe(b) ? 1 : 0); }
  else if (id === 'vrabie') {
    const c = g.birds.filter(b => foe(b) && b.exposed <= 0).sort((a, b) => dist(a, by) - dist(b, by))[0]; if (!c) return g.reply(by, 'v');
    const near = g.birds.filter(b => b.kind === 'npc' && b.alive && !b.gone && !b.hidden && !b.vip).sort((a, b) => dist(a, c) - dist(b, c)).slice(0, 5).sort(() => Math.random() - 0.5).slice(0, 2);
    g.reply(by, 'v', ...[c, ...near].map(b => b.id).sort((a, b) => a - b));
  }
}

// locul în care cade ceva aruncat: în față, dar nu dincolo de un zid
export function throwSpot(w, m, yaw, far) { const s = Math.sin(yaw), c = Math.cos(yaw), d = Math.max(0.8, Math.min(far, w.ray(m.x, m.y + 0.9, m.z, s, 0, c, far + 0.6) - 0.6)), L = 20.6, k = v => Math.max(-L, Math.min(L, v)); return { x: k(m.x + s * d), z: k(m.z + c * d) }; }
export function useSound(id, v = 1) { ({ radar: () => sfx.ping(0.5 * v), paine: () => sfx.throw(0.3 * v), petarda: () => sfx.throw(0.3 * v), vrabie: () => sfx.chirp(0.3 * v), fum: () => sfx.hiss(0.4 * v), momeala: () => sfx.tin(0.3 * v), razex: () => sfx.scan(0.4 * v) })[id]?.(); }
