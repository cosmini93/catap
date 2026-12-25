// Aspectul: materiale cu relief, cer, frunziș, iarbă, apă, vreme și post-procesare.
import * as T from '../vendor/three.module.min.js';
import { layers, floor, plume, SCALES } from './textures.js';

const px = (r, g, b) => { const t = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
export const BLACK = px(0, 0, 0), clock = { value: 0 };
// Valori comune tuturor materialelor; se schimbă o singură dată, la încărcarea hărții.
export const U = { uT: clock, uL: { value: BLACK }, uLS: { value: 60 }, uWet: { value: 0 }, uSnow: { value: 0 }, uGlow: { value: 0.6 }, uRT: { value: BLACK }, uRM: { value: new T.Matrix4() }, uRO: { value: 0 }, uRain: { value: 0 }, uA: { value: null }, uS: { value: SCALES.map(s => new T.Vector2(...s)) } };
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const LAMP = 'uniform sampler2D uL;uniform float uLS;vec3 lampAt(vec3 p){return texture2D(uL,p.xz/uLS+.5).rgb*2.*exp(-max(p.y-2.,0.)*.2);}\n';
export const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('shader: ' + a); return s.replace(a, b); };
const patch = (src, list) => list.reduce((s, [a, b]) => rep(s, `#include <${a}>`, b === null ? '' : b.replace('@', `#include <${a}>`)), src);
const use = (s, ...n) => { for (const k of n) s.uniforms[k] = U[k]; };

