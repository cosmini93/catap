// Două căi către aceeași cameră: „room” în pagina Claude, WebRTC (PeerJS) pe un site obișnuit.
// Ambele trimit stări întregi, nu diferențe: dacă se pierde un mesaj, următorul repară tot.
const LETTERS = 'BCDFGHJKLMNPRSTVZ', wait = ms => new Promise(r => setTimeout(r, ms));
export const newCode = () => Array.from({ length: 4 }, () => LETTERS[(Math.random() * LETTERS.length) | 0]).join('');
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
class NetError extends Error { constructor(k, m) { super(m); this.kind = k; } }
const MSG = { none: 'Camerele nu sunt disponibile aici. Intră în contul Claude și cere-i gazdei să te invite la pagină.', gone: 'Nu am găsit camera. Verifică codul și încearcă din nou.', net: 'Nu mă pot conecta. Verifică internetul și încearcă din nou.' };
const fail = k => new NetError(k, MSG[k]);

let roomP; const inClaude = () => !!window.claude?.use;
export const viaClaude = inClaude;
function mainRoom() { return roomP ||= Promise.race([Promise.resolve(window.claude.use('room')).catch(() => null), wait(20000).then(() => null)]).then(r => { if (!r) roomP = null; return r; }); }

// Lista camerelor deschise acum (doar în pagina Claude).
export async function browse(cb) {
  if (!inClaude()) return () => { }; const r = await mainRoom(); if (!r) return () => { };
  return r.onPeers(c => cb(c.peers.filter(p => !p.sameTab && p.presence?.open && typeof p.presence.open.c === 'string').map(p => ({ code: cleanCode(p.presence.open.c), name: String(p.presence.open.n || '').slice(0, 12), n: Math.min(8, +p.presence.open.k || 1) })).filter(o => o.code.length === 4)), () => cb([]));
}
export async function advertise(o) { if (!inClaude()) return; const r = await mainRoom(); r?.presence({ open: o }).catch(() => { }); }

async function claudeRoom(code, cb) {
  const main = await mainRoom(); if (!main) throw fail('none'); let r; try { r = await main.join('gugu-' + code.toLowerCase()); } catch (e) { throw fail(e?.code === 'not_permitted' || e?.code === 'not_granted' ? 'none' : 'net'); }
  const seen = new Map(); let me = null, got; const known = new Promise(f => { got = f; });
  const off = r.onPeers(ch => { for (const p of ch.peers) { if (p.sameTab) { me = p.peer; got(); continue; } if (p.kind === 'agent') continue; const v = p.presence?.v; if (v && seen.get(p.peer) !== v) { seen.set(p.peer, v); cb.state(p.peer, v); } } for (const p of ch.left) { seen.delete(p.peer); cb.left(p.peer); } }, () => cb.down());
  await Promise.race([known, wait(8000)]); if (!me) { off(); r.leave().catch(() => { }); throw fail('net'); }
  return { me, send: s => { r.presence({ v: s }).catch(() => { }); }, leave: () => { off(); r.leave().catch(() => { }); } };
}

let libP; const lib = () => libP ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => { libP = null; no(fail('net')); }; document.head.append(s); });
const ID = c => 'operatiunea-gugu-clasic-' + c.toLowerCase();
async function direct(code, host, cb) {
  await lib(); const opt = window.GUGU_PEER || {}, peer = host ? new window.Peer(ID(code), opt) : new window.Peer(opt), conns = new Map(); let closed = false;
  const take = c => { c.on('data', d => { if (d && typeof d === 'object') cb.state(c.peer, d); }); const bye = () => { if (conns.get(c.peer) === c) { conns.delete(c.peer); if (!closed) cb.left(c.peer); } }; c.on('close', bye); c.on('error', bye); };
  await new Promise((ok, no) => { const t = setTimeout(() => { peer.destroy(); no(fail('net')); }, 15000); peer.on('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); if (e.type === 'unavailable-id') no(new NetError('taken', '')); else no(fail('net')); if (!peer.open) peer.destroy(); }); });
  peer.on('disconnected', () => { if (!closed && !peer.destroyed) setTimeout(() => { if (!closed && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
  if (host) peer.on('connection', c => { if (conns.size >= 12) return c.close(); c.on('open', () => { conns.set(c.peer, c); }); take(c); });
  else await new Promise((ok, no) => { const c = peer.connect(ID(code), { reliable: true, serialization: 'json' }), stop = k => { clearTimeout(t); closed = true; peer.destroy(); no(fail(k)); }, t = setTimeout(() => stop('gone'), 15000); peer.on('error', e => { if (e.type === 'peer-unavailable') stop('gone'); }); c.on('open', () => { clearTimeout(t); conns.set(c.peer, c); ok(); }); take(c); });
  return { me: peer.id, send: s => { for (const c of conns.values()) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 40000) c.send(s); }, leave: () => { closed = true; peer.destroy(); } };
}

export async function open(cb) { // gazda: găsește un cod liber
  for (let k = 0; k < 5; k++) {
    const code = newCode(); let busy = false; const w = { state: (p, s) => { if (s?.r === 'h') busy = true; cb.state(p, s); }, left: cb.left, down: cb.down };
    try { const n = inClaude() ? await claudeRoom(code, w) : await direct(code, true, w); if (inClaude()) await wait(900); if (busy) { n.leave(); continue; } return { ...n, code }; } catch (e) { if (e.kind !== 'taken') throw e; }
  } throw fail('net');
}
export async function join(code, cb) { // invitatul: așteaptă până aude gazda
  let host = null, ok, ready = false; const heard = new Promise(r => { ok = r; }), early = [];
  const n = await (inClaude() ? claudeRoom(code, { state(p, s) { if (s?.r === 'h' && !host) { host = p; ok(); } if (p === host) ready ? cb.state(p, s) : early.splice(0, 1, [p, s]); }, left: p => { if (p === host) cb.left(p); }, down: cb.down }) : direct(code, false, { state(p, s) { host = p; ok(); ready ? cb.state(p, s) : early.splice(0, 1, [p, s]); }, left: cb.left, down: cb.down }));
  await Promise.race([heard, wait(7000)]); if (!host) { n.leave(); throw fail('gone'); } ready = true; queueMicrotask(() => early.forEach(a => cb.state(...a))); return { ...n, code, host };
}
