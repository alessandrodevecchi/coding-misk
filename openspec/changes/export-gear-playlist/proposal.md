## Why

The gear that opens the export settings sits only beside the Radio's export row. Compose, the Songs cards and Decode show the same export row (Export and the AUDIO · WAV / VIDEO display) without it, so a person who wants another format or video layout has to know where Settings keeps them (owner, 2026-11-26).

In the Playlists tab, Export (the playlist as a JSON file) sits in the open playlist's header, away from New and Import, which work on files and lists in the same way (owner, 2026-11-26).

## What Changes

- **The export gear on every export row** (D1): wherever the audio/video display shows beside an Export button (Compose, every Songs card, Decode, Radio), a gear follows the display. Same drawn icon, same place, same behaviour as the Radio's: it opens Settings at the "Video and export" section, at the card the display names (Audio for AUDIO, Video for VIDEO).
- **Playlist buttons together** (D2): New, Import and Export sit in one group above the lists, with short labels «Nuova / Importa / Esporta» (EN «New / Import / Export»). Export exports the open playlist, as today; the tooltips say what each does in full.
- Texts in English and Italian, the Guide lines, the checks that press these buttons.

Not in scope: the content of the export settings, what an export makes, the playlist JSON format.

## Capabilities

### New Capabilities

- `app/export-gear-playlist`: the export gear beside every export display, and the Playlists tab's file buttons.

### Modified Capabilities

None.

## Impact

- `src/main.js` (one gear for every export row, opening Settings), `src/radio/radio.js` (the Radio's gear uses it), `src/decode/tab.js` (through `outCombo`), `index.html` (Compose), `src/library/playlists-tab.js`, `src/i18n.js`, `src/guide.js`, `src/style.css` if a row needs it.
- Checks: `check-export` (the gear on each row opens the section), `check-playlists` (Export in the group), `check-settings`, `check:guide`.