// ---- lumea statică: textura se alege după atributul „mat” (vezi textures.js); +0.25 întoarce fibra ----
export function worldMaterial(o = {}) { // o.prop = obiecte mici, instanțiate sau mișcate, fără relief
  U.uA.value ||= layers(); const m = new T.MeshStandardMaterial({ vertexColors: true, side: o.prop ? T.FrontSide : T.DoubleSide, roughness: 0.85, metalness: 0 }), K = o.prop ? o.k || 3 : 1;
  m.customProgramCacheKey = () => 'world' + (o.prop ? 'p' + K : '');
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uA', 'uS', 'uL', 'uLS', 'uWet', 'uSnow', 'uGlow');
    s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute float mat;varying float vM;varying vec3 vP,vWN,vW;uniform float uT;'],
      ['begin_vertex', `@\nvM=mat;vP=transformed;vWN=normal;${o.prop ? '' : 'if(mat>6.9&&mat<7.2){float k=clamp((4.75-position.y)/3.5,0.,1.);transformed.z+=sin(uT*1.7+position.x*1.3+position.y*.8)*.16*k;}'}
      {vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vW=(modelMatrix*w).xyz;}`]]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying float vM;varying vec3 vP,vWN,vW;uniform mediump sampler2DArray uA;uniform vec2 uS[15];uniform float uWet,uSnow,uGlow;float gR,gMe,gE;vec3 gN;' + LAMP + NOISE],
      ['color_fragment', `@
      {vec3 gn=normalize(vWN);${o.prop ? '' : 'if(!gl_FrontFacing)gn=-gn;'}vec3 n=abs(gn);int t=int(vM+.5);bool sw=vM-float(t)>.1;
      vec3 dx=dFdx(vP),dy=dFdy(vP);vec2 u,ux,uy;int ax;
      if(n.y>=max(n.x,n.z)){u=vP.xz;ux=dx.xz;uy=dy.xz;ax=1;}else if(n.x>n.z){u=vP.zy;ux=dx.zy;uy=dy.zy;ax=0;}else{u=vP.xy;ux=dx.xy;uy=dy.xy;ax=2;}
      if(sw){u=u.yx;ux=ux.yx;uy=uy.yx;}
      vec2 sc=uS[t]*${K.toFixed(1)};vec4 tx=textureGrad(uA,vec3(u*sc,float(t)),ux*sc,uy*sc);vec2 g=tx.rg*2.-1.;if(sw)g=g.yx;
      gN=gn+(ax==1?vec3(g.x,0.,g.y):ax==0?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.))*1.15;
      diffuseColor.rgb*=tx.b*2.;gR=tx.a;gMe=t==13?.8:t==4||t==9?.18:t==12?.25:0.;gE=t==6?uGlow:0.;
      ${o.prop ? '' : `if(n.y<.6&&t!=6)diffuseColor.rgb*=mix(.6,1.,smoothstep(-.05,1.2,abs(vP.y)));
      if(uSnow>0.&&t!=6){float k=(t==5?smoothstep(.52,1.05,gn.y+(vn(vP.xz*2.6+vP.y*1.7)-.5)*.7)*.85:smoothstep(.35,.75,gn.y+(vn(vP.xz*2.3+vP.y)-.5)*.5))*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,1.),k);gR=mix(gR,.75,k);gMe*=1.-k;gN=mix(gN,gn,k*.7);}
      if(uWet>0.&&t!=6){float k=uWet*(.45+.55*smoothstep(-.1,.7,gn.y));diffuseColor.rgb*=1.-.34*k;gR=mix(gR,gR*.3,k);}`}}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['metalnessmap_fragment', 'float metalnessFactor=gMe;'],
      ['normal_fragment_maps', o.prop ? '@' : '@\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);'],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*(gE+lampAt(vW));']]);
  };
  return m;
}

// firme și panouri: o imagine luminată și de felinare
export function signMaterial(o) {
  const m = new T.MeshStandardMaterial(o); m.customProgramCacheKey = () => 'firma'; m.onBeforeCompile = s => { use(s, 'uL', 'uLS'); s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vW;'], ['begin_vertex', '@\nvW=(modelMatrix*vec4(transformed,1.)).xyz;']]); s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;' + LAMP], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vW);']]); }; return m;
}

// ---- podeaua: culoarea vine dintr-o pânză pictată, relieful dintr-o textură care se repetă ----
export function floorMaterial(map, a, b, o = {}) { // a = relieful de bază, b = relieful unde alfa pânzei e mic
  const A = floor(a), B = floor(b || a), m = new T.MeshStandardMaterial({ map, roughness: 0.9 }); m.customProgramCacheKey = () => 'floor' + (b ? 1 : 0) + (o.puddle ? 1 : 0);
  m.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS', 'uWet', 'uRT', 'uRM', 'uRO', 'uRain'); Object.assign(s.uniforms, { uD: { value: A }, uDk: { value: A.k }, uE: { value: B }, uEk: { value: B.k }, uGl: { value: o.gloss ?? 1 }, uPu: { value: o.puddle || 0 } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vP;varying vec4 vR;uniform mat4 uRM;'], ['begin_vertex', '@\nvP=(modelMatrix*vec4(transformed,1.)).xyz;vR=uRM*vec4(vP,1.);']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vP;varying vec4 vR;uniform sampler2D uD,uE,uRT;uniform float uDk,uEk,uWet,uRO,uT,uGl,uPu,uRain;float gR,gW;vec3 gN;' + LAMP + NOISE],
      ['map_fragment', `
      {vec4 c=texture2D(map,vMapUv);vec2 p=vP.xz;vec4 d=texture2D(uD,p*uDk);
      ${b ? 'vec4 e=texture2D(uE,p*uEk);float k=smoothstep(.35,.65,c.a+(e.b-d.b)*.35);d=mix(e,d,k);' : ''}
      diffuseColor.rgb*=c.rgb*d.b*2.*(.8+.26*vn(p*.8+3.)+.16*vn(p*2.7));vec2 g=d.rg*2.-1.;gR=d.a*uGl;gW=0.;
      if(uWet>0.){float q=fbm(p*.17+3.1),w=smoothstep(.56-uPu*.2,.62-uPu*.2,q+(.5-d.b)*.25)*uWet;gW=w;diffuseColor.rgb*=1.-.42*uWet-.12*w;gR=mix(mix(gR,gR*.42,uWet),.035,w);g*=mix(1.,.06,w);
        if(uRain>0.){for(int i=0;i<2;i++){vec2 z=p*(1.6+float(i)*.7)+float(i)*3.7,ic=floor(z);float ph=uT*1.3+h21(ic+float(i)*9.)*7.,tt=fract(ph);vec2 ce=ic+.3+.4*vec2(h21(ic+floor(ph)),h21(ic+floor(ph)+4.))-z;float rr=length(ce);g+=ce/max(rr,.02)*sin((rr-tt*.5)*48.)*smoothstep(.1,0.,abs(rr-tt*.5))*(1.-tt)*.28*uRain*(.3+w);}}}
      gN=vec3(g.x,1.,g.y);}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'], ['normal_fragment_maps', '@\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);'],
      ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*lampAt(vP);'],
      ['opaque_fragment', `if(uRO>0.&&vR.w>0.){vec2 q=vR.xy/vR.w+gN.xz*.035;float v=max(dot(normal,normalize(vViewPosition)),0.),fr=(.05+.95*pow(1.-v,5.))*smoothstep(.62,.12,gR)*uRO;outgoingLight=mix(outgoingLight,min(texture2D(uRT,q).rgb,vec3(5.)),min(fr*1.5,.85));}\n@`]]);
  };
  return m;
}

