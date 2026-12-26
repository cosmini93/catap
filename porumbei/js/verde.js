// Plantele: ramuri, flori și frunze fotografiate, prinse pe copaci crescuți după câteva reguli simple.
import * as T from '../vendor/three.module.min.js';
import { use, patch, LAMP, OCC, NOISE, SKYVIS, clock } from './look.js';

// Unde stă fiecare ramură în poză: u0, v0, u1, v1, lățime/înălțime, unde iese codița
const R3 = 1 / 3, CARD = {
  plop: [0.00195, 0.01172, 0.12305, 0.49609, 0.5, 0.46], frasin: [0.12744, 0.00391, 0.31787, 0.49609, 0.774, 0.455], stejar: [0.32227, 0.00391, 0.48633, 0.49609, 0.667, 0.46], molid: [0.49463, 0.00391, 0.68896, 0.49609, 0.79, 0.44], tufa: [0.69727, 0.01953, 0.9082, 0.49609, 0.885, 0.42], tufa2: [0.00195, 0.5498, 0.23242, 0.99609, 1.033, 0.485],
  iarba0: [0.2373, 0.50391, 0.35986, 0.73047, 1.082, 0.5], iarba1: [0.36523, 0.50391, 0.49023, 0.73047, 1.103, 0.5], iarba2: [0.49512, 0.50391, 0.61768, 0.73047, 1.082, 0.5], uscat0: [0.23633, 0.75293, 0.36133, 0.91992, 1.497, 0.5], uscat1: [0.36523, 0.75, 0.49023, 0.91992, 1.471, 0.5], uscat2: [0.49414, 0.74902, 0.61914, 0.91992, 1.463, 0.5], inalta: [0.875, 0.52637, 0.99805, 0.82812, 0.816, 0.45],
  trandafir: [0.62598, 0.50391, 0.70215, 0.66016, 0.975, 0.5], garoafa: [0.70801, 0.50684, 0.78613, 0.66016, 1.019, 0.5], margareta: [0.79102, 0.50488, 0.86914, 0.66016, 1.006, 0.5], muscata: [0.625, 0.66992, 0.70312, 0.82617, 1, 0.5], lalea: [0.71533, 0.66992, 0.77881, 0.82617, 0.812, 0.5], panseluta: [0.79395, 0.66992, 0.86621, 0.82617, 0.925, 0.5],
};
for (let i = 0; i < 6; i++) CARD['frunza' + i] = [0.625 + i * 0.0625, 0.87695, 0.68262 + i * 0.0625, 0.99219, 1, 0.5];
const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };

// Adună toate frunzele unei hărți într-o singură plasă.
export class Frunzis {
  constructor(rnd) { this.r = rnd; this.P = []; this.N = []; this.U = []; this.C = []; this.E = []; this.K = []; this.n = 0; }
  // k = ce ramură, p = de unde pornește, d = încotro crește, L = lungimea. o.face = încotro privește fața; o.fold = cât e îndoită pe lung; o.sag = cât atârnă; o.mid/o.rad = coroana din care face parte
  card(k, p, d, L, o = {}) {
    const c = CARD[k], r = this.r, nu = o.nu || 1, nv = o.nv || 2, W = L * c[4] * (o.w || 1); d = nrm(d); let f = o.face; if (!f) { const a = Math.abs(d[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0], b = nrm(crs(d, a)), e = crs(b, d), t = o.roll ?? r(0, 6.283); f = add(b.map(v => v * Math.cos(t)), e, Math.sin(t)); }
    let s = nrm(crs(d, f)); f = crs(s, d); const m = o.mid, R = o.rad, i0 = this.n, tint = o.tint || [1, 1, 1], ph = o.ph ?? r(0, 1), fold = o.fold ?? 0.3, flip = o.flip ?? r(0, 1) < 0.5, sag = o.sag || 0; if (m && dot(f, [p[0] - m[0], (p[1] - m[1]) * 0.6, p[2] - m[2]]) < 0) f = f.map(v => -v);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const t = i / nu, u = j / nv, x = (u - c[5]) * W, fo = Math.abs(u - c[5]) * W * fold, y = t * L, q = [p[0] + d[0] * y + s[0] * x + f[0] * fo, p[1] + d[1] * y + s[1] * x + f[1] * fo - sag * t * t * L, p[2] + d[2] * y + s[2] * x + f[2] * fo], h = nrm(add(f, s, (u < c[5] ? 1 : -1) * fold * 1.3)); let n = h, ao = o.ao ?? 1;
      if (m) { const e = [(q[0] - m[0]) / R[0], (q[1] - m[1]) / R[1], (q[2] - m[2]) / R[0]], l = Math.hypot(...e); n = nrm(add(nrm([e[0], e[1] + (o.lift ?? 0.25), e[2]]), h, o.own ?? 0.45)); ao *= (0.3 + 0.7 * ss(0.2, 0.98, l)) * (0.8 + 0.2 * cl(0.5 + e[1] / (l || 1))); }
      if (o.base) ao *= o.base + (1 - o.base) * ss(0, 0.6, t);
      this.P.push(q[0], q[1], q[2]); this.N.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0); const v = flip ? 1 - u + (2 * c[5] - 1) : u;
      this.U.push(Math.round(cl(c[0] + (c[2] - c[0]) * cl(v)) * 65535), Math.round((c[3] + (c[1] - c[3]) * t) * 65535)); this.C.push(...tint.map(v => Math.round(cl(v * 127.5, 0, 255))), Math.round(cl(ao) * 255)); this.E.push(Math.round(cl((o.sway ?? 0.5) * (0.35 + 0.65 * t)) * 255), Math.round(ph * 255), Math.round(cl(o.snow ? o.snow * (0.6 + 0.4 * Math.sin(Math.min(1, t * 1.3) * 3.1)) : cl(n[1]) * 0.8) * 255), Math.round((o.fade || 0) * 255));
    }
    const I = []; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i0 + i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } this.K.push(I); this.n += (nu + 1) * (nv + 1);
  }
  // Un cap de floare rotund arată la fel din orice parte: poza se întoarce mereu spre privitor. În „normal” stau colțul și mărimea (minus = rămâne drept în picioare).
  ball(k, p, s, tint, o = {}) {
    const c = CARD[k], i0 = this.n, C = [...tint.map(v => Math.round(cl(v * 127.5, 0, 255))), Math.round((o.ao ?? 1) * 255)], z = Math.max(-127, Math.min(127, Math.round(s * 127))) * (o.up ? -1 : 1), w = Math.round(Math.min(1, c[4]) * 127), ph = Math.round(this.r(0, 255)); for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { this.P.push(...p); this.N.push(x * w, y ? 127 : -127, z, 0); this.U.push(Math.round((x < 0 ? c[0] : c[2]) * 65535), Math.round((y ? c[1] : c[3]) * 65535)); this.C.push(...C); this.E.push(70, ph, 100, 255); } this.K.push([i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2]); this.n += 4;
  }
  build(map, cast) {
    if (!this.n || !map) return null; const g = new T.BufferGeometry(), K = this.K, r = this.r; for (let i = K.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(r(0, i + 1))), t = K[i]; K[i] = K[j]; K[j] = t; } const I = K.flat();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(this.N), 4, true)); g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(this.U), 2, true)); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(this.C), 4, true)); g.setAttribute('aE', new T.BufferAttribute(new Uint8Array(this.E), 4, true)); g.setIndex(new T.BufferAttribute(this.n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1));
    const m = new T.Mesh(g, leafMaterial(map)); m.receiveShadow = true; m.castShadow = !!cast; if (cast) m.customDepthMaterial = leafDepth(map); m.frustumCulled = false; m.userData = { n: I.length, cards: K.length }; this.P = this.N = this.U = this.C = this.E = this.K = null; return m;
  }
}

