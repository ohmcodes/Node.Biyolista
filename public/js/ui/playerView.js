import { Player } from '../engine/player.js';
import { Stage, GRADE_COLORS } from '../engine/stage.js';
import { fingerRange } from '../engine/fingering.js';
import { synth } from '../audio/shared.js';
import { soundPickerHtml, bindSoundPicker } from './soundPicker.js';
import { Mic } from '../mic/mic.js';
import { store } from './store.js';
import { bindKeyboardPanel, bindMidi, keyboardPanelHtml } from '../audio/pckeys.js';
import { api, auth } from '../api.js';
import { loadIndex, allItems, loadSheet, esc } from './library.js';


export async function renderPlayer(view, id, opts = {}) {
  const idx = await loadIndex();
  const meta = (await allItems()).find((s) => s.id === id);
  if (!meta) { view.innerHTML = '<p>Sheet not found. <a href="#/">Back to library</a></p>'; return null; }
  const sheet = await loadSheet(meta);
  const S = { mode: 'wait', parts: 'V', check: 'pitch', labels: 'letters', fingers: 'off', speed: 1, backing: true, muteKeys: false, vfx: true, hitFx: 'mix', backingMode: 'other', bgStyle: 'aurora', volume: 0.8, sens: 0.5, colors: ['#f43f5e', '#f59e0b', '#22c55e', '#38bdf8'], ...store.get().settings };
  let runToken = null; const newRun = () => { runToken = null; if (opts.game && auth.user) api('/scores/start', { method: 'POST', body: { sheetId: sheet.id } }).then((r) => { runToken = r.token; }).catch(() => {}); }; // server timing proof for challenge scores
  let metronome = false; // set by apply()
  if (S.bg === false) S.bgStyle = 'off'; // migrate the old on/off checkbox

  if (opts.game) Object.assign(S, { mode: 'follow', parts: 'V', check: 'pitch' }); // challenge rules are fixed
  view.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
      <div><a href="${opts.game ? '#/game' : '#/'}">← ${opts.game ? 'Game' : 'Library'}</a>${opts.game ? ' <span class="chip lv">Challenge</span>' : ` <a class="chip" href="#/game/${encodeURIComponent(id)}">Play as challenge</a>`} &nbsp; <b>${esc(sheet.title)}</b> <span class="muted">${esc(sheet.composer)} · ${esc(sheet.level)} · ${sheet.parts.map((x) => (x === 'V' ? 'viola line' : 'accompaniment')).join(' + ')}</span></div>
      <small class="muted">${esc(sheet.license)}</small></div>
    <div class="player" id="pl">
      <div class="stagewrap" id="sw"><canvas id="cv"></canvas>
        <div class="hud"><span id="score">0</span><span id="combo"></span><span id="status"></span></div>
        <button id="mutedBadge" class="mutedbadge" hidden title="Click to let the app play sound again">🔇 App sound muted · click to unmute</button>
        <div class="fab"><button id="pp" title="Start / pause">▶</button><button id="tp" title="Show / hide panel">☰</button><button id="fs" title="Full screen">⛶</button></div>
        <div class="overlay" id="ov"><div class="box" id="ovb"></div></div></div>
      <div class="panel">
        <div class="row"><button class="primary" id="go">Start</button><button id="rs">Restart</button><button id="listen" title="Play the whole sheet by itself, no stopping">▶ Listen</button></div>
        <div class="row" title="Repeat a hard part: press A at the start, B at the end"><button id="la" type="button">Loop A</button><button id="lb" type="button">Loop B</button><button id="lc" type="button">Clear</button><small class="muted" id="lt"></small></div>
        <label>Mode <select id="mode"><option value="wait">Wait for me</option><option value="follow">Play along</option></select></label>
        <label>Play <select id="parts"><option value="V">Viola line (accompaniment plays)</option><option value="A">Accompaniment part only</option><option value="all">Everything</option></select></label>
        <label>Check <select id="check"><option value="pitch">Pitch</option><option value="rhythm">Rhythm only</option></select></label>
        <label>Fingers <select id="fingers"><option value="off">Off</option><option value="on">Show 1–4 (left-hand fingers)</option></select></label>
        <label>Notes <select id="labels"><option value="letters">Note names</option><option value="finger">Finger numbers</option><option value="solfege">Do Re Mi</option><option value="off">Off</option></select></label>
        <label>Speed <input id="speed" type="range" min="0.4" max="1.5" step="0.05"><b id="sv"></b></label>
        <label>Volume <input id="volume" type="range" min="0" max="1" step="0.05"></label>
        ${soundPickerHtml()}
        ${keyboardPanelHtml()}
        <label title="What the app plays for you while you practice">Accompaniment <select id="backingMode"><option value="other">Accompaniment plays</option><option value="metronome">Metronome only</option><option value="both">Accompaniment + metronome</option><option value="off">Off</option></select></label>
        <small class="muted" id="backhint" style="margin-top:-6px"></small>
        <label title="Silences everything the app plays (keys, backing, metronome) so you only hear your own viola. Listen still plays.">Hear only my viola <input id="muteKeys" type="checkbox"></label>
        <label>Hit effects <input id="vfx" type="checkbox"></label>
        <label>Effect style <select id="hitFx"><option value="mix">Mix (surprise me)</option><option value="sparks">Sparks</option><option value="ripples">Ripples</option><option value="fireworks">Fireworks</option><option value="beam">Light beam</option><option value="confetti">Confetti</option><option value="shockwave">Shockwave</option><option value="stars">Stars</option><option value="off">None</option></select></label>
        <label>Background <select id="bgStyle"><option value="aurora">Aurora + stars</option><option value="warp">Warp speed</option><option value="synthwave">Synthwave grid</option><option value="waves">Waves</option><option value="fireflies">Fireflies</option><option value="notes">Floating notes</option><option value="equalizer">Equalizer</option><option value="mix">Everything</option><option value="off">Off</option></select></label>
        <label>String colors <span class="row" style="gap:4px;flex-wrap:nowrap"><input id="c0" type="color" title="C string"><input id="c1" type="color" title="G string"><input id="c2" type="color" title="D string"><input id="c3" type="color" title="A string"></span></label>
        <small class="muted" style="margin-top:-6px">Swatches = C, G, D, A strings.</small>
        <hr style="border-color:var(--line);width:100%">
        <label>Microphone <select id="dev"><option value="">Default</option></select></label>
        <button id="mic">Enable microphone</button>
        <label>Sensitivity <input id="sens" type="range" min="0" max="1" step="0.05"></label>
        <div class="level"><i id="lvl"></i></div>
        <small class="muted" id="micmsg">Or tap the on-screen fingerboard.</small>
      </div></div>`;
  const $ = (q) => view.querySelector('#' + q);

  const pl = $('pl');
  const setGo = (t) => { $('go').textContent = t; $('pp').textContent = t === 'Pause' ? '⏸' : '▶'; };
  // panel hide/show (remembered) + full screen. iOS Safari has no element fullscreen -> CSS "pseudo" fullscreen fallback.
  const setPanel = (hidden) => { pl.classList.toggle('nopanel', hidden); S.panelHidden = hidden; store.setSetting('panelHidden', hidden); setTimeout(() => stage.resize(), 50); };
  $('tp').onclick = () => setPanel(!pl.classList.contains('nopanel'));
  const isFull = () => !!document.fullscreenElement || pl.classList.contains('pseudo');
  $('fs').onclick = async () => {
    if (isFull()) { if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); pl.classList.remove('pseudo'); }
    else { try { await pl.requestFullscreen({ navigationUI: 'hide' }); } catch { pl.classList.add('pseudo'); } setPanel(true); }
    setTimeout(() => stage.resize(), 100);
  };
  const onFs = () => { if (!document.fullscreenElement) pl.classList.remove('pseudo'); setTimeout(() => stage.resize(), 100); };
  document.addEventListener('fullscreenchange', onFs);
  $('pp').onclick = () => $('go').click();
  let loopA = null;
  const loopText = () => { $('lt').textContent = player.loop ? `Looping beats ${player.loop.a.toFixed(1)}–${player.loop.b.toFixed(1)}` : loopA != null ? `A = ${loopA.toFixed(1)}, now press B` : ''; };
  $('la').onclick = () => { loopA = Math.max(0, Math.floor(player.pos)); player.setLoop(null); loopText(); };
  $('lb').onclick = () => { const b = Math.ceil(player.pos); if (loopA == null) loopA = 0; if (b - loopA < 1) { loopText(); return; } player.setLoop(loopA, b); loopText(); };
  $('lc').onclick = () => { loopA = null; player.setLoop(null); loopText(); };
  $('mutedBadge').onclick = () => { S.muteKeys = false; $('muteKeys').checked = false; store.setSetting('muteKeys', false); apply(); };
  if (S.panelHidden) pl.classList.add('nopanel');

  const player = new Player(synth); player.load(sheet);
  const stage = new Stage($('cv'), player); stage.setSheet(sheet); stage.resize();
  const mic = new Mic();

  const apply = () => {
    if (S.backing === false && !store.get().settings.backingMode) S.backingMode = 'off'; // migrate the old checkbox
    player.applySettings({ mode: S.mode, parts: S.parts, check: S.check, speed: S.speed, backing: S.backingMode === 'other' || S.backingMode === 'both' });
    metronome = S.backingMode === 'metronome' || S.backingMode === 'both';
    $('backhint').textContent = S.parts === 'all' && (S.backingMode === 'other' || S.backingMode === 'both') ? 'Play = Everything: you play every note, so there is no accompaniment. Pick Viola line to hear the accompaniment.' : '';
    synth.setMuted(S.muteKeys && !player.demo);
    $('mutedBadge').hidden = !(S.muteKeys && !player.demo);
    Object.assign(stage.opts, { labels: S.labels, fingers: S.fingers === 'on', vfx: S.vfx, bg: S.bgStyle !== 'off', bgStyle: S.bgStyle, colors: S.colors, hitFx: S.hitFx });
    synth.setVolume(S.volume);
    mic.sens = S.sens;
    $('sv').textContent = S.speed.toFixed(2) + '×';
  };
  const bind = (id, key, type = 'value') => {
    const el = $(id); el[type] = S[key];
    el.oninput = el.onchange = () => { S[key] = type === 'checked' ? el.checked : (el.type === 'range' ? +el.value : el.value); store.setSetting(key, S[key]); apply(); };
  };
  bind('mode', 'mode'); bind('parts', 'parts'); bind('check', 'check'); bind('labels', 'labels'); bind('fingers', 'fingers'); bind('speed', 'speed');
  bind('backingMode', 'backingMode'); bind('hitFx', 'hitFx'); bind('muteKeys', 'muteKeys', 'checked'); bind('vfx', 'vfx', 'checked'); bind('bgStyle', 'bgStyle'); bind('volume', 'volume'); [0, 1, 2, 3].forEach((i) => { const el = $('c' + i); el.value = S.colors[i]; el.oninput = () => { S.colors = S.colors.slice(); S.colors[i] = el.value; store.setSetting('colors', S.colors); apply(); }; }); bind('sens', 'sens');
  if (opts.game) ['mode', 'parts', 'check'].forEach((k) => { $(k).disabled = true; });
  apply();
  mic.setRange(...fingerRange(stage.strings));

  const hud = () => {
    const s = player.stats;
    $('score').textContent = `Score ${s.score}`;
    $('combo').textContent = s.combo > 1 ? `${s.combo} combo` : '';
    $('status').textContent = player.waiting ? 'Play the lit notes' : player.running ? '' : 'Paused';
  };
  const ov = (html) => { $('ovb').innerHTML = html; $('ov').classList.toggle('show', !!html); };
  ov(`<h2>${esc(sheet.title)}</h2><p class="muted">Press Start. Play your viola near the microphone or tap the fingerboard.</p>`);

  player.onGrade = (e, g) => {
    if (g === 'missed') { stage.missFx(e); stage.pop('MISS', e, GRADE_COLORS[g]); return; }
    stage.burst(e, GRADE_COLORS[g], g); stage.press(e.midi, e);
    stage.pop(g.toUpperCase(), e, GRADE_COLORS[g]);
    const c = player.stats.combo; if (c > 0 && c % 10 === 0) stage.milestone(c);
  };
  player.onKey = (m) => stage.press(m);
  player.onFinish = (p) => {
    if (p.demo) { endDemo(); setGo('Start'); ov('<h2>That was the whole line</h2><p class="muted">Now try it yourself.</p><button class="primary" id="again">Practice</button>'); $('again').onclick = () => { ov(''); newRun(); player.restart(); setGo('Pause'); }; return; }
    const r = { score: opts.game ? Math.round(p.stats.score * S.speed) : p.stats.score, stars: p.stars, acc: p.accuracy }; store.record(sheet.id, r);
    const s = p.stats;
    ov(`<h2>${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</h2><p>Score <b>${s.score}</b> · Accuracy ${(r.acc * 100) | 0}%</p>
      <p><span style="color:${GRADE_COLORS.perfect}">Perfect ${s.perfect}</span> · <span style="color:${GRADE_COLORS.good}">Good ${s.good}</span> · <span style="color:${GRADE_COLORS.bad}">Bad ${s.bad}</span> · <span style="color:${GRADE_COLORS.missed}">Missed ${s.missed}</span></p>
      <div id="lb" class="muted" style="margin:8px 0"></div><button class="primary" id="again">Play again</button>`);
    if (opts.game) { submitGame(sheet.id, p, r, S.speed, $('lb'), runToken); runToken = null; }
    $('again').onclick = () => { ov(''); newRun(); player.restart(); setGo('Pause'); };
    setGo('Start');
  };
  // Touch / MIDI input: tap the fingerboard, multi-touch double stops, notes sound while held.
  player.onBeat = (b, strong) => { if (metronome && !player.demo) synth.noteOn(strong ? 96 : 88, 0.5, 0.04, 0, 'pluck', true); };
  const holds = new Map();
  const keyDown = (m) => { holds.get(m)?.release(); if (S.muteKeys) holds.delete(m); else holds.set(m, synth.hold(m)); player.noteOn(m, 'held'); };
  const keyUp = (m) => { holds.get(m)?.release(); holds.delete(m); };
  stage.onPress = keyDown; stage.onRelease = keyUp;
  // PC keys + MIDI play like touch taps (visual highlight + sound unless muted)
  const pressed = (m) => { stage.held.set(m, (stage.held.get(m) || 0) + 1); keyDown(m); };
  const released = (m) => { const n = (stage.held.get(m) || 1) - 1; if (n <= 0) stage.held.delete(m); else stage.held.set(m, n); keyUp(m); };
  const unKeys = bindKeyboardPanel(view.querySelector('.kbpanel'), { onDown: pressed, onUp: released }, { base: 48 });
  const unMidi = bindMidi({ onDown: pressed, onUp: released }, (names) => { const el = view.querySelector('.kb-midi'); if (el) el.textContent = names === null ? 'MIDI devices: not supported in this browser (use Chrome/Edge)' : names.length ? 'MIDI: ' + names.join(', ') : 'MIDI: no device found - plug one in'; });

  $('go').onclick = () => {
    if (player.demo) endDemo();
    if (player.running) { player.pause(); setGo('Resume'); } else { ov(''); if (!runToken) newRun(); player.start(); setGo('Pause'); }
  };
  const endDemo = () => { player.demo = false; apply(); $('listen').textContent = '▶ Listen'; };
  $('listen').onclick = () => {
    if (player.demo) { player.pause(); endDemo(); setGo('Start'); return; }
    ov(''); player.demo = true; apply(); player.restart(); $('listen').textContent = '■ Stop listening'; setGo('Pause');
  };
  $('rs').onclick = () => { endDemo(); ov(''); newRun(); player.restart(); setGo('Pause'); };

  // microphone
  const refreshDevices = async () => {
    const devs = await Mic.devices();
    $('dev').innerHTML = '<option value="">Default</option>' + devs.map((d) => `<option value="${esc(d.deviceId)}">${esc(d.label || 'Microphone')}</option>`).join('');
  };
  refreshDevices();
  navigator.mediaDevices?.addEventListener?.('devicechange', refreshDevices); // plug in a USB-C mic -> shows up
  mic.expectedFn = () => player.expectedNow();
  mic.onNote = (m) => player.noteOn(m, 'mic');
  mic.onBeat = () => { if (S.check === 'rhythm') player.noteOn(null, 'mic'); };
  mic.onLevel = (v) => { $('lvl').style.width = Math.min(100, v * 600) + '%'; };
  const startMic = async () => {
    try {
      await mic.start($('dev').value || undefined);
      $('mic').textContent = 'Disable microphone'; $('micmsg').textContent = 'Listening… play your viola.';
      if (!S.muteKeys) { S.muteKeys = true; $('muteKeys').checked = true; /* session only: not saved, so the next visit is not silently muted */ apply(); $('micmsg').textContent += ' (app sound muted so you only hear your own viola; untick "Hear only my viola" to hear the app)'; }
      refreshDevices();
    } catch (e) { $('micmsg').textContent = 'Mic error: ' + e.message; }
  };
  $('mic').onclick = () => { if (mic.running) { mic.stop(); $('mic').textContent = 'Enable microphone'; $('micmsg').textContent = 'Mic off.'; } else startMic(); };
  $('dev').onchange = () => { if (mic.running) startMic(); };

  // community comments (needs the server; hidden when offline)
  const cm = document.createElement('section'); cm.className = 'panel'; cm.style.marginTop = '16px'; view.append(cm);
  const loadComments = async () => {
    try {
      const { comments } = await api(`/comments/${encodeURIComponent(sheet.id)}`);
      cm.innerHTML = `<b>Comments</b>${auth.user ? '<div class="row"><input id="ct" maxlength="500" placeholder="Share a tip…" style="flex:1"><button id="cs">Post</button></div>' : '<small class="muted">Sign in to comment.</small>'}` +
        (comments.map((c) => `<div><b>${esc(c.name)}</b> <small class="muted">${new Date(c.created).toLocaleDateString()}</small><br>${esc(c.text)}</div>`).join('') || '<small class="muted">No comments yet.</small>');
      cm.querySelector('#cs')?.addEventListener('click', async () => {
        const text = cm.querySelector('#ct').value.trim(); if (!text) return;
        await api(`/comments/${encodeURIComponent(sheet.id)}`, { method: 'POST', body: { text } }); loadComments();
      });
    } catch { cm.remove(); }
  };
  loadComments();

  let last = performance.now(), raf;
  const frame = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; player.update(dt); stage.draw(dt); hud(); raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  bindSoundPicker(view.querySelector('.soundpick'));
  window.__biyolista = { player, stage, mic, synth }; // debugging / tests

  return () => { cancelAnimationFrame(raf); mic.stop(); player.pause(); document.removeEventListener('fullscreenchange', onFs); holds.forEach((h) => h.release()); unKeys(); unMidi(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
}

/** Submit a challenge score (signed-in users) and show the sheet leaderboard under the result. */
async function submitGame(sheetId, p, r, speed, el, runToken) {
  const s = p.stats; let line = '';
  if (auth.user) {
    try {
      const res = await api('/scores', { method: 'POST', body: { sheetId, runToken, score: r.score, acc: r.acc, stars: r.stars, combo: s.maxCombo, speed, perfect: s.perfect, good: s.good, bad: s.bad, missed: s.missed } });
      line = `Your best is rank <b>#${res.rank}</b>. `;
    } catch (e) { line = esc(e.message) + '. '; }
  } else line = 'Sign in (top right) to put your score on the leaderboard. ';
  try {
    const { rows } = await api(`/leaderboard/sheet/${encodeURIComponent(sheetId)}`);
    el.innerHTML = line + (rows.length ? '<br><small>' + rows.slice(0, 5).map((x, i) => `${i + 1}. ${esc(x.name)} — ${x.score}`).join('<br>') + '</small>' : '');
  } catch { el.innerHTML = line; }
}