// ---- porumbeii: toată mișcarea se face aici, pe vertex ----
const BIRD_V = `attribute vec3 aO;attribute vec4 aU,iA,iB,iC,iD,iE;
vec2 ro(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void bird(inout vec3 p,inout vec3 n){int t=int(aU.z+.5);
 if(t==2||t==3){float sd=t==2?-1.:1.,a=iB.y*(.7+.6*aU.x);vec3 o=aO,m=normalize(vec3(0.,1.,.4*cos(aU.y*3.14)));o.xy=ro(vec2(o.x*sd,o.y),a);o.x*=sd;m.xy=ro(m.xy,a);m.x*=sd;float k=t==3?max(iB.x,iE.y):iB.x;p=mix(p,vec3(sd*.17,.69,.12)+o,k);n=normalize(mix(n,m,k));}
 else if(t==4){p=mix(p,aO,iB.z);}
 else if(t==5||t==6||t==8){float a=mix(t==6?iC.y:iC.x,1.35,iC.z),l=t==6?iE.w:iE.z;if(aU.y>.5){vec2 q=vec2(.03,-.02);p.yz=q+ro(p.yz-q,-a*.85);n.yz=ro(n.yz,-a*.85);}vec2 h=vec2(.36,-.02);p.yz=h+ro(p.yz-h,a);n.yz=ro(n.yz,a);p.y=p.y*(1.+iE.x*2.6)+l+iC.z*.13;if(t==8)p*=step(.5,iD.y);return;}
 if(t==7)p.y=1.075+(p.y-1.075)*(1.-iC.w*.92);
 if(t<2||t==7){float w=t==0?smoothstep(.66,.99,p.y+(p.z-.2)*.3):1.,h=t==0?smoothstep(.9,1.02,p.y):1.;
  float pf=t==0?smoothstep(.6,.76,p.y)*(1.-smoothstep(.88,1.,p.y)):0.;p+=n*pf*iA.w*.06;
  vec2 q=vec2(1.,.33);float a=h*iA.y*.3;p.yz=q+ro(p.yz-q,a);n.yz=ro(n.yz,a);
  a=w*iA.y*.7;q=vec2(.7,.17);p.yz=q+ro(p.yz-q,a);n.yz=ro(n.yz,a);
  a=w*iA.x;vec2 c=vec2(0.,.24);p.zx=c.yx+ro(p.zx-c.yx,a);n.zx=ro(n.zx,a);p.z+=w*iA.z;}
 vec2 h=vec2(.4,-.02);p.yz=h+ro(p.yz-h,iB.w);n.yz=ro(n.yz,iB.w);p.xy=vec2(0.,.4)+ro(p.xy-vec2(0.,.4),iD.w);n.xy=ro(n.xy,iD.w);p.y+=iE.x;}`;
// Penajele: corp, cap, dungi, zone deschise + [irizație, dungi, pestriț, pete albe]
export const PLUMAGE = [
  { name: 'gri cu dungi', c: ['#8c98ab', '#4a566c', '#262b36', '#cdd3da'], k: [1, 1, 0, 0] }, { name: 'argintiu', c: ['#b9c1ce', '#7f8a9d', '#4c515e', '#eceef1'], k: [0.8, 1, 0, 0] },
  { name: 'negru', c: ['#383c49', '#262936', '#181a21', '#555a68'], k: [1, 0, 0, 0] }, { name: 'roșcat', c: ['#bf9f94', '#8e4638', '#93402f', '#eadbd3'], k: [0.45, 1, 0, 0] },
  { name: 'alb', c: ['#eceae6', '#f3f1ee', '#cfcecf', '#ffffff'], k: [0.1, 0, 0, 0] }, { name: 'pestriț', c: ['#7d89a0', '#434f66', '#242934', '#c3cad4'], k: [1, 1, 1, 0] },
  { name: 'bălțat', c: ['#7f8ba0', '#4a566c', '#282d38', '#ffffff'], k: [0.8, 0, 0, 1] }, { name: 'cafeniu', c: ['#94715d', '#61463a', '#402d25', '#cbb39f'], k: [0.5, 1, 0.4, 0] }];
