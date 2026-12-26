// 3D mockup of the lobby: layout and look reference for the Roblox build.
import * as T from '../../porumbei-clasic/vendor/three.module.min.js';
import { box } from '../../porumbei-clasic/js/geo.js';
import { FlockMesh, hatGeo } from '../../porumbei-clasic/js/pigeons.js';

await Promise.all(['Paytone One', 'Barlow Semi Condensed'].map(f => document.fonts.load(`700 40px "${f}"`)));
const F = '"Paytone One"', F2 = '"Barlow Semi Condensed"', PI = Math.PI;
const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(devicePixelRatio); R.setSize(innerWidth, innerHeight); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; document.body.append(R.domElement);
const S = new T.Scene(); S.fog = new T.Fog('#cfe3ee', 55, 150);
const cam = new T.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
S.add(new T.HemisphereLight('#cfe6ff', '#c9a27c', 1.7));
const sun = new T.DirectionalLight('#ffe2b0', 3.6); sun.position.set(-26, 34, 24); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, far: 110 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; S.add(sun);
let sd = 7; const rnd = (a = 0, b = 1) => { sd = (sd * 16807) % 2147483647; return a + sd / 2147483647 * (b - a); };

const mats = {}, mat = (c, o = {}) => mats[c + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
const add = (p, g, m, x = 0, y = 0, z = 0, ry = 0) => { const k = new T.Mesh(g, typeof m === 'string' ? mat(m) : m); k.position.set(x, y, z); k.rotation.y = ry; k.castShadow = k.receiveShadow = true; p.add(k); return k; };
const B = (p, w, h, d, c, x, y, z, ry) => add(p, box(w, h, d), c, x, y, z, ry);
const C = (p, a, b, h, c, x, y, z, n = 24) => add(p, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
const G = (x = 0, z = 0, ry = 0, p = S) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); return g; };
const glow = (c, k = 1.6) => mat(c, { emissive: c, emissiveIntensity: k });
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r, -a]; // place on the ring: angle from the portals, radius, facing the fountain
function fit(x, s, px, w, weight = 400) { do x.font = `${weight} ${px--}px ${weight > 400 ? F2 : F}`; while (x.measureText(s).width > w && px > 8); }
function panel(p, w, h, x, y, z, draw, lit = 0.35, ry = 0) { const t = canvas(Math.round(w * 200), Math.round(h * 200), draw), k = add(p, new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: '#fff', emissiveMap: t, emissiveIntensity: lit }), x, y, z, ry); k.castShadow = false; return k; }
function sign(p, s, w, h, x, y, z, bg = '#24346b', fg = '#fff6df') { B(p, w + 0.2, h + 0.2, 0.18, '#f3c64b', x, y, z - 0.1); panel(p, w, h, x, y, z + 0.01, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, s, H * 0.72, W * 0.9); c.fillText(s, W / 2, H * 0.54); }); }
const hatM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide });
const hat = (p, id, x, y, z, s, ry = 0) => { const k = add(p, hatGeo(id), hatM, x, y, z, ry); k.scale.setScalar(s); return k; };

