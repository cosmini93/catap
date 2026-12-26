// Fotografiile jocului: se aduc o singură dată, se despachetează pe placa video și se refac dacă telefonul golește memoria.
import * as T from '../vendor/three.module.min.js';

const BASE = new URL('../img/', import.meta.url), blobs = new Map(); export const live = new Map();
export const progress = { n: 0, d: 0, on: null };
export const opt = { half: false }; // telefoane slabe: texturi la jumătate de mărime
const blob = name => { let p = blobs.get(name); if (p) return p; progress.n++; p = fetch(new URL(name, BASE)).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).catch(() => null).then(b => { progress.d++; if (!b) blobs.delete(name); progress.on?.(progress.d / progress.n); return b; }); blobs.set(name, p); return p; };
const image = (src, cors) => new Promise((ok, no) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
export async function picture(name) { // dă o imagine gata decodată sau null
  const b = await blob(name); if (!b) return image(new URL(name, BASE).href, true).catch(() => null);
  try { return await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { const u = URL.createObjectURL(b); return image(u).catch(() => null).finally(() => setTimeout(() => URL.revokeObjectURL(u), 4000)); }
}
export const fetchAll = names => Promise.all(names.map(blob));

// ---- desenat dintr-o imagine într-o textură ----
const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad);
const pass = (frag, u = {}) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, ...u }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + frag });
export function draw(R, mat, rt, layer = 0) { const o = R.getRenderTarget(), s = R.shadowMap.autoUpdate; quad.material = mat; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt, layer); R.render(scene, cam); R.setRenderTarget(o); R.shadowMap.autoUpdate = s; }
function source(img) { const t = new T.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = false; t.needsUpdate = true; return t; }
const blank = () => { const d = new Uint8Array(24); for (let i = 0; i < 6; i++) d.set(i % 3 === 2 ? [128, 128, 128, 255] : [180, 180, 180, 255], i * 4); const t = new T.DataTexture(d, 3, 2); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; }; // dacă o poză nu vine, rămâne un gri cuminte
function feed(R, img, list) { const t = img ? source(img) : blank(); for (const [m, rt, l] of list) { m.uniforms.t.value = t; draw(R, m, rt, l); m.uniforms.t.value = null; } t.dispose(); img?.close?.(); }
const target = (w, h, o = {}) => { const { n, ...p } = o, s = { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8, colorSpace: T.NoColorSpace, ...p }; return n ? new T.WebGLArrayRenderTarget(w, h, n, s) : new T.WebGLRenderTarget(w, h, s); };
const COPY = pass('void main(){gl_FragColor=vec4(texture2D(t,u).rgb,1.);}'), COPYA = pass('void main(){gl_FragColor=texture2D(t,u);}');
// culoarea stă în stânga, cele două pante ale reliefului în dreapta; rugozitatea se deduce din luminozitate
const COL = pass('uniform vec2 q;void main(){vec2 v=vec2(u.x*2./3.,u.y);vec3 c=texture2D(t,v).rgb;gl_FragColor=vec4(c,clamp(q.x+q.y*sqrt(dot(c*c,vec3(.2126,.7152,.0722))),.04,1.));}', { q: { value: new T.Vector2() } });
const REL = pass('void main(){vec2 p=clamp(u,.002,.998);gl_FragColor=vec4(texture2D(t,vec2((2.+p.x)/3.,p.y*.5)).r,texture2D(t,vec2((2.+p.x)/3.,.5+p.y*.5)).r,dot(texture2D(t,vec2(u.x*2./3.,u.y)).rgb,vec3(.3,.6,.1)),1.);}');

// O poză simplă ajunsă textură cu niveluri de detaliu. o.w, o.h = mărimea dorită
export async function photo(R, name, w, h, o = {}) {
  let e = live.get(name); if (e) return e.tex; const k = opt.half && !o.full ? 0.5 : 1, rt = target(Math.round(w * k), Math.round(h * k), o.o), make = async () => { const i = await picture(name); if (i) feed(R, i, [[o.alpha ? COPYA : COPY, rt]]); return !!i; };
  e = { tex: rt.texture, make, free: () => rt.dispose() }; live.set(name, e); if (!await make()) { live.delete(name); rt.dispose(); return null; } return rt.texture;
}

// Penele porumbeilor: patru planșe gri într-o poză (două pante, lumină, decupaj) și încă una cu dungile, pestrițul și umbra dintre bucăți.
const PENE = pass('vec4 q(vec2 o){return texture2D(t,clamp(u,.0005,.9995)*.5+o);}void main(){gl_FragColor=vec4(q(vec2(0.)).r,q(vec2(.5,0.)).r,q(vec2(0.,.5)).r,q(vec2(.5)).r);}'); export const pene = { a: null, b: null };
export async function feathers(R) {
  if (pene.a) return; const n = opt.half ? 512 : 1024, o = { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }, a = target(n, n, o), b = target(n, n, o); pene.a = a.texture; pene.b = b.texture;
  const make = async () => { const [i, j] = await Promise.all([picture('pene.webp'), picture('penaj.webp')]); if (i) feed(R, i, [[PENE, a]]); if (j) feed(R, j, [[COPY, b]]); return !!i; }; live.set('pene', { make, free() { } }); await make();
}

