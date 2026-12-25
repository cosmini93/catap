// Aspectul: materiale procedurale, cer, frunziș, iarbă, apă și post-procesare.
import * as T from '../vendor/three.module.min.js';

export const clock = { value: 0 };
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('shader: ' + a); return s.replace(a, b); };

// ---- lumea statică: textura se alege după atributul „mat” ----
// 0 vopsea, 1 lemn, 2 cărămidă, 3 piatră, 4 metal, 5 frunze, 6 lumină, 7 pânză
export function worldMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = clock;
    s.vertexShader = rep(rep(s.vertexShader, '#include <common>', '#include <common>\nattribute float mat;varying float vM;varying vec3 vP;varying vec3 vWN;uniform float uT;'),
      '#include <begin_vertex>', '#include <begin_vertex>\nvM=mat;if(mat>6.5){float k=clamp((4.75-position.y)/3.5,0.,1.);transformed.z+=sin(uT*1.7+position.x*1.3+position.y*.8)*.2*k;}vP=transformed;vWN=normal;');
    s.fragmentShader = rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying float vM;varying vec3 vP;varying vec3 vWN;float gR,gMe,gE;' + NOISE);
    s.fragmentShader = rep(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      {vec3 n=abs(vWN);vec2 u=n.y>.6?vP.xz:(n.x>n.z?vP.zy:vP.xy);float far=1./(1.+vViewPosition.z*vViewPosition.z*.0016);float k=1.;gR=.82;gMe=0.;gE=0.;int t=int(vM+.5);
      if(t==1){float g=vn(vec2(u.x*1.1,u.y*17.+vn(u*2.)*2.5));float g2=vn(vec2(u.x*.5+9.,u.y*42.));k=.74+.3*g+.14*g2;gR=.62+.2*g;}
      else if(t==2){vec2 b=u/vec2(.82,.3);b.x+=mod(floor(b.y),2.)*.5;vec2 i=floor(b),f=fract(b);float e=smoothstep(0.,.07,min(f.x,1.-f.x)*.82)*smoothstep(0.,.16,min(f.y,1.-f.y));k=mix(1.22,.78+.34*h21(i)+.12*vn(u*9.),e);if(e<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.44,.38),.6*far);gR=.9;}
      else if(t==3){float g=fbm(u*2.3),d=vn(u*26.);k=.8+.3*g+.1*d;k*=1.-.2*smoothstep(.58,.8,fbm(u*.9+4.));gR=.78+.15*g;}
      else if(t==4){k=.86+.18*fbm(vec2(u.x*5.,u.y*.7))+.06*vn(u*40.);gR=.34+.25*fbm(u*1.7);gMe=.35;}
      else if(t==5){float g=vn(u*7.)*.6+vn(u*15.)*.4;k=.62+.6*g;gR=.95;}
      else if(t==6){gE=1.;gR=.4;}
      else if(t==7){k=.9+.12*sin(vP.x*9.+vP.y*1.5);gR=.95;}
      else{k=.92+.12*fbm(u*1.6)+.03*vn(u*30.);gR=.55+.2*fbm(u*2.);}
      diffuseColor.rgb*=mix(1.,k,.35+.65*far);
      if(n.y<.6&&t!=6)diffuseColor.rgb*=mix(.55,1.,smoothstep(-.05,1.3,abs(vP.y)));}`);
    s.fragmentShader = rep(s.fragmentShader, '#include <roughnessmap_fragment>', 'float roughnessFactor=gR;');
    s.fragmentShader = rep(s.fragmentShader, '#include <metalnessmap_fragment>', 'float metalnessFactor=gMe;');
    s.fragmentShader = rep(s.fragmentShader, '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*gE*.55;');
  };
  return m;
}

// ---- porumbeii ----
export function birdMaterial(kind) { // body | head | wing | plain
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'plain' ? 0.5 : 0.72, metalness: 0 });
  if (kind === 'plain') return m;
  m.customProgramCacheKey = () => 'bird-' + kind;
  m.onBeforeCompile = s => {
    s.vertexShader = rep(rep(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vO;'), '#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec3 vO;float gI;' + NOISE);
    const scal = `float far=1./(1.+vViewPosition.z*vViewPosition.z*.02);vec2 q=vec2(-vO.z*SX,U*SY);float r=floor(q.x);q.y+=mod(r,2.)*.5;vec2 f=vec2(fract(q.x),fract(q.y)-.5);float ed=f.x-(1.-f.y*f.y*2.6)*.95;float sc=smoothstep(-.2,.0,ed);float sh=.5+.5*f.x;
      diffuseColor.rgb*=mix(1.,(.84+.24*sh)*(1.-.3*sc)*(.95+.1*h21(vec2(r,floor(q.y)))),far);gI=0.;`;
    const body = kind === 'head'
      ? `gI=smoothstep(-.09,.03,vO.y)*(1.-smoothstep(.2,.3,vO.y));float far=1./(1.+vViewPosition.z*vViewPosition.z*.03);float a=atan(vO.x,vO.z);diffuseColor.rgb*=1.-.16*far*smoothstep(.35,.6,abs(fract(vO.y*17.+.5*mod(floor(a*7.),2.))-.5))*step(vO.y,.3);`
      : scal.replace('SX', kind === 'wing' ? '11.' : '13.').replace('SY', kind === 'wing' ? '12.' : '9.').replace('U', kind === 'wing' ? 'vO.y' : '(atan(vO.x,vO.y+.3))*.6');
    s.fragmentShader = rep(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>\n{${body}}`);
    s.fragmentShader = rep(s.fragmentShader, '#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.33,gI);');
    // irizație: culoarea gâtului se schimbă cu unghiul din care te uiți
    s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if(gI>0.){float v=1.-abs(dot(normal,normalize(vViewPosition)));float ph=v*3.6+vO.y*9.+vO.x*2.;vec3 ir=mix(vec3(.02,.3,.19),vec3(.25,.07,.3),smoothstep(-.1,.85,sin(ph)));ir=mix(ir,vec3(.05,.3,.5),smoothstep(.55,.95,v)*.6);diffuseColor.rgb=mix(diffuseColor.rgb,ir*(.7+.6*v),gI*.8);}
      #ifndef USE_X
      {float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*rim*.14;}
      #endif`);
  };
  return m;
}

