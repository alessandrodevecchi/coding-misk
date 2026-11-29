---
id: radio
related: [radio-commands, styles, artists, material, patterns, narrator, voice, export, library, settings]
code: [src/radio/radio.js, src/endless/director.js, src/endless/transitions.js, src/endless/compilation.js, src/endless/energy.js, src/endless/profile.js, src/endless/growth.js, src/endless/items.js, src/endless/waypoints.js, src/endless/song-options.js, src/radio/song-controls.js]
checks: [npm run check:endless, npm run check:compilation, npm run check:radio-profiles, node --no-warnings tools/check-radio.cjs, npm run check:song-options]
---

# Radio

## What it is

The radio plays endless sessions. A director writes one song at a time from style recipes, plans the transition to the next and keeps going. The same seed and the same options give the same songs, in the app and on the command line (`npm run endless`).

A song on air builds itself like a live build. The listener can steer it from the console.

**Views (layouts-and-navigation D10, D11).** The Radio tab shows the ON AIR strip on top (lamp, song number and title, bar, the pending commands as an accent counter, Play this, Save, Open in Compose, + Playlist, Export and Record, which go into a ⋯ menu when the strip is narrower than 1040 px, the volume), the section navigation (`src/layout/nav.js`, the Automatic, Always index, Always tabs setting) and three views: Console (the curve, then the console), Program (the song on air in detail and the choices for the next songs) and History (Replay and Record from the start, then the songs heard). Each view is made of the panels its placement names (`radio.curve`, `radio.console`, `radio.now`, `radio.compilation`, `radio.next`, `radio.how`, `radio.voices`, `radio.custom`, `radio.seed`, `radio.history` in `src/layout/panels.js`). The last view is remembered in `coding-misk-section-views` (Console the first time). The on-air parts each have a memo (`renderStrip`, `renderCurve`, `renderDetails`, called by `renderNow` on the 4 Hz tick): the strip is built again when the song or the counter changes, the curve when its data change or the song enters the next double phrase, the details when they change or a row of Coming next is reached; between rebuilds only the position marks and the bar text move. A part in a hidden view (or with the Radio tab hidden) is not drawn: it is marked stale and drawn once when its view shows. The browser checks open a part's view with `tools/radio-view.cjs`.

## How it connects

