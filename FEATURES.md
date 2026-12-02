# Features

## Done
- Falling-notes player on four string lanes (C G D A) over a viola fingerboard strip (unmarked, like the real thing): finger-position markers 1-4 per semitone step, open-string circle, tappable
- Note names, finger numbers or solfege on the falling notes; finger badges 1-4 (index to pinky), 0 = open string; position label P1, P2... for the hand frame
- Wait-for-me and Play-along modes; Perfect / Good / Bad / Missed judging, combo, score, 1-5 star result
- Microphone note detection with a monophonic YIN pitch tracker (works with a weak or missing fundamental, forgives octave slips), device picker (PC / tablet / USB-C), sensitivity, rhythm-only check
- Parts: viola line `V` (you play, role `violaline`) and accompaniment `A` (drone, chords or melody the app plays, role `accomp`); accompaniment sound toggle
- Toggles: note names / solfege / finger numbers / off, speed, string colors, hit effects
- Built-in bowed viola voice (vibrato, slow attack) and pizzicato voice, plus string pad, pluck and soft synth for the accompaniment; SoundFont GeneralUser GS banks (Viola default, Violin, Cello, Pizzicato, Tremolo, String Ensemble)
- Library: 32 starter sheets (open strings, long bows, string crossing, D/G/C/A major and A minor scales in 1 and 2 octaves, a shifting exercise, double stops, an alto-clef reading tune, Twinkle, Hot Cross Buns, Ode to Joy, Lightly Row, Brahms Lullaby, Amazing Grace, Greensleeves, Minuet in G, Canon in D, Jingle Bells, Silent Night, a waltz, a march and a jig), search, genre/level/parts filters, personal star ratings, local progress
- Moving background (drifting aurora glows + parallax stars, pulses on hits; toggleable)
- Dark/light theme with accent color dropdown
- Accounts: guest (local), Google, itch.io sign-in (needs client IDs in .env); Bearer-token sessions; progress syncs to the account (max-merge, offline-safe)
- Community ratings (average shown on cards) and per-sheet comments, reports and an admin queue
- Sheet editor (#/edit): blank template or fork any sheet; note grid with draggable/resizable notes, part colors, snap, zoom, note names, lyrics; string rows (C G D A) glowing in string colors; preview playback; save on device, import/export JSON
- Print / save as PDF: alto-clef staff with key signature, rests, beams, ties and small finger numbers above the notes; only the viola line is engraved
- Share to community (signed in): validated, license required, owner-only updates; shows in the library with creator
- Full-screen button and hide-panel button in the player (iOS fallback included)
- LAN HTTPS (self-signed) so tablets/phones can use the microphone: https://<pc-ip>:3024
- Compose studio (#/compose): multi-track note grid, built-in instruments per track, volume/mute/solo, record from mic or MIDI input with count-in, export **MP3 / WAV / MIDI**, "Make lesson" to turn tracks into a viola practice sheet
- Tap-to-play fingerboard: multi-touch notes, held notes that sustain, slide across strings; USB/Bluetooth MIDI input (Web MIDI)
- Game: challenge mode (play-along with fixed rules, speed multiplier), daily challenge, quick picks, per-sheet and global leaderboards (server, signed-in)
- Listen button: the whole sheet plays itself without stopping (both parts) as a demo
- "Mute my sounds": hear only your own viola (auto-enabled with the mic)
- Import (#/import): MIDI, MusicXML (.xml / compressed .mxl), Biyolista JSON, audio/video (beta offline monophonic transcriber, tempo guess), record-yourself-to-lesson and optional sheet PDF/photo recognition; the part nearest D4 becomes the viola line and out-of-range notes are octave-folded into C3-A6
- Animated stage backgrounds that react to tempo and hits; 8 hit-effect styles scaled by Perfect/Good/Bad, red miss flash, combo milestone banner every 10
- Backing selector (accompaniment / metronome / both / off); "Hear only my viola" mutes everything the app plays (Listen still plays)
- SoundFonts: free GeneralUser GS violin-family programs via `npm run soundfonts`, plus upload your own .sf2 (kept on the device); used in the player, editor and composer
- Practice loop (A-B repeat), installable PWA with offline support (network-first service worker), generated icons
- PC keys as a fingerboard (4 rows = 4 strings, columns = semitone steps, `[` / `]` shift by 5 steps) and Web MIDI input; step input (type notes with keys/MIDI), record to a track from PC keys or MIDI
- Builds: itch.io HTML5 zip, Windows portable .exe (Electron), Android APK/AAB (Capacitor), all talking to biyolista.ohmcodes.com
- Help page, footer with GitHub + donation links
- Daily incremental sheet harvester (separate worker, resumable, polite rate limit) with a **Mutopia Project** adapter (solo viola pieces, plus solo violin pieces octave-folded into the viola range) and an **Open Hymnal** adapter (alto voice = viola line, other voices = accompaniment), per-sheet license + source attribution, "New" badge and "Added today / this week" filter

## Planned
- **Verify on hardware:** real viola mic calibration (YIN thresholds on a real instrument, especially the low C string), tablet/phone and itch embed microphone checks
- Optional double-stop detection (two-note chords through the mic)
- Treble-clef option for high passages and a bowing-mark layer (up-bow / down-bow)
- Pizzicato / tremolo articulation cues
- Run the harvester once (`npm run harvest`) and commit the new viola sheets; regenerate media (`npm run media`) for the viola UI
- Builds still to run: itch zip, Windows exe, Android APK
