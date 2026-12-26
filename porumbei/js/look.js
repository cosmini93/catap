// Aspectul: materiale din fotografii, umbre moi, frunziș, iarbă, apă, vreme și post-procesare.
import * as T from '../vendor/three.module.min.js';
import { SCALES, stack, floorOf, pene } from './assets.js';
import { PHOTO, UP } from './foto.js';

const px = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const BLACK = px(0, 0, 0), WHITE = px(255, 255, 255), clock = { value: 0 };
// Valori comune tuturor materialelor; se schimbă o singură dată, la încărcarea hărții.
export const U = { uT: clock, uL: { value: BLACK }, uLS: { value: 60 }, uWet: { value: 0 }, uSnow: { value: 0 }, uUz: { value: 0 }, uGlow: { value: 0.6 }, uRT: { value: BLACK }, uRM: { value: new T.Matrix4() }, uRO: { value: 0 }, uRain: { value: 0 }, uA: { value: null }, uB: { value: null }, uS: { value: SCALES }, uAV: { value: WHITE }, uAG: { value: WHITE }, ...UP };
export const bind = () => { U.uA.value = stack.a; U.uB.value = stack.b; };
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
export const LAMP = 'uniform sampler2D uL;uniform float uLS;vec3 lampAt(vec3 p){return texture2D(uL,p.xz/uLS+.5).rgb*2.*exp(-max(p.y-2.,0.)*.2);}\n';
// Cât cer se vede dintr-un punct: 32 de felii orizontale (52 x 52 de unități, până la 12 înălțime), calculate dinainte pentru fiecare hartă.
export const SKYVIS = `uniform sampler2D uAV;
float aoS(vec2 q,float k){return textureLod(uAV,(q+vec2(mod(k,8.),floor(k*.125)))*vec2(.125,.25),0.).r;}
float aoAt(vec3 p){vec2 q=clamp(p.xz/52.+.5,.006,.994);float h=sqrt(clamp(p.y/12.,0.,1.))*31.,a=floor(h);return mix(aoS(q,a),aoS(q,min(a+1.,31.)),h-a);}\n`;
export const OCC = 'reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=clamp(pow(saturate(dot(geometryNormal,geometryViewDir))+gAO,exp2(-16.*material.roughness-1.))-1.+gAO,0.,1.);';
export const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('shader: ' + a); return s.replace(a, b); };
export const patch = (src, list) => list.reduce((s, [a, b]) => rep(s, `#include <${a}>`, b === null ? '' : b.replace('@', `#include <${a}>`)), src);
export const use = (s, ...n) => { for (const k of n) s.uniforms[k] = U[k]; };

// ---- umbrele: clare lângă obiect, tot mai moi cu cât cad mai departe, ca de la un soare adevărat ----
{
  const C = T.ShaderChunk, k = C.shadowmap_pars_fragment, i = k.indexOf('float getShadow('), j = k.indexOf('#if NUM_POINT_LIGHT_SHADOWS', i);
  if (i > 0 && j > i) C.shadowmap_pars_fragment = k.slice(0, i) + `float getShadow(sampler2D shadowMap,vec2 shadowMapSize,float shadowIntensity,float shadowBias,float shadowRadius,vec4 shadowCoord){
    vec3 c=shadowCoord.xyz/shadowCoord.w;vec3 dx=dFdx(c),dy=dFdy(c);if(c.x<=0.||c.x>=1.||c.y<=0.||c.y>=1.||c.z>1.)return 1.;c.z+=shadowBias;
    float de=dx.x*dy.y-dx.y*dy.x;vec2 g=abs(de)<1e-12?vec2(0.):clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/de,-3.,3.);
    float a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,b=0.,n=0.,s=0.,W=clamp(shadowRadius*7.,.045,.5)/40.;
    for(int i=0;i<5;i++){float a=a0+float(i)*2.399963,r=sqrt((float(i)+.4)*.2)*W;vec2 o=vec2(cos(a),sin(a))*r;float d=unpackRGBAToDepth(texture2D(shadowMap,c.xy+o));if(d<c.z+min(dot(o,g),0.)){b+=d;n+=1.;}}
    if(n<.5)return 1.;float R=clamp((c.z-b/n)*89.*shadowRadius,.034,.5)/40.;
    for(int i=0;i<TAPS;i++){float a=a0+float(i)*2.399963+1.3,r=sqrt((float(i)+.5)/float(TAPS))*R;vec2 o=vec2(cos(a),sin(a))*r;s+=step(c.z+dot(o,g)-abs(dot(o,g))*.25,unpackRGBAToDepth(texture2D(shadowMap,c.xy+o)));}
    return mix(1.,s/float(TAPS),shadowIntensity);}\n`.replaceAll('TAPS', '10') + k.slice(j);
}