// ---- sky and ground ----
{ const t = canvas(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f86d6'); g.addColorStop(0.36, '#7dc0ee'); g.addColorStop(0.5, '#fbe6c4'); g.addColorStop(1, '#fbe6c4'); c.fillStyle = g; c.fillRect(0, 0, w, h); }); S.add(new T.Mesh(new T.SphereGeometry(300, 24, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, toneMapped: false }))); }
const cloudM = new T.MeshStandardMaterial({ color: '#fff', roughness: 1, fog: false, emissive: '#ffe9d2', emissiveIntensity: 0.35 });
for (const [x, y, z, s] of [[-70, 52, -130, 9], [30, 62, -150, 11], [95, 46, -120, 8], [-120, 44, -90, 8]]) for (let i = 0; i < 6; i++) { const k = new T.Mesh(new T.IcosahedronGeometry(s * rnd(0.6, 1.05), 3), cloudM); k.position.set(x + (i - 2.5) * s * 0.95, y + rnd(-1, 2), z); k.scale.y = 0.6; S.add(k); }
{ const t = canvas(2048, 2048, (c, w) => { c.fillStyle = '#b99a7c'; c.fillRect(0, 0, w, w); const m = w / 2; for (let r = 10, i = 0; r < m * 1.42; r += 21, i++) { const n = Math.max(8, Math.round(r * 6.283 / 30)), band = r > 330 && r < 375 || r > 760 && r < 800; for (let k = 0; k < n; k++) { const a = (k + (i & 1) / 2) / n * 6.283, d = 6.283 / n * 0.45, l = band ? 50 + rnd(-4, 4) : 72 + rnd(-6, 6); c.fillStyle = `hsl(${band ? 14 : 32},${band ? 42 : 32}%,${l}%)`; c.beginPath(); c.arc(m, m, r + 18, a - d, a + d); c.arc(m, m, r, a + d, a - d, true); c.fill(); } } });
  const g = add(S, new T.CircleGeometry(30, 96).rotateX(-PI / 2), new T.MeshStandardMaterial({ map: t, roughness: 0.9 })); g.castShadow = false; add(S, new T.CircleGeometry(200, 64).rotateX(-PI / 2), '#8fbf62', 0, -0.05, 0).castShadow = false; }

// ---- fountain with the pigeon statue ----
const water = new T.MeshStandardMaterial({ color: '#4fc3e8', roughness: 0.08, metalness: 0.1, emissive: '#1d8fc0', emissiveIntensity: 0.35 });
{ const g = G(); const ring = new T.LatheGeometry([[3.7, 0], [4.3, 0], [4.3, 0.55], [4.4, 0.6], [4.4, 0.78], [3.7, 0.78], [3.7, 0]].map(p => new T.Vector2(...p)), 56); add(g, ring, '#efe3cf'); add(g, new T.CircleGeometry(3.72, 48).rotateX(-PI / 2), water, 0, 0.6, 0).castShadow = false;
  C(g, 0.75, 1.05, 1.7, '#efe3cf', 0, 0.85, 0); add(g, new T.LatheGeometry([[0, 0], [0.8, 0], [2, 0.42], [2.05, 0.56], [1.9, 0.52], [0, 0.4]].map(p => new T.Vector2(...p)), 48), '#efe3cf', 0, 1.6, 0); add(g, new T.CircleGeometry(1.85, 40).rotateX(-PI / 2), water, 0, 2.08, 0);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, pts = []; for (let k = 0; k <= 8; k++) { const q = k / 8; pts.push(new T.Vector3(Math.sin(a) * (1.95 + q * 1.1), 2.1 + q * 0.5 - q * q * 2, Math.cos(a) * (1.95 + q * 1.1))); } add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, 0.05, 6), new T.MeshStandardMaterial({ color: '#d9f4ff', transparent: true, opacity: 0.75, roughness: 0.1 })).castShadow = false; }
  C(g, 0.6, 0.7, 0.5, '#efe3cf', 0, 2.3, 0); sign(g, 'GUGU', 1.7, 0.5, 0, 2.38, 0.78, '#8d1c2d'); }

