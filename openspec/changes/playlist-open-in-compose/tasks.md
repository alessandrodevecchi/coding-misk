## 1. Open from a playlist (about 1 h)

- [ ] 1.1 `src/radio/radio.js`: expose the song copy for an item (`songOut` plus `knobMovesToPaths`) for the playlist (D2).
- [ ] 1.2 `src/main.js`: `openFromPlaylist(id, index)`: a saved song through the Songs tab's open; a session song from the cache or `rebuild` up to it, stop, `player.openSong` (D1, D2, D4).
- [ ] 1.3 `src/library/playlists-tab.js`: the mini button on a song row and the session menu; texts in English and Italian (D1, D2).
- [ ] 1.4 Guide card of Playlists: the new button, in both languages.

## 2. Checks (about 0.5 h)

- [ ] 2.1 `check-playlists`: a saved song opens in Compose; a session's second song opens with its title and profile; switching the profile chip regrows it; the playlist is unchanged.
- [ ] 2.2 `check:guide`, `npm run build`.
