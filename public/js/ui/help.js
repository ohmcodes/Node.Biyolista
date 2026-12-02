export function renderHelp(view) {
  view.innerHTML = `<div class="help" style="max-width:780px">
  <h1>Help &amp; how-to</h1>
  <h2>Play a lesson</h2><ul>
    <li>Pick a sheet in the <b>Library</b>. Notes fall down the four string lanes (<b>C G D A</b>) toward the fingerboard; play each note when it reaches the line. The number on a note is the <b>finger</b> to use (0 = open string, 1-4 = fingers); the <b>P</b> number in the player is the hand position.</li>
    <li><b>Wait mode</b>: the song pauses until you play the right note. <b>Play along</b>: it keeps going and grades your timing as Perfect / Good / Bad / Missed.</li>
    <li>Tap <b>Start</b>, then <b>Enable microphone</b> and play your real viola: put the computer or phone microphone (or a clip-on mic through an audio interface / USB-C adapter) near the instrument. No viola handy? Tap the on-screen fingerboard.</li>
  </ul>
  <h2>Microphone</h2><ul>
    <li>Works with a PC mic, a phone mic, a USB audio interface or a USB-C adapter — choose it in the device list. A clip-on pickup or close mic is the most accurate.</li>
    <li>Biyolista tracks one note at a time (the microphone check is monophonic), down to the open C string at 131 Hz. Double stops are checked one note after another.</li>
    <li>Needs HTTPS (or localhost). If notes are missed, raise <b>Sensitivity</b>; if random notes trigger, lower it. Keep the app's own sound off (the player turns on <b>Hear only my viola</b> automatically) so it does not hear itself.</li>
    <li>Tune up first: the lanes assume standard tuning <b>C3 G3 D4 A4</b> (the A string at 440 Hz).</li>
  </ul>
  <h2>Practice options</h2><ul>
    <li><b>Play</b>: everything, the <b>viola line only</b> (your part; the accompaniment plays itself) or <b>accompaniment only</b>. The <i>Accompaniment</i> list sets what the app plays for you: the accompaniment part, a metronome, both, or nothing.</li>
    <li><b>Check</b>: <i>Pitch</i> needs the right notes; <i>Rhythm only</i> just needs you to play at the right moment.</li>
    <li><b>Fingers</b> shows which left-hand finger (1 index – 4 pinky, 0 = open string) fits each note; <b>Notes</b> switches the labels between note names, finger numbers and Do-Re-Mi. String colors and hit effects are all adjustable.</li>
    <li>Loop a hard section with <b>Loop A / Loop B</b> and slow it down with <b>Speed</b>.</li>
  </ul>
  <h2>Microphone on a tablet / phone</h2><ul><li>Browsers only allow the mic on <b>https://</b> or localhost. Run <code>npm start</code> on your PC and open the <b>https://&lt;pc-ip&gt;:3024</b> address it prints on the tablet (accept the certificate warning once). Plain <code>http://ip:3023</code> cannot use the mic.</li></ul>
  <h2>Create your own sheets</h2><ul>
    <li><b>Create</b> opens a blank note grid (or edit any sheet - it forks a copy). Click to add notes, drag to move, drag the right edge to resize, right-click to delete. The glowing rows are the open strings. Amber = viola line (the part you practise), blue = accompaniment (the app plays it).</li>
    <li>Select a note to type a <b>lyric</b>. Lyrics show on the falling notes and in print.</li>
    <li><b>Print / PDF</b> makes an engraved alto-clef staff with small finger numbers above the notes; choose "Save as PDF" in the print dialog.</li>
    <li><b>Share to community</b> (sign in first) publishes it for everyone; pick a license and confirm you have the right to share it.</li></ul>
  <h2>Sounds (SoundFonts)</h2><ul><li>Pick <b>Sound</b> in the player, editor or composer: the built-in viola, the free 128-instrument bank installed on the server (<code>npm run soundfonts</code>) — its viola is used by default — or add your own <b>.sf2</b> file. VST plugins cannot run inside a web page, so SoundFonts are the way to change the sound.</li><li>The first load of a big bank takes a moment; it is cached afterwards. Credits and licenses show under the selector.</li></ul>
  <h2>Import</h2><ul><li><b>Import</b> accepts MIDI, MusicXML, audio and video. In a MIDI / MusicXML file the part closest to D4 becomes the viola line and the rest becomes accompaniment; notes outside the viola range are moved by octaves. Audio is transcribed on your device (beta: best for one clean viola recording) - always check and clean it in the editor. You can also <b>record yourself</b> playing a memorized line and turn it into a lesson.</li><li><b>Sheet PDF or photo</b> (png/jpg): read by the server with optical music recognition when the host has it installed (about 1-2 minutes). Always check the result in the editor.</li></ul>
  <h2>Game &amp; leaderboards</h2><ul><li>Open <b>Game</b> for the daily challenge and quick picks, or press <b>Play as challenge</b> on any sheet. Challenges play along in real time; Perfect/Good/Bad/Missed, combos and speed set your score. Sign in to appear on the leaderboards.</li></ul>
  <h2>Listen &amp; mute</h2><ul><li><b>▶ Listen</b> plays the whole sheet by itself so you can hear it first.</li><li><b>Hear only my viola</b> stops the app from sounding the notes you play, so you only hear your real instrument (turned on automatically when the microphone starts).</li></ul>
  <h2>Compose &amp; export</h2><ul><li><b>Compose</b>: add tracks, pick an instrument per track (viola, violin, cello, pizzicato, strings…), click the grid to add notes. <b>Record</b> captures your playing (mic or MIDI) into the selected track. Export <b>MP3 / WAV / MIDI</b>, or <b>Make lesson</b> to practice and share it.</li></ul>
  <h2>Playing on a tablet screen</h2><ul><li>Tap the fingerboard strip: each lane is a string and every marker along it is one finger position (a semitone). Tap two strings at once for a double stop, hold to sustain. A USB / Bluetooth MIDI controller works too (Chrome/Edge).</li></ul>
  <h2>Christmas &amp; worship</h2><ul><li>Use the <b>🎄 Christmas</b>, <b>🙏 Worship hymns</b> and <b>✝ Easter</b> buttons in the Library. The hymns are public-domain four-part settings: the alto voice is your viola line, the other voices are the accompaniment. Modern worship songs are copyrighted and cannot be included.</li></ul>
  <h2>Record yourself</h2><ul><li>In <b>Create</b> and <b>Compose</b> press <b>● Record</b> and choose <b>Viola (microphone)</b> or <b>PC keys or MIDI</b>. After a 4-beat count-in your playing is written into the selected track.</li></ul>
  <h2>PC keys &amp; MIDI</h2><ul><li><b>PC keys</b> (default: <i>4 rows = 4 strings</i>): each row of the PC keys is one string and each key along the row is one more semitone, starting with the open string. <code>[</code> and <code>]</code> shift the whole window up or down the string by 5 semitones. Prefer plain notes? Switch the PC keys layout to one key per note. Works in the player, editor and composer.</li><li><b>MIDI</b>: plug in (USB or Bluetooth) and play — Chrome, Edge and Android Chrome support it. In <b>Create</b>, tick <b>Step input</b> to type notes with the PC keys or MIDI (Space = rest, Backspace = back).</li></ul>
  <h2>Note grid view</h2><ul><li><b>Size</b> (60–100%) and <b>Range</b> (Viola C3–A6, Low C3–C5, High C4–C7, Wide C3–C7) decide which rows you see. Pan with the ✋ button, Space-drag or middle mouse; zoom with ctrl+wheel or pinch; <b>Fit</b> jumps to your notes.</li></ul>
  <h2>Full screen</h2><ul><li>Use the ⛶ button on the stage; ☰ hides or shows the settings panel.</li></ul>
  <h2>Progress &amp; ratings</h2><ul><li>Stars and best scores save on this device (guest). Click the stars on a sheet to rate it.</li></ul>
  <h2>Coming next</h2><p class="muted">Sheet editor, multi-track composer with MP3 export, mini-game leaderboard, import from MIDI/MusicXML/audio, accounts and community sharing. See FEATURES.md.</p>
  </div>`;
}
