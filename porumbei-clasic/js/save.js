// Ce ține minte telefonul: progres, pene strânse, stele, echipament, setări.
import { HATS } from './pigeons.js';
import { MAPS } from './maps.js';
import { LEVELS } from './game.js';
import { GADGETS } from './gadgets.js';

const KEY = 'operatiunea-gugu-clasic', DEF = () => ({
  map: 'parc', level: 0, n: 7, hat: 'fedora', gear: ['radar', 'paine'], total: 0, wins: 0, st: {}, nick: '', fill: true, coop: false, help: true,
  sens: 1, sound: true, music: true, gfx: 'auto', q: 3, seen: false, day: { last: '', run: 0 }, s: { rounds: 0, found: 0, wrong: 0, files: 0, heads: 0 }, used: {}, rings: {}, pt: 0,
});
export const save = DEF();
try { // un fișier stricat sau dintr-o versiune mai veche nu are voie să oprească jocul
  const old = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const k in save) { const v = old?.[k]; if (v === undefined || v === null || typeof v !== typeof save[k] || Array.isArray(v) !== Array.isArray(save[k])) continue; save[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...save[k], ...v } : v; }
  if (old?.total && !old.s) save.s.found = save.total; // jucătorii vechi: rivalii găsiți devin pene
} catch { }
if (!MAPS.some(m => m.id === save.map)) save.map = 'parc'; if (!LEVELS[save.level]) save.level = 0; if (!HATS.some(h => h.id === save.hat)) save.hat = 'fedora'; if (!Number.isFinite(save.total)) save.total = 0; if (![3, 5, 7, 9].includes(save.n)) save.n = 7;
const prefs = o => JSON.stringify([o.hat, o.gear, o.nick]); let hook = null, liked = ''; export const onStore = f => { hook = f; };
export const store = () => { if (prefs(save) !== liked) { liked = prefs(save); save.pt = Date.now(); } try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } hook?.(); };

// ---- progresul care merge în contul jucătorului: doar numere și chei cunoscute, mereu în aceeași ordine ----
const int = (v, max = 1e6) => Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0, keys = (o, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[\w.]{1,12}$/.test(k) && v).slice(0, 60).map(([k, v]) => [k, f(v)]).sort((a, b) => a[0] < b[0] ? -1 : 1));
export const progress = (o = save) => ({ total: int(o.total), wins: int(o.wins), st: keys(o.st, v => int(v, 7)), day: { last: /^\d{4}-\d\d-\d\d$/.test(o.day?.last) ? o.day.last : '', run: int(o.day?.run) }, s: Object.fromEntries(Object.keys(save.s).map(k => [k, int(o.s?.[k])])), used: keys(o.used, () => 1), rings: keys(o.rings, () => 1), pt: int(o.pt, 1e14), hat: String(o.hat || 'fedora').slice(0, 20), gear: (Array.isArray(o.gear) ? o.gear : []).map(String).slice(0, 2), nick: String(o.nick || '').slice(0, 12) });
export function merge(other) { // unește ce e în cont cu ce e pe telefon; întoarce true dacă telefonul a aflat ceva nou
  const was = JSON.stringify(progress()), c = progress(other), up = (a, b, f) => { for (const k in b) a[k] = f(a[k] || 0, b[k]); }; save.total = Math.max(save.total, c.total); save.wins = Math.max(save.wins, c.wins); up(save.st, c.st, (a, b) => a | b); up(save.s, c.s, Math.max); up(save.used, c.used, Math.max); up(save.rings, c.rings, Math.max);
  if (c.day.last > save.day.last) save.day = c.day; else if (c.day.last && c.day.last === save.day.last) save.day.run = Math.max(save.day.run, c.day.run);
  if (c.pt >= save.pt) { if (HATS.some(h => h.id === c.hat && own(h))) save.hat = c.hat; const l = c.gear.filter((id, i, a) => a.indexOf(id) === i && GADGETS.some(g => g.id === id && own(g))); if (l.length) save.gear = l; if (c.nick) save.nick = c.nick; save.pt = c.pt; liked = prefs(save); }
  return JSON.stringify(progress()) !== was;
}
const xmas = (d => d.getMonth() === 11 || d.getMonth() === 0 && d.getDate() < 8)(new Date()); HATS.find(h => h.id === 'mos').xmas = xmas; // căciula lui Moș Crăciun e cadou în decembrie
export const own = o => o.need <= save.total || !!o.xmas; // pălăria sau gadgetul e deblocat?
save.gear = save.gear.filter((id, i, a) => a.indexOf(id) === i && GADGETS.some(g => g.id === id && own(g))).slice(0, 2); if (!own(HATS.find(h => h.id === save.hat))) save.hat = 'fedora'; liked = prefs(save);