const WIND = `attribute vec4 aE;uniform float uT;
vec3 spre(vec3 p,inout vec3 n){if(aE.w<.995)return p;vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=n.z<0.?vec3(0.,1.,0.):vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),q=n;n=normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])*.5+vec3(0.,.55,0.)+r*q.x*.55+u*q.y*.55);return p+(r*q.x+u*q.y)*abs(q.z)*.5;}
vec3 vant(vec3 p){float k=aE.x*aE.x,g=.55+.45*sin(uT*.31+p.x*.05+p.z*.04),a=uT*1.15+p.x*.21+p.z*.17,b=uT*3.1+aE.y*6.283;return p+vec3(sin(a)+.35*sin(b),.3*sin(a*1.3+1.)+.3*sin(b*1.1+2.),cos(a*.87)+.35*cos(b*.93))*k*g*.2;}\n`;
// La depărtare pozele se micșorează și frunzele subțiri ar dispărea: alfa crește odată cu micșorarea.
const CUT = `vec4 frz(sampler2D m,vec2 u){vec4 t=texture2D(m,u);vec2 z=vec2(textureSize(m,0)),dx=dFdx(u)*z,dy=dFdy(u)*z;float l=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));t.a*=1.+l*.22;return t;}\n`;
// Lumina care trece prin frunze: din spate se văd aprinse, iar umbra dintre ele nu e niciodată neagră.
const TRECE = `
void RE_Frunza(const in IncidentLight l,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 K,const in PhysicalMaterial m,inout ReflectedLight r){RE_Direct_Physical(l,P,N,V,K,m,r);float nl=dot(N,l.direction),b=.5-.5*nl;r.directDiffuse+=l.color*RECIPROCAL_PI*(gT*b*(.42+1.5*pow(saturate(dot(-V,l.direction)),5.))+m.diffuseColor*saturate(.22-abs(nl-.02)*.5));}
#undef RE_Direct
#define RE_Direct RE_Frunza
float umbra(float s){return mix(.16+.12*gAO,1.,s);}`;
const soft = () => { const sh = T.ShaderChunk.lights_fragment_begin; if (!sh.includes('getShadow( directionalShadowMap')) throw new Error('shader: umbra'); return sh.replace('getShadow( directionalShadowMap', 'umbra( getShadow( directionalShadowMap').replace(/(vDirectionalShadowCoord\[ i \] \))/, '$1 )'); };
function leafMaterial(map) {
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 0.62, metalness: 0, alphaToCoverage: true }); m.customProgramCacheKey = () => 'frunza';
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS', 'uSnow', 'uWet', 'uAV');
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec2 vS;' + WIND], ['beginnormal_vertex', 'vec3 objectNormal=normal,gp=spre(position,objectNormal);'], ['begin_vertex', 'vec3 transformed=vant(gp);vW=transformed;vC=aC;vS=vec2(aE.z,aE.w<.995?aE.w:0.);']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec4 vC;varying vec3 vW;varying vec2 vS;uniform float uSnow,uWet;float gAO,gR;vec3 gT;' + LAMP + NOISE + SKYVIS + CUT],
      ['map_fragment', `{vec4 t=frz(map,vMapUv);float a=t.a*smoothstep(.55,1.5,length(vViewPosition));a=clamp((a-.45)/max(fwidth(a),.004)+.5,0.,1.);if(a<.06)discard;diffuseColor.a=a;vec3 c=t.rgb*t.rgb*(.32+.68*t.rgb)*1.02;if(vS.y>0.)c=mix(c,vec3(dot(c,vec3(.36,.6,.04)))*(.75+.5*vn(vW.xz*1.7+vW.y)),vS.y*smoothstep(-.02,.05,c.g-c.b));c*=vC.rgb*2.;
        gAO=vC.a;gT=c*vec3(1.25,1.2,.55);gR=.62;if(uWet>0.){c*=1.-.3*uWet;gR=.35;}
        if(uSnow>0.){float k=smoothstep(.42,.72,vS.x+(vn(vW.xz*3.1+vW.y*2.)-.5)*.6+(t.g-.35)*.55)*uSnow;c=mix(c,vec3(.80,.83,.88),k);gT*=1.-k;gR=mix(gR,.55,k);gAO=mix(gAO,min(1.,gAO*1.25),k);}diffuseColor.rgb=c;}`],
      ['normal_fragment_begin', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'], ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['aomap_fragment', OCC], ['alphatest_fragment', null],
      ['lights_physical_pars_fragment', '@' + TRECE],
      ['lights_fragment_begin', soft()],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW)*.8;']]);
  };
  return m;
}
function leafDepth(map) {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, side: T.DoubleSide }); m.customProgramCacheKey = () => 'frunzau';
  m.onBeforeCompile = s => { use(s, 'uT'); s.vertexShader = patch(s.vertexShader, [['common', '@\n' + WIND], ['begin_vertex', 'vec3 gn=normal,transformed=vant(spre(position,gn));']]); s.fragmentShader = patch(s.fragmentShader, [['common', '@\n' + CUT], ['map_fragment', 'if(frz(map,vMapUv).a<.45)discard;'], ['alphatest_fragment', null]]); }; return m;
}

