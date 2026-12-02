# Developer guide

See also [HANDOFF.md](HANDOFF.md) for the project overview, status and backlog.

## Run
```powershell
npm install
npm run build:sheets      # compile the starter sheets (also done on server start)
npm run harvest           # one harvest run (Mutopia viola and violin pieces, Open Hymnal hymns), or leave it to the daily worker
npm run soundfonts        # free GeneralUser GS bank (violin-family programs) into public/soundfonts
npm start                 # http://localhost:3023 and https://<pc-ip>:3024 (self-signed, for tablet/phone mic)
npm test                  # unit + API + import + syntax tests
```

## Layout
`server.js` (tiny) → `libs/app.js` → `routes/*` → `functions/*`. Frontend is vanilla ES modules in `public/js` (no build step):
- `engine/`: player clock and judging, stage renderer (falling notes on four string lanes, fingerboard strip), `fingering.js` (string/step/finger/position solver, double stops).
- `audio/`: built-in bowed viola, pizzicato and accompaniment synths, SoundFonts, export, PC-key and MIDI input.
- `mic/`: `detect.js` (YIN monophonic pitch tracker, `detectPitch`; the FFT `detectNotes` stays for tests) and `mic.js` (device picker, onsets/offs).
- `editor/`: note grid (`roll.js`) and the alto-clef engraver with finger numbers (`engrave.js`).
- `shared/`: pure code shared with the server (lesson validation with note range 48-96, MIDI/MusicXML import, transcriber, zip reader).
- `ui/`: screens.

## Targets
| Target | Command | Output |
|---|---|---|
| Website (biyolista.ohmcodes.com) | `docker compose up -d` behind Caddy/nginx (`deploy/`) | serves `/public` + API |
| itch.io HTML5 | `npm run build:itch` | `dist/itch/biyolista-itch.zip` (client bundle, API at the domain) |
| Windows | `npm run build:electron` | `dist/electron/Biyolista-<ver>-portable.exe` |
| Android | `npm run build:apk` | `dist/android/biyolista-debug.apk` |

All client targets use `scripts/build-all.js`, which copies `/public` to `dist/app` and rewrites `js/config.js` (`API_BASE` = `https://biyolista.ohmcodes.com`, override with `--api <url>`). SoundFonts and community sheets are fetched from the server at runtime.

**Android prerequisites:** JDK 17 (`JAVA_HOME` or `C:\Java\jdk-17*`), Android SDK (`ANDROID_HOME` or `%LOCALAPPDATA%\Android\Sdk`). Capacitor is pinned to v6 because v7+ needs JDK 21. Gradle downloads missing SDK platforms on first build. The script adds `RECORD_AUDIO` so the WebView can use the microphone. For a Play Store release create a keystore and run `gradlew bundleRelease` in `android/`.

**Electron** serves the bundle from a secure custom scheme `app://biyolista` (ES modules, service worker and `getUserMedia` need a secure context; `file://` does not work). Only media/MIDI/fullscreen permissions are granted. The exe is unsigned (no certificate): Windows SmartScreen will warn until it is signed.

**itch.io:** upload the zip as an HTML project, tick "SharedArrayBuffer/fullscreen" as needed, set the viewport (e.g. 1280×800) and enable fullscreen. Microphone inside the itch iframe depends on itch granting `microphone` to the embed; if it is blocked, players can use the on-screen fingerboard, PC keys or MIDI input, or open the website. Sign-in with Google is not available inside itch (OAuth redirect); guest progress is local.

## Media (token-saving: one command)
`npm run media` starts the app in-process and drives it with Playwright (installed Edge/Chrome, no browser download). It writes `media-out/screens/*.png`, `media-out/video/biyolista-demo.{mp4,gif}` (timed frames encoded by ffmpeg-static), `itch/{cover-630x500,banner-1920x1080,social-1280x640,icon-512}.png` + `itch/DESCRIPTION.md` (page text, tags, butler commands; features and changelog come from FEATURES.md / CHANGELOG.md), copies the gallery to `docs/media` and rewrites the marked blocks in README.md. Run it after features change; `--only screens,video,itch,readme` or `--no-video` for partial runs. Upload the mp4 to YouTube and paste the link on the itch page.

