# Design

## D1. The bar's source

The source is what the transport last started: `mode` and `source` in `src/main.js`. A function `sourceTab()` maps it to a tab:

| Source | Tab |
| --- | --- |
| Decode file in the bar (`mode === 'decode'` or the file playing) | Decode |
| `mode === 'radio'` | Radio |
| `mode === 'track'` | Compose |
| a song of a playlist (the queue's current song, or the playlist mix) | Playlists |
| `source.kind` `song`, `pattern`, `lesson`, `sound` | Songs, Patterns, Lessons, Sounds |

`decodeHere()` loses its "open in the Decode tab while nothing plays" clause for the transport (`decodeInBar()`): the bar no longer follows the tab. The stage video keeps the old rule (`decodeShown()`): a file open in Decode still shows its picture on a stopped stage.

The bar's Stop on the radio calls the radio's own stop (the session ends, a recording stops), as the tab's Stop did. With the radio stopped and still the source, the bar says «Radio» and Play starts a new session with the tab's settings. The bar's Stop on Decode goes back to the file's start, as the tab's Stop did.

## D2. Source link

After the title, a button `#pb-src` reads «da {tab}» / "from {tab}" with a small arrow, in the cyan of links (accent in light and amber display colour in hardware). A click opens the tab (`showTab`, with its mode). Hidden when nothing has been played yet in a session other than Compose (the source is then Compose: «da Componi» is still shown, it is true). On a phone (under 480 px) the title is hidden and the link shows only the tab name.

## D3. Tab objects

One registry in `src/main.js`, `tabObject(tab)`, returns `{ name, isSource(), sounding(), play() }` or null:

| Tab | Object | «Suona questo» does | Old buttons |
| --- | --- | --- | --- |
| Compose | the song open | starts the song from the beginning in the bar | Pause and Stop of the song bar removed; «Suona da questa sezione», Loop section, Follow stay |
| Decode | the open file | plays the file (`#dc-play`) | the file's Play/Pause and Stop removed; the time readout stays |
| Playlists | the open playlist | plays it from its first song (`#pl-play`) | Play from this song on each row stays |
| Radio | a session with the tab's settings | starts the radio (`#radio-start`) | Stop, Pause and Skip removed; Add to playlist and the volume (wanted duplicate) stay |
| Patterns | the selected pattern's loop | loops it (`[data-pn-toggle]`) | the detail's Stop removed; the Play/Stop key on each card stays |
| Songs, Lessons, Sounds, Voices, Guide, Styles, Artists, Genres, Settings | none (lists of items with their own keys, previews, or links to the radio) | — | — |

`isSource()` is true when the object is the bar's source: Compose `mode === 'track'`; Decode the file in the bar; Playlists the queue or mix of that playlist; Radio `mode === 'radio'` and on; Patterns the loop of that pattern (or queued at the next bar). `sounding()` is `isSource()` and playing or paused.

The shared block (`src/player/play-here.js`): while the object does not sound, a primary 44 px button «Suona questo» with a play icon, and under it «prende il posto di {title} nella barra» when something else plays or is paused; while it sounds, a line «Nella barra» with the name and «in riproduzione» or «in pausa» and three bars that move while it plays. The tabs render the block in place of their old Play; `main.js` fills it and refreshes it on each frame when its state changes. The ids the checks know stay on the button (`dc-play`, `pl-play`, `radio-start`, the `data-pn-toggle` attribute). The Compose block sits in the arranger's top row (`#sc-here`), not at the bottom.

A source stopped by the bar's Stop is still the source, but it does not sound, so its tab shows «Suona questo» again (the tab is where one looks for it).

«Suona questo» of a non-Decode object stops a playing Decode file first (before: the two could overlap when a song card was played during a file).

## D4. Quick button

`#pb-here` in the bar, after the source link: an outline button with the play icon and «Suona da qui» / "Play from this tab", tooltip «Suona {name} ({tab}) al posto di {title}». Shown only when `tabObject(curTab)` exists and is not the source. On a phone it floats above the bar's right end (the bar has no room left), at 36 px.

Labels considered: «Suona questa scheda» (reads like the tab itself plays), "Play from here" (reads like "from this position" in English, next to the timeline). Chosen: «Suona da qui» / "Play from this tab".

## D5. Space

`keydown` Space (not in a field, a button or the editor): if nothing plays and nothing is paused (the radio's pause included) and `tabObject(curTab)` exists and is not the source, it is «Suona questo»; else the bar's Play/Pause. In Decode this keeps "Space plays and pauses" once the file is in the bar.

## D6. Checks

- `check-decode.cjs` "Space plays and pauses only": with the Compose song stopped in the bar, Space plays the file (Suona questo), Space pauses it, Space plays it again; Space with the Compose song playing pauses the song, not the file.
- Clicks on the removed buttons use the bar: `#dc-stop` → `#stop`, `#dc-play` used to pause → `#play`, `#radio-pause` → `#play`, `#radio-skip` → `#pb-next`, `#radio-start` while the radio is on → `#stop`, `[data-pn-toggle]` while that loop plays → `#stop`.