// ---- dovecote portals ----
const doorTex = canvas(256, 256, (c, w) => { const g = c.createRadialGradient(128, 128, 6, 128, 128, 128); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#bff6ff'); g.addColorStop(1, '#19a7e0'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 7; for (let k = 0; k < 3; k++) { c.beginPath(); for (let a = 0; a < 9; a += 0.1) c.lineTo(128 + Math.cos(a + k * 2.1) * a * 14, 128 + Math.sin(a + k * 2.1) * a * 14); c.stroke(); } });
const doorM = new T.MeshStandardMaterial({ map: doorTex, emissive: '#fff', emissiveMap: doorTex, emissiveIntensity: 0.75 });
function portal(a, r, w, h, c, roof, name, note, holes, ready) {
  const g = G(Math.sin(a) * r, -Math.cos(a) * r, -a); C(g, 0.35, 0.5, 1, '#8f5f3a', -w * 0.32, 0.5, -0.4); C(g, 0.35, 0.5, 1, '#8f5f3a', w * 0.32, 0.5, -0.4);
  B(g, w, h, 2.6, c, 0, h / 2 + 0.1, -1.1); for (let y = 0.8; y < h; y += 0.75) B(g, w + 0.04, 0.05, 2.64, '#00000', 0, y, -1.1).material = mat(c, { roughness: 1, color: new T.Color(c).multiplyScalar(0.72).getStyle() });
  const L = Math.hypot(w / 2 + 0.55, w * 0.42), an = Math.atan2(w * 0.42, w / 2 + 0.55); for (const s of [-1, 1]) { const k = B(g, L + 0.15, 0.28, 3.5, roof, s * (w / 4 + 0.22), h + w * 0.21 - 0.03, -1.1); k.rotation.z = -s * an; }
  const tri = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, w * 0.4)]); add(g, new T.ExtrudeGeometry(tri, { depth: 2.6, bevelEnabled: false }), c, 0, h + 0.05, -2.4);
  for (const [x, y, q] of holes) { add(g, new T.TorusGeometry(q, 0.15, 12, 40), '#f3c64b', x, y, 0.22); add(g, new T.CircleGeometry(q, 40), doorM, x, y, 0.215).castShadow = false; }
  const l = new T.PointLight('#5fd4ff', 14, 9); l.position.set(0, 1.8, 2); g.add(l);
  sign(g, name, w * 0.86, 0.85, 0, h - 0.35, 0.36, '#24346b');
  const pad = C(g, w * 0.42, w * 0.42, 0.14, '#f7ecd6', 0, 0.07, 3.1, 48); add(g, new T.TorusGeometry(w * 0.42, 0.09, 10, 56).rotateX(PI / 2), glow(ready ? '#7dff8a' : '#ffd24a', 1.1), 0, 0.15, 3.1);
  const t = panel(g, 2.6, 0.95, 0, h + w * 0.42 + 0.95, 0.2, (x, W, H) => { x.fillStyle = '#1b2036'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.fillStyle = ready ? '#8dff98' : '#ffd96a'; fit(x, note[0], 84, W * 0.9); x.fillText(note[0], W / 2, 88); x.fillStyle = '#fff'; fit(x, note[1], 54, W * 0.9, 600); x.fillText(note[1], W / 2, 158); }, 0.7); return g;
}
portal(-0.62, 17.5, 3.4, 3.7, '#f2b134', '#b3463a', 'Solo', ['Play now', '1 player + bots'], [[0, 1.65, 1.05]], 1);
portal(-0.22, 17.5, 4.3, 4, '#4fb5a5', '#24346b', 'Duo', ['1 / 2', 'Waiting for 1 more'], [[-1, 1.6, 0.86], [1, 1.6, 0.86]], 0);
portal(0.22, 17.5, 4.8, 4.5, '#e8705a', '#5a2d53', 'Squad', ['4 / 6', 'Starts in 9'], [[0, 1.75, 1.25]], 1);
portal(0.66, 18, 5.8, 6.6, '#7e6bc9', '#e0a22b', 'Big Flock', ['11 / 16', 'Starts in 14'], [[0, 1.85, 1.4], [-1.6, 4.4, 0.5], [0, 4.4, 0.5], [1.6, 4.4, 0.5]], 1);

