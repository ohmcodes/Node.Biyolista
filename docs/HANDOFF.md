# Biyolista — project handoff (read this first in a new session)

Everything needed to continue the project without the original conversation. Keep this file current: **update the "Status", "Backlog" and "Change log of this doc" sections whenever you finish work.** Repo: https://github.com/ohmcodes/Node.Biyolista · Site: https://biyolista.ohmcodes.com

## 1. What it is
A learn-viola app (brand **Biyolista**; repo Node.Biyolista). Notes fall down four string lanes (C, G, D, A) onto a tappable fingerboard strip. The app listens through the microphone (tablet / PC / USB-C audio interface) and either waits for the right note (*Wait for me*) or plays along and grades timing (*Play along*), with finger numbers, hand positions, a composer, a sheet editor with alto-clef printing, community sheets and a mini-game. Targets: web/PWA (biyolista.ohmcodes.com, http 3023, LAN https 3024), itch.io HTML5, Windows (Electron), Android (Capacitor, `com.ohmcodes.biyolista`); all share one `/public` frontend.

The repo was converted from a sibling app (a different instrument) in one pass. See §5 for exactly what has and has not been done since.

## 2. Owner preferences (from the user; also in CLAUDE.md and Claude memory)
- Node.js conventions: tiny `server.js`, modular folders, `.env.example`, Dockerfile, docker-compose, and always-current README / CHANGELOG / FEATURES / developer docs / user docs / `docs/GUIDELINES.md` (add an entry for every non-obvious decision).
- Git: author `ohmcodes <ohmcodes@gmail.com>` (repo-local config); commit message ends with `Co-Authored-By: Mark-Oasan <markoasan@gmail.com>`; **never** add Claude/Anthropic as co-author. **Commit and push at the end of every phase** (standing approval).
- Model use when delegating: Haiku = scans/docs/harvest batches, Sonnet = code + tests, **Opus not run on every feature** (only on request / stubborn bugs).
- Run phases back-to-back without asking "what next?". Stop only for real blockers (credentials, product decisions).
- Footer copyright reads **© <year> ohmcodes.com**; donation links (BuyMeACoffee, PayPal, Patreon) are in `functions/config.js` and `public/js/config.js`.
- Title/branding in the UI is just **Biyolista** (not "Node.Biyolista").
- The user tests on a tablet/Android/iPad via the web first; microphone needs HTTPS (see §6).
- Deployment: the Docker image is **lean, nothing baked in**; the owner's own startup script runs `deploy/runtime-steps.txt`.

## 3. Architecture
```
server.js                  tiny entry (http 3023 + self-signed https 3024 in dev)
libs/app.js                express app, CORS allow-list, static /public, rebuilds sheet index at start
libs/db.js                 node:sqlite (users, sessions, progress, ratings, comments, scores); data/biyolista.db
libs/https.js              self-signed LAN cert (SAN = localhost + LAN IPs) so tablets can use the mic
libs/rateLimit.js          in-memory limiter
routes/                    auth, social (progress/ratings/comments), scores (leaderboards), community (publish), omr, me, index
functions/                 auth, notation (starter-sheet notation + rebuildIndex), config, harvestStatus, moderation, omr (optional Audiveris), midi
public/                    the whole frontend: vanilla ES modules, NO build step
  index.html, css/theme.css, sw.js (network-first), manifest.webmanifest, icons/, favicon.svg, auth-itch.html
  js/app.js                router (#/ , #/play/<id>, #/game[/<id>], #/edit[/<id>], #/compose[/<id>], #/import, #/help, #/profile), theme, footer, account
  js/engine/player.js      lesson clock + judging (wait / follow / demo(Listen) / A-B loop / metronome), settings applied live
  js/engine/stage.js       canvas: falling notes on four string lanes (C G D A), fingerboard strip, backgrounds, hit effects, multi-touch
  js/engine/fingering.js   string + step + finger + position solver (dynamic programming, double stops); exports STRINGS, MAX_STEP, positions, assignFingering, fingerRange
  js/audio/                synth.js (bowed viola, pizzicato, accompaniment voices), sf.js (SoundFont engine via vendored SpessaSynth), shared.js (ONE shared Synth),
                           export.js (offline render + MP3/WAV/MIDI), pckeys.js (PC key layout + Web MIDI), recorder.js (mic or PC keys/MIDI recording)
  js/mic/                  detect.js (YIN detectPitch for live mic; FFT detectNotes kept for tests), mic.js (device picker, onsets/offs)
  js/editor/               roll.js (note grid), engrave.js (alto-clef SVG with finger numbers for print/PDF)
  js/shared/               lesson.js (validation/finalize, note range 48-96, shared with the server), midi.js (incl. fitRange), musicxml.js, transcribe.js, zip.js (.mxl)
  js/ui/                   library, playerView, editor, compose, import, game, help, account, profile, soundPicker, store (localStorage), wake
  vendor/                  lame.min.js (MP3, LGPL), spessasynth/ (bundled worklet synth, Apache-2.0)
  sheets/                  starter/ (generated from scripts/sheets-src.js), harvested/ + community/ + index.json
scripts/                   build-sheets, sheets-src (starter sheets, V: and A: lines), harvest/ (run, worker, check, reclassify, adapters/mutopia + openhymnal),
                           fetch-soundfonts (+ soundfonts.config.json), check-assets, build-all (client bundle + itch zip), build-apk, make-keystore, make-icons, media/ (run, capture, itch)
electron/main.cjs          Windows shell (custom secure scheme app://biyolista)
deploy/                    Caddyfile, runtime-steps.txt, run-steps.sh
test/                      core, api, midi, import, hymns, syntax (parses every JS file), fixtures/
docs/                      DEVELOPER.md, USER.md, GUIDELINES.md (the "why"), HANDOFF.md (this), media/ (README gallery)
itch/                      generated cover/banner/social + DESCRIPTION.md (itch page text + butler commands)
```
**Viola model.** Open strings C3=48, G3=55, D4=62, A4=69 (index 0 = C). Non-transposing: lesson `midi` = sounding = written pitch (alto clef). Lesson range 48..96, instrument range 48..93 (A string + 24 semitones). A fingering is `{string, step (semitones above the open string), finger 0..4, pos}`; a note's own `s` / `st` override the solver.
Data model: **lesson JSON** `{id,title,composer,genre,level,bpm,timeSig,parts:['V','A'],tracks:[{part:'V'|'A',role:'violaline'|'accomp',notes:[{t,d,midi,lyric?,s?,st?}]}],license,source,creator,minMidi,maxMidi,duration,noteCount}`. Times are **beats** (quarter = 1). Genres: classical, baroque, folk, nursery, pop, holiday, worship, easter, technique, etude, waltz, march, dance, modern, other.