export const RINGS = [null, { name: 'roșu', c: '#e8303a' }, { name: 'galben', c: '#ffd21f' }, { name: 'albastru', c: '#2f7bff' }, { name: 'verde', c: '#2fc25a' }];
const PU = { uP: { value: PLUMAGE.flatMap(p => p.c.map(c => new T.Color(c))) }, uK: { value: PLUMAGE.map(p => new T.Vector4(...p.k)) }, uR: { value: RINGS.map(r => new T.Color(r?.c || '#000')) } };
export function birdMaterial(depth) {
  const D = m => { m.onBeforeCompile = s => { s.vertexShader = patch(s.vertexShader, [['common', '@\n' + BIRD_V], ['begin_vertex', 'vec3 transformed=position;{vec3 nn=vec3(0.);bird(transformed,nn);}']]); }; return m; };
  if (depth) return D(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }));
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7, metalness: 0 }); m.customProgramCacheKey = () => 'bird';
  m.onBeforeCompile = s => {
    use(s, 'uL', 'uLS', 'uWet'); Object.assign(s.uniforms, PU, { uF: { value: plume() } });
    s.vertexShader = patch(s.vertexShader, [['common', '@\nvarying vec3 vO,vON,vLa;varying vec2 vU;flat varying vec4 vI;flat varying int vT;uniform sampler2D uL;uniform float uLS;\n' + BIRD_V],
      ['beginnormal_vertex', 'vec3 objectNormal=normal,bp=position;bird(bp,objectNormal);'], ['begin_vertex', 'vec3 transformed=bp;vO=position;vON=normal;vU=aU.xy;vT=int(aU.z+.5);vI=vec4(iD.xyz,iB.x);vLa=texture2D(uL,instanceMatrix[3].xz/uLS+.5).rgb*2.*exp(-max(instanceMatrix[3].y-2.,0.)*.2);vLa=mix(vLa,vec3(dot(vLa,vec3(.4,.4,.2))),.45);']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vO,vON,vLa;varying vec2 vU;flat varying vec4 vI;flat varying int vT;uniform vec3 uP[32],uR[5];uniform vec4 uK[8];uniform sampler2D uF;uniform float uWet;float gR,gI,gBk;vec2 gH;' + NOISE],
      ['color_fragment', `
      {int pl=int(vI.x+.5);vec3 cB=uP[pl*4],cH=uP[pl*4+1],cD=uP[pl*4+2],cL=uP[pl*4+3],c=cB;vec4 K=uK[pl];gR=.72;gI=0.;gH=vec2(0.);gBk=0.;float sd=vI.z*17.3;
      vec3 o=vO;float pied=K.w>0.?smoothstep(.47,.53,vn(vec2(o.z*3.1+sd,o.y*3.3-sd)+abs(o.x)*1.5)):0.;
      if(vT==0){vec3 n=abs(normalize(vON));float f=-o.z*.85+(1.1-o.y)*.75,gs=o.y*.85-o.z*.75,w=smoothstep(.4,.8,n.x);
        vec4 A=texture2D(uF,vec2(o.x/.33,f/.42)),B=texture2D(uF,vec2(gs/.33,f/.42)),X=mix(A,B,w);float head=smoothstep(.84,.97,o.y),fine=.72-.36*head-.12*smoothstep(.3,.6,o.z*2.);
        c=mix(cB,cL,smoothstep(.56,.32,o.y)*.55);c=mix(c,cL,smoothstep(-.16,-.3,o.z)*smoothstep(.46,.52,o.y)*(K.x>.7?.9:.3));
        float nk=smoothstep(.6,.72,o.y);c=mix(c,mix(cB,cH,.55),nk*.8);c=mix(c,cH,head);c=mix(c,vec3(.93),pied*(1.-head*.4));
        c*=mix(1.,X.b*2.,fine);vec2 sl=(X.rg*2.-1.)*fine;gH=-(sl.x*mix(vec2(dFdx(o.x),dFdy(o.x)),vec2(dFdx(gs),dFdy(gs)),w)+sl.y*vec2(dFdx(f),dFdy(f)))*1.25;
        gI=nk*(1.-smoothstep(.9,.99,o.y))*K.x*(1.-pied);gR=mix(.78,.5,gI);}
      else if(vT==2||vT==3){float arm=.42,N=vU.x<arm?vU.x/arm*7.:7.+(vU.x-arm)/(1.-arm)*9.,f=fract(N)-.5,v=vU.y,id=floor(N);
        if(v>1.-f*f*(vU.x<arm?.22:.5))discard;
        float cov=1.-smoothstep(.4,.46,v+(vU.x<arm?0.:.14)),pr=smoothstep(arm-.04,arm+.12,vU.x);vec4 X=texture2D(uF,vec2(vU.x*2.1,v*1.05));
        c=mix(cB,cL,.22*(1.-pr)*smoothstep(.0,.3,v));c=mix(c,cD,pr*smoothstep(.12,.7,v)*.9);
        float b=(smoothstep(.56,.59,v)*(1.-smoothstep(.69,.72,v))+smoothstep(.83,.86,v)*(1.-smoothstep(.95,.98,v)))*(1.-pr);c=mix(c,cD,b*K.y);
        if(K.z>0.){vec2 q=vec2(vU.x*17.,v*8.);q.x+=mod(floor(q.y),2.)*.5;vec2 z=fract(q)-.5;c=mix(c,cD,step(h21(floor(q)+floor(vI.z*50.)),.35+.4*K.z)*smoothstep(.42,.3,length(z*vec2(1.,1.2)))*(1.-pr)*step(v,.8));}
        c=mix(c,vec3(.93),pied);
        float aw=min(1.,fwidth(N)*1.6),ed=1.-smoothstep(.41-aw*.3,.5,abs(f))*(1.-aw*.8),sh=smoothstep(.055,.02,abs(f))*(1.-aw),far=(1.-aw)/(1.+vViewPosition.z*vViewPosition.z*.012);
        float fl=mix(1.,(.8+.24*(f+.5))*(.55+.45*ed)+.1*sh+.05*sin(v*150.+abs(f)*60.)*far,.35+.65*far);c*=mix(fl,X.b*2.,cov);
        gH=-(X.rg*2.-1.).x*cov*vec2(dFdx(vU.x),dFdy(vU.x))*.4+vec2(dFdx(f),dFdy(f))*(1.-cov)*.006*far;
        if(vI.w>.5&&!gl_FrontFacing){c=mix(c,mix(cL,vec3(.95),.35),.72*(1.-.5*pr*smoothstep(.6,1.,v)))*(.7+.3*ed);gBk=1.;}gR=.62;}
      else if(vT==4){float N=vU.x*12.,f=fract(N)-.5,v=vU.y;if(v>1.-f*f*.16)discard;float ed=smoothstep(.5,.4,abs(f)),far=1./(1.+vViewPosition.z*vViewPosition.z*.012);
        c=mix(cB,cL,.15);c=mix(c,cL,smoothstep(.66,.7,v)*(1.-smoothstep(.75,.78,v))*.6);c=mix(c,cD,smoothstep(.77,.8,v)*max(K.x,.4)*(1.-smoothstep(.97,1.,v)*.4));c=mix(c,vec3(.93),pied);c*=mix(1.,(.62+.38*ed)*(.9+.2*(f+.5))+.08*smoothstep(.05,.02,abs(f)),.3+.7*far);if(!gl_FrontFacing)c*=.85;gR=.65;}
      else if(vT==8){c=uR[int(vI.y+.5)];gR=.25;}
      else{c=vColor;gR=vT==7?.06:vT==1?.42:.55;}
      c*=.93+.14*vI.z;diffuseColor.rgb=c;if(uWet>0.&&vT!=7){diffuseColor.rgb*=1.-.22*uWet;gR*=1.-.45*uWet;}}`],
      ['roughnessmap_fragment', 'float roughnessFactor=gR;'],
      ['normal_fragment_maps', `@
      if(vT!=1&&vT!=7){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(gH.x*r1+gH.y*r2);normal=normalize(abs(dt)*normal-g);}
      if(gI>0.){float v=abs(dot(normal,normalize(vViewPosition))),q=v*2.3+(vO.y-.8)*3.4+vO.x*1.3+.35*sin(vO.y*23.+vO.x*9.);vec3 ir=mix(vec3(.05,.42,.27),vec3(.4,.1,.42),smoothstep(.55,1.75,q));ir=mix(vec3(.08,.4,.55),ir,smoothstep(.1,.6,q));diffuseColor.rgb=mix(diffuseColor.rgb,ir*(.3+.75*dot(diffuseColor.rgb,vec3(.5))+.35*(1.-v)),gI*.72);}`],
      ['emissivemap_fragment', '{float rm=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=diffuseColor.rgb*(rm*.13+vLa*.8);}']]);
  };
  return m;
}