// ---- shops ----
function shop(x, z, ry, c, trim, name, a1, a2, top) {
  const g = G(x, z, ry), w = 7; B(g, w, 5, 4.5, c, 0, 2.5, -2.25); B(g, w + 0.5, 0.4, 5, trim, 0, 5.1, -2.25); B(g, w + 0.1, 0.5, 4.6, trim, 0, 0.25, -2.25);
  for (const s of [-1, 1]) { B(g, 2.2, 2, 0.12, '#fff3da', s * 2, 1.75, 0.02); const k = add(g, new T.PlaneGeometry(1.95, 1.75), glow('#ffdf9c', 0.55), s * 2, 1.75, 0.09); k.castShadow = false; B(g, 2.2, 0.16, 0.8, trim, s * 2, 0.8, 0.38); }
  B(g, 1.4, 2.7, 0.14, trim, 0, 1.4, 0.03); add(g, new T.PlaneGeometry(1, 1.9), glow('#ffdf9c', 0.5), 0, 1.6, 0.11); 
  for (let i = 0; i < 10; i++) { const k = B(g, w / 10 + 0.005, 0.08, 1.7, i & 1 ? a1 : a2, -w / 2 + (i + 0.5) * w / 10, 3.05, 0.75); k.rotation.x = 0.38; }
  sign(g, name, 5.2, 0.95, 0, 4.15, 0.14, trim); top(g); return g;
}
shop(...at(-1.54, 20), '#f4d9b8', '#8d1c2d', 'Hat Shop', '#d8433a', '#fff4e2', g => { hat(g, 'joben', 0, 5.3, -2, 9, 0.3); hat(g, 'coroana', -2.35, 0.9, 0.42, 1.9); hat(g, 'bucatar', -1.55, 0.9, 0.42, 1.6); hat(g, 'vrajitor', 1.6, 0.9, 0.42, 1.8); hat(g, 'paie', 2.45, 0.9, 0.42, 1.5); });
shop(...at(-1.97, 20.5), '#bfe0d6', '#1f5c63', 'Optics', '#2f9d93', '#f3fffb', g => { for (const s of [-1, 1]) { add(g, new T.TorusGeometry(0.95, 0.17, 14, 40), '#1d1f2a', s * 1.25, 6.5, -1.2); add(g, new T.CircleGeometry(0.95, 36), new T.MeshStandardMaterial({ color: '#ff9d45', roughness: 0.12, metalness: 0.35, side: 2 }), s * 1.25, 6.5, -1.2); } B(g, 0.7, 0.17, 0.17, '#1d1f2a', 0, 6.65, -1.2); for (const [x, c] of [[-2.5, '#e8303a'], [-1.6, '#2f7bff'], [1.6, '#2fc25a'], [2.5, '#1d1f2a']]) for (const s of [-1, 1]) add(g, new T.TorusGeometry(0.15, 0.04, 8, 20), c, x + s * 0.18, 1.12, 0.5); });
const banana = (p, s, x, y, z, rz) => { const pts = []; for (let i = 0; i <= 10; i++) { const a = -1.1 + i * 0.22; pts.push(new T.Vector3(Math.sin(a), -Math.cos(a), 0)); } const c = new T.CatmullRomCurve3(pts), k = add(p, new T.TubeGeometry(c, 24, 0.21, 10), '#ffd23b', x, y, z); k.scale.setScalar(s); k.rotation.z = rz; for (const q of [0, 10]) { const e = new T.Mesh(new T.SphereGeometry(0.21, 10, 8), mat(q ? '#7a5a22' : '#c9a02c')); e.position.copy(pts[q]); e.scale.setScalar(0.95); k.add(e); } return k; };
shop(...at(1.62, 20), '#e9c3a5', '#5b3a6e', 'Armory', '#7d55a0', '#fff4e2', g => { banana(g, 1.9, 0, 7.4, -1.6, 0.5); banana(g, 0.4, -2.2, 1.35, 0.5, 0.2); B(g, 0.8, 0.26, 0.2, '#38b6ff', 1.7, 1.25, 0.5); B(g, 0.2, 0.4, 0.2, '#ff7a2f', 1.45, 1.05, 0.5); C(g, 0.16, 0.16, 0.3, '#ff7a2f', 1.8, 1.5, 0.5); B(g, 0.7, 0.24, 0.18, '#f3c64b', 2.6, 1.25, 0.5); B(g, 0.18, 0.38, 0.18, '#d9a52b', 2.4, 1.05, 0.5); });
shop(...at(2.05, 20.5), '#c5d3ec', '#24346b', 'Gadget Lab', '#3b6fd1', '#f2f7ff', g => { C(g, 0.16, 0.26, 1.6, '#69728a', 0, 6, -2); const d = add(g, new T.SphereGeometry(1.5, 30, 14, 0, 6.3, 0, 1.05), mat('#f4f6fb', { side: 2 }), 0, 7.2, -1.4); d.rotation.x = -2.2; d.position.z = -2.6; const r = C(g, 0.05, 0.05, 1.3, '#e8303a', 0, 7.25, -1.2); r.rotation.x = 0.95; add(g, new T.SphereGeometry(0.17, 14, 10), glow('#ff4b4b'), 0, 7.65, -0.65); C(g, 0.25, 0.25, 0.4, '#e8303a', -2.4, 1.1, 0.5); add(g, new T.SphereGeometry(0.28, 16, 12), '#2f9d93', -1.6, 1.15, 0.5); B(g, 0.6, 0.45, 0.2, '#2a2e37', 1.7, 1.12, 0.5); add(g, new T.PlaneGeometry(0.48, 0.32), glow('#59ff8b', 1), 1.7, 1.12, 0.62); C(g, 0.2, 0.3, 0.5, '#9aa3b5', 2.5, 1.12, 0.5); });