// ---- cerul ----
export function skyMesh(o) {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
    uniforms: { a: { value: new T.Color(o.top) }, b: { value: new T.Color(o.mid) }, c: { value: new T.Color(o.low) }, s: { value: new T.Vector3(...o.sun).normalize() }, sc: { value: new T.Color(o.sunColor) }, cl: { value: o.clouds }, cc: { value: new T.Color(o.cloudColor) }, uT: clock },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,s,sc,cc;uniform float cl,uT;${NOISE}
      void main(){vec3 n=normalize(d);float h=n.y;vec3 k=mix(b,a,smoothstep(.02,.55,h));k=mix(c,k,smoothstep(-.06,.2,h));float m=max(0.,dot(n,s));k+=sc*(pow(m,8.)*.16+pow(m,60.)*.35+smoothstep(.9985,.9994,m)*9.);
      if(h>.015){vec2 p=n.xz/(h+.16)*1.25+uT*.006;float f=fbm(p*1.35),f2=fbm(p*1.35+s.xz*.16);float cv=smoothstep(.5-.0*cl,.74,f)*smoothstep(.015,.2,h)*cl;vec3 q=mix(cc,cc*.62+a*.18,clamp((f2-.35)*2.1,0.,1.));k=mix(k,q+sc*pow(m,6.)*.35,cv);}
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const g = new T.Mesh(new T.SphereGeometry(300, 32, 20), m); g.renderOrder = -1; g.frustumCulled = false; return g;
}
export function envFrom(renderer, o, groundColor) {
  const sc = new T.Scene(), sk = skyMesh({ ...o, clouds: 0 }); sk.material.toneMapped = false; sc.add(sk);
  const g = new T.Mesh(new T.CircleGeometry(280, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: groundColor })); g.position.y = -6; sc.add(g);
  const tm = renderer.toneMapping; renderer.toneMapping = T.NoToneMapping; const p = new T.PMREMGenerator(renderer), rt = p.fromScene(sc, 0.03, 0.1, 600); renderer.toneMapping = tm; p.dispose(); sk.geometry.dispose(); sk.material.dispose(); g.geometry.dispose(); g.material.dispose(); return rt;
}