## Committed assets (no fresh harvest needed)
Harvested sheets, SoundFonts (Git LFS) and `data/harvest-state.json` are in the repo. After `npm run harvest` or `npm run soundfonts` **commit the results** (`public/sheets/harvested`, `data/harvest-state.json`, `public/soundfonts`). Fresh clones need `git lfs install && git lfs pull`. The harvest state was reset for Biyolista, so the first `npm run harvest` starts from scratch.

## Persistent containers (named volumes)
`docker-compose.yaml` mounts four persistent volumes: `data` (sqlite db + harvester state), `community` (user-published sheets), `live` (sheets the harvester adds after deploy, via `HARVEST_OUT`) and `soundfonts`. A named volume is **seeded from the image only the first time it is created**; later image updates do not overwrite it. So: committed sheets stay in the image (updates reach you), anything added at runtime lives in `live`, and the harvester skips files that already exist in the image or the volume (it never re-downloads what you have). The web container serves `/sheets/index.json` live (it notices sheets another container wrote).

### After the first deploy: dropping Git LFS
Once the `soundfonts` volume holds the real banks you no longer need LFS in git:
1. Verify on the server: `docker compose exec web node scripts/check-assets.js` — every bank must say `ok` (a **POINTER** line means the volume was seeded with LFS stubs because the image was built without `git lfs pull`; fix with `docker compose exec web node scripts/fetch-soundfonts.js` after deleting the stubs).
2. In the repo: `git rm --cached public/soundfonts/*.sf2`, `git lfs untrack "public/soundfonts/*.sf2"`, add `public/soundfonts/*.sf2` to `.gitignore` (keep `manifest.json` tracked), commit and push.
3. A brand-new server then runs `node scripts/fetch-soundfonts.js` once (checksummed) instead of pulling LFS. Old commits still reference the LFS objects on GitHub; that is harmless.

## Docker: nothing is baked in
> The image **ENTRYPOINT** is `deploy/run-steps.sh`: it runs `deploy/runtime-steps.txt` (`npm ci --omit=dev` unless node_modules is current, asset check) and then execs the container command, for BOTH the web and harvester containers. A container started with a different entrypoint and no `npm ci` fails with `Cannot find package 'dotenv'`.
The image (`Dockerfile`) only holds Node + the source. Run the steps in `deploy/runtime-steps.txt` from your own startup script when the container starts: only `npm ci --omit=dev` is required (plus `git lfs pull` on the checkout), then `node server.js`; the optional harvester service runs `node scripts/harvest/worker.js`. Sheets, SoundFonts and harvest state ship in the source, so nothing is fetched at deploy time. `deploy/run-steps.sh` is a reference runner. Runtime needs only `dependencies` (adm-zip is one: the Open Hymnal adapter reads its zip).

## Server config
See `.env.example`. Production: `NODE_ENV=production`, `HTTPS=0`, `TRUST_PROXY=1`, `PUBLIC_URL=https://biyolista.ohmcodes.com`. CORS allows itch.io, `app://`, `https://localhost` (Capacitor) and `PUBLIC_URL`.

## Delegation (see CLAUDE.md)
Haiku: scans/docs/harvest batches. Sonnet: code + tests. Opus: only on request.

## Play Store release (Android)
1. `npm run keystore` once (creates secrets/biyolista-release.jks, gitignored; back it up and keep the passwords, Play needs the same key forever).
2. Set the printed ANDROID_KEYSTORE / ANDROID_KEYSTORE_PASSWORD / ANDROID_KEY_ALIAS / ANDROID_KEY_PASSWORD env vars.
3. Bump `version` in package.json (versionCode = major*10000 + minor*100 + patch), then `npm run build:apk -- --release` -> dist/android/biyolista-release.aab (upload) and a signed .apk.
Server env added: ADMIN_USER_IDS (comma list of user ids that see the moderation queue), REPORT_HIDE_AT (default 3), SCORE_SECRET (stable run-token key across restarts), SCORE_MIN_RATIO (default 0.6).
