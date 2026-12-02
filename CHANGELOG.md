# Changelog

## 0.1.0 - initial release
- Viola learning app: falling notes on four string lanes (C G D A) onto a tappable fingerboard strip (unmarked; finger positions are semitone steps above the open string).
- Notes show names, finger numbers or solfege; finger badges 1-4 (0 = open string); fingering solver (`public/js/engine/fingering.js`) assigns string, step, finger and position per note with low-position, small-shift, few-string-crossing and open-string preferences, and supports double stops.
- Parts: `V` viola line (the part you practise) and `A` accompaniment (the app plays it); lesson note range 48 (C3) to 96; instrument range 48..93.
- Microphone: YIN monophonic pitch tracker (`detectPitch`) with octave-slip forgiveness toward the expected note; audio transcriber is YIN-based and monophonic.
- Sounds: built-in WebAudio bowed viola and pizzicato voices plus accompaniment voices; SoundFont GeneralUser GS violin-family programs (Viola default).
- PC keys: 4 rows = 4 strings, columns = semitone steps, `[` / `]` shift by 5 steps. Web MIDI input.
- Print/PDF: alto-clef staff with key signature, rests, beams, ties and finger numbers (only the viola line is engraved).
- MIDI / MusicXML import: the part nearest D4 becomes the viola line, the rest the accompaniment; out-of-range notes are octave-folded into C3-A6.
- 32 starter sheets (public domain or CC0 originals): open strings, long bows, string crossing, scales, shifting, double stops, alto-clef reading and well-known tunes.
- Community publishing, accounts, progress sync, challenge mode and leaderboards.
- Harvester adapters: Mutopia (solo viola and octave-folded solo violin) and Open Hymnal (alto voice = viola line). The harvester has not been run yet.
- Web, itch.io HTML5, Electron (Windows) and Capacitor (Android) builds from one `/public` frontend; Docker image is lean.
