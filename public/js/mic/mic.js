import { detectPitch } from './detect.js';

/** Microphone listener: device picker (audio interface / USB-C / PC mic), viola pitch tracking (YIN, one note at a time), onsets, rhythm onsets. */
export class Mic {
  constructor() {
    this.ctx = null; this.stream = null; this.analyser = null; this.raf = 0;
    this.range = [48, 93];
    this.sens = 0.5; // 0 (strict) .. 1 (sensitive)
    this.onNote = () => {}; this.onOff = () => {}; this.onBeat = () => {}; this.onLevel = () => {};
    this.prev = new Map(); this.rmsAvg = 0.005; this.lastBeat = 0;
    this.active = new Map();
    this.expectedFn = null; // () => Set<midi> of notes the lesson is waiting for (lowers their detection bar)
    this.cur = null; this.curSince = 0; this.cand = null; this.candN = 0; this.frame = 0; // current sounding note, and the candidate that must repeat before it counts
  }

  static async devices() {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
  }

  async start(deviceId) {
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('The browser blocks the microphone on plain http://IP addresses. Open the https:// address instead (port ' + (Number(location.port) + 1) + ', accept the certificate warning once) or use localhost.');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: deviceId ? { exact: deviceId } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    await this.ctx.resume();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 8192; // time-domain window for the pitch tracker (YIN needs a few periods of the open C string)
    this.analyser.smoothingTimeConstant = 0.2;
    this.ctx.createMediaStreamSource(this.stream).connect(this.analyser);
        this.td = new Float32Array(this.analyser.fftSize);
    this.loop();
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
    this.ctx = this.stream = this.analyser = null;
    this.prev.clear(); this.cur = this.cand = null;
  }

  get running() { return !!this.analyser; }

  setRange(lo, hi) { this.range = [lo, hi]; }

  loop = () => {
    if (!this.analyser) return;
    const now = performance.now();
    this.analyser.getFloatTimeDomainData(this.td);
    // Level + rhythm onset from the most recent 1024 samples
    let s = 0;
    for (let i = this.td.length - 1024; i < this.td.length; i++) s += this.td[i] * this.td[i];
    const rms = Math.sqrt(s / 1024);
    this.onLevel(rms);
    const gate = 0.004 + (1 - this.sens) * 0.03;
    const attack = rms > gate && rms > this.rmsAvg * 2.4 && now - this.lastBeat > 120;
    if (attack) { this.lastBeat = now; this.onBeat(); }
    this.rmsAvg = this.rmsAvg * 0.92 + rms * 0.08;
    // Pitch: YIN every other frame (it is the expensive part), one note at a time. A note counts after 2 agreeing readings.
    if ((this.frame++ & 1) === 0 || attack) {
      let midi = null;
      if (rms > gate) {
        const r = detectPitch(this.td, this.ctx.sampleRate, { minHz: 120, maxHz: 1900, threshold: 0.2 - this.sens * 0.1 });
        if (r && r.clarity > 0.7 - this.sens * 0.25 && r.midi >= this.range[0] - 1 && r.midi <= this.range[1] + 12) {
          midi = r.midi;
          const exp = this.expectedFn?.(); // octave slips are common on a bowed string (2nd harmonic wins): accept the octave the lesson is waiting for
          if (exp && !exp.has(midi)) { for (const o of [12, -12, 24, -24]) if (exp.has(midi + o)) { midi += o; break; } }
        }
      }
      if (midi == null) { this.cand = null; this.candN = 0; if (this.cur != null) { this.onOff(this.cur, now); this.cur = null; } this.prev.clear(); this.active = this.prev; }
      else {
        if (midi === this.cand) this.candN++; else { this.cand = midi; this.candN = 1; }
        const restruck = attack && midi === this.cur && now - this.curSince > 140; // same note bowed again
        if (this.candN >= 2 && (midi !== this.cur || restruck)) {
          if (this.cur != null && this.cur !== midi) this.onOff(this.cur, now);
          this.cur = midi; this.curSince = now; this.onNote(midi, now);
        }
        this.prev = new Map(this.cur != null ? [[this.cur, 1]] : []); this.active = this.prev;
      }
    }
    this.raf = requestAnimationFrame(this.loop);
  };
}
