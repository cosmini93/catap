// Viața din jurul stolului: oamenii (oameni.js), pisica și păsările (fiare.js). Toți împart aceeași textură cu oase.
import * as T from '../vendor/three.module.min.js';
import { People } from './oameni.js';
import { cat, bird } from './fiare.js';

export class Life {
  constructor(max = 16) { this.acts = []; this.group = new T.Group(); this.people = new People(max); this.group.add(this.people.group); }
  person(kind, x, z, ry, o = {}) { const a = this.people.actor(o.sit && kind === 'doamna' ? 'doamna_s' : kind, x, z, ry, o); this.acts.push(a); return a; } // o: { idle, walk: [[x, z], …], speed, sit, seat, y }
  bird(kind, path) { const a = bird(this.people, kind, path); this.acts.push(a); return a; } // kind: 'uliu', 'pescarus' sau 'vrabie'; path(t, dt) spune unde e, vezi fiare.js
  cat(get) { const a = cat(this.people, get); this.acts.push(a); return a; }
  update(t, dt) { for (const a of this.acts) a.update(t, dt); }
  dispose() { this.people.dispose(); }
}
