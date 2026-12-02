// Pure note detection on an FFT magnitude spectrum (dB). Shared by the mic and the tests.
// Design (see docs/GUIDELINES.md): we do not free-transcribe; we check each candidate MIDI note's
// fundamental against the local noise floor. Works for chords, no pitch-tracking state needed.
export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);

function median(arr) {
  const a = Array.from(arr).sort((x, y) => x - y);
  return a[a.length >> 1];
}

/**
 * @param {Float32Array} db  frequency data in dB (AnalyserNode.getFloatFrequencyData)
 * @param {number} sampleRate
 * @param {number} fftSize
 * @param {number[]} midis candidate notes
 * @param {{minDb?:number, prominence?:number}} opt  sensitivity (lower minDb / prominence = more sensitive)
 * @returns {Map<number, number>} active midi -> peak dB
 */
export function detectNotes(db, sampleRate, fftSize, midis, opt = {}) {
  const minDb = opt.minDb ?? -80;
  const prom = opt.prominence ?? 14;
  // Notes the lesson is waiting for get a lower bar (we only have to confirm them, not discover them): in a real double stop the
  // partials of the other string, room reverb and a quiet note all push a genuine note below the free-detection threshold.
  const expected = opt.expected instanceof Set ? opt.expected : null;
  const binHz = sampleRate / fftSize;
  const cand = new Map();
  for (const m of midis) {
    const f = midiToFreq(m);
    const lo = Math.max(1, Math.floor((f * 2 ** (-0.45 / 12)) / binHz));
    const hi = Math.min(db.length - 2, Math.ceil((f * 2 ** (0.45 / 12)) / binHz));
    if (hi < lo) continue;
    let peak = -Infinity;
    for (let i = lo; i <= hi; i++) if (db[i] > peak) peak = db[i];
    const wlo = Math.max(1, Math.floor((f * 2 ** (-4 / 12)) / binHz));
    const whi = Math.min(db.length - 2, Math.ceil((f * 2 ** (4 / 12)) / binHz));
    const floor = median(db.subarray(wlo, whi + 1));
    const exp = expected?.has(m);
    if (peak > (exp ? minDb - 8 : minDb) && peak - floor > (exp ? prom * 0.6 : prom)) cand.set(m, peak);
  }
  // Suppress octave-above ghosts: the 2nd partial of a low note lands on the note one octave up. An *expected* octave
  // (a double-stop octave) is only dropped when it is far weaker than the note below (a true partial is ~10+ dB down).
  const out = new Map();
  for (const [m, p] of cand) {
    const below = cand.get(m - 12);
    if (below !== undefined && p < below - (expected?.has(m) ? 12 : 4)) continue;
    out.set(m, p);
  }
  return out;
}

export const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);

/**
 * Monophonic pitch tracker (YIN) for the viola: autocorrelation sees the *period*, so it stays steady on a bowed tone with strong
 * overtones where an FFT peak picker would jump to a harmonic. The signal is averaged down to ~12 kHz first
 * (a viola note is < 1.8 kHz), which keeps this cheap enough to run every animation frame.
 * @param {Float32Array} buf time-domain samples (newest last)
 * @returns {{freq:number, midi:number, clarity:number}|null}  clarity 0..1 (1 = perfectly periodic); null when nothing periodic was found
 */
export function detectPitch(buf, sampleRate, { minHz = 120, maxHz = 1900, threshold = 0.15, window = 4096 } = {}) {
  const dec = Math.max(1, Math.round(sampleRate / 12000)); const sr = sampleRate / dec;
  const start = Math.max(0, buf.length - window); const n = Math.floor((buf.length - start) / dec);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < dec; k++) s += buf[start + i * dec + k]; x[i] = s / dec; }
  const maxTau = Math.min(Math.floor(sr / minHz), (n >> 1) - 1), minTau = Math.max(2, Math.floor(sr / maxHz));
  if (maxTau <= minTau + 2) return null;
  const W = n - maxTau; const d = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) { let s = 0; for (let j = 0; j < W; j++) { const diff = x[j] - x[j + tau]; s += diff * diff; } d[tau] = s; }
  let run = 0; const dn = new Float32Array(maxTau + 1); dn[0] = 1; // cumulative mean normalised difference
  for (let tau = 1; tau <= maxTau; tau++) { run += d[tau]; dn[tau] = run > 0 ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = minTau; t < maxTau; t++) if (dn[t] < threshold) { while (t + 1 < maxTau && dn[t + 1] < dn[t]) t++; tau = t; break; }
  if (tau < 0) return null;
  const a = dn[tau - 1], b = dn[tau], c = dn[tau + 1] ?? dn[tau]; const den = a - 2 * b + c; // parabolic interpolation for sub-sample accuracy
  const shift = den ? (a - c) / (2 * den) : 0; const freq = sr / (tau + shift);
  return { freq, midi: Math.round(freqToMidi(freq)), clarity: Math.max(0, 1 - dn[tau]) };
}
