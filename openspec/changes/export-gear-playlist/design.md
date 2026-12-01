## Context

The export row is built in three ways: `outCombo(button)` in `src/main.js` (Songs cards, Decode through `app.outCombo`), Compose's static `#tr-out-wrap` in `index.html` filled with `outKindButton()`, and the Radio's own `out-combo` with Export, Record, the display and a gear (`#radio-video-set` → `player.openVideoSettings()`, which reveals `#set-video` through `settingsPage.reveal`). Settings is an index with sections (`settings-index`); `set-audio` and `set-video` are both in the "Video and export" section.

## Decisions

### D1. One gear, after the display

- `exportGear()` in `src/main.js` returns `<button class="combo-gear" data-export-gear …>` with the `GEAR` icon, after the display in `outCombo`, in Compose's `#tr-out`, and in the Radio's row (which keeps its id `#radio-video-set` for the checks).
- One delegated click on `[data-export-gear]` opens Settings at the "Video and export" section and scrolls to the card the display shows: `#set-audio` for AUDIO, `#set-video` for VIDEO, with the usual flash. The Radio's gear goes through the same function, so all gears behave alike.
- Tooltip: «Impostazioni dell'export: formato audio, regia del video (Impostazioni → Video ed export)» / «Export settings: audio format, video direction (Settings → Video and export)».
- Rejected: a gear inside the display button (one control, two actions); a menu with the settings inline (the settings live in one place, `#53`).

### D2. Playlist file buttons in one group

- `.pl-tools` holds New, Import, Export in this order, labels «Nuova», «Importa», «Esporta» (EN «New», «Import», «Export»): the group is the Playlists tab, so the word "playlist" is redundant (owner's choice).
- Export keeps its id `#pl-export` and exports the open playlist; tooltips: «Crea una playlist nuova», «Importa una playlist da un file JSON», «Esporta la playlist aperta in un file JSON» (EN alike).
- The open playlist's header keeps Play here and Delete.

## Risks / Trade-offs

- [The gear on a narrow Songs card wraps the row] → the gear is 16 px wide plus padding; check at phone width.
- [Changing `plNew` also changes texts elsewhere] → `plNew` is used only by the Playlists tab; the new-playlist name (`newPlaylist`) stays.
