// Audio -> notes: a dependency-free, offline "beta" transcriber for clean solo viola recordings (one note at a time).
// Method: a YIN pitch tracker on overlapping windows (an FFT bin is wider than a semitone gap in the low register, YIN measures the period instead),
// a median filter against octave flicker, then note segmentation with re-strike detection from the loudness envelope.
// Monophonic by design: double stops and dense mixes need cleanup in the editor.
import { detectPitch } from '../mic/detect.js';
import { finalizeLesson } from './lesson.js';
import { levelOf } from './midi.js';

/** Mono samples (Float32Array) -> [{t,d,midi}] in seconds. Async + yields so the UI stays alive. */
export async function transcribe(x, sr, o = {}) {
  const win = o.window || 4096, hop = o.hop || 512, lo = o.lo ?? 48, hi = o.hi ?? 96; // the viola tops out at A6 (93); a little headroom
  const frames = Math.max(0, Math.floor((x.length - win) / hop) + 1);
  const rms = new Float32Array(frames), raw = new Array(frames).fill(null);
  const energy = (off, len) => { let e = 0; for (let i = off; i < off + len; i++) e += x[i] * x[i]; return Math.sqrt(e / len); };
  let loud = 0; for (let f = 0; f < frames; f++) { rms[f] = energy(f * hop + win - hop * 2, hop * 2); loud = Math.max(loud, rms[f]); }
  const gate = loud * (o.gate ?? Math.pow(10, -(o.rel ?? 38) / 20)); // notes quieter than this (relative to the loudest) are ignored
  const clarityMin = o.clarity ?? 0.6;
  for (let f = 0; f < frames; f++) {
    if (rms[f] > gate) {
      const r = detectPitch(x.subarray(f * hop, f * hop + win), sr, { minHz: 120, maxHz: 1900, threshold: 0.15 });
      if (r && r.clarity >= clarityMin && r.midi >= lo - 1 && r.midi <= hi) raw[f] = r.midi;
    }
    if (f % 150 === 0) { o.onProgress?.(f / frames); await new Promise((res) => setTimeout(res, 0)); }
  }
  // 3-frame median: removes one-frame octave / neighbour flicker
  const med = raw.map((m, f) => { const w = [raw[f - 1], m, raw[f + 1]].filter((v) => v != null).sort((p, q) => p - q); return m == null ? null : w.length < 2 ? m : w[w.length >> 1]; });
  const t0 = (f) => (f * hop + win * 0.62) / sr; // a window "sees" a note once ~40% of it is inside: the onset sits near the window start + 0.62 * window
  const notes = []; let cur = null;
  const close = (f) => { if (!cur) return; const d = ((f * hop + win * 0.3) / sr) - cur.t; if (f - cur.f >= (o.minFrames ?? 3) && d >= (o.minDur ?? 0.08)) notes.push({ t: cur.t, d, midi: cur.midi }); cur = null; };
  let miss = 0;
  for (let f = 0; f < frames; f++) {
    const m = med[f];
    if (m == null) { if (cur && ++miss >= (o.gap ?? 3)) { close(f - miss + 1); miss = 0; } continue; }
    miss = 0;
    const restruck = cur && m === cur.midi && f - cur.last <= 2 && rms[f] > rms[Math.max(0, f - 3)] * (o.restrike ?? 1.8) && f - cur.f > 6;
    if (cur && (m !== cur.midi || restruck)) { close(f); }
    if (!cur) cur = { f, t: Math.max(0, t0(f) - (hop * 2) / sr), midi: m, last: f }; else cur.last = f;
  }
  close(frames);
  o.onProgress?.(1);
  return notes.sort((p, q) => p.t - q.t || p.midi - q.midi);
}

/** Guess a tempo by how well onsets align to an eighth-note grid (50-160 BPM). */
export function guessBpm(notes) {
  if (notes.length < 4) return 100;
  let best = 100, bs = -1;
  for (let bpm = 50; bpm <= 160; bpm++) {
    let s = 0; for (const n of notes) s += Math.cos(4 * Math.PI * ((n.t * bpm) / 60));
    s /= notes.length; s *= 1 - Math.abs(bpm - 100) / 400; // mild preference for common tempos
    if (s > bs) { bs = s; best = bpm; }
  }
  return best;
}

/** Seconds-based notes -> lesson (quantized to 1/8 beat). */
export function notesToLesson(notes, bpm, meta = {}) {
  const q = (b) => Math.round(b * 8) / 8; const B = [], K = [];
  for (const n of notes) {
    const t = q((n.t * bpm) / 60), d = Math.max(0.125, q((n.d * bpm) / 60));
    B.push({ t, d: d * 0.98, midi: n.midi });
  }
  const tracks = []; if (B.length) tracks.push({ part: 'V', role: 'violaline', notes: B }); if (K.length) tracks.push({ part: 'A', role: 'accomp', notes: K });
  const l = finalizeLesson({ id: '', title: meta.title || 'Transcribed recording', composer: meta.composer || '', genre: 'other', level: 'intermediate', bpm, key: '', timeSig: [4, 4], tracks, license: meta.license || 'Personal use', source: meta.source || 'Transcribed from audio', creator: meta.creator || '' });
  l.level = l.noteCount ? levelOf(l) : 'beginner';
  return l;
}

/** Stereo -> mono. center cancel (L-R) suppresses centered vocals (and a centered solo!), so it is optional. */
export function toMono(buffer, centerCancel = false) {
  const L = buffer.getChannelData(0), R = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : L; const out = new Float32Array(L.length);
  for (let i = 0; i < L.length; i++) out[i] = centerCancel && R !== L ? (L[i] - R[i]) * 0.5 : (L[i] + R[i]) * 0.5;
  return out;
}
