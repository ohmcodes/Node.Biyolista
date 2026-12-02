// PC keys (the computer's own keys as an input device) + Web MIDI input, shared by the player, editor and composer.
// Layouts (by physical key, so any keyboard language works):
//   "strings"   : one key row per string, like looking down the fingerboard. 1-row = A string, Q-row = D, A-row = G, Z-row = C.
//                 The first key of each row is the open string, the next ones are 1, 2, 3 ... 9 semitones above it.
//   "rows"      : three octaves  low  Z X C V B N M | mid  A S D F G H J | high  Q W E R T Y U   (natural notes; hold Shift = sharp)
//   "chromatic" : two rows with sharps  Z S X D C V G B H N J M , L . ; /  and  Q 2 W 3 E R 5 T 6 Y 7 U I 9 O 0 P
// [ and ] shift the hand position by 5 semitones (strings layout) or the octave (other layouts); the current position is announced on screen.
import { store } from '../ui/store.js';
import { STRINGS, noteName } from '../engine/fingering.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const ROWS = [['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'], ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ'], ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU']];
const LOWER = ['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'];
const UPPER = ['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'];
const STRING_ROWS = [ // index = string (0 = C), 10 keys = steps 0-9 above the open string
  ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon'],
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'],
  ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'],
];
const STRINGS_MAP = new Map(STRING_ROWS.flatMap((row, s) => row.map((c, st) => [c, { s, st }])));
const ROWS_MAP = new Map(ROWS.flatMap((row, r) => row.map((c, i) => [c, r * 12 + WHITE[i]])));
const CHROMATIC_MAP = new Map([...LOWER.map((c, i) => [c, i]), ...UPPER.map((c, i) => [c, i + 12])]);
const nm = noteName;
const SHIFT_STEP = 5, SHIFT_MAX = 14;

export const getLayout = () => store.get().settings.kbLayout || 'strings';
export const describe = (base, layout = getLayout()) => layout === 'strings'
  ? `1-row = A string · Q-row = D · A-row = G · Z-row = C · keys = steps ${base}–${base + 9}`
  : layout === 'rows' ? `Low Z–M = ${nm(base)} · Mid A–J = ${nm(base + 12)} · High Q–U = ${nm(base + 24)}  (Shift = sharp)` : `Z-row = ${nm(base)} · Q-row = ${nm(base + 12)}`;

let toastEl, toastT;
export function toast(text) {
  toastEl ||= Object.assign(document.createElement('div'), { className: 'kbtoast', role: 'status' }); if (!toastEl.isConnected) document.body.append(toastEl);
  toastEl.textContent = text; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 1900);
}

/** @returns unbind(). cb: {onDown(midi), onUp(midi), onOctave?(base)}. layout: 'strings' | 'rows' | 'chromatic' | () => layout. */
export function bindComputerKeyboard(cb, { base = 48, layout = getLayout } = {}) {
  let oct = base, shift = 0; const down = new Map(); // physical key -> midi it started (survives octave / shift changes)
  const lay = () => (typeof layout === 'function' ? layout() : layout);
  const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  const pos = () => (lay() === 'strings' ? shift : oct);
  const kd = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing()) return;
    if (e.code === 'BracketRight' || e.code === 'BracketLeft') {
      const up = e.code === 'BracketRight';
      if (lay() === 'strings') shift = Math.max(0, Math.min(SHIFT_MAX, shift + (up ? SHIFT_STEP : -SHIFT_STEP)));
      else oct = Math.max(36, Math.min(72, oct + (up ? 12 : -12)));
      cb.onOctave?.(pos()); toast(`${lay() === 'strings' ? 'Position' : 'Octave'} ${up ? '▲' : '▼'}  ${describe(pos(), lay())}`); e.preventDefault(); return;
    }
    if (e.repeat || down.has(e.code)) return;
    let m;
    if (lay() === 'strings') { const k = STRINGS_MAP.get(e.code); if (!k) return; m = STRINGS[k.s].midi + k.st + shift; }
    else { const map = lay() === 'rows' ? ROWS_MAP : CHROMATIC_MAP; const off = map.get(e.code); if (off === undefined) return; m = oct + off + (lay() === 'rows' && e.shiftKey ? 1 : 0); }
    if (m < 48 || m > 96) return;
    down.set(e.code, m); e.preventDefault(); cb.onDown(m);
  };
  const ku = (e) => { const m = down.get(e.code); if (m === undefined) return; down.delete(e.code); cb.onUp(m); };
  const blur = () => { for (const m of down.values()) cb.onUp(m); down.clear(); };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', blur);
  return Object.assign(() => { blur(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); }, { octave: pos });
}

/** Panel widget: layout select + live position readout. Place keyboardPanelHtml() in a view, then bindKeyboardPanel(root, callbacks). */
export const keyboardPanelHtml = () => `<div class="kbpanel"><label>PC keys <select class="kb-layout"><option value="strings">4 rows = 4 strings (steps 0–9)</option><option value="rows">3 rows: low / mid / high</option><option value="chromatic">2 rows with sharps</option></select></label>
  <small class="muted kb-oct"></small><small class="muted">[ ] = shift the hand position up / down</small><small class="muted kb-midi"></small></div>`;

export function bindKeyboardPanel(root, cb, { base = 48 } = {}) {
  const sel = root.querySelector('.kb-layout'), oct = root.querySelector('.kb-oct'); sel.value = getLayout();
  let unbind; const paint = () => { oct.textContent = describe(sel.value === 'strings' ? (unbind?.octave?.() ?? 0) : (unbind?.octave?.() ?? base), sel.value); };
  unbind = bindComputerKeyboard({ ...cb, onOctave: (o) => { cb.onOctave?.(o); paint(); } }, { base, layout: () => sel.value });
  sel.onchange = () => { store.setSetting('kbLayout', sel.value); paint(); toast(describe(unbind.octave(), sel.value)); }; paint();
  return unbind;
}

/** Web MIDI input (USB / Bluetooth controllers and MIDI-capable instruments; Chrome, Edge, Android). Hot-plug aware. @returns unbind(). */
export function bindMidi(cb, onStatus = () => {}) {
  let access = null, dead = false;
  const hook = () => { const names = []; access?.inputs.forEach((i) => { names.push(i.name); i.onmidimessage = (e) => { const [s, d1, d2] = e.data; const k = s & 0xf0; if (k === 0x90 && d2 > 0) cb.onDown(d1, d2 / 127); else if (k === 0x80 || (k === 0x90 && d2 === 0)) cb.onUp(d1); }; }); onStatus(names); };
  if (navigator.requestMIDIAccess) navigator.requestMIDIAccess().then((a) => { if (dead) return; access = a; a.onstatechange = hook; hook(); }).catch(() => onStatus([]));
  else onStatus(null);
  return () => { dead = true; access?.inputs.forEach((i) => { i.onmidimessage = null; }); if (access) access.onstatechange = null; };
}
