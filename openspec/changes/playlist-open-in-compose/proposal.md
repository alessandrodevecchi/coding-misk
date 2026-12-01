## Why

A song or a radio session saved in a playlist can be played, exported and cut into fragments, but not opened in Compose. The owner wants to open them there to edit a song (with the whole song open, any track's code is there to take) or compare the same song grown as Classic and as Crescendo (owner, 2026-11-26). The radio already does this for the song on air and the songs in its history ("Apri in Componi"), so the playlist can reuse the same path.

## What Changes

- **Open in Compose on a playlist row** (D1): a row of a saved composed song gets a button that opens the song in Compose, as the Songs tab's "Open in Compose" does.
- **A session opens one of its songs** (D2): a session row's button opens a small menu with its songs (title, artist, length); the chosen song is rebuilt as the playlist plays it (frozen songs as stored, else `radio.rebuild` of the recipe), then opens in Compose like the Radio's "Apri in Componi": the song as the director wrote it, with the profile it played with (a Custom one with the controls it had on air).
- **Compare Classic and Crescendo** (D3): the opened song keeps its profile; Compose's own profile chips grow it the other way, so the comparison needs no new control.
- Opening never changes the playlist or the session: the song opens as a copy, ready to play, not playing; saving it is the usual Save of Compose.
- Texts in English and Italian, the Guide card of Playlists, a browser check.

Not in scope: editing a session in place, opening a whole session (several songs) as one song, writing a Compose edit back into the playlist.

## Capabilities

### New Capabilities

- `app/playlist-open-in-compose`: opening a playlist's saved song, or one song of a saved radio session, in Compose.

### Modified Capabilities

None.

## Impact

- `src/library/playlists-tab.js` (the button and the session menu), `src/main.js` (an `openFromPlaylist` callback using `player.openSong` and the Songs tab's open), `src/radio/radio.js` (`composeCopy` and `openInCompose`, so the playlist uses the radio's copy and path; `rebuild` with `{ plain }`), `src/endless/items.js` (`plain` on grown items), `src/live/song-config.js` (`configFromControls`), `src/i18n.js`, `src/guide.js`, `src/style.css`.
- A check in `check-playlists` (a saved song and a session song open in Compose with the expected title, profile and tracks).
- No change to the playlist format, sessions, fixtures or levels.
