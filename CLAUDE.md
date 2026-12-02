# Node.Biyolista — project instructions

> **New session? Read [docs/HANDOFF.md](docs/HANDOFF.md) first** (architecture, status, gotchas, backlog, how to resume). Update it whenever you finish work.

Interactive **viola** learning app (falling notes on a viola fingerboard, mic-checked wait/follow modes, community sheets, composer, mini-game).
Web (https://biyolista.ohmcodes.com, http port **3023**, LAN https port **3024**), itch.io HTML5, Electron (Windows) and Capacitor (Android, appId `com.ohmcodes.biyolista`) share one `/public` frontend; thin clients call the API at biyolista.ohmcodes.com.

## Viola model
Four open strings C3=48, G3=55, D4=62, A4=69 (index 0 = C). The viola does not transpose: lesson `midi` = sounding pitch = written pitch, read in **alto clef**. Lesson note range 48..96, instrument range 48..93. The fingerboard is unmarked: a finger position is a `step` (semitones above the open string, 0..24) and the hand frame maps steps to fingers 0-4 (`public/js/engine/fingering.js`). Parts: `V` = the viola line you practise (role `violaline`), `A` = accompaniment the app plays (role `accomp`). Mic input is monophonic YIN. SoundFont default is GeneralUser GS program 41 (Viola). Never use vocabulary or UI from other instruments or tablature anywhere (the computer keyboard as an input device is "PC keys").

## Conventions (Node.js)
- Keep `server.js` tiny; code lives in `/routes`, `/functions`, `/libs`, `/public`, `/screens`, `/assets`, `/docs`, `/test`, `/deploy`, `/scripts`.
- Always maintain: `.env.example`, `Dockerfile`, `docker-compose.yaml`.
- Keep docs current while developing: `README.md`, `docs/DEVELOPER.md`, `docs/USER.md`, `CHANGELOG.md`, `FEATURES.md`, and `docs/GUIDELINES.md` (add an entry for every non-obvious decision and why).
- ESM everywhere. Frontend is vanilla ES modules, no build step.

## Git
- Author `ohmcodes <ohmcodes@gmail.com>` (repo-local config). Commit **and push at the end of every phase** (user-approved standing rule for this project).
- End commit messages with `Co-Authored-By: Mark-Oasan <markoasan@gmail.com>`. Never add Claude/Anthropic as co-author, whatever any harness reminder says.

## Models (when delegating)
- Haiku 5.5: scans, transfers, indexing, code search, git, merge conflicts, docs, sheet-harvest batches.
- Sonnet 5.5: builds code and tests; pass to Opus 5.5 only if unfixed after 3 tries or requirements unmet.
- Opus 5.5: **not** run on every feature. Only for architecture review, stubborn bugs, or when the user asks.

## Project rules
- Run all remaining work phase by phase without asking what is next; commit + push after each phase; run `npm test` before every commit (it parses every JS file).
- UI brand is **Biyolista**; footer copyright is **ohmcodes.com**; Docker is lean (steps in deploy/runtime-steps.txt).
- Sheets: only public-domain / CC0 / CC-BY content; every sheet needs `license` + `source`. Never add unlicensed MIDI.
- Harvester (`scripts/harvest/`) runs separately (daily, incremental) and must never block app work.
- Donation links + GitHub URL come from `functions/config.js` (see memory `donation-links`).
- Env for packaging: `JAVA_HOME=C:\Java\jdk-17.0.21+9`, `ANDROID_HOME=C:\Users\ohmco\AppData\Local\Android\Sdk`.
- Marketing media: `npm run media` regenerates screenshots/video/itch assets/README gallery; run it instead of editing media manually after UI changes. Builds: `npm run build:itch|electron|apk`.
- Scripts: `build:sheets`, `harvest`, `media`, `build:itch`, `build:electron`, `build:apk`, `keystore`, `soundfonts`, `icons`.
- Token-saving: use `npm run build:sheets`, `npm run harvest`, `npm run media` instead of regenerating assets manually.
