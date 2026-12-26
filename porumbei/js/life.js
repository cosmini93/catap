// Viața din jurul stolului: oamenii (vezi oameni.js), pisica, uliul, pescărușii și vrabia informatoare. Animalele stau într-o singură plasă.
import * as T from '../vendor/three.module.min.js';
import { merge, sculpt, hex, mix, paint } from './geo.js';
import { U, rep } from './look.js';
import { People } from './oameni.js';
import { cat } from './fiare.js';

const MAXJ = 160, m1 = new T.Matrix4(), e1 = new T.Euler(), q1 = new T.Quaternion(), p1 = new T.Vector3(), s1 = new T.Vector3();
const mat = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new T.Matrix4().compose(p1.set(x, y, z), q1.setFromEuler(e1.set(rx, ry, rz, 'YXZ')), s1.set(s, s, s));

const bead = (x, y, z, r, c, sx = 1, sy = 1, sz = 1, rz = 0, n = 8) => { const g = new T.SphereGeometry(r, n, n - 2); g.scale(sx, sy, sz); if (rz) g.rotateZ(rz); g.translate(x, y, z); return paint(g, c); };
const memo = {}, keep = (k, f) => memo[k] ||= f();

// ---- animale ----
// pene desenate pe o plasă fină, cu altă culoare pe dedesubt: f(u, v) = locul, col(u, v, sus) = culoarea
function plume(parts) {
  const P = [], C = [], N = [], I = []; for (const { nu, nv, f, col } of parts) for (const s of [1, -1]) { const o = P.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = f(u, v), c = col(u, v, s > 0); P.push(p[0], p[1] + s * 0.004, p[2]); C.push(c.r, c.g, c.b); const z = (0.5 - v) * 0.7, l = Math.hypot(1, z); N.push(0, s / l, z / l); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = o + i * (nv + 1) + j, a = q, b = q + 1, c = q + nv + 1, d = c + 1, A = [P[b * 3] - P[a * 3], P[b * 3 + 2] - P[a * 3 + 2]], B = [P[c * 3] - P[a * 3], P[c * 3 + 2] - P[a * 3 + 2]], up = A[1] * B[0] - A[0] * B[1] > 0; if (up === s > 0) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
const bars = (c, d, x, w, k = 0.75) => Math.sin(x) > w ? mix(c, d, k) : c;
function wingG(sd, o) { // aripă deschisă: brațul, plus penele răsfirate de la vârf. o: {l lungime, c lățime, a/b deasupra, u/w dedesubt, n pene, t unghiuri}
  const a = hex(o.a), b = hex(o.b), ua = hex(o.u || o.a), ub = hex(o.w || o.b), L = o.l, W = o.c, n = o.n || 6, [t0, t1] = o.t || [0.06, -1.0], q = 22 / W, z0 = u => W * (0.17 * Math.sin(u * 2.6) - u * u * 0.12), hand = 0.72;
  const parts = [{ nu: 18, nv: 8, f: (u, v) => [sd * L * hand * u, W * (0.09 * Math.sin(v * 2.7) + 0.05 * Math.sin(u * 3)), z0(u) - v * W * (1 - 0.16 * u) * (1 + (v > 0.9 ? 0.07 * Math.abs(Math.sin(u * 25)) : 0))], col: (u, v, top) => top ? mix(bars(a, b, v * W * q + u * 2, 0.45, 0.5), b, v < 0.14 ? 0.35 : 0) : bars(mix(ua, a, v < 0.2 ? 0.55 : 0), ub, v * W * q + u, 0.5) }];
  for (let k = 0; k < n; k++) { const h = k / (n - 1 || 1), t = t0 + (t1 - t0) * h, len = L * (o.point ? 0.52 - h * 0.26 : 0.4 - h * 0.09 + Math.sin(h * 3) * 0.03), rx = L * (hand - 0.1 + h * 0.02), rz = z0(hand) - W * (0.05 + h * 0.72), wd = W * (o.point ? 0.3 : 0.2), c = Math.cos(t), s = Math.sin(t); parts.push({ nu: 7, nv: 2, f: (u, v) => { const w = (v - 0.5) * wd * (u < 0.35 ? 0.8 + u * 0.6 : 1.01 - Math.pow((u - 0.35) / 0.65, 3) * 0.86); return [sd * (rx + c * u * len - s * w), W * (0.06 + 0.05 * Math.sin(v * 3.1) + u * u * 0.16 - h * 0.012), rz + s * u * len - c * w]; }, col: (u, v, top) => top ? mix(a, b, 0.25 + u * 0.75) : mix(bars(ua, ub, u * 24, 0.45, 0.65), ub, Math.max(0, u - 0.5) * 1.9) }); }
  return plume(parts);
}
const fanG = (n, len, w, spread, a, b, ua, ub) => plume(Array.from({ length: n }, (_, k) => { const t = (k / (n - 1) - 0.5) * spread, c = Math.cos(t), s = Math.sin(t), y = Math.abs(k / (n - 1) - 0.5) * -0.03; return { nu: 9, nv: 2, f: (u, v) => { const q = (v - 0.5) * w * (0.45 + u * 0.55) * (u > 0.9 ? 0.8 : 1); return [s * u * len + c * q, y + 0.02 * Math.sin(v * 3.1), -c * u * len + s * q]; }, col: (u, v, top) => u > 0.95 ? hex(ua) : top ? bars(hex(a), hex(b), u * 22, 0.35, 0.8) : bars(hex(ua), hex(ub), u * 22, 0.35, 0.8) }; })); // coadă în evantai
const hawkGeo = () => keep('hawk', () => { const br = hex('#6b4a30'), pl = hex('#ead9bd'), f = (x, y, z) => y < 0.02 ? z > 0.42 ? mix(pl, br, 0.25) : bars(pl, br, z * 36 + Math.abs(x) * 9, 0.5, 0.6) : br; return { body: merge([sculpt([{ p: [0, 0, 0.05], r: [0.3, 0.27, 0.72], c: f, k: 0.1 }, { p: [0, 0.08, 0.72], r: [0.21, 0.2, 0.25], c: '#5a3c26', k: 0.12 }, { a: [0, 0.06, 0.92], b: [0, -0.03, 1.06], r: 0.07, q: 0.02, c: '#f0b429', k: 0.03 }, { a: [0.13, -0.2, -0.05], b: [0.16, -0.42, 0.1], r: 0.06, q: 0.045, m: 1, c: '#f0b429', k: 0.03 }], 0.062), ...[-1, 1].flatMap(k => [bead(k * 0.15, 0.13, 0.82, 0.05, '#ffd21f'), bead(k * 0.175, 0.135, 0.845, 0.026, '#0b0a0a')]), fanG(7, 0.95, 0.2, 0.85, '#7a5636', '#3a281b', '#e9d9bf', '#5a3f2a').translate(0, 0.02, -0.5)]), wl: wingG(-1, { l: 2.6, c: 1.0, a: '#7a5636', b: '#33231a', u: '#eadabf', w: '#6d4c31' }), wr: wingG(1, { l: 2.6, c: 1.0, a: '#7a5636', b: '#33231a', u: '#eadabf', w: '#6d4c31' }) }; });
const gullGeo = () => keep('gull', () => ({ body: merge([sculpt([{ p: [0, 0, 0], r: [0.24, 0.22, 0.62], c: '#fbfbfb', k: 0.1 }, { p: [0, 0.1, 0.55], r: [0.18, 0.17, 0.21], c: '#ffffff', k: 0.1 }, { a: [0, 0.07, 0.72], b: [0, 0.03, 0.98], r: 0.05, q: 0.03, c: '#f2b01e', k: 0.03 }, { a: [0, 0.0, -0.5], b: [0, 0.02, -0.95], r: 0.12, q: 0.05, c: '#ffffff', k: 0.08 }], 0.09), bead(-0.14, 0.16, 0.63, 0.035, '#16181c'), bead(0.14, 0.16, 0.63, 0.035, '#16181c')]), wl: wingG(-1, { l: 1.9, c: 0.56, a: '#aebac6', b: '#23262d', u: '#f4f6f8', w: '#8d98a5', n: 4, t: [-0.08, -0.62], point: 1 }), wr: wingG(1, { l: 1.9, c: 0.56, a: '#aebac6', b: '#23262d', u: '#f4f6f8', w: '#8d98a5', n: 4, t: [-0.08, -0.62], point: 1 }) }));
const sparrowGeo = () => keep('sparrow', () => ({ body: merge([sculpt([{ p: [0, 0, 0], r: [0.17, 0.17, 0.25], c: (x, y) => hex(y > 0.03 ? '#8a5a34' : '#e6d6bf'), k: 0.06 }, { p: [0, 0.16, 0.17], r: [0.125, 0.12, 0.13], c: (x, y, z) => hex(y > 0.215 ? '#6e4527' : z > 0.22 && y < 0.11 ? '#2a221e' : '#efe3d1'), k: 0.05 }, { a: [0, 0.15, 0.28], b: [0, 0.14, 0.36], r: 0.032, q: 0.01, c: '#2a221e', k: 0.01 }, { a: [0, 0.02, -0.2], b: [0, 0.03, -0.46], r: 0.06, q: 0.045, c: '#5d3d24', k: 0.05 }], 0.03), bead(-0.1, 0.19, 0.235, 0.022, '#0b0a0a'), bead(0.1, 0.19, 0.235, 0.022, '#0b0a0a')]), wl: wingG(-1, { l: 0.52, c: 0.26, a: '#8a5a34', b: '#4b321f', u: '#d9c4a6', w: '#7c5a3c', n: 4 }), wr: wingG(1, { l: 0.52, c: 0.26, a: '#8a5a34', b: '#4b321f', u: '#d9c4a6', w: '#7c5a3c', n: 4 }) }));

// ---- plasa comună ----
export class Life {
  constructor() { this.parts = []; this.n = 0; this.data = new Float32Array(MAXJ * 16); this.acts = []; this.group = new T.Group(); this.people = new People(14); this.group.add(this.people.group); }
  joint(g) { const j = this.n++; const c = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) c.setAttribute(k, g.attributes[k]); if (g.index) c.setIndex(g.index); c.setAttribute('aJ', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(j), 1)); this.parts.push(c); return j; }
  set(j, m) { m.toArray(this.data, j * 16); }
  build() {
    this.tex = new T.DataTexture(this.data, 4, MAXJ, T.RGBAFormat, T.FloatType); this.tex.needsUpdate = true; if (!this.parts.length) return this; const uJ = { value: this.tex };
    const J = 'attribute float aJ;uniform highp sampler2D uJ;mat4 jm(){int j=int(aJ+.5);return mat4(texelFetch(uJ,ivec2(0,j),0),texelFetch(uJ,ivec2(1,j),0),texelFetch(uJ,ivec2(2,j),0),texelFetch(uJ,ivec2(3,j),0));}';
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }); m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uJ, uL: U.uL, uLS: U.uLS, uWet: U.uWet });
      s.vertexShader = rep(rep(rep(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vW;' + J), '#include <beginnormal_vertex>', 'mat4 jj=jm();vec3 objectNormal=mat3(jj)*normal;'), '#include <begin_vertex>', 'vec3 transformed=(jj*vec4(position,1.)).xyz;vW=transformed;');
      s.fragmentShader = rep(rep(rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vW;uniform sampler2D uL;uniform float uLS,uWet;'), '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(texture2D(uL,vW.xz/uLS+.5).rgb*1.7*exp(-max(vW.y-2.,0.)*.16)+.1*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.));'), '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.35,uWet);');
    };
    const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = s => { s.uniforms.uJ = uJ; s.vertexShader = rep(rep(s.vertexShader, '#include <common>', '#include <common>\n' + J), '#include <begin_vertex>', 'vec3 transformed=(jm()*vec4(position,1.)).xyz;'); };
    const o = this.mesh = new T.Mesh(merge(this.parts, { aJ: [1, 0] }), m); o.customDepthMaterial = d; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); this.parts = null; this.update(0, 0.016); return this;
  }
  person(kind, x, z, ry, o = {}) { const a = this.people.actor(o.sit && kind === 'doamna' ? 'doamna_s' : kind, x, z, ry, o); this.acts.push(a); return a; } // o: { idle, walk: [[x, z], …], speed, sit, seat, y }
  bird(kind, path) { // uliu, pescăruș sau vrabie; path(t, dt, stare) întoarce {x,y,z,ry,roll,pitch,flap,s} sau null = ascuns
    const g = { hawk: hawkGeo, gull: gullGeo, sparrow: sparrowGeo }[kind](), J = [this.joint(g.body), this.joint(g.wl), this.joint(g.wr)], H = new T.Matrix4().makeScale(0, 0, 0), a = { update: (t, dt) => { const s = path(t, dt, a); if (!s) { for (const j of J) this.set(j, H); return; } const r = mat(s.x, s.y, s.z, s.pitch || 0, s.ry, s.roll || 0, s.s || 1), f = s.flap || 0; this.set(J[0], r); this.set(J[1], m1.multiplyMatrices(r, mat(kind === 'sparrow' ? -0.12 : -0.2, 0.06, kind === 'sparrow' ? 0.08 : 0.2, 0, 0, -f))); this.set(J[2], m1.multiplyMatrices(r, mat(kind === 'sparrow' ? 0.12 : 0.2, 0.06, kind === 'sparrow' ? 0.08 : 0.2, 0, 0, f))); } }; this.acts.push(a); return a;
  }
  cat(get) { this.acts.push(cat(this.people, get)); }
  update(t, dt) { for (const a of this.acts) a.update(t, dt); if (this.tex) this.tex.needsUpdate = true; }
  dispose() { this.people.dispose(); this.tex?.dispose(); this.mesh?.geometry.dispose(); this.mesh?.material.dispose(); this.mesh?.customDepthMaterial.dispose(); }
}