## 4. Commands
```powershell
npm install ; npm start          # http://localhost:3023  https://<pc-ip>:3024
npm test                         # incl. syntax parse of every JS file; run before every commit
npm run harvest                  # import free sheets (Mutopia viola + violin, Open Hymnal alto voice); idempotent, resumable, daily via harvest:daemon
npm run soundfonts               # free GeneralUser GS bank into public/soundfonts
npm run build:sheets | harvest:reclassify | icons
npm run build:itch | build:electron | build:apk   # dist/itch/*.zip, dist/electron/*.exe, dist/android/*.apk
npm run keystore                 # Android release keystore (secrets/, gitignored)
npm run media                    # screenshots, demo mp4/gif, itch cover/banner/text, README gallery (Playwright + Edge, ffmpeg-static)
```
Env for packaging: `JAVA_HOME=C:\Java\jdk-17.0.21+9`, `ANDROID_HOME=C:\Users\ohmco\AppData\Local\Android\Sdk`. Capacitor is pinned to **v6** (v7+ needs JDK 21). ffmpeg is not installed system-wide (media uses `ffmpeg-static`).

## 5. Status: just converted from the sibling app
- **Done:** the whole app was converted to viola: strings/range/fingering model, V/A parts, alto-clef engraver with finger numbers, viola voices and SoundFont default (GM 41), PC keys as a fingerboard, MIDI/MusicXML import (`fitRange`, part nearest D4 = V), 32 new starter sheets, harvester adapters retargeted (Mutopia viola/violin, Open Hymnal alto voice), tests, scripts and docs rewritten (README, FEATURES, CHANGELOG reset to 0.1.0, CLAUDE, DEVELOPER, USER, GUIDELINES, this file).
- **Harvester NOT run:** `data/harvest-state.json` is empty and no viola sheets were harvested. `harvest:check` (>=100 licensed sheets) will fail until the first harvest.
- **Media NOT regenerated:** screenshots, GIFs, itch images and the README gallery in `docs/media` / `itch/` are still from the sibling app. Run `npm run media`.
- **Builds NOT run:** itch zip, Windows exe, Android APK/AAB. Icons (`npm run icons`) should be re-rendered too.
- **NOT verified:** a real viola through the microphone (YIN thresholds only checked on synthetic input, especially the low C string), tablet/phone mic, APK on a device, Google/itch sign-in (no client IDs), itch embed mic permission, Docker run, DNS/TLS on biyolista.ohmcodes.com, real MIDI input. Some starter melodies (Aunt Rhody, Long Long Ago) were written from memory: check them by ear.

