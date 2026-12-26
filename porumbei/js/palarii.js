// Pălăriile: forme de rotație strâmbate ca în realitate, îmbrăcate în țesături (img/palarii.webp): fetru, tricot, paie, tweed, piele, panglică, ziar, bumbac.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, box, hex } from './geo.js';
import { use, patch, LAMP, SKYVIS, OCC, WHITE } from './look.js';
import { photo } from './assets.js';

export const HATS = [ // need = câte pene
  { id: 'fedora', name: 'Fedora', need: 0 }, { id: 'chipiu', name: 'Chipiu de gară', need: 5 }, { id: 'bereta', name: 'Beretă', need: 9 }, { id: 'caciula', name: 'Căciulă', need: 12 }, { id: 'paie', name: 'Pălărie de paie', need: 18 }, { id: 'joben', name: 'Joben', need: 25 }, { id: 'bucatar', name: 'Bucătar', need: 35 },
  { id: 'coif', name: 'Coif de ziar', need: 45 }, { id: 'marinar', name: 'Marinar', need: 55 }, { id: 'detectiv', name: 'Detectiv', need: 66 }, { id: 'coroana', name: 'Coroană', need: 80 }, { id: 'mos', name: 'Moș Crăciun', need: 95 }, { id: 'pilot', name: 'Cască de pilot', need: 110 }, { id: 'vrajitor', name: 'Vrăjitor', need: 130 },
];

// ---- materialul: 0–7 țesăturile din poză, 8 metal lustruit, 9 lac sau sticlă, 10 fire și blană, 11 catifea, 12 pluș de mătase, 13 lemn lustruit (firele fetrului, întinse) ----
export const FETRU = 0, TRICOT = 1, PAIE = 2, TWEED = 3, PIELE = 4, CORDON = 5, ZIAR = 6, BUMBAC = 7, AUR = 8, LAC = 9, FIRE = 10, CATIFEA = 11, PLUS = 12, LEMN = 13, MATASE = 14;
const UH = { value: WHITE }; export async function weaves(R) { UH.value = await photo(R, 'palarii.webp', 1024, 512, { full: true, o: { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping } }) || WHITE; }
export function hatMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 }); m.customProgramCacheKey = () => 'palarie';
  m.onBeforeCompile = s => {
    use(s, 'uL', 'uLS', 'uAV'); s.uniforms.uH = UH;
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute float mat;attribute vec2 hU;varying float vM;varying vec2 vH;varying vec3 vW;'], ['begin_vertex', `@\nvM=mat;vH=hU;{vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vW=(modelMatrix*w).xyz;}`]]);
    s.fragmentShader = patch(s.fragmentShader, [['common', `@
      varying float vM;varying vec2 vH;varying vec3 vW;uniform sampler2D uH;float gAO,gK;vec3 gT;int gM;
      const vec4 HK[15]=vec4[15](vec4(.93,0.,.3,1.),vec4(.95,0.,.35,1.15),vec4(.6,0.,.05,1.1),vec4(.93,0.,.2,1.),vec4(.46,0.,0.,.9),vec4(.52,0.,.12,.9),vec4(.82,0.,0.,1.),vec4(.9,0.,.12,.9),vec4(.26,1.,0.,.22),vec4(.07,0.,0.,0.),vec4(.95,0.,.45,.4),vec4(.8,0.,1.,.6),vec4(.36,0.,.5,.35),vec4(.34,0.,0.,.35),vec4(.62,0.,.1,.3));` + LAMP + SKYVIS],
      ['color_fragment', `@
      {gM=int(vM+.5);int k=gM<8?gM:gM==14?7:0;vec2 z=vec2(.25,.5);vec3 t=textureGrad(uH,(clamp(fract(vH),.003,.997)+vec2(float(k%4),float(k/4)))*z,dFdx(vH)*z,dFdy(vH)*z).rgb;gT=vec3(t.gb*2.-1.,HK[gM].w);if(gM==8||gM==9)t.r=.5;diffuseColor.rgb*=t.r*2.;gAO=aoAt(vW+vec3(0.,.15,0.));}`],
      ['roughnessmap_fragment', 'float roughnessFactor=HK[gM].x;'], ['metalnessmap_fragment', 'float metalnessFactor=HK[gM].y;'],
      ['normal_fragment_maps', `@
      {if(gM==10)normal*=faceDirection;vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 a=dFdx(vH),b=dFdy(vH);vec3 p1=cross(q1,normal),p0=cross(normal,q0),t=p1*a.x+p0*b.x,v=p1*a.y+p0*b.y;float d=max(dot(t,t),dot(v,v));
      if(d>0.&&gT.z>0.){vec2 g=gT.xy*gT.z*inversesqrt(d);normal=normalize(normal*sqrt(max(.05,1.-dot(gT.xy,gT.xy)))+t*g.x-v*g.y);}
      float f=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.5),h=HK[gM].z;diffuseColor.rgb*=mix(1.,.7,h)*(1.+h*3.2*f);
      #if NUM_DIR_LIGHTS>0
      if(gM==14&&dot(normal,directionalLights[0].direction)<0.){normal=-normal;diffuseColor.rgb*=diffuseColor.rgb*.45+.35;}
      #endif
      }`],
      ['aomap_fragment', OCC], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW);']]);
  };
  return m;
}

