// Efecte: pene, fum, scântei, trasoare, pâine, valize, grenade, dosare și pălării căzute.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, box, hex } from './geo.js';
import { signMaterial, NOISE, clock } from './look.js';
import { hatGeo, hatMaterial, uv, PIELE, AUR, CORDON, BUMBAC, MATASE } from './palarii.js';

const N = 240, P = 300, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color(), UP = new T.Vector3(0, 1, 0), R = Math.random;
const M = (g, m) => { g.userData.mat = m; return g; }, put = (g, x, y, z) => g.translate(x, y, z), cache = {}, once = (k, f) => cache[k] ||= f();

// o cutie îmbrăcată în țesătură: fiecare față își ia desenul din planul ei
const skin = (g, k = 4) => { const p = g.attributes.position, n = g.attributes.normal, o = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); o[i * 2] = k * (x > y && x > z ? p.getZ(i) : p.getX(i)); o[i * 2 + 1] = k * (y > x && y > z ? p.getZ(i) : -p.getY(i)); } g.setAttribute('hU', new T.BufferAttribute(o, 2)); return g; };
const suitcase = () => once('case', () => { // geamantan de piele, cu curele și alamă
  const p = [], add = (g, x, y, z, c, m = PIELE) => p.push(M(paint(put(g.attributes.hU ? g : skin(g), x, y, z), c), m)), B = '#b98f45';
  add(box(1.02, 0.66, 0.42, 0.07), 0, 0.36, 0, '#6b3a1f'); add(box(1.03, 0.022, 0.432, 0.01), 0, 0.45, 0, '#2c170d'); add(box(1.026, 0.012, 0.426, 0.004), 0, 0.12, 0, '#4d2814');
  for (const x of [-0.3, 0.3]) { add(box(0.072, 0.684, 0.448, 0.024), x, 0.36, 0, '#3f2111'); for (const y of [0.5]) { add(uv(new T.TorusGeometry(0.042, 0.007, 6, 4).rotateZ(Math.PI / 4), 1, 1), x, y, 0.229, B, AUR); add(box(0.006, 0.055, 0.008, 0.002), x, y, 0.232, B, AUR); } for (let i = 0; i < 4; i++) add(uv(new T.CylinderGeometry(0.005, 0.005, 0.004, 8).rotateX(Math.PI / 2), 1, 1), x, 0.4 - i * 0.045, 0.2255, '#120a06'); }
  for (const x of [-1, 1]) for (const y of [0.075, 0.645]) for (const z of [-1, 1]) { const g = new T.SphereGeometry(0.082, 14, 10); g.scale(1, 1, 0.9); add(uv(g, 2, 2), x * 0.442, y + (y < 0.3 ? 0.03 : -0.03), z * 0.145, '#4a2613'); add(uv(new T.SphereGeometry(0.0095, 8, 6), 1, 1), x * 0.455, y + (y < 0.3 ? 0.03 : -0.03), z * 0.219, B, AUR); }
  for (const x of [-0.13, 0.13]) { add(box(0.085, 0.055, 0.012, 0.004), x, 0.455, 0.216, B, AUR); add(uv(new T.CylinderGeometry(0.011, 0.011, 0.012, 12).rotateX(Math.PI / 2), 1, 1), x, 0.452, 0.224, '#7c5c28', AUR); add(uv(new T.TorusGeometry(0.018, 0.0045, 6, 16), 1, 1), x * 0.95, 0.705, 0, B, AUR); }
  const h = new T.TorusGeometry(0.125, 0.021, 10, 26, Math.PI); h.scale(1, 0.62, 1.25); add(uv(h, 4, 1), 0, 0.708, 0, '#3f2111'); return merge(p, { hU: [2, 0] });
});
const chute = () => once('chute', () => { // parașută de mătase: 16 fâșii umflate între cusături, sfori subțiri și chingi
  const p = [], G = 16, da = 6.2832 / G, U = [0, 0.05, 0.22, 0.5, 0.78, 0.95, 1], V = 12, c = new T.Color(), cord = (a, b, r, k, m = CORDON) => { const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r, r, L, 4, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); p.push(M(paint(put(uv(g, 1, L * 9), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), k), m)); };
  const pt = (i, u, t) => { const w = Math.max(0, Math.sin(u * 3.1416)), th = 0.09 + t * 1.4, an = (i + u) * da, b = w ** 0.8 * 0.1 * Math.sin(th), r = Math.sin(th) * 1.46 * Math.cos(da / 2) / Math.cos((u - 0.5) * da) + b * Math.sin(th); return new T.Vector3(Math.sin(an) * r, 2.42 + Math.cos(th) * 1.08 + b * Math.cos(th) + t ** 7 * w * 0.09, Math.cos(an) * r); };
  for (let i = 0; i < G; i++) { const P = [], C = [], H = [], I = [], w = U.length; for (let a = 0; a <= V; a++) U.forEach((u, k) => { const t = a / V; P.push(...pt(i, u, t).toArray()); c.set(i & 1 ? '#a3211c' : '#d8d0be').multiplyScalar((k === 0 || k === w - 1 ? 0.62 : 1) * (a === V ? 0.7 : 1)); C.push(c.r, c.g, c.b); H.push(u * 1.6, t * 5); if (a < V && k < w - 1) { const o = a * w + k; I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('hU', new T.Float32BufferAttribute(H, 2)); g.setIndex(I); g.computeVertexNormals(); p.push(M(g, MATASE)); cord(pt(i, 0, 1), new T.Vector3(Math.sin(i * da) * 0.03 + (Math.sin(i * da) >= 0 ? 0.09 : -0.09), 1.12, Math.cos(i * da) * 0.03), 0.0055, '#c9c0ab'); }
  for (const x of [-1, 1]) { cord(new T.Vector3(x * 0.09, 1.13, 0), new T.Vector3(x * 0.3, 0.7, 0.05), 0.013, '#5b5640'); cord(new T.Vector3(x * 0.09, 1.13, 0), new T.Vector3(x * 0.3, 0.7, -0.05), 0.013, '#5b5640'); p.push(M(paint(put(uv(new T.TorusGeometry(0.022, 0.006, 6, 14), 1, 1), x * 0.09, 1.125, 0), '#b98f45'), AUR)); } return merge(p, { hU: [2, 0] });
});
const grenade = () => once('nade', () => {
  const p = [], add = (g, x, y, z, c, m) => p.push(M(paint(put(g.attributes.hU ? g : skin(g, 7), x, y, z), c), m)), O = '#39442a', S = '#8d939b', b = new T.SphereGeometry(0.17, 48, 32), a = b.attributes.position;
  for (let i = 0; i < a.count; i++) { const an = Math.atan2(a.getX(i), a.getZ(i)), y = a.getY(i), d = Math.min(Math.abs(Math.sin(an * 4)) * 1.2, Math.abs(Math.sin(y * 34)) * 1.2), k = 1 - 0.075 * (1 - Math.min(1, d * 2.2)) * (Math.abs(y) < 0.14 ? 1 : 0); a.setXYZ(i, a.getX(i) * k * 0.92, y * 1.18, a.getZ(i) * k * 0.92); } b.computeVertexNormals(); add(uv(b, 3, 2), 0, 0, 0, O, PIELE);
  add(uv(new T.CylinderGeometry(0.052, 0.066, 0.075, 20), 1, 1), 0, 0.215, 0, '#6d737c', AUR); add(uv(new T.CylinderGeometry(0.03, 0.036, 0.05, 16), 1, 1), 0, 0.27, 0, S, AUR); add(box(0.036, 0.012, 0.13, 0.004), 0, 0.298, 0.035, '#4a5335', PIELE); const l = box(0.036, 0.25, 0.011, 0.004); l.rotateX(-0.26); add(l, 0, 0.185, 0.135, '#4a5335', PIELE);
  add(uv(new T.TorusGeometry(0.052, 0.0062, 8, 28), 1, 1), -0.095, 0.262, 0, S, AUR); add(uv(new T.CylinderGeometry(0.0045, 0.0045, 0.1, 8).rotateZ(Math.PI / 2), 1, 1), -0.015, 0.275, 0, S, AUR); return merge(p, { hU: [2, 0] });
});
const cracker = () => once('crk', () => { const p = [], add = (g, y, c, m, x = 0) => p.push(M(paint(put(uv(g, 2, 2), x, y, 0), c), m)); add(new T.CylinderGeometry(0.068, 0.068, 0.34, 24), 0, '#9c1f1b', BUMBAC); add(new T.CylinderGeometry(0.0695, 0.0695, 0.06, 24), 0.08, '#c08a2c', CORDON); add(new T.CylinderGeometry(0.0695, 0.0695, 0.02, 24), -0.1, '#c08a2c', CORDON); add(new T.CylinderGeometry(0.05, 0.05, 0.344, 20), 0, '#a8967a', BUMBAC); const f = new T.CylinderGeometry(0.009, 0.009, 0.15, 7, 6); add(f, 0.235, '#cabd9f', CORDON); return merge(p, { hU: [2, 0] }); });
// hârtiile din dosar și felia de pâine, desenate o singură dată
const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const grain = (g, x, y, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${i & 1 ? '60,40,20' : '255,250,235'},${R() * a})`; g.fillRect(x + R() * w, y + R() * h, 1 + R() * 5, 1); } };
const papers = () => once('hartii', () => pic(1024, 1024, g => {
  const F = 'Courier New,Courier,monospace', stamp = (x, y, t, r, z) => { g.save(); g.translate(x, y); g.rotate(r); g.globalAlpha = 0.78; g.strokeStyle = g.fillStyle = '#a5191b'; g.lineWidth = 5; g.font = `700 ${z}px "Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; const w = g.measureText(t).width; g.strokeRect(-w / 2 - 16, -z * 0.78, w + 32, z * 1.12); g.fillText(t, 0, z * 0.08); g.restore(); };
  g.fillStyle = '#e9e5da'; g.fillRect(0, 0, 506, 1024); g.fillStyle = '#c39c62'; g.fillRect(506, 0, 518, 1024); grain(g, 0, 0, 506, 1024, 2600, 0.07); grain(g, 506, 0, 518, 1024, 5200, 0.16);
  g.fillStyle = '#2b2927'; g.font = `700 25px ${F}`; g.fillText('RAPORT NR. 47', 38, 62); g.font = `17px ${F}`; g.fillText('Loc: parcul mare, banca a doua', 38, 96); g.fillText('Ora: 7:40, ceață ușoară', 38, 120); g.fillStyle = '#4a463f'; g.fillRect(330, 34, 140, 170); g.fillStyle = '#b9b3a4'; g.fillRect(337, 41, 126, 156); g.fillStyle = '#4b4a4d'; g.beginPath(); g.ellipse(392, 142, 40, 28, -0.35, 0, 7); g.ellipse(424, 98, 16, 18, 0, 0, 7); g.fill(); g.fillStyle = '#1d1b1c'; g.fillRect(398, 80, 52, 6); g.fillRect(408, 60, 32, 22); g.strokeStyle = '#8e949c'; g.lineWidth = 4; g.beginPath(); g.arc(400, 30, 9, 3.14, 0); g.lineTo(409, 66); g.arc(402, 66, 7, 0, 3.14); g.lineTo(395, 36); g.stroke();
  const W = 'subiectul poartă ochelari negri și nu ciugulește când ciugulește stolul merge des spre fântână se uită peste umăr evită pisica dar nu salută pe nimeni are inel la piciorul stâng și un geamantan ascuns după chioșc'.split(' '); g.fillStyle = '#3b3835'; g.font = `15.5px ${F}`; let k = 3; for (let i = 0; i < 25; i++) { let t = ''; const m = i % 7 === 6 ? 20 : 45; while (t.length < m - 8) { k = (k * 7 + 5) % W.length; t += W[k] + ' '; } if (i % 7 === 3) { g.fillRect(38, 238 + i * 17, 60 + i * 8, 13); t = '               ' + t.slice(0, 28); } g.fillText(t.slice(0, 45), 38, 250 + i * 17); } stamp(330, 640, 'SECRET', -0.2, 44);
  g.fillStyle = '#ece6d6'; g.fillRect(580, 90, 350, 120); g.strokeStyle = '#8a2a24'; g.lineWidth = 3; g.strokeRect(588, 98, 334, 104); g.fillStyle = '#2b2927'; g.font = `700 30px ${F}`; g.fillText('CUIBUL NEGRU', 612, 142); g.font = `20px ${F}`; g.fillText('dosar de urmărire', 612, 176); stamp(765, 400, 'STRICT SECRET', -0.16, 62); g.strokeStyle = 'rgba(70,42,14,.35)'; g.lineWidth = 3; g.strokeRect(520, 8, 492, 690);
}));
const folder = () => once('file', () => { // dosar scăpat pe jos: coperta întredeschisă, foile alunecate afară
  const p = [], foaie = (w, h, u0, u1, v0, v1, f, nx = 10, ny = 8) => { const g = new T.PlaneGeometry(w, h, nx, ny).rotateX(-Math.PI / 2), a = g.attributes.position, b = g.attributes.uv; for (let i = 0; i < b.count; i++) b.setXY(i, u0 + (u1 - u0) * b.getX(i), 1 - (v0 + (v1 - v0) * (1 - b.getY(i)))); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); f(v); a.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); p.push(g); };
  const W = 0.68, H = 0.92, page = [0.004, 0.49, 0.004, 0.692], cov = [0.503, 0.993, 0.004, 0.686], gol = [0.52, 0.98, 0.74, 0.98], turn = (a, x0, z0, y, c = 0) => v => { const x = v.x, z = v.z, r = Math.max(0, x + z - 0.42); v.y = y + c * r * r * 3 + Math.sin(x * 9 + z * 5) * 0.004; v.x = x0 + x * Math.cos(a) + z * Math.sin(a); v.z = z0 - x * Math.sin(a) + z * Math.cos(a); };
  foaie(W, H, ...gol, turn(0, 0, 0, 0.014)); foaie(W, H, ...gol, turn(0, 0, 0, 0.022)); foaie(0.6, 0.85, ...page, turn(0.05, 0.03, 0.02, 0.034, 0.4)); foaie(0.6, 0.85, ...page, turn(-0.16, 0.1, 0.05, 0.044, 0.9)); foaie(0.6, 0.85, ...page, turn(0.7, 0.52, 0.42, 0.016, 0.7)); foaie(0.6, 0.85, ...page, turn(-1.1, -0.62, 0.3, 0.012, 0.3));
  for (const s of [0, 1]) foaie(W, H, ...(s ? cov : gol), v => { const x = v.x + W / 2, a = 0.98 - x * 0.62; v.x = -W / 2 + Math.cos(a) * x - (s ? 0.005 : 0); v.y = 0.028 + Math.sin(a) * x + (s ? 0.004 : 0) + Math.sin(v.z * 4) * 0.006; }, 14, 6);
  const g = merge(p, { uv: [2, 0] }); g.deleteAttribute('mat'); g.deleteAttribute('color'); return g;
});
// umbra de contact de sub un obiect așezat pe jos
const pata = (w, d, a = 0.8) => { const m = new T.Mesh(once('pg', () => new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), once('pm' + a, () => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, map: once('pt' + a, () => pic(64, 64, g => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 32); r.addColorStop(0, `rgba(12,12,13,${a})`); r.addColorStop(0.55, `rgba(12,12,13,${a * 0.42})`); r.addColorStop(1, 'rgba(12,12,13,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); })) }))); m.scale.set(w, 1, d); m.position.y = 0.012; m.renderOrder = 1; return m; };
const crumb = () => { const g = new T.IcosahedronGeometry(0.062, 1), a = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); v.multiplyScalar(1 + 0.3 * Math.sin(v.x * 71 + 1) * Math.sin(v.y * 63 + 2) + 0.24 * Math.sin(v.z * 88)); a.setXYZ(i, v.x, v.y * 0.75, v.z); v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; };
const paperMat = () => once('hartieM', () => signMaterial({ map: papers(), side: T.DoubleSide, roughness: 0.82 }));
const FELIE = g => { g.moveTo(-0.26, -0.25); g.lineTo(0.26, -0.25); g.lineTo(0.27, 0.06); g.bezierCurveTo(0.42, 0.1, 0.38, 0.34, 0.2, 0.32); g.bezierCurveTo(0.08, 0.38, -0.08, 0.38, -0.2, 0.32); g.bezierCurveTo(-0.38, 0.34, -0.42, 0.1, -0.27, 0.06); };
const slice = () => once('slice', () => { const s = new T.Shape(); FELIE(s); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 10 }), a = g.attributes.position, b = g.attributes.uv; for (let i = 0; i < a.count; i++) b.setXY(i, (a.getX(i) + 0.45) / 0.9, 1 - (0.43 - a.getY(i)) / 0.75); return g.rotateX(-Math.PI / 2); });
const breadMat = () => once('paineM', () => signMaterial({ roughness: 0.95, map: pic(512, 430, g => {
  const F = 'rgba(', dot = (x, y, r, q, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * q, a, 0, 7); g.fill(); };
  g.fillStyle = '#8d5524'; g.fillRect(0, 0, 512, 430); for (let i = 0; i < 2600; i++) dot(R() * 512, R() * 430, 1 + R() * 4, 0.6, R() * 3, F + (i % 3 ? '70,34,10,.10)' : '214,158,92,.12)'));
  g.setTransform(512 / 0.9, 0, 0, -430 / 0.75, 256, 0.43 * 430 / 0.75); g.beginPath(); FELIE(g); g.closePath(); g.fillStyle = '#e8d6ac'; g.fill(); g.save(); g.clip();
  for (let i = 0; i < 60; i++) dot((R() - 0.5) * 0.78, R() * 0.64 - 0.27, 0.03 + R() * 0.06, 0.6, R() * 3, F + (i & 1 ? '206,176,118,.10)' : '250,240,212,.12)'));
  for (let i = 0; i < 5200; i++) { const x = (R() - 0.5) * 0.78, y = R() * 0.64 - 0.27, r = 0.0011 + R() ** 7 * 0.012, a = R() * 3, q = 0.45 + R() * 0.5, d = Math.min(1, r * 160); dot(x + r * 0.35, y - r * 0.45, r * 1.15, q, a, 'rgba(255,248,226,.34)'); dot(x, y, r, q, a, F + `${190 - d * 42 | 0},${152 - d * 44 | 0},${92 - d * 36 | 0},${0.34 + d * 0.24})`); }
  for (const [w, c] of [[0.13, 'rgba(204,160,96,.10)'], [0.085, 'rgba(196,142,76,.16)'], [0.05, 'rgba(184,120,58,.26)'], [0.03, 'rgba(160,96,40,.45)'], [0.014, 'rgba(136,78,30,.8)']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); FELIE(g); g.closePath(); g.stroke(); }
  for (let i = 0; i < 900; i++) { const t = R() * 6.283, x = Math.cos(t) * 0.33, y = 0.03 + Math.sin(t) * 0.3; dot(x + (R() - 0.5) * 0.09, y + (R() - 0.5) * 0.09, 0.0015 + R() * 0.004, 0.6, R() * 3, 'rgba(150,92,40,.13)'); } g.restore();
}) }));

const PUFF_V = `attribute vec4 iP,iC;attribute vec2 iS;varying vec2 vU;varying vec4 vC;varying vec2 vS;varying float vY;
void main(){vec4 m=viewMatrix*vec4(iP.xyz,1.);float a=iS.x*37.,c=cos(a),s=sin(a);vec2 p=mat2(c,s,-s,c)*position.xy*iP.w;m.xy+=p;gl_Position=projectionMatrix*m;vU=position.xy;vC=iC;vS=iS;vY=iP.y+p.y*viewMatrix[1][1];}`;
const PUFF_F = `varying vec2 vU;varying vec4 vC;varying vec2 vS;varying float vY;uniform float uT;uniform vec3 uAmb;${NOISE}
void main(){vec2 p=vU*2.;float r=length(p);if(r>1.)discard;vec2 k=p*1.7+vS.x*31.;float n=vn(k+uT*.12)*.6+vn(k*2.6-uT*.2)*.4,g=vS.y,a=mix(smoothstep(1.,.2,r+(.5-n)*.95),pow(max(0.,1.-r),2.2),g)*vC.a*mix(smoothstep(-.05,.5,vY),1.,g);if(a<.004)discard;
vec3 c=mix(vC.rgb*uAmb*(.72+.5*n+.22*p.y),vC.rgb*2.6,g);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-g));}`;

export class FX {
  constructor(scene) {
    this.scene = scene; this.p = []; this.tr = []; this.rings = []; this.hats = []; this.crates = []; this.bombs = []; this.files = []; this.took = []; this.off = 0;
    const g = new T.PlaneGeometry(0.13, 0.4, 2, 7), a = g.attributes.position, c = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 0.2, w = Math.max(0.06, Math.min(1, (1 - y) * 1.6) * Math.min(1, (y + 1.35) * 1.25)), x = a.getX(i) * w; a.setXYZ(i, x + y * y * 0.03, a.getY(i), y * y * 0.07 - Math.abs(x) * 0.45); col.setScalar(Math.abs(x) < 0.004 ? 1.15 : y < -0.6 ? 1.1 : 0.88 + 0.12 * Math.sin(y * 24)).toArray(c, i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
    const I = (geo, mat, n) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; m.setColorAt(0, col.set('#fff')); scene.add(m); return m; };
    this.fe = I(g, new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.75 }), N); this.fe.castShadow = true; this.sh = I(box(0.07, 0.07, 0.07, 0.012), new T.MeshStandardMaterial({ metalness: 0.75, roughness: 0.32 }), 90); this.sh.castShadow = true;
    this.cr = I(crumb(), new T.MeshStandardMaterial({ color: '#d9bd86', roughness: 0.95 }), 120); this.cr.receiveShadow = this.cr.castShadow = true; this.pal = hatMaterial();
    const pg = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1); pg.index = pl.index; pg.setAttribute('position', pl.attributes.position); for (const [k, n] of [['iP', 4], ['iC', 4], ['iS', 2]]) pg.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(P * n), n).setUsage(T.DynamicDrawUsage)); pg.instanceCount = 0;
    this.pu = new T.Mesh(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uT: clock, uAmb: { value: new T.Color(1, 1, 1) } }, vertexShader: PUFF_V, fragmentShader: PUFF_F })); this.pu.frustumCulled = false; this.pu.renderOrder = 8; scene.add(this.pu);
    this.tm = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }); this.tg = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
    this.rg = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.bread = new T.Mesh(slice(), breadMat()); this.bread.castShadow = this.bread.receiveShadow = true; this.bread.visible = false; const bp = pata(0.95, 0.85, 0.6); bp.position.y = -0.018; this.bread.add(bp); scene.add(this.bread);
  }
  light(p) { this.pu.material.uniforms.uAmb.value.setRGB(...p.sun.e).multiplyScalar(0.1).add(new T.Color(...p.sky).multiplyScalar(0.3)); }

  // ---- particule: k 0 pană, 1 fum, 2 bucăți tari ----
  puff(x, y, z, r, c, l, o = {}) { this.p.push({ k: 1, x, y, z, vx: 0, vy: 0, vz: 0, r, c, l, t: 0, g: 0, a: 1, sd: R(), dr: 1.2, ...o }); }
  feathers(x, y, z, n, tint) {
    for (let i = 0; i < n; i++) { const a = R() * 6.28, r = 1 + R() * 3.4; this.p.push({ k: 0, x, y, z, vx: Math.cos(a) * r, vy: 1.6 + R() * 4.2, vz: Math.sin(a) * r, l: 2.6 + R() * 2.2, t: 0, rx: R() * 6, rz: R() * 6, c: tint || ['#c3cad6', '#8d98ab', '#4c5466', '#f1f3f7'][i & 3], s: 0.65 + R() * 0.75 }); }
    for (let i = 0; i < 6; i++) this.puff(x + (R() - 0.5) * 0.5, y + (R() - 0.3) * 0.5, z + (R() - 0.5) * 0.5, 0.7 + R() * 0.5, '#ffffff', 0.45 + R() * 0.35, { a: 0.75, vy: 0.6 });
  }
  smoke(x, y, z, n, c, r = 1) { for (let i = 0; i < n; i++) { const a = R() * 6.28; this.puff(x, y, z, 0.42 * r * (0.7 + R() * 0.7), c, 0.5 + R() * 0.55, { vx: Math.cos(a) * r * R() * 2, vy: (0.2 + R() * 1.1) * r, vz: Math.sin(a) * r * R() * 2, a: 0.8 }); } }
  sparks(x, y, z, n, c, v0 = 5) { for (let i = 0; i < n; i++) { const a = R() * 6.28, r = v0 * (0.4 + R() * 0.8); this.puff(x, y, z, 0.1 + R() * 0.09, c, 0.25 + R() * 0.35, { g: 1, vx: Math.cos(a) * r, vy: R() * v0, vz: Math.sin(a) * r, gr: 9, dr: 2 }); } }
  bits(x, y, z, n, cs, v0 = 3) { for (let i = 0; i < n; i++) { const a = R() * 6.28, r = v0 * (0.3 + R() * 0.7); this.p.push({ k: 2, x, y, z, vx: Math.cos(a) * r, vy: v0 * (0.5 + R() * 0.7), vz: Math.sin(a) * r, l: 2 + R() * 1.5, t: 0, rx: R() * 6, rz: R() * 6, c: cs[i % cs.length], s: 0.5 + R() * 0.9, fl: R() * 0.4 + 0.25 }); } }
  ring(x, y, z, r, c, T0) { const m = new T.Mesh(this.rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: hex(c) } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;uniform vec3 c;void main(){float r=length(u),e=1.-pow(1.-k,2.),w=.02+.05*e,b=smoothstep(e-w*4.,e,r)*smoothstep(e+w,e,r);gl_FragColor=vec4(c*(b*1.4+.16*step(r,e)*(r/max(e,.01)))*(1.-k),1.);}' })); m.position.set(x, y + 0.09, z); m.scale.setScalar(r); m.renderOrder = 3; this.scene.add(m); this.rings.push({ m, t: 0, T: T0 }); }
  boom(x, y, z) {
    this.puff(x, y + 0.6, z, 5.5, '#ffb35c', 0.16, { g: 1 }); for (let i = 0; i < 9; i++) { const a = R() * 6.28; this.puff(x + Math.cos(a) * 0.5, y + 0.4 + R() * 0.6, z + Math.sin(a) * 0.5, 1.5 + R(), i % 3 ? '#ff7a2c' : '#ffc65a', 0.32 + R() * 0.25, { g: 0.85, vy: 1.6, vx: Math.cos(a) * 2, vz: Math.sin(a) * 2 }); }
    for (let i = 0; i < 16; i++) { const a = R() * 6.28; this.puff(x, y + 0.4, z, 1.3 + R() * 1.2, i & 1 ? '#6b6470' : '#8d8690', 1.1 + R() * 0.9, { vx: Math.cos(a) * (1 + R() * 2.4), vy: 0.6 + R() * 1.7, vz: Math.sin(a) * (1 + R() * 2.4), a: 0.75, w: 0.08 }); }
    this.sparks(x, y + 0.4, z, 20, '#ffd27a', 8); this.bits(x, y + 0.3, z, 14, ['#6b6470', '#8a7a68', '#4c4750'], 6); this.ring(x, y, z, 4.6, '#ffb977', 0.45);
  }
  crack(x, y, z) { this.puff(x, y + 0.3, z, 2.8, '#ffe08a', 0.13, { g: 1 }); this.sparks(x, y + 0.2, z, 26, '#ffcf5e', 6.5); this.smoke(x, y + 0.3, z, 9, '#f2f2f5', 1.3); this.bits(x, y + 0.2, z, 12, ['#e23b35', '#f7cf4a', '#ff7a66'], 3.4); this.ring(x, y, z, 8.5, '#ffd98a', 0.6); }
  tin(x, y, z) { this.sparks(x, y, z, 12, '#ffe9b0', 5); this.bits(x, y, z, 18, ['#b9c4d2', '#8b98a9', '#d8323a', '#e8edf3'], 4); this.smoke(x, y, z, 5, '#e9edf2', 0.8); }
  pulse(x, y, z, r, mine) { this.ring(x, y, z, r, mine ? '#4fe0d0' : '#2a8f86', 0.9); if (mine) this.rings.push({ t: -0.22, T: 0.9, late: () => this.ring(x, y, z, r, '#2fb8a8', 0.9) }); }
  tracer(a, b, c = '#ffe9a8') {
    v.set(b.x - a.x, b.y - a.y, b.z - a.z); const d = v.length() || 0.1, m = new T.Mesh(this.tg, this.tm.clone()); m.material.color.set(c); m.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(UP, v.divideScalar(d)); m.scale.set(0.02, d, 0.02); this.scene.add(m); this.tr.push({ m, t: 0.16 });
    this.puff(a.x, a.y, a.z, 1.5, '#ffd27a', 0.07, { g: 1 }); this.puff(a.x + v.x * 0.2, a.y, a.z + v.z * 0.2, 0.55, '#fff6d8', 0.06, { g: 1 }); this.puff(a.x, a.y + 0.05, a.z, 0.4, '#e9e6e2', 0.6, { a: 0.5, vy: 0.7, vx: v.x, vz: v.z }); this.puff(b.x, b.y, b.z, 0.5, '#e6dccd', 0.45, { a: 0.7, vy: 0.4 }); this.sparks(b.x, b.y, b.z, 4, '#ffdf9a', 2.6);
    this.p.push({ k: 2, x: a.x - v.x * 0.4, y: a.y + 0.05, z: a.z - v.z * 0.4, vx: v.z * 1.6, vy: 2.6, vz: -v.x * 1.6, l: 3, t: 0, rx: R() * 6, rz: 0, c: '#e0a93e', s: 0.62, fl: 0.4 });
  }

  // ---- obiecte ----
  setCrumbs(c) {
    this.bread.visible = !!c; if (!c) { this.cr.count = 0; return; } this.bread.position.set(c.x, 0.03, c.z); this.bread.rotation.y = R() * 6;
    for (let i = 0; i < 120; i++) { const a = R() * 6.28, r = 0.3 + Math.sqrt(R()) * 2.5, s = 0.2 + R() ** 2 * 0.75; this.cr.setMatrixAt(i, m4.compose(v.set(c.x + Math.cos(a) * r, 0.03 * s + 0.008, c.z + Math.sin(a) * r), q.setFromEuler(e.set(a * 3, a, r)), s3.set(s, s * 0.8, s))); this.cr.setColorAt(i, col.set(i % 5 ? '#ffffff' : '#a8713f')); } this.cr.count = 120; this.cr.instanceMatrix.needsUpdate = true; this.cr.instanceColor.needsUpdate = true;
  }
  thing(g, mat = this.pal) { const m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); return m; }
  addCrate(c) { c.mesh = this.thing(suitcase()); c.para = new T.Mesh(chute(), this.pal); c.para.castShadow = true; c.mesh.add(c.para, c.sh = pata(1.5, 0.85)); this.crates.push(c); }
  dropCrate(c) { this.scene.remove(c.mesh); this.crates = this.crates.filter(o => o !== c); }
  addBomb(b) { b.mesh = this.thing(b.k ? cracker() : grenade()); this.bombs.push(b); }
  dropBomb(b) { this.scene.remove(b.mesh); this.bombs = this.bombs.filter(o => o !== b); }
  addFile(f) { f.mesh = this.thing(folder(), paperMat()); this.files.push(f); }
  dropFile(f, to) { // dosarul luat zboară spre tine, urmat de câteva foi
    this.files = this.files.filter(o => o !== f); if (to) this.took.push({ m: f.mesh, to, t: 0, y: f.mesh.position.y }); else this.scene.remove(f.mesh); for (let i = 0; i < 10; i++) { const a = R() * 6.28; this.p.push({ k: 0, x: f.x, y: 0.6, z: f.z, vx: Math.cos(a) * 1.6, vy: 2 + R() * 2, vz: Math.sin(a) * 1.6, l: 1.4, t: 0, rx: a, rz: a, c: '#fffaf0', s: 0.7 }); } this.sparks(f.x, 0.5, f.z, 10, '#ffe08a', 3); }
  dropHat(id, x, y, z) { const a = R() * 6.28, m = this.thing(once('h_' + id, () => hatGeo(id))); this.hats.push({ m, x, y, z, vx: Math.cos(a) * 1.4, vy: 4.4, vz: Math.sin(a) * 1.4, rx: 0, rs: 5 + R() * 5, ry: a, n: 0 }); while (this.hats.length > 12) this.scene.remove(this.hats.shift().m); }

  update(dt, g, cam, time) { // g = jocul
    let f = 0, s = 0, n = 0; const at = this.pu.geometry.attributes, add = (x, y, z, r, c, a, sd, gl) => { if (n >= P) return; at.iP.setXYZW(n, x, y, z, r); col.set(c); at.iC.setXYZW(n, col.r, col.g, col.b, a); at.iS.setXY(n++, sd, gl); };
    for (const p of g.puffs) { p.sd ??= R(); const a = Math.min(1, p.t / 1.6) * Math.min(1, (p.a = (p.a || 0) + dt) * 1.4); for (let i = 0; i < 17; i++) { const k = i / 17, an = i * 2.4 + p.sd * 9, r = Math.sqrt(k) * p.r * 0.95; add(p.x + Math.cos(an) * r + Math.sin(time * 0.5 + i) * 0.2, 0.55 + (i * 0.37 % 1) * 1.5, p.z + Math.sin(an) * r, (2.5 + (i % 3) * 0.5) * (0.5 + 0.5 * a), i % 3 ? '#eef0f4' : '#dfe3ea', a * 0.8, i * 0.137 + p.sd, 0); } }
    for (const p of this.p) {
      p.t += dt; const k = p.t / p.l; if (k >= 1) continue;
      if (p.k === 1) { const d = Math.exp(-dt * p.dr); p.vx *= d; p.vz *= d; p.vy = p.vy * d - (p.gr || 0) * dt + (p.w || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; add(p.x, p.y, p.z, p.r * (p.g === 1 ? 1 - k * 0.6 : 0.55 + 0.75 * Math.sqrt(k)), p.c, p.a * (p.g === 1 ? 1 - k : Math.min(1, k * 9) * (1 - k) ** 1.3), p.sd, p.g); continue; }
      const hard = p.k === 2, fl = hard ? 0.035 : 0.03; p.vy -= dt * (hard ? 12 : p.vy > -0.75 ? 7 : 0); const d = Math.exp(-dt * (hard ? 0.6 : 2.2));
      if (p.y > fl || p.vy > 0) { p.vx *= d; p.vz *= d; const w = hard ? 0 : Math.sin(p.t * 4.5 + p.rx) * 0.7; p.x += (p.vx + w) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += dt * (hard ? 14 : 2.6); if (p.y <= fl) { p.y = fl; if (hard && p.vy < -1.2) { p.vy *= -p.fl; p.vx *= 0.6; p.vz *= 0.6; } else { p.vy = 0; p.flat = 1; } } }
      const z = p.s * Math.min(1, (1 - k) * 5); m4.compose(v.set(p.x, Math.max(fl, p.y), p.z), q.setFromEuler(p.flat && !hard ? e.set(-1.45, p.rz, 0) : e.set(p.rx, p.rz, p.rx * 0.7)), s3.set(z, z, z));
      if (hard) { if (s < 90) { this.sh.setMatrixAt(s, m4); this.sh.setColorAt(s++, col.set(p.c)); } } else if (f < N) { this.fe.setMatrixAt(f, m4); this.fe.setColorAt(f++, col.set(p.c)); }
    }
    this.p = this.p.filter(p => p.t < p.l); this.fe.count = f; this.sh.count = s; for (const m of [this.fe, this.sh]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.pu.geometry.instanceCount = n; for (const k in at) if (k[0] === 'i') at[k].needsUpdate = true; this.pu.visible = n > 0;
    for (const t of this.tr) { t.t -= dt; t.m.material.opacity = Math.max(0, t.t * 6); if (t.t <= 0) { this.scene.remove(t.m); t.m.material.dispose(); } } this.tr = this.tr.filter(t => t.t > 0);
    for (const r of [...this.rings]) { r.t += dt; if (r.late) { if (r.t >= 0) { this.rings.splice(this.rings.indexOf(r), 1); r.late(); } continue; } r.m.material.uniforms.k.value = Math.min(1, r.t / r.T); if (r.t >= r.T) { this.scene.remove(r.m); r.m.material.dispose(); this.rings.splice(this.rings.indexOf(r), 1); } }
    for (const h of this.hats) { if (h.n < 3) { h.vy -= 12 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.rx += h.rs * dt; const fl = g.w.floor(h.x, h.z, Math.max(h.y, 0.1)) + 0.02; if (h.y < fl) { h.y = fl; h.n++; h.vy *= -0.35; h.vx *= 0.4; h.vz *= 0.4; h.rs *= 0.3; if (h.n >= 3 || h.vy < 0.6) { h.n = 3; h.rx = 0; } } } h.m.position.set(h.x, h.y, h.z); h.m.rotation.set(h.rx, h.ry, h.n < 3 ? h.rx * 0.4 : 0); h.m.scale.setScalar(0.78); }
    for (const c of this.crates) { const up = c.y > 0.02, sw = up ? Math.sin(time * 1.7 + c.id) * 0.14 : 0; c.mesh.position.set(c.x, c.y, c.z); c.para.visible = up; c.sh.visible = !up; c.mesh.rotation.set(0, up ? Math.sin(time * 0.6 + c.id) * 0.7 : (c.id * 1.7) % 6.28, sw); if (up) c.was = 1; else if (c.was) { c.was = 0; this.smoke(c.x, 0.15, c.z, 7, '#e6dccd', 1); } }
    for (const b of this.bombs) { b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += dt * 9; b.mesh.rotation.z += dt * 4; const z = b.k ? 1.1 : 1 + Math.max(0, Math.sin(b.t * 18)) * 0.25; b.mesh.scale.setScalar(z); if (b.k && R() < dt * 40) this.puff(b.x, b.y + 0.2, b.z, 0.22, '#ffd27a', 0.18, { g: 1, vy: 1 }); }
    for (const o of this.took) { o.t += dt * 2.6; const k = Math.min(1, o.t), p = o.m.position, a = 1 - (1 - k) ** 2; p.x += (o.to.x - p.x) * a; p.z += (o.to.z - p.z) * a; p.y = o.y + Math.sin(k * 3.1416) * 0.9 + (o.to.y + 0.7 - o.y) * k; o.m.rotation.y += dt * 9; o.m.rotation.x += dt * 2.5; o.m.scale.setScalar(Math.max(0.02, 1 - k * k)); if (k >= 1) this.scene.remove(o.m); } this.took = this.took.filter(o => o.t < 1);
    for (const o of this.files) { const k = o.p || 0; o.mesh.position.set(o.x, (g.w.floor?.(o.x, o.z, 0.4) || 0) + 0.015 + k * 0.4, o.z); o.mesh.rotation.set(0, o.id * 2.4 + k * 2, k * Math.sin(time * 30) * 0.05); }
  }
  clear() {
    for (const c of [...this.crates]) this.dropCrate(c); for (const b of [...this.bombs]) this.dropBomb(b); for (const o of this.files) this.scene.remove(o.mesh); for (const o of this.took) this.scene.remove(o.m); this.took = []; for (const h of this.hats) this.scene.remove(h.m); for (const t of this.tr) { this.scene.remove(t.m); t.m.material.dispose(); } for (const r of this.rings) if (r.m) { this.scene.remove(r.m); r.m.material.dispose(); }
    this.tr = []; this.p = []; this.rings = []; this.hats = []; this.files = []; this.setCrumbs(null);
  }
}
