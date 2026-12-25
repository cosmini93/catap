// Campania: șase locuri, câte trei misiuni, plus misiunea zilei.
import { save } from './save.js';
import { MAPS } from './maps.js';

const time = s => `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
// condițiile pentru stele: [text, (joc, rezultat) => îndeplinit]
const C = {
  win: () => ['Îndeplinește misiunea', () => true], clean: () => ['Nu lovi niciun porumbel nevinovat', g => !g.stats.wrong], unhurt: () => ['Nu te lăsa rănit', g => !g.stats.hurt],
  fast: s => [`Termină în cel mult ${time(s)}`, g => g.t <= s], shots: n => [`Trage cel mult ${n} gloanțe`, g => g.stats.shots <= n], obey: n => [`Fă ca stolul de ${n} ori`, g => g.stats.obey >= n],
  nogad: () => ['Nu folosi gadgeturi', g => !g.stats.gad], hidden: () => ['Nu ajunge niciodată „Demascat”', g => g.stats.max <= 70], safe: () => ['Protejatul rămâne nerănit', g => !g.stats.vip], kills: n => [`Scoate din joc ${n} rivali`, g => g.stats.kills >= n],
  heads: n => [n === 1 ? 'O lovitură în cap' : `${n} lovituri în cap`, g => g.stats.heads >= n], miss: () => ['Nu rata nimic din ce face stolul', g => !g.stats.miss],
};
const stars = l => [['win'], ...l].map(([k, v]) => { const [t, f] = C[k](v); return { t, f }; });

export const PLACES = {
  parc: 'Cuibul Negru și-a trimis agenții printre porumbeii din oraș. Vor toată pâinea.', piata: 'În piață, contabilul lor numără firimiturile sub ochii primarului.', gara: 'Dosarele lor pleacă cu trenul. Prinde-le înainte de fluier.',
  acoperis: 'De pe acoperișuri se vede tot orașul. Și tu ești văzut.', port: 'O navă fără nume descarcă saci de semințe. Plouă de trei zile.', iarna: 'Cuibul Negru se ascunde printre luminițe. Aici se termină totul.',
};
const M = (id, map, img, name, o, st, text) => ({ id, map, img: `img/${map}-${img}.webp`, name, o, stars: stars(st), text });
export const MISSIONS = [
  M('1.1', 'parc', 1, 'Prima zi', { n: 2, level: 0, flock: 24, time: 240, evT: 40, grace: 45, evs: ['coo', 'lift', 'bread'], gear: false, coach: true }, [['clean'], ['obey', 2]], 'Doi agenți s-au strecurat în stolul din parc. Poartă-te ca un porumbel, privește-i pe ceilalți și scoate-i din joc pe cei care greșesc.'),
  M('1.2', 'parc', 2, 'Firimituri', { n: 3, level: 0, flock: 28, time: 190, evs: ['bread', 'coo', 'bread', 'lift'], pace: [11, 15] }, [['clean'], ['fast', 150]], 'Bunica de pe bancă aruncă pâine tot timpul. Porumbeii vin la masă, agenții mai uită. Găsește-i pe cei trei care nu sunt flămânzi.'),
  M('1.3', 'parc', 3, 'Dosarul pierdut', { n: 3, level: 0, goal: { k: 'files', n: 3 }, time: 170 }, [['unhurt'], ['fast', 100]], 'Curierul nostru a scăpat trei dosare prin parc. Mergi la ele ca din întâmplare și ciugulește lângă fiecare ca să le iei. Agenții le caută și ei.'),
  M('2.1', 'piata', 1, 'Inelul roșu', { n: 4, level: 0, goal: { k: 'target', ring: 1 }, time: 170 }, [['clean'], ['shots', 3]], 'Contabilul Cuibului Negru poartă inel roșu. Sus pe ecran scrie cum îi sunt penele. Mai sunt câțiva porumbei la fel, așa că uită-te bine înainte să tragi.'),
  M('2.2', 'piata', 2, 'Cafea la ora zece', { n: 5, level: 0, time: 190 }, [['clean'], ['heads', 2]], 'Cinci agenți se întâlnesc lângă terasă. Niciunul nu bea cafea. Găsește-i pe toți înainte să se rărească stolul.'),
  M('2.3', 'piata', 3, 'Porumbelul primarului', { n: 3, level: 0, goal: { k: 'vip' }, time: 120 }, [['safe'], ['fast', 80]], 'Porumbelul alb al primarului a ieșit la plimbare. Trei agenți îl așteaptă și lovesc pe rând. Apără-l două minute sau scoate-i pe toți din joc.'),
  M('3.1', 'gara', 1, 'Peronul trei', { n: 5, level: 1, goal: { k: 'target' }, time: 130 }, [['clean'], ['fast', 90]], 'Curierul lor pleacă în două minute. Știm cum arată, dar pe peron mai sunt patru porumbei cu aceleași pene. Vorbește cine greșește.'),
  M('3.2', 'gara', 2, 'Bagaje fără stăpân', { n: 5, level: 1, goal: { k: 'files', n: 4 }, time: 170 }, [['unhurt'], ['miss']], 'Patru dosare au căzut dintr-o valiză. Cinci agenți caută prin aceleași locuri. Cine se grăbește se dă de gol.'),
  M('3.3', 'gara', 3, 'Ultimul tren', { n: 6, level: 1, goal: { k: 'survive' }, time: 85, evT: 9, pace: [7, 10] }, [['hidden'], ['miss']], 'La control ți-au luat pistolul. Rezistă până pleacă trenul: fă tot ce face stolul și nu ieși în evidență.'),
  M('4.1', 'acoperis', 1, 'Vedere de sus', { n: 6, level: 1, time: 190 }, [['clean'], ['shots', 9]], 'Șase agenți pândesc printre antene și rufe. Pe acoperiș sunt puține locuri în care te poți ascunde de gloanțe.'),
  M('4.2', 'acoperis', 2, 'Martorul', { n: 4, level: 1, goal: { k: 'vip' }, time: 125 }, [['safe'], ['kills', 3]], 'Un porumbel alb a văzut tot și vrea să vorbească. Ține-l în viață până vine elicopterul.'),
  M('4.3', 'acoperis', 3, 'Cameleonul', { n: 3, level: 1, goal: { k: 'boss', hp: 3 }, time: 210 }, [['clean'], ['unhurt']], 'Cel mai bun agent al lor își schimbă penele după fiecare glonț. Trebuie să-l găsești de trei ori.'),
  M('5.1', 'port', 1, 'Depozitul șapte', { n: 6, level: 1, goal: { k: 'files', n: 5 }, time: 190 }, [['unhurt'], ['fast', 140]], 'Cinci dosare despre navă sunt împrăștiate prin port. Pe ploaie, nimeni nu se uită la un porumbel care ciugulește.'),
  M('5.2', 'port', 2, 'Ploaie de gloanțe', { n: 7, level: 1, time: 190, mag: 4 }, [['clean'], ['unhurt']], 'Șapte agenți, iar pistolul tău a luat apă și mai trage doar patru gloanțe la rând.'),
  M('5.3', 'port', 3, 'Căpitanul', { n: 7, level: 2, goal: { k: 'target' }, time: 150 }, [['clean'], ['shots', 2]], 'Căpitanul navei stă în stol, păzit de șase oameni de-ai lui. Ai o singură viață și puține gloanțe care contează.'),
  M('6.1', 'iarna', 1, 'Vin fiert', { n: 7, level: 2, time: 200 }, [['clean'], ['heads', 3]], 'Cei mai buni agenți s-au adunat lângă tarabe. Greșesc rar, dar greșesc.'),
  M('6.2', 'iarna', 2, 'Cadoul', { n: 4, level: 2, goal: { k: 'vip' }, time: 130, hp: 2 }, [['safe'], ['kills', 3]], 'Un porumbel alb duce adresa Cuibului Negru legată de picior. Patru agenți îl vor. Du-l teafăr până la miezul nopții.'),
  M('6.3', 'iarna', 3, 'Cuibul Negru', { n: 6, level: 2, goal: { k: 'boss', hp: 4 }, time: 260, hp: 3 }, [['clean'], ['unhurt']], 'Șeful lor e aici, cu cinci gărzi în jur. Își schimbă penele de fiecare dată când îl atingi. Termină ce ai început în parc.'),
];
export const mission = id => MISSIONS.find(m => m.id === id);
export const open = m => { const i = MISSIONS.indexOf(m); return i < 1 || !!(save.st[MISSIONS[i - 1].id] & 1); };
export const count = m => { const v = save.st[m.id] || 0; return (v & 1) + (v >> 1 & 1) + (v >> 2 & 1); };
export const total = () => MISSIONS.reduce((n, m) => n + count(m), 0);
export const nextMission = () => MISSIONS.find(m => !(save.st[m.id] & 1)) || null;
export const after = m => MISSIONS[MISSIONS.indexOf(m) + 1] || null;
export const placeName = id => MAPS.find(m => m.id === id).name;

// ---- misiunea zilei: aceeași pentru toată lumea, din dată ----
const MODS = [
  { t: 'ceață deasă', o: { fog: [2, 26], sight: 13 } }, { t: 'doar trei gloanțe în pistol', o: { mag: 3 } }, { t: 'o singură viață', o: { hp: 1 } }, { t: 'stol mic', o: { flock: 20 } }, { t: 'pisica e flămândă', o: { evs: ['cat', 'coo', 'cat', 'lift'], pace: [9, 13] } },
  { t: 'uliul dă târcoale', o: { evs: ['hawk', 'coo', 'hawk', 'bread'], pace: [9, 13] } }, { t: 'fără gadgeturi', o: { gear: false } },
];
const KINDS = [
  { g: { k: 'all' }, n: [4, 5, 6], time: 190, name: 'Curățenie în stol', t: n => `${n} agenți s-au ascuns printre porumbei. Găsește-i pe toți.` }, { g: { k: 'target' }, n: [4, 5, 6], time: 150, name: 'Porumbelul zilei', t: () => 'Știm cum arată ținta, dar nu e singura cu penele acelea. Găsește-o pe cea adevărată.' },
  { g: { k: 'files', n: 4 }, n: [4, 5], time: 160, name: 'Poșta pierdută', t: () => 'Patru dosare au rămas pe jos. Ciugulește lângă fiecare ca să le iei.' }, { g: { k: 'vip' }, n: [3, 4], time: 110, name: 'Oaspete de seamă', t: n => `Apără porumbelul alb de cei ${n} agenți care îl urmăresc.` },
  { g: { k: 'survive' }, n: [6, 7], time: 80, name: 'Fără pistol', t: () => 'Nu ai cu ce să tragi. Fă ca stolul și rezistă până la capăt.', evT: 9, pace: [7, 10] }, { g: { k: 'boss', hp: 3 }, n: [2, 3], time: 200, name: 'Cameleonul revine', t: () => 'Își schimbă penele după fiecare glonț. Găsește-l de trei ori.' },
];
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function daily(d = new Date()) {
  const key = today(d); let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const r = n => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) % n; };
  const K = KINDS[r(KINDS.length)], map = MAPS[r(MAPS.length)].id, n = K.n[r(K.n.length)]; let mods = MODS; if (K.g.k === 'survive') mods = MODS.filter(m => !m.o.mag && !m.o.evs); const mod = mods[r(mods.length)];
  return { id: 'zi', key, map, img: `img/${map}-${1 + r(3)}.webp`, name: K.name, mod: mod.t, o: { n, level: 1, goal: K.g, time: K.time, evT: K.evT, pace: K.pace, ...mod.o }, stars: stars([['unhurt'], K.g.k === 'survive' ? ['miss'] : K.g.k === 'vip' ? ['safe'] : ['clean']]), text: K.t(n) };
}
export const dayDone = () => save.day.last === today();
export function dayWin() { const y = new Date(); y.setDate(y.getDate() - 1); const t = today(); if (save.day.last === t) return false; save.day.run = save.day.last === today(y) ? save.day.run + 1 : 1; save.day.last = t; return true; }