// ---- unelte ----
const PI = Math.PI, TAU = PI * 2, sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, gs = (x, w) => Math.exp(-(x * x) / (w * w)), at = (g, x, y, z) => g.translate(x, y, z);
let sd = 1; const rn = () => (sd = sd * 16807 % 2147483647) / 2147483647;
export const uv = (g, u, v) => { const q = g.attributes.position, a = g.attributes.uv || { count: q.count, getX: i => q.getX(i) * 9, getY: i => q.getY(i) * 9 }, o = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { o[i * 2] = a.getX(i) * u; o[i * 2 + 1] = (1 - a.getY(i)) * v; } g.setAttribute('hU', new T.BufferAttribute(o, 2)); return g; };
export function bend(g, f) { const p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v, i); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
// formă decupată, groasă de w, cu muchii rotunjite de r și normale netede; x-ul desenului ajunge pe z
export function slab(pts, w, r, u = 1, v = 1, curve = true) {
  const s = new T.Shape(); if (curve) { const c = new T.CatmullRomCurve3(pts.map(q => new T.Vector3(q[0], q[1], 0)), true, 'catmullrom', 0.35).getPoints(pts.length * 5); c.forEach((q, i) => s[i ? 'lineTo' : 'moveTo'](q.x, q.y)); } else { pts.forEach((q, i) => s[i ? 'lineTo' : 'moveTo'](...q)); s.closePath(); }
  const g = uv(new T.ExtrudeGeometry(s, { depth: Math.max(0.0005, w - r * 2), bevelEnabled: true, bevelSize: r, bevelOffset: -r, bevelThickness: r, bevelSegments: 4 }), u, v); g.translate(0, 0, -Math.max(0.0005, w - r * 2) / 2); g.rotateY(-PI / 2); return smooth(g);
}
function smooth(g, lim = 0.55) { const p = g.attributes.position, n = g.attributes.normal, M = new Map(), k = i => `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`, o = new Float32Array(n.array.length); for (let i = 0; i < p.count; i++) { const q = k(i); M.has(q) ? M.get(q).push(i) : M.set(q, [i]); } for (const L of M.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) if (n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j) > lim) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } const l = Math.hypot(x, y, z) || 1; o.set([x / l, y / l, z / l], i * 3); } n.array.set(o); return g; }
// suprafață de rotație: p = profilul [rază, înălțime] de jos în sus; u, v = de câte ori se repetă țesătura; f(punct, unghi, parcurs 0–1) o strâmbă
export function rev(p, { n = 48, m = 14, u = 4, v = 1, f, a0 = 0, al = TAU } = {}) {
  const L = new T.SplineCurve(p.map(q => new T.Vector2(...q))).getSpacedPoints(m), P = [], H = [], I = [], q = new T.Vector3(), w = n + 1;
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = a0 + j / n * al; q.set(Math.sin(a) * L[i].x, L[i].y, Math.cos(a) * L[i].x); f?.(q, a, i / m); P.push(q.x, q.y, q.z); H.push(j / n * u, (1 - i / m) * v); if (i < m && j < n) { const k = i * w + j; I.push(k, k + 1, k + w, k + 1, k + w + 1, k + w); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('hU', new T.Float32BufferAttribute(H, 2)); g.setIndex(I); g.computeVertexNormals();
  if (al > 6.28) { const N = g.attributes.normal; for (let i = 0; i <= m; i++) { const a = i * w, b = a + n; q.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, q.x, q.y, q.z); N.setXYZ(b, q.x, q.y, q.z); } }
  return g;
}
const ring = (R, r, u, v, n = 48, m = 8, f) => { const g = uv(new T.TorusGeometry(R, r, m, n).rotateX(PI / 2), u, v); return f ? bend(g, f) : g; };
// smocuri: fire scurte înfipte într-un corp; loc(i) dă punctul și direcția
function tufts(n, loc, len, w, col, tilt = 0.5, cap = 0) { // cap = cât de lat rămâne vârful: 0 blană, 0.8 fire de lână
  const P = [], N = [], C = [], H = [], I = [], p = new T.Vector3(), d = new T.Vector3(), k = new T.Vector3(), s = new T.Vector3(), c = new T.Color(), b = hex(col);
  for (let i = 0; i < n; i++) { loc(i, p, d); k.set(rn() - 0.5, rn() - 0.5, rn() - 0.5).multiplyScalar(tilt * 2).add(d).normalize(); s.set(rn() - 0.5, rn() - 0.5, rn() - 0.5).cross(k).normalize().multiplyScalar(w / 2); const l = len * (0.65 + rn() * 0.7), e = 0.84 + rn() * 0.26, x = rn() * 3, y = rn() * 3, o = P.length / 3; I.push(o, o + 1, o + 2); if (cap) I.push(o + 1, o + 3, o + 2); for (const [a, t] of cap ? [[-1, 0], [1, 0], [-cap, 1], [cap, 1]] : [[-1, 0], [1, 0], [0, 1]]) { P.push(p.x + s.x * a + k.x * l * t, p.y + s.y * a + k.y * l * t, p.z + s.z * a + k.z * l * t); N.push(d.x, d.y, d.z); c.copy(b).multiplyScalar(e * (t ? 1.05 : 0.7)); C.push(c.r, c.g, c.b); H.push(x + a * 0.02, y + t * 0.2); } }
  const g = new T.BufferGeometry(); for (const [a, q, z] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['hU', H, 2]]) g.setAttribute(a, new T.Float32BufferAttribute(q, z)); g.setIndex(I); return g;
}
const onBall = (x, y, z, r, n) => (i, p, d) => { const h = 1 - (i + 0.5) / n * 2, a = i * 2.399963, q = Math.sqrt(1 - h * h); d.set(Math.cos(a) * q, h, Math.sin(a) * q); p.copy(d).multiplyScalar(r); p.x += x; p.y += y; p.z += z; };
const onRing = (R, r, y, f) => (i, p, d) => { const a = rn() * TAU, b = rn() * TAU, q = Math.cos(b), h = Math.sin(b); d.set(Math.sin(a) * q, h, Math.cos(a) * q); p.set(Math.sin(a) * (R + r * q), y + r * h, Math.cos(a) * (R + r * q)); f?.(p); };
const bow = (w, h, z = 0.012) => { const g = uv(new T.PlaneGeometry(w, h, 14, 4), w * 12, h * 8); return bend(g, v => { const t = Math.abs(v.x) / (w / 2); v.y *= 0.42 + 0.58 * sm(0, 0.8, t); v.z = z * Math.sin(Math.min(1, t * 1.05) * PI) + 0.004; }); };
const star = (r, d) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, q = i & 1 ? r * 0.42 : r; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } s.closePath(); return uv(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: r * 0.08, bevelThickness: d * 0.5, bevelSegments: 1 }), 6, 6); };

