// Progresul merge și în contul Claude al jucătorului, ca să-l găsească pe orice telefon.
// Pe un site obișnuit (fără window.claude) rămâne doar în browser. La unire câștigă mereu valoarea mai mare, deci nu se pierde nimic.
import { store, progress, merge, onStore } from './save.js';

export const cloud = { ok: false }; // contul a răspuns și ține progresul
let doc = null, saved = '', busy = false, timer = 0, fails = 0, locked = false;
const now = () => JSON.stringify(progress());
function plan(ms) { clearTimeout(timer); timer = setTimeout(push, ms); }
async function push() { // o singură scriere odată, doar când s-a schimbat ceva
  clearTimeout(timer); const v = now(); if (!doc || busy || v === saved) return; busy = true;
  try { await doc.set(JSON.parse(v)); saved = v; fails = 0; cloud.ok = true; }
  catch (e) { cloud.ok = false; if (['invalid_argument', 'revoked', 'not_granted'].includes(e?.code)) locked = true; if (locked || ++fails > 4) doc = null; } // fără drept de scriere: rămâne doar în browser
  busy = false; if (doc && now() !== saved) plan(1200 + fails * 2000 + Math.random() * 800);
}
export async function start(changed) {
  if (!window.claude?.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = db && user ? await user.id() : null; if (!id) return; const ref = db.doc(`data/users/${id}/progres`);
    ref.onSnapshot(s => {
      if (s.metadata?.hasPendingWrites) return; const d = s.exists ? s.data() : null; if (d && merge(d)) { store(); changed(); }
      if (s.metadata?.fromCache) return; doc = locked ? null : ref; saved = d ? JSON.stringify(progress(d)) : ''; cloud.ok = saved === now(); push(); // abia după răspunsul sigur al contului avem voie să scriem
    }, () => { doc = null; cloud.ok = false; });
    onStore(() => { if (now() !== saved) plan(900); }); document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
  } catch { }
}
