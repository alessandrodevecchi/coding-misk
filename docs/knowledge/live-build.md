---
id: live-build
related: [profiles, growth-shapes, songs, ideas, narrator, comments-and-functions]
code: [src/song/build.js, src/song/crescendo.js, src/song/coder.js, src/live/live-code.js, src/song/typing.js, src/live/new-song-panel.js, src/endless/new-song.js]
checks: [npm run check:crescendo, npm run check:live-code, npm run check:typing, npm run check:functions, npm run check:song-options, node tools/check-new-song.cjs]
---

# Live build

## What it is

A live build is a song that builds itself while it plays. It starts from silence. Each change is typed into the code panel during the bar before it, and sounds on its bar.

In Compose the Live build switch and every growth option (profile, style, growth, duration, shape, code view, generation, comments, names, functions, options) are in the Growth view (layouts-and-navigation D13, [songs.md](songs.md)); the voice blocks went to the Voices view.

The changes are steps: a list of timed actions in the song's `build` field. A step can also carry a short comment, shown on the stage and spoken by the narrator.

## How it connects

- **Where steps come from.** A song can write its own steps ([songs.md](songs.md)). Without them, the "Live build" switch derives steps from the clips. Crescendo and the Live coder growth compute steps from the song as written.
- **Profiles.** The profile picks blocks, Crescendo or the natural growth, and how the code looks and types ([profiles.md](profiles.md)).
- **Shapes.** The natural growth of the Live coder follows a growth shape ([growth-shapes.md](growth-shapes.md)).
- **Ideas.** In the Live coder growth a part written as an idea grows from its simple form: a bass from one note per beat to its cell ([ideas.md](ideas.md)).
- **Code.** `liveCode` writes the code of each step with the comment and function options ([comments-and-functions.md](comments-and-functions.md)).
- **Voice.** Step comments are spoken by the narrator ([narrator.md](narrator.md)).
- **Hand coding.** Typing in the code panel stops the steps and the music goes on. "Resume live build" types the song's code back. When the code was typing a change at that moment, the change is completed at once (its lines flash for about a second) and the key, paste, cut or drop applies to the completed code; nothing is evaluated until Ctrl+Enter, and Ctrl+Z never brings back half-typed code (the code the app writes is not in the undo history).

**Growth of a radio song.** The director writes its own steps. `writtenForm` in `src/endless/growth.js` turns them into clips (same sound bar by bar; rack and comments stay steps), then `crescendoSong` grows the part from a section boundary with `budget`, `span` and `noEnding` rules, so the song keeps its planned length within a phrase ([radio.md](radio.md)).

**Four growths.** `crescendo`: small steps, a change every one to four bars. `gradual`: a track enters with few lines, functions arrive one at a time. `natural`: like a live coder, four to six waypoints drawn at the start and small moves between them. `follow` ("Follow the song", track-to-code D18): no growth at all; the song as written plays from bar 1 (a song that starts full shows its first lines whole), and every section or clip change is a step typed by the Live coder's typist just before its bar, with the written part's plan (lines typed ahead, muted lines kept for later). `followSong` in `src/song/crescendo.js` makes it: a step at bar 0 and at each clip start and end, `crescendo.growth` 0, no ending. It is offered for every song in Compose, never a default (no fixture moves), and decoded tracks use it, so a song opened from the Decode tab shows the same code in Compose. `npm run check:live-code` plays every built-in song with it (the same notes as the song as written at every step).

**Typing.** Human typing waits, types at an uneven pace and makes mistakes it fixes. A new line that cannot be typed at a person's pace before its step is pasted whole. With free duration the step waits for the typing instead. A long new line (40 characters or more) like a line above it is pasted as a copy and edited; since reused-lines (D3) one like a line the code showed earlier in the song and no longer shows is copied from that earlier code the same way, after a short pause to look it up (`typingPlan(…, { earlier })`, `L.earlier(bar)` in `src/live/live-code.js`), in the growth and in the written part.

