import { Roll } from '../editor/roll.js';
import { printHtml } from '../editor/engrave.js';
import { blankLesson, finalizeLesson, validateLesson, GENRES, LEVELS, SHARE_LICENSES } from '../shared/lesson.js';
import { playLesson } from '../audio/synth.js';
import { synth } from '../audio/shared.js';
import { soundPickerHtml, bindSoundPicker } from './soundPicker.js';
import { store } from './store.js';
import { RANGES } from '../editor/roll.js';
import { Recorder } from '../audio/recorder.js';
import { bindKeyboardPanel, bindMidi, keyboardPanelHtml } from '../audio/pckeys.js';
import { api, auth } from '../api.js';
import { allItems, loadSheet, esc } from './library.js';

const SIGS = { '4/4': [4, 4], '3/4': [3, 4], '2/4': [2, 4], '6/8': [6, 8] };

export async function renderEditor(view, id) {
  let lesson = blankLesson();
  if (id) {
    const meta = (await allItems()).find((s) => s.id === id);
    if (meta) {
      lesson = structuredClone(await loadSheet(meta));
      if (!meta.local) { // editing someone else's sheet = fork it
        lesson.id = ''; lesson.title += ' (my version)'; lesson.source = `Arranged from "${meta.title}" (${meta.license})`; lesson.creator = '';
      }
    }
  }
  lesson.timeSig ||= [4, 4];
  if (!lesson.creator) lesson.creator = auth.user?.name || '';
  const sigKey = Object.keys(SIGS).find((k) => SIGS[k][0] === lesson.timeSig[0] && SIGS[k][1] === lesson.timeSig[1]) || '4/4';
  const opt = (arr, cur) => arr.map((v) => `<option ${v === cur ? 'selected' : ''}>${v}</option>`).join('');

  view.innerHTML = `
  <div class="ed-top">
    <div class="ed-meta">
      <input id="title" placeholder="Title" value="${esc(lesson.title)}" style="min-width:200px">
      <input id="composer" placeholder="Composer / original artist" value="${esc(lesson.composer)}">
      <select id="genre">${opt(GENRES, lesson.genre)}</select><select id="level">${opt(LEVELS, lesson.level)}</select>
      <label class="inl">BPM <input id="bpm" type="number" min="30" max="240" value="${lesson.bpm}" style="width:70px"></label>
      <select id="sig">${opt(Object.keys(SIGS), sigKey)}</select>
    </div>
    <div class="row">
      <button id="play" class="primary">▶ Play</button><button id="rec" title="Record what you play into the selected part's track">● Record</button><button id="save">Save</button><button id="practice">Practice ▸</button>
      <button id="print">Print / PDF</button><button id="export">Export JSON</button><button id="import">Import JSON</button><a class="chip" href="#/import" style="align-self:center">More imports (MIDI, MusicXML, audio)</a><button id="publish">Share to community</button>
    </div>
  </div>
  <div class="ed-tools row">
    <label class="inl" title="Real viola: play into the microphone. Otherwise use your PC keys (4 rows = 4 strings) or a MIDI device.">Record with <select id="src"><option value="mic">Viola (microphone)</option><option value="keys" selected>PC keys or MIDI</option></select></label>
    <label class="inl">Draw with <select id="part"><option value="V">Viola line (amber)</option><option value="A">Accompaniment (blue)</option></select></label>
    <label class="inl">Snap <select id="snap"><option value="1">1 beat</option><option value="0.5">1/2</option><option value="0.25" selected>1/4</option><option value="0.125">1/8</option></select></label>
    <label class="inl">Zoom <input id="zoom" type="range" min="24" max="160" value="64"></label>
    <label class="inl">Size <select id="rsize"><option value="0.6">60%</option><option value="0.65">65%</option><option value="0.75">75%</option><option value="0.8">80%</option><option value="1" selected>100%</option><option value="1.25">125%</option><option value="1.5">150%</option><option value="2">200%</option></select></label>
    <label class="inl">Range <select id="rkeys"><option value="viola" selected>Viola (C3–A6)</option><option value="low">Low (C3–C5)</option><option value="high">High (C4–C7)</option><option value="wide">Wide (C3–C7)</option></select></label>
    <button id="rpan" type="button" title="Grab tool: drag to pan (or hold Space, or middle mouse). Ctrl+wheel or pinch = zoom, Shift+wheel = sideways">✋ Pan</button><button id="rfit" type="button" title="Scroll to your notes">Fit</button>
    <label class="inl"><input id="letters" type="checkbox" checked> Letters</label>
    <label class="inl" title="Type notes: press PC keys or play a MIDI device; the green cursor advances. Space = rest, Backspace = step back"><input id="step" type="checkbox"> Step input</label>
    <label class="inl">Length <select id="steplen"><option value="4">whole</option><option value="2">1/2</option><option value="1" selected>1/4</option><option value="0.5">1/8</option><option value="0.25">1/16</option></select></label>
    <label class="inl">Lyric <input id="lyric" maxlength="24" placeholder="select a note" style="width:130px" disabled></label>
    ${soundPickerHtml()}<button id="clear">Clear all</button><button id="del">Delete sheet</button>
    <small class="muted" id="count"></small>
  </div>
  ${keyboardPanelHtml()}
  <div id="roll" class="rollwrap"></div>
  <p class="muted" style="font-size:13px">PC key layout and string position are in the PC keys box below. Zoom: ctrl+wheel or pinch · pan: ✋ button, Space-drag or middle mouse. Click empty grid to add a note · drag to move · drag the right edge to resize · right-click or Delete to remove. Notes in the <b>amber</b> track are the viola line you practise, <b>blue</b> the accompaniment the app plays for you.</p>
  <div class="panel" id="sharebox" style="display:none;margin-top:10px">
    <b>Share to community</b>
    <label>License <select id="lic">${opt(SHARE_LICENSES, SHARE_LICENSES.includes(lesson.license) ? lesson.license : 'CC0')}</select></label>
    <label style="justify-content:flex-start;gap:8px"><input id="rights" type="checkbox"> I made this or have the right to share it (no copyrighted songs without permission)</label>
    <div class="row"><button id="doshare" class="primary">Publish</button><button id="cancelshare">Cancel</button></div><small id="sharemsg" class="muted"></small>
  </div>`;
  const $ = (q) => view.querySelector('#' + q);
  const msg = (t) => { $('count').textContent = t; };
  bindSoundPicker(view.querySelector('.soundpick'));

  const roll = new Roll($('roll'), lesson, {
    onChange: () => { count(); },
    onSelect: (n) => { const l = $('lyric'); l.disabled = !n; l.value = n?.lyric || ''; },
    onAudition: (m) => synth.noteOn(m, 0.8, 0.5),
  });
  const count = () => { const n = lesson.tracks.reduce((a, t) => a + t.notes.length, 0); msg(`${n} notes`); };
  count();

  const read = () => {
    lesson.title = $('title').value.trim(); lesson.composer = $('composer').value.trim();
    lesson.genre = $('genre').value; lesson.level = $('level').value; lesson.bpm = +$('bpm').value || 100; lesson.timeSig = SIGS[$('sig').value];
    return finalizeLesson(lesson);
  };
  ['title', 'composer', 'genre', 'level', 'bpm', 'sig'].forEach((k) => { $(k).onchange = () => { read(); roll.draw(); }; });
  $('part').onchange = () => { roll.opts.part = $('part').value; };
  $('snap').onchange = () => { roll.opts.snap = +$('snap').value; roll.draw(); };
  $('zoom').oninput = () => { roll.opts.ppb = +$('zoom').value; roll.resize(); };
  $('letters').onchange = () => { roll.opts.letters = $('letters').checked; roll.draw(); };

  // view: size / range / pan / fit
  $('rsize').onchange = () => { roll.setScale(+$('rsize').value); store.setSetting('rollSize', $('rsize').value); };
  $('rkeys').onchange = () => { const [lo, hi] = RANGES[$('rkeys').value]; roll.setRange(lo, hi); roll.fitToNotes(); store.setSetting('rollKeys', $('rkeys').value); };
  $('rpan').onclick = () => { roll.opts.pan = !roll.opts.pan; $('rpan').classList.toggle('primary', roll.opts.pan); roll.cv.style.cursor = roll.opts.pan ? 'grab' : 'crosshair'; };
  $('rfit').onclick = () => roll.fitToNotes();
  { const sz = store.get().settings.rollSize, ky = store.get().settings.rollKeys; if (sz) { $('rsize').value = sz; roll.setScale(+sz); } if (ky && RANGES[ky]) { $('rkeys').value = ky; roll.setRange(...RANGES[ky]); roll.fitToNotes(); } }
  roll.cb.onZoom = (v) => { const z = view.querySelector('#zoom'); if (z) z.value = Math.round(v); };

  $('lyric').oninput = () => { if (roll.sel) { roll.sel.lyric = $('lyric').value || undefined; roll.draw(); } };

  // PC keys + MIDI device: audition; with Step input they write notes at the green cursor
  const holds = new Map(); let heldCount = 0;
  const stepLen = () => +$('steplen').value;
  const kDown = (m) => {
    holds.get(m)?.release(); holds.set(m, synth.hold(m)); heldCount++; roll.keyOn(m);
    if (recorder.mode === 'keys') { recorder.noteOn(m); return; }
    if (!$('step').checked) return;
    if (roll.cursor == null) roll.cursor = 0;
    const tr = roll.track(roll.opts.part); const n = { t: roll.cursor, d: Math.max(0.05, stepLen() * 0.98), midi: m };
    tr.notes.push(n); if (m < roll.lo || m > roll.hi) roll.fitToNotes(); roll.select(n); roll.resize(); count();
  };
  const kUp = (m) => {
    holds.get(m)?.release(); holds.delete(m); heldCount = Math.max(0, heldCount - 1); roll.keyOff(m);
    if (recorder.mode === 'keys') recorder.noteOff(m);
    if ($('step').checked && heldCount === 0) { roll.cursor = (roll.cursor ?? 0) + stepLen(); const x = roll.cursor * roll.ppb; if (x > roll.scroll.scrollLeft + roll.scroll.clientWidth - 60) roll.scroll.scrollLeft = x - 120; roll.draw(); }
  };
  $('step').onchange = () => { roll.stepMode = $('step').checked; if (roll.stepMode && roll.cursor == null) roll.cursor = 0; if (!roll.stepMode) roll.cursor = null; roll.draw(); msg(roll.stepMode ? 'Step input: play PC keys or a MIDI device. Space = rest, Backspace = step back.' : ''); };
  const stepKeys = (e) => {
    if (!roll.stepMode || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    if (e.code === 'Space') { e.preventDefault(); roll.cursor = (roll.cursor ?? 0) + stepLen(); roll.draw(); }
    else if (e.code === 'Backspace') { e.preventDefault(); roll.cursor = Math.max(0, (roll.cursor ?? 0) - stepLen()); const tr = roll.track(roll.opts.part); tr.notes = tr.notes.filter((n) => Math.abs(n.t - roll.cursor) > 0.001); roll.resize(); count(); }
  };
  addEventListener('keydown', stepKeys);
  const unKeys = bindKeyboardPanel(view.querySelector('.kbpanel'), { onDown: kDown, onUp: kUp });
  const unMidi = bindMidi({ onDown: kDown, onUp: kUp }, (names) => { view.querySelector('.kb-midi').textContent = names === null ? 'MIDI: not supported in this browser' : names.length ? 'MIDI: ' + names.join(', ') : 'MIDI: no device found'; });

  // recording (shared Recorder): viola via microphone, or PC keys / MIDI, into the active part's track
  const recorder = new Recorder({
    synth, getBpm: () => +$('bpm').value || 100, getSnap: () => roll.opts.snap, getTrack: () => roll.track(roll.opts.part),
    onFrame: (b, counting) => { roll.playhead = Math.max(0, b); const x = roll.playhead * roll.ppb; if (x > roll.scroll.scrollLeft + roll.scroll.clientWidth - 60) roll.scroll.scrollLeft = x - 120; msg(counting ? `Count-in… ${Math.ceil(-b)}` : `Recording… beat ${b.toFixed(1)}`); roll.draw(); },
    onChange: () => { roll.resize(); count(); },
    onState: (on) => { $('rec').textContent = on ? '■ Stop' : '● Record'; $('rec').classList.toggle('primary', on); $('src').disabled = on; if (on) { $('step').checked = false; roll.stepMode = false; roll.cursor = null; } else { roll.playhead = null; roll.resize(); count(); } },
  });
  $('rec').onclick = async () => {
    if (recorder.active) { recorder.stop(); return; } if (player) stop();
    try { await recorder.start($('src').value); } catch (e) { msg('Recording error: ' + e.message + ($('src').value === 'mic' ? ' (the mic needs https:// or localhost)' : '')); }
  };

  // preview playback with moving playhead
  let player = null, raf = 0;
  const stop = () => { player?.stop(); player = null; cancelAnimationFrame(raf); roll.playhead = null; roll.draw(); $('play').textContent = '▶ Play'; };
  $('play').onclick = () => {
    if (player) return stop();
    const l = read(); if (!l.noteCount) return msg('Add some notes first');
    player = playLesson(synth, l, 0); $('play').textContent = '■ Stop';
    const tick = () => {
      if (!player) return; const b = player.beat(); roll.playhead = b;
      const x = b * roll.opts.ppb; if (x > roll.scroll.scrollLeft + roll.scroll.clientWidth - 40) roll.scroll.scrollLeft = x - 80;
      roll.draw(); if (b > l.duration + 1) return stop(); raf = requestAnimationFrame(tick);
    };
    tick();
  };

  const save = () => {
    const l = read(); const err = validateLesson(l); if (err) { msg(err); return null; }
    if (!l.id) { l.id = `my-${Date.now().toString(36)}`; lesson.id = l.id; }
    l.addedAt = l.addedAt || new Date().toISOString(); l.creator ||= 'Me';
    store.saveSheet(l); msg(`Saved on this device (${l.noteCount} notes)`); return l;
  };
  $('save').onclick = save;
  $('practice').onclick = () => { const l = save(); if (l) { stop(); location.hash = `#/play/${encodeURIComponent(l.id)}`; } };
  $('clear').onclick = () => { if (confirm('Remove all notes?')) { lesson.tracks.forEach((t) => (t.notes = [])); roll.select(null); roll.draw(); count(); } };
  $('del').onclick = () => { if (lesson.id && confirm('Delete this sheet from this device?')) { store.deleteSheet(lesson.id); location.hash = '#/'; } };

  $('export').onclick = () => {
    const l = read(); const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(l, null, 1)], { type: 'application/json' }));
    a.download = `${(l.title || 'sheet').replace(/[^\w-]+/g, '_')}.biyolista.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  $('import').onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = async () => {
      try {
        const j = JSON.parse(await inp.files[0].text()); const err = validateLesson(j); if (err) return msg('Import failed: ' + err);
        j.id = ''; renderEditorWith(j);
      } catch { msg('Import failed: not a Biyolista JSON file'); }
    };
    inp.click();
  };
  const renderEditorWith = (j) => { const nid = `my-${Date.now().toString(36)}`; store.saveSheet({ ...j, id: nid }); location.hash = `#/edit/${nid}`; };

  // print / save as PDF (browser dialog)
  $('print').onclick = () => {
    const l = read(); if (!l.noteCount) return msg('Add some notes first');
    let area = document.getElementById('printArea');
    if (!area) { area = document.createElement('div'); area.id = 'printArea'; document.body.append(area); }
    area.innerHTML = printHtml(l, { letters: $('letters').checked }); print();
  };

  // share
  $('publish').onclick = () => { if (!auth.user) return msg('Sign in (top right) to share with the community'); $('sharebox').style.display = 'flex'; };
  $('cancelshare').onclick = () => { $('sharebox').style.display = 'none'; };
  $('doshare').onclick = async () => {
    if (!$('rights').checked) return ($('sharemsg').textContent = 'Please confirm you have the right to share this.');
    lesson.license = $('lic').value; const l = read(); const err = validateLesson(l, { share: true });
    if (err) return ($('sharemsg').textContent = err);
    try {
      const r = await api('/community/sheets', { method: 'POST', body: { lesson: { ...l, communityId: lesson.communityId } } });
      lesson.communityId = r.id; save(); $('sharemsg').textContent = 'Published! It will show in the library for everyone.';
    } catch (e) { $('sharemsg').textContent = e.message; }
  };

  return () => { recorder.stop(); stop(); roll.destroy(); unKeys(); unMidi(); removeEventListener('keydown', stepKeys); holds.forEach((h) => h.release()); };
}