// ---- lumea statică: textura se alege după atributul „mat” (vezi assets.js); +0.25 întoarce fibra ----
export function worldMaterial(o = {}) { // o.prop = obiecte mici, instanțiate sau mișcate, fără relief
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: o.prop ? T.FrontSide : T.DoubleSide, roughness: 0.85, metalness: 0 }), K = o.prop ? o.k || 3 : 1;
  m.customProgramCacheKey = () => 'world' + (o.prop ? 'p' + K : '');
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uA', 'uB', 'uS', 'uL', 'uLS', 'uWet', 'uSnow', 'uUz', 'uGlow', 'uAV');
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute float mat;varying float vM;varying vec3 vP,vWN,vW;uniform float uT;'],
      ['begin_vertex', `@\nvM=mat;vP=transformed;vWN=normal;${o.prop ? '' : 'if(mat>6.9&&mat<7.2){float k=clamp((4.75-position.y)/3.5,0.,1.);transformed.z+=sin(uT*1.7+position.x*1.3+position.y*.8)*.16*k;}'}
      {vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vW=(modelMatrix*w).xyz;}`]]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying float vM;varying vec3 vP,vWN,vW;uniform mediump sampler2DArray uA,uB;uniform float uS[16];uniform float uWet,uSnow,uGlow,uUz;float gR,gMe,gE,gAO;vec3 gN;' + LAMP + NOISE + SKYVIS],
      ['color_fragment', `@
      {vec3 gn=normalize(vWN);${o.prop ? '' : 'if(!gl_FrontFacing)gn=-gn;'}vec3 n=abs(gn);int t=int(vM+.5);bool sw=vM-float(t)>.1;
      vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 u,ux,uy;int ax;
      if(n.y>=max(n.x,n.z)){u=vP.xz;ux=dx.xz;uy=dy.xz;ax=1;}else if(n.x>n.z){u=vP.zy;ux=dx.zy;uy=dy.zy;ax=0;}else{u=vP.xy;ux=dx.xy;uy=dy.xy;ax=2;}
      float mv=vn(u*.37+float(t)*3.)*.6+vn(u*1.4+7.)*.4;vec2 w0=u;if(sw){u=u.yx;ux=ux.yx;uy=uy.yx;}
      float sc=uS[t]*${K.toFixed(1)};vec4 tx=textureGrad(uA,vec3(u*sc,float(t)),ux*sc,uy*sc);vec2 g=textureGrad(uB,vec3(u*sc,float(t)),ux*sc,uy*sc).rg*2.-1.;if(sw)g=g.yx;
      gN=gn+(ax==1?vec3(g.x,0.,g.y):ax==0?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.));vec3 c=diffuseColor.rgb;if(t!=6)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.8)*(.74+.42*mv);
      diffuseColor.rgb=c*tx.rgb*tx.rgb*2.;gR=clamp(tx.a+(mv-.5)*.2,.05,1.);gMe=t==13?.72:0.;gE=t==6?uGlow:0.;
      ${o.prop ? '' : `if(uUz>0.&&t==4){vec4 q=textureGrad(uA,vec3(w0*.55,13.),ux*.55,uy*.55);float a=vn(w0*vec2(4.7,n.y>.6?4.7:.8)+3.),b=vn(w0*1.1+11.),e=q.g*q.g*1.6,h=a*.42+b*.58+(.72-q.g)*.9,r=smoothstep(.66,.71,h)*uUz,z=smoothstep(.5,.68,h)*uUz;diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*z),mix(vec3(.085,.032,.017),vec3(.3,.12,.045),clamp(e+a*.5-.45,0.,1.)),r);gR=mix(gR,.92,r);}`}
      ${o.prop ? '' : `if(n.y<.6&&t!=6)diffuseColor.rgb*=mix(.76,1.,smoothstep(-.05,.9,abs(vP.y)+(mv-.5)*.5));
      if(uSnow>0.&&t!=6){float k=smoothstep(.42,.62,gn.y+(vn(vP.xz*2.3+vP.y)-.5)*.45+(tx.g-.7)*.3)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.82,.86),k);gR=mix(gR,.6,k);gMe*=1.-k;gN=mix(gN,gn+vec3(vn(vP.xz*5.)-.5,0.,vn(vP.zx*5.+3.)-.5)*.35,k*.85);}
      if(uWet>0.&&t!=6){float k=uWet*(.45+.55*smoothstep(-.1,.7,gn.y));diffuseColor.rgb*=1.-.38*k;gR=mix(gR,gR*.32,k);}`}
      gAO=aoAt(vW+${o.prop ? 'vec3(0.,.15,0.)' : 'gn*.42'});if(t==6)gAO=1.;}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['metalnessmap_fragment', 'float metalnessFactor=gMe;'],
      ['normal_fragment_maps', o.prop ? '@' : '@\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);'], ['aomap_fragment', OCC],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*(gE+lampAt(vW));']]);
  };
  return m;
}

// firme și panouri: o imagine luminată și de felinare
export function signMaterial(o) {
  const m = new T.MeshStandardMaterial(o); m.customProgramCacheKey = () => 'firma'; m.onBeforeCompile = s => { use(s, 'uL', 'uLS', 'uAV'); s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vW;'], ['begin_vertex', '@\nvW=(modelMatrix*vec4(transformed,1.)).xyz;']]); s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;float gAO;' + LAMP + SKYVIS + NOISE], ['color_fragment', '@\ngAO=aoAt(vW+vec3(0.,.1,0.));diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),diffuseColor.rgb,.86)*(.62+.3*fbm(vW.xy*1.7+vW.z*1.7));'], ['aomap_fragment', OCC], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW);']]); }; return m;
}

// ---- podeaua: două pavaje fotografiate; pânza pictată spune unde e fiecare și ce pete sau dungi are, iar la margine trece în fotografie ----
export function floorMaterial(map, a, b, o = {}) { // în pânză griul din mijloc nu schimbă nimic; alfa 1 = primul pavaj, 0.5 = al doilea
  const A = floorOf(a), B = floorOf(b || a), m = new T.MeshStandardMaterial({ map, roughness: 0.9 }); m.customProgramCacheKey = () => 'floor' + (b ? 1 : 0) + (o.puddle ? 1 : 0);
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS', 'uWet', 'uRT', 'uRM', 'uRO', 'uRain', 'uAG', 'uPh', 'uPc'); Object.assign(s.uniforms, { uF0: { value: A.a }, uF1: { value: A.b }, uF2: { value: B.a }, uF3: { value: B.b }, uFk: { value: new T.Vector4(A.k, B.k, A.m, B.m) }, uFr: { value: new T.Vector2(...(o.fade || [22.5, 30])) }, uGl: { value: o.gloss ?? 1 }, uPu: { value: o.puddle || 0 } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vP;varying vec4 vR;uniform mat4 uRM;'], ['begin_vertex', '@\nvP=(modelMatrix*vec4(transformed,1.)).xyz;vR=uRM*vec4(vP,1.);']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vP;varying vec4 vR;uniform sampler2D uF0,uF1,uF2,uF3,uRT,uAG;uniform vec4 uFk;uniform vec2 uFr;uniform float uWet,uRO,uT,uGl,uPu,uRain;float gR,gW,gAO,gD;vec3 gN,gPh;' + LAMP + NOISE + PHOTO],
      ['map_fragment', `
      {vec4 c=texture2D(map,vMapUv);vec2 p=vP.xz,g;vec2 q=mat2(.8,-.6,.6,.8)*p;gPh=phDir(vP-uPc.xyz);vec4 d=texture2D(uF0,p*uFk.x);vec3 h=texture2D(uF1,p*uFk.x).rgb;float me=uFk.z,la=texture2D(uF0,q*uFk.x*.23+.37).g;
      ${b ? 'vec4 e=texture2D(uF2,p*uFk.y);vec3 f=texture2D(uF3,p*uFk.y).rgb;float k=smoothstep(.62,.88,c.a+(h.b-f.b)*.45+(vn(p*3.)-.5)*.14);la=mix(texture2D(uF2,q*uFk.y*.23+.37).g,la,k);d=mix(e,d,k);h=mix(f,h,k);me=mix(uFk.w,me,k);' : ''}
      vec3 al=d.rgb*d.rgb;gD=clamp(dot(al,vec3(.3,.6,.1))/me,.35,1.8);c.rgb*=2.;al*=c.rgb*c.rgb*mix(1.,clamp(la*la/me,.4,1.8),.4)*(.84+.32*vn(p*.21+3.));diffuseColor.rgb*=al;g=h.rg*2.-1.;gR=clamp(d.a*uGl,.04,1.);gW=0.;
      if(uWet>0.){float q=fbm(p*.17+3.1),w=smoothstep(.56-uPu*.2,.62-uPu*.2,q+(.5-h.b)*.5)*uWet;gW=w;diffuseColor.rgb*=1.-.42*uWet-.12*w;gR=mix(mix(gR,gR*.42,uWet),.035,w);g*=mix(1.,.06,w);
        if(uRain>0.){for(int i=0;i<2;i++){vec2 z=p*(1.6+float(i)*.7)+float(i)*3.7,ic=floor(z);float ph=uT*1.3+h21(ic+float(i)*9.)*7.,tt=fract(ph);vec2 ce=ic+.3+.4*vec2(h21(ic+floor(ph)),h21(ic+floor(ph)+4.))-z;float rr=length(ce);g+=ce/max(rr,.02)*sin((rr-tt*.5)*48.)*smoothstep(.1,0.,abs(rr-tt*.5))*(1.-tt)*.28*uRain*(.3+w);}}}
      gN=vec3(g.x,1.,g.y);gAO=texture2D(uAG,p/60.+.5).r;}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['normal_fragment_maps', '@\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);'], ['aomap_fragment', OCC],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vP);'],
      ['opaque_fragment', `if(uRO>0.&&vR.w>0.){vec2 q=vR.xy/vR.w+gN.xz*.035;float v=max(dot(normal,normalize(vViewPosition)),0.),fr=(.04+.96*pow(1.-v,5.))*smoothstep(.55,.08,gR)*uRO;outgoingLight=mix(outgoingLight,min(texture2D(uRT,q).rgb,vec3(6.)),min(fr*1.4,.85));}
      {float r=max(abs(vP.x),abs(vP.z)),k=smoothstep(uFr.x,uFr.y,r+(vn(vP.xz*.45)-.5)*3.);outgoingLight=mix(outgoingLight,gPh*mix(1.,gD,.75*(1.-smoothstep(uFr.y+2.,uFr.y*2.1,r))),k);}\n@`]]);
  };
  return m;
}