// Un om: culoarea în stânga pozei; în dreapta, sus, cele două pante ale reliefului și, jos, decupajul părului.
const OMC = pass('void main(){gl_FragColor=vec4(texture2D(t,vec2(u.x*.5,u.y)).rgb,texture2D(t,vec2(.5+u.x*.5,min(.501+u.y*.499,.999))).r);}'), OMN = pass('void main(){vec2 p=clamp(u,.002,.998);gl_FragColor=vec4(texture2D(t,vec2(.5+p.x*.25,p.y*.5)).r,texture2D(t,vec2(.75+p.x*.25,p.y*.5)).r,0.,1.);}');
export async function human(R, k) {
  const key = 'om-' + k; let x = live.get(key); if (x) return x.tex; const n = opt.half || k === 'vrabie' || k === 'pescarus' ? 512 : 1024, o = { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }, a = target(n, n, o), b = target(n / 2, n / 2, o), make = async () => { const i = await picture(`om/${k}.webp`); if (i) feed(R, i, [[OMC, a], [OMN, b]]); return !!i; };
  x = { tex: { a: a.texture, b: b.texture }, make, free: () => { a.dispose(); b.dispose(); } }; live.set(key, x); await make(); return x.tex;
}

// Plantele: culoarea sus, decupajul jos. Aceeași poză pentru toate hărțile.
const VRD = pass('void main(){gl_FragColor=vec4(texture2D(t,vec2(u.x,min(u.y*.5,.4996))).rgb,texture2D(t,vec2(u.x,.5+max(u.y*.5,.0004))).r);}');
export async function plants(R) {
  let x = live.get('verde'); if (x) return x.tex; const k = opt.half ? 0.5 : 1, a = target(2048 * k, 1024 * k, { wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping }), make = async () => { const i = await picture('verde.webp'); if (i) feed(R, i, [[VRD, a]]); return !!i; };
  x = { tex: a.texture, make, free: () => a.dispose() }; live.set('verde', x); if (!await make()) { live.delete('verde'); a.dispose(); return null; } return x.tex;
}

// ---- podele: [latura în unități, rugozitate a, b] ----
const FL = { iarba: [6.2, 0.717, -0.077, 0.17], alee: [2.7, 0.559, 0.186, 0.235], dale: [7.2, 1.182, -0.901, 0.15], istria: [6, 0.155, -0.142, 0.4], peron: [8, 0.62, 0, 0.27], beton: [5, 0.636, -0.26, 0.19], terasa: [9, 1.252, -0.825, 0.26], asfalt: [4, 0.519, 0.486, 0.085], pavele: [4.6, 0.697, -0.482, 0.165], zapada: [7, 0.991, -0.21, 0.82] };
const floors = {}; export const floorOf = k => floors[k];
async function needFloor(R, k) {
  if (floors[k]) return; const n = opt.half ? 512 : 1024, a = target(n, n), b = target(n / 2, n / 2), [w, r, s, m] = FL[k], make = async () => { const i = await picture(`tex/f-${k}.webp`); COL.uniforms.q.value.set(r, s); feed(R, i, [[COL, a], [REL, b]]); return !!i; };
  live.set('f-' + k, { make, free: () => { a.dispose(); b.dispose(); delete floors[k]; } }); await make(); floors[k] = { a: a.texture, b: b.texture, k: 1 / w, m };
}

// ---- materialele obiectelor: un teanc de texturi, umplut pe măsură ce o hartă are nevoie de ele ----
export const LAYERS = [['vopsea', 3, 1.034, -0.885], ['lemn', 2.6, 0.307, 0.35], ['caramida', 3, 0.661, -0.176], ['piatra', 3.6, 0.952, -0.617], ['metal', 2.6, 0.171, 0.032], ['frunze', 2.4, 0.734, -0.069], ['lumina', 1, 0.4, 0], ['panza', 1.1, 0.675, 0.345], ['olane', 4, 0.86, 0], ['cutata', 3.6, 1.15, -0.993], ['scanduri', 3.4, 0.696, -0.265], ['tencuiala', 5, 0.55, 0.3], ['sticla', 1, 0.1, 0], ['patina', 2.4, 1.111, -0.396], ['haine', 0.9, 0.706, -0.137], ['scoarta', 2.4, 1.008, -0.113]];
export const SCALES = LAYERS.map(l => 1 / l[1]), stack = { a: null, b: null, have: new Set() };
function stacks() { if (stack.ra) return; const n = opt.half ? 256 : 512; stack.ra = target(n, n, { n: LAYERS.length }); stack.rb = target(n / 2, n / 2, { n: LAYERS.length }); stack.a = stack.ra.texture; stack.b = stack.rb.texture; }
async function fill(R, list) {
  const I = await Promise.all(list.map(i => picture(`tex/m-${LAYERS[i][0]}.webp`))); 
  list.forEach((i, k) => { const last = k === list.length - 1; stack.a.generateMipmaps = stack.b.generateMipmaps = last; COL.uniforms.q.value.set(LAYERS[i][2], LAYERS[i][3]); feed(R, I[k], [[COL, stack.ra, i], [REL, stack.rb, i]]); stack.have.add(i); }); stack.a.generateMipmaps = stack.b.generateMipmaps = true;
}
export async function materials(R, list) { stacks(); const L = list.filter(i => !stack.have.has(i)); if (L.length) await fill(R, L); }
export const needFloors = (R, l) => Promise.all(l.map(k => needFloor(R, k)));
export const release = names => { for (const n of names) { const e = live.get(n); if (e) { e.free(); live.delete(n); } } };
// După ce contextul grafic s-a pierdut, tot ce era pe placa video se umple din nou.
export async function restore(R) { const L = [...stack.have]; await Promise.all([...[...live.values()].map(e => e.make()), L.length ? fill(R, L) : 0]); }
