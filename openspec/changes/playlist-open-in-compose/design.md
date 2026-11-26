## Context

- Playlist items are ids: a saved song (built-in or the user's), or `session:<id>` with `{ recipe, count, title, version, frozen? }` in `data.sessions` (`src/library/playlists.js`).
- A session plays from `s.frozen || radio.rebuild(s.recipe, s.count)` (`src/main.js`, play, export, mix). Each item holds `song` (as on air, with `onAir` for a grown song), `plain` (as the director wrote it) and `grown`.
- The Radio's "Apri in Componi" (`#radio-open`, history `data-hist-open` in `src/radio/radio.js`): `knobMovesToPaths(songOut(item))`, stop, `player.openSong(sg)`, which loads the song as `composed` and shows Compose. `songOut` gives the plain song with `profile` set to the profile it played with, so Compose grows it with its own controls (radio-profiles D1).
- The Songs tab opens a composed song with `data-act="open"`; code songs open the code editor instead.

## Decisions

### D1. Saved songs

A playlist row of a saved composed song shows an "Open in Compose" mini button (the same drawn icon as elsewhere for Compose) that calls the Songs tab's open path; a code song opens its code like the Songs tab's "Edit code". A missing song shows no button.

### D2. Session songs

- The session row's button opens a menu listing the session's songs; one press on a song opens it. A one-song session opens directly.
- The items come from the same cache the mix uses (`sessionSongs`), so the song opened is the one heard; a frozen session opens its stored song.
- The copy opened is `knobMovesToPaths(songOut(item))`, through `player.openSong`, exactly as the Radio's button; the playlist and the session are not touched.
- A session marked "may sound different" opens as rebuilt now, and the toast says so.

### D3. Classic and Crescendo

The song opens with the profile it played with. Compose's profile chips (`#live-profile`) switch Classic and Crescendo on the same song, so comparing needs no new control. Opening the same session song twice gives the same song.

### D4. While something plays

Opening stops what plays (as the Radio's button does), so Compose shows the song ready, not playing.

## Risks / Trade-offs

- [Rebuilding a long session to open one song costs time] → rebuild only up to the chosen song (`rebuild(recipe, i + 1)`), or reuse the cache when it is there.
- [A rebuilt session differs from the one saved when the director changed] → the existing "may sound different" mark and a line in the toast; Freeze stays the way to keep it.

## Open Questions

1. **Where the button goes for a session: a menu of its songs, or one button per song in an expandable row?** Recommendation: a menu (D2), the row stays one line like today.
2. **Open a copy or open "linked" so a Save writes back into the playlist?** Recommendation: a copy, saved with Compose's Save as a new song; writing back into a session is not possible without freezing and editing it, too much for this change.
3. **Comparing: open the song once and switch the profile in Compose, or open two copies side by side?** Recommendation: once, with the profile chips (D3); Compose shows one song at a time and the chips already regrow it.
4. **"Take parts": open the song, or pick tracks to bring into the song already in Compose?** Recommendation: open the song in this change; taking single tracks into another song is the saved-patterns path (Patterns tab) and can follow as its own change.
5. **A session with a profile other than Classic or Crescendo (Custom):** Recommendation: open with the controls it had on air (`grown.controls` or `grown.custom`), as the mix does.