// ---- porumbeii: toată mișcarea se face aici, pe vertex ----
const BIRD_V = `attribute vec3 aO;attribute vec4 aU,iA,iB,iC,iD,iE;
vec2 ro(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void bird(inout vec3 p,inout vec3 n){int t=int(aU.z+.5);
 if(t==2||t==3){float sd=t==2?-1.:1.,k=smoothstep(.05,.5,iB.x);vec3 c=vec3(sd*.13,.74,.1);if(t==3){float a=iE.y*1.3;p.xy=c.xy+ro(p.xy-c.xy,a);n.xy=ro(n.xy,a);}p=mix(p,c-vec3(0.,.1,.1),k);}
 else if(t==9||t==10){float sd=t==9?-1.:1.,k=smoothstep(.04,.6,iB.x),a=iB.y*(.7+.6*aU.w);p.xy=ro(vec2(p.x*sd,p.y),a);p.x*=sd;n.xy=ro(vec2(n.x*sd,n.y),a);n.x*=sd;p=vec3(sd*.13,.74,.1)-vec3(0.,.1,.1)*(1.-k)+p*k;}
 else if(t==4){p=mix(p,aO,iB.z);}
 else if(t==5||t==6||t==8||t>11){bool q6=t==6||t==13;float a=mix(q6?iC.y:iC.x,1.35,iC.z),l=q6?iE.w:iE.z;if(aU.w>.5){vec2 q=vec2(.03,-.07);p.yz=q+ro(p.yz-q,-a*.85);n.yz=ro(n.yz,-a*.85);}vec2 h=vec2(.34,-.07);p.yz=h+ro(p.yz-h,a);n.yz=ro(n.yz,a);p.y=p.y*(1.+iE.x*2.6)+l+iC.z*.13;if(t==8)p*=step(.5,iD.y);return;}
 if(t==7)p.y=1.057+(p.y-1.057)*(1.-iC.w*.92);
 if(t<2||t==7){float s=t==0?aU.w:0.,w=1.-smoothstep(.36,.66,s),h=1.-smoothstep(.1,.36,s);
  float pf=t==0?smoothstep(.2,.36,s)*(1.-smoothstep(.46,.64,s)):0.;p+=n*pf*iA.w*.034;
  vec2 q=vec2(1.,.33);float a=h*iA.y*.3;p.yz=q+ro(p.yz-q,a);n.yz=ro(n.yz,a);
  a=w*iA.y*.7;q=vec2(.7,.17);p.yz=q+ro(p.yz-q,a);n.yz=ro(n.yz,a);
  a=w*iA.x;vec2 c=vec2(0.,.24);p.zx=c.yx+ro(p.zx-c.yx,a);n.zx=ro(n.zx,a);p.z+=w*iA.z;}
 vec2 h=vec2(.4,-.02);p.yz=h+ro(p.yz-h,iB.w);n.yz=ro(n.yz,iB.w);p.xy=vec2(0.,.4)+ro(p.xy-vec2(0.,.4),iD.w);n.xy=ro(n.xy,iD.w);p.y+=iE.x;}`;
// Penajele: scutul aripii, gâtul, dungile, zonele deschise, penele de zbor, burta + [irizație, dungi, pestriț, pete albe]
export const PLUMAGE = [
  { name: 'gri cu dungi', c: ['#9fa3aa', '#4a4e57', '#262427', '#dcdcdb', '#575350', '#7b808a'], k: [1, 1, 0, 0] }, { name: 'argintiu', c: ['#c6c7c7', '#8b8b8e', '#5f5650', '#efeeeb', '#918b85', '#b4b5b6'], k: [0.8, 1, 0, 0] },
  { name: 'negru', c: ['#39373a', '#2a292d', '#1c1b1e', '#605e63', '#2f2c2c', '#454349'], k: [1, 0, 0, 0] }, { name: 'roșcat', c: ['#c4b3ab', '#7a463b', '#8b4433', '#eadfd8', '#b3a59d', '#a98d83'], k: [0.45, 1, 0, 0] },
  { name: 'alb', c: ['#e3e2df', '#e8e7e4', '#d8d6d2', '#f3f2ef', '#dcdad5', '#e6e5e2'], k: [0.12, 0, 0, 0] }, { name: 'pestriț', c: ['#b3b5b8', '#454952', '#2b292b', '#dfdfde', '#524e4b', '#6f747d'], k: [1, 1, 1, 0] },
  { name: 'bălțat', c: ['#8f939b', '#3f434c', '#2a282b', '#efeeec', '#4f4b49', '#6e737c'], k: [0.8, 0.6, 0, 1] }, { name: 'cafeniu', c: ['#a58b77', '#5c4438', '#402c23', '#d3bfac', '#6b5447', '#8c7262'], k: [0.5, 1, 0.5, 0] }];
