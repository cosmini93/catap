// Împrejurimile: o fotografie la 360 de grade, întinsă pe un decor simplu (pământ, ziduri, cer), plus lumina care vine din ea.
import * as T from '../vendor/three.module.min.js';
import { photo } from './assets.js';

const D = Math.PI / 180, one = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const GREY = one(120, 124, 130), UP = { uPh: { value: GREY }, uPc: { value: new T.Vector4(0, 5.6, 0, 0) } };
// Rândurile de sus (14%) țin cerul de la 90 la 50 de grade, restul coboară până la -35. Lumina e strânsă cu y = x / (1 + x), apoi gama 2,2.
export const PHOTO = `uniform sampler2D uPh;uniform vec4 uPc;
vec3 phDec(vec3 s){s=pow(s,vec3(2.2));return s/(1.-min(s,vec3(.96)));}
vec2 phUv(vec3 d){float az=atan(d.x,-d.z)+uPc.w,el=atan(d.y,length(d.xz));return vec2(az*.15915494+.5,min(el>.8726646?.14*(1.5707963-el)/.6981317:.14+.86*(.8726646-el)/1.4835299,.998));}
vec3 phDir(vec3 d){vec2 u=phUv(d),x=dFdx(u),y=dFdy(u);x.x-=floor(x.x+.5);y.x-=floor(y.x+.5);return phDec(textureGrad(uPh,u,x,y).rgb);}\n`;

export const panorama = (R, id) => photo(R, `pano/${id}.webp`, 4096, 1125, { o: { wrapT: T.ClampToEdgeWrapping } });
// p: { h: înălțimea aparatului, rot: grade, d: [[azimut în poză, distanță, cât de jos coboară zidul]…] }
export const sunDir = p => { const a = (p.sun.az - (p.rot || 0)) * D, e = p.sun.el * D; return new T.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };
export function scenery(p) {
  const h = p.h, L = p.d.slice().sort((a, b) => a[0] - b[0]), A = new Set(L.map(l => l[0])); for (let a = -180; a <= 180; a += 3) A.add(a); const az = [...A].filter(a => a >= -180 && a <= 180).sort((a, b) => a - b), P = [], I = [];
  const at = a => { let i = L.findIndex(l => l[0] >= a); const n = i < 0 ? L[0] : L[i], o = i <= 0 ? L[L.length - 1] : L[i - 1], w = (n[0] - o[0] + 360) % 360 || 1, k = Math.min(1, ((a - o[0] + 360) % 360) / w); return [o[1] + (n[1] - o[1]) * k, (o[2] || 0) + ((n[2] || 0) - (o[2] || 0)) * k]; };
  for (const a of az) { const [d, y0] = at(a), g = (a - (p.rot || 0)) * D, s = Math.sin(g), c = -Math.cos(g), yb = y0 || -0.05; for (const [r, y] of y0 < 0 ? [[d, y0], [d, y0], [d, y0], [d, h + d], [d * 0.55, h + d * 1.9], [0.01, h + d * 2.2]] : [[Math.min(24, d - 1), yb], [Math.min(24, d - 1) * 0.5 + d * 0.5, yb], [d, yb], [d, h + d], [d * 0.55, h + d * 1.9], [0.01, h + d * 2.2]]) P.push(s * r, y, c * r); }
  for (let i = 0; i < az.length - 1; i++) for (let k = 0; k < 5; k++) { const q = i * 6 + k; I.push(q, q + 1, q + 7, q, q + 7, q + 6); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const m = new T.ShaderMaterial({ side: T.DoubleSide, fog: false, uniforms: UP, vertexShader: 'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: `varying vec3 vP;${PHOTO}void main(){gl_FragColor=vec4(phDir(vP-uPc.xyz),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -1; return o;
}
// Lumina din jur: aceeași fotografie, cu pământul de sub orizont înlocuit de culoarea lui medie.
export function lightFrom(R, p) {
  const sc = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { ...UP, g: { value: new T.Color(...p.ground) } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 g;${PHOTO}void main(){vec3 n=normalize(d);vec3 c=phDec(textureLod(uPh,phUv(n),1.).rgb);gl_FragColor=vec4(mix(g,min(c,vec3(12.)),smoothstep(-.16,-.05,n.y)),1.);}` }), s = new T.Mesh(new T.SphereGeometry(50, 32, 20), m);
  sc.add(s); const tm = R.toneMapping, au = R.shadowMap.autoUpdate; R.toneMapping = T.NoToneMapping; R.shadowMap.autoUpdate = false; const G = new T.PMREMGenerator(R), rt = G.fromScene(sc, 0, 0.1, 200); R.toneMapping = tm; R.shadowMap.autoUpdate = au; G.dispose(); s.geometry.dispose(); m.dispose(); return rt;
}