**Lines kept for later (reused-lines).** In the written part of a Live coder growth a line that goes silent and comes back stays muted when that is cheaper to type (costed on the code as shown, the line's own share), a line replaced by another pattern of its track stays muted above it until it returns, a muted line that returns changed is edited while still muted at the quiet step of its silence, and a new line of a crowded coming step may be typed ahead, muted, at a quiet step of the written part or of the growth (lines-ahead-balanced D2; never at bar 0 or a rushed step; `src/live/written-plan.js`). Details in [comments-and-functions.md](comments-and-functions.md).

## Options

The options of a build are profile controls ([profiles.md](profiles.md)). The step actions are the song format's:

<!-- generated:build-actions -->
Step actions (`BUILD_ACTIONS`): `add`, `remove`, `set`, `pattern`, `rack`, `unrack`, `hide`, `reveal`, `clone`, `comment`, `notes`, `variant`, `mute`, `unmute`, `solo`, `unsolo`, `mask`.
<!-- /generated -->

- `add` and `remove`: a track starts or stops playing.
- `set`: settings of a track from now on.
- `pattern`: every clip of a track plays another pattern, or a variant level (`A~1`, `A~2`, made by Crescendo).
- `rack` and `unrack`: add or remove a rack device.
- `hide` and `reveal`: leave the functions of some settings out of the code, so Strudel's defaults apply, then bring them back.
- `clone`: a track starts playing with the notes, shared settings and shown functions of another track, like a line copied from above.
- `comment`: some functions of a track's line become comments (`// .lpf(800)`); `on: false` brings them back.
- `notes`: new notes, rows or steps for a track's patterns.
- `variant`: switch on a prepared variant of an idea; its line loses the `//`.
- `mute` and `unmute`: the line stays in the code with `_$:`, or loses the `_`.
- `solo` and `unsolo`: the line plays alone with `S$:`, or loses the `S`.
- `mask`: a mask per phrase on a track's lines, such as `"<1 1 0 1>"`.

**New song panel (new-song-panel, #78).** Nuovo brano in the Compose title row opens an inline panel (`src/live/new-song-panel.js`) under it; × or Esc closes it, and it stays open across reloads (`coding-misk-new-song-open`). The quick row: Da zero (the empty song with one drum track, no configuration of its own), Artista (with its die), Preset (with save and delete), Seme (empty: a new one; after Genera it shows the seed used), Genera and Sorprendimi. Five folded sections with a summary each (`coding-misk-new-song-folds`): Stile e genere (genre chips, styles, dice, the three knobs), Profilo e crescita (Profile and every Custom control; touching one turns the profile into Custom based on it, Live coder for the artist's choice), Voci (the radio's two voice blocks), Materiale (the material and the Generator, disabled in blocks), Durata (Come lo stile, Breve, Media, Lunga, Esatta in minutes, next to Durata della crescita). The controls are the radio's own functions (`src/radio/song-controls.js`) on the panel's own values (`coding-misk-new-song`, [radio.md](radio.md)). Genera (`generateSong` in `src/endless/new-song.js`) makes one director song from them and opens it unsaved with the chosen profile as its own configuration ([profiles.md](profiles.md), song-own-settings). Sorprendimi (`surpriseValues`) draws every value from one seed, writes them into the panel and generates with that seed: the same seed gives the same values and song.

**Length target (D12).** With a Durata the director draws the written song one phrase shorter than the range (`length`, `lengthHeard`), and the song keeps `config.durationTarget` (`{ length, phrase }`). While it holds, a growing build grows with the growth duration `planned` (`controlsOf` in `src/live/song-config.js`): `composeGrowth` in `src/endless/growth.js` grows it as the radio grows a song on air (the growth takes the written bars before a section boundary), in the page, the Compose worker, the card length and the exports alike; Classic plays the written song. So a profile switch in Compose keeps the heard length within a phrase. Libera (or the fitted growth) in Durata della crescita removes the target (`setDuration`), with the line "La durata scelta non vale più". A song the growth cannot plan grows fitted. Songs without a target grow as before.

## Example

<!-- generated:example-growth-step -->
The Ideas example in the Live coder profile. Shape drawn: opening `full-kick`, pace `slow`, development `second-section` (from opening seed, pace seed, development seed).

The pattern lines that the step at bar 32 rewrites, before:

```js
pad: chord("Am").anchor("c4").voicing()
  .s("supersaw").attack(.4).release(1.2)
  .room(.85).degradeBy(0.5)
```

After:

```js
pad: chord("Am").anchor("c4").voicing()
  .s("supersaw").attack(.4).release(1.2)
  .room(.85).degradeBy(0.5).seg(16)
```

The steps at that bar:

```json
[
  {"at":32,"rack":{"track":"pad","device":"seg","steps":16}}
]
```
<!-- /generated -->

## Where to read more

- [docs/SONG-FORMAT.md](../SONG-FORMAT.md#live-build): every step field.
- [docs/COMPOSING.md](../COMPOSING.md#live-build): writing a build, Crescendo, profiles, shapes.
- [docs/ARCHITECTURE.md](../ARCHITECTURE.md#live-build) and [hand live coding](../ARCHITECTURE.md#hand-live-coding).
- `node --no-warnings tools/song.mjs steps <file>` lists the steps of a song.