// ---- formele: originea e pe creștet, capul are raza de vreo 0,16 ----
const OX = 0.95, OZ = 1.08, oval = v => { v.x *= OX; v.z *= OZ; };
const crown = (h, dent, pinch) => (v, a, t) => { oval(v); const k = sm(h * 0.55, h * 0.98, v.y); v.y -= dent * gs(v.x, 0.05) * k * sm(0.17, 0.06, Math.abs(v.z + 0.02)); v.x *= 1 - pinch * sm(0.03, 0.15, v.z) * sm(h * 0.25, h * 0.8, v.y); v.y += k * (v.z * -0.07 + Math.sin(a * 2 + 1) * 0.003); };
const brim = (up, down) => v => { oval(v); v.y += Math.abs(v.x) ** 1.7 * up - Math.max(0, v.z) ** 2 * down + Math.max(0, -v.z) ** 2 * up * 0.35; };
const SHAPE = {
  fedora(add) {
    const c = '#5b4234'; add(rev([[0.14, 0], [0.2, -0.004], [0.26, -0.002], [0.286, 0.002], [0.29, 0.008], [0.284, 0.013], [0.24, 0.011], [0.2, 0.009], [0.14, 0.012]], { n: 72, m: 22, u: 7, v: 1.6, f: brim(0.62, 0.6) }), (x, y, z) => hex(Math.hypot(x / OX, z / OZ) > 0.279 ? '#33241c' : c), FETRU);
    add(rev([[0.162, 0], [0.161, 0.05], [0.155, 0.11], [0.145, 0.15], [0.122, 0.172], [0.07, 0.178], [0, 0.176]], { n: 72, m: 26, u: 6, v: 1.6, f: crown(0.176, 0.07, 0.42) }), '#644a3b', FETRU);
    add(rev([[0.1645, 0.006], [0.166, 0.026], [0.1625, 0.05]], { n: 64, m: 4, u: 7, v: 0.4, f: oval }), '#2a1c1a', CORDON); const b = bow(0.082, 0.04); b.rotateY(PI / 2); add(at(b, 0.156, 0.03, -0.004), '#2f201d', CORDON); add(at(uv(box(0.012, 0.04, 0.014, 0.004), 1, 1), 0.164, 0.03, -0.004), '#241816', CORDON);
  },
  chipiu(add) { // șapca roșie a impiegatului de mișcare
    const f = v => { v.y += v.z * 0.13 * sm(0.05, 0.12, v.y); v.z *= 1.04; }; add(rev([[0.168, 0.05], [0.18, 0.07], [0.222, 0.104], [0.237, 0.124], [0.234, 0.137], [0.2, 0.143], [0.1, 0.15], [0, 0.152]], { n: 72, m: 26, u: 7, v: 2, f: (v, a, t) => { f(v); v.y -= sm(0.55, 0.8, t) * 0.006 * Math.sin(a * 3 + 1); } }), '#8f1517', FETRU);
    add(ring(0.237, 0.0042, 40, 1, 72, 6, v => { v.y += 0.128; f(v); }), '#5d0c0f', CORDON); add(rev([[0.166, 0], [0.1695, 0.02], [0.17, 0.056]], { n: 56, m: 5, u: 6, v: 0.5, f: v => { v.z *= 1.04; } }), '#141318', CATIFEA);
    for (const y of [0.006, 0.054]) add(ring(0.1705, 0.0034, 60, 1, 64, 6, v => { v.z *= 1.04; v.y += y; }), '#b98a35', AUR);
    const V = rev([[0.163, 0.012], [0.21, 0.004], [0.262, -0.02], [0.268, -0.026], [0.258, -0.026], [0.205, -0.002], [0.163, 0.004]], { n: 40, m: 16, u: 1, v: 1, a0: -1.12, al: 2.24, f: (v, a) => { const q = Math.hypot(v.x, v.z), k = (q - 0.163) / 0.105, e = 0.163 + (q - 0.163) * Math.sqrt(Math.max(0.015, 1 - (a / 1.12) ** 2)); v.y = v.y * (0.3 + 0.7 * Math.cos(a)) - k * k * 0.01; v.x = Math.sin(a) * e; v.z = Math.cos(a) * e * 1.05; } }); add(V, '#0b0b0d', LAC);
    const cord = new T.TorusGeometry(0.1745, 0.0062, 7, 60, 2.5); cord.rotateZ(PI / 2 - 1.25); cord.rotateX(PI / 2); add(bend(uv(cord, 1, 1), v => { v.z *= 1.05; const a = Math.atan2(v.x, v.z); v.y += 0.018 + Math.sin(a * 60) * 0.0012; }), '#c69a42', AUR); for (const s of [-1, 1]) add(at(uv(new T.SphereGeometry(0.0105, 12, 9), 1, 1), s * 0.166, 0.018, 0.057), '#c69a42', AUR);
    const E = [], put = g => E.push(uv(g, 1, 1)); put(new T.TorusGeometry(0.0155, 0.004, 8, 22)); for (let i = 0; i < 3; i++) put(new T.CylinderGeometry(0.0018, 0.0018, 0.029, 5).rotateZ(i * PI / 3)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const g = new T.SphereGeometry(0.022 - i * 0.0032, 12, 7); g.scale(1, 0.2, 0.2); g.rotateZ(s * (0.32 - i * 0.02)); put(at(g, s * (0.036 - i * 0.002), 0.009 - i * 0.0072, 0)); } for (const g of E) { g.rotateX(0.62); add(at(g, 0, 0.099, 0.236), '#d6ab52', AUR); }
  },
  bereta(add) {
    add(rev([[0.157, 0.012], [0.176, 0.016], [0.222, 0.036], [0.238, 0.06], [0.222, 0.086], [0.16, 0.103], [0.08, 0.109], [0, 0.11]], { n: 80, m: 26, u: 7, v: 2, f: (v, a, t) => { const e = sm(0, 0.12, t) * sm(0.5, 0.2, t); v.y += Math.sin(a * 11 + Math.sin(a * 3) * 2) * 0.005 * e; const s = Math.sin(a - 0.5); v.x *= 1.04; v.y += v.x * 0.24 + sm(0.3, 0.7, t) * (Math.sin(v.x * 21 + 1) * Math.cos(v.z * 17) * 0.007) - 0.006 * s; v.x += 0.02; } }), '#5c1522', FETRU);
    add(rev([[0.154, 0], [0.1595, 0.004], [0.1605, 0.014], [0.157, 0.02]], { n: 56, m: 4, u: 6, v: 0.2 }), '#1c1214', PIELE); add(at(uv(new T.CylinderGeometry(0.0045, 0.006, 0.026, 7), 0.3, 0.3), 0.021, 0.122, 0), '#5c1522', FETRU);
  },
  caciula(add) {
    const A = hex('#7c2320'), B = hex('#d9d0bd'); add(rev([[0.168, 0.04], [0.177, 0.09], [0.17, 0.15], [0.146, 0.208], [0.1, 0.25], [0.05, 0.268], [0, 0.272]], { n: 64, m: 46, u: 6, v: 1.9 }), (x, y) => { const k = (y - 0.128) / 0.012; return Math.floor(k) === 0 || Math.floor(k) === 2 || Math.floor(k) === 3 || Math.floor(k) === 5 ? B : A; }, TRICOT);
    add(rev([[0.164, 0.004], [0.183, 0], [0.194, 0.014], [0.197, 0.046], [0.192, 0.078], [0.182, 0.088], [0.168, 0.08]], { n: 144, m: 12, u: 6, v: 0.62, f: (v, a, t) => { const k = 1 + Math.abs(Math.cos(a * 18)) * 0.03 * sm(0.04, 0.2, t) * sm(1, 0.8, t); v.x *= k; v.z *= k; } }), '#6c1d1b', TRICOT);
    add(uv(at(new T.SphereGeometry(0.05, 14, 10), 0, 0.305, 0), 2, 2), '#a39a86', FIRE); add(tufts(760, onBall(0, 0.305, 0, 0.04, 760), 0.034, 0.0095, '#cfc6b3', 0.36, 0.85), null, FIRE);
  },
  paie(add) {
    add(rev([[0.14, 0], [0.2, -0.006], [0.27, -0.004], [0.306, 0.002], [0.308, 0.008], [0.3, 0.012], [0.24, 0.006], [0.14, 0.013]], { n: 96, m: 20, u: 11, v: 3.6, f: (v, a) => { v.y += Math.sin(a * 4 + 0.6) * 0.007 * sm(0.18, 0.3, Math.hypot(v.x, v.z)); brim(0.34, 0.42)(v); } }), '#b99757', PAIE);
    add(rev([[0.163, 0], [0.162, 0.05], [0.155, 0.1], [0.143, 0.128], [0.118, 0.142], [0.06, 0.146], [0, 0.146]], { n: 72, m: 26, u: 7, v: 2.6, f: crown(0.146, 0.045, 0.3) }), '#bd9b5c', PAIE);
    add(rev([[0.1655, 0.006], [0.167, 0.028], [0.164, 0.052]], { n: 64, m: 4, u: 7, v: 0.4, f: oval }), '#1d3050', CORDON); const b = bow(0.09, 0.042); b.rotateY(PI / 2); add(at(b, 0.157, 0.031, -0.01), '#20365a', CORDON); add(at(uv(box(0.012, 0.042, 0.014, 0.004), 1, 1), 0.166, 0.031, -0.01), '#182844', CORDON);
    add(tufts(90, (i, p, d) => { const a = i / 90 * TAU + rn() * 0.05; d.set(Math.sin(a), 0, Math.cos(a)); p.set(d.x * 0.3, 0.004 + Math.sin(a * 4 + 0.6) * 0.007, d.z * 0.3); brim(0.34, 0.42)(p); }, 0.02, 0.0045, '#d9bd80', 0.55), null, FIRE);
  },
  joben(add) {
    add(rev([[0.14, 0], [0.21, 0], [0.252, 0.004], [0.268, 0.014], [0.266, 0.022], [0.256, 0.02], [0.226, 0.011], [0.14, 0.012]], { n: 72, m: 20, u: 6, v: 1.4, f: v => { v.x *= 0.96; v.z *= 1.06; v.y += Math.abs(v.x) ** 2.4 * 1.15 - v.z * v.z * 0.25; } }), (x, y, z) => hex(Math.hypot(x / 0.96, z / 1.06) > 0.255 ? '#0b0a0d' : '#17151b'), PLUS);
    add(rev([[0.161, 0], [0.156, 0.06], [0.154, 0.14], [0.16, 0.22], [0.171, 0.296], [0.1715, 0.306], [0.166, 0.311], [0.1, 0.312], [0, 0.311]], { n: 64, m: 30, u: 5, v: 2, f: v => { v.x *= 0.97; v.z *= 1.05; } }), '#18161c', PLUS);
    add(rev([[0.1645, 0.006], [0.1625, 0.04], [0.159, 0.078]], { n: 56, m: 4, u: 6, v: 0.55, f: v => { v.x *= 0.97; v.z *= 1.05; } }), '#35323b', CORDON);
  },
  bucatar(add) {
    const c = '#cfccc4'; add(rev([[0.158, 0], [0.1615, 0.03], [0.162, 0.08], [0.158, 0.098]], { n: 56, m: 8, u: 6, v: 0.7 }), c, BUMBAC); add(rev([[0.1625, 0.001], [0.1655, 0.008], [0.166, 0.03], [0.163, 0.034]], { n: 56, m: 4, u: 6, v: 0.25 }), '#d6d3cb', BUMBAC);
    add(rev([[0.156, 0.09], [0.166, 0.104], [0.205, 0.135], [0.232, 0.178], [0.226, 0.222], [0.186, 0.25], [0.11, 0.262], [0, 0.255]], { n: 168, m: 28, u: 7, v: 2.4, f: (v, a, t) => { const q = a * 14 + Math.sin(a * 3 + 1) * 0.9, k = 1 + (Math.abs(Math.sin(q)) - 0.6) * 0.115 * sm(0.0, 0.1, t) * sm(1.02, 0.62, t); v.x *= k; v.z *= k; v.y += (Math.sin(a * 2 + 0.7) * 0.014 + Math.sin(q * 2) * 0.004) * sm(0.2, 0.6, t) - 0.022 * sm(0.75, 1, t); v.x += 0.016 * t; } }), c, BUMBAC);
  },
  coif(add) { // coif împăturit din ziar
    const foaie = (k, L, W, y0, y1, o, U0, V0, U1, V1, rot) => { const nu = 16, nv = 6, g = new T.PlaneGeometry(2, 1, nu, nv), H = []; bend(g, v => { const t = v.y + 0.5, y = y0 + (y1 - y0) * t, h = 1 - y / 0.262, q = v.x; H.push(...(rot ? [U0 + (U1 - U0) * t, V0 + (V1 - V0) * (0.5 + q * k * 0.5)] : [U0 + (U1 - U0) * (q * h * 0.5 + 0.5), V0 + (V1 - V0) * (1 - t)])); v.set(q * L * h, y, k * (W * h * (1 - Math.abs(q) ** 1.7) + (o + 0.0015) * (1 - q ** 8))); }); g.setAttribute('hU', new T.Float32BufferAttribute(H, 2)); return g.rotateY(PI / 2); };
    for (const k of [-1, 1]) { add(foaie(k, 0.275, 0.15, 0, 0.256, 0, k > 0 ? 0.02 : 0.98, 0.02, k > 0 ? 0.98 : 0.02, 0.8), '#b9b19b', ZIAR); add(foaie(k, 0.292, 0.166, -0.004, 0.06, 0.005, 0.3, 0.05, 0.52, 0.95, 1), '#b0a78f', ZIAR); }
  },
  marinar(add) {
    add(rev([[0.166, 0.044], [0.172, 0.06], [0.196, 0.078], [0.212, 0.094], [0.21, 0.106], [0.17, 0.114], [0.08, 0.118], [0, 0.117]], { n: 72, m: 24, u: 7, v: 2, f: (v, a, t) => { v.y += Math.sin(a * 5 + 1) * 0.003 * sm(0.3, 0.7, t) + v.z * 0.05; } }), '#d2cfc7', BUMBAC);
    add(rev([[0.164, 0], [0.169, 0.008], [0.1705, 0.03], [0.167, 0.054]], { n: 56, m: 5, u: 7, v: 0.45 }), '#12182b', CORDON); for (const y of [0.013, 0.043]) add(ring(0.1705, 0.0018, 30, 1, 64, 5, v => { v.y += y; }), '#b08b3f', AUR);
    add(uv(at(new T.SphereGeometry(0.034, 12, 9), 0, 0.14, 0), 2, 2), '#70141a', FIRE); add(tufts(480, onBall(0, 0.14, 0, 0.028, 480), 0.021, 0.0072, '#971a20', 0.34, 0.85), null, FIRE);
    for (const s of [-1, 1]) { const r = uv(new T.PlaneGeometry(0.034, 0.21, 3, 12), 0.6, 1.6); bend(r, v => { v.z = -Math.sin((0.105 - v.y) * 13 + s) * 0.014 - (0.105 - v.y) * 0.22; v.x += (0.105 - v.y) * s * 0.12; }); add(at(r, s * 0.024, -0.082, -0.166), '#12182b', CORDON); }
  },
  detectiv(add) { // șapcă de vânătoare din tweed, cu clapele legate sus
    const c = '#8d7453'; add(rev([[0.17, 0], [0.175, 0.04], [0.166, 0.092], [0.138, 0.138], [0.09, 0.166], [0.04, 0.177], [0, 0.179]], { n: 72, m: 22, u: 4, v: 1.25, f: (v, a, t) => { const k = 1 - 0.03 * gs(((a + PI / 6) % (PI / 3)) - PI / 6, 0.05) * sm(0, 0.2, t); v.x *= k * 0.97; v.z *= k * 1.07; } }), c, TWEED);
    for (const r of [0, PI]) { const g = rev([[0.166, 0.012], [0.215, 0.008], [0.272, -0.01], [0.28, -0.016], [0.27, -0.0165], [0.21, 0], [0.166, 0.004]], { n: 34, m: 14, u: 2, v: 1, a0: -1.05, al: 2.1, f: (v, a) => { const q = Math.hypot(v.x, v.z), e = 0.166 + (q - 0.166) * Math.sqrt(Math.max(0.015, 1 - (a / 1.05) ** 2)); v.y = v.y * (0.4 + 0.6 * Math.cos(a)) - (q - 0.166) ** 2 * 1.4; v.x = Math.sin(a) * e; v.z = Math.cos(a) * e * 1.07; } }); g.rotateY(r); add(g, '#7d6648', TWEED); }
    for (const s of [-1, 1]) { const g = rev([[0.177, 0.006], [0.186, 0.05], [0.176, 0.1], [0.147, 0.146], [0.1, 0.172], [0.05, 0.186]], { n: 20, m: 16, u: 1, v: 1.2, a0: s * PI / 2 - 0.62, al: 1.24, f: (v, a, t) => { const w = 1 - 0.62 * t * t, o = s * PI / 2 + (a - s * PI / 2) * w, q = Math.hypot(v.x, v.z); v.x = Math.sin(o) * q * 0.99; v.z = Math.cos(o) * q * 1.04; } }); add(g, '#84704f', TWEED); }
    for (const y of [0.3, -0.3]) { const b = bow(0.09, 0.026, 0.016); b.rotateX(-PI / 2); b.rotateY(y + PI / 2); add(at(b, 0, 0.187, 0), '#4a3826', CORDON); } add(at(uv(new T.SphereGeometry(0.01, 10, 7), 1, 1), 0, 0.194, 0), '#4a3826', CORDON);
  },
  coroana(add) {
    const G = '#d9a640'; add(rev([[0.16, 0.012], [0.168, 0.012], [0.171, 0.02], [0.1685, 0.03], [0.17, 0.062], [0.1735, 0.07], [0.171, 0.078], [0.163, 0.078], [0.162, 0.02]], { n: 72, m: 24, u: 1, v: 1 }), G, AUR);
    for (const y of [0.024, 0.071]) for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; add(at(uv(new T.SphereGeometry(0.0042, 6, 5), 1, 1), Math.sin(a) * 0.1725, y, Math.cos(a) * 0.1725), G, AUR); }
    const L = new T.Shape(); L.moveTo(-0.03, 0); L.bezierCurveTo(-0.022, 0.03, -0.012, 0.034, -0.012, 0.044); L.bezierCurveTo(-0.046, 0.036, -0.046, 0.078, -0.022, 0.074); L.bezierCurveTo(-0.018, 0.08, -0.016, 0.09, 0, 0.112); L.bezierCurveTo(0.016, 0.09, 0.018, 0.08, 0.022, 0.074); L.bezierCurveTo(0.046, 0.078, 0.046, 0.036, 0.012, 0.044); L.bezierCurveTo(0.012, 0.034, 0.022, 0.03, 0.03, 0); L.closePath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, big = !(i & 1), g = uv(new T.ExtrudeGeometry(L, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0022, bevelThickness: 0.0022, bevelSegments: 2, curveSegments: 7 }), 1, 1); if (!big) g.scale(0.72, 0.66, 1); bend(g, v => { const b = a + v.x / 0.17, q = 0.165 + v.z + v.y * 0.14; v.set(Math.sin(b) * q, 0.075 + v.y, Math.cos(b) * q); }); add(g, G, AUR); const p = 0.171 + (big ? 0.118 : 0.08) * 0.14; add(at(uv(new T.SphereGeometry(big ? 0.0115 : 0.008, 14, 10), 1, 1), Math.sin(a) * p, 0.079 + (big ? 0.118 : 0.08), Math.cos(a) * p), '#e9e2d3', LAC);
      const j = new T.IcosahedronGeometry(big ? 0.0155 : 0.0115, 0); j.scale(1, 0.82, 0.55); j.rotateY(a); add(at(uv(j, 1, 1), Math.sin(a) * 0.171, 0.0475, Math.cos(a) * 0.171), big ? '#7d0716' : i & 2 ? '#0b2f78' : '#0a5a34', LAC); add(at(uv(new T.TorusGeometry(big ? 0.0165 : 0.0125, 0.0022, 5, 18).scale(1, 0.86, 1).rotateY(a), 1, 1), Math.sin(a) * 0.171, 0.0475, Math.cos(a) * 0.171), G, AUR); }
    add(rev([[0.16, 0.06], [0.162, 0.1], [0.146, 0.14], [0.1, 0.162], [0.05, 0.16], [0, 0.15]], { n: 72, m: 18, u: 5, v: 2, f: (v, a, t) => { const k = 1 + (Math.abs(Math.cos(a * 4)) - 0.6) * 0.09 * sm(0.1, 0.4, t); v.x *= k; v.z *= k; v.y += (Math.abs(Math.cos(a * 4)) - 0.5) * 0.012 * sm(0.3, 0.7, t); } }), '#5e0a18', CATIFEA);
    add(ring(0.163, 0.021, 8, 1, 48, 8, v => { v.y += 0.004; }), '#cbc5b7', FIRE); add(tufts(2300, onRing(0.163, 0.02, 0.004), 0.011, 0.0042, '#ddd7ca', 0.8), null, FIRE); add(tufts(260, (i, p, d) => { const k = i % 13, a = k / 13 * TAU + (rn() - 0.5) * 0.035; d.set(Math.sin(a), 0.25, Math.cos(a)).normalize(); p.set(Math.sin(a) * 0.1835, 0.008 + (rn() - 0.5) * 0.016, Math.cos(a) * 0.1835); }, 0.009, 0.0042, '#1b1716', 0.9), null, FIRE);
  },
  mos(add) {
    add(rev([[0.164, 0.02], [0.166, 0.07], [0.146, 0.13], [0.116, 0.19], [0.082, 0.25], [0.05, 0.31], [0.026, 0.35], [0, 0.366]], { n: 64, m: 40, u: 6, v: 2.4, f: (v, a, t) => { const b = sm(0.28, 1, t), w = Math.sin(t * 30 + Math.sin(a) * 1.6) * 0.007 * sm(0.18, 0.4, t) * sm(1, 0.75, t); v.x += v.x * w * 9 + b * b * 0.235; v.z += v.z * w * 9 + b * 0.02; v.y -= b * b * 0.225 - Math.cos(a - 1.5) * w; } }), '#8a0f14', CATIFEA);
    add(ring(0.166, 0.037, 8, 1.4, 56, 10, v => { v.y += 0.022; }), '#cbc5b9', FIRE); add(tufts(3600, onRing(0.166, 0.036, 0.022), 0.017, 0.0052, '#dcd7cc', 0.85), null, FIRE);
    add(uv(at(new T.SphereGeometry(0.042, 12, 9), 0.236, 0.115, 0.02), 2, 2), '#cbc5b9', FIRE); add(tufts(1300, onBall(0.236, 0.115, 0.02, 0.041, 1300), 0.018, 0.0052, '#dcd7cc', 0.85), null, FIRE);
  },
  pilot(add) {
    const c = '#5a3320', k = '#3a2014'; add(rev([[0.171, -0.085], [0.18, -0.04], [0.184, 0.02], [0.176, 0.075], [0.147, 0.126], [0.098, 0.158], [0.045, 0.17], [0, 0.172]], { n: 72, m: 28, u: 7, v: 3, f: (v, a, t) => { const o = sm(0.35, 1.05, Math.cos(a)); v.y = v.y + o * sm(0.02, -0.085, v.y) * 0.085; v.z *= 1.05; v.y += Math.sin(a * 7 + t * 9) * 0.0016; } }), c, PIELE);
    const seam = (f, n = 46) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push(f(t)); } add(uv(new T.TubeGeometry(new T.CatmullRomCurve3(p), n, 0.0034, 5), 6, 0.2), k, PIELE); }; const dome = (a, t) => { const y = 0.176 * Math.sin(t * PI / 2), r = 0.187 * Math.cos(t * PI / 2) ** 0.82; return new T.Vector3(Math.sin(a) * r, y - 0.001, Math.cos(a) * r * 1.05); };
    for (const x of [-0.62, 0.62]) seam(t => { const a = t * PI, z = Math.cos(a) * 0.168, r = Math.sqrt(Math.max(0, 1 - (z / 0.19) ** 2)); return new T.Vector3(x * 0.1 * (0.6 + r * 0.4), Math.max(0, 0.174 * Math.sqrt(Math.max(0, 1 - (z / 0.1925) ** 2 - (x * 0.1 / 0.184) ** 2))) + 0.002, z * 1.04); });
    for (const s of [-1, 1]) { const e = uv(new T.SphereGeometry(0.066, 20, 14), 2, 1.4); e.scale(0.34, 1.28, 1); add(at(e, s * 0.17, -0.098, 0.012), '#4b2917', PIELE); add(at(uv(new T.TorusGeometry(0.036, 0.0052, 6, 24).rotateY(PI / 2), 2, 0.3), s * 0.19, -0.094, 0.012), k, PIELE); add(at(uv(new T.CylinderGeometry(0.006, 0.006, 0.006, 10).rotateZ(PI / 2), 1, 1), s * 0.194, -0.094, 0.012), '#b98f45', AUR); const st = uv(new T.PlaneGeometry(0.018, 0.13, 1, 10), 0.5, 2); st.rotateY(s * PI / 2); add(bend(at(st, s * 0.165, -0.22, 0.02), v => { v.x -= s * (v.y + 0.155) ** 2 * 2.2; }), k, PIELE); }
    for (const s of [-1, 1]) { const q = new T.Euler(-0.42, s * 0.36, 0, 'YXZ'), put = (g, r = 0.198) => { g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(q)); return at(g, s * 0.068, 0.082, r - 0.029); }; add(put(uv(new T.TorusGeometry(0.05, 0.0135, 10, 34).scale(1.12, 0.9, 1).translate(0, 0, -0.008), 5, 1)), '#2a1a12', PIELE); add(put(uv(new T.CylinderGeometry(0.0475, 0.051, 0.02, 34, 1, true).rotateX(PI / 2).scale(1.12, 0.9, 1).translate(0, 0, 0.006), 1, 1)), '#b98f45', AUR); add(put(uv(new T.TorusGeometry(0.0475, 0.0046, 8, 36).scale(1.12, 0.9, 1).translate(0, 0, 0.016), 1, 1)), '#c89d4e', AUR); const l = new T.SphereGeometry(0.1, 24, 8, 0, TAU, 0, 0.47); l.rotateX(PI / 2); l.translate(0, 0, -0.08); l.scale(1.12, 0.9, 1); add(put(uv(l, 1, 1)), '#39454a', LAC); }
    add(at(uv(box(0.03, 0.012, 0.01, 0.003), 1, 1), 0, 0.09, 0.189), '#b98f45', AUR); add(rev([[0.1885, 0.05], [0.19, 0.064], [0.186, 0.078]], { n: 44, m: 3, u: 6, v: 0.3, a0: 0.62, al: TAU - 1.24, f: v => { v.z *= 1.05; v.y += v.z * 0.1; } }), '#231711', PIELE);
  },
  vrajitor(add) {
    const c = '#17163c', f = (v, a, t) => { const b = sm(0.3, 1, t), w = (Math.sin(t * 27 + Math.sin(a + 1) * 2.6 + Math.sin(a * 2) * 1.1) * 0.04 * (0.35 + 0.65 * sm(-0.6, 1, Math.cos(a - 2.6 + t * 3))) + Math.sin(t * 11 + a * 2) * 0.03) * sm(0.12, 0.3, t) * sm(1, 0.8, t); v.x = v.x * (1 + w) + b * b * 0.085 + Math.sin(t * 5) * 0.014; v.z = v.z * (1 + w) - b * b * 0.15; v.y -= b * b * 0.05; };
    add(rev([[0.14, 0], [0.22, -0.008], [0.292, -0.002], [0.322, 0.004], [0.323, 0.01], [0.29, 0.007], [0.22, 0.004], [0.14, 0.012]], { n: 84, m: 20, u: 8, v: 2, f: (v, a) => { const q = Math.hypot(v.x, v.z); v.y += (Math.sin(a * 3 + 0.5) * 0.017 + Math.sin(a * 5) * 0.007) * sm(0.17, 0.32, q) - (q - 0.14) * 0.05; } }), c, CATIFEA);
    const P = [[0.163, 0], [0.156, 0.05], [0.128, 0.13], [0.1, 0.21], [0.07, 0.3], [0.042, 0.39], [0.018, 0.456], [0, 0.474]]; add(rev(P, { n: 60, m: 56, u: 6, v: 3, f }), c, CATIFEA);
    add(rev([[0.1665, 0.004], [0.167, 0.024], [0.163, 0.044]], { n: 56, m: 4, u: 7, v: 0.35 }), '#2d1a10', PIELE); { const s = uv(new T.TorusGeometry(0.026, 0.0046, 4, 4).rotateZ(PI / 4).scale(1.05, 0.98, 1), 1, 1); add(at(s, 0, 0.024, 0.17), '#c2933f', AUR); add(at(uv(box(0.005, 0.03, 0.005, 0.002), 1, 1), 0, 0.024, 0.171), '#c2933f', AUR); }
    const L = new T.SplineCurve(P.map(q => new T.Vector2(...q))), q = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3(), n = new T.Vector3(), Z = new T.Vector3(0, 0, 1), S = (a, t, o) => { const l = L.getPointAt(t); o.set(Math.sin(a) * l.x, l.y, Math.cos(a) * l.x); f(o, a, t); return o; };
    for (const [a, t, r] of [[0.35, 0.3, 0.02], [-0.75, 0.42, 0.015], [1.35, 0.44, 0.017], [0.1, 0.56, 0.013], [2.3, 0.3, 0.018], [-1.9, 0.28, 0.02], [3.1, 0.46, 0.015], [-2.5, 0.55, 0.012], [0.95, 0.66, 0.011], [-0.35, 0.21, 0.011], [1.9, 0.6, 0.01], [-1.2, 0.62, 0.011]]) { S(a, t, q); S(a + 0.05, t, q1).sub(q); S(a, t + 0.02, q2).sub(q); n.crossVectors(q1, q2).normalize(); const g = star(r, 0.0016); g.rotateZ(a * 7); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Z, n)); add(at(g, q.x + n.x * 0.001, q.y + n.y * 0.001, q.z + n.z * 0.001), '#c79a45', AUR); }
  },
};
export function hatGeo(id) {
  const parts = []; sd = 7 + id.length * 131; (SHAPE[id] || SHAPE.fedora)((g, c, m) => { if (c) paint(g, c); g.userData.mat = m; parts.push(g); }); return merge(parts, { hU: [2, 0] });
}
