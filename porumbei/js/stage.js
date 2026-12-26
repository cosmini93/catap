// Scena: randare, lumini, umbre, reflexii și trepte de calitate.
import * as T from '../vendor/three.module.min.js';
import { World, NEED } from './maps.js';
import { opt as fauna } from './fiare.js';
import { Post, Mirror3, U, clock } from './look.js';
import { panorama, lightFrom } from './foto.js';
import { need as people } from './oameni.js';
import { weaves } from './palarii.js';
import { photo, needFloors, materials, feathers, plants, release, restore, opt, progress } from './assets.js';

// d = densitatea de pixeli, px = câți pixeli cel mult, s = umbre, g = iarbă și vreme, near = până unde se văd porumbeii în detaliu
export const TIERS = [{ d: 1, px: 9e5, s: 1024, g: 0.3, near: 5 }, { d: 1.5, px: 1.5e6, s: 1536, g: 0.6, near: 7 }, { d: 1.75, px: 2e6, s: 2048, g: 1, near: 9, post: 1 }, { d: 2, px: 3e6, s: 2048, g: 1, near: 12, post: 1, rich: 1 }];
export class Stage {
  constructor(canvas) {
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.info.autoReset = false;
    this.post = new Post(R); this.mir = new Mirror3(); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, 0.08, 620); const s = this.sun = new T.DirectionalLight(); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; this.scene.add(s, s.target); this.got = {}; this.pics = {}; this.q = 3; this.t = TIERS[3];
    // Telefonul poate goli memoria plăcii grafice când aplicația stă în fundal: pozele și lumina se refac la revenire.
    canvas.addEventListener('webglcontextrestored', () => { restore(R).then(() => { if (!this.world) return; this.env(); s.shadow.needsUpdate = true; this.size(); }); });
  }
  // Prima pornire: încă nu s-a măsurat nimic, așa că treapta se ghicește după placa video și memorie. Pe urmă o corectează main.js, după câte cadre ies.
  guess() {
    const g = this.R.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)), M = navigator.deviceMemory || 8, no = re => +(n.match(re)?.[1] || 0), ad = no(/Adreno[^\d]*(\d{3})/i), mg = no(/Mali-G(\d+)/i);
    let q = ad ? (ad >= 730 ? 3 : ad >= 640 ? 2 : ad >= 615 ? 1 : 0) : mg ? (mg >= 710 ? 3 : mg >= 610 || mg >= 76 && mg < 100 ? 2 : mg >= 57 ? 1 : 0) : /Apple|Immortalis|Xclipse|GeForce|RTX|Radeon/i.test(n) ? 3 : /Mali-[T4]|PowerVR|SwiftShader|llvmpipe|Software/i.test(n) ? 0 : 2;
    if (M <= 3) { q = Math.min(q, 1); opt.half = true; } if (M <= 2 || this.R.capabilities.maxTextureSize < 4096) { q = 0; opt.half = true; } return q;
  }
  // Fotografiile unei hărți: împrejurimile, umbrirea calculată dinainte, pavajele și materialele. on(0…1) spune cât a venit.
  need(id, on) {
    const R = this.R, W = NEED[id], flat = { full: true, o: { generateMipmaps: false, minFilter: T.LinearFilter, wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping } }; opt.half ||= this.q < 1; const n0 = progress.n, d0 = progress.d; progress.on = () => on?.((progress.d - d0) / Math.max(1, progress.n - n0));
    return this.got[id] ||= Promise.all([panorama(R, id), photo(R, `ao/${id}-v.webp`, 1024, 512, flat), photo(R, `ao/${id}-g.webp`, 1024, 1024, flat), needFloors(R, W.f), materials(R, W.m), plants(R), feathers(R), people(R, W.p), weaves(R)]).then(([pano, vol, jos, , , verde]) => { this.pics[id] = { pano, vol, jos, verde }; });
  }
  ready(id) { return !!this.pics[id]; }
  drop(id) { if (!this.pics[id]) return; delete this.pics[id]; delete this.got[id]; const N = NEED[this.world.id]; release([`pano/${id}.webp`, `ao/${id}-v.webp`, `ao/${id}-g.webp`, ...NEED[id].f.filter(k => !N.f.includes(k)).map(k => 'f-' + k), ...NEED[id].p.filter(k => !N.p.includes(k)).map(k => 'om-' + k)]); }
  size() { const w = innerWidth, h = innerHeight, t = this.t; this.dpr = Math.min(devicePixelRatio || 1, t.d, Math.sqrt(t.px / (w * h || 1))); this.R.setPixelRatio(this.dpr); this.R.setSize(w, h, false); if (t.post) this.post.size(w * this.dpr, h * this.dpr); if (t.rich) this.mir.size(w * this.dpr, h * this.dpr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  quality(v) { this.q = Math.max(0, Math.min(3, v)); if (this.q > 1 && !this.post.ok) this.q = 1; const t = this.t = TIERS[this.q], S = this.sun.shadow; if (S.mapSize.x !== t.s) { S.mapSize.set(t.s, t.s); S.map?.dispose(); S.map = null; } this.post.rich = !!t.rich; fauna.fur = [0, 3, 5, 7][this.q]; this.world?.detail(t.g); this.size(); return this.q; }
  env() { this.envRT?.dispose(); this.envRT = lightFrom(this.R, this.world.photo); this.scene.environment = this.envRT.texture; }
  load(id) { // pozele trebuie să fie deja aduse, vezi need()
    if (this.world?.id === id) return this.world; const old = this.world; if (old) { this.scene.remove(old.group); old.dispose(); }
    const w = this.world = new World(id, this.pics[id]), p = w.photo, g = w.grade || {}, C = this.post.ok ? this.post.co.uniforms : null, s = this.sun; if (old) this.drop(old.id); this.scene.add(w.group); s.color.setRGB(...p.sun.e); s.intensity = 1; s.shadow.radius = p.sun.soft ?? 0.006; this.scene.fog = new T.Fog(...w.fog); this.env(); this.scene.environmentIntensity = p.env ?? 1; this.R.toneMappingExposure = p.ex ?? 1;
    this.post.sun?.copy(w.sunV); this.post.rays = w.rays || 0; if (C) { C.ti.value.set(...(g.ti || [1, 1, 1])); C.sa.value = g.sa ?? 1; C.vg.value = g.vg ?? 0.3; C.bk.value = g.bk ?? 0.22; } w.detail(this.t.g); return w;
  }
  render(x, z, time, dt) { // x, z = locul din jurul căruia se calculează umbrele
    const w = this.world, p = w.sunV, X = Math.round(x * 12) / 12, Z = Math.round(z * 12) / 12, s = this.sun, R = this.R; s.target.position.set(X, 0, Z); s.position.set(X + p.x * 42, p.y * 42, Z + p.z * 42); clock.value = time; w.update(dt, time); R.info.reset();
    const m = this.t.rich && w.refl; U.uRO.value = m ? w.refl : 0; if (m) this.mir.render(R, this.scene, this.cam, w.hide); if (this.t.post) this.post.render(this.scene, this.cam); else { R.setRenderTarget(null); R.render(this.scene, this.cam); }
  }
}