export const RANKS = [[0, 'Pui de agent'], [10, 'Curier'], [30, 'Agent de teren'], [65, 'Agent special'], [110, 'Spion-șef'], [180, 'Legenda stolului']];
export const rank = (n = save.total) => RANKS.filter(r => r[0] <= n).at(-1)[1];
export const pene = n => n === 1 ? 'o pană' : `${n}${n % 100 > 0 && n % 100 < 20 ? '' : ' de'} pene`;
export function nextUnlock() { const c = [...HATS, ...GADGETS].filter(o => o.need > save.total && !o.xmas).sort((a, b) => a.need - b.need)[0]; if (!c) return null; const from = Math.max(0, ...[...HATS, ...GADGETS].filter(o => o.need <= save.total).map(o => o.need)); return { o: c, left: c.need - save.total, k: (save.total - from) / (c.need - from) }; }
// adaugă pene și întoarce ce s-a deblocat
export function earn(n) { const was = save.total, r = rank(); save.total += n; return { n, got: [...HATS, ...GADGETS].filter(o => o.need > was && o.need <= save.total && !o.xmas), rank: rank() !== r ? rank() : '' }; }

// inelele de porumbel călător: câte unul pentru fiecare ispravă
export const RINGS_WON = [
  { id: 'primul', name: 'Primul rival', d: 'Găsește un agent', c: '#2f7bff', f: () => save.s.found >= 1 },
  { id: 'ochi', name: 'Ochi de uliu', d: 'Trei lovituri în cap într-o rundă', c: '#e8303a', f: g => g && g.stats.heads >= 3 },
  { id: 'curat', name: 'La sigur', d: 'Câștigă găsind cel puțin trei rivali, fără niciun glonț irosit', c: '#1c9a57', f: (g, r) => g && r.win && g.stats.kills >= 3 && g.stats.shots <= g.stats.kills },
  { id: 'actor', name: 'Actor desăvârșit', d: 'Fă ca stolul de cinci ori într-o rundă', c: '#ffc928', f: g => g && g.stats.obey >= 5 },
  { id: 'detectiv', name: 'Detectiv', d: 'Însemnează cu roșu trei agenți adevărați într-o rundă', c: '#8a4fd0', f: g => g && g.right >= 3 },
  { id: 'garda', name: 'Gardă de corp', d: 'Apără un protejat fără să fie rănit', c: '#18b7a4', f: (g, r) => g && r.win && g.G === 'vip' && !g.stats.vip },
  { id: 'arhivar', name: 'Arhivar', d: 'Strânge zece dosare', c: '#d9a04a', f: () => save.s.files >= 10 },
  { id: 'inventator', name: 'Inventator', d: 'Folosește toate cele șapte gadgeturi', c: '#5b6b86', f: () => GADGETS.every(g => save.used[g.id]) },
  { id: 'echipa', name: 'Stol unit', d: 'Câștigă o rundă cu prietenii', c: '#ff7a3d', f: (g, r) => r?.friends && r.win },
  { id: 'fidel', name: 'Porumbel fidel', d: 'Misiunea zilei trei zile la rând', c: '#c23a86', f: () => save.day.run >= 3 },
  { id: 'maestru', name: 'Maestru', d: 'Câștigă un joc liber la Maestru, cu cel puțin șapte rivali', c: '#20242f', f: (g, r) => g && r.win && r.free && g.o.level === 2 && g.o.n >= 7 },
  { id: 'cuib', name: 'Cuibul Negru', d: 'Termină campania', c: '#f0444a', f: () => !!(save.st['6.3'] & 1) },
];
export function award(g, r) { const got = RINGS_WON.filter(b => !save.rings[b.id] && b.f(g, r)); for (const b of got) save.rings[b.id] = 1; return got; }
