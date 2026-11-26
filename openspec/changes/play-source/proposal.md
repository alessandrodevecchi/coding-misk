# Proposal

## Why

The UI analysis of 2026-11-12 (#44, problem 4) found the same command in several places, sometimes in disagreement: in Decode, with a file open, the player bar says «Prima luce» (the song in Compose) and its Play does not play the file; the Radio has Stop, Pause and Skip in the tab and again in the bar. On 2026-11-26 the owner chose P4 b, "the bar controls what is sounding" (mockup `02d-suonare-sorgente.html`), and added a quick button in the bar for long tabs, where the tab's own Play can be many scrolls away.

## What Changes

- **The bar follows what sounds, not the tab you look at.** Changing tab never changes what Play, Pause, Stop, Previous, Next and the timeline do. The bar shows the title and its source, a link to the tab it came from (`«Prima luce» · da Radio`); a click on the source opens that tab.
- **One «Suona questo» per tab with an object of its own.** Compose (its song), Decode (the open file), Playlists (the open playlist), Radio (a session with the tab's settings) and Patterns (the selected pattern's loop) show one «Suona questo» / "Play this" button. It puts that object in the bar and starts it, replacing what was playing. While the object sounds from the bar (playing or paused), the tab shows only its name and its state in the bar.
- **Duplicates out.** Decode's Play/Pause and Stop, the Radio's Stop, Pause and Skip, Compose's Pause and Stop, the Patterns detail's Stop go: the bar has them. Kept: the radio volume (decided in `player-bar`), Compose's «Suona da questa sezione» (it starts from the chosen section, which the bar cannot), per-row Play keys in lists (songs, playlist rows, pattern cards, lessons, sounds).
- **Quick button in the bar:** «Suona da qui» / "Play from this tab", shown only when the visible tab has an object of its own that is not the bar's source. It does what that tab's «Suona questo» does.
- **Space bar:** with nothing playing or paused, in a tab whose object is not in the bar, Space is «Suona questo»; otherwise Space controls the bar.
- **Stop of the radio** from the bar ends the session as the tab's Stop did (a recording stops too); with the radio stopped and still the bar's source, Play starts a new session.

## Capabilities

### New Capabilities

- `app/play-source`: the bar's source and its link, «Suona questo» per tab, the quick button, the Space rule.

## Impact

- `index.html` (bar: source link and quick button; Compose: Pause and Stop out, the «Suona questo» slot), `src/main.js` (source of the bar, tab objects, transport, Space), `src/player/play-here.js` (new: the shared «Suona questo» block), `src/decode/tab.js`, `src/radio/radio.js`, `src/library/playlists-tab.js`, `src/library/patterns-tab.js`, `src/style.css`, `src/i18n.js`, `src/guide.js`.
- Checks: `check-decode.cjs` (Space rule; Pause and Stop from the bar), `check-decode-library.cjs`, and the checks that click the radio's Stop, Pause or Skip or the pattern detail's Stop use the bar's keys.