export const RINGS = [null, { name: 'roșu', c: '#e8303a' }, { name: 'galben', c: '#ffd21f' }, { name: 'albastru', c: '#2f7bff' }, { name: 'verde', c: '#2fc25a' }];
const PU = { uP: { value: PLUMAGE.flatMap(p => p.c.map(c => new T.Color(c))) }, uK: { value: PLUMAGE.map(p => new T.Vector4(...p.k)) }, uR: { value: RINGS.map(r => new T.Color(r?.c || '#000')) } };
export function birdMaterial(depth) {
  const D = m => { m.onBeforeCompile = s => { s.vertexShader = patch(s.vertexShader, [['common', '@\n' + BIRD_V], ['begin_vertex', 'vec3 transformed=position;{vec3 nn=vec3(0.);bird(transformed,nn);}']]); }; return m; };
  if (depth) return D(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7, metalness: 0 }); m.customProgramCacheKey = () => 'bird';
  m.onBeforeCompile = s => {
    use(s, 'uL', 'uLS', 'uWet', 'uAV'); Object.assign(s.uniforms, PU, { uF: { get value() { return pene.a; } }, uG: { get value() { return pene.b; } } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vO,vLa,vW;varying vec3 vU;flat varying vec4 vI;flat varying int vT;uniform sampler2D uL;uniform float uLS;\n' + BIRD_V],
      ['beginnormal_vertex', 'vec3 objectNormal=normal,bp=position;bird(bp,objectNormal);'], ['begin_vertex', 'vec3 transformed=bp;vO=position;vU=aU.xyw;vT=int(aU.z+.5);vI=vec4(iD.xyz,iB.x);vW=(modelMatrix*instanceMatrix*vec4(bp,1.)).xyz;vLa=texture2D(uL,instanceMatrix[3].xz/uLS+.5).rgb*2.*exp(-max(instanceMatrix[3].y-2.,0.)*.2);']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vO,vLa,vW;varying vec3 vU;flat varying vec4 vI;flat varying int vT;uniform vec3 uP[48],uR[5];uniform vec4 uK[8];uniform sampler2D uF,uG;uniform float uWet;float gR,gI,gAO;vec3 gS;vec2 gH;' + NOISE + SKYVIS],
      ['color_fragment', `
      {int pl=int(vI.x+.5);vec3 cS=uP[pl*6],cN=uP[pl*6+1],cD=uP[pl*6+2],cL=uP[pl*6+3],cF=uP[pl*6+4],cB=uP[pl*6+5],c=cS;vec4 K=uK[pl];gR=.82;gI=0.;gH=vec2(0.);gS=vec3(.022);gAO=1.;float sd=vI.z*17.3;
      vec4 X=texture2D(uF,vU.xy);vec3 G=texture2D(uG,vU.xy).rgb;float l=X.b*2.,rg=l-.95;bool pana=vT==0||vT==2||vT==3||vT==4||vT>8;vec3 o=vO;
      if(vT==2||vT==3||vT==4||vT==9||vT==10){if(X.a<.45)discard;}
      float fl=smoothstep(.02,.45,G.r),ba=smoothstep(.5+.12*(vI.z-.5),.86,G.r)*K.y,ck=smoothstep(.3,.75,G.g+rg*.25)*K.z;
      float pied=K.w>0.?smoothstep(.49,.52,vn(vec2(o.z*3.3+sd,o.y*3.1-sd)+abs(o.x)*1.6)+rg*.12):0.;
      if(vT==0){float s=vU.z,x=(vU.x*1024.-2.)/508.,n1=vn(vec2(o.z,o.y)*9.+sd)-.5,q=s+rg*.05+n1*.02;
        float man=smoothstep(.505,.545,q+x*.02)*(1.-smoothstep(.42,.56,x+n1*.1)),be=smoothstep(.56,.76,q),hd=1.-smoothstep(.2,.36,q+.04*n1);
        c=mix(cN,cB,be);c=mix(c,mix(cN,cB,.62),hd);c=mix(c,cS*.96,man);c=mix(c,cD,ck*man*smoothstep(.55,.62,s));c=mix(c,cL,smoothstep(.83,.87,q)*(1.-smoothstep(.3,.5,x))*(K.x>.4?.85:.3));
        c=mix(c,cL,pied*(1.-hd*.3));gI=smoothstep(.2,.32,s)*(1.-smoothstep(.5,.6,q))*K.x*(1.-pied);}
      else if(vT==2||vT==3||vT==9||vT==10){float big=smoothstep(.38,.2,vU.z);
        c=mix(cS,cF,fl);c=mix(c,cD,max(ba,ck));c=mix(c,cL,pied);
        if(vT>8&&!gl_FrontFacing){float u=vU.z,v=(vU.y*1024.-668.)/176.;c=mix(mix(cL,cS,.4),cF,.5*smoothstep(.42,1.,v)*(.35+.65*smoothstep(.3,.7,u)));l=mix(1.,l,.5);X.xy=1.-X.xy;}}
      else if(vT==4){float v=vU.z;c=mix(mix(cB,cS,.2),cL,smoothstep(.62,.7,v)*(1.-ba)*.12);c=mix(c,cD,smoothstep(.3,.8,G.r)*max(K.y,step(K.w,.5)*.55)*(pl==3?0.:1.));c=mix(c,cL,pied);if(!gl_FrontFacing){c=mix(c,cB,.4);X.xy=1.-X.xy;}}
      else if(vT>11){c=mix(cL*.92,cB,smoothstep(.17,.3,vO.y+rg*.04));gAO=.5+.5*smoothstep(.32,.18,vO.y);}
      if(pana){c*=l*(.94+.12*vI.z);gH=(X.xy*2.-1.);if(vT<5)gAO=mix(max(G.b,.08),1.,vT==0?0.:vI.w);}
      else if(vT==8){c=uR[int(vI.y+.5)];gR=.3;gS=vec3(.05);}
      else if(vT==7){float r=vU.x+(vn(o.yz*900.)-.5)*.04;c=mix(vec3(.62,.13,.03),vec3(.3,.028,.012),smoothstep(.42,.86,r));c=mix(vec3(.004),c,smoothstep(.4,.45,r));c*=1.-.9*smoothstep(.8,.94,r);gR=.05;gS=vec3(.05);}
      else if(vT==5||vT==6){c=vColor;vec2 f=vec2(abs(o.x)-.088,o.z+.066);float toe=step(.5,vU.z),h=toe>.5?length(f):o.y,k=h*(toe>.5?105.:84.),w=abs(fract(k+vn(vec2(o.x*50.,o.z*50.)+o.y*9.)*.6)-.5)*2.,br=smoothstep(.55,.98,w),nz=vn(vec2(o.y*70.+o.x*40.,o.z*70.));c=mix(c,vec3(.42,.2,.2),br*.32)*(.7+.5*nz)*(1.-.25*smoothstep(.06,.0,o.y));gR=.5;gS=vec3(.035);
        float dh=-br*.0011;gH=vec2(-dh,1.);}
      else{c=vColor*(.86+.28*vn(o.zy*140.));gR=.4;gS=vec3(.045);}
      diffuseColor.rgb=c;gAO*=aoAt(vW+vec3(0.,.12,0.));if(uWet>0.&&vT!=7){diffuseColor.rgb*=1.-.22*uWet;gR*=1.-.4*uWet;}}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'],
      ['normal_fragment_maps', `@
      if(vT!=1&&vT!=7&&vT!=8){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
        if(gH.y==1.){float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(gH.x)*r1+dFdy(gH.x)*r2);normal=normalize(abs(dt)*normal-g);}
        else{vec2 a=dFdx(vU.xy),b=dFdy(vU.xy);vec3 tt=r1*a.x+r2*b.x,bb=r1*a.y+r2*b.y;normal=normalize(normal-tt/max(length(tt),1e-9)*gH.x*1.1-bb/max(length(bb),1e-9)*gH.y*1.1);}}
      if(gI>0.){float v=max(dot(normal,normalize(vViewPosition)),0.),q=(1.-v)*1.15+(vU.z-.3)*3.2+.3*(vn(vO.zy*16.)-.5);vec3 ir=mix(vec3(.05,.36,.2),vec3(.3,.08,.34),smoothstep(.25,.85,q));ir=mix(ir,vec3(.1,.1,.14),smoothstep(.95,1.5,q));gI*=.45+.75*vn(vO.zy*vec2(9.,11.)+vI.z*9.);diffuseColor.rgb=mix(diffuseColor.rgb,ir*.3,gI*.3);gS=mix(gS,mix(ir,vec3(.12),.22)*.42,gI);}`],
      ['lights_physical_fragment', '@\nmaterial.specularColor=gS;if(gI>0.)material.roughness=mix(material.roughness,.52,min(gI,1.));'], ['aomap_fragment', OCC],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*vLa*.9;']]);
  };
  return m;
}

// Porumbelul de bronz de pe soclu: aceleași pene ca ale stolului, turnate în metal; verde = cât l-au înverzit ploile
export function bronzeMaterial(verde = 0.5) {
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.4, metalness: 1 }); m.customProgramCacheKey = () => 'bronz';
  m.onBeforeCompile = s => {
    use(s, 'uWet', 'uAV'); Object.assign(s.uniforms, { uF: { get value() { return pene.a; } }, uG: { get value() { return pene.b; } }, uV: { value: verde } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute vec4 aU;varying vec3 vO,vW,vU;flat varying int vT;'], ['begin_vertex', 'vec3 transformed=position;vO=position;vU=aU.xyw;vT=int(aU.z+.5);vW=(modelMatrix*vec4(position,1.)).xyz;']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vO,vW,vU;flat varying int vT;uniform sampler2D uF,uG;uniform float uV,uWet;float gR,gM,gAO;vec2 gH;' + NOISE + SKYVIS],
      ['color_fragment', `{vec4 X=texture2D(uF,vU.xy);float ao=texture2D(uG,vU.xy).b;bool pana=vT==0||vT==2||vT==3||vT==4;if(pana&&vT>0&&X.a<.45)discard;gH=pana?X.xy*2.-1.:vec2(0.);float l=pana?X.b*2.:1.,cav=pana?smoothstep(.72,1.12,l)*(vT==0?1.:mix(.25,1.,ao)):.8;
        vec3 o=vO,n=normalize(cross(dFdx(vW),dFdy(vW)));float n1=vn(o.zy*7.)*.6+vn(o.xz*17.+o.y*5.)*.4,dr=vn(vec2(o.z*15.+o.x*9.,o.y*1.7)),v=smoothstep(.36,.78,n1*.55+dr*.5+(1.-cav)*.42+uV-.5)*min(1.,uV*1.9),b=smoothstep(.55,1.,cav)*(.6+.4*n1);
        if(vT==7)v*=.4;vec3 c=mix(vec3(.105,.066,.036),vec3(.40,.255,.125),b*.72);c=mix(c,mix(vec3(.10,.19,.155),vec3(.25,.41,.345),n1*.6+dr*.4),v);gM=1.-v*.96;gR=mix(mix(.52,.3,b),.86,v);if(uWet>0.){c*=1.-.25*uWet;gR*=1.-.5*uWet;}
        gAO=(pana&&vT>0?max(ao,.2):1.)*(.55+.45*smoothstep(.1,.42,o.y))*aoAt(vW+vec3(0.,.12,0.));diffuseColor.rgb=c;}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['metalnessmap_fragment', 'float metalnessFactor=gM;'],
      ['normal_fragment_maps', '@\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);vec2 a=dFdx(vU.xy),b=dFdy(vU.xy);vec3 tt=r1*a.x+r2*b.x,bb=r1*a.y+r2*b.y;normal=normalize(normal-tt/max(length(tt),1e-9)*gH.x*1.25-bb/max(length(bb),1e-9)*gH.y*1.25);}'], ['aomap_fragment', OCC]]);
  };
  return m;
}

