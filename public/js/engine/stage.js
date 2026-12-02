/** Canvas renderer: falling notes in string lanes, a tappable viola fingerboard, hit VFX. Pure view of Player state. */
import { STRINGS, MAX_STEP, positions } from './fingering.js';
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SOLFEGE = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Ti'];
export const STRING_COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8']; // C G D A
export const VIOLA_COLOR = '#f59e0b'; // the line you play (warm amber)
export const ACCOMP_COLOR = '#7aa2f7'; // accompaniment ghost bars (cool)
const ROWS = 13; // open string + 12 semitone steps are tappable (shift with setBase); higher notes still fall in their lane and show their position
const HINTS = [[0, 1], [2, 2], [3, 3], [5, 4]]; // finger markers: [semitones above the hand-frame anchor, finger]; anchor = base + 2
export const GRADE_COLORS = { perfect: '#22d3ee', good: '#4ade80', bad: '#fbbf24', missed: '#f87171' };

export class Stage {
  constructor(canvas, player) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.p = player;
    this.opts = { labels: 'letters', colors: STRING_COLORS.slice(), vfx: true, bg: true, bgStyle: 'aurora', hitFx: 'mix', fingers: false };
    this.strings = STRINGS; this.base = 0; // base = step of the top row (0 = open strings)
    this.pressed = new Map(); this.held = new Map(); this.fx = []; this.parts = []; this.pops = [];
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.onPress = () => {}; this.onRelease = () => {};
    // Multi-touch: every finger/pointer is tracked by id, so chords and held notes work. Sliding a finger glides across keys.
    this.fingers = new Map();
    canvas.style.touchAction = 'none'; canvas.style.userSelect = 'none'; canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.addEventListener('pointerdown', (e) => {
      const m = this.keyAt(e); if (m == null) return;
      try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic/inactive pointer */ } this.fingers.set(e.pointerId, m); this.down(m);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.fingers.has(e.pointerId)) return;
      const m = this.keyAt(e, true), old = this.fingers.get(e.pointerId);
      if (m != null && m !== old) { this.up(old, e.pointerId); this.fingers.set(e.pointerId, m); this.down(m); }
    });
    const end = (e) => { if (!this.fingers.has(e.pointerId)) return; this.up(this.fingers.get(e.pointerId), e.pointerId); this.fingers.delete(e.pointerId); };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end);
  }

  setSheet() { this.strings = STRINGS; this.setBase(0); this.layout(); }

  /** Shift the visible window of the fingerboard (step of the top row), clamped so 12 steps stay visible. */
  setBase(n) { this.base = Math.max(0, Math.min(MAX_STEP - (ROWS - 1), Math.round(n))); }

  /** Colour of string i. */
  scolor(i) { return this.opts.colors[i] || STRING_COLORS[i] || STRING_COLORS[0]; }

  resize() {
    const r = this.c.parentElement.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
    this.W = r.width; this.H = r.height;
    this.c.width = this.W * dpr; this.c.height = this.H * dpr;
    this.c.style.width = this.W + 'px'; this.c.style.height = this.H + 'px';
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layout();
  }

  layout() {
    if (!this.W) return;
    const n = this.strings.length;
    this.lw = Math.min(170, this.W / n); this.x0 = (this.W - this.lw * n) / 2;
    this.kh = Math.min(230, Math.max(120, this.H * 0.3));
    this.hitY = this.H - this.kh; this.rowH = this.kh / ROWS;
  }
  laneX(i) { return this.x0 + i * this.lw; }
  /** Lane (string index) a midi note or event plays on: the event's own fingering, else the lowest position. */
  laneOf(t) {
    if (t && typeof t === 'object') return t.string ?? -1;
    const pos = positions(t, this.strings); return pos.length ? pos.sort((a, b) => a.st - b.st)[0].s : -1;
  }
  /** Centre x of the lane for a note/event, or null when the viola cannot play it. */
  cx(t) { const i = this.laneOf(t); return i < 0 ? null : this.laneX(i) + this.lw / 2; }

  /** Animated backgrounds. Speed follows tempo; brightness pulses on every hit (this.hitPulse). */
  drawBackground(g, dt, css) {
    const st = this.bgState || (this.bgState = { t: 0, pulse: 0, stars: [], flies: [], notes: [], bars: [] });
    const light = document.documentElement.dataset.theme === 'light';
    const accent = css.getPropertyValue('--accent').trim() || '#22d3ee';
    const W = this.W, H = this.hitY, style = this.opts.bgStyle || 'aurora';
    const moving = this.p.running && !this.p.waiting;
    const speed = (moving ? this.p.bps : 0.3) * 0.012 + 0.004;
    st.t += dt; st.pulse = Math.max(0, st.pulse - dt * 1.6); if (this.hitPulse) { st.pulse = 1; this.hitPulse = 0; }
    const ink = light ? '#1e3a8a' : '#ffffff'; const P = st.pulse;
    const cols = [accent, this.opts.colors[3], this.opts.colors[0]];
    const rnd = Math.random;
    const aurora = () => {
      [[accent, 0.25, 0.3, 0.9], [this.opts.colors[3], 0.7, 0.5, 1.3], [this.opts.colors[0], 0.5, 0.8, 1.7]].forEach(([col, bx, by, sp], i) => {
        const cx = W * (bx + 0.22 * Math.sin(st.t * 0.17 * sp + i * 2)), cy = H * (by + 0.2 * Math.cos(st.t * 0.13 * sp + i));
        const r = Math.max(W, H) * (0.45 + 0.06 * Math.sin(st.t * 0.5 + i));
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r); rg.addColorStop(0, col + '55'); rg.addColorStop(1, col + '00');
        g.globalAlpha = ((light ? 0.16 : 0.2) + P * 0.18) * 2.2; g.fillStyle = rg; g.fillRect(0, 0, W, H);
      }); g.globalAlpha = 1;
    };
    const stars = () => {
      if (!st.stars.length) st.stars = Array.from({ length: 70 }, () => ({ x: rnd(), y: rnd(), z: 0.2 + rnd() * 0.8, tw: rnd() * 6 }));
      g.fillStyle = ink;
      for (const s of st.stars) {
        s.y += speed * s.z * dt * 60; if (s.y > 1) { s.y = 0; s.x = rnd(); }
        g.globalAlpha = (0.15 + 0.5 * Math.abs(Math.sin(st.t * 1.5 + s.tw))) * s.z * (0.6 + P);
        const sz = 0.8 + s.z * 1.8; g.fillRect(s.x * W, s.y * H, sz, sz * (1 + speed * 60));
      } g.globalAlpha = 1;
    };
    const warp = () => { // starfield flying outward from the centre
      if (st.warp?.length !== 90) st.warp = Array.from({ length: 90 }, () => ({ a: rnd() * 6.283, r: rnd(), s: 0.3 + rnd() }));
      const cx = W / 2, cy = H * 0.55, R = Math.hypot(W, H) / 2; g.lineCap = 'round';
      for (const s of st.warp) {
        const prev = s.r; s.r += dt * (0.12 + speed * 14) * s.s * (1 + P); if (s.r > 1) { s.r = 0; s.a = rnd() * 6.283; continue; }
        const x1 = cx + Math.cos(s.a) * prev * prev * R, y1 = cy + Math.sin(s.a) * prev * prev * R, x2 = cx + Math.cos(s.a) * s.r * s.r * R, y2 = cy + Math.sin(s.a) * s.r * s.r * R;
        g.strokeStyle = cols[((s.s * 7) | 0) % 3]; g.globalAlpha = Math.min(1, s.r * 1.4) * (light ? 0.5 : 0.8); g.lineWidth = 0.6 + s.r * 2.4; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      } g.globalAlpha = 1;
    };
    const synth = () => { // retro sun + perspective grid scrolling toward you
      const hy = H * 0.55; const sg = g.createLinearGradient(0, hy - H * 0.35, 0, hy); sg.addColorStop(0, this.opts.colors[0] + 'cc'); sg.addColorStop(1, this.opts.colors[3] + '88');
      g.fillStyle = sg; g.globalAlpha = 0.55 + P * 0.25; g.beginPath(); g.arc(W / 2, hy, H * 0.3, Math.PI, 0); g.fill();
      g.globalAlpha = 1; g.strokeStyle = accent; g.lineWidth = 1;
      const off = (st.t * (0.25 + speed * 10)) % 1;
      for (let i = 0; i < 12; i++) { const p = ((i + off) / 12) ** 2.2, y = hy + p * (H - hy); g.globalAlpha = 0.15 + p * 0.5 + P * 0.15; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let i = -10; i <= 10; i++) { g.globalAlpha = 0.25; g.beginPath(); g.moveTo(W / 2 + i * 8, hy); g.lineTo(W / 2 + i * W * 0.11, H); g.stroke(); } g.globalAlpha = 1;
    };
    const waves = () => {
      for (let k = 0; k < 4; k++) {
        const amp = H * (0.04 + 0.03 * k) * (1 + P * 1.2), base = H * (0.55 + k * 0.1);
        g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, base + Math.sin(x * 0.012 * (1 + k * 0.3) + st.t * (0.6 + k * 0.35)) * amp + Math.sin(x * 0.005 + st.t * 0.4) * amp * 0.6);
        g.lineTo(W, H); g.closePath(); g.fillStyle = cols[k % 3] + (light ? '22' : '2e'); g.fill();
      }
    };
    const flies = () => {
      if (st.flies.length < 46) st.flies = Array.from({ length: 46 }, () => ({ x: rnd(), y: rnd(), p: rnd() * 6, s: 0.02 + rnd() * 0.05, c: (rnd() * 3) | 0 }));
      for (const f of st.flies) {
        f.x += Math.cos(st.t * 0.4 + f.p) * f.s * dt; f.y += Math.sin(st.t * 0.5 + f.p * 1.7) * f.s * dt - speed * 0.12 * dt; if (f.y < -0.05) f.y = 1.05; f.x = (f.x + 1) % 1;
        const a = (0.35 + 0.5 * Math.abs(Math.sin(st.t * 1.2 + f.p))) * (0.6 + P * 0.8), r = 3 + P * 4;
        const rg = g.createRadialGradient(f.x * W, f.y * H, 0, f.x * W, f.y * H, r * 3); rg.addColorStop(0, cols[f.c] + 'cc'); rg.addColorStop(1, cols[f.c] + '00');
        g.globalAlpha = Math.min(1, a); g.fillStyle = rg; g.fillRect(f.x * W - r * 3, f.y * H - r * 3, r * 6, r * 6);
      } g.globalAlpha = 1;
    };
    const notes = () => {
      if (st.notes.length < 22) st.notes = Array.from({ length: 22 }, () => ({ x: rnd(), y: rnd(), s: 0.03 + rnd() * 0.06, z: 14 + rnd() * 26, g: rnd() < 0.5 ? '♪' : '♫', p: rnd() * 6, c: (rnd() * 3) | 0 }));
      g.textAlign = 'center';
      for (const n of st.notes) {
        n.y -= (n.s + speed * 0.6) * dt * (1 + P); if (n.y < -0.1) { n.y = 1.1; n.x = rnd(); }
        g.globalAlpha = (light ? 0.22 : 0.3) + P * 0.25; g.fillStyle = cols[n.c]; g.font = `${n.z * (1 + P * 0.25)}px serif`;
        g.fillText(n.g, (n.x + Math.sin(st.t * 0.8 + n.p) * 0.03) * W, n.y * H);
      } g.globalAlpha = 1;
    };
    const eq = () => { // equalizer bars; hits kick the bar nearest the struck key
      const n = Math.max(16, Math.floor(W / 22)); if (st.bars.length !== n) st.bars = new Array(n).fill(0);
      if (this.lastHitX != null) { const i = Math.min(n - 1, Math.floor((this.lastHitX / W) * n)); for (let d = -2; d <= 2; d++) if (st.bars[i + d] !== undefined) st.bars[i + d] = Math.max(st.bars[i + d], 1 - Math.abs(d) * 0.25); this.lastHitX = null; }
      const w = W / n;
      for (let i = 0; i < n; i++) {
        st.bars[i] = Math.max(0.04 + 0.03 * Math.sin(st.t * 2 + i), st.bars[i] - dt * 0.9);
        const h = st.bars[i] * H * 0.7; g.fillStyle = cols[i % 3]; g.globalAlpha = 0.28 + st.bars[i] * 0.4; g.fillRect(i * w + 2, H - h, w - 4, h);
      } g.globalAlpha = 1;
    };
    const layers = { aurora: [aurora, stars], stars: [stars], warp: [aurora, warp], synthwave: [synth], waves: [waves], fireflies: [aurora, flies], notes: [aurora, notes], equalizer: [eq], mix: [aurora, waves, flies, notes] };
    for (const fn of layers[style] || layers.aurora) fn();
  }

  fingerBadge(g, n, cx, cy, r) {
    g.save(); g.shadowBlur = 0; g.globalAlpha = 1;
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, Math.max(r, 7), 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(5,10,25,.7)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#0b1020'; g.font = `800 ${Math.max(10, r * 1.35)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), cx, cy + 0.5); g.restore();
  }

  label(e) { return this.opts.labels === 'finger' ? String(e.finger ?? '') : this.opts.labels === 'solfege' ? SOLFEGE[e.midi % 12] : NAMES[e.midi % 12]; }
  color(e) { return typeof e === 'object' && e.part === 'A' && !e.req ? ACCOMP_COLOR : this.scolor(typeof e === 'object' ? e.string : this.laneOf(e)); }

  down(m) { this.held.set(m, (this.held.get(m) || 0) + 1); this.onPress(m); }
  up(m) { const n = (this.held.get(m) || 1) - 1; if (n <= 0) { this.held.delete(m); this.onRelease(m); } else this.held.set(m, n); }
  /** Fingerboard position under the pointer -> midi (top row = step `base`, semitones going down). */
  keyAt(ev) {
    const r = this.c.getBoundingClientRect(); const x = ev.clientX - r.left, y = ev.clientY - r.top;
    if (y < this.hitY) return null;
    const lane = Math.floor((x - this.x0) / this.lw); if (lane < 0 || lane >= this.strings.length) return null;
    const row = Math.max(0, Math.min(ROWS - 1, Math.floor((y - this.hitY) / this.rowH)));
    return this.strings[lane].midi + this.base + row;
  }

  press(midi, ev) { this.pressed.set(midi, { until: performance.now() + 260, string: ev && typeof ev === 'object' ? ev.string : -1 }); }

  /** Hit effect at the struck key. grade scales intensity (perfect > good > bad). Style from opts.hitFx. */
  burst(midi, color, grade = 'perfect') {
    const lane = typeof midi === 'object' ? midi.string : this.laneOf(midi); const cxv = lane >= 0 ? this.laneX(lane) + this.lw / 2 : null;
    this.hitPulse = 1; if (cxv != null) this.lastHitX = cxv;
    if (!this.opts.vfx || cxv == null) return;
    const cx = cxv, y = this.hitY, kw = this.lw * 0.8;
    const k = grade === 'perfect' ? 1 : grade === 'good' ? 0.7 : 0.4; const rnd = Math.random;
    const palette = [color, this.opts.colors[3], this.opts.colors[0], '#ffffff', '#fbbf24'];
    const styles = { sparks: this.fxSparks, ripples: this.fxRipples, fireworks: this.fxFireworks, beam: this.fxBeam, confetti: this.fxConfetti, shockwave: this.fxShock, stars: this.fxStars };
    let pick = this.opts.hitFx || 'mix';
    if (pick === 'off') return;
    if (pick === 'mix') { const all = Object.keys(styles); pick = grade === 'perfect' ? 'combo' : all[(rnd() * all.length) | 0]; }
    const run = (name) => styles[name].call(this, cx, y, kw, color, k, palette);
    if (pick === 'combo') { run('ripples'); run('sparks'); run('beam'); if (rnd() < 0.5) run('stars'); } else run(pick);
  }

  fxSparks(cx, y, kw, color, k) {
    for (let i = 0; i < 10 + 22 * k; i++) {
      const a = Math.random() * Math.PI * 2, s = 40 + Math.random() * 170 * (0.6 + k);
      this.parts.push({ x: cx, y, vx: Math.cos(a) * s, vy: -Math.abs(Math.sin(a)) * s - 40, life: 0.7 + Math.random() * 0.4, age: 0, color, size: 3 });
    }
  }
  fxRipples(cx, y, kw, color, k) {
    for (let i = 0; i < 2; i++) this.fx.push({ kind: 'ring', x: cx, y, age: -i * 0.12, life: 0.75, r: 50 + 70 * k, color, w: 3 });
  }
  fxFireworks(cx, y, kw, color, k, pal) {
    const bx = cx + (Math.random() - 0.5) * 40, by = y - 70 - Math.random() * 90 * k, n = 18 + 18 * k;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, s = 70 + Math.random() * 90 * (0.6 + k);
      this.parts.push({ x: bx, y: by, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.9 + Math.random() * 0.3, age: 0, color: pal[i % pal.length], size: 2.4, trail: true, grav: 140 });
    }
    this.fx.push({ kind: 'flash', x: bx, y: by, age: 0, life: 0.25, r: 36 + 30 * k, color });
  }
  fxBeam(cx, y, kw, color, k) { this.fx.push({ kind: 'beam', x: cx, y, w: kw * (0.9 + 0.5 * k), age: 0, life: 0.55, h: y * (0.55 + 0.45 * k), color }); }
  fxConfetti(cx, y, kw, color, k, pal) {
    for (let i = 0; i < 12 + 22 * k; i++) {
      this.parts.push({ x: cx + (Math.random() - 0.5) * 30, y: y - 10, vx: (Math.random() - 0.5) * 220, vy: -140 - Math.random() * 260 * (0.6 + k), life: 1.4 + Math.random() * 0.6, age: 0, color: pal[(Math.random() * pal.length) | 0], size: 5, rect: true, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12, grav: 420 });
    }
  }
  fxShock(cx, y, kw, color, k) { this.fx.push({ kind: 'shock', x: cx, y, age: 0, life: 0.5, color, k }); }
  fxStars(cx, y, kw, color, k) {
    for (let i = 0; i < 4 + 6 * k; i++) {
      this.parts.push({ x: cx + (Math.random() - 0.5) * 24, y, vx: (Math.random() - 0.5) * 90, vy: -90 - Math.random() * 150, life: 1 + Math.random() * 0.4, age: 0, color, size: 7 + Math.random() * 5, star: true, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 5, grav: 60 });
    }
  }
  /** Combo milestone: big banner + full-width shockwave. */
  milestone(combo) {
    this.fx.push({ kind: 'shock', x: this.W / 2, y: this.hitY, age: 0, life: 0.7, color: this.opts.colors[3], k: 1.5 });
    this.fx.push({ kind: 'banner', text: `${combo} COMBO!`, age: 0, life: 1.1, color: '#fbbf24' });
  }
  /** Missed note: a red flash on the hit line. */
  missFx(t) { const cx = this.cx(t); if (this.opts.vfx && cx != null) this.fx.push({ kind: 'miss', x: cx, y: this.hitY, age: 0, life: 0.35, w: this.lw * 0.8 }); }

  pop(text, t, color) {
    this.pops.push({ text, x: this.cx(t) ?? this.W / 2, y: this.hitY - 20, age: 0, color });
  }

  draw(dt) {
    const g = this.g, p = this.p; if (!this.W || !p.sheet) return;
    g.clearRect(0, 0, this.W, this.H);
    const css = getComputedStyle(document.documentElement);
    const bg = css.getPropertyValue('--stage').trim() || '#0b1020';
    const grad = g.createLinearGradient(0, 0, 0, this.hitY); grad.addColorStop(0, bg); grad.addColorStop(1, css.getPropertyValue('--stage2').trim() || '#121a33');
    g.fillStyle = grad; g.fillRect(0, 0, this.W, this.hitY);
    if (this.opts.bg) this.drawBackground(g, dt, css);
    // string lines + lane dividers
    this.strings.forEach((s, i) => {
      const x = this.laneX(i) + this.lw / 2; g.strokeStyle = this.scolor(i) + '55'; g.lineWidth = 1 + (this.strings.length - i) * 0.4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, this.hitY); g.stroke();
      g.strokeStyle = 'rgba(128,150,200,.12)'; g.lineWidth = 1; const lx = this.laneX(i); g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, this.hitY); g.stroke();
    });
    { const lx = this.laneX(this.strings.length); g.strokeStyle = 'rgba(128,150,200,.12)'; g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, this.hitY); g.stroke(); }
    const ppb = this.hitY / p.settings.lookahead;
    // notes
    for (const pass of [false, true]) for (const e of p.events) { // accompaniment (ghost bars) first, the part you play on top
      if (!!e.req !== pass || e.string == null || e.string < 0) continue;
      const bottom = this.hitY - (e.t - p.pos) * ppb; const top = bottom - Math.max(e.d * ppb, 14);
      if (top > this.hitY || bottom < -10) continue;
      if (e.state === 'hit' || e.state === 'auto') { if (bottom < this.hitY + 4 && p.pos > e.t + e.d) continue; }
      const ghost = !e.req; const w = this.lw * (ghost ? 0.26 : 0.8); const x = this.laneX(e.string) + (this.lw - w) / 2;
      const col = this.color(e); const b = Math.min(bottom, this.hitY); const h = b - top;
      g.globalAlpha = e.state === 'missed' ? 0.4 : e.req ? 1 : 0.32;
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = e.req ? 12 : 0;
      g.beginPath(); g.roundRect(x, top, w, Math.max(h, 4), 6); g.fill(); g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.stroke(); // outline keeps dimmed notes readable on dark backgrounds
      const fin = !ghost && this.opts.fingers && e.finger > 0 && h > 14;
      if (!ghost && this.opts.labels !== 'off' && h > 16 && !(fin && h < 34)) {
        g.fillStyle = 'rgba(5,10,25,.9)'; g.font = `700 ${Math.min(16, w * 0.35)}px system-ui`; g.textAlign = 'center';
        g.fillText(this.label(e), x + w / 2, b - 5);
      }
      if (fin) this.fingerBadge(g, e.finger, x + w / 2, Math.min(top + 12, b - 11), 10);
      if (e.lyric && top > 14) { g.fillStyle = css.getPropertyValue('--text').trim() || '#fff'; g.font = '600 13px system-ui'; g.textAlign = 'center'; g.fillText(e.lyric, x + w / 2, top - 5); }
      g.globalAlpha = 1;
    }
    // hit line glow
    g.fillStyle = p.waiting ? 'rgba(250,204,21,.9)' : (css.getPropertyValue('--accent').trim() || '#22d3ee');
    g.fillRect(0, this.hitY - 2, this.W, 2);
    // fingerboard: one lane per string, row r = step base + r, open string on the top row at base 0
    const now = performance.now(), base = this.base;
    const wants = p.waiting ? p.events.filter((e) => e.req && e.state === 'pending' && Math.abs(e.t - p.pos) < 0.02 && e.string >= 0) : [];
    this.strings.forEach((s, i) => {
      const lx = this.laneX(i), lw = this.lw;
      g.fillStyle = '#17110d'; g.fillRect(lx, this.hitY, lw, this.kh); // ebony
      g.strokeStyle = 'rgba(203,213,225,.07)'; g.lineWidth = 1;
      for (let r = 1; r < ROWS; r++) { const y = this.hitY + r * this.rowH; g.beginPath(); g.moveTo(lx, y); g.lineTo(lx + lw, y); g.stroke(); } // faint semitone guides
      if (base === 0) { g.fillStyle = 'rgba(241,245,249,.9)'; g.fillRect(lx, this.hitY, lw, 3); } // nut
      for (const [off, fin] of HINTS) { // finger markers of the hand frame at the shown position (first position when base = 0)
        const row = 2 + off; if (row >= ROWS) continue; const y = this.hitY + (row + 0.5) * this.rowH;
        g.fillStyle = 'rgba(241,245,249,.11)'; g.beginPath(); g.arc(lx + lw * 0.16, y, Math.min(7, this.rowH * 0.34), 0, 6.2832); g.fill();
        g.fillStyle = 'rgba(241,245,249,.4)'; g.font = `700 ${Math.min(10, this.rowH * 0.5)}px system-ui`; g.textAlign = 'center'; g.fillText(String(fin), lx + lw * 0.16, y + 3);
      }
      const sx = lx + lw / 2; g.strokeStyle = this.scolor(i); g.lineWidth = 2 + (this.strings.length - i) * 0.6; g.beginPath(); g.moveTo(sx, this.hitY); g.lineTo(sx, this.hitY + this.kh); g.stroke(); // the string
      // lit step: pressed / held, or the note the lesson is waiting for
      const lit = (row, color) => { const y = this.hitY + row * this.rowH; g.fillStyle = color + 'cc'; g.beginPath(); g.roundRect(lx + 4, y + 1, lw - 8, this.rowH - 2, 4); g.fill(); };
      for (let r = 0; r < ROWS; r++) {
        const m = s.midi + base + r; const pr = this.pressed.get(m);
        if (this.held.has(m) || (pr && pr.until > now && (pr.string < 0 || pr.string === i))) lit(r, this.scolor(i));
      }
      for (const w of wants) if (w.string === i && w.step >= base && w.step < base + ROWS) lit(w.step - base, this.scolor(i));
      g.textAlign = 'center'; g.font = `800 ${Math.min(13, this.rowH * 0.8)}px system-ui`;
      g.fillStyle = 'rgba(241,245,249,.95)'; g.fillText(s.name, sx, this.hitY + this.rowH * 0.78);
      const hi = wants.find((w) => w.string === i && w.step >= base + ROWS), lo = wants.find((w) => w.string === i && w.step < base);
      if (hi) { g.fillStyle = this.scolor(i); g.font = '800 13px system-ui'; g.fillText('P' + hi.pos + ' ▼', sx, this.H - 6); }
      else if (lo) { g.fillStyle = this.scolor(i); g.font = '800 13px system-ui'; g.fillText('P' + lo.pos + ' ▲', sx, this.hitY + this.rowH * 0.78 + 14); }
      if (this.opts.fingers) { const w = wants.find((q) => q.string === i && q.step >= base && q.step < base + ROWS && q.finger > 0); if (w) this.fingerBadge(g, w.finger, lx + lw * 0.5, this.hitY + (w.step - base + 0.5) * this.rowH, Math.min(9, this.rowH * 0.45)); }
    });
    g.textAlign = 'right'; g.font = '600 10px system-ui'; g.fillStyle = 'rgba(148,163,184,.9)';
    for (let r = 1; r < ROWS; r++) if ((base + r) % 2 === 0) g.fillText(String(base + r), this.laneX(0) - 4, this.hitY + (r + 0.5) * this.rowH + 3); // semitone step numbers
    // particles (sparks, confetti, stars, firework trails)
    for (const q of this.parts) { q.age += dt; q.px = q.x; q.py = q.y; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.grav ?? 360) * dt; if (q.spin) q.rot += q.spin * dt; }
    this.parts = this.parts.filter((q) => q.age < q.life);
    for (const q of this.parts) {
      g.globalAlpha = Math.max(0, 1 - q.age / q.life); g.fillStyle = q.color; g.strokeStyle = q.color;
      if (q.trail) { g.lineWidth = q.size; g.beginPath(); g.moveTo(q.px, q.py); g.lineTo(q.x, q.y); g.stroke(); }
      else if (q.star) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? q.size * 0.45 : q.size; const an = (i / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); } g.closePath(); g.fill(); g.restore(); }
      else if (q.rect) { g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.fillRect(-q.size / 2, -q.size / 4, q.size, q.size / 2); g.restore(); }
      else g.fillRect(q.x, q.y, q.size || 3, q.size || 3);
    }
    g.globalAlpha = 1;
    // shaped effects: rings, beams, shockwaves, flashes, banners, misses
    for (const f of this.fx) f.age += dt;
    this.fx = this.fx.filter((f) => f.age < f.life);
    for (const f of this.fx) {
      if (f.age < 0) continue; const p = f.age / f.life, ease = 1 - (1 - p) * (1 - p);
      if (f.kind === 'ring') { g.globalAlpha = 1 - p; g.strokeStyle = f.color; g.lineWidth = f.w * (1 - p) + 1; g.beginPath(); g.arc(f.x, f.y, f.r * ease, 0, Math.PI * 2); g.stroke(); }
      else if (f.kind === 'beam') { const gr = g.createLinearGradient(0, f.y, 0, f.y - f.h); gr.addColorStop(0, f.color + 'ee'); gr.addColorStop(1, f.color + '00'); g.globalAlpha = (1 - p) * 0.9; g.fillStyle = gr; g.fillRect(f.x - f.w / 2, f.y - f.h, f.w, f.h); }
      else if (f.kind === 'shock') { const half = (f.k >= 1.5 ? this.W : 260 * f.k) * ease; const gr = g.createLinearGradient(f.x - half, 0, f.x + half, 0); gr.addColorStop(0, f.color + '00'); gr.addColorStop(0.5, f.color + 'ff'); gr.addColorStop(1, f.color + '00'); g.globalAlpha = 1 - p; g.fillStyle = gr; g.fillRect(f.x - half, f.y - 3 - 6 * (1 - p), half * 2, 6 + 6 * (1 - p)); }
      else if (f.kind === 'flash') { const rg = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); rg.addColorStop(0, '#ffffffcc'); rg.addColorStop(1, f.color + '00'); g.globalAlpha = 1 - p; g.fillStyle = rg; g.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
      else if (f.kind === 'banner') { g.globalAlpha = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8; g.fillStyle = f.color; g.textAlign = 'center'; g.font = `800 ${28 + 18 * (1 - p)}px system-ui`; g.shadowColor = f.color; g.shadowBlur = 18; g.fillText(f.text, this.W / 2, this.hitY * 0.42 - 20 * p); g.shadowBlur = 0; }
      else if (f.kind === 'miss') { g.globalAlpha = (1 - p) * 0.9; g.fillStyle = '#f87171'; g.fillRect(f.x - f.w / 2, f.y - 4, f.w, 4 + 10 * p); }
    }
    g.globalAlpha = 1;
    for (const q of this.pops) { q.age += dt; q.y -= 40 * dt; }
    this.pops = this.pops.filter((q) => q.age < 0.9);
    g.textAlign = 'center'; g.font = '700 16px system-ui';
    for (const q of this.pops) { g.globalAlpha = 1 - q.age / 0.9; g.fillStyle = q.color; g.fillText(q.text, q.x, q.y); }
    g.globalAlpha = 1;
  }
}
