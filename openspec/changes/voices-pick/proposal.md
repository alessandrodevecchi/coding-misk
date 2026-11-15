# Proposal

## Why

The owner listened to every speaker with every voice style (`notes/valutazione-voci/`, kept local) and chose the voices the app keeps. Three English speakers go, Rocko comes in for both languages, and a few style and speaker pairs are turned off. While listening, the owner also heard that "deep" raises the pitch instead of lowering it: every style that moves the pitch plays at the wrong height. The Voices group of the radio and of Compose is also long, and the owner wants to fold it away to scroll less.

## What Changes

- **Speakers.** `albert`, `junior` and `kathy` are removed. The default voices (Samantha in English, Alice in Italian), `fred` (English) and `siri4` (Italian) stay. `rocko` is added and speaks English and Italian (macOS voices "Rocko (English (US))" and "Rocko (Italian (Italy))"). Its sample banks `say_en_rocko` and `say_it_rocko` are made by `npm run voices`.
- **Saved data.** Songs, sessions, phrases, radio options and allowed-style overrides that name a removed speaker play with the default voice, without errors. Replay of an old session still works; `DIRECTOR_VERSION` goes up, so a saved session shows the existing "may sound different" note.
- **Built-in data.** The styles and built-in songs that named a removed speaker name a kept one or the default voice (design D3).
- **Allowed styles.** `src/voices/combos.json`: every voice keeps all ten styles, except `cathedral`, which only `rocko` keeps, and `bright`, which `fred` loses.
- **Voice pitch.** The voice chain writes the phase vocoder's value the way the installed superdough reads it, so "deep" is lower, "bright" higher and "slow" slower at the pitch each style means. The Voci tab's test bench plays the same chain as the radio and Compose.
- **Voices fold.** The whole Voices group (narrator and voice track) folds, in the radio and in Compose. Its head says whether the narrator and the voice track are on. The fold remembers whether it was left closed. The New song panel already folds its Voices section and keeps that fold.

## Capabilities

### Modified Capabilities

- `app/speakers` (from `real-voices`): the speaker list and the removed speakers.
- `app/voice-combos` (from `voice-style-combos`): the shipped allowed list.

### New Capabilities

- `app/voice-sound`: one voice effect chain for every place that plays a voice, with the pitch and tempo a style means; the Voices fold.

## Impact

- **Code:** `src/song/build.js` (`SPEAKER_LANGS`, `REMOVED_SPEAKERS`), `tools/voice-sample.mjs` (its copy), `src/song/format.js` (`voiceFxPairs`, `voiceFxCode`, `voiceFxValue`), `src/song/spoken.js` and `src/song/build.js` (the chain), `src/main.js` (test bench, Compose fold), `src/radio/song-controls.js` and `src/radio/radio.js` (radio fold), `index.html`, `src/style.css`, `src/i18n.js`, `src/guide.js`.
- **Data:** `src/voices/combos.json`, `styles/*.json`, built-in songs and `songs/examples/06-voices.json`.
- **Fixtures:** endless, radio, invented styles, code snapshots, live code (design D9).
- **Samples:** new banks `say_en_rocko`, `say_it_rocko` (git-ignored). The banks of the removed speakers stay on disk until the owner runs `node tools/voice.mjs --prune --yes`.
