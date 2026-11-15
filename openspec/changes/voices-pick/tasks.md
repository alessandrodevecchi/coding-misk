# Tasks

## 1. Speakers

- [x] 1.1 `SPEAKER_LANGS` and `REMOVED_SPEAKERS` in `src/song/build.js` and `tools/voice-sample.mjs` (D1); verify `check:spoken` (the table, `speakerId`, `sayBank`) and `check:speakers`
- [x] 1.2 Rocko's banks with `npm run voices -- --root <main checkout>/public/samples` (D7); verify `check:samples`
- [x] 1.3 Styles and built-in songs (D3); verify `check:styles`, `check:songs`, no removed-speaker warning
- [x] 1.4 List what `node tools/voice.mjs --prune` would delete, with sizes, for the owner

## 2. Allowed styles

- [x] 2.1 `src/voices/combos.json` (D4) and the shipped-file check in `check:voice-combos`

## 3. Voice chain

- [x] 3.1 `voiceFxPairs`, `voiceFxCode`, `voiceFxValue`, `stretchOf` in `src/song/format.js`; the narrator, the voice track and the test bench use them (D5)
- [x] 3.2 Measure pitch and length per style before and after with the render page; listening files for the owner

## 4. Voices fold

- [x] 4.1 Radio (`voicesGroup` with `foldGroup`) and Compose (`#live-voices`), summary, remembered closed state, strings in both languages (D6)
- [x] 4.2 Screenshots closed and open in neon, light and hardware at 400 px

## 5. Fixtures, docs, checks

- [x] 5.1 `DIRECTOR_VERSION` 21, fixtures and code snapshots (D9), `npm run durations`
- [x] 5.2 Guide cards, knowledge notes, `docs/STYLES.md`, `docs/SONG-FORMAT.md`, `docs/VOCALS.md`, `AGENTS.md`, DEVLOG, CHANGELOG
- [x] 5.3 Node checks and the check chain; browser checks `check-voices`, `check-voices-tab`, `check-steering` (Voice group), `check-settings`, `check-new-song`
