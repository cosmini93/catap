// Semnele de deasupra păsărilor: suspecți, nevinovați, indicii, protejatul. Totul într-un singur desen pe placa grafică.
import * as T from '../vendor/three.module.min.js';
export const ICON = { alarm: 0, red: 1, green: 2, bad: 3, good: 4, ask: 5, crown: 6, dotRed: 7, dotMid: 8, dotOk: 9, file: 10, pal: 11 };
const INK = '#20242f';
function atlas() {
  const c = document.createElement('canvas'), S = 128; c.width = S * 4; c.height = S * 3; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round';
  const cell = (i, f) => { g.save(); g.translate((i % 4) * S + S / 2, (i / 4 | 0) * S + S / 2); f(); g.restore(); }, ring = (p, fill, w = 12, st = '#fff') => { g.lineWidth = w; g.strokeStyle = st; g.stroke(p); g.fillStyle = fill; g.fill(p); };
  const pin = new Path2D('M0 58C-10 38-42 22-42-12A42 42 0 0 1 42-12C42 22 10 38 0 58z'), call = new Path2D('M-38-54H38V22H16L0 56-16 22H-38z');
  const bang = (x, y, k) => { g.fillStyle = '#fff'; g.fillRect(x - 8 * k, y - 34 * k, 16 * k, 38 * k); g.fillRect(x - 8 * k, y + 12 * k, 16 * k, 15 * k); };
  cell(0, () => { ring(call, '#f0343a'); bang(0, -14, 1); });
  cell(1, () => { ring(pin, '#e8303a'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-30, -12); g.quadraticCurveTo(0, -42, 30, -12); g.quadraticCurveTo(0, 18, -30, -12); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(0, -12, 11, 0, 7); g.fill(); });
  cell(2, () => { ring(pin, '#1c9a57'); g.strokeStyle = '#fff'; g.lineWidth = 13; g.beginPath(); g.moveTo(-19, -12); g.lineTo(-5, 4); g.lineTo(21, -28); g.stroke(); });
  cell(3, () => { g.font = '400 116px "Paytone One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 20; g.strokeStyle = INK; g.strokeText('!', 0, 6); g.fillStyle = '#ff9d2e'; g.fillText('!', 0, 6); });
  cell(4, () => { const p = new Path2D('M-34 4L-10 30 36-30'); g.lineWidth = 36; g.strokeStyle = INK; g.stroke(p); g.lineWidth = 18; g.strokeStyle = '#5fe39a'; g.stroke(p); });
  cell(5, () => { ring(call, '#f3b91c'); g.fillStyle = INK; g.font = '400 74px "Paytone One",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, -13); });
  cell(6, () => { ring(new Path2D('M-44 34L-50-26-24-4 0-42 24-4 50-26 44 34z'), '#ffc928', 12, INK); });
  for (const [i, f] of [[7, '#ff4048'], [8, '#ff9d2e'], [9, '#38c77a']]) cell(i, () => { const p = new Path2D(); p.arc(0, 26, 20, 0, 7); ring(p, f, 12, INK); });
  cell(10, () => { ring(new Path2D('M-48-30H48V36H-48z'), '#fff4d8', 12, INK); g.lineWidth = 8; g.strokeStyle = INK; g.beginPath(); g.moveTo(-46, -28); g.lineTo(0, 10); g.lineTo(46, -28); g.stroke(); g.fillStyle = '#e8303a'; g.beginPath(); g.arc(0, 12, 12, 0, 7); g.fill(); });
  cell(11, () => { ring(new Path2D('M0-34L30 8 0 50-30 8z'), '#18b7a4'); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2; return t;
}
export class Marks {
  constructor(scene, max = 110) {
    this.max = max; const q = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new T.InstancedBufferGeometry(); g.index = q.index; for (const k of ['position', 'uv']) g.setAttribute(k, q.attributes[k]);
    for (const n of ['iP', 'iQ']) g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T.DynamicDrawUsage));
    this.mat = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: null }, uZ: { value: 1 } }, // uZ: cât e micșorat unghiul camerei prin binoclu
      vertexShader: 'attribute vec4 iP,iQ;uniform float uZ;varying vec2 vU;varying float vA;void main(){vec4 m=viewMatrix*vec4(iP.xyz,1.);float d=-m.z,s=iP.w*(1.+max(0.,d-4.)*.11)*mix(1.,uZ,smoothstep(3.,9.,d));m.xy+=position.xy*s;gl_Position=projectionMatrix*m;vU=(vec2(mod(iQ.x,4.),2.-floor(iQ.x/4.))+uv)/vec2(4.,3.);vA=iQ.y;}',
      fragmentShader: 'uniform sampler2D map;varying vec2 vU;varying float vA;void main(){vec4 c=texture2D(map,vU);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*1.25,c.a*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; scene.add(this.mesh); this.n = 0; this.pops = [];
  }
  begin(zoom = 1) { if (!this.mat.uniforms.map.value) this.mat.uniforms.map.value = atlas(); this.mat.uniforms.uZ.value = zoom; this.n = 0; }
  put(i, x, y, z, s = 0.5, a = 1) { if (this.n >= this.max) return; const g = this.mesh.geometry.attributes; g.iP.setXYZW(this.n, x, y, z, s); g.iQ.setXYZW(this.n++, i, a, 0, 0); }
  pop(b, i) { this.pops = this.pops.filter(p => p.b !== b); this.pops.push({ b, i, t: 0 }); } // un indiciu nou, vizibil o clipă
  end(dt) { for (const p of this.pops) { p.t += dt; if (p.b.alive && !p.b.hidden) this.put(p.i, p.b.x, p.b.y + 1.45 + Math.min(0.35, p.t * 1.2), p.b.z, 0.5 * Math.min(1, p.t * 7) * (1 + 0.25 * Math.max(0, 1 - p.t * 5)), Math.min(1, (1.5 - p.t) * 3)); } this.pops = this.pops.filter(p => p.t < 1.5); const g = this.mesh.geometry; g.instanceCount = this.n; g.attributes.iP.needsUpdate = g.attributes.iQ.needsUpdate = true; this.mesh.visible = this.n > 0; }
  clear() { this.pops = []; this.n = 0; this.mesh.visible = false; }
}