// ---- frunziș și iarbă ----
let leafT;
function leafTex() {
  if (leafT) return leafT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 30; i++) { const a = i * 2.4, r = 6 + Math.sqrt(i / 30) * 46, v = 150 + (i * 37) % 105; g.save(); g.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); g.rotate(a + 1.2); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -11, 15, 0); g.quadraticCurveTo(0, 11, -15, 0); g.fill(); g.strokeStyle = 'rgba(70,70,70,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.stroke(); g.restore(); }
  leafT = new T.CanvasTexture(c); leafT.colorSpace = T.SRGBColorSpace; return leafT;
}
export function foliage(blobs) { // blobs: {x,y,z,r,sy,color,n}
  const N = blobs.reduce((s, b) => s + b.n, 0), geo = new T.PlaneGeometry(1, 1), nrm = new Float32Array(N * 3);
  const mat = new T.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.45, side: T.DoubleSide, roughness: 0.8 });
  mat.onBeforeCompile = s => {
    s.uniforms.uT = clock; s.vertexShader = rep(rep(rep(s.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aN;uniform float uT;'), '#include <defaultnormal_vertex>', 'vec3 transformedNormal=normalize(normalMatrix*aN);'),
      '#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;transformed.xy+=vec2(sin(uT*1.6+o.x+o.y*.7),cos(uT*1.3+o.z))*.05;}');
    s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_begin>', 'float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');
  };
  const m = new T.InstancedMesh(geo, mat, N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(); let i = 0;
  for (const b of blobs) for (let k = 0; k < b.n; k++, i++) {
    const y = 1 - 2 * (k + 0.5) / b.n, a = k * 2.39996, r = Math.sqrt(1 - y * y), nx = Math.cos(a) * r, nz = Math.sin(a) * r, j = 0.86 + Math.random() * 0.2;
    p.set(b.x + nx * b.r * j, b.y + y * b.r * b.sy * j, b.z + nz * b.r * j); e.set(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3); const z = b.r * (0.5 + Math.random() * 0.28) * Math.min(1, 9 / Math.sqrt(b.n) * 0.95); m.setMatrixAt(i, M.compose(p, q.setFromEuler(e), s.set(z, z, z)));
    nrm[i * 3] = nx; nrm[i * 3 + 1] = y + 0.35; nrm[i * 3 + 2] = nz; m.setColorAt(i, c.set(b.color).multiplyScalar(0.95 + Math.random() * 0.5 + y * 0.22));
  }
  geo.setAttribute('aN', new T.InstancedBufferAttribute(nrm, 3)); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function grass(points, color) {
  const v = [], n = [], c = [], blade = (a, h, w, l) => { const s = Math.sin(a), k = Math.cos(a), x = s * 0.06, z = k * 0.06; v.push(x - k * w, 0, z + s * w, x + k * w, 0, z - s * w, x + s * l, h, z + k * l); for (let i = 0; i < 3; i++) n.push(0, 1, 0); c.push(0.42, 0.42, 0.42, 0.42, 0.42, 0.42, 1.25, 1.25, 1.1); };
  for (let i = 0; i < 6; i++) blade(i * 1.05, 0.8 + (i % 3) * 0.2, 0.045, 0.16 + (i & 1) * 0.12);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 });
  mat.onBeforeCompile = s => { s.uniforms.uT = clock; s.vertexShader = rep(rep(s.vertexShader, '#include <common>', '#include <common>\nuniform float uT;'), '#include <begin_vertex>', '#include <begin_vertex>\n{vec3 o=instanceMatrix[3].xyz;transformed.xz+=position.y*vec2(sin(uT*2.+o.x*.9+o.z*.5),cos(uT*1.7+o.z))*.13;}'); s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_begin>', 'float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); };
  const m = new T.InstancedMesh(g, mat, points.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), k = new T.Color();
  points.forEach((o, i) => { const h = 0.2 + Math.random() * 0.24; m.setMatrixAt(i, M.compose(p.set(o.x, 0, o.z), q.setFromAxisAngle(up, Math.random() * 6.3), s.set(0.6 + Math.random() * 0.5, h, 0.6 + Math.random() * 0.5))); m.setColorAt(i, k.set(color).offsetHSL((Math.random() - 0.5) * 0.04, 0, (Math.random() - 0.5) * 0.08)); });
  m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function water(r, color) {
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.93 });
  mat.onBeforeCompile = s => {
    s.uniforms.uT = clock; s.vertexShader = rep(rep(s.vertexShader, '#include <common>', '#include <common>\nvarying vec2 vQ;'), '#include <begin_vertex>', '#include <begin_vertex>\nvQ=position.xz;');
    s.fragmentShader = rep(rep(s.fragmentShader, '#include <common>', '#include <common>\nvarying vec2 vQ;uniform float uT;' + NOISE), '#include <normal_fragment_maps>', `{vec2 p=vQ*3.;float t=uT*1.2;float a=vn(p+t),b=vn(p*1.9-t*1.3);float r=length(vQ);float rp=sin(r*9.-uT*7.)*exp(-abs(r-1.7)*1.1)*.2;vec3 w=vec3((a-.5)*.32+vQ.x/max(r,.1)*rp,0.,(b-.5)*.32+vQ.y/max(r,.1)*rp);normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz);diffuseColor.rgb*=.82+.5*smoothstep(.55,.95,a*b*2.2);}`);
  };
  const m = new T.Mesh(new T.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat); m.receiveShadow = true; return m;
}
export function shafts(list, color) { // raze de lumină în gară
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color(color) }, uT: clock }, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=smoothstep(2.,9.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 u;varying float f;uniform vec3 c;uniform float uT;${NOISE}void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.8,u.y);gl_FragColor=vec4(c*e*f*(.65+.35*vn(vec2(u.x*7.,uT*.25))),1.);}` });
  const g = new T.Group(); for (const [x, z, w] of list) { const m = new T.Mesh(new T.PlaneGeometry(w, 17), mat); m.position.set(x, 6.4, z); m.rotation.set(0, 0.5, 0.55); g.add(m); } return g;
}

// ---- post-procesare: bloom, contrast, vignetă ----
const FS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.ok = !!(r.getContext().getExtension('EXT_color_buffer_float') || r.getContext().getExtension('EXT_color_buffer_half_float')); if (!this.ok) return;
    const o = { type: T.HalfFloatType }; this.rt = new T.WebGLRenderTarget(4, 4, { ...o, samples: 4 }); this.a = new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }); this.b = new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false });
    const M = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: 'varying vec2 u;' + f, depthTest: false, depthWrite: false, toneMapped: false });
    this.br = M({ t: { value: this.rt.texture }, p: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}');
    this.bl = M({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.19;c+=(texture2D(t,u+d*1.4).rgb+texture2D(t,u-d*1.4).rgb)*.17;c+=(texture2D(t,u+d*3.3).rgb+texture2D(t,u-d*3.3).rgb)*.12;c+=(texture2D(t,u+d*5.6).rgb+texture2D(t,u-d*5.6).rgb)*.075;c+=(texture2D(t,u+d*8.5).rgb+texture2D(t,u-d*8.5).rgb)*.04;gl_FragColor=vec4(c,1.);}');
    this.co = M({ t: { value: this.rt.texture }, g: { value: this.a.texture }, e: { value: 1 } }, `uniform sampler2D t,g;uniform float e;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 aces(vec3 c){mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*rrt(A*(c*e/.6)),0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb+texture2D(g,u).rgb*.55;c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);vec2 q=u-.5;c*=1.-dot(q,q)*.42;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.co); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); this.c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  size(w, h) { if (!this.ok) return; w = Math.max(4, Math.floor(w)); h = Math.max(4, Math.floor(h)); if (this.rt.width === w && this.rt.height === h) return; this.rt.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.br.uniforms.p.value.set(1 / w, 1 / h); this.w = a; this.h = b; }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.c); }
  render(scene, cam) {
    const r = this.r, sh = r.shadowMap.autoUpdate; r.setRenderTarget(this.rt); r.render(scene, cam); r.shadowMap.autoUpdate = false;
    this.pass(this.br, this.a); const u = this.bl.uniforms; for (const k of [1, 2]) { u.t.value = this.a.texture; u.d.value.set(k / this.w, 0); this.pass(this.bl, this.b); u.t.value = this.b.texture; u.d.value.set(0, k / this.h); this.pass(this.bl, this.a); }
    this.co.uniforms.e.value = r.toneMappingExposure; this.pass(this.co, null); r.shadowMap.autoUpdate = sh;
  }
}