// ---- award boards ----
function board(x, z, ry, title, sub, rows, col) { const g = G(x, z, ry); for (const s of [-1, 1]) C(g, 0.14, 0.18, 1.6, '#5d3a24', s * 1.75, 0.6, -0.1); B(g, 4.3, 4.5, 0.3, '#5d3a24', 0, 3.2, -0.17); B(g, 4.7, 0.3, 0.7, col, 0, 5.55, -0.1); panel(g, 4, 4.2, 0, 3.2, 0, (c, W, H) => { c.fillStyle = '#fbf1da'; c.fillRect(0, 0, W, H); c.fillStyle = col; c.fillRect(0, 0, W, 210); c.fillStyle = '#fff'; c.textAlign = 'center'; fit(c, title, 104, W * 0.92); c.fillText(title, W / 2, 112); fit(c, sub, 52, W * 0.9, 600); c.fillText(sub, W / 2, 178); rows.forEach(([n, v], i) => { const y = 290 + i * 116; if (i & 1) { c.fillStyle = '#f2e2bd'; c.fillRect(0, y - 74, W, 116); } c.fillStyle = ['#e0a22b', '#98a2b3', '#b9723f'][i] || '#d9cba8'; c.beginPath(); c.arc(66, y - 16, 38, 0, 7); c.fill(); c.fillStyle = i < 3 ? '#fff' : '#5d3a24'; c.font = `400 44px ${F}`; c.textAlign = 'center'; c.fillText(i + 1, 66, y + 1); c.fillStyle = '#3a2a20'; c.textAlign = 'left'; fit(c, n, 64, W - 330, 700); c.fillText(n, 126, y + 2); c.textAlign = 'right'; c.font = `700 64px ${F2}`; c.fillText(v, W - 34, y + 2); }); }, 0.3); }
board(...at(-0.91, 18.6), 'Best Actor', 'Most convincing pigeon', [['CooCooMax', '128'], ['FeatherFay', '117'], ['SirPecksalot', '96'], ['BreadThief', '81'], ['NotAPigeon', '77']], '#8d1c2d');
board(...at(-1.17, 18.6), 'Sharpest Eye', 'Most agents found', [['HawkEyeHana', '542'], ['WingItWill', '498'], ['CooCooMax', '455'], ['PlazaPete', '390'], ['Beaky', '371']], '#24346b');
board(...at(0.99, 18.6), 'Deep Cover', 'Rounds never exposed', [['StillStella', '64'], ['NotAPigeon', '59'], ['Crumbs', '51'], ['FeatherFay', '47'], ['QuietQuill', '40']], '#1f5c63');
board(...at(1.25, 18.6), 'Top Supporters', 'Thank you!', [['GoldenGus', '5,000'], ['PlazaPete', '2,400'], ['Crumbs', '1,000'], ['Beaky', '800'], ['WingItWill', '500']], '#a8741a');

