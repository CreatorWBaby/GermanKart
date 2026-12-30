// Tastatur, Maus und Controller. Alle Belegungen sind änderbar, das zuletzt benutzte Gerät bestimmt die Tastensymbole.
import { GAS, BRAKE, DRIFT, USE, RESET } from './sim.js';

export const ACTIONS = [['gas', 'Gas'], ['brake', 'Bremsen und rückwärts'], ['left', 'Nach links'], ['right', 'Nach rechts'], ['drift', 'Springen und driften'], ['item', 'Item benutzen'], ['look', 'Nach hinten schauen'], ['cam', 'Kamera umschalten'], ['hilfe', 'Lenkassistent an und aus'], ['reset', 'Zurück auf die Strecke'], ['pause', 'Pause']];
export const DEFAULTS = {
  keys: { gas: ['KeyW', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], drift: ['Space', 'Mouse2'], item: ['ShiftLeft', 'Mouse0'], look: ['KeyQ', 'Mouse1'], cam: ['KeyC'], hilfe: ['KeyH'], reset: ['KeyR'], pause: ['Escape', 'KeyP'] },
  pad: { gas: ['B7', 'B0'], brake: ['B6', 'B1'], left: ['A0-', 'B14'], right: ['A0+', 'B15'], drift: ['B5', 'B4'], item: ['B2'], look: ['B3'], cam: ['B11'], hilfe: ['B12'], reset: ['B8'], pause: ['B9'] },
};
const PADN = { B0: 'A', B1: 'B', B2: 'X', B3: 'Y', B4: 'LB', B5: 'RB', B6: 'LT', B7: 'RT', B8: 'Ansicht', B9: 'Menü', B10: 'L3', B11: 'R3', B12: 'Kreuz hoch', B13: 'Kreuz runter', B14: 'Kreuz links', B15: 'Kreuz rechts', 'A0-': 'Stick links', 'A0+': 'Stick rechts' };
const KEYN = { Space: 'Leertaste', ShiftLeft: 'Umschalt links', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg links', ControlRight: 'Strg rechts', AltLeft: 'Alt', Escape: 'Esc', Enter: 'Enter', ArrowUp: 'Pfeil hoch', ArrowDown: 'Pfeil runter', ArrowLeft: 'Pfeil links', ArrowRight: 'Pfeil rechts', Mouse0: 'Linke Maustaste', Mouse1: 'Mausrad drücken', Mouse2: 'Rechte Maustaste', Tab: 'Tab', Backspace: 'Rücktaste' };
let layout = null; navigator.keyboard?.getLayoutMap?.().then(m => layout = m).catch(() => {});
export const keyName = c => KEYN[c] || PADN[c] || layout?.get(c)?.toUpperCase() || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace(/^([AB])(\d+)/, 'Taste $2');

export class Input {
  constructor(cfg) {
    this.cfg = cfg; this.down = new Set(); this.hit = new Set(); this.device = 'keys'; this.st = 0; this.onpress = () => {}; this.onlook = () => {}; this.capture = null; this.pads = {};
    addEventListener('keydown', e => { if (this.capture?.type === 'keys') { e.preventDefault(); return this.captured(e.code); } if (!e.repeat) this.press(e.code, 'keys', e); if (this.active && !e.ctrlKey && !/^F\d+$/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', e => this.down.delete(e.code)); addEventListener('blur', () => this.down.clear());
    addEventListener('mousedown', e => { const c = 'Mouse' + e.button; if (this.capture?.type === 'keys') { e.preventDefault(); return this.captured(c); } if (this.active && e.target.tagName === 'CANVAS') { e.preventDefault(); this.press(c, 'keys', e); } });
    addEventListener('mouseup', e => this.down.delete('Mouse' + e.button)); addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (document.pointerLockElement) { const q = .0022 * this.cfg.camSpeed; this.onlook(e.movementX * q * (this.cfg.invX ? -1 : 1), e.movementY * q * (this.cfg.invY ? -1 : 1)); } });
  }
  press(code, dev, e) { this.down.add(code); this.hit.add(code); this.device = dev; this.onpress(code, dev, e); }
  captured(code) { const c = this.capture; this.capture = null; c.done(code); }
  is(a) { return this.cfg.keys[a].some(c => this.down.has(c)) || this.cfg.pad[a].some(c => this.down.has(c)); }
  hits(a) { return this.cfg.keys[a].some(c => this.hit.has(c)) || this.cfg.pad[a].some(c => this.hit.has(c)); }
  label(a) { return keyName(this.cfg[this.device === 'pad' ? 'pad' : 'keys'][a][0] || '–'); }
  poll(dt) {
    this.axis = 0;
    for (const p of navigator.getGamepads?.() || []) {
      if (!p?.connected) continue; const was = this.pads[p.index] ??= {}, now = {}, dz = this.cfg.dead;
      p.buttons.forEach((b, i) => { if (b.pressed || b.value > .35) now['B' + i] = 1; }); p.axes.slice(0, 2).forEach((v, i) => { if (v < -.5) now[`A${i}-`] = 1; if (v > .5) now[`A${i}+`] = 1; });
      for (const c in now) if (!was[c]) { if (this.capture?.type === 'pad') this.captured(c); else this.press(c, 'pad'); } for (const c in was) if (!now[c]) this.down.delete(c); this.pads[p.index] = now;
      const x = p.axes[0] || 0, m = Math.abs(x); if (m > dz) { this.axis = Math.sign(x) * Math.min(1, ((m - dz) / (1 - dz)) ** (1.6 / this.cfg.steer)); this.device = 'pad'; }
      const q = v => Math.abs(v) > dz ? v : 0, rx = q(p.axes[2] || 0), ry = q(p.axes[3] || 0); if (rx || ry) { this.onlook(rx * dt * 3.2 * this.cfg.camSpeed * (this.cfg.invX ? -1 : 1), ry * dt * 1.9 * this.cfg.camSpeed * (this.cfg.invY ? -1 : 1)); this.device = 'pad'; }
      this.last = p;
    }
  }
  // Eingabe für einen Rechenschritt. Tasten lenken weich an, damit sie dem Stick nichts voraushaben.
  step() {
    const a = this.axis, stick = a !== 0, dig = (this.is('right') ? 1 : 0) - (this.is('left') ? 1 : 0), want = stick ? a : dig;
    if (stick) this.st = a; else { const v = want === 0 ? .14 : .085 * this.cfg.steer; this.st += Math.max(-v, Math.min(v, want - this.st)); if (Math.sign(want) * Math.sign(this.st) < 0) this.st *= .5; }
    let b = 0; for (const [n, bit] of [['gas', GAS], ['brake', BRAKE], ['drift', DRIFT], ['item', USE], ['reset', RESET]]) if (this.is(n) || this.hits(n)) b |= bit; this.hit.clear();
    return [Math.round(this.st * 100), b];
  }
  rumble(strong, ms) { if (this.device === 'pad' && this.cfg.rumble) this.last?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: strong * .7 }).catch(() => {}); }
}