// ---- lemnul: un tub cu raza care se schimbă de la un capăt la altul ----
function limb(P, R, n = 6, tone) {
  const v = [], N = [], C = [], I = []; let u = [0.31, 0.2, 0.93]; P.forEach((p, i) => { const d = nrm(add(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)], -1)); u = nrm(add(u, d, -dot(u, d))); const w = crs(d, u); for (let j = 0; j <= n; j++) { const a = j / n * 6.2832, k = [0, 1, 2].map(q => u[q] * Math.cos(a) + w[q] * Math.sin(a)), r = typeof R[i] === 'function' ? R[i](a) : R[i], q = add(p, k, r), t = tone(q, i / (P.length - 1)); v.push(...q); N.push(...k); C.push(...t); if (i && j < n) { const b = i * (n + 1) + j, a0 = b - n - 1; I.push(a0, a0 + 1, b, a0 + 1, b + 1, b); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

// Felurile de copaci: h = înălțimea, y0 = de unde încep crengile, r = raza coroanei, n = câte crengi mari, L = lungimea unei rămurele, bark = coaja, tint = nuanțe
const FEL = {
  plop: { card: 'plop', h: 18, y0: 5.6, r: 4.7, t0: 0.5, n: 15, m: 6, L: 2.5, bark: [0.5, 0.48, 0.42], tint: [[1, 1, 1], [1.02, 0.94, 0.86], [0.96, 1.02, 0.9]], shape: t => Math.sin(Math.PI * (0.16 + 0.8 * t)) ** 0.75, el: [0.42, 1.12] },
  stejar: { card: 'stejar', h: 16.5, y0: 5.4, r: 6, t0: 0.62, n: 14, m: 7, L: 2.6, bark: [0.33, 0.28, 0.22], tint: [[1, 1, 1], [1.05, 1, 0.9], [0.92, 0.97, 0.95]], shape: t => Math.sin(Math.PI * (0.24 + 0.68 * t)) ** 0.6, el: [0.22, 1.05] },
  frasin: { card: 'frasin', h: 17, y0: 5.8, r: 5.2, t0: 0.52, n: 14, m: 7, L: 2.7, bark: [0.4, 0.37, 0.31], tint: [[1, 1, 1], [1.06, 1.02, 0.85], [0.92, 0.98, 0.95]], shape: t => Math.sin(Math.PI * (0.2 + 0.74 * t)) ** 0.7, el: [0.4, 1.15] },
};
export function tree(F, r, x, z, s, kind, o = {}) { // întoarce lemnul; frunzele merg în F
  const K = { ...FEL[kind], ...o }, G = [], H = K.h * s, y0 = K.y0 * s, Rk = K.r * s, lx = r(-0.7, 0.7) * s, lz = r(-0.7, 0.7) * s, w1 = r(0, 6), w2 = r(0, 6), top = H * 0.9, mid = [x + lx * 0.5, y0 + (H - y0) * 0.46, z + lz * 0.5], rad = [Rk * 1.06, (H - y0) * 0.6], T0 = r(0, 6.28);
  const at = y => { const t = y / top; return [x + lx * t * t + Math.sin(t * 5 + w1) * 0.16 * s * t, y, z + lz * t * t + Math.cos(t * 4.4 + w2) * 0.16 * s * t]; }, tr = y => K.t0 * s * Math.max(0.05, 1 - 0.93 * (y / top) ** 0.85), shade = (q, k) => { const l = Math.hypot((q[0] - mid[0]) / rad[0], (q[1] - mid[1]) / rad[1], (q[2] - mid[2]) / rad[0]), a = q[1] < y0 * 0.8 ? 1 : 0.42 + 0.5 * ss(0.3, 1.05, l); return K.bark.map(v => v * a * k); };
  { const Y = [0, 0.18, 0.45, 0.95, 1.9, 3.2, 4.6]; for (let y = 6; y < top / s; y += 1.7) Y.push(y); Y.push(top / s); const P = Y.map(y => at(y * s)), R = Y.map(y => a => (tr(y * s) + K.t0 * s * (0.62 * Math.exp(-y * 1.9) * (0.62 + 0.38 * Math.sin(a * 5 + w1)) + 0.05 * Math.sin(a * 3 + y * 0.9 + w2)))); G.push(limb(P, R, 14, q => shade(q, 0.72 + 0.28 * ss(0, 1.4, q[1])))); }
  const put = (p, d, L, sw) => { const out = nrm([p[0] - mid[0], (p[1] - mid[1]) * 0.7, p[2] - mid[2]]), t = K.tint[Math.floor(r(0, K.tint.length))], b = r(0.86, 1.12); F.card(K.card, p, nrm([d[0] + out[0] * 0.35 + r(-0.35, 0.35), d[1] + out[1] * 0.2 + r(-0.3, 0.3), d[2] + out[2] * 0.35 + r(-0.35, 0.35)]), L, { mid, rad, tint: t.map(v => v * b), sag: r(0.02, 0.16), sway: sw, fold: 0.34, fade: K.fade ? cl(K.fade + r(-0.12, 0.1)) : 0 }); };
  for (let i = 0; i < K.n; i++) {
    const t = (i + r(0.1, 0.7)) / K.n, y = y0 + (top * 0.97 - y0) * t, a = T0 + i * 2.39996 + r(-0.3, 0.3), el = K.el[0] + (K.el[1] - K.el[0]) * t + r(-0.12, 0.12), len = Rk * K.shape(t) * r(0.84, 1.1) / Math.cos(el * 0.75), P = [at(y)], R = [Math.min(tr(y) * 0.72, 0.05 * len + 0.04 * s)]; let d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]; const D = [d], ns = 6;
    for (let k = 1; k <= ns; k++) { d = nrm([d[0] + r(-0.13, 0.13), d[1] + 0.05 + r(-0.1, 0.1), d[2] + r(-0.13, 0.13)]); P.push(add(P[k - 1], d, len / ns)); D.push(d); R.push(R[0] * (1 - 0.88 * k / ns)); } G.push(limb(P, R, 6, q => shade(q, 0.95)));
    for (let j = 0; j < K.m; j++) {
      const q = 0.24 + 0.72 * (j + r(0, 0.8)) / K.m, f = q * ns, k = Math.min(ns - 1, Math.floor(f)), b = add(P[k], add(P[k + 1], P[k], -1), f - k), e = D[k + 1], side = nrm(crs(e, [0, 1, 0])), sg = j & 1 ? 1 : -1, l2 = len * (0.5 - 0.27 * q) * r(0.75, 1.2) + 0.5 * s, h = nrm([e[0] * 0.62 + side[0] * sg * 0.72, e[1] * 0.6 + r(-0.12, 0.5), e[2] * 0.62 + side[2] * sg * 0.72]), h2 = nrm([h[0] + r(-0.2, 0.2), h[1] + 0.12, h[2] + r(-0.2, 0.2)]), a1 = add(b, h, l2 * 0.5), a2 = add(a1, h2, l2 * 0.5), r0 = Math.max(0.028 * s, R[k] * 0.42); G.push(limb([b, a1, a2], [r0, r0 * 0.62, r0 * 0.25], 4, c => shade(c, 0.9)));
      put(add(b, h, l2 * 0.35), nrm(add(h, side, -sg * 0.5)), K.L * s * r(0.72, 0.95), 0.45); put(a1, nrm(add(h, side, sg * 0.45)), K.L * s * r(0.8, 1.05), 0.6); put(add(a1, h2, l2 * 0.3), h2, K.L * s * r(0.85, 1.1), 0.75); put(a2, h2, K.L * s * r(0.7, 0.95), 0.9);
    }
    for (let j = 0; j < 3; j++) put(P[ns - (j ? 1 : 0)], D[ns], K.L * s * r(0.85, 1.1), 0.9);
  }
  for (let j = 0; j < 7; j++) { const a = j * 2.4, p = at(top - (j % 3) * 0.6 * s); put(p, [Math.cos(a) * 0.45, 1, Math.sin(a) * 0.45], K.L * s * r(0.85, 1.05), 0.9); }
  return G;
}

// Bradul: etaje de crengi, cele de jos lăsate de greutate. R = raza la poale, near = câte rămurele pe creangă
export function fir(F, r, x, z, H, R, o = {}) {
  const G = [], y0 = o.y0 ?? H * 0.1, bark = [0.3, 0.23, 0.18], tone = q => bark.map(v => v * (q[1] < y0 ? 1 : 0.5)), lean = r(-0.02, 0.02) * H; G.push(limb([[x, 0, z], [x, y0, z], [x + lean * 0.4, H * 0.5, z], [x + lean, H * 0.985, z]], [R * 0.13, R * 0.105, R * 0.065, 0.02], 9, tone));
  const step = o.step || 0.62, rows = Math.round((H - y0) / step), tint = o.tint || [0.62, 0.78, 0.72], L0 = o.L || 2.1; let id = 0;
  for (let i = 0; i < rows; i++) {
    const t = i / rows, y = y0 + (H - y0) * t ** 1.04, Rr = (R * (1 - t) ** 0.88 + 0.12) * r(0.92, 1.06), n = Math.max(4, Math.round((o.n || 9) * (0.55 + 0.45 * (1 - t))));
    for (let j = 0; j < n; j++) {
      const a = id++ * 2.39996 + r(-0.15, 0.15), len = Rr * r(0.86, 1.08), dr = 0.10 - 0.46 * (1 - t) + r(-0.06, 0.06) + t * 0.55, c = Math.cos(a), sn = Math.sin(a), base = [x + lean * t + c * 0.05, y, z + sn * 0.05], dir = nrm([c, dr, sn]), up = nrm([-c * dr * 0.9, 1, -sn * dr * 0.9]), side = [-sn, 0, c], tn = tint.map(v => v * r(0.85, 1.12)), L = Math.min(L0, len * 0.72 + 0.25), sn0 = o.snow || 0;
      const put = (q, d, l, ao, s2) => F.card('molid', q, d, l, { face: up, fold: -0.34, sag: 0.13, nu: 2, tint: tn, ao, base: 0.62, sway: 0.22 + 0.3 * (1 - t), snow: sn0 * s2, roll: 0 });
      if (len > 1.5) G.push(limb([base, add(base, dir, len * 0.55)], [0.035 + 0.012 * len, 0.02], 4, q => bark.map(v => v * 0.4)));
      const tip = add(base, dir, Math.max(0, len - L * 0.9)); put(tip, dir, L, 0.95, 1);
      if (len > 1.2) for (const s of [-1, 1]) { put(add(base, dir, Math.max(0, len - L * 1.02)), nrm(add(dir, side, s * r(0.55, 0.8))), L * r(0.72, 0.9), 0.82, 0.95); }
      if (len > 2.4) for (const s of [-1, 1]) put(add(base, dir, Math.max(0.1, len - L * 1.75)), nrm(add(dir, side, s * r(0.4, 0.75))), L * r(0.8, 1), 0.5, 0.7);
      if (len > 3.6) put(add(base, dir, len * 0.12), dir, L, 0.32, 0.4);
    }
  }
  for (let j = 0; j < 5; j++) { const a = j * 1.257; F.card('molid', [x + lean, H - 0.5, z], [Math.cos(a) * 0.16, 1, Math.sin(a) * 0.16], Math.min(L0, 1.3) * 0.85, { tint, sway: 0.3, snow: (o.snow || 0) * 0.5, ao: 0.95 }); }
  return G;
}

// Tufa: rămurele în evantai dintr-un miez. ball = tunsă rotund
export function bush(F, r, x, y, z, R, o = {}) {
  const n = o.n || Math.round(22 + R * 26), sy = o.sy ?? 0.9, mid = [x, y, z], rad = [R * 1.04, R * sy * 1.04], k = o.card || 'tufa', T1 = o.tint || [0.9, 1, 0.85];
  for (let i = 0; i < n; i++) { const v = 1 - (i + 0.5) / n * (o.ball ? 1.86 : 1.35), a = i * 2.39996 + r(-0.2, 0.2), h = Math.sqrt(Math.max(0, 1 - v * v)), d = nrm([Math.cos(a) * h, v * sy, Math.sin(a) * h]), L = R * (o.ball ? r(0.55, 0.7) : r(0.85, 1.12)), b = r(0.82, 1.14), s = o.ball ? 1 - L / R * 0.92 : 0.12; F.card(i & 1 && k === 'tufa' ? 'tufa2' : k, [x + d[0] * R * s, y + d[1] * R * s, z + d[2] * R * s], add(d, [r(-0.4, 0.4), r(-0.2, 0.35), r(-0.4, 0.4)]), L, { mid, rad, tint: T1.map(q => q * b), sway: 0.25, sag: 0.05, own: 0.4, ao: o.ao, fold: 0.4 }); }
}

// Flori: tulpină, frunze la bază și capul florii, privind în sus și spre lume
const FLOARE = { trandafir: [0.27, 0.7, 2], garoafa: [0.26, 0.6, 2], margareta: [0.22, 0.6, 0.35], muscata: [0.34, 0.5, 2], lalea: [0.27, 0.95, 3], panseluta: [0.24, 0.24, 0.25] };
export function flower(F, r, x, y, z, kind, color, k = 1, h) {
  const [D, h0, form] = FLOARE[kind], c = new T.Color(color), H = (h ?? h0) * r(0.8, 1.15) * k, s = D * k * r(0.85, 1.12), a = r(0, 6.28), t = [r(-0.12, 0.12) * H, H, r(-0.12, 0.12) * H], p = [x + t[0], y + t[1], z + t[2]], tint = [c.r, c.g, c.b].map(v => cl(v * r(1.3, 1.55) + 0.02, 0.02, 2)), O = { tint, sway: 0.3, ph: r(0, 1), fold: 0, flip: false }, S = { ...O, tint: [0.5, 0.75, 0.35], nv: 1, w: 0.05 };
  F.card('inalta', [x, y, z], t, H, { ...S, w: 0.28, ao: 0.7 });
  if (form >= 2) F.ball(kind, [p[0], p[1] + s * 0.1, p[2]], s * (form === 3 ? 1.15 : 1), tint, { up: form === 3 });
  else { const tl = 0.75 * r(0.5, 1), f = nrm([Math.cos(a) * tl, 1, Math.sin(a) * tl]), d = nrm(crs(f, [Math.sin(a), 0.1, -Math.cos(a)])); F.card(kind, add(p, d, -s * 0.5), d, s, { ...O, face: f, fold: -0.35 * form, nu: 2 }) }
}
export function clump(F, r, x, y, z, s, o = {}) { // smoc de iarbă înaltă
  const K = o.dry ? 'uscat' : 'iarba', t = o.tint || [1, 1, 1]; for (let i = 0; i < 3; i++) { const a = i * 1.047 + r(0, 0.6), b = r(0.85, 1.15); F.card(o.tall ? 'inalta' : K + Math.floor(r(0, 3)), [x, y, z], [r(-0.12, 0.12), 1, r(-0.12, 0.12)], s * r(0.8, 1.1), { face: [Math.cos(a), 0, Math.sin(a)], tint: t.map(v => v * b), sway: 0.45, fold: 0.1, base: 0.35, ph: r(0, 1) }); }
}
export function fallen(F, r, x, y, z, i = Math.floor(r(0, 6))) { // o frunză căzută
  const a = r(0, 6.28), s = r(0.25, 0.42), t = r(0, 0.28), b = r(0.75, 1.1); F.card('frunza' + i, [x, y + 0.012 + s * t * 0.5, z], [Math.cos(a), r(-0.1, 0.22), Math.sin(a)], s, { face: nrm([Math.cos(a + 1.57) * t, 1, Math.sin(a + 1.57) * t]), fold: r(-0.1, 0.45), sway: 0, tint: [b, b, b], ao: 0.92 });
}

// ---- iarba: fire adevărate, dar numai în jurul camerei; mask spune unde e gazon, floor e fotografia de dedesubt ----
export function lawn(mask, floor, n, R, near) { // near = fire îndoite, din două bucăți; altfel, un triunghi pe fir
  const g = new T.InstancedBufferGeometry(), v = [], N = [], B = [], I = [], h01 = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); }, nb = near ? 10 : 8;
  for (let i = 0; i < nb; i++) { const a = i * 2.39996 + h01(i) * 0.9, r = 0.02 + h01(i + 9) * (near ? 0.17 : 0.24), a2 = a + (h01(i + 70) - 0.5) * 2.6, l = 0.03 + h01(i + 20) * 0.15, h = 0.13 + h01(i + 31) * 0.17, w = (near ? 0.0085 : 0.017) + h01(i + 42) * 0.005, c = Math.cos(a2), s = Math.sin(a2), bx = Math.cos(a) * r, bz = Math.sin(a) * r, k = v.length / 3; for (const [t, L, W] of near ? [[0, 0, 1], [0.55, 0.3, 0.85], [1, 1, 0]] : [[0, 0, 1], [1, 1, 0]]) for (const e of W ? [-1, 1] : [0]) { v.push(bx + c * l * L - s * w * W * e, h * t, bz + s * l * L + c * w * W * e); N.push(-c * 0.5, 0.8, -s * 0.5); B.push(t, h01(i + 53)); } if (near) I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); else I.push(k, k + 1, k + 2); }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 2)); g.setIndex(I); const S = new Float32Array(n * 4); for (let i = 0; i < n; i++) { S[i * 4] = (i * 0.7548776662) % 1; S[i * 4 + 1] = (i * 0.5698402910) % 1; S[i * 4 + 2] = h01(i + 0.5); S[i * 4 + 3] = h01(i + 0.25); } g.setAttribute('aS', new T.InstancedBufferAttribute(S, 4)); g.instanceCount = n;
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.7, metalness: 0 }); m.customProgramCacheKey = () => 'gazon' + (near ? 1 : 0);
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS', 'uAV'); Object.assign(s.uniforms, { uGr: { value: mask }, uF: { value: floor.a }, uFk: { value: floor.k }, uGR: { value: new T.Vector3(...R) } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute vec4 aS;attribute vec2 aB;uniform sampler2D uGr,uF;uniform float uT,uFk;uniform vec3 uGR;varying float vT;varying vec3 vW,vK;' + NOISE], ['beginnormal_vertex', 'float ga=aS.z*43.98;mat2 gm=mat2(cos(ga),sin(ga),-sin(ga),cos(ga));vec3 objectNormal=normalize(vec3(gm*normal.xz,normal.y));'],
      ['begin_vertex', `vec3 transformed=vec3(0.,-900.,0.);
      {vec2 f=-vec2(viewMatrix[0][2],viewMatrix[2][2]);f/=max(length(f),.05);vec2 c=cameraPosition.xz+f*uGR.z,o=c-uGR.y,q=o+mod(aS.xy*uGR.y*2.-o,uGR.y*2.);float di=length(q-c),k=smoothstep(.3,.62,texture2D(uGr,vec2(q.x/60.+.5,.5-q.y/60.)).r)*(1.-smoothstep(uGR.y*.8,uGR.y,di));if(uGR.x>0.)k*=smoothstep(uGR.x-1.4,uGR.x,length(q-cameraPosition.xz-f*4.6));if(uGR.x<=0.)k*=smoothstep(.45,1.9,distance(cameraPosition,vec3(q.x,.2,q.y)));
      if(k>.03){float h=(.55+.8*aS.w)*k*(.6+.75*vn(q*.55)),t=aB.x;vec3 p=vec3(gm*position.xz*(.8+.5*aS.w),position.y*h).xzy;p.xz+=t*t*.045*vec2(sin(uT*1.5+q.x*.7+q.y*.4)+.4*sin(uT*4.+aS.z*30.),cos(uT*1.25+q.y*.6));transformed=p+vec3(q.x,0.,q.y);vec3 z=textureLod(uF,q*uFk,3.5).rgb;z=z*z;float y=step(.93,fract(aS.z*7.+aB.y));vK=mix(z*vec3(1.05,1.2,.8)*(.95+.7*aB.y),vec3(.34,.27,.12)*dot(z,vec3(3.)),y*.8);}}
      vT=aB.x;vW=transformed;`]]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying float vT;varying vec3 vW,vK;float gAO;vec3 gT;' + LAMP + SKYVIS], ['color_fragment', 'diffuseColor.rgb=vK*mix(.5,1.75,vT);gAO=mix(.35,1.,vT)*aoAt(vW+vec3(0.,.2,0.));gT=vK*vec3(1.5,1.6,.6)*vT;'], ['normal_fragment_begin', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'], ['lights_physical_pars_fragment', '@' + TRECE], ['lights_fragment_begin', soft()], ['aomap_fragment', OCC], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW);']]);
  };
  const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; o.userData.n = n; return o;
}
// Frunze care cad încet, răsucindu-se.
export function drift(map, n, H, S = 46) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('normal', q.attributes.normal); g.setAttribute('uv', q.attributes.uv); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('aS', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new T.MeshStandardMaterial({ map, side: T.DoubleSide, alphaTest: 0.45, roughness: 0.7 }); m.customProgramCacheKey = () => 'cade';
  m.onBeforeCompile = z => { use(z, 'uT'); z.vertexShader = patch(z.vertexShader, [['common', '@\nattribute vec4 aS;uniform float uT;mat3 rs(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}'], ['uv_vertex', '@\nvMapUv=vec2(.625+floor(aS.z*6.)*.0625+uv.x*.0576,.9922-uv.y*.1153);'], ['beginnormal_vertex', 'float ft=uT+aS.w*90.;mat3 fr=rs(vec3(1.2+sin(ft*1.9+aS.x*9.)*.9,ft*(.7+aS.y),sin(ft*1.4)*.6));vec3 objectNormal=fr*normal;'],
    ['begin_vertex', `float fh=fract(aS.w+uT*(.035+.03*aS.z));vec3 fc=vec3((aS.x-.5)*${S.toFixed(1)}+sin(ft*.9)*.8+fh*2.,${H.toFixed(1)}*(1.-fh),(aS.y-.5)*${S.toFixed(1)}+cos(ft*.7)*.7),transformed=fr*(position*(.24+.09*aS.x))*smoothstep(.7,2.2,distance(fc,cameraPosition))+fc;`]]);
    z.fragmentShader = patch(z.fragmentShader, [['map_fragment', 'vec4 t=texture2D(map,vMapUv);diffuseColor.rgb=t.rgb*t.rgb;diffuseColor.a=t.a;']]); }; const o = new T.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.userData.n = n; return o;
}