// ---- pigeon school ----
{ const g = G(...at(-2.46, 17.5)); for (const s of [-1, 1]) B(g, 0.2, 3.4, 0.2, '#8f5f3a', s * 1.9, 1.7, 0); B(g, 4.2, 2.5, 0.2, '#8f5f3a', 0, 2.5, 0); panel(g, 3.9, 2.2, 0, 2.5, 0.12, (c, W, H) => { c.fillStyle = '#2d5a48'; c.fillRect(0, 0, W, H); c.fillStyle = '#fdfbe9'; c.textAlign = 'center'; fit(c, 'Pigeon School', 100, W * 0.88); c.fillText('Pigeon School', W / 2, 125); ['1. Walk   2. Peck   3. Coo', 'Spot the fake!'].forEach((s, i) => { fit(c, s, 62, W * 0.86, 600); c.fillText(s, W / 2, 245 + i * 95); }); }, 0.25);
  for (const x of [-3, 3]) { C(g, 0.06, 0.06, 1.5, '#8f5f3a', x, 0.75, 1.2); const k = C(g, 0.6, 0.6, 0.1, '#fff', x, 1.8, 1.2); k.rotation.x = PI / 2; for (const [r, c] of [[0.42, '#e8303a'], [0.24, '#ffffff'], [0.1, '#e8303a']]) { const q = C(g, r, r, 0.03, c, x, 1.8, 1.26 + (0.6 - r) * 0.05); q.rotation.x = PI / 2; } } }

// ---- town, trees, lamps ----
const pal = ['#e8b48c', '#f0d3a2', '#d98c72', '#c9d6cf', '#e7c6b5', '#b9c7dd'], rf = ['#a34e3b', '#8a4034', '#6d5563'];
for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + 0.12; if (Math.abs(Math.abs(a - PI)) < 0.35) continue; const r = 36 + rnd(0, 4), h = rnd(8, 15), w = rnd(7, 9), g = G(Math.sin(a) * r, -Math.cos(a) * r, -a), c = pal[i % 6]; B(g, w, h, 6, c, 0, h / 2, -3); const cone = add(g, new T.ConeGeometry(w * 0.76, 3.4, 4, 1).rotateY(PI / 4).toNonIndexed(), mat(rf[i % 3], { flatShading: true }), 0, h + 1.6, -3); cone.scale.z = 0.8; for (let y = 2.6; y < h - 1; y += 2.5) for (const x of [-0.3, 0, 0.3]) { B(g, 1.25, 1.65, 0.16, '#fff3dd', x * w, y, 0.02); add(g, new T.PlaneGeometry(0.95, 1.35), rnd() > 0.65 ? glow('#ffd98a', 0.5) : mat('#5b8298', { roughness: 0.25 }), x * w, y, 0.12).castShadow = false; } }
const tree = (x, z, s) => { const g = G(x, z); C(g, 0.2 * s, 0.32 * s, 2.6 * s, '#7a5136', 0, 1.3 * s, 0, 10); for (const [a, b, c, r] of [[0, 3.5, 0, 1.5], [0.95, 2.9, 0.3, 1.05], [-0.9, 3, -0.3, 1.1], [0.1, 4.5, 0.1, 1.05], [-0.2, 2.9, 0.95, 0.95]]) add(g, new T.IcosahedronGeometry(r * s, 1), mat(['#6fae45', '#86c152', '#5b9a3f'][Math.round(rnd(0, 2))], { flatShading: true }), a * s, b * s, c * s); C(g, 1.2, 1.3, 0.5, '#efe3cf', 0, 0.25, 0); };
for (const [x, z, s] of [[-25, -14, 1.5], [25, -14, 1.5], [-26, 1.4, 1.2], [26, 1.4, 1.2], [-24.5, 15.5, 1.3], [24.5, 15.5, 1.3], [-5.8, -24, 1.5], [6.2, -25, 1.6], [-17.5, -20, 1.5], [-15, 22, 1.5], [15, 22, 1.5]]) tree(x, z, s);
const lamps = [at(-1.32, 19.6), at(1.4, 19.6), at(-2.25, 19.6), at(2.33, 19.6)]; for (const [x, z] of lamps) { const g = G(x, z); C(g, 0.1, 0.14, 8, '#2b3040', 0, 4, 0, 12); C(g, 0.35, 0.4, 0.3, '#2b3040', 0, 0.15, 0, 12); add(g, new T.SphereGeometry(0.36, 18, 14), glow('#ffe2a0', 1.1), 0, 8.2, 0); }
const bulbs = ['#ff6b5e', '#ffd24a', '#6fe08a', '#66c8ff']; [[0, 1], [2, 3]].forEach(([a, b]) => { const p = lamps[a], q = lamps[b]; for (let i = 0; i <= 44; i++) { const t = i / 44; add(S, new T.SphereGeometry(0.13, 10, 8), glow(bulbs[i % 4], 0.9), p[0] + (q[0] - p[0]) * t, 8 - Math.sin(t * PI) * 0.9, p[1] + (q[1] - p[1]) * t).castShadow = false; } });
for (const a of [0.8, 2.35, 3.93, 5.5]) { const g = G(Math.sin(a) * 6.6, Math.cos(a) * 6.6, a); B(g, 2.2, 0.12, 0.6, '#a5693e', 0, 0.55, 0); B(g, 2.2, 0.5, 0.1, '#a5693e', 0, 1, -0.3); for (const s of [-0.9, 0.9]) B(g, 0.12, 0.55, 0.55, '#2b3040', s, 0.27, 0); }

