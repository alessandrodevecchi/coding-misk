## 1. Open from a playlist (about 1 h)

- [x] 1.1 `src/radio/radio.js`: `composeCopy(item)` (`songOut` plus the Custom controls; `knobMovesToPaths` once merged with the knob moves) and `openInCompose`, `rebuild(…, { plain })` with `plain` from `sessionItems` (D2).
- [x] 1.2 `src/main.js`: `openFromPlaylist(id, index)`: a saved song through the Songs tab's open; a session song from the cache or `rebuild` up to it, stop, `player.openSong` (D1, D2, D4).
- [x] 1.3 `src/library/playlists-tab.js`: the mini button on a song row and the session menu; texts in English and Italian (D1, D2).
- [x] 1.4 Guide card of Playlists: the new button, in both languages.

## 2. Checks (about 0.5 h)

- [x] 2.1 `check-playlists`: a saved song opens in Compose (a code song has no button); a session's song picked from its menu opens with its title and profile; switching the profile chip regrows it; a frozen session opens the same song with the tracks heard; a one-song Custom session opens at once with its controls; the playlist and the sessions are unchanged. `check:playlists`: `plain` on grown items, only the chosen song grown gives the same song, `configFromControls`.
- [x] 2.2 `check:guide`, `check:knowledge`, `npm run build`, `openspec validate --strict`.