// ---- oameni ----
const MAN_V = `attribute float aB;attribute vec2 aWt,aN,aM;uniform highp sampler2D uJ;uniform float uRow;uniform vec3 uLo,uSz;
mat4 os(float b){int c=int(b+.5)*3,r=int(uRow+.5);vec4 x=texelFetch(uJ,ivec2(c,r),0),y=texelFetch(uJ,ivec2(c+1,r),0),z=texelFetch(uJ,ivec2(c+2,r),0);return mat4(x.x,y.x,z.x,0.,x.y,y.y,z.y,0.,x.z,y.z,z.z,0.,x.w,y.w,z.w,1.);}
mat4 oase(){float a=mod(aB,32.),b=mod(floor(aB/32.),32.),c=floor(aB/1024.);return os(a)*aWt.x+os(b)*aWt.y+os(c)*max(0.,1.-aWt.x-aWt.y);}
vec3 dez(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}\n`;
export function peopleDepth(u) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }); m.customProgramCacheKey = () => 'omD'; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['common', '@\n' + MAN_V], ['begin_vertex', 'vec3 transformed=(oase()*vec4(position*uSz+uLo,1.)).xyz;']]); }; return m; }
// lumina care trece printr-o foaie subțire (frunză, pană): gT = ce culoare lasă să treacă
export const LUMINA = `
void RE_Frunza(const in IncidentLight l,const in vec3 P,const in vec3 N,const in vec3 V,const in vec3 K,const in PhysicalMaterial m,inout ReflectedLight r){RE_Direct_Physical(l,P,N,V,K,m,r);float nl=dot(N,l.direction),b=.5-.5*nl;r.directDiffuse+=l.color*RECIPROCAL_PI*(gT*b*(.42+1.5*pow(saturate(dot(-V,l.direction)),5.))+m.diffuseColor*saturate(.22-abs(nl-.02)*.5));}
#undef RE_Direct
#define RE_Direct RE_Frunza
`;
export function peopleMaterial(u, fur = 0) { // fur: 1 = pielea de sub blană, 2 = straturile de fire (aL = cât de sus e stratul), 3 = pene
  const m = new T.MeshStandardMaterial({ side: fur === 3 ? T.FrontSide : T.DoubleSide, roughness: 0.8, metalness: 0, alphaToCoverage: fur > 1 }); m.customProgramCacheKey = () => 'om' + fur; m.defines.BLANA = fur;
  m.onBeforeCompile = s => {
    use(s, 'uL', 'uLS', 'uWet', 'uSnow', 'uAV', 'uA', 'uB', 'uS'); Object.assign(s.uniforms, u);
    s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vW;varying vec2 vU;varying float vAO;flat varying int vK;' + MAN_V + (fur % 3 ? 'uniform sampler2D uC;' : '') + (fur === 2 ? 'attribute float aL;attribute vec2 aF;varying float vL;' : '')], ['beginnormal_vertex', 'mat4 om=oase();vec3 objectNormal=mat3(om)*dez(aN);'],
      ['begin_vertex', `vec3 op=position*uSz+uLo;${fur % 3 ? 'float fh=.105*max(textureLod(uC,uv,2.).a-.32,0.)*step(aM.y,5.5);op+=' + (fur === 2 ? '(dez(aN)*(aL*.75-.45)+dez(aF)*aL*aL*1.15)*fh;vL=aL;' : 'dez(aN)*-.45*fh;') : ''}vec3 transformed=(om*vec4(op,1.)).xyz;vW=transformed;vU=uv;vAO=aM.x/255.;vK=int(aM.y+.5);`]]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;varying vec2 vU;varying float vAO;flat varying int vK;uniform sampler2D uC,uN;uniform mediump sampler2DArray uA,uB;uniform float uWet,uSnow,uK;float gR,gAO,gF;vec2 gH;' + (fur === 2 ? 'varying float vL;' : '') + (fur === 3 ? 'vec3 gT;' : '') + LAMP + NOISE + SKYVIS],
      ['color_fragment', `{vec4 t=texture2D(uC,vU);if(vK==3){float a=t.a;if(a<.42)discard;}vec3 c=t.rgb*t.rgb*(.32+.68*t.rgb)*1.02;gH=texture2D(uN,vU).rg*2.-1.;gF=0.;gAO=mix(.3,1.,vAO)*vAO+.06;
        if(vK==1){vec3 q=vec3(vU*uK/.55,14.);vec4 w=texture(uA,q);gH+=(texture(uB,q).rg*2.-1.)*.55;c*=.55+.9*w.g*w.g;gR=.86;gF=.55;}
        else if(vK==0){gR=.5;}else if(vK==2){gR=clamp(.62-.3*dot(c,vec3(.6)),.3,.62);}else if(vK==3){gR=.52;gF=.15;}
        else if(vK==5){float a=t.a;gR=a<.13?.07:a<.33?.38:.82;gF=a<.33?0.:.3;gAO=mix(.42,1.,vAO);if(a<.13)c=min(c*vec3(2.3,2.2,1.25),vec3(.75));
          #if BLANA==1
          if(a>.33)c*=mix(1.,.74,smoothstep(.35,.8,a));
          #elif BLANA==2
          if(a<.33)discard;vec2 g=vU*310.,k=floor(g);vec3 r=fract(sin(vec3(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(419.2,371.9))))*43758.5);float h=.35+.65*r.x,d=length(g-k-.5-(r.yz-.5)*.45),w=.62*(1.-vL/h),f=max(fwidth(g.x),fwidth(g.y));
          float cv=mix(smoothstep(w+.08+f*.5,w-.08-f*.5,d),.8*pow(1.-vL,1.6),smoothstep(.55,1.3,f));if(cv<.06)discard;diffuseColor.a=cv;c*=(.76+.42*vL)*(.84+.32*r.y);
          #endif
        }else if(vK==6){c=vec3(.62,.6,.57);gR=.45;gH=vec2(0.);}
        #if BLANA==3
        else if(vK>6){float a=clamp((t.a-.5)/max(fwidth(t.a),.01)+.5,0.,1.);if(vK==8)a=1.;if(a<.02)discard;diffuseColor.a=a;gR=.6;gF=.25;gAO=vAO;gT=vK==7?c*vec3(1.12,1.02,.86)*1.1*smoothstep(.67,.97,vAO):vec3(0.);}
        #endif
        else{gR=.06;}
        diffuseColor.rgb=c;gAO*=aoAt(vW+vec3(0.,.15,0.));if(uWet>0.){diffuseColor.rgb*=1.-.3*uWet;gR*=1.-.4*uWet;}}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'],
      ['normal_fragment_maps', `@
      if(vK!=4){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);vec2 a=dFdx(vU),b=dFdy(vU);vec3 tt=r1*a.x+r2*b.x,bb=r1*a.y+r2*b.y;normal=normalize(normal-tt/max(length(tt),1e-9)*gH.x-bb/max(length(bb),1e-9)*gH.y);}`],
      ['lights_physical_fragment', '@\nif(vK==3||vK==5&&gR>.6)material.specularColor=vec3(.013);if(vK==0)material.specularColor=vec3(.028);'], ['aomap_fragment', OCC],
      ['emissivemap_fragment', 'float fz=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*(lampAt(vW)*.9+gF*fz*gAO*.35);']]);
    if (fur > 1) s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=diffuseColor.a;');
    if (fur === 3) s.fragmentShader = rep(s.fragmentShader, '#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + LUMINA);
  };
  return m;
}

// ---- apă și vreme ----
export function water(geo, color, o = {}) { // o: {k: mărimea valurilor, ring: raza cercurilor din fântână}
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.08, metalness: 0.1, transparent: !o.solid, opacity: o.solid ? 1 : 0.92 });
  mat.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS'); s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vW;'], ['begin_vertex', '@\nvW=(modelMatrix*vec4(transformed,1.)).xyz;']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;uniform float uT;' + LAMP + NOISE], ['normal_fragment_maps', `{vec2 p=vW.xz*${(o.k || 3).toFixed(2)};float t=uT*${(o.sp || 1.2).toFixed(2)};float a=vn(p+t)+.5*vn(p*2.3-t*1.1),b=vn(p*1.7-t*1.3)+.5*vn(p*2.9+t*.8);vec2 w=vec2(a-.75,b-.75)*${(o.amp || 0.3).toFixed(2)};${o.ring ? 'float r=length(vW.xz);w+=vW.xz/max(r,.1)*sin(r*9.-uT*7.)*exp(-abs(r-1.7)*1.1)*.2;' : ''}normal=normalize(normal+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz);diffuseColor.rgb*=.8+.5*smoothstep(.9,1.9,a*b*2.);}`], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW)*.6;']]);
  };
  const m = new T.Mesh(geo, mat); m.receiveShadow = true; return m;
}
export function shafts(list, color, h = 17) { // raze de lumină prin ferestre
  const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color(color) }, uT: clock }, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);f=smoothstep(2.,9.,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 u;varying float f;uniform vec3 c;uniform float uT;${NOISE}void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x)*smoothstep(0.,.3,u.y)*smoothstep(1.,.8,u.y);gl_FragColor=vec4(c*e*f*(.65+.35*vn(vec2(u.x*7.,uT*.25))),1.);}` });
  const g = new T.Group(); for (const [x, z, w] of list) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, 6.4, z); m.rotation.set(0, 0.5, 0.55); g.add(m); } return g;
}
// Șuvițe de apă în cădere liberă: panglici întoarse spre cameră, tot mai rupte spre capăt. L = [[x, y, z, vx, vy, vz, secunde, lățime]…]
export function streams(L, o = {}) {
  const S = 12, g = new T.InstancedBufferGeometry(), P = [], I = [], A = new Float32Array(L.length * 4), B = new Float32Array(L.length * 4); for (let i = 0; i <= S; i++) P.push(-1, i / S, 0, 1, i / S, 0); for (let i = 0; i < S; i++) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); L.forEach(([x, y, z, a, b, c, t, w], i) => { A.set([x, y, z, t], i * 4); B.set([a, b, c, w], i * 4); }); g.setAttribute('aO', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('aV', new T.InstancedBufferAttribute(B, 4)); g.instanceCount = L.length;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: clock, c: { value: new T.Color(...(o.c || [0.72, 0.8, 0.88])) } }, vertexShader: `attribute vec4 aO,aV;uniform float uT;varying vec3 q;varying float s;const float G=16.;void main(){float t=position.y*aO.w;vec3 p=aO.xyz+aV.xyz*t-vec3(0.,G*.5*t*t,0.),d=aV.xyz-vec3(0.,G*t,0.);s=fract(sin(dot(aO.xz,vec2(12.9,78.2)))*437.5);p.xz+=vec2(sin(uT*3.+s*40.+t*9.),cos(uT*2.6+s*30.+t*8.))*.03*position.y;vec3 r=normalize(cross(d,p-cameraPosition));p+=r*position.x*aV.w*(.75+.9*position.y);q=vec3(position.x,t,position.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 q;varying float s;uniform vec3 c;uniform float uT;${NOISE}void main(){float v=(q.y-uT)*11.+s*50.,n=vn(vec2(q.x*1.3+s*9.,v)),k=vn(vec2(q.x*3.+s*5.,v*2.7)),a=(1.-q.x*q.x)*smoothstep(.12+q.z*.42,.4+q.z*.5,n*.7+k*.45)*smoothstep(0.,.05,q.z);gl_FragColor=vec4(c*(.42+1.1*k*k),a*.55);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const w = new T.Mesh(g, m); w.frustumCulled = false; w.renderOrder = 3; return w;
}
// Fum sau abur: rotocoale moi care cresc, se destramă și se întorc mereu spre cameră. S = [[x, z, y, mărime]…]
export function smoke(S, color, o = {}) {
  const n = o.n || 9, N = S.length * n, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), A = new Float32Array(N * 4), B = new Float32Array(N * 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  for (let i = 0; i < N; i++) { const [x, z, y, k] = S[i % S.length]; A.set([x, y, z, k], i * 4); B.set([Math.floor(i / S.length) / n, (i * 0.618) % 1], i * 2); } g.setAttribute('aS', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('aP', new T.InstancedBufferAttribute(B, 2)); g.instanceCount = N;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, c: { value: new T.Color(color) }, op: { value: o.op ?? 0.3 } },
    vertexShader: `attribute vec4 aS;attribute vec2 aP;uniform float uT;varying vec2 u;varying vec3 q;void main(){float f=fract(uT*${(o.v || 0.16).toFixed(3)}+aP.x+aP.y*.07),k=aS.w,s=(.35+f*1.9)*k,a=aP.y*6.28+uT*(aP.y-.5)*.7;vec3 p=aS.xyz+vec3(sin(aP.y*40.+f*3.)*.2+f*f*${(o.wind ?? 0.9).toFixed(2)},f*${(o.up || 2.6).toFixed(2)},cos(aP.y*30.+f*2.)*.2)*k;u=position.xy*2.;q=vec3(f,aP.y,k);vec4 e=viewMatrix*vec4(p,1.);e.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `varying vec2 u;varying vec3 q;uniform vec3 c;uniform float op,uT;${NOISE}void main(){float n=fbm(u*1.5+q.y*37.+vec2(0.,-uT*.2)),d=length(u)+(n-.47)*1.3,a=smoothstep(.95,.1,d)*smoothstep(0.,.14,q.x)*pow(1.-q.x,1.4)*op;if(a<.004)discard;gl_FragColor=vec4(c*(.72+.5*n+.12*u.y),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const w = new T.Mesh(g, m); w.frustumCulled = false; w.renderOrder = 4; return w;
}
// Foc: limbi de flacără desenate din zgomot, plus scântei. L = [[x, y, z, lățime, înălțime]…]
export function fire(L) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), N = L.length, A = new Float32Array(N * 3), B = new Float32Array(N * 3); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); L.forEach(([x, y, z, w, h], i) => { A.set([x, y, z], i * 3); B.set([w, h, i * 7.3], i * 3); });
  g.setAttribute('aS', new T.InstancedBufferAttribute(A, 3)); g.setAttribute('aP', new T.InstancedBufferAttribute(B, 3)); g.instanceCount = N;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uT: clock }, vertexShader: 'attribute vec3 aS,aP;varying vec2 u;varying float s;void main(){u=uv;s=aP.z;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));gl_Position=projectionMatrix*viewMatrix*vec4(aS+r*position.x*aP.x+vec3(0.,position.y*aP.y,0.),1.);}',
    fragmentShader: `varying vec2 u;varying float s;uniform float uT;${NOISE}void main(){float t=uT*1.5+s;vec2 p=vec2(u.x*2.-1.,u.y);float n=fbm(vec2(p.x*1.7+s,p.y*1.6-t*1.3)),k=fbm(vec2(p.x*4.+s*3.,p.y*3.2-t*2.4));p.x+=(n-.47)*1.5*p.y+(k-.47)*.3*p.y;
    float w=.8*pow(max(1.-p.y,0.),.72)*smoothstep(-.06,.12,p.y),e=1.-abs(p.x)/max(w,.02),f=smoothstep(0.,.75,e)*smoothstep(1.02,.3,p.y+(k-.4)*1.25);vec3 c=mix(vec3(1.,.13,.012),vec3(1.,.42,.06),smoothstep(.08,.5,f));c=mix(c,vec3(1.,.78,.36),smoothstep(.45,.95,f));
    vec2 z=vec2(u.x*9.+sin(uT*2.+u.y*7.)*.5,u.y*7.-uT*2.6+s),ic=floor(z);float sp=step(.955,h21(ic+s))*smoothstep(.16,.02,length(fract(z)-.5))*(1.-u.y);gl_FragColor=vec4(c*f*f*3.2+vec3(1.,.45,.12)*sp*2.5,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; return o;
}
// Ninsoare, ploaie sau praf în lumină, într-o cutie care merge odată cu camera.
export function weather(kind, n) {
  const rain = kind === 'ploaie', praf = kind === 'praf', g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('aS', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, c: { value: new T.Color(rain ? '#b9cbe0' : praf ? '#ffe6c0' : '#ffffff') } },
    vertexShader: `attribute vec4 aS;uniform float uT;varying vec2 u;varying float a;void main(){u=uv;const vec3 B=vec3(26.,15.,26.);float v=${rain ? '17.+aS.w*5.' : praf ? '.05+aS.w*.07' : '1.1+aS.w*.9'};vec3 p=aS.xyz*B;p.y-=uT*v;${rain ? 'p.x+=uT*1.6;' : 'p.x+=sin(uT*.7+aS.w*40.)*.8+uT*.35;p.z+=cos(uT*.6+aS.x*30.)*.7;'}vec3 o=cameraPosition-B*.5;o.y=max(cameraPosition.y-6.,0.);p=o+mod(p-o,B);vec4 e=viewMatrix*vec4(p,1.);a=smoothstep(.6,2.2,-e.z)*smoothstep(13.,9.,-e.z)*step(.02,p.y);${rain ? 'e.xy+=vec2(position.x*.013+position.y*-.05,position.y*(.5+aS.w*.35));' : `e.xy+=position.xy*${praf ? '(.009+aS.w*.014)' : '(.035+aS.w*.05)'};`}gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform vec3 c;varying vec2 u;varying float a;void main(){${rain ? 'float k=(1.-abs(u.x-.5)*2.)*smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y)*.3;' : `float k=smoothstep(.5,.12,length(u-.5))*${praf ? '.4' : '.9'};`}gl_FragColor=vec4(c,k*a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.userData.n = n; return o;
}

// ---- post-procesare: umbre în colțuri, raze, strălucire, culoare ----
const FS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.ok = !!(r.getContext().getExtension('EXT_color_buffer_float') || r.getContext().getExtension('EXT_color_buffer_half_float')); if (!this.ok) return;
    const o = { type: T.HalfFloatType }, S = d => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false, ...d }), dt = new T.DepthTexture(4, 4, T.UnsignedIntType); this.rt = new T.WebGLRenderTarget(4, 4, { ...o, samples: 4, depthTexture: dt }); this.a = S(); this.b = S(); this.ao = S({ type: T.UnsignedByteType }); this.ao2 = S({ type: T.UnsignedByteType }); this.ry = S(); this.ry2 = S(); this.white = px(255, 255, 255);
    const M = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: 'varying vec2 u;' + f, depthTest: false, depthWrite: false, toneMapped: false }), t = { value: this.rt.texture }, d = { value: dt }, V2 = () => ({ value: new T.Vector2() });
    this.br = M({ t, p: V2() }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(2.6));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}');
    this.bl = M({ t: { value: null }, d: V2() }, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.19;c+=(texture2D(t,u+d*1.4).rgb+texture2D(t,u-d*1.4).rgb)*.17;c+=(texture2D(t,u+d*3.3).rgb+texture2D(t,u-d*3.3).rgb)*.12;c+=(texture2D(t,u+d*5.6).rgb+texture2D(t,u-d*5.6).rgb)*.075;c+=(texture2D(t,u+d*8.5).rgb+texture2D(t,u-d*8.5).rgb)*.04;gl_FragColor=vec4(c,1.);}');
    // umbrirea colțurilor: 9 probe în spirală pe adâncime
    this.am = M({ d, k: { value: new T.Vector4() }, p: V2() }, `uniform sampler2D d;uniform vec4 k;uniform vec2 p;float lz(vec2 q){float z=texture2D(d,q).r*2.-1.;return k.z/(k.w-z);}
      vec3 vp(vec2 q){float z=lz(q);return vec3((q*2.-1.)*k.xy*z,z);}
      void main(){vec3 o=vp(u);if(o.z>55.){gl_FragColor=vec4(1.);return;}vec3 r=vp(u+vec2(p.x,0.))-o,l=o-vp(u-vec2(p.x,0.)),t=vp(u+vec2(0.,p.y))-o,b=o-vp(u-vec2(0.,p.y));vec3 n=normalize(cross(abs(t.z)<abs(b.z)?t:b,abs(r.z)<abs(l.z)?r:l));
      float ig=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.283,s=0.,R=.75/o.z;vec2 asp=vec2(1./k.x,1./k.y);
      for(int i=0;i<9;i++){float f=(float(i)+.5)/9.,a=ig+f*14.1;vec2 q=u+vec2(cos(a),sin(a))*f*R*asp*.5;vec3 v=vp(q)-o;float e=dot(v,v);s+=max(0.,dot(v,n)/sqrt(e+.0004)-.12-.004*o.z)*smoothstep(1.4,.2,e);}
      gl_FragColor=vec4(vec3(mix(clamp(1.-s*.27,0.,1.),1.,smoothstep(30.,55.,o.z))),1.);}`);
    this.ab = M({ t: { value: null }, d, p: V2(), k: this.am.uniforms.k }, 'uniform sampler2D t,d;uniform vec2 p;uniform vec4 k;float lz(vec2 q){return k.z/(k.w-(texture2D(d,q).r*2.-1.));}void main(){float z=lz(u),s=0.,w=0.;for(int i=-2;i<3;i++){vec2 q=u+p*float(i);float e=exp(-abs(lz(q)-z)*9./(1.+z*.12));s+=texture2D(t,q).r*e;w+=e;}gl_FragColor=vec4(vec3(s/w),1.);}');
    // raze de soare: cerul din jurul soarelui, întins de la el spre exterior
    this.rm = M({ t, d, s: V2(), as: { value: 1 } }, 'uniform sampler2D t,d;uniform vec2 s;uniform float as;void main(){float z=texture2D(d,u).r;vec2 q=u-s;q.x*=as;vec3 c=min(texture2D(t,u).rgb,vec3(3.))*step(.99999,z)*smoothstep(.75,.0,length(q));gl_FragColor=vec4(c,1.);}');
    this.rb = M({ t: { value: null }, s: V2(), l: { value: 0.2 } }, 'uniform sampler2D t;uniform vec2 s;uniform float l;void main(){vec2 d=(s-u)*l/10.;vec3 c=vec3(0.);float w=0.;for(int i=0;i<10;i++){float k=1.-float(i)*.055;c+=texture2D(t,clamp(u+d*float(i),0.,1.)).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}');
    this.co = M({ t, g: { value: this.a.texture }, a: { value: this.white }, r: { value: BLACK }, e: { value: 1 }, rk: { value: 0 }, ti: { value: new T.Vector3(1, 1, 1) }, sa: { value: 1.1 }, vg: { value: 0.42 }, bk: { value: 0.55 } }, `uniform sampler2D t,g,a,r;uniform float e,rk,sa,vg,bk;uniform vec3 ti;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 aces(vec3 c){mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777);mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);return clamp(B*rrt(A*(c*e/.6)),0.,1.);}
      void main(){float o=texture2D(a,u).r;vec3 c=texture2D(t,u).rgb*mix(vec3(.16,.1,.12),vec3(1.),o)+texture2D(g,u).rgb*bk+texture2D(r,u).rgb*rk;c=aces(c*ti);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sa);vec2 q=u-.5;c*=1.-dot(q,q)*vg;c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.,1.);}`);
    this.q = new T.Mesh(new T.PlaneGeometry(2, 2), this.co); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); this.c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.rich = true; this.sun = new T.Vector3(0, 1, 0); this.rays = 0;
  }
  size(w, h) { if (!this.ok) return; w = Math.max(8, Math.floor(w)); h = Math.max(8, Math.floor(h)); if (this.rt.width === w && this.rt.height === h) return; this.rt.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2), c = Math.max(2, w >> 1), d = Math.max(2, h >> 1); for (const k of [this.a, this.b, this.ry, this.ry2]) k.setSize(a, b); this.ao.setSize(c, d); this.ao2.setSize(c, d); this.br.uniforms.p.value.set(1 / w, 1 / h); this.am.uniforms.p.value.set(1 / c, 1 / d); this.w = a; this.h = b; this.w2 = c; this.h2 = d; }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.s, this.c); }
  render(scene, cam) {
    const r = this.r, sh = r.shadowMap.autoUpdate, C = this.co.uniforms; r.setRenderTarget(this.rt); r.render(scene, cam); r.shadowMap.autoUpdate = false;
    if (this.rich) { const P = cam.projectionMatrix.elements; this.am.uniforms.k.value.set(1 / P[0], 1 / P[5], P[14] * -1, -P[10]); this.pass(this.am, this.ao); const b = this.ab.uniforms; b.t.value = this.ao.texture; b.p.value.set(1 / this.w2, 0); this.pass(this.ab, this.ao2); b.t.value = this.ao2.texture; b.p.value.set(0, 1 / this.h2); this.pass(this.ab, this.ao); C.a.value = this.ao.texture; } else C.a.value = this.white;
    const s = this.sv ||= new T.Vector3(); s.copy(this.sun).transformDirection(cam.matrixWorldInverse); const k = this.rich && this.rays > 0 ? Math.max(0, Math.min(1, (-s.z - 0.15) * 2.2)) * this.rays : 0;
    if (k > 0) { s.copy(this.sun).multiplyScalar(200).add(cam.position).project(cam); const x = s.x * 0.5 + 0.5, y = s.y * 0.5 + 0.5; this.rm.uniforms.s.value.set(x, y); this.rm.uniforms.as.value = cam.aspect; this.pass(this.rm, this.ry); const b = this.rb.uniforms; b.s.value.set(x, y); b.t.value = this.ry.texture; b.l.value = 0.16; this.pass(this.rb, this.ry2); b.t.value = this.ry2.texture; b.l.value = 0.75; this.pass(this.rb, this.ry); C.r.value = this.ry.texture; C.rk.value = k; } else { C.r.value = BLACK; C.rk.value = 0; }
    this.pass(this.br, this.a); const u = this.bl.uniforms; for (const k of [1, 2]) { u.t.value = this.a.texture; u.d.value.set(k / this.w, 0); this.pass(this.bl, this.b); u.t.value = this.b.texture; u.d.value.set(0, k / this.h); this.pass(this.bl, this.a); }
    C.e.value = r.toneMappingExposure; this.pass(this.co, null); r.shadowMap.autoUpdate = sh;
  }
}
// Oglinda podelei: scena văzută de sub podea, la o treime din rezoluție.
export class Mirror3 {
  constructor() { this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.cam = new T.PerspectiveCamera(); this.v = new T.Vector3(); this.f = new T.Vector3(); }
  size(w, h) { this.rt.setSize(Math.max(4, w / 3 | 0), Math.max(4, h / 3 | 0)); }
  render(R, scene, cam, hide) {
    const c = this.cam, f = this.f; c.fov = cam.fov; c.aspect = cam.aspect; c.near = cam.near; c.far = 90; c.view = cam.view ? { ...cam.view } : null; if (c.view) c.view.offsetY = -c.view.offsetY; c.updateProjectionMatrix(); cam.getWorldDirection(f); c.position.set(cam.position.x, -cam.position.y, cam.position.z); c.up.set(0, 1, 0); c.lookAt(c.position.x + f.x, c.position.y - f.y, c.position.z + f.z); c.updateMatrixWorld();
    U.uRM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const sh = R.shadowMap.autoUpdate, on = U.uRO.value, vis = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); U.uRO.value = 0; U.uRT.value = BLACK; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.render(scene, c); R.setRenderTarget(null); R.shadowMap.autoUpdate = sh; hide.forEach((o, i) => { o.visible = vis[i]; }); U.uRT.value = this.rt.texture; U.uRO.value = on;
  }
}
