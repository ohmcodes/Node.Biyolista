import test from 'node:test';
import assert from 'node:assert/strict';
import { noteToMidi, parseTrack, compileSheet } from '../functions/notation.js';
import { detectNotes, midiToFreq } from '../public/js/mic/detect.js';
import src from '../scripts/sheets-src.js';

test('noteToMidi', () => {
  assert.equal(noteToMidi('C4'), 60); assert.equal(noteToMidi('A4'), 69); assert.equal(noteToMidi('F#3'), 54); assert.equal(noteToMidi('Bb2'), 46);
});

test('parseTrack handles chords, rests and fractions', () => {
  const n = parseTrack('C4:1 R:1 E4+G4:1/2');
  assert.deepEqual(n.map((x) => [x.t, x.midi]), [[0, 60], [2, 64], [2, 67]]);
});

test('all starter sheets compile with licenses', () => {
  for (const s of src) {
    const c = compileSheet(s);
    assert.ok(c.license && c.noteCount > 0, s.id);
    assert.ok(c.minMidi >= 48 && c.maxMidi <= 96, s.id);
    assert.ok(c.tracks.some((t) => t.part === 'V'), s.id + ' has a viola line');
  }
});

// Build a fake FFT spectrum (dB) with peaks at the given notes.
function spectrum(midis, sr = 48000, fft = 16384, level = -40) {
  const db = new Float32Array(fft / 2).fill(-110); const hz = sr / fft;
  for (const m of midis) { const i = Math.round(midiToFreq(m) / hz); db[i] = level; db[i - 1] = level - 20; db[i + 1] = level - 20; }
  return db;
}
const range = Array.from({ length: 49 }, (_, i) => 48 + i);

test('detects a single note', () => {
  const a = detectNotes(spectrum([60]), 48000, 16384, range);
  assert.deepEqual([...a.keys()], [60]);
});
test('detects a chord', () => {
  const a = detectNotes(spectrum([60, 64, 67]), 48000, 16384, range);
  assert.deepEqual([...a.keys()].sort(), [60, 64, 67]);
});
test('silence detects nothing', () => {
  assert.equal(detectNotes(new Float32Array(8192).fill(-110), 48000, 16384, range).size, 0);
});

import { engrave, printHtml } from '../public/js/editor/engrave.js';
import { validateLesson, finalizeLesson, nearestValue } from '../public/js/shared/lesson.js';

test('lesson validation + finalize', () => {
  const l = { title: 'x', level: 'beginner', bpm: 100, license: 'CC0', tracks: [{ part: 'V', notes: [{ t: 0, d: 1, midi: 60 }] }] };
  assert.equal(validateLesson(l), null);
  assert.ok(validateLesson({ ...l, bpm: 5 })); assert.ok(validateLesson({ ...l, tracks: [{ part: 'X', notes: [] }] }));
  const f = finalizeLesson(l); assert.deepEqual([f.minMidi, f.duration, f.noteCount], [60, 1, 1]);
  assert.equal(nearestValue(0.98), 1); assert.equal(nearestValue(1.47), 1.5);
});

test('engraver produces svg systems with notes and escapes text', () => {
  const l = { title: '<b>', composer: 'c', bpm: 90, level: 'beginner', license: 'CC0', timeSig: [4, 4],
    tracks: [{ part: 'V', notes: Array.from({ length: 10 }, (_, i) => ({ t: i, d: 1, midi: 60 + (i % 5), lyric: i === 0 ? 'a<' : undefined })) }, { part: 'A', notes: [{ t: 0, d: 4, midi: 48 }] }] };
  const sys = engrave(l); assert.equal(sys.length, 1);
  assert.ok(sys[0].startsWith('<svg') && (sys[0].match(/<ellipse/g) || []).length === 10);
  assert.ok(sys[0].includes('<path') && !sys[0].includes('>T</text>'), 'alto clef drawn as paths, no extra staff'); // viola line only: the accompaniment is not engraved
  const html = printHtml(l); assert.ok(!html.includes('<b>') && html.includes('&lt;b&gt;') && html.includes('a&lt;'));
});

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { liveIndex } from '../functions/notation.js';

test('liveIndex notices sheets another container adds to a shared volume', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'biyolista-idx-'));
  const sheet = (id) => JSON.stringify({ id, title: id, license: 'CC0', parts: ['V'], tracks: [{ part: 'V', notes: [] }] });
  fs.mkdirSync(path.join(dir, 'starter')); fs.writeFileSync(path.join(dir, 'starter', 'a.json'), sheet('a'));
  assert.equal(JSON.parse(liveIndex(dir)).count, 1);
  fs.mkdirSync(path.join(dir, 'live')); fs.writeFileSync(path.join(dir, 'live', 'b.json'), sheet('b'));   // appears like a harvester-written file
  assert.equal(JSON.parse(liveIndex(dir)).count, 2);
  fs.writeFileSync(path.join(dir, 'live', 'c.json'), sheet('c'));
  assert.equal(JSON.parse(liveIndex(dir)).count, 3);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('expected octave in a chord is kept, a lone octave ghost is not', () => {
  const db = spectrum([55, 67]); const i60 = Math.round(midiToFreq(67) / (48000 / 16384)); db[i60] = -52; // G4 is 12 dB under G3
  assert.ok(!detectNotes(db, 48000, 16384, range).has(67), 'free detection treats it as a harmonic ghost');
  assert.ok(detectNotes(db, 48000, 16384, range, { expected: new Set([55, 67]) }).has(67), 'expected octave is accepted');
});
test('a weak expected note is confirmed with a lower bar', () => {
  const db = spectrum([60, 64, 67], 48000, 16384, -62); // quiet chord
  const free = detectNotes(db, 48000, 16384, range, { minDb: -60, prominence: 22 });
  const hint = detectNotes(db, 48000, 16384, range, { minDb: -60, prominence: 22, expected: new Set([60, 64, 67]) });
  assert.ok(free.size < 3 && hint.size === 3, `free ${free.size}, hinted ${hint.size}`);
});

