// Efecte: pene, fum, scântei, trasoare, pâine, valize, grenade, dosare și pălării căzute.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, box, hex } from './geo.js';
import { worldMaterial, NOISE, clock } from './look.js';
import { hatGeo } from './pigeons.js';

const N = 240, P = 300, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), col = new T.Color(), UP = new T.Vector3(0, 1, 0), R = Math.random;
const M = (g, m) => { g.userData.mat = m; return g; }, put = (g, x, y, z) => g.translate(x, y, z), cache = {}, once = (k, f) => cache[k] ||= f();

const suitcase = () => once('case', () => {
  const p = [], add = (g, x, y, z, c, m = 14) => p.push(M(paint(put(g, x, y, z), c), m));
  add(box(1.02, 0.66, 0.42, 0.09), 0, 0.36, 0, '#a35a34'); add(box(1.04, 0.05, 0.44, 0.02), 0, 0.42, 0, '#5d3020'); for (const x of [-0.3, 0.3]) { add(box(0.1, 0.69, 0.45, 0.03), x, 0.36, 0, '#e8cd97'); add(box(0.13, 0.09, 0.05, 0.02), x, 0.5, 0.225, '#d9a94a', 13); }
  for (const x of [-1, 1]) for (const y of [0.09, 0.63]) for (const z of [-1, 1]) add(new T.SphereGeometry(0.075, 8, 6), x * 0.46, y, z * 0.16, '#d9a94a', 13);
  const h = new T.TorusGeometry(0.13, 0.03, 7, 14, Math.PI); add(h, 0, 0.7, 0, '#3a2320'); const st = new T.CylinderGeometry(0.11, 0.11, 0.012, 18); st.rotateX(Math.PI / 2); add(st, 0.02, 0.24, 0.212, '#1f8f86', 0); const s2 = box(0.2, 0.13, 0.012, 0.004); s2.rotateZ(0.22); add(s2, -0.02, 0.56, 0.212, '#f3c64b', 0); return merge(p);
});
const chute = () => once('chute', () => {
  const p = [], g = new T.SphereGeometry(1.55, 32, 10, 0, 6.2832, 0, 1.3), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), y = a.getY(i), k = Math.abs(Math.sin(Math.atan2(x, z) * 4)), r = Math.hypot(x, z) / 1.5; a.setXYZ(i, x * (1 - (1 - k) * 0.08 * r), y * 0.82 + k * 0.1 * r, z * (1 - (1 - k) * 0.08 * r)); } g.computeVertexNormals(); put(g, 0, 2.15, 0); M(paint(g, (x, y, z) => hex(Math.floor((Math.atan2(x, z) + 3.1416) / 0.7854) & 1 ? '#f0533f' : '#fff4e2')), 7); p.push(g);
  for (let i = 0; i < 8; i++) { const an = i * 0.7854, x = Math.sin(an) * 1.46, z = Math.cos(an) * 1.46, L = Math.hypot(x, 1.8, z), r = new T.CylinderGeometry(0.011, 0.011, L, 4), qq = new T.Quaternion().setFromUnitVectors(UP, new T.Vector3(x, 1.8, z).normalize()); r.applyQuaternion(qq); p.push(M(paint(put(r, x / 2, 1.6, z / 2), '#fff4e2'), 0)); } return merge(p);
});
const grenade = () => once('nade', () => { const p = [], b = new T.SphereGeometry(0.17, 14, 10), a = b.attributes.position; for (let i = 0; i < a.count; i++) { const k = 1 + 0.05 * Math.sign(Math.sin(Math.atan2(a.getX(i), a.getZ(i)) * 6)) * (Math.abs(a.getY(i)) < 0.13 ? 1 : 0); a.setXYZ(i, a.getX(i) * k, a.getY(i) * 1.15, a.getZ(i) * k); } b.computeVertexNormals(); p.push(M(paint(b, '#4a6b42'), 4), M(paint(put(new T.CylinderGeometry(0.055, 0.065, 0.09, 10), 0, 0.22, 0), '#c9a24a'), 13), M(paint(put(box(0.04, 0.22, 0.05, 0.01), 0.075, 0.18, 0), '#c9a24a'), 13), M(paint(put(new T.TorusGeometry(0.05, 0.012, 6, 14), -0.09, 0.24, 0), '#e8e2d2'), 13)); return merge(p); });
const cracker = () => once('crk', () => merge([M(paint(put(new T.CylinderGeometry(0.07, 0.07, 0.34, 12), 0, 0, 0), '#e23b35'), 7), M(paint(put(new T.CylinderGeometry(0.073, 0.073, 0.07, 12), 0, 0.08, 0), '#f7cf4a'), 0), M(paint(put(new T.CylinderGeometry(0.013, 0.013, 0.12, 5), 0.02, 0.22, 0), '#efe6d2'), 0)]));
const folder = () => once('file', () => { const p = [], add = (g, x, y, z, c, m = 0) => p.push(M(paint(put(g, x, y, z), c), m)); add(box(0.62, 0.8, 0.03, 0.01), 0, 0, -0.025, '#d9a55a'); add(box(0.22, 0.09, 0.03, 0.01), -0.17, 0.43, -0.025, '#d9a55a'); add(box(0.55, 0.74, 0.02, 0.004), 0.015, 0.015, 0, '#fffaf0'); add(box(0.62, 0.74, 0.025, 0.01), 0, -0.03, 0.022, '#eebd72'); const s = new T.TorusGeometry(0.12, 0.018, 6, 22); add(s, 0.08, -0.1, 0.036, '#c9302c'); add(box(0.3, 0.055, 0.012, 0.003).rotateZ(0.2), 0.08, -0.1, 0.042, '#c9302c'); for (let i = 0; i < 3; i++) add(box(0.34 - i * 0.07, 0.022, 0.008, 0.002), -0.08 - i * 0.035, 0.22 - i * 0.06, 0.036, '#7a5a34'); return merge(p); });
const slice = () => once('slice', () => { const s = new T.Shape(); s.moveTo(-0.26, -0.25); s.lineTo(0.26, -0.25); s.lineTo(0.27, 0.06); s.bezierCurveTo(0.42, 0.1, 0.38, 0.34, 0.2, 0.32); s.bezierCurveTo(0.08, 0.38, -0.08, 0.38, -0.2, 0.32); s.bezierCurveTo(-0.38, 0.34, -0.42, 0.1, -0.27, 0.06); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 8 }), n = g.attributes.normal, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) (Math.abs(n.getZ(i)) > 0.9 ? col.set('#f6dfae') : col.set('#b9713a')).toArray(c, i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.rotateX(-Math.PI / 2); return merge([M(g, 14)]); });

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
    this.cr = I(new T.IcosahedronGeometry(0.075, 0), new T.MeshStandardMaterial({ color: '#f2d08e', roughness: 0.9 }), 54); this.cr.receiveShadow = true; this.pm = worldMaterial({ prop: true, k: 3 }); this.hm = worldMaterial({ prop: true, k: 5 }); this.hm.side = this.pm.side = T.DoubleSide;
    const pg = new T.InstancedBufferGeometry(), pl = new T.PlaneGeometry(1, 1); pg.index = pl.index; pg.setAttribute('position', pl.attributes.position); for (const [k, n] of [['iP', 4], ['iC', 4], ['iS', 2]]) pg.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(P * n), n).setUsage(T.DynamicDrawUsage)); pg.instanceCount = 0;
    this.pu = new T.Mesh(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uT: clock, uAmb: { value: new T.Color(1, 1, 1) } }, vertexShader: PUFF_V, fragmentShader: PUFF_F })); this.pu.frustumCulled = false; this.pu.renderOrder = 8; scene.add(this.pu);
    this.tm = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }); this.tg = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
    this.rg = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.bread = new T.Mesh(slice(), this.pm); this.bread.castShadow = true; this.bread.visible = false; scene.add(this.bread);
  }
  light(l) { this.pu.material.uniforms.uAmb.value.copy(hex(l.sky)).multiplyScalar(l.hi * 0.42).add(hex(l.sun).multiplyScalar(l.si * 0.17)); }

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
    for (let i = 0; i < 54; i++) { const a = R() * 6.28, r = 0.35 + Math.sqrt(R()) * 2.5, s = 0.55 + R() * 0.7; this.cr.setMatrixAt(i, m4.compose(v.set(c.x + Math.cos(a) * r, 0.045, c.z + Math.sin(a) * r), q.setFromEuler(e.set(a * 3, a, r)), s3.set(s, s * 0.8, s))); this.cr.setColorAt(i, col.set(i % 4 ? '#ffffff' : '#c98a4e')); } this.cr.count = 54; this.cr.instanceMatrix.needsUpdate = true; this.cr.instanceColor.needsUpdate = true;
  }
  thing(g, o = {}) { const m = new T.Mesh(g, o.mat || this.pm); m.castShadow = true; m.receiveShadow = true; this.scene.add(m); return m; }
  addCrate(c) { c.mesh = this.thing(suitcase()); c.para = new T.Mesh(chute(), this.hm); c.para.castShadow = true; c.mesh.add(c.para); this.crates.push(c); }
  dropCrate(c) { this.scene.remove(c.mesh); this.crates = this.crates.filter(o => o !== c); }
  addBomb(b) { b.mesh = this.thing(b.k ? cracker() : grenade()); this.bombs.push(b); }
  dropBomb(b) { this.scene.remove(b.mesh); this.bombs = this.bombs.filter(o => o !== b); }
  addFile(f) { f.mesh = this.thing(folder()); this.files.push(f); }
  dropFile(f, to) { // dosarul luat zboară spre tine, urmat de câteva foi
    this.files = this.files.filter(o => o !== f); if (to) this.took.push({ m: f.mesh, to, t: 0, y: f.mesh.position.y }); else this.scene.remove(f.mesh); for (let i = 0; i < 10; i++) { const a = R() * 6.28; this.p.push({ k: 0, x: f.x, y: 0.6, z: f.z, vx: Math.cos(a) * 1.6, vy: 2 + R() * 2, vz: Math.sin(a) * 1.6, l: 1.4, t: 0, rx: a, rz: a, c: '#fffaf0', s: 0.7 }); } this.sparks(f.x, 0.5, f.z, 10, '#ffe08a', 3); }
  dropHat(id, x, y, z) { const a = R() * 6.28, m = this.thing(once('h_' + id, () => hatGeo(id)), { mat: this.hm }); this.hats.push({ m, x, y, z, vx: Math.cos(a) * 1.4, vy: 4.4, vz: Math.sin(a) * 1.4, rx: 0, rs: 5 + R() * 5, ry: a, n: 0 }); while (this.hats.length > 12) this.scene.remove(this.hats.shift().m); }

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
    for (const c of this.crates) { const up = c.y > 0.02, sw = up ? Math.sin(time * 1.7 + c.id) * 0.14 : 0; c.mesh.position.set(c.x, c.y, c.z); c.para.visible = up; c.mesh.rotation.set(0, up ? Math.sin(time * 0.6 + c.id) * 0.7 : (c.id * 1.7) % 6.28, sw); if (up) c.was = 1; else if (c.was) { c.was = 0; this.smoke(c.x, 0.15, c.z, 7, '#e6dccd', 1); } }
    for (const b of this.bombs) { b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += dt * 9; b.mesh.rotation.z += dt * 4; const z = b.k ? 1.1 : 1 + Math.max(0, Math.sin(b.t * 18)) * 0.25; b.mesh.scale.setScalar(z); if (b.k && R() < dt * 40) this.puff(b.x, b.y + 0.2, b.z, 0.22, '#ffd27a', 0.18, { g: 1, vy: 1 }); }
    for (const o of this.took) { o.t += dt * 2.6; const k = Math.min(1, o.t), p = o.m.position, a = 1 - (1 - k) ** 2; p.x += (o.to.x - p.x) * a; p.z += (o.to.z - p.z) * a; p.y = o.y + Math.sin(k * 3.1416) * 0.9 + (o.to.y + 0.7 - o.y) * k; o.m.rotation.y += dt * 14; o.m.scale.setScalar(Math.max(0.02, 1 - k * k)); if (k >= 1) this.scene.remove(o.m); } this.took = this.took.filter(o => o.t < 1);
    for (const o of this.files) { o.mesh.position.set(o.x, 0.62 + Math.sin(time * 2 + o.id * 2) * 0.07 + (o.p || 0) * 0.35, o.z); o.mesh.rotation.set(-0.12, time * (1.1 + (o.p || 0) * 9) + o.id, 0.08); }
  }
  clear() {
    for (const c of [...this.crates]) this.dropCrate(c); for (const b of [...this.bombs]) this.dropBomb(b); for (const o of this.files) this.scene.remove(o.mesh); for (const o of this.took) this.scene.remove(o.m); this.took = []; for (const h of this.hats) this.scene.remove(h.m); for (const t of this.tr) { this.scene.remove(t.m); t.m.material.dispose(); } for (const r of this.rings) if (r.m) { this.scene.remove(r.m); r.m.material.dispose(); }
    this.tr = []; this.p = []; this.rings = []; this.hats = []; this.files = []; this.setCrumbs(null);
  }
}