// ---- blocky avatars ----
function avatar(x, z, ry, name, skin, shirt, pants, h, o = {}) {
  const g = G(x, z, ry); g.position.y = o.y || 0; const leg = o.sit ? 0 : 0.9; for (const s of [-1, 1]) { const k = B(g, 0.4, 0.9, 0.42, pants, s * 0.215, 0.45, 0); k.geometry.translate(0, -0.42, 0); k.position.y = 0.87; k.rotation.x = s * (o.walk || 0) * 0.55; }
  B(g, 0.86, 0.9, 0.44, shirt, 0, 1.35, 0); for (const s of [-1, 1]) { const k = B(g, 0.38, 0.88, 0.4, shirt, s * 0.615, 1.35, 0); k.geometry.translate(0, -0.36, 0); k.position.y = 1.71; k.rotation.x = -s * (o.walk || 0) * 0.5 - (o.wave && s > 0 ? 2.7 : 0); k.rotation.z = o.wave && s > 0 ? 0.25 : 0; const hd = new T.Mesh(box(0.385, 0.2, 0.405), mat(skin)); hd.position.y = -0.73; hd.castShadow = true; k.add(hd); }
  B(g, 0.6, 0.56, 0.56, skin, 0, 2.1, 0); for (const s of [-1, 1]) add(g, new T.SphereGeometry(0.045, 10, 8), '#1d1f2a', s * 0.13, 2.16, 0.28); const m = add(g, new T.TorusGeometry(0.1, 0.018, 6, 14, PI), '#1d1f2a', 0, 2.06, 0.285); m.rotation.z = PI; if (h) hat(g, h, 0, 2.36, 0, 2.1);
  if (name) { const t = canvas(512, 96, (c, W, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, name, 58, W * 0.94); c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,24,40,.85)'; c.strokeText(name, W / 2, H / 2); c.fillStyle = '#fff'; c.fillText(name, W / 2, H / 2); }), k = new T.Sprite(new T.SpriteMaterial({ map: t, toneMapped: false })); k.scale.set(2.3, 0.43, 1); k.position.y = h ? 3.15 : 2.72; g.add(k); }
}
avatar(1.3, 13.6, PI, '', '#f2c49b', '#2f7bff', '#2b3040', 'fedora', { walk: 0.8 });
avatar(-2.6, 10, 2.5, 'FeatherFay', '#a86f48', '#ffd24a', '#8d1c2d', 'bereta', { wave: 1 }); avatar(-4, 8.7, 0.9, 'PlazaPete', '#f0c8a0', '#2fc25a', '#3b4a73', 'paie');
avatar(-5.6, -11, PI + 0.3, 'Sunny', '#8a5636', '#ff7a2f', '#2b3040', 'marinar', { walk: 0.7 }); avatar(2.9, -13.4, PI, 'WingItWill', '#f2c49b', '#e8303a', '#fff', 'pilot'); avatar(4.6, -13.6, PI + 0.4, 'Crumbs', '#c98d62', '#7e6bc9', '#2b3040', 'caciula'); avatar(3.4, -12.2, 2.9, 'Beaky', '#7a4a30', '#fff', '#2f7bff', 'coroana', { wave: 1 });
avatar(9.8, -12, 2.6, 'GoldenGus', '#f2c49b', '#f3c64b', '#6a5145', 'joben'); avatar(8.6, -10.8, 2.4, '', '#a86f48', '#4fb5a5', '#3b4a73', 'mos', { walk: 0.8 }); avatar(11, -10.5, 2.8, '', '#f0c8a0', '#ff6b9d', '#2b3040', 'vrajitor');
avatar(-15.6, 0.4, -1.5, 'BreadThief', '#c98d62', '#66c8ff', '#6d5563', 'bucatar'); avatar(15.2, 7.4, 1.9, 'QuietQuill', '#8a5636', '#2b3040', '#8d1c2d', 'detectiv'); avatar(6.2, -6.6, -2.6, 'StillStella', '#f2c49b', '#ff9d45', '#1f5c63', 'coif', { walk: 0.6 }); avatar(-9.4, -10.6, 3.3, '', '#f0c8a0', '#86c152', '#3b4a73', '');
avatar(-9.3, 11.6, 0.7 + PI, 'NewBird', '#f0c8a0', '#66c8ff', '#3b4a73', '');

// ---- winners' podium ----
{ const a = 2.5, r = 17.5, g = G(...at(a, r)); [[0, 1.5, '#f3c64b', '1'], [-1.9, 1.05, '#c3cad6', '2'], [1.9, 0.75, '#cf8a52', '3']].forEach(([x, h, c, n]) => { B(g, 1.8, h, 1.8, c, x, h / 2, 0); panel(g, 0.7, 0.6, x, h / 2, 0.91, (k, W, H) => { k.fillStyle = c; k.fillRect(0, 0, W, H); k.fillStyle = '#3a2a20'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `400 110px ${F}`; k.fillText(n, W / 2, H * 0.55); }, 0.1); });
  for (const s of [-1, 1]) B(g, 0.2, 6.2, 0.2, '#5d3a24', s * 3.2, 3.1, -1); sign(g, 'Agents of the Day', 5.8, 0.9, 0, 5.75, -0.9, '#8d1c2d');
  const put = (x, y, ...o) => { const [gx, gz, ry] = at(a, r), px = gx + Math.cos(ry) * x, pz = gz - Math.sin(ry) * x; avatar(px, pz, ry, ...o, { y, wave: 1 }); }; put(0, 1.5, 'CooCooMax', '#c98d62', '#e8303a', '#2b3040', 'coroana'); put(-1.9, 1.05, 'HawkEyeHana', '#f2c49b', '#2f9d93', '#2b3040', 'pilot'); put(1.9, 0.75, 'SirPecksalot', '#8a5636', '#ffd24a', '#6d5563', 'joben'); }

// ---- pigeons ----
const flock = new FlockMesh(S, 80), birds = []; const bird = (x, z, o = {}) => birds.push({ x, z, y: 0, gy: 0, yaw: rnd(0, 6.28), scale: 0.72, color: Math.floor(rnd(0, 8)), ring: rnd() > 0.5 ? 1 + Math.floor(rnd(0, 4)) : 0, seed: rnd(), peck: rnd() > 0.55 ? rnd(0.6, 1) : 0, ...o });
birds.push({ x: 0, y: 2.55, gy: 2.55, z: 0, yaw: 0.35, scale: 2.7, color: 0, ring: 2, seed: 0.3, hatOn: 1, hat: 'fedora' });
for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), r = rnd(5.1, 9.6); bird(Math.sin(a) * r, Math.cos(a) * r); } for (let i = 0; i < 9; i++) bird(rnd(3.5, 7), rnd(9, 12.6)); for (let i = 0; i < 5; i++) { const a = i * 1.1 + 0.3; bird(Math.sin(a) * 4.05, Math.cos(a) * 4.05, { y: 0.78, gy: 0.78, peck: 0 }); }
for (let i = 0; i < 7; i++) bird(-7 + i * 2.1 + rnd(-0.5, 0.5), -4 + rnd(-3, 3), { y: 6.6 + rnd(0, 2.4), flap: 1, flapT: rnd(0, 6), yaw: 1.2, peck: 0, color: i });

window.shot = (p, t, fov = 50) => { cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(...p); cam.lookAt(...t); flock.update(birds, null, 1.3); R.render(S, cam); return R.info.render.triangles; };
shot([1.5, 5.6, 21.5], [0, 2.7, 0], 58); window.ready = 1;