import { assignFingering, stringsFor, positions, STRINGS, fingerRange } from '../public/js/engine/fingering.js';
test('fingering: open strings, first-position scale gets fingers 1-4, double stop uses two strings, unplayable notes are flagged', () => {
  const run = (ms) => assignFingering(ms.map((midi, i) => ({ t: i, midi })));
  const open = run([48, 55, 62, 69]);
  assert.deepEqual(open.map((e) => [e.string, e.step, e.finger]), [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], 'open strings are step 0, finger 0');
  const scale = run([55, 57, 59, 60]); // G A B C on the G string, first position
  assert.ok(scale.every((e) => e.string === 1), 'one string, no needless crossings');
  assert.deepEqual(scale.map((e) => e.finger), [0, 1, 2, 3], 'open then fingers 1-3 in first position');
  assert.ok(scale.every((e) => e.finger >= 0 && e.finger <= 4));
  const dbl = assignFingering([{ t: 0, midi: 62 }, { t: 0, midi: 69 }]);
  assert.notEqual(dbl[0].string, dbl[1].string); assert.equal(dbl[0].midi - STRINGS[dbl[0].string].midi, dbl[0].step);
  assert.equal(assignFingering([{ t: 0, midi: 100 }])[0].string, -1, 'above the fingerboard');
  assert.equal(assignFingering([{ t: 0, midi: 62, s: 1, st: 7 }])[0].string, 1, 'explicit string wins');
  assert.equal(stringsFor(48).length, 4); assert.deepEqual(fingerRange(), [48, 93]);
  const p = positions(69); assert.ok(p.some((x) => x.s === 3 && x.st === 0), 'A4 = open A string'); assert.ok(p.some((x) => x.s === 2 && x.st === 7), 'A4 = D string step 7');
});

import { detectPitch } from '../public/js/mic/detect.js';
test('YIN pitch tracker: every open string, a missing fundamental, silence', () => {
  const tone = (f, sr, parts = [[1, 0.6], [2, 0.3], [3, 0.1]]) => new Float32Array(16384).map((_, i) => parts.reduce((a, [k, g]) => a + g * Math.sin(2 * Math.PI * f * k * i / sr), 0));
  for (const [m, sr] of [[48, 48000], [55, 44100], [62, 48000], [69, 44100], [84, 48000], [93, 48000]]) {
    const f = 440 * 2 ** ((m - 69) / 12); const r = detectPitch(tone(f, sr), sr); assert.equal(r?.midi, m, 'midi ' + m);
  }
  assert.equal(detectPitch(tone(130.81, 48000, [[2, 0.7], [3, 0.5]]), 48000).midi, 48, 'open C heard only through its harmonics (phone speaker / small mic)');
  assert.equal(detectPitch(new Float32Array(16384), 48000), null);
});

import { keySignature } from '../public/js/editor/engrave.js';
test('engrave: key signature, rests, beams, ties', () => {
  const R = (t, d, midi) => ({ t, d, midi });
  const sheet = { title: 't', bpm: 100, timeSig: [4, 4], tracks: [
    { part: 'V', notes: [R(0, 0.5, 55), R(0.5, 0.5, 57), R(1, 0.5, 59), R(1.5, 0.5, 54), R(2, 6, 62)] }, // F# => G major; last note crosses two barlines
    { part: 'A', notes: [R(0, 1, 55)] }] }; // accompaniment: not engraved
  assert.equal(keySignature(sheet), 1); assert.equal(keySignature({ ...sheet, key: 'F' }), -1);
  const svg = engrave(sheet)[0];
  assert.ok(svg.includes('♯'), 'key signature sharp'); assert.ok(svg.includes('stroke-width="3.6"'), 'beam');
  assert.ok(/Q[\d. ]+ [\d.]+ [\d. -]+/.test(svg), 'tie arc'); assert.ok(svg.includes('<rect'), 'rest');
  assert.ok(!/♯<\/text><text[^>]*>[^<]*<\/text>.*?F#/.test(svg));
  const flat = engrave({ ...sheet, tracks: [{ part: 'V', notes: [R(0, 1, 58), R(1, 1, 53), R(2, 1, 57), R(3, 1, 60)] }] })[0]; assert.ok(flat.includes('♭'));
  assert.deepEqual(engrave({ ...sheet, tracks: [] }), []);
});

import { hymnLevel, levelOf } from '../public/js/shared/midi.js';
test('hymn levels: sparse melody is beginner, dense 4-part is not', () => {
  const mk = (id, perOnset, step) => { const notes = (m) => Array.from({ length: 16 }, (_, i) => Array.from({ length: perOnset }, (_, k) => ({ t: i * step, d: step, midi: m + k * 4 }))).flat(); return { id, bpm: 88, duration: 16 * step, minMidi: 48, maxMidi: 72, tracks: [{ part: 'V', notes: notes(64) }, { part: 'A', notes: notes(48) }] }; };
  assert.equal(hymnLevel(mk('openhymnal-1', 1, 2)), 'beginner');
  assert.notEqual(hymnLevel(mk('openhymnal-2', 2, 0.5)), 'beginner');
  assert.equal(levelOf(mk('openhymnal-1', 1, 2)), 'beginner'); // levelOf routes hymns through hymnLevel
});
