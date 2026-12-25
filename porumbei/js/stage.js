// Scena: randare, lumini, umbre, reflexii și trepte de calitate.
import * as T from '../vendor/three.module.min.js';
import { World } from './maps.js';
import { Post, Mirror3, U, clock, envFrom, skyTexture } from './look.js';

// d = densitatea de pixeli, px = câți pixeli cel mult, s = umbre, g = iarbă și vreme, near = până unde se văd porumbeii în detaliu
export const TIERS = [{ d: 1, px: 9e5, s: 1024, g: 0.3, near: 5 }, { d: 1.5, px: 1.5e6, s: 1536, g: 0.6, near: 7 }, { d: 1.75, px: 2e6, s: 2048, g: 1, near: 9, post: 1 }, { d: 2, px: 3e6, s: 2048, g: 1, near: 12, post: 1, rich: 1 }];
export class Stage {
  constructor(canvas) {
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.info.autoReset = false;
    this.post = new Post(R); this.mir = new Mirror3(); this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, 0.08, 620); this.hemi = new T.HemisphereLight(); const s = this.sun = new T.DirectionalLight(); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 }); s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; this.scene.add(this.hemi, s, s.target); this.q = 3; this.t = TIERS[3];
    // Telefonul poate goli memoria plăcii grafice când aplicația stă în fundal: cerul și reflexiile se refac la revenire.
    canvas.addEventListener('webglcontextrestored', () => { if (!this.world) return; this.world.resky(R); this.env(); s.shadow.needsUpdate = true; this.size(); });
  }
  size() { const w = innerWidth, h = innerHeight, t = this.t; this.dpr = Math.min(devicePixelRatio || 1, t.d, Math.sqrt(t.px / (w * h || 1))); this.R.setPixelRatio(this.dpr); this.R.setSize(w, h, false); if (t.post) this.post.size(w * this.dpr, h * this.dpr); if (t.rich) this.mir.size(w * this.dpr, h * this.dpr); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  quality(v) { this.q = Math.max(0, Math.min(3, v)); if (this.q > 1 && !this.post.ok) this.q = 1; const t = this.t = TIERS[this.q], S = this.sun.shadow; if (S.mapSize.x !== t.s) { S.mapSize.set(t.s, t.s); S.map?.dispose(); S.map = null; } this.post.rich = !!t.rich; this.world?.detail(t.g); this.size(); return this.q; }
  env() { const w = this.world; this.envRT?.dispose(); this.envRT = envFrom(this.R, w.skyRT.texture, w.skyo, w.light.ground); this.scene.environment = this.envRT.texture; }
  load(id) {
    if (this.world?.id === id) return this.world; if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); }
    const w = this.world = new World(id, this.R), l = w.light, g = w.grade || {}, C = this.post.ok ? this.post.co.uniforms : null; this.scene.add(w.group); this.hemi.color.set(l.sky); this.hemi.groundColor.set(l.ground); this.hemi.intensity = l.hi; this.sun.color.set(l.sun); this.sun.intensity = l.si; this.scene.fog = new T.Fog(...w.fog); this.env(); this.scene.environmentIntensity = l.env ?? 0.55; this.R.toneMappingExposure = l.ex ?? 1.1;
    this.post.sun?.set(...w.skyo.sun).normalize(); this.post.rays = w.rays || 0; if (C) { C.ti.value.set(...(g.ti || [1, 1, 1])); C.sa.value = g.sa ?? 1.1; C.vg.value = g.vg ?? 0.42; C.bk.value = g.bk ?? 0.5; } w.detail(this.t.g); return w;
  }
  render(x, z, time, dt) { // x, z = locul din jurul căruia se calculează umbrele
    const w = this.world, p = w.light.pos, X = Math.round(x * 12) / 12, Z = Math.round(z * 12) / 12, s = this.sun, R = this.R; s.target.position.set(X, 0, Z); s.position.set(X + p[0], p[1], Z + p[2]); clock.value = time; w.update(dt, time); R.info.reset();
    const m = this.t.rich && w.refl; U.uRO.value = m ? w.refl : 0; if (m) this.mir.render(R, this.scene, this.cam, w.hide); if (this.t.post) this.post.render(this.scene, this.cam); else { R.setRenderTarget(null); R.render(this.scene, this.cam); }
  }
}
