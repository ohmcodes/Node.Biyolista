// Minimal Standard MIDI File reader + conversion to Node.Biyolista lesson JSON. No dependencies.
import { NOTE_MIN, NOTE_MAX } from './lesson.js';
// Shared by the harvester and (later) the in-app MIDI import.

export function parseMidi(buf) {
  const u = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  let p = 0;
  const tag = () => { const s = String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3]); p += 4; return s; };
  if (tag() !== 'MThd') throw new Error('Not a MIDI file');
  const hlen = dv.getUint32(p); p += 4;
  const ntrks = dv.getUint16(p + 2); const division = dv.getUint16(p + 4); p += hlen;
  if (division & 0x8000) throw new Error('SMPTE timing unsupported');
  const tempos = []; const tracks = [];
  for (let t = 0; t < ntrks && p < u.length; t++) {
    if (tag() !== 'MTrk') break;
    const len = dv.getUint32(p); p += 4; const end = p + len;
    let tick = 0, run = 0; const on = new Map(); const notes = []; let name = '';
    const vlq = () => { let v = 0, b; do { b = u[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
    while (p < end) {
      tick += vlq();
      let st = u[p];
      if (st & 0x80) { p++; if (st < 0xf0) run = st; } else st = run;
      if (st === 0xff) {
        const type = u[p++]; const l = vlq();
        if (type === 0x51 && l === 3) tempos.push({ tick, uspq: (u[p] << 16) | (u[p + 1] << 8) | u[p + 2] });
        if (type === 0x03) name = String.fromCharCode(...u.subarray(p, p + l));
        p += l;
      } else if (st === 0xf0 || st === 0xf7) { p += vlq(); }
      else {
        const hi = st & 0xf0, ch = st & 0x0f;
        const a = u[p++]; const b = hi === 0xc0 || hi === 0xd0 ? 0 : u[p++];
        if (ch === 9) continue; // drums
        const key = ch * 128 + a;
        if (hi === 0x90 && b > 0) { if (!on.has(key)) on.set(key, tick); }
        else if (hi === 0x80 || (hi === 0x90 && b === 0)) {
          if (on.has(key)) { notes.push({ tick: on.get(key), dur: tick - on.get(key), midi: a }); on.delete(key); }
        }
      }
    }
    p = end;
    if (notes.length) tracks.push({ name, notes });
  }
  tempos.sort((a, b) => a.tick - b.tick);
  return { ppq: division, tempos, tracks };
}

const q = (x) => Math.round(x * 96) / 96;

/** Classify difficulty from note speed, range, and chord density. */
// Thresholds tuned on the first 145 Mutopia pieces (median: 7.4 notes/s, range 49, polyphony 1.9).
export function classifyLevel({ nps, range, polyphony }) {
  if (nps < 3.5 && range <= 40 && polyphony < 1.6) return 'beginner';
  if (nps < 6 && range <= 52 && polyphony < 2.2) return 'intermediate';
  if (nps < 10 && polyphony < 2.8) return 'advanced';
  return 'pro';
}

/** Hymns are all 4-part, so the generic rule calls every one "intermediate". Grade them by rhythm density (onsets per beat), how many voices each part plays, and range.
 *  Thresholds are the 25th / 85th percentile of the Open Hymnal set (score 2.25 / 2.65). */
export function hymnLevel(l) {
  const dens = (t) => { const m = new Map(); for (const n of t.notes) m.set(n.t, (m.get(n.t) || 0) + 1); return t.notes.length / Math.max(1, m.size); };
  const part = (h) => { const t = l.tracks.find((x) => x.part === h); return t ? dens(t) : 1; };
  const onsets = new Set(l.tracks.flatMap((t) => t.notes.map((n) => n.t))).size;
  const score = onsets / Math.max(1, l.duration) + (part('V') + part('A') - 2) * 0.8 + Math.max(0, l.maxMidi - l.minMidi - 28) * 0.05;
  return score < 2.25 ? 'beginner' : score < 2.65 ? 'intermediate' : 'advanced';
}

/** Recompute level from a stored lesson (used by harvest:reclassify after tuning). */
export function levelOf(l) {
  if (String(l.id || '').startsWith('openhymnal-')) return hymnLevel(l);
  const all = l.tracks.flatMap((t) => t.notes);
  const onsets = new Set(all.map((n) => n.t)).size;
  return classifyLevel({ nps: (all.length / l.duration) * (l.bpm / 60), range: l.maxMidi - l.minMidi, polyphony: all.length / onsets });
}

/** Octave-fold notes that fall off the viola (C3 .. A6 = 48..93) back onto it, so a line written an octave off still plays. */
export function fitRange(notes) {
  return notes.map((n) => { let m = n.midi; while (m > 93) m -= 12; while (m < 48) m += 12; return m === n.midi ? n : { ...n, midi: m }; });
}

/** parsed MIDI -> lesson. meta: {id,title,composer,genre,license,source,attribution,creator}. Returns null if unusable. */
export function midiToLesson(parsed, meta, { maxNotes = 5000 } = {}) {
  const uspq = parsed.tempos[0]?.uspq ?? 500000;
  const bpm = Math.round(Math.min(220, Math.max(30, 60000000 / uspq)));
  const tr = parsed.tracks.map((t) => ({ t, mean: t.notes.reduce((s, n) => s + n.midi, 0) / t.notes.length }));
  if (!tr.length) return null;
  // The viola line is the track whose median pitch is nearest D4 (62) inside 48..93, else the inner voice; everything else is accompaniment.
  // A single-track file is a solo line: all of it is the viola line, and fitRange() folds stray octaves into range.
  let bNotes = [], kNotes = [];
  if (tr.length === 1) {
    bNotes = tr[0].t.notes;
  } else {
    const med = (t) => { const a = t.notes.map((n) => n.midi).sort((x, y) => x - y); return a[a.length >> 1]; };
    const ok = tr.filter((x) => med(x.t) >= 48 && med(x.t) <= 93);
    let pick;
    if (ok.length) pick = ok.reduce((b, x) => (Math.abs(med(x.t) - 62) < Math.abs(med(b.t) - 62) ? x : b));
    else { const s = tr.slice().sort((a, b) => a.mean - b.mean); pick = s[s.length >> 1]; }
    tr.forEach((x) => (x === pick ? bNotes : kNotes).push(...x.t.notes));
  }
  const conv = (arr) => arr.map((n) => ({ t: q(n.tick / parsed.ppq), d: q(Math.max(n.dur, 1) / parsed.ppq * 0.98), midi: n.midi }))
    .filter((n) => n.d >= 0.03).sort((a, b) => a.t - b.t || a.midi - b.midi);
  const B = fitRange(conv(bNotes)), K = fitRange(conv(kNotes)).filter((n) => n.midi >= NOTE_MIN && n.midi <= NOTE_MAX);
  const all = [...B, ...K];
  if (all.length < 8 || all.length > maxNotes) return null;
  const duration = Math.max(...all.map((n) => n.t + n.d));
  const minMidi = Math.min(...all.map((n) => n.midi)), maxMidi = Math.max(...all.map((n) => n.midi));
  const onsets = new Set(all.map((n) => n.t)).size;
  const level = classifyLevel({ nps: (all.length / duration) * (bpm / 60), range: maxMidi - minMidi, polyphony: all.length / onsets });
  const tracks = [];
  if (B.length) tracks.push({ part: 'V', role: 'violaline', notes: B });
  if (K.length) tracks.push({ part: 'A', role: 'accomp', notes: K });
  return {
    ...meta, level, bpm, key: '', parts: tracks.map((t) => t.part), tracks,
    minMidi, maxMidi, duration: q(duration), noteCount: all.length, addedAt: new Date().toISOString(),
  };
}
