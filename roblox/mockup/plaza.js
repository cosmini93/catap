// Fixed views of the plaza, used for the pictures in ../img. The plaza itself is in js/plaza.js.
import * as T from './vendor/three.module.min.js';
import { buildPlaza, daylight } from './js/plaza.js';
import { EGGS } from './js/buddies.js';

const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(devicePixelRatio); R.setSize(innerWidth, innerHeight); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.0; document.body.append(R.domElement);
const S = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 400), P = await buildPlaza(S, { env: daylight(R) }), clock = P.clock; await clock.setEgg(EGGS[+(new URLSearchParams(location.search).get('egg') || 5)], []); clock.door = clock.mm.out = 1;
for (let i = 0; i < 40; i++) { P.tick(1.3 + i * 0.05, 0.05); clock.update(1.3 + i * 0.05, 0.05); }
window.shot = (p, t, fov = 50, hide, front) => { P.me.hide = hide; for (const p of P.crowd.list) if (p !== P.me) p.hide = front && p.z > 0 && Math.abs(p.x) < 6; P.sun.position.set(...(front ? [-17, 30, -14] : [-26, 34, 24])); P.sun.target.position.set(0, 0, front ? 6 : 0); P.tick(3.3, 0); clock.update(3.3, 0); cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(...p); cam.lookAt(...t); R.render(S, cam); return { ...R.info.render, ...P.stats }; };
window.P = P; shot([1.5, 5.6, 21.5], [0, 2.7, 0], 58); window.ready = 1;