// ---- cerul: norii se calculează o dată, într-o textură; discul soarelui și stelele rămân clare ----
export function skyTexture(R, o) {
  const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color(o.top) }, b: { value: new T.Color(o.mid) }, c: { value: new T.Color(o.low) }, s: { value: new T.Vector3(...o.sun).normalize() }, sc: { value: new T.Color(o.sunColor) }, cl: { value: o.clouds }, cc: { value: new T.Color(o.cloudColor) }, cs: { value: new T.Color(o.cloudShade || o.top) }, gw: { value: o.halo ?? 1 }, ov: { value: o.cover ?? 0.5 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform vec3 a,b,c,s,sc,cc,cs;uniform float cl,gw,ov;${NOISE}
      float cd(vec2 p){float f=0.,k=.5;for(int i=0;i<6;i++){f+=k*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;k*=.5;}return f;}
      void main(){float y=(u.y-.12)/.88,el=y*1.5708,az=u.x*6.28318;vec3 n=vec3(cos(el)*sin(az),sin(el),cos(el)*cos(az));float h=n.y;vec3 k=mix(b,a,smoothstep(.02,.62,h));k=mix(c,k,smoothstep(-.06,.24,h));float m=max(0.,dot(n,s));k+=sc*(pow(m,6.)*.13+pow(m,40.)*.3)*gw;
      if(h>0.&&cl>0.){vec2 p=n.xz/(h+.14)*1.1;p+=vec2(vn(p*1.7),vn(p*1.7+9.))*.35;float f=cd(p*1.25),f2=cd(p*1.25+s.xz*.22);float cv=smoothstep(ov,ov+.24,f)*smoothstep(.0,.16,h)*cl;float li=clamp((f-f2)*3.2+.55,0.,1.);vec3 q=mix(cs,cc,li);q+=sc*pow(m,5.)*.45*(1.-cv*.4)*gw;k=mix(k,q,cv);}
      gl_FragColor=vec4(k,1.);}` });
  const rt = new T.WebGLRenderTarget(1024, 512, { type: T.HalfFloatType, depthBuffer: false, wrapS: T.RepeatWrapping }), q = new T.Mesh(new T.PlaneGeometry(2, 2), m), sc = new T.Scene(), t0 = R.getRenderTarget(); q.frustumCulled = false; sc.add(q); R.setRenderTarget(rt); R.render(sc, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); R.setRenderTarget(t0); q.geometry.dispose(); m.dispose(); return rt;
}
export function skyMesh(tex, o) {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: tex }, s: { value: new T.Vector3(...o.sun).normalize() }, sc: { value: new T.Color(o.sunColor) }, d0: { value: o.disc ?? 0.9985 }, st: { value: o.stars || 0 }, dk: { value: o.discPower ?? 9 }, uT: clock },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform sampler2D t;uniform vec3 s,sc;uniform float d0,st,dk,uT;${NOISE}
      void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.x,n.z)/6.28318,.12+.88*asin(clamp(n.y,-.2,1.))/1.5708);vec3 k=textureGrad(t,u,vec2(.0005),vec2(.0005)).rgb;float m=dot(n,s);k+=sc*smoothstep(d0,d0+.0006,m)*dk;
      if(st>0.&&n.y>.03){vec2 g=vec2(u.x*180./max(.2,1.),n.y*60.);vec2 i=floor(g),f=fract(g)-.5;float h=h21(i);if(h>.86){vec2 q=f-(vec2(h21(i+3.),h21(i+7.))-.5)*.7;q.x*=sqrt(1.-n.y*n.y);k+=vec3(.9,.95,1.)*st*smoothstep(.09,.0,length(q))*(h-.8)*5.*(.7+.3*sin(uT*2.+h*90.));}}
      gl_FragColor=vec4(k,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const g = new T.Mesh(new T.SphereGeometry(300, 32, 20), m); g.renderOrder = -1; g.frustumCulled = false; return g;
}
export function envFrom(R, tex, o, ground) {
  const sc = new T.Scene(), sk = skyMesh(tex, { ...o, stars: 0, discPower: 3 }); sk.material.toneMapped = false; sc.add(sk);
  const g = new T.Mesh(new T.CircleGeometry(280, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: ground })); g.position.y = -6; sc.add(g);
  const tm = R.toneMapping; R.toneMapping = T.NoToneMapping; const p = new T.PMREMGenerator(R), rt = p.fromScene(sc, 0.03, 0.1, 600); R.toneMapping = tm; p.dispose(); sk.geometry.dispose(); sk.material.dispose(); g.geometry.dispose(); g.material.dispose(); return rt;
}

// ---- frunziș și iarbă ----
let leafT;
function leafTex() {
  if (leafT) return leafT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.scale(2, 2);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 58 - Math.sqrt(i / 46) * 54, v = 120 + i * 2.4 + (i * 37) % 40, L = 11 + (i * 13) % 7; g.save(); g.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); g.rotate(a + Math.sin(i * 7) * 0.6); const q = g.createLinearGradient(0, -7, 0, 7); q.addColorStop(0, `rgb(${v * 0.78 | 0},${v * 0.8 | 0},${v * 0.72 | 0})`); q.addColorStop(0.49, `rgb(${v | 0},${v | 0},${v * 0.9 | 0})`); q.addColorStop(0.51, `rgb(${v * 0.84 | 0},${v * 0.86 | 0},${v * 0.76 | 0})`); q.addColorStop(1, `rgb(${v * 0.98 | 0},${v | 0},${v * 0.86 | 0})`); g.fillStyle = q; g.beginPath(); g.moveTo(-L, 0); g.bezierCurveTo(-L * 0.4, -L * 0.72, L * 0.5, -L * 0.5, L * 1.15, 0); g.bezierCurveTo(L * 0.5, L * 0.5, -L * 0.4, L * 0.72, -L, 0); g.fill(); g.restore(); }
  leafT = new T.CanvasTexture(c); leafT.colorSpace = T.SRGBColorSpace; leafT.anisotropy = 4; return leafT;
}
const R1 = () => Math.random();
export function foliage(blobs) { // blobs: {x,y,z,r,sy,color,n}
  const N = blobs.reduce((s, b) => s + b.n, 0), geo = new T.PlaneGeometry(1, 1), nrm = new Float32Array(N * 3);
  const mat = new T.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.75 });
  mat.onBeforeCompile = s => {
    use(s, 'uT', 'uL', 'uLS', 'uSnow'); s.vertexShader = patch(s.vertexShader, [['common', '@\nattribute vec3 aN;uniform float uT;varying vec3 vW;varying float vNy;'], ['defaultnormal_vertex', 'vec3 transformedNormal=normalize(normalMatrix*aN);'],
      ['begin_vertex', '@\n{vec3 o=instanceMatrix[3].xyz;transformed.xy+=vec2(sin(uT*1.6+o.x+o.y*.7),cos(uT*1.3+o.z))*.05;vW=o;vNy=aN.y;}']]);
    s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;varying float vNy;uniform float uSnow;' + LAMP], ['normal_fragment_begin', 'float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'],
      ['color_fragment', '@\ndiffuseColor.rgb*=.72+.28*clamp(vNy+.5,0.,1.);if(uSnow>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,1.),smoothstep(.35,.95,vNy)*uSnow*.92);'], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*(lampAt(vW)*.7+.05);']]);
  };
  const m = new T.InstancedMesh(geo, mat, N), M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(); let i = 0;
  for (const b of blobs) for (let k = 0; k < b.n; k++, i++) {
    const y = 1 - 2 * (k + 0.5) / b.n, a = k * 2.39996, r = Math.sqrt(1 - y * y), nx = Math.cos(a) * r, nz = Math.sin(a) * r, j = 0.84 + R1() * 0.24;
    p.set(b.x + nx * b.r * j, b.y + y * b.r * b.sy * j, b.z + nz * b.r * j); e.set(R1() * 6.3, R1() * 6.3, R1() * 6.3); const z = b.r * (0.5 + R1() * 0.28) * Math.min(1, 9 / Math.sqrt(b.n) * 0.95); m.setMatrixAt(i, M.compose(p, q.setFromEuler(e), s.set(z, z, z)));
    nrm[i * 3] = nx; nrm[i * 3 + 1] = y + 0.35; nrm[i * 3 + 2] = nz; m.setColorAt(i, c.set(b.color).offsetHSL((R1() - 0.5) * 0.035, 0, 0).multiplyScalar(1.05 + R1() * 0.5 + y * 0.25));
  }
  geo.setAttribute('aN', new T.InstancedBufferAttribute(nrm, 3)); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function grass(points, color, tall = 1) {
  const v = [], n = [], c = [], blade = (a, h, w, l) => { const s = Math.sin(a), k = Math.cos(a), x = s * 0.07, z = k * 0.07; v.push(x - k * w, 0, z + s * w, x + k * w, 0, z - s * w, x + s * l, h, z + k * l); for (let i = 0; i < 3; i++) n.push(0, 1, 0); c.push(0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 1.35, 1.35, 1.1); };
  for (let i = 0; i < 6; i++) blade(i * 1.05, 0.75 + (i % 3) * 0.22, 0.045, 0.16 + (i & 1) * 0.12);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 });
  mat.onBeforeCompile = s => { use(s, 'uT', 'uL', 'uLS'); s.vertexShader = patch(s.vertexShader, [['common', '@\nuniform float uT;varying vec3 vW;'], ['begin_vertex', '@\n{vec3 o=instanceMatrix[3].xyz;transformed.xz+=position.y*vec2(sin(uT*2.+o.x*.9+o.z*.5),cos(uT*1.7+o.z))*.13;vW=o;}']]); s.fragmentShader = patch(s.fragmentShader, [['common', '@\nvarying vec3 vW;' + LAMP], ['normal_fragment_begin', 'float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'], ['emissivemap_fragment', 'totalEmissiveRadiance+=diffuseColor.rgb*(lampAt(vW)+.04);']]); };
  const m = new T.InstancedMesh(g, mat, points.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), s = new T.Vector3(), k = new T.Color();
  points.forEach((o, i) => { const h = (0.17 + R1() * 0.2) * tall * (o.h || 1); m.setMatrixAt(i, M.compose(p.set(o.x, 0, o.z), q.setFromAxisAngle(up, R1() * 6.3), s.set(0.6 + R1() * 0.5, h, 0.6 + R1() * 0.5))); m.setColorAt(i, k.set(o.c || color).offsetHSL((R1() - 0.5) * 0.045, 0, (R1() - 0.5) * 0.08)); });
  m.receiveShadow = true; m.frustumCulled = false; return m;
}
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
// Ninsoare sau ploaie, într-o cutie care merge odată cu camera.
export function weather(kind, n) {
  const rain = kind === 'ploaie', g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('aS', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: clock, c: { value: new T.Color(rain ? '#b9cbe0' : '#ffffff') } },
    vertexShader: `attribute vec4 aS;uniform float uT;varying vec2 u;varying float a;void main(){u=uv;const vec3 B=vec3(26.,15.,26.);float v=${rain ? '17.+aS.w*5.' : '1.1+aS.w*.9'};vec3 p=aS.xyz*B;p.y-=uT*v;${rain ? 'p.x+=uT*1.6;' : 'p.x+=sin(uT*.7+aS.w*40.)*.8+uT*.35;p.z+=cos(uT*.6+aS.x*30.)*.7;'}vec3 o=cameraPosition-B*.5;o.y=max(cameraPosition.y-6.,0.);p=o+mod(p-o,B);vec4 e=viewMatrix*vec4(p,1.);a=smoothstep(.6,2.2,-e.z)*smoothstep(13.,9.,-e.z)*step(.02,p.y);${rain ? 'e.xy+=vec2(position.x*.013+position.y*-.05,position.y*(.5+aS.w*.35));' : 'e.xy+=position.xy*(.035+aS.w*.05);'}gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform vec3 c;varying vec2 u;varying float a;void main(){${rain ? 'float k=(1.-abs(u.x-.5)*2.)*smoothstep(0.,.3,u.y)*smoothstep(1.,.7,u.y)*.3;' : 'float k=smoothstep(.5,.12,length(u-.5))*.9;'}gl_FragColor=vec4(c,k*a);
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
    this.br = M({ t, p: V2() }, 'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,u+o*p).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.85,1.7,l),1.);}');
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
