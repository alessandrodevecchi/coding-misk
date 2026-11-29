## Context

- Playlist items are ids: a saved song (built-in or the user's), or `session:<id>` with `{ recipe, count, title, version, frozen? }` in `data.sessions` (`src/library/playlists.js`).
- A session plays from `s.frozen || radio.rebuild(s.recipe, s.count)` (`src/main.js`, play, export, mix). A rebuilt item holds `song` (as on air, with `onAir` for a grown song) and `grown`; the radio's own items also hold `plain` (as the director wrote it), which `sessionItems` now gives too.
- The Radio's "Apri in Componi" (`#radio-open`, history `data-hist-open` in `src/radio/radio.js`): `songOut(item)` (on the integration branch wrapped in `knobMovesToPaths`, the knob moves as step gestures), stop, `player.openSong(sg)`, which loads the song as `composed` and shows Compose. `songOut` gives the plain song with `profile` set to the profile it played with, so Compose grows it with its own controls (radio-profiles D1).
- The Songs tab opens a composed song with `data-act="open"`; code songs open the code editor instead.

## Decisions

### D1. Saved songs

A playlist row of a saved composed song shows an "Open in Compose" mini button (the same drawn icon as elsewhere for Compose) that calls the Songs tab's open path (`openCard`). A code song cannot open in Compose, so its row shows no button (its code stays one press away in the Songs tab's "Edit code"); a missing song shows none either.

### D2. Session songs

- The session row's button opens a menu listing the session's songs; one press on a song opens it. A one-song session opens directly.
- The menu lists the session's songs (title, artist, length when known): a frozen session from its stored songs, else from the songs the mix already rebuilt (`sessionSongs`), else from a quick rebuild without the growth (titles and artists are the same).
- The song opened is rebuilt up to it (`radio.rebuild(recipe, i + 1, null, { plain: true })`): the same items the playlist plays, each grown song with the song as the director wrote it (`plain`, from `sessionItems`). A frozen session opens its stored song: when the rebuild gives the same grown song, its `plain` is used; when it does not (the director changed), the stored song opens as heard, written out in Classic, and the toast says so.
- The copy opened is the radio's `composeCopy(item)`: `songOut(item)` (the plain song with the profile it played with) plus the Custom controls as the song's configuration, opened through `player.openSong` as the Radio's button does (`radio.openInCompose`); the playlist and the session are not touched. Where the radio writes knob moves as steps (`knobMovesToPaths`), `composeCopy` applies it too.
- A session marked "may sound different" opens as rebuilt now, and the toast says so.

### D3. Classic and Crescendo

The song opens with the profile it played with. Compose's profile chips (`#live-profile`) switch Classic and Crescendo on the same song, so comparing needs no new control. Opening the same session song twice gives the same song.

### D4. While something plays

Opening stops what plays (as the Radio's button does), so Compose shows the song ready, not playing.

## Risks / Trade-offs

- [Rebuilding a long session to open one song costs time] → rebuild only up to the chosen song (`rebuild(recipe, i + 1)`), or reuse the cache when it is there.
- [A rebuilt session differs from the one saved when the director changed] → the existing "may sound different" mark and a line in the toast; Freeze stays the way to keep it.

## Open Questions

Settled by the owner on 2026-11-29:

1. **Where the button goes for a session.** Settled (2026-11-29): a session opens a menu of its songs; one press on a song opens it; a one-song session opens directly (D2).
2. **A copy or a linked song.** Settled (2026-11-29): it opens a copy; saving it is Compose's usual Save; the playlist and the session never change.
3. **Comparing Classic and Crescendo.** Settled (2026-11-29): switch the profile in Compose on the same song (D3); no new control.
4. **What opens.** Settled (2026-11-29): the whole song. With the whole song open every track's code is there to take, so nothing else is wanted.
5. **A session song with the Custom profile.** Settled (2026-11-29): it opens with the controls it had on air (`grown.controls`, else `grown.custom` or the item's `custom`), written as the song's own configuration.

One song at a time, and only in Compose.