- **Styles and artists.** The director picks parts from the selected styles, or from an artist's taste ([styles.md](styles.md), [artists.md](artists.md)).
- **Material.** Each track plays a preset, a varied preset, a composed part or a saved pattern ([material.md](material.md), [patterns.md](patterns.md)).
- **Console.** Commands rewrite the song on air from a boundary ([radio-commands.md](radio-commands.md)).
- **Voice.** Spoken comments and the voice track come from the recipes ([narrator.md](narrator.md), [voice.md](voice.md)). The Voices group (voice-full-controls D12; in Program it folds at its head, ui-polish-help-voices-complexity D3, `radio-voices` in `coding-misk-voice-folds`, closed with «Narrator on · Track off»; in the New song panel the panel's Voices section is its head) holds the settings for the next songs only, in two blocks: Voice: narrator (its On switch, the knob `talk` with its die, Narrator style and Narrated growth, which stay Custom-only, and a folded Sound part: `narratorSound`) and Voice: track (its On switch, How often and the preset, folded Phrases: phrases per song, kind, ways, Where, and the vocabulary `voice.vocab`, and Sound: `voice.sound`). The switches (`voices: { narrator, track }`) work with every profile and keep every value; off, the narrator stays silent and the next songs get no voice track, the music unchanged. The options go in the session recipe only when they are not the default. The song on air changes only from the console's Voice group ([radio-commands.md](radio-commands.md)).
- **Out.** Sessions can be recorded, exported faster than real time, saved to playlists ([export.md](export.md), [library.md](library.md)).
- **Defaults.** Settings keeps the radio defaults for new sessions ([settings.md](settings.md)).

**Energy and moves.** Each song follows an energy shape. On each phrase boundary the director scores candidate moves (add a track, strip one, brighter, darker, dirtier, more space) and picks those that reach the target.

**Curves.** Next to energy the console shows density, brightness, tension and voice per double phrase. Dragging one sets a soft target for that part of the song on air.

**Growth shape settings on air (reused-lines D5, D6).** A new session records the growth shape settings of Settings, Advanced that differ from the defaults (shapes tried, Try all with Keep, Random order off; not Long song from) in its options (`shapeSearch`). A Live coder song grows with the default search first, so it is ready in time; the radio then grows it away from the page with the settings (`growWide` in `src/radio/radio.js`, `growOnAir(…, { search, wide: true })`), and the wider growth replaces the default one when it arrives at least 20 s before the song starts, at most 60 s after the default growth, and the song has no command. The first song, a skip and a song grown on the page at once keep the default. `shapeSearch.played[n]` records `wide` or `default`; `sessionItems` (replay, export, Node) grows each song as recorded, and a song never recorded with the settings. Measured in Node on 16 radio songs (2026-10-26, machine busy with browser checks): default median 0.85 s, max 4.46 s; Try all (first good one) median 1.44 s, max 7.57 s; Try all (best one) median 1.79 s, max 7.72 s; fixed order median 0.83 s.

**Seeds and replay.** Everything random comes from the seed, through named random sources. Replay plays the session again with every change made while listening. A session saved in a playlist warns when the director version has changed since (`DIRECTOR_VERSION`); one that holds a grown song also records the shapes and growth versions (`SHAPES_VERSION`, `CRESCENDO_VERSION`) and warns when either changes (`sessionVersions`, `sessionOutdated` in `src/library/playlists.js`, `holdsGrown` in `src/endless/items.js`). Freeze stores each grown song as heard, marked `grown` with its profile (and the Custom or Compose controls it had), and never grows it again.

**Continue in radio.** A song from Compose or the Songs tab can be song 0. The radio then goes on in the closest styles. Song 0 keeps the profile it had (radio-profiles D2): a song growing in Compose (Crescendo or Live coder) keeps its profile and the Compose controls with their overrides, recorded in the recipe's `lead` (`profile`, `controls`), and grows as Compose grows it (`leadOnAir` in `src/endless/growth.js`), so the code on screen does not change. An undeclared song playing in blocks takes the session's forced profile and grows as a radio song; a Classic lead plays as written, as before. The director follows the song as written, so the songs after it do not change. Save and Open in Compose give the song as written with the profile it played with (for a generated grown song: the director's song as steered, D1).

**Profiles on air (radio-profiles).** Every generated song gets a profile, from the first source that names one: the session option `profile`, the compilation setup's `profiles`, the artist's `profiles` weights, the declared `profile` of the style that gives the drums (the four `live-coder` family styles), else Classic (`songProfileOnAir` in `src/endless/profile.js`, stream `profile/<n>`). The director writes it as `entry.profile` only when it is not Classic. A saved song in a stream keeps its own profile, then takes the session's forced profile, then the player default (`savedSongProfile`). The Compose profile, its overrides and the Live build switch never reach the radio: a window of Classic songs, all shown, plays with fixed Classic controls (`RADIO_LIVE` in `src/main.js`), as before, and so do the exports of Classic sessions. Three ways to a Live coder session: the Profile option Live coder, the compilation preset `live-coder`, or the built-in artist Cursor Bloom (`cursor-bloom`, mostly Live coder by its own weights).

**Growth on air.** `src/endless/growth.js` turns a director song into its written form (clips that follow the steps, same sound bar by bar) and grows Crescendo and Live coder songs from it with the Compose engine, seeded by the song id. Fitted duration by default: the growth replaces the bars before a section boundary from the reference section on, so the song stays within a phrase of its plan; an artist's `growth.duration: free` (or the Custom profile's duration) makes the song longer. The typed opening only after a cut or an interlude, no metamorphosis. The radio grows each new song in a Web Worker (`src/endless/grow-worker.js`, a growth takes up to a few seconds), with the page's voice context and language; the first song, a skip and a song still growing when it goes on air grow in the page.

**Growth marker.** A new session records `growth: 2` in its recipe (`GROWTH_ON_AIR` in `src/endless/items.js`). `sessionItems` grows Crescendo and Live coder songs only when the recipe has it, so a recipe saved before the radio grew its songs (stages 1 to 3, or older) replays every song in blocks, as it was heard. Version 2 (stage 5): a command on a grown song is a waypoint of its growth (`waypointsOnAir`); a recipe of version 1 (stage 4) replays its steered grown songs grown again from the steered song, as heard then. The radio's replay, playlists, frozen songs and exports follow the same rule. An export with the radio off starts a new recipe with the marker and keeps it only when one of its songs grows, so a Classic export's recipe does not change.

**Commands on a grown song (D9, D10).** A command is the next waypoint: the steps before its boundary stay, small typed moves lead to the song as the director rewrites it, the rewrite's written form plays from the arrival (`steerOnAir` in `src/endless/waypoints.js`, in the growth worker in the app; the worker also sends the director's view back, so the page no longer makes it twice per press). A Classic song's command is steered in the growth worker too (`steerPlain`, #82); until the answer the window is not made again, since the song is the same. The boundary is the first that leaves time to type the edit; the queue shows it. Details in [radio-commands.md](radio-commands.md). A steered song keeps the song before its commands as `codeRef`: its song functions and written levels, so the code already shown keeps its function names.

