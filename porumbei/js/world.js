// Constructorul de hărți: piese care se lipesc într-o singură plasă, plus coliziuni simple (cutii și cilindri) și drumuri.
import * as T from '../vendor/three.module.min.js';
import { merge, paint, box, rbox, sculpt, hex, mix, warp, prism, corrug } from './geo.js';
import { worldMaterial, floorMaterial, signMaterial, bronzeMaterial, weather, bind, U, BLACK, WHITE } from './look.js';
import { Frunzis, tree, fir, bush, flower, clump, fallen, lawn, drift } from './verde.js';
import { floorOf } from './assets.js';
import { GREY, scenery, sunDir } from './foto.js';
import { Life } from './life.js';
import { statue } from './pigeons.js';

export const HALF = 22;
let dice = Math.random; const seed = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rnd = (a, b) => a + dice() * (b - a); // cât se construiește harta, zarurile cad mereu la fel: umbrirea calculată dinainte se potrivește
export const WOOD = 1, BRICK = 2, STONE = 3, METAL = 4, LEAF = 5, LIGHT = 6, CLOTH = 7, TILE = 8, IRON = 9, PLANK = 10, WALL = 11, GLASS = 12, BRASS = 13, LEATHER = 14, BARK = 15, V = 0.25; // V = fibra pe verticală
export function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
// Desenează cu marginile topite cam s pixeli: micșorat și mărit la loc, fiindcă nu toate telefoanele știu „filter” pe canvas.
export function soft(g, s, draw, op = 'source-over') {
  const W = g.canvas.width, L = Math.max(1, Math.round(Math.log2(s))), mk = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }; let c = mk(W); const x = c.getContext('2d'); x.setTransform(g.getTransform()); draw(x);
  for (const i of [...Array(L).keys()].map(k => k + 1).concat([...Array(L - 1).keys()].map(k => L - 1 - k))) { const d = mk(W >> i); d.getContext('2d').drawImage(c, 0, 0, W >> i, W >> i); c = d; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = op; g.drawImage(c, 0, 0, W, W); g.restore();
}
const Q = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// Textura de lumină: petele calde ale felinarelor, citite de podea, ziduri și porumbei.
function lamps(list, size) { // list: [x, z, rază, culoare, putere]
  const N = 128, d = new Uint8Array(N * N * 4), c = new T.Color(); const L = list.map(([x, z, r, k, p = 1]) => { c.set(k); return [x, z, r, c.r * p, c.g * p, c.b * p]; });
  for (let j = 0, q = 0; j < N; j++) for (let i = 0; i < N; i++, q += 4) { const x = ((i + 0.5) / N - 0.5) * size, z = ((j + 0.5) / N - 0.5) * size; let r = 0, g = 0, b = 0; for (const l of L) { const e = 1 - Math.hypot(x - l[0], z - l[1]) / l[2]; if (e > 0) { const k = e * e * (3 - 2 * e); r += l[3] * k; g += l[4] * k; b += l[5] * k; } } d[q] = Math.min(255, r * 128); d[q + 1] = Math.min(255, g * 128); d[q + 2] = Math.min(255, b * 128); d[q + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

export class WorldBase {
  constructor(id, pics = {}) { // pics: fotografia, umbrirea din volum și cea de pe jos
    this.id = id; this.pics = pics; dice = seed([...id].reduce((h, c) => h * 31 + c.charCodeAt(0) | 0, 7)); bind(); this.group = new T.Group(); this.cols = []; this.perches = []; this.parts = []; this.back = []; this.frz = new Frunzis(rnd); this.frzF = new Frunzis(rnd); this.jos = new Frunzis(rnd); this.leaves = []; this.anim = []; this.lamps = []; this.own = []; this.hide = []; this.life = new Life(); this.q = 0; this.ox = this.oz = 0; this.fogc = '#fff';
    this[id](); const wm = worldMaterial(), mk = (p, sh) => { if (!p.length) return; const m = new T.Mesh(merge(p), wm); m.castShadow = sh; m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); this.tris = (this.tris || 0) + m.geometry.index.count / 3; }; mk(this.parts, true); mk(this.back, false); this.parts = this.back = null;
    this.buildGrid(); this.end(); for (const [f, sh] of [[this.frz, true], [this.frzF, false], [this.jos, false]]) { const m = f.build(pics.verde, sh); if (m) { this.group.add(m); this.leaves.push(m); } }
    this.group.add(this.life.group); dice = Math.random; this.dress();
  }
  end() { this[this.id + 'End']?.(); }
  dress() { // împrejurimile din fotografie și valorile comune ale materialelor
    this.sky = scenery(this.photo); this.group.add(this.sky); this.lampT = this.lamps.length ? lamps(this.lamps, 60) : BLACK; this.sunV = sunDir(this.photo); this.apply();
    const V = this.rainy ? 'ploaie' : this.snowy ? 'ninsoare' : this.dusty ? 'praf' : null; if (V) { this.fall = weather(V, this.rainy ? 900 : 700); this.group.add(this.fall); this.hide.push(this.fall); }
  }
  detail(k) { for (const m of this.leaves) m.geometry.setDrawRange(0, Math.floor(m.userData.n / 3 * (0.4 + 0.6 * k)) * 3); if (this.gazon) for (const m of this.gazon) m.geometry.instanceCount = Math.floor(m.userData.n * k); if (this.fall) this.fall.geometry.instanceCount = Math.floor(this.fall.userData.n * k); }
  apply() { U.uL.value = this.lampT; U.uLS.value = 60; U.uWet.value = this.wet || 0; U.uSnow.value = this.snow || 0; U.uUz.value = this.rust || 0; U.uGlow.value = this.glow ?? 0.6; U.uRain.value = this.rainy ? 1 : 0; const p = this.photo, P = this.pics; U.uPh.value = P.pano || GREY; U.uPc.value.set(0, p.h, 0, (p.rot || 0) * Math.PI / 180); U.uAV.value = P.vol || WHITE; U.uAG.value = P.jos || WHITE; }
  update(dt, t) { for (const f of this.anim) f(t, dt); this.life.update(t, dt); }
  dispose() { this.group.traverse(o => { o.geometry?.dispose(); for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { if (m.map && !m.map.isRenderTargetTexture) m.map.dispose(); m.dispose(); } o.customDepthMaterial?.dispose(); o.dispose?.(); }); this.mown?.dispose(); this.life.dispose(); if (this.lampT && this.lampT !== BLACK) this.lampT.dispose(); }

  // ---- poziționare: at(x, z, sferturi de cerc, f) mută și rotește tot ce construiește f ----
  at(x, z, q, f) { const s = [this.ox, this.oz, this.q], [c, k] = Q[this.q]; this.ox += x * c + z * k; this.oz += -x * k + z * c; this.q = (this.q + q) & 3; f(); [this.ox, this.oz, this.q] = s; }
  xz(x, z) { const [c, k] = Q[this.q]; return [this.ox + x * c + z * k, this.oz - x * k + z * c]; }
  col(c) { const [x, z] = this.xz(c.x, c.z), o = { ...c, x, z }; if (this.q & 1 && !c.r) { o.hx = c.hz; o.hz = c.hx; } this.cols.push(o); return o; }
  perch(x, z, y, hx, hz) { const [X, Z] = this.xz(x, z); this.perches.push({ x: X, z: Z, y, hx: this.q & 1 ? hz : hx, hz: this.q & 1 ? hx : hz }); }

  // ---- piese ----
  geo(g, x, y, z, color, m = 0, o = {}) {
    if (o.rx) g.rotateX(o.rx); if (o.rz) g.rotateZ(o.rz); if (o.ry) g.rotateY(o.ry); if (color) paint(g, color); g.translate(x, y, z); if (this.q) g.rotateY(this.q * Math.PI / 2); if (this.ox || this.oz) g.translate(this.ox, 0, this.oz);
    if (this.q & 1 && m % 1 === 0 && o.flat) m += V; g.userData.mat = m; (o.far ? this.back : this.parts).push(g); return g;
  }
  box(x, z, w, d, y0, h, color, m = 0, o = {}) {
    this.geo(Math.min(w, h, d) > 0.13 && !o.sharp && !o.far ? box(w, h, d, o.c) : new T.BoxGeometry(w, h, d), x, y0 + h / 2, z, color, m, o);
    if (o.solid !== false && !o.far) this.col({ x, z, hx: w / 2, hz: d / 2, y0, y1: y0 + h }); if (o.perch) this.perch(x, z, y0 + h, Math.max(0, w / 2 - 0.4), Math.max(0, d / 2 - 0.4));
  }
  bx(x, z, w, d, y0, h, color, m = 0, o = {}) { this.box(x, z, w, d, y0, h, color, m, { solid: false, ...o }); } // doar decor
  cyl(x, z, r0, r1, y0, h, color, m = 0, o = {}) {
    this.geo(new T.CylinderGeometry(r1, r0, h, o.n || 18, 1, !!o.open), x, y0 + h / 2, z, color, m, o);
    if (o.solid !== false && !o.far) this.col({ x, z, r: Math.max(r0, r1), y0, y1: y0 + h }); if (o.perch) this.perch(x, z, y0 + h, r1 * 0.5, r1 * 0.5);
  }
  turn(x, y, z, pts, color, m = 0, o = {}) { if (y < 0.01 && !pts[0][0] && !pts[0][1]) pts = pts.slice(1); return this.geo(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), o.n || 24), x, y, z, color, m, o); }
  tube(pts, r, color, m = 0, o = {}) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed); return this.geo(new T.TubeGeometry(c, o.seg || pts.length * 5, r, o.n || 6, !!o.closed), 0, 0, 0, color, m, o); }
  ball(x, y, z, r, color, m = 0, o = {}) { const g = new T.SphereGeometry(r, o.n || 14, (o.n || 14) * 0.7 | 0); g.scale(o.sx || 1, o.sy || 1, o.sz || 1); return this.geo(g, x, y, z, color, m, o); }
  blobby(list, cell, x, y, z, m = 0, o = {}) { return this.geo(sculpt(list, cell), x, y, z, null, m, o); }
  statue(x, y, z, k, ry, verde) { const m = new T.Mesh(statue(), bronzeMaterial(verde)), [X, Z] = this.xz(x, z); m.position.set(X, y, Z); m.rotation.y = ry + this.q * Math.PI / 2; m.scale.setScalar(k); m.castShadow = m.receiveShadow = true; this.group.add(m); return m; } // porumbelul de bronz
  sign(t, w, h, x, y, z, ry, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), o.glow ? new T.MeshBasicMaterial({ map: t, color: new T.Color(o.glow, o.glow, o.glow), transparent: !!o.cut }) : signMaterial({ map: t, roughness: 0.6, transparent: !!o.cut, alphaTest: o.cut ? 0.5 : 0 })); const [X, Z] = this.xz(x, z); m.position.set(X, y, Z); m.rotation.y = ry + this.q * Math.PI / 2; m.receiveShadow = true; this.group.add(m); return m; }
  text(s, w, h, x, y, z, ry, o = {}) { // firmă cu text
    const k = 512 / w, H = Math.round(h * k); return this.sign(tex(512, H, (g, a, b) => { g.fillStyle = o.bg || '#fff6ea'; g.fillRect(0, 0, a, b); if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = 12; g.strokeRect(10, 10, a - 20, b - 20); } g.fillStyle = o.c || '#20242f'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = s.split('|'), f = o.font || '"Paytone One",Impact,sans-serif'; let z0 = b / L.length * 0.72; g.font = `400 ${z0}px ${f}`; const mw = Math.max(...L.map(l => g.measureText(l).width)); if (mw > a - 50) z0 *= (a - 50) / mw; g.font = `400 ${z0}px ${f}`; L.forEach((l, i) => g.fillText(l, a / 2, b * (i + 0.5) / L.length + z0 * 0.06)); }), w, h, x, y, z, ry, o);
  }
  // Vopsit cu șablonul: litere și semne puțin roase, lipite pe o suprafață (și pe tabla ondulată). draw(g, lățime, înălțime)
  stencil(g, W, H, draw, x, y, z, ry, o = {}) {
    const t = o.t || tex(W, H, (c, a, b) => { draw(c, a, b); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < a * b / 900; i++) { c.globalAlpha = rnd(0.15, 0.8); c.beginPath(); c.ellipse(rnd(0, a), rnd(0, b), rnd(0.4, 3.4), rnd(0.4, 7), 0, 0, 7); c.fill(); } }), m = new T.Mesh(g, signMaterial({ map: t, roughness: 0.75, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    const [X, Z] = this.xz(x, z); m.position.set(X, y, Z); m.rotation.y = ry + this.q * Math.PI / 2; m.receiveShadow = true; this.group.add(m); return t;
  }
  prism(pts, len, x, y, z, color, m = 0, o = {}) { return this.geo(prism(pts, len, o.cap), x, y, z, color, m, o); }
  sit(kind, x, z, rot, o = {}) { this.at(x, z, rot, () => { const d = o.dx || 0, [X, Z] = this.xz(d, o.dz ?? -0.12); this.life.person(kind, X, Z, this.q * Math.PI / 2, { ...o, sit: 1 }); this.col({ x: d, z: (o.dz ?? -0.12) - 0.05, hx: 0.8, hz: 0.62, y0: 1.2, y1: 5.1, soft: 0 }); this.col({ x: d, z: 1.35, hx: 0.62, hz: 0.5, y0: 0, y1: 1.8, soft: 0 }); }); } // om așezat pe o bancă întoarsă la fel
  stand(kind, x, z, ry, o = {}) { const [X, Z] = this.xz(x, z); this.life.person(kind, X, Z, ry + this.q * Math.PI / 2, o); if (o.solid !== false) this.col({ x, z, r: 0.66 * (o.scale || 1), y0: 0, y1: 6.2 }); }
  lit(x, z, r, color, p = 1) { const [X, Z] = this.xz(x, z); this.lamps.push([X, Z, r, color, p]); }

  // ---- podea ----
  ground(draw, a, b, o = {}) { // draw pictează pete și dungi peste gri (#808080 = nimic); o.west, o.east = marginile de unde nu mai e podea
    const S = o.size || 60, E = o.ext || 66, N = 1024, t = tex(N, N, g => { const k = N / S; g.fillStyle = '#808080'; g.fillRect(0, 0, N, N); g.save(); g.translate(N / 2, N / 2); g.scale(k, k); draw(g, S / 2, k); g.restore(); }); t.colorSpace = T.NoColorSpace;
    const x0 = o.west ?? -E, x1 = o.east ?? E, pg = new T.PlaneGeometry(x1 - x0, E * 2, 8, 8).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0), u = pg.attributes.uv, p = pg.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / S + 0.5, 0.5 - p.getZ(i) / S);
    const m = new T.Mesh(pg, floorMaterial(t, a, b, o)); m.receiveShadow = true; this.group.add(m); this.floorM = m; this.hide.push(m); return m;
  }
  mask(g, path, s = 0) { if (s) return soft(g, s, x => { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); path(x); x.fill(); }, 'destination-out'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); path(g); g.fill(); g.restore(); } // unde alfa scade, podeaua ia al doilea relief
  speck(g, H, n, cs, a = 1, b = 3) { for (let i = 0; i < n; i++) { g.fillStyle = cs[i % cs.length]; const s = rnd(a, b) / 17; g.fillRect(rnd(-H, H), rnd(-H, H), s, s); } }

  // ---- obiecte de stradă ----
  wood(list, far) { for (const g of list) { g.userData.mat = BARK; (far ? this.back : this.parts).push(g); } }
  tree(x, z, s, kind = 'plop', o = {}) { const [X, Z] = this.xz(x, z); this.wood(tree(o.far ? this.frzF : this.frz, rnd, X, Z, s, kind, o), o.far); if (!o.far) this.col({ x, z, r: 0.72 * s, y0: 0, y1: 6 * s }); }
  fir(x, z, H, R, o = {}) { const [X, Z] = this.xz(x, z); this.wood(fir(o.far ? this.frzF : this.frz, rnd, X, Z, H, R, o), o.far); }
  bush(x, y, z, r, o = {}) { const [X, Z] = this.xz(x, z), k = o.ball ? 0.72 : 0.5, sy = o.sy ?? 0.9; bush(o.far ? this.frzF : this.frz, rnd, X, y, Z, r, o); if (r > 0.3) { const g = new T.IcosahedronGeometry(r * k, 1); g.scale(1, sy, 1); this.geo(g, x, y, z, '#1d2a14', LEAF, { far: o.far }); } }
  smoc(x, z, s, o = {}) { const [X, Z] = this.xz(x, z); clump(this.jos, rnd, X, o.y || 0, Z, s, o); }
  drift(n, H) { if (!this.pics.verde) return; const d = drift(this.pics.verde, n, H); this.group.add(d); this.hide.push(d); } // frunze în cădere
  leaf(x, z, y = 0) { const [X, Z] = this.xz(x, z); fallen(this.jos, rnd, X, y, Z); }
  lawn(paths) { // gazonul: peste tot în afară de alei și de ce stă pe jos
    const S = 60, N = 512, t = tex(N, N, g => { const k = N / S; g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); g.translate(N / 2, N / 2); g.scale(k, k); soft(g, 2, x => { x.fillStyle = '#000'; x.beginPath(); paths(x); x.fill(); for (const c of this.cols) if (c.y0 < 0.4 && !c.soft) { x.beginPath(); if (c.r) x.arc(c.x, c.z, c.r + 0.02, 0, 7); else x.rect(c.x - c.hx, c.z - c.hz, c.hx * 2, c.hz * 2); x.fill(); } }); });
    t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; const f = floorOf('iarba'); this.mown = t; if (!f) return; this.gazon = [lawn(t, f, 4200, [0, 6.4, 4.6], true), lawn(t, f, 7000, [6.2, 15, 10])]; for (const m of this.gazon) { this.group.add(m); this.hide.push(m); }
  }
  bench(x, z, rot, wood = '#b0733f') { // rot: sferturi de cerc
    this.at(x, z, rot, () => {
      const w = 6, W = { flat: 1 }; for (let i = 0; i < 4; i++) this.bx(0, -0.62 + i * 0.44, w, 0.38, 1.5, 0.14, wood, WOOD, W); for (let i = 0; i < 3; i++) this.bx(0, -1.0 - i * 0.07, w, 0.12, 2.02 + i * 0.48, 0.38, wood, WOOD, W);
      for (const s of [-1, 1]) { this.tube([[s * 2.45, 0, 0.85], [s * 2.45, 0.9, 0.62], [s * 2.45, 1.46, 0.78]], 0.09, '#2a3338', METAL); this.tube([[s * 2.45, 0, -0.95], [s * 2.45, 1.3, -0.7], [s * 2.45, 3.3, -1.2]], 0.09, '#2a3338', METAL); this.bx(s * 2.45, 0, 0.16, 1.7, 1.36, 0.14, '#2a3338', METAL); this.tube([[s * 2.5, 2.35, -0.95], [s * 2.5, 2.5, 0.2], [s * 2.5, 2.2, 0.8], [s * 2.5, 1.55, 0.72]], 0.075, '#2a3338', METAL); this.col({ x: s * 2.45, z: 0, hx: 0.12, hz: 0.9, y0: 0, y1: 1.5 }); }
      this.col({ x: 0, z: 0, hx: 3, hz: 0.95, y0: 1.5, y1: 1.66 }); this.col({ x: 0, z: -1.1, hx: 3, hz: 0.16, y0: 1.66, y1: 3.35, soft: 0 }); this.perch(0, 0.2, 1.66, 2.5, 0.4);
    });
  }
  fence(x0, z0, x1, z1, h = 1.9, c = '#2b3a33') { // gărduleț de fier, ca în parcurile vechi
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3.3), ax = x1 !== x0, ry = Math.atan2(-(z1 - z0), x1 - x0); for (const y of [0.32, h - 0.42]) this.bx((x0 + x1) / 2, (z0 + z1) / 2, ax ? L : 0.07, ax ? 0.07 : L, y, 0.12, c, METAL, { sharp: 1 });
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; this.bx(x, z, 0.17, 0.17, 0, h + 0.08, c, METAL); this.ball(x, h + 0.18, z, 0.13, c, METAL, { n: 8 }); if (i === n) break; for (let k = 1; k < 7; k++) { const t = (i + k / 7) / n, X = x0 + (x1 - x0) * t, Z = z0 + (z1 - z0) * t; this.geo(new T.CylinderGeometry(0.03, 0.03, h - 0.12, 5), X, h / 2 - 0.02, Z, c, METAL); this.geo(new T.ConeGeometry(0.065, 0.2, 5), X, h + 0.02, Z, c, METAL); } this.geo(new T.TorusGeometry(0.2, 0.025, 4, 12), x + (x1 - x0) / n / 2, h * 0.5, z + (z1 - z0) / n / 2, c, METAL, { ry }); }
    this.col({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: ax ? L / 2 : 0.1, hz: ax ? 0.1 : L / 2, y0: 0, y1: h }); this.perch((x0 + x1) / 2, (z0 + z1) / 2, h - 0.3, ax ? L / 2 - 1 : 0.02, ax ? 0.02 : L / 2 - 1);
  }
  chain(pts, o = {}) { // stâlpișori de piatră legați cu lanț, de jur împrejur
    const c = o.c || '#8e8a84', h = o.h || 2.5; pts.forEach(([x0, z0], i) => { const [x1, z1] = pts[(i + 1) % pts.length], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 5.7), P = k => [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]; for (let k = 0; k < n; k++) { const [x, z] = P(k), [X, Z] = P(k + 1); this.turn(x, 0, z, [[0.46, 0], [0.46, 0.22], [0.36, 0.32], [0.3, h * 0.78], [0.38, h * 0.82], [0.38, h * 0.88], [0.3, h * 0.92], [0.24, h], [0, h + 0.06]], c, STONE, { n: 18 }); this.col({ x, z, r: 0.42, y0: 0, y1: h }); this.perch(x, z, h, 0.02, 0.02); const S = []; for (let q = 0; q <= 8; q++) { const t = q / 8; S.push([x + (X - x) * t, h * 0.72 - 0.75 * 4 * t * (1 - t), z + (Z - z) * t]); } this.tube(S, 0.055, '#3a3c3e', METAL, { seg: 18, n: 5 }); } });
  }
  bin(x, z, c = '#1d6b5f') { this.turn(x, 0, z, [[0, 0.08], [0.72, 0.08], [0.78, 0.2], [0.88, 2.0], [0.96, 2.1], [0.96, 2.2], [0.8, 2.22], [0.74, 1.3], [0, 1.2]], c, METAL, { n: 20 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; this.bx(x + Math.sin(a) * 0.84, z + Math.cos(a) * 0.84, 0.09, 0.09, 0.2, 1.8, c, METAL, { sharp: 1 }); } this.col({ x, z, r: 0.92, y0: 0, y1: 2.2 }); this.perch(x, z, 2.2, 0.4, 0.4); }
  lamp(x, z, o = {}) { // felinar de fontă
    const c = o.c || '#23302f', h = o.h || 8; this.turn(x, 0, z, [[0.5, 0], [0.5, 0.25], [0.36, 0.36], [0.33, 0.85], [0.2, 1.05], [0.14, 1.5], [0.11, h * 0.6], [0.1, h - 0.5], [0.2, h - 0.35], [0.13, h - 0.2], [0.13, h]], c, METAL, { n: 12 }); this.col({ x, z, r: 0.42, y0: 0, y1: h });
    const g = new T.CylinderGeometry(0.5, 0.32, 0.95, 6); this.geo(g, x, h + 0.48, z, o.light || '#ffe2a0', LIGHT); this.geo(new T.ConeGeometry(0.72, 0.5, 6), x, h + 1.2, z, c, METAL); this.ball(x, h + 1.52, z, 0.1, c, METAL, { n: 6 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; this.tube([[x + Math.sin(a) * 0.33, h, z + Math.cos(a) * 0.33], [x + Math.sin(a) * 0.52, h + 0.96, z + Math.cos(a) * 0.52]], 0.03, c, METAL, { seg: 1, n: 4 }); }
    if (o.lit) this.lit(x, z, o.r || 9, o.lit, o.p || 1); this.perch(x, z, h + 1.45, 0.05, 0.05);
  }
  barrel(x, z, o = {}) { const h = o.h || 2.6, r = o.r || 0.95; if (o.steel) { this.cyl(x, z, r, r, 0, h, o.steel, METAL, { perch: true, n: 22 }); for (const y of [0.03, h * 0.33, h * 0.66, h - 0.05]) this.geo(new T.TorusGeometry(r, 0.05, 5, 22).rotateX(Math.PI / 2), x, y, z, o.steel, METAL); return; } this.turn(x, 0, z, [[0, 0], [r * 0.82, 0], [r, h * 0.5], [r * 0.82, h], [r * 0.76, h - 0.06], [0, h - 0.06]], '#a46b3c', WOOD + V, { n: 20 }); for (const [y, k] of [[0.14, 0.875], [0.3, 0.945], [0.7, 0.945], [0.86, 0.875]]) this.geo(new T.CylinderGeometry(r * k + 0.02, r * k + 0.02, 0.13, 20, 1, true), x, h * y, z, '#4a4f55', METAL); this.col({ x, z, r, y0: 0, y1: h }); this.perch(x, z, h, r * 0.4, r * 0.4); }
  crate(x, z, s, y = 0, c = this.crateC?.[0] || '#b98a55') { const h = s * 0.92, e = this.crateC?.[1] || '#9a6f40'; this.bx(x, z, s * 0.94, s * 0.94, y + 0.02, h - 0.04, c, PLANK); for (const a of [-1, 1]) for (const b of [-1, 1]) this.bx(x + a * (s / 2 - 0.08), z + b * (s / 2 - 0.08), 0.17, 0.17, y, h, e, WOOD + V); for (const yy of [0, h - 0.17]) for (const k of [-1, 1]) { this.bx(x, z + k * (s / 2 - 0.06), s, 0.13, y + yy, 0.17, e, WOOD); this.bx(x + k * (s / 2 - 0.06), z, 0.13, s, y + yy, 0.17, e, WOOD); } this.col({ x, z, hx: s / 2, hz: s / 2, y0: y, y1: y + h }); this.perch(x, z, y + h, s / 2 - 0.4, s / 2 - 0.4); return y + h; }
  valiza(x, z, w, d, h, c, y = 0) { // geamantan vechi de piele: două jumătăți prinse în ramă, colțuri cusute, curele, încuietori de alamă
    const L = LEATHER, B = '#b08a45', put = (g, a, b, e, k, m) => this.geo(g, x + a, y + b, z + e, k, m), H = h / 2, zs = d * 0.1, R = Math.min(0.3, d * 0.2);
    put(rbox(w, h, d, Math.min(0.13, d * 0.1)), 0, H, 0, c, L); put(rbox(w + 0.018, h + 0.018, 0.09, 0.035, 2), 0, H, zs, '#15100e', L); for (const k of [-1, 1]) put(rbox(w + 0.03, h + 0.03, 0.026, 0.012, 1), 0, H, zs + k * 0.034, B, BRASS);
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const e of [-1, 1]) { put(new T.SphereGeometry(R, 12, 9), a * (w / 2 - R * 0.86), H + b * (h / 2 - R * 0.86), e * (d / 2 - R * 0.86), '#4a2a18', L); if (e > 0 || b > 0) put(new T.SphereGeometry(0.02, 6, 4), a * (w / 2 - R * 0.86), H + b * (h / 2 - R * 0.86), e * (d / 2 + R * 0.135), B, BRASS); }
    for (const k of [-1, 1]) { const X = k * w * 0.29, q = h * 0.62; put(rbox(0.15, h + 0.05, d + 0.05, 0.03, 2), X, H, 0, '#5a3018', L); put(new T.TorusGeometry(0.105, 0.016, 5, 4).rotateZ(Math.PI / 4), X, q, d / 2 + 0.036, B, BRASS); put(new T.BoxGeometry(0.018, 0.14, 0.02), X, q - 0.01, d / 2 + 0.046, B, BRASS); put(rbox(0.19, 0.05, 0.04, 0.012, 1), X, q - 0.16, d / 2 + 0.02, '#3f2112', L); for (let i = 0; i < 3; i++) put(new T.CylinderGeometry(0.011, 0.011, 0.012, 6).rotateX(1.5708), X, q - 0.26 - i * 0.09, d / 2 + 0.022, '#120b08', 0);
      put(rbox(0.17, 0.035, 0.2, 0.012, 1), k * w * 0.16, h + 0.016, zs, B, BRASS); put(new T.CylinderGeometry(0.03, 0.03, 0.03, 10), k * w * 0.16, h + 0.04, zs, '#6f5426', BRASS); put(new T.TorusGeometry(0.045, 0.012, 5, 12), k * Math.min(0.34, w * 0.2), h + 0.03, 0, B, BRASS); }
    const e = Math.min(0.34, w * 0.2); this.tube([[x - e, y + h + 0.05, z], [x - e * 0.86, y + h + 0.17, z], [x, y + h + 0.215, z], [x + e * 0.86, y + h + 0.17, z], [x + e, y + h + 0.05, z]], 0.045, '#4a2614', L, { seg: 14, n: 7 }); put(rbox(0.13, 0.22, 0.014, 0.006, 1).rotateZ(0.16), e * 0.35, h - 0.12, d / 2 + 0.014, '#c9b68a', CLOTH + 0.4); this.tube([[x + e * 0.35 - 0.015, y + h - 0.02, z + d / 2 + 0.02], [x + e * 0.3, y + h + 0.03, z + d / 2 - 0.05], [x + e * 0.2, y + h + 0.2, z]], 0.007, '#8d7d5c', 0, { seg: 6, n: 4 });
    this.col({ x, z, hx: w / 2, hz: d / 2, y0: y ? y + 0.1 : 0.1, y1: y + h }); this.perch(x, z, y + h, Math.max(0, w / 2 - 0.4), Math.max(0, d / 2 - 0.4));
  }
  pot(x, z, r, h, plant, c = '#b8623d', o = {}) { this.turn(x, 0, z, [[0, 0], [r * 0.7, 0], [r * 0.95, h * 0.85], [r * 1.08, h * 0.86], [r * 1.08, h], [r * 0.9, h], [r * 0.86, h - 0.12], [0, h - 0.12]], c, WALL, { n: 22 }); this.geo(new T.CircleGeometry(r * 0.87, 18).rotateX(-1.5708), x, h - 0.11, z, '#2c2118', CLOTH + 0.4); this.col({ x, z, r: r * 1.05, y0: 0, y1: h }); this.plant(plant, x, h - 0.1, z, r, o); }
  plant(kind, x, y, z, r, o = {}) { // ce crește într-un ghiveci: bux tuns rotund, laur cu tulpină, tufă sau flori
    if (kind === 'bux') this.bush(x, y + r * 1.0, z, r * 1.22, { ball: 1, n: 110, sy: 1, tint: [0.8, 0.95, 0.7], ...o });
    else if (kind === 'laur') { const H = o.h || r * 2.6; this.tube([[x, y, z], [x + 0.03, y + H * 0.5, z - 0.02], [x, y + H, z]], r * 0.09, '#6d5a45', BARK, { n: 7 }); this.bush(x, y + H + r * 0.85, z, r * 1.3, { ball: 1, n: 120, sy: 1.02, tint: [0.85, 1, 0.75], ...o }); }
    else if (kind === 'tufa') this.bush(x, y + r * 0.45, z, r * 1.5, { n: 54, ...o });
    else this.flowers(x, z, r * 1.5, r * 1.5, y, o.n || 16, o.cs, kind, { ...o, round: 1 });
  }
  flowers(x, z, w, d, y, n, cs = ['#c8142c', '#e8b21c', '#f4f0ea', '#a63f9a', '#dd6a1c'], kind = 'muscata', o = {}) { // strat cu flori: frunze dese și flori deasupra lor
    const F = o.far ? this.frzF : this.frz, k = o.k || 1, nl = Math.round((o.leaf ?? 6) * w * d / k + 5), P = (f = 1) => { let a, b; do { a = rnd(-0.5, 0.5); b = rnd(-0.5, 0.5); } while (o.round && a * a + b * b > 0.25); return this.xz(x + a * w * f, z + b * d * f); }, H = kind === 'panseluta' ? 0.24 : kind === 'lalea' ? 0.5 : 0.42;
    for (let i = 0; i < nl; i++) { const [X, Z] = P(), a = rnd(0, 6.28), b = rnd(0.8, 1.2); F.card(i & 1 ? 'tufa' : 'tufa2', [X, y - 0.04, Z], [Math.cos(a) * 0.7, 1, Math.sin(a) * 0.7], H * k * rnd(1, 1.45), { tint: [0.95 * b, 1.15 * b, 0.8 * b], base: 0.3, sway: 0.2, ao: 0.95 }); }
    const K = Array.isArray(kind) ? kind : [kind]; for (let i = 0; i < n; i++) { const [X, Z] = P(0.92); flower(F, rnd, X, y, Z, K[i % K.length], cs[Math.floor(rnd(0, cs.length))], k, o.h); }
  }
  garland(a, b, n, sag, cs, o = {}) { // sfoară cu becuri sau stegulețe
    const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } this.tube(P, 0.025, o.wire || '#2a2a30', METAL, { seg: 16, n: 3, far: o.far }); const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), z = a[2] + (b[2] - a[2]) * t, c = cs[i % cs.length]; if (o.flags) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-0.42, 0, 0, 0.42, 0, 0, 0, -0.95, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); this.geo(g, x, y, z, c, 14, { ry, far: o.far }); } else { const r = o.r || 0.13, g = new T.SphereGeometry(r, o.far ? 6 : 10, o.far ? 4 : 8), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const h = p.getY(k) / r, q = h > 0 ? 1 - h * h * 0.42 : 1; p.setXYZ(k, p.getX(k) * q, p.getY(k) * (h > 0 ? 1.4 : 1), p.getZ(k) * q); } this.geo(g, x, y - 0.06 - r * 1.4, z, c, LIGHT, { far: o.far }); if (!o.far) this.geo(new T.CylinderGeometry(r * 0.4, r * 0.56, 0.11, 8), x, y - 0.05, z, '#1f2226', 0); } }
  }
  awning(x, z, w, d, y, c1, c2 = '#fff6ea', drop = 0.9) { const n = Math.round(w / 0.8); for (let i = 0; i < n; i++) { const g = new T.PlaneGeometry(w / n, Math.hypot(d, drop), 1, 1), c = i & 1 ? c1 : c2; g.rotateX(-Math.PI / 2 + Math.atan2(drop, d)); this.geo(g, x - w / 2 + (i + 0.5) * w / n, y - drop / 2, z + d / 2, c, 14); const f = new T.CircleGeometry(w / n / 2, 8, Math.PI, Math.PI); f.scale(1, 1.1, 1); this.geo(f, x - w / 2 + (i + 0.5) * w / n, y - drop, z + d, c, 14); } }
  umbrella(x, z, y, r, c1, c2 = '#fff6ea') { const n = 8, P = [], C = [], N = [], v = (i, k) => { const a = i / n * 6.2832; return [Math.sin(a) * r * k, y - r * 0.36 * k * k, Math.cos(a) * r * k]; }; for (let i = 0; i < n; i++) { const c = hex(i & 1 ? c1 : c2); for (const [k0, k1] of [[0, 0.5], [0.5, 1]]) { const q = [v(i, k0), v(i, k1), v(i + 1, k1), v(i + 1, k0)]; for (const j of [0, 1, 2, 0, 2, 3]) { P.push(...q[j]); C.push(c.r, c.g, c.b); const l = Math.hypot(q[j][0], r * 1.2, q[j][2]); N.push(q[j][0] / l, r * 1.2 / l, q[j][2] / l); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); this.geo(g, x, 0, z, null, 14); this.bx(x, z, 0.12, 0.12, 0, y + 0.15, '#e9dfcf', WOOD + V); this.ball(x, y + 0.18, z, 0.12, c1, 0, { n: 6 }); this.perch(x, z, y - 0.05, 0.2, 0.2); }
  windowAt(x, y, z, w, h, o = {}) { // fereastră pe un perete cu fața spre +z
    const f = o.frame || '#f6efe2', S = { sharp: 1, far: o.far }; this.bx(x, z + 0.03, w, 0.05, y, h, o.lit || '#5d7d92', o.lit ? LIGHT : GLASS, S); for (const s of [-1, 1]) this.bx(x + s * (w / 2 + 0.06), z + 0.08, 0.2, 0.2, y - 0.1, h + 0.2, f, 0, S); this.bx(x, z + 0.08, w + 0.3, 0.2, y + h, 0.2, f, 0, S); this.bx(x, z + 0.14, w + 0.55, 0.32, y - 0.22, 0.17, f, STONE, S); this.bx(x, z + 0.07, 0.09, 0.1, y, h, f, 0, S); this.bx(x, z + 0.07, w, 0.1, y + h * 0.62, 0.09, f, 0, S);
    if (o.shut) for (const s of [-1, 1]) { this.bx(x + s * (w * 0.75 + 0.2), z + 0.1, w * 0.5, 0.12, y - 0.05, h + 0.1, o.shut, 0, S); for (let i = 0; i < 5; i++) this.bx(x + s * (w * 0.75 + 0.2), z + 0.17, w * 0.38, 0.05, y + 0.18 + i * h / 5.4, 0.12, o.shut, WOOD, S); } if (o.box) { this.bx(x, z + 0.34, w + 0.3, 0.42, y - 0.52, 0.4, '#8a5a3a', WOOD, S); this.flowers(x, z + 0.36, w, 0.34, y - 0.14, 7, ['#c8142c', '#d8486a', '#f2ede6'], 'muscata', { far: o.far, leaf: 12 }); }
  }
  roof(x, z, w, d, y, h, c, o = {}) { // acoperiș în două ape, coama pe axa x
    const W = w / 2 + (o.over ?? 0.5), D = d / 2 + 0.55, P = [], N = [], I = [], q = (a, b, e, f, n) => { const i = P.length / 3; P.push(...a, ...b, ...e, ...f); for (let k = 0; k < 4; k++) N.push(...n); I.push(i, i + 1, i + 2, i, i + 2, i + 3); }, l = Math.hypot(D, h), hp = o.hip || 0;
    q([-W, 0, D], [W, 0, D], [W - hp, h, 0], [-W + hp, h, 0], [0, D / l, h / l]); q([W, 0, -D], [-W, 0, -D], [-W + hp, h, 0], [W - hp, h, 0], [0, D / l, -h / l]); const G = o.gable ? [[], [], []] : [P, N, I]; for (const s of [-1, 1]) { const i = G[0].length / 3; G[0].push(s * W, 0, D, s * W, 0, -D, s * (W - hp), h, 0); const nl = Math.hypot(h, hp) || 1; for (let k = 0; k < 3; k++) G[1].push(s * h / nl, hp / nl, 0); G[2].push(...(s > 0 ? [i, i + 1, i + 2] : [i + 1, i, i + 2])); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); this.geo(g, x, y, z, c, TILE, { far: o.far }); if (o.gable) { const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(G[0], 3)); e.setAttribute('normal', new T.Float32BufferAttribute(G[1], 3)); e.setIndex(G[2]); this.geo(e, x, y, z, o.gable, PLANK, { far: o.far }); } this.bx(x, z, w + 1 - hp * 2, 0.34, y + h - 0.1, 0.26, c, TILE, { sharp: 1, far: o.far }); this.bx(x, z + D - 0.08, w + 1, 0.22, y - 0.16, 0.2, o.gutter || '#7a4a35', METAL, { sharp: 1, far: o.far });
  }
  eye(x, y, z, r, c, ang) { // „ochii” caselor din Sibiu
    const g = new T.SphereGeometry(1, 18, 8, 0, 6.3, 0, 1.571); g.scale(r * 1.7, r * 0.72, r * 0.95); this.geo(g, x, y, z, c, TILE, { rx: ang * 0.4, far: 1 }); const f = new T.CircleGeometry(1, 18, 0, Math.PI); f.scale(r * 1.05, r * 0.42, 1); this.geo(f, x, y + 0.08 * r, z + r * 0.93, '#231a1c', 0, { far: 1 }); this.bx(x, z + r * 0.95, r * 2.1, 0.08, y + r * 0.2, 0.06, '#d8c4a4', 0, { far: 1 }); this.ball(x, y + r * 0.2, z + r * 0.9, r * 0.17, '#5d3b22', 0, { n: 8, far: 1 });
  }
  house(x, z, q, o) { // fațada privește spre +z local; o: {w,d,h,wall,roof,fl,cols,shut,lit,eyes,door,shop,rh}
    this.at(x, z, q, () => {
      const { w, h } = o, d = o.d || 6, F = { sharp: 1, far: 1 }, fl = o.fl || 2, n = o.cols || Math.max(2, Math.round(w / 3.2)), z1 = 0, tr = o.trim || '#f6efe2', y1 = o.shop ? 5 : 1.5; this.geo(new T.BoxGeometry(w, h, d), 0, h / 2, -d / 2, o.wall, WALL, { far: 1 }); this.bx(0, 0.02, w + 0.1, 0.16, 0, 1.1, '#a99a88', STONE, F); this.bx(0, 0.14, w + 0.3, 0.5, h - 0.45, 0.45, tr, STONE, F); this.bx(0, 0.06, w, 0.2, o.shop ? 4.6 : h / fl * 1.02, 0.24, tr, STONE, F); for (const s of [-1, 1]) this.bx(s * (w / 2 - 0.22), 0.06, 0.45, 0.2, 1.1, h - 1.5, tr, STONE, F);
      const fh = (h - y1 - 0.7) / (o.shop ? fl - 1 : fl); for (let i = 0; i < (o.shop ? fl - 1 : fl); i++) for (let k = 0; k < n; k++) { const wx = (k + 0.5) / n * (w - 0.8) - (w - 0.8) / 2; if (i === 0 && !o.shop && o.door === k) continue; this.windowAt(wx, y1 + 0.55 + i * fh, z1, Math.min(1.35, (w / n) * 0.42), Math.min(2, fh * 0.6), { far: 1, frame: tr, shut: o.shut, box: o.box && i > 0, lit: o.lit && Math.random() < 0.72 ? o.lit : null }); }
      if (o.door !== undefined && !o.shop) { const wx = (o.door + 0.5) / n * (w - 0.8) - (w - 0.8) / 2; this.doorAt(wx, z1, o.doorC || '#5b3a28', tr); }
      if (o.shop) { const s = o.shop; this.bx(0, 0.05, w - 1.1, 0.14, 0.95, 3.1, o.lit ? '#ffd694' : '#4c6b7c', o.lit ? LIGHT : GLASS, F); for (let k = 0; k <= 4; k++) this.bx(-(w - 1.1) / 2 + k * (w - 1.1) / 4, 0.12, 0.17, 0.2, 0.95, 3.2, s.c, 0, F); this.bx(0, 0.12, w - 0.9, 0.24, 4.0, 0.2, s.c, 0, F); this.bx(0, 0.14, w - 0.9, 0.3, 0.6, 0.4, s.c, WOOD, F); this.text(s.t, w * 0.72, 0.95, 0, 4.72, 0.42, 0, { bg: s.c, c: s.tc || '#fff6ea' }); if (s.aw) this.awning(0, 0.3, w - 1, 1.9, 4.2, s.aw); }
      const rh = o.rh || 4; if (o.roof) { this.roof(0, -d / 2, w, d, h, rh, o.roof, { over: 0.15, hip: o.hip || 0, far: 1 }); const D = d / 2 + 0.55, a = Math.atan2(rh, D); for (let i = 0; i < (o.eyes || 0); i++) { const ex = ((i + 0.5) / o.eyes - 0.5) * w * 0.78, t = 0.42; this.eye(ex, h + rh * t, -d / 2 + D * (1 - t) - 0.35, Math.min(1.15, w / o.eyes * 0.24), o.roof, a); } for (const cx of o.chim || [w * 0.28]) { this.bx(cx, -d / 2 - 1, 0.9, 0.9, h + rh * 0.4, rh * 0.85, '#a9604a', BRICK, { far: 1 }); this.bx(cx, -d / 2 - 1, 1.15, 1.15, h + rh * 1.25, 0.2, tr, STONE, { far: 1 }); } }
    });
  }
  doorAt(x, z, c, tr = '#f6efe2') { const S = { sharp: 1, far: 1 }, g = new T.CylinderGeometry(0.95, 0.95, 0.16, 16, 1, false, -Math.PI / 2, Math.PI); g.rotateX(Math.PI / 2); this.bx(x, z + 0.04, 1.9, 0.16, 0, 3.4, c, WOOD + V, S); this.geo(g, x, 3.4, z + 0.04, c, WOOD + V, { far: 1 }); for (const s of [-1, 1]) this.bx(x + s * 1.06, z + 0.1, 0.24, 0.3, 0, 3.4, tr, STONE, S); this.geo(new T.TorusGeometry(1.06, 0.13, 6, 16, Math.PI), x, 3.4, z + 0.1, tr, STONE, { far: 1 }); this.bx(x, z + 0.13, 0.05, 0.05, 0, 4.2, '#2a1c14', 0, S); this.ball(x + 0.25, 1.9, z + 0.18, 0.08, '#e0b040', BRASS, { n: 6, far: 1 }); this.bx(x, z + 0.35, 2.5, 0.7, 0, 0.22, '#b8ab98', STONE, S); }

  // ---- coliziuni ----
  inside(c, x, z, r = 0) { return c.r ? Math.hypot(x - c.x, z - c.z) < c.r + r : Math.abs(x - c.x) < c.hx + r && Math.abs(z - c.z) < c.hz + r; }
  floor(x, z, y) { let h = 0; for (const c of this.cols) if (c.y1 <= y + 0.35 && c.y1 > h && this.inside(c, x, z, 0.12)) h = c.y1; return h; }
  ceil(x, z, y) { let h = 99; for (const c of this.cols) if (c.y0 >= y + 0.9 && c.y0 < h && this.inside(c, x, z, 0.3)) h = c.y0; return h - 0.96; }
  push(p, r = 0.36) {
    for (const c of this.cols) {
      if (p.y >= c.y1 - 0.3 || p.y + 0.95 <= c.y0 || !this.inside(c, p.x, p.z, r)) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (c.r) { const d = Math.hypot(dx, dz) || 0.01, k = (c.r + r) / d; p.x = c.x + dx * k; p.z = c.z + dz * k; } else { const ox = c.hx + r - Math.abs(dx), oz = c.hz + r - Math.abs(dz); if (ox < oz) p.x += dx < 0 ? -ox : ox; else p.z += dz < 0 ? -oz : oz; }
    }
    const L = this.rim && p.y > 1.3 ? this.rim : HALF - 0.3; p.x = Math.min(L, Math.max(-L, p.x)); p.z = Math.min(L, Math.max(-L, p.z));
  }
  ray(ox, oy, oz, dx, dy, dz, max) { // distanța până la primul obstacol (direcție normalizată)
    let best = max; if (dy < -1e-5) { const t = -oy / dy; if (t < best) best = t; }
    for (const c of this.cols) {
      let a = 0, b = best; if (Math.abs(dy) < 1e-6) { if (oy < c.y0 || oy > c.y1) continue; } else { let t0 = (c.y0 - oy) / dy, t1 = (c.y1 - oy) / dy; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; if (a > b) continue; }
      if (c.r) { const ex = ox - c.x, ez = oz - c.z, A = dx * dx + dz * dz, B = ex * dx + ez * dz, C = ex * ex + ez * ez - c.r * c.r; if (A < 1e-9) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const s = Math.sqrt(D); a = Math.max(a, (-B - s) / A); b = Math.min(b, (-B + s) / A); } }
      else { let ok = true; for (let k = 0; k < 2; k++) { const o = k ? oz - c.z : ox - c.x, d = k ? dz : dx, h = k ? c.hz : c.hx; if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) ok = false; } else { let t0 = (-h - o) / d, t1 = (h - o) / d; if (t0 > t1) { const t = t0; t0 = t1; t1 = t; } if (t0 > a) a = t0; if (t1 < b) b = t1; } } if (!ok) continue; }
      if (a <= b && a < best && b > 0) best = Math.max(0, a);
    }
    return best;
  }
  sees(a, b, ha = 0.85, hb = 0.7) { const dx = b.x - a.x, dy = b.y + hb - a.y - ha, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 0.01; for (const s of this.smokes || []) { const t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.z - a.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(a.x + dx * t - s.x, a.z + dz * t - s.z) < s.r) return false; } return this.ray(a.x, a.y + ha, a.z, dx / d, dy / d, dz / d, d) >= d - 0.05; }

  // ---- drumuri ----
  buildGrid() { const n = this.n = HALF * 2; this.block = new Uint8Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i - HALF + 0.5, z = j - HALF + 0.5; if (this.cols.some(c => c.y0 < 0.95 && c.y1 > 0.3 && this.inside(c, x, z, 0.42))) this.block[i * n + j] = 1; } this.reach(); }
  reach() { const n = this.n, q = [], seen = new Uint8Array(n * n); let best = null; for (let s = 0; s < n * n; s++) { if (seen[s] || this.block[s]) continue; const g = [s]; seen[s] = 1; for (let h = 0; h < g.length; h++) { const i = (g[h] / n) | 0, j = g[h] % n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = x * n + y; if (x < 0 || y < 0 || x >= n || y >= n || seen[k] || this.block[k]) continue; seen[k] = 1; g.push(k); } } if (!best || g.length > best.length) best = g; } this.main = new Uint8Array(n * n); for (const k of best || q) this.main[k] = 1; } // doar zona în care se poate ajunge pe jos
  free(x, z) { const n = this.n, i = Math.floor(x + HALF), j = Math.floor(z + HALF); return i >= 0 && j >= 0 && i < n && j < n && !this.block[i * n + j]; }
  spot(cx = 0, cz = 0, r = HALF - 1.5) { for (let k = 0; k < 60; k++) { const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q; if (Math.abs(x) < HALF - 1 && Math.abs(z) < HALF - 1 && this.free(x, z) && this.main[Math.floor(x + HALF) * this.n + Math.floor(z + HALF)]) return { x, z }; } if (r < HALF - 1.5) return this.spot(cx, cz, r + 5 > HALF - 1.5 ? HALF - 1.5 : r + 5); for (let k = 0; k < this.main.length; k++) if (this.main[k]) return { x: ((k / this.n) | 0) - HALF + 0.5, z: k % this.n - HALF + 0.5 }; return { x: 0, z: 6 }; }
  solid(x, y, z) { return this.cols.some(c => c.y0 < y + 0.85 && c.y1 > y + 0.34 && this.inside(c, x, z, 0.26)); } // ar sta un porumbel în interiorul unui obiect?
  covered(x, z) { return this.cols.some(c => c.y0 > 0.8 && c.y0 < 5 && this.inside(c, x, z, 1.1)); }
  airy(cx, cz, r) { let q; for (let k = 0; k < 24; k++) { q = this.spot(cx, cz, r); if (!this.covered(q.x, q.z)) break; } return q; } // loc sub cerul liber, nu sub o bancă sau o masă
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), k = Math.ceil(d / 0.4); for (let i = 1; i <= k; i++) if (!this.free(ax + (bx - ax) * i / k, az + (bz - az) * i / k)) return false; return true; }
  path(ax, az, bx, bz) {
    if (this.clear(ax, az, bx, bz)) return [{ x: bx, z: bz }];
    const n = this.n, I = v => Math.min(n - 1, Math.max(0, Math.floor(v + HALF))), s = I(ax) * n + I(az), g = I(bx) * n + I(bz), from = this.from ||= new Int32Array(n * n), q = [s]; from.fill(-1); from[s] = s;
    for (let h = 0; h < q.length && from[g] < 0; h++) { const c = q[h], i = (c / n) | 0, j = c % n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b, k = x * n + y; if (x < 0 || y < 0 || x >= n || y >= n || from[k] >= 0 || (this.block[k] && k !== g)) continue; if (a && b && (this.block[i * n + y] || this.block[x * n + j])) continue; from[k] = c; q.push(k); } }
    if (from[g] < 0) return [{ x: bx, z: bz }]; const pts = []; for (let c = g; c !== s; c = from[c]) pts.unshift({ x: ((c / n) | 0) - HALF + 0.5, z: (c % n) - HALF + 0.5 });
    const out = []; let px = ax, pz = az; for (let i = 0; i < pts.length;) { let k = i; for (let t = pts.length - 1; t > i; t--) if (this.clear(px, pz, pts[t].x, pts[t].z)) { k = t; break; } out.push(pts[k]); px = pts[k].x; pz = pts[k].z; i = k + 1; } return out;
  }
}