## 6. Gotchas (learned the hard way)
- **Mic needs a secure context.** `http://192.168.x.x:3023` cannot use it → open `https://<pc-ip>:3024` (self-signed; accept once) or localhost. Production: HTTPS via the reverse proxy.
- **No build step ⇒ a syntax error ships.** `test/syntax.test.js` parses every JS file; always run `npm test` before committing.
- **Don't put `//` comments in the middle of one-line statements** when patching (it swallows the rest of the line).
- Browser module cache: after editing JS, hard-reload the tab.
- The header theme button id is `themeBtn`; the player panel has its own `#mode` select (duplicate ids confused tests once).
- YIN is monophonic: a double stop will be read as one pitch. Chords are out of scope until double-stop detection exists (backlog).
- Windows/Git-bash: `pkill` doesn't exist (use PowerShell `Stop-Process` on the port); `gradlew.bat` must be run as `.\gradlew.bat`; Node 24 needs `node --test test/*.test.js` (not the dir).
- `node:sqlite` is built in (experimental warning); no native modules to compile.
- Heredocs with quotes/backticks break in bash tool calls: write patch scripts to a file and run them.
- Electron needs `signAndEditExecutable:false` (no cert / symlink privileges); the exe is unsigned.
- Android: the `sdkmanager` wrapper launches an "Android CLI" with a terms prompt — don't use it; Gradle auto-downloads the needed SDK platform.
- **Committed on purpose** (no fresh harvest/download needed to deploy): `public/sheets/harvested/`, `public/soundfonts/*.sf2` (**Git LFS**; run `git lfs install` + `git lfs pull` on fresh clones/servers) + `soundfonts/manifest.json`, `data/harvest-state.json`.
- **Container data is persistent (owner):** see DEVELOPER.md "Persistent containers" for the volume model (`data`, `community`, `live`, `soundfonts`) and the procedure to drop Git LFS after the first deploy.
- **LFS bandwidth:** GitHub free LFS is 1 GB storage + 1 GB/month bandwidth. Converting the banks to compressed SF3, or hosting them on a CDN, would reduce this.
- Cloudflare-protected sites (CPDL) cannot/should not be crawled; only adapters whose robots.txt/licence were verified are enabled (Mutopia, Open Hymnal).
- VST plugins cannot run in a browser → SoundFonts are the supported way to change the sound.
- **Deploy error "Cannot find package 'dotenv'"** = a container started without `npm ci --omit=dev` (the image bakes no npm). The image ENTRYPOINT (`deploy/run-steps.sh`) does it for web and harvester; don't override it without the install step.
- Mutopia violin pieces are octave-folded into 48..93; very high violin passages may fold awkwardly, so spot-check harvested sheets by ear before committing.

## 6b. Is re-running the scripts the same as the committed data?
- **SoundFonts:** yes: fixed download URLs; `soundfonts.config.json` records each bank's SHA-256 and `fetch-soundfonts.js` / `check-assets.js` report "identical" or "upstream changed".
- **Open Hymnal:** deterministic for the pinned edition files (cached); if the site retires those file names the adapter fails until the names in `openhymnal.js` are updated.
- **Mutopia:** NOT identical over time: the catalogue grows, the first run is capped at 400 new pieces per adapter, and files carry an `addedAt` timestamp. Running `npm run harvest` on the committed tree is idempotent (existing files are skipped).
- Difficulty labels come from heuristics in code; re-running `harvest:reclassify` with changed thresholds relabels everything.

## 7. Backlog / ideas (not done)
- **Run the harvester:** `npm run harvest` from the empty state, check the output against the license rules, then commit the new sheets and `data/harvest-state.json`.
- **Run media:** `npm run media` to regenerate screenshots, demo video, itch assets and the README gallery.
- **Run icons and builds:** `npm run icons`, then `npm run build:itch`, `build:electron`, `build:apk`; check each one loads and uses the viola sheets.
- **Real-viola mic calibration on hardware:** tune the YIN thresholds and octave-slip forgiveness with a real viola and a tablet/phone (`Mic.sens`, `detect.js`).
- Optional double-stop detection (two-note chords through the mic).
- Treble-clef option for high passages; bowing marks (up-bow / down-bow); pizzicato and tremolo cues.
- Verify on real devices: APK on a phone/emulator, itch embed mic, Docker run, MIDI controller.
- Google/itch OAuth: needs `GOOGLE_CLIENT_ID` / `ITCH_CLIENT_ID` in `.env`; itch-in-iframe and Electron/Capacitor sign-in flows are not designed (redirect URI is origin-based).
- Sheet image/PDF → lesson exists (functions/omr.js, routes/omr.js) but needs Audiveris installed on the server (`AUDIVERIS_CMD`); not verified against a real Audiveris run.
- Sign Windows exe (needs a code-signing cert). Play: build script done (`npm run keystore`, `npm run build:apk -- --release`); still needs a Play Console account + listing.

## 8. How to resume in a fresh session
1. `git pull` (+ `git lfs pull`), `npm install`, `npm test`, `npm start`. Starter sheets are generated by `npm run build:sheets`; `npm run harvest` / `npm run soundfonts` are only for adding NEW content (then commit the results).
2. Read `CLAUDE.md` (rules + the Viola model), this file, `docs/GUIDELINES.md` (decisions), `FEATURES.md` / `CHANGELOG.md`.
3. Pick from §7, implement, add tests, update docs (FEATURES, CHANGELOG, GUIDELINES, help page text in `public/js/ui/help.js`, this file), run `npm test`, run `npm run media` if the UI changed, commit + push.
4. For UI verification use the in-app browser against http://localhost:3023 (hard-reload after edits).

## 9. Change log of this doc
- 2026-12-02: converted from a sibling app to Biyolista (viola). Docs rewritten; harvest state empty; status: harvester not run, media not regenerated, builds not run.