**Coming next (after-tests-oct28 D1, D2).** Under the song on air, "Coming next" lists the next three bars where something changes (`nextRows` in `src/radio/next-changes.js`). Each row names its steps with a label per build action (`stepLabel`: "+ Bass", "Kick: variant 1", "Pad: with the others", tracks by name), then the voices: `V:N` (narrator) or `V:T` (voice track) with the words heard on that bar in italics. The words come from `spokenSchedule` in `src/song/build.js`, the same narrator lines `voiceCode` writes (`narratorLines`), built from the song on air as its code is (`liveBuildOf`: the controls' narrator style and the code-of-the-moment steps). A step's own phrase is never quoted: a poetic image, a narrator that yields to the voice track or is off, a line without a sample read as they sound. A voice-track line has a row of its own where no step falls; a section step with no words has no row.

**Code on air (D7, D8).** The window song is split by song (`src/live/air-code.js`): each song's tracks and steps (`windowPart`) keep the window's sections, so lanes and bars stay the same. The song on air is written with its own controls: Classic, the profile's own on air (`airControls`, never the Compose overrides) or the Custom ones. The panel shows it; the next song is shown after a `// ==> title` line when `incoming` says so, or plays hidden. A hidden (or shown) song that is not on air is written in full technical form with Classic controls, its constants renamed (`n<k>_section1`), its orbits moved up by 20 (`HIDDEN_ORBIT`, past the voice instrument's 13 and 14 and the narrator's 15 and up), and its `S$:` lines played alone only within itself. The code evaluated is the panel's text, the song on air's hidden tail (mixer, lanes, voice), then the hidden songs at the bar the player shows (`run(shown, bar)`). When the song on air changes, the new song's code appears whole at once. The written plan of the song on air (`planWritten`, the lines typed ahead and the returning lines edited while muted) is made in a worker of its own when a window is prepared (`planAway` in `src/main.js`, `planWork` and `setPlan` of `airCode`, #82): the same pure code from a copy of the window's part, the controls, the language and the samples; without the worker the page makes it in slices, as before.

**Voice samples loaded ahead (#82).** The voice samples of a song come from its own schedule as it is written on air (`voicesOf` in `src/radio/radio.js`: `spokenNeeds` of its live build, the list its captions use), never from the window's build: the window keeps the growth bound of the song on air only, so the next song's refrains in its growth were missing and loaded on its first bar. Once the next song is made (40 % of the song on air) its samples load one at a time, a task each (`player.preloadVoices`, the queue in `src/main.js`). A start, a seek or a skip waits for the samples of its first 4 bars (at most about 100 ms, never past the bar it starts on) and loads the rest after, in bar order; the samples of a window going on air go before those of a later song, and up to 4 new ones (a typed line) load at once, never behind the sample loading. `tools/check-voice-preload.cjs` measures it with the CPU slowed 4 times. A phrase of mine (the session's snapshot, `recipe.mine`) said by a voice with its own speaker gets that speaker's sample: the radio asks the voice helper for it also when the default voice has the text (`needs`, the rule `missingNeeds` it shares with Compose), and the default voice says it until the sample exists. A sample that arrives after the next song was preloaded is queued for it at once (`samplesArrived`), so it loads before the next song's first bar; `check-voice-preload.cjs --speaker` covers it (radio-phrase-speaker). The narrator's built-in lines (the director's phrases, the interlude comments, the poetic images) play with the sample of the speaker drawn for the song's narrator: `tools/voice.mjs` makes them for the default voice and every speaker in `SPEAKERS`, because the director can draw any speaker for any style. In the radio, every built-in line whose speaker has no sample of its own (a narrator line, a voice-track line or a vocabulary entry) is also asked from the voice helper, the next song first, each sample once per page; the default voice says it until the sample exists, with the `[voice] … no sample in …` note. Compose keeps its rule (radio-narrator-speakers).

**Shared options (new-song-panel D1, D2).** The options of how a song is made live in `src/endless/song-options.js`: `createSongOptions` reads and migrates a stored options object and builds the director options (`directorOptions`). Two instances: the radio's under `coding-misk-radio` (the same values as before) and the New song panel's under `coding-misk-new-song`, started from a copy of the radio's song values (`SONG_KEYS`, never the session fields: transition, harmony, incoming, compilation, scope, dice range); "Prendi dalla radio" copies them again. A change in one never changes the other. `length` goes to the director only when it is set (the panel's Durata, and the radio's own Durata row since phase 8), with `lengthHeard`.

**Durata in the radio (new-song-panel phase 8).** A Durata row under the How controls sets the length heard of the next songs (`length` in the radio's store and in the session recipe, so a replay is the same). A song drawn with it grows on air inside its plan even when the artist or the Custom profile asks for a free growth (`fitted` in the growth context, in `generate` and in `sessionItems`, so replays and exports agree). With a compilation each song keeps the Durata too: `howOf` (`src/endless/items.js`) carries `length` and `lengthHeard` into `compilationOptions`, as it carries the other How choices (#82). A change applies to the songs not yet queued: a song already prepared keeps its length, and the toast says so. Choosing the free growth in the Custom profile turns the Durata off, with a line. Without a Durata nothing is sent and nothing changes. The controls (artist, styles, genre chips, knobs with dice, sounds die, material, Profile, Custom profile, Voices group) are drawn and handled by `src/radio/song-controls.js` for both views, with a `prefix` for the ids (`radio` keeps the old ones).

## Options

<!-- generated:radio-knobs -->
| Option | Name | Default | What it does |
| --- | --- | --- | --- |
| `chaos` | Chaos (it: Caos) | `0.3` | 0: each song in one style, taking turns. 1: drums, bass, harmony, lead, pads and voices from different styles |
| `energy` | Energy (it: Energia) | `0.6` | Raises or lowers the energy of every song: more tracks, busier drums, more open filters, more drive |
| `complexity` | Complexity (it: Complessità) | `0.5` | How many tracks play together and how much the material moves away from the presets |
| `talk` | Voice: narrator (it: Voce: narratore) | `0.5` | How often the narrator comments the changes of the song: 0 never, 0.5 about half of the changes, 1 almost every change. It does not touch the voice track (Voices group) |
| `minutes` |  | `15` | no help text: described below |
| `transition` | Transitions (it: Transizioni) | `artist` | How one song turns into the next: as the artist likes it, or always the same kind. Applies from the next transition. |
| `harmony` | Harmony (it: Armonia) | `artist` | Compatible: the next song is a fifth away with a close tempo. Free: any key and tempo. |
| `material` | Material (it: Materiale) | `mix` | Where the parts of the songs come from: the patterns as written, varied patterns, parts composed by the generator, or as each style says. |
| `profile` | Profile (it: Profilo) | `artist` | How the radio's generated songs grow. As the artist and style say: they decide, songs of the live coder styles grow like a live coder. One profile: it applies to every generated song, with any artist, compilation or style, from the next song. Custom: the same controls as Compose, set here. Saved songs keep their own profile |
| `sound` |  | `0` | no help text: described below |
<!-- /generated -->

`minutes` is the length of a session on the command line (`--minutes`); the radio in the app plays until it is stopped. Styles, chaos, energy, complexity, voice, material and profile apply from the next song prepared. `profile` is `artist` or one of `classic`, `crescendo`, `switch`; it overrides the artist's and the style's profile without changing which artists or styles play. A recipe saved without it replays as `classic`. Settings → Radio keeps its default.

`sound` (random-sound-params, #94) turns on composed drum tones and per-hit variation: 0 plays as before, `SOUND_VERSION` (1) gives every drum track of a new song a `tone` and each drum and melodic track a `vary` drawn from their own streams, so every other draw stays as at 0. New radio sessions, compilations and New song panel songs record `sound: 1` in their recipe; a recipe without it reads 0 and replays as it was heard, and the command line keeps 0 unless `--sound 1` is given. A session saved with an older `sound` than the app's warns that it may sound different. See [material.md](material.md).

The console's Profile control also offers **Custom** (owner decision 4): the same controls as Compose in a section that folds to a one-line summary. The recipe records the profile the combination amounts to (`profile`) and the combination itself (`custom: { base, controls }`, `profileOptions` and `customControls` in `src/endless/profile.js`); the songs grow and show their code with it, and a replay plays it the same. Without a duration of its own it is fitted.

**Display options on air (radio-profiles 9.1).** The Custom controls that change only how the code looks (`DISPLAY_CONTROLS` in `src/live/profiles.js`: title, comments and their options, technical functions and their options, lit notes, line breaks, human typing, mistakes) also reach the song on air when the listener changes them, and the songs already prepared: each item keeps them as `display`, its controls are `withDisplay(controls, display)`, and `player.swap` hands the window over, so the change shows from the song's next code edit; the sound and the growth do not change. The growth controls (build, growth, duration, shape, code view, generator, narrated) apply from the next song. Display changes are not recorded: a replay shows the code with the console's Custom display options when it starts (`S.display`, only with Custom picked), else as recorded. The exports keep the recorded controls.

**Incoming song** (`incoming`, console only, not in the recipe: it never changes the sound): `profile` (default: a Classic song is shown, a growing song is hidden), `hidden` or `visible`.

<!-- generated:transitions -->
| Transition | Name |
| --- | --- |
| `mix` | Mix |
| `morph` | Morph |
| `break` | Break and riser (it: Break con riser) |
| `echo` | Echo out (it: Eco in uscita) |
| `interlude` | Interlude (it: Interludio) |
| `cut` | Cut (it: Stacco netto) |

Harmony modes: `compatible` Compatible (it: Compatibile), `free` Free (it: Libera).
<!-- /generated -->

- `mix`: the next song starts under the last bars; the current one fades and filters out.
- `morph`: the current tracks leave one at a time while the next song builds in.
- `break`: the last phrase keeps pad and texture, a riser climbs, the next song starts with a crash.
- `echo`: delay and reverb on the last two bars; the next song starts under the tail.
- `interlude`: a near silence with a spoken comment.
- `cut`: a plain end and start.

The option `transition` is `artist` (the artist's weights) or one kind. `harmony` is `artist`, `compatible` or `free`.

**Compilation.** The radio changes artist, genre, styles and knobs on its own, every song or every two to four songs. A setup limits genres, artists and knob ranges. Its `profiles` is `null` (artists and styles decide) or weights over the profiles of the generated songs; the `live-coder` preset is the journey with `{ "switch": 1 }`.

<!-- generated:compilation-presets -->
Compilation: The radio changes artist, genre, styles and knobs on its own: every song, then every 2 to 4 songs, then off.

| Preset | Name | Movement | Genres | Knob ranges |
| --- | --- | --- | --- | --- |
| `everything` | Everything (it: Tutto) | `free` | all | chaos 0-1, energy 0-1, complexity 0-1, talk 0-1 |
| `journey` | Journey (it: Viaggio) | `journey` | all | chaos 0.15-0.7, energy 0.3-0.9, complexity 0.3-0.8, talk 0.2-0.8 |
| `max` | Max | `free` | all | chaos 0.6-1, energy 0.7-1, complexity 0.6-1, talk 0.3-0.9 |
| `club` | Club | `journey` | techno, trance, house, drum-and-bass, synthwave | chaos 0.15-0.7, energy 0.6-0.95, complexity 0.3-0.8, talk 0.2-0.8 |
| `chill` | Chill | `journey` | ambient, jazz, hip-hop, synthwave | chaos 0.1-0.45, energy 0.2-0.6, complexity 0.3-0.8, talk 0.2-0.8 |
| `live-coder` | Live coder | `journey` | all | chaos 0.15-0.7, energy 0.3-0.9, complexity 0.3-0.8, talk 0.2-0.8 |
<!-- /generated -->

## Example

```sh
npm run endless -- --styles berlin-techno,jazz --chaos 0.5 --minutes 20 --seed aurora --join
```

This writes the session to `songs/endless/` (git-ignored) and prints one line per song and per phrase. The same seed gives the same session. A steered song from a seeded session is in [radio-commands.md](radio-commands.md#example).

## Where to read more

- [docs/ENDLESS.md](../ENDLESS.md): sessions, plans, energy, moves, transitions, steering, curves, determinism, checks.
- [docs/ARCHITECTURE.md](../ARCHITECTURE.md#radio): the window song and the player.
- The Guide card `radio` in `src/guide.js`.
