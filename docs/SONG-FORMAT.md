# Song format v2

Reference for the JSON song files in `songs/`. A song is sections (the timeline and the harmony) plus a free list of tracks; each track has named patterns and clips that place a pattern on bars. The guide with worked examples is [COMPOSING.md](COMPOSING.md).

Check a file with `node --no-warnings tools/song.mjs validate songs/my-song.json` and print its Strudel code with `compile`. `npm run check:songs` validates every file in `songs/` and checks the built-in tracks.

## Song

```json
{
  "format": "coding-misk/song",
  "version": 2,
  "id": "night-drive",
  "title": "Night Drive",
  "look": "edgerunners",
  "style": { "en": "One line about the track", "it": "Una riga sul brano" },
  "sections": [],
  "tracks": []
}
```

| Field | Required | Value |
| --- | --- | --- |
| `format`, `version` | yes | `"coding-misk/song"`, `2` |
| `id` | yes | lowercase letters, digits, hyphens; unique in the library |
| `title` | yes | shown in the app |
| `look` | no | visual: `palco`, `pixel`, `tramonto`, `montagne`, `spazio`, `sonar`, `edgerunners` |
| `style` | no | `{ "en", "it" }` description |
| `tags` | no | `{ "genres": [...], "styles": [...], "free": [...] }`: genres from the fixed list (`techno`, `trance`, `house`, `synthwave`, `drum-and-bass`, `industrial`, `rock`, `metal`, `hip-hop`, `pop`, `jazz`, `country`, `ambient`, `experimental`), style recipe ids, free tags (lowercase, at most 24 characters). The Songs tab adds the genre of each style to the song's own genres and shows style tags with the style's current name. |
| `inspiration` | no | `{ "en": "...", "it": "..." }`: what inspired the song, a short note per language (at most 120 characters). The texts for sharing mention it in a sentence of their own. |
| `origin` | no | `"endless"` for songs made by the director; kept when the song is saved from the radio |
| `cover` | no | a song written from a decoded track (Decode tab): `{ "title": "Night Run", "artist": "Some Band", "attribution": true }`. With `attribution` true (or left out) the title line of the code reads `// coding-misk · cover of "Night Run" by Some Band` (without "by" when there is no artist); with `false` it holds the song's title only. No audio or file reference goes with it |
| `narrator` | no | how the narrator speaks: `"explain"` (default, it says what each step does) or `"poetic"` (a short image before each track comes in and a short image of movement at the other steps with a comment), or `{ "style": "poetic", "lines": { "bass": [{ "en": "…", "it": "…" }], "any": […] } }` with the song's own images by track type. See [Voice instrument](#voice-instrument) |

## Sections

Sections follow each other on the timeline. They hold everything shared by all tracks: tempo, meter, key and chords, plus the transition cues.

| Field | Default | Value |
| --- | --- | --- |
| `name` | required | unique name; clips refer to it |
| `bars` | required | 1 to 256 |
| `bpm` | 138 | 40 to 240, real BPM (also in odd meters) |
| `bpmEnd` | `null` | ramp to this BPM by the end of the section |
| `key` | `A` | `E F F# G A B C D` |
| `chords` | `epica` | progression, one chord per bar, repeating: `epica notturna euforica ipnotica malinconica cyber pendolo anthem ascesa andalusa prog lofi jazz frigio drone tensione arcade dorico` |
| `meter` | `4/4` | `4/4 3/4 5/4 7/8` (16, 12, 20, 14 steps per bar) |
| `swing` | 0 | 0 to 1 |
| `fade` | 0 | bars of crossfade from the previous section; tempo ramps over them too |
| `crash` | false | crash on the first beat (played by drum tracks with a clip starting here) |
| `breath` | false | half a bar of silence at the end, before a drop |
| `fill` | false | snare roll in the last bar (drum tracks) |

Progressions are written in A minor and moved to `key`; see `PROGS` in `src/music.js` for the chords.

## Tracks

```json
{ "id": "riff", "name": "Guitar riff", "type": "guitar", "settings": {}, "rack": [], "patterns": { "A": {} }, "clips": [] }
```

- `id`: unique in the song. `name`: label in the code and UI (defaults to `id`). `mute`, `solo`: `true` leaves the track out of the code (solo: every other track). `pinned`: settings fixed against live build steps (a list of setting names): the track's own value holds even where a `set` step would change it.
- `soundRolls`: the sounds the sound dice rolled on the track in Compose (random-sound-params D10), written by the app: `{ "cur": 3, "rolls": [{ "n": 1, "settings": { "wave": "…", "cutoff": 900 }, "rack": [], "fm": null }] }`. `cur` is the sound the track has now; each entry holds the settings the dice may change (`wave type kit tone cutoff reso drive delay room vary`), the whole rack and the FM device the dice owned. At most 12 entries. The compiler ignores it.
- `type`: `drums bass guitar arp hook pad texture riser code voice spoken`. Any number of tracks of any type (`voice` is the narrator, `spoken` the voice instrument).
- `settings`: how the track sounds. Missing settings take the defaults below.
- `patterns`: named patterns (`"A"`, `"verse"`, …), what the track plays.
- `clips`: where it plays. A track plays nothing outside its clips.

Each track gets its own orbit (bus), so its delay and reverb are independent.

### Rack

`rack` is an ordered chain of devices added after the instrument, for the whole track. Each device is one Strudel function; missing values take the defaults, `"on": false` bypasses it.

```json
"rack": [
  { "device": "delay", "amount": 0.35, "time": 0.1875, "feedback": 0.5 },
  { "device": "pan", "motion": "slow" }
]
```

| Device | Values (defaults) | Strudel |
| --- | --- | --- |
| `echo` | `count` 3 (2 to 8), `time` 0.125, `feedback` 0.5 | `.echo(count, time, feedback)` |
| `off` | `time` 0.125, `semitones` 12 (melodic tracks) | `.off(time, x => x.add(note(semitones)))` |
| `ply` | `times` 2 (2 to 4) | `.ply(times)` |
| `degrade` | `amount` 0.3 | `.degradeBy(amount)` |
| `rev` | none | `.rev()` |
| `jux` | none | `.jux(rev)` |
| `delay` | `amount` 0.4, `time` 0.1875, `feedback` 0.45 | `.delay().delaysync().delayfeedback()` |
| `reverb` | `amount` 0.4, `size` 0.6 | `.room().roomsize()` |
| `distort` | `amount` 2 (0 to 8) | `.distort()` |
| `shape` | `amount` 0.4 | `.shape()` |
| `crush` | `bits` 6 (1 to 16) | `.crush()` |
| `coarse` | `amount` 8 (1 to 32) | `.coarse()` |
| `phaser` | `rate` 1, `depth` 0.6 | `.phaser().phaserdepth()` |
| `tremolo` | `rate` 8 per bar, `depth` 0.7 | `.tremolosync().tremolodepth()` |
| `vowel` | `vowel` a (`a e i o u`) | `.vowel()` |
| `hpf`, `lpf` | `cutoff` (Hz), `reso` 0 | `.hpf().hpq()`, `.lpf().lpq()` |
| `pan` | `position` 0.5, `motion` fixed (`fixed slow fast`) | `.pan()` |
| `adsr` | `attack` 0.01 (0 to 2 s), `decay` 0.2 (0.01 to 2 s), `sustain` 0.6 (0 to 1), `release` 0.3 (0.01 to 4 s); bass, guitar, arp, hook, pad and code tracks only (an error elsewhere) | `.attack().decay().sustain().release()`: it wins over the instrument's own envelope, whose earlier `attack`, `decay`, `sustain` and `release` calls leave each line that carries it (a code track keeps its own text, the device's later calls win in Strudel); a growth that hides or comments the envelope (`hidden`/`commented` `env`) keeps the device's calls; two on a track warn (the later one is heard) |
| `fm` | `index` 1 (0 to 4), `harmonicity` 1 (`0.5 1 1.01 2 2.01 3 3.5 4`), `wave` sine (`sine triangle square sawtooth pink brown`), `decay` 0.3, `sustain` 0.5, `index2` 0 (0 to 3, 0 is off), `harmonicity2` 1 (1 to 10): two operators at most | `.fm().fmh().fmwave().fmdecay().fmsustain()`, `.fm2().fmh2()` |

Times are fractions of a bar: `0.0625` a 16th, `0.125` an 8th, `0.1875` a dotted 8th, `0.25` a quarter. Devices act after the instrument settings, so a rack `lpf` or `distort` replaces or adds to the track's own filter and drive.

#### Movement devices (`sweep`, `lfo`, `pump`, `gate`, `path`)

Five devices move the sound over time, inside held notes too (sound-modulation, #95). Only on `bass guitar arp hook pad code` tracks; at most two per track, one `pump`, one `gate`, never a `pump` and a `gate` together, one `sweep`, one `lfo` and one `path` per target, never a `path` and a `sweep` on one target (errors). The compiler writes them after the other devices of the line, with no random value.

```json
"rack": [
  { "device": "sweep", "target": "filter", "from": 400, "to": 4000, "bars": 8, "curve": "exp", "repeat": "once" },
  { "device": "pump", "depth": 0.6, "recover": 0.15 }
]
```

| Device | Values (defaults) | Strudel |
| --- | --- | --- |
| `sweep` | `target` filter (`filter hpf room delay`), `from` 400 and `to` 4000 (Hz 60 to 18000 for the filters, 0 to 1 for the sends), `bars` 8 (`1 2 4 8 16`), `curve` exp (`exp linear`; the sends are always linear), `repeat` once (`once loop`) | a ramp per onset from the clip's start, `saw.slow(bars).rangex(from, to)`; on a pad holding one chord per bar a value per bar and `.env({ c, a, s: 1, da })` gliding inside the bar; `once` holds `to` after the ramp |
| `lfo` | `target` filter (`filter pan room delay volume pitch`), `rate` 0.5 bar (`0.0625 0.125 0.25 0.5 1 2 4`), `depth` 0.4 (0 to 1), `shape` sine (`sine tri saw ramp square`), `phase` 0 (0 to 0.95) | filter: `.lpsync(1/rate).lpdepth(depth × 1.8).lpshape()`, with a phase `.lfo({ c: 'lpf', s, da: depth × 1.8 × cutoff, sh, phaseoffset })`; volume: the Tremolo device's `.tremolosync(1/rate).tremolodepth(depth).tremoloshape()` (`.tremolophase()` with a phase), replacing a Tremolo device on the line (warning); pitch: `.vib(Hz).vibmod(depth × 0.5)`, the rate in Hz from the section's tempo, always a sine from each note's start (shape and phase warn); others: `.lfo({ c, s: 1/rate, da, sh })` with a base value when the line has none |
| `pump` | `depth` 0.6 (0 to 1), `recover` 0.15 s (0.05 to 0.5), `rate` 0.25 bar (`0.25 0.125 0.0625`, only where no kick plays), `phase` 0 (0 to 0.95, only where no kick plays) | on every playing kick line of the section: `.duck(orbit).duckdepth(depth).duckattack(recover)`; with no kick: `.lfo({ c: 'gain', s: 1/rate, da: depth × gain, dc: -1, sh: 'ramp' })` on the track's line |
| `gate` | `pattern` `"x.x.x.x.x.x.x.x."` (16 steps a bar, `x` open, `.` closed, at least one of each; presets Ottavi, Controtempo, Trance A `xx.xx.x.xx.xx.x.`, Trance B, Puntato), `depth` 0.8 (0 to 1), `smooth` 0.1 of a step (`0 0.1 0.25 0.5`), `phase` 0 (0 to 0.95 of a step) | per closed run, a gain LFO (`sh: 'square'`) or two (`sh: 'tri'`, a trapezoid with ramps of `smooth` steps) going down by `depth × gain`; a pattern that repeats every 2, 4 or 8 steps is written once per repetition. More than 6 closed runs that do not repeat warn (CPU) |
| `path` | `target` `"filter"` (`filter hpf volume room delay pan`), `points` `[[bar, value], …]` (bars from the song's start, increasing, on the sixteenth grid; values: filters 60 to 18000 Hz, `volume` 0 to 1 as a share of the track's level, sends and pan 0 to 1), `smooth` `"linear"` (`linear` straight lines, `step` each value held until the next point, edges of 10 ms), `amount` `1` (0 to 2: each value's distance from the path's centre times the amount, clamped to the target's range; the centre is the loudest point for `volume`, the geometric middle for the filters, 0.5 for `pan`, the lowest point for the sends; 1 writes the points as they are) | a path line at the top of the track's block plays Strudel's constant sound `one` into bus 1 to 8 (`.bus(n).dry(0)`), its notes cut at each point and bar line; the moved line reads it: `.lpf(lowest).bmod({ b: n, c: 'lpf', da: span })`, sends from at least .001, pan with `da` twice the span, volume as `.mul(postgain(lowest)).bmod({ b: n, c: 'postgain', dep: span / lowest })` before the orbit. Before its first point the value is the first point's, after the last the last one's. At most 16 points a bar, 256 a path, 8 paths a song (errors); bars off the sixteenth grid are rounded (warning) |

Each movement device has one main knob that edits a value of the device: `sweep` `to`, `lfo` `depth`, `pump` `depth`, `gate` `depth`, `path` `amount`. Compose and the radio console's track card turn it while the song plays; the song keeps the value (the radio writes a `rack` build step on the next bar).

**Recorded gesture** (knobs-in-note, #95). A `sweep` on `filter` or `hpf` and an `lfo` on `filter` or `pitch` may carry `"path": { "points": [[bar, offset], …], "smooth": "linear" }`: the knob's moves recorded in Compose with the card's record dot, as offsets from the device's set value in the knob's unit (Hz of `to` for a sweep, `depth` for an lfo), in the format of a `path` device's points (increasing bars on the sixteenth grid, at most 16 a bar and 256 in all). Offsets stay within the knob's range (−range to +range); a gesture on any other device is an error, and gestures count with the `path` devices in the song's 8 buses. The compiler writes it like a path (a `one` line on a bus) and reads it on the moved line with `.bmod({ b: n, c: 'lpdepth', da: span, dc })` (`c: 'lpf'` or `'hpf'` for a sweep, whose bus carries the change of the filter that the moved `to` makes at each point of the sweep, sampled every quarter bar; `c: 'vibmod'` for the vibrato; `c: 'lfo_<i>', sc: 'depth'` for an lfo with a phase). Songs saved from the radio carry the knob moves made on air as step gestures (`"smooth": "step"`), one point per move. A device that a step brings in (New sound, the growth) moves onto its track's rack with its gesture when the song still plays as heard: the step is the first of that device on the track and it comes in on bar 0, or it is an `lfo`, whose gesture then starts at `-depth` (depth 0) until the step's bar. A `sweep` that comes in later stays in its step. In the page's code only, a device with a live knob also reads `.knob(n, { c, da })`, the hand's bus (never saved, never exported).

A `path` writes its target's base like a `sweep` (`vary` on it is left out); an `lfo` on the same target sways around the path's lowest value. Writers that measure a path (Decode) call `pathDevice(target, points, { perBar, smooth })` in `src/song/movement.js`: it clamps, rounds the bars to `1/perBar`, thins and caps the points, and returns nothing for a flat path. The path line counts in no layer: it has no orbit and no `.analyze`, and the code widgets, level checks and hidden mixer skip it.

`phase` delays the wave by that share of its period (of a step for `gate`); the code holds Strudel's `phaseoffset` or `tremolophase` as `1 - phase`, and phase 0 writes nothing.

A `sweep` replaces the track's cutoff ramp (`cutoffEnd`, a moving filter) or its own `room` or `delay` on the line (warning), and a `vary` entry on the control it writes is left out (warning). An `lfo` or a `pump` keeps `vary`: the per-hit value is the base and the movement sways around it.

### Settings per type

Common: `gain` (about 0 to 1), `gainEnd` and `cutoffEnd` (ramp to this value over the section, or `null`), `cutoff` (low-pass in Hz, 18000 or more means open), `drive` (distortion, 0 to about 4), `room` and `delay` (send, 0 to 1), `move` (filter motion: `fisso`, `lento`, `veloce`).

| Type | Settings (defaults) |
| --- | --- |
| `drums` | `kit` (RolandTR909; also TR808, TR707, TR606, LinnDrum, AkaiLinn, LinnLM1, OberheimDMX, EmuSP12, AkaiMPC60, AlesisHR16, YamahaRX5), `gain` .9, `cutoff` 20000, `drive` 0, `grit` 0 (bit crush) |
| `bass` | `wave` sawtooth, `gain` .8, `cutoff` 700, `move` lento, `reso` 8, `drive` 0 |
| `guitar` | `type` distorted (`clean crunch distorted metal muted`), `gain` .5, `cutoff` 4200, `drive` 0, `octave` "0" (`"-2"` a tone down, `"-12"` an octave down), `width` double (`double` or `mono`), `room` .2 |
| `arp` | `wave` supersaw, `gain` .4, `cutoff` 2400, `move` lento, `reso` 4, `delay` .35, `drive` 0 |
| `hook` | `wave` square, `mode` minor (`minor phrygian dorian mixolydian locrian chromatic`), `octave` "4" ("3" to "5"), `gain` .3, `cutoff` 3000, `move` fisso, `delay` .4, `fm` 0, `vowel` "", `grit` 0, `drive` 0, `harmony` "" (`"2"` thirds, `"4"` fifths) |
| `pad` | `wave` supersaw, `gain` .28, `cutoff` 1400, `move` lento, `room` .85, `drive` 0 |
| `texture` | `sample` numbers (`vinyl numbers industrial metal glitch space wind crow`, or a custom bank), `gain` .4, `grit` .7, `room` .6 |
| `riser` | `gain` .25, `bars` "8" (length of the sweep), `dir` up (`up` riser, `down` downlifter) |
| `code` | `visual`: which Stage instrument lights up (`kick snare hats bass guitar arp hook pad fx riser`, default `fx`) |
| `voice` | `gain` .6 (applied after the effects), `pitch` 1 (2 an octave up, same length), `tempo` 1 (0.5 twice as long, same pitch), `cutoff` 18000, `hpf` 0 (low cut in Hz), `drive` 0, `room` .2, `delay` 0. No patterns or clips: it speaks the `say` comments of the live build |
| `spoken` | the `voice` settings; `speaker` `""` draws one for the song (never the narrator's). Words stay within the voice limits (pitch .45 to 1.5, tempo .5 to 1.15, drive up to 5.5, …), except in chops |

`wave` takes an oscillator (`sawtooth supersaw square triangle sine`) or a General MIDI sound (`gm_epiano1`, `gm_distortion_guitar`, `gm_choir_aahs`, …; see the Sounds tab). Layer two with a comma: `"gm_distortion_guitar,sawtooth"`.

### Composed drum tones and variation (`tone`, `vary`)

Two optional settings shape the sound hit by hit (`random-sound-params`, `#94`). A track without them compiles exactly as before; the radio writes them in new songs (session option `sound`, `docs/ENDLESS.md`) and the dice of Compose writes them on a press. Neither is ramped by Crescendo nor set by a live build `set` step (the validator rejects it): a growth types them with the track's line from its first step.

`tone` (drums): decay, tune, drive and low-pass cutoff per kit piece group, inside a safe table. `kick` is row `bd`, `snare` rows `sd` and `cp`, `hats` rows `hh`, `oh`, `rd`; every value is optional.

```json
"settings": { "kit": "RolandTR909", "tone": { "kick": { "decay": 0.35, "tune": -1, "cutoff": 9000 }, "snare": { "decay": 0.2 }, "hats": { "decay": 0.06, "cutoff": 12000 } } }
```

| Group | `decay` (s) | `tune` (semitones) | `drive` | `cutoff` (Hz) |
| --- | --- | --- | --- | --- |
| `kick` | 0.15 to 0.8 | -3 to 2 | 0 to 0.6 | 1500 to 20000 |
| `snare` | 0.08 to 0.5 | -2 to 3 | 0 to 0.8 | 2500 to 20000 |
| `hats` | 0.03 to 0.3 | -2 to 4 | 0 to 0.3 | 5000 to 20000 |

The writer appends a group's tone to its rows right after `.bank(kit)`: `decay` as `.decay(d).sustain(0)`, `tune` as `.speed(2^(t/12))`, `drive` as `.distort(x).distortvol(.5)` in place of the track's drive on that row, `cutoff` as `.lpf(c)` when lower than the track's cutoff. The open hat takes twice the hats decay.

`vary` (drums, bass, arp, hook, pad, guitar): up to three entries, each a seeded random value per hit around the track's own value, never above its level nor brighter than its filter.

```json
"settings": { "vary": [{ "on": "lpf", "amount": 0.3, "seed": 41, "cycles": 4 }, { "on": "pan", "amount": 0.4, "seed": 7, "cycles": 2, "fn": "perlin" }, { "on": "decay", "amount": 0.25, "seed": 3, "cycles": 4, "row": "hh" }] }
```

| `on` | Range written around the track's value `v` | Cap of `amount` |
| --- | --- | --- |
| `lpf` | `v × (1 - a)` to `v` (`v` the cutoff, 18000 when open) | 0.6 |
| `hpf` | `v` to `v + a × 2000` | 0.5 |
| `pan` | `0.5 - a/2` to `0.5 + a/2` (`perlin` by default) | 0.8 |
| `gain` | `v × (1 - a)` to `v` (never louder; never on the kick) | 0.3 |
| `delay`, `room` | `v` to `v + a × 0.5` | 0.6 |
| `decay` | `v × (1 - a)` to `v × (1 + a/2)` (drums: only where the tone sets a decay) | 0.5 |
| `distort` | `v` to `v + a × 1.5` (only on a track that drives already; never on bass) | 0.4 |
| `crush` | `16 - a × 10` to 16 bits (from the track's own crush when it has one) | 0.8 |
| `vowel` | one of the first `round(a × 4) + 1` of `a e i o u` | 1 |

Each entry has `on`, `amount`, `seed` (a whole number), `cycles` (the loop length in bars, 1 to 8), an optional `fn` (`rand` a new value each hit, `perlin` a smooth one) and, on drums, an optional `row`. The code is `.lpf(rand.range(2400, 4000).rib(41, 4))`: Strudel's `rand` depends only on time, so the same song gives the same value on the same hit everywhere, and the values repeat every `cycles` bars. A control the line already writes is replaced in place (one call per control). A target that is automated (`cutoffEnd`, `gainEnd`, a moving filter), written later on the line by a rack device, or written by an idea's `random` is left out, and the validator warns.

### Patterns per type

Steps are one character per 16th: `x` plays, `.` rests. A 4/4 bar has 16 steps, 7/8 has 14. Shorter strings are padded with rests, longer ones are cut.

| Type | Pattern fields |
| --- | --- |
| `drums` | `rows`: `bd` kick, `cp` clap, `sd` snare, `hh` hat, `oh` open hat, `rd` ride, each a step string; or `idea` with sequencer steps |
| `bass` | `preset` (`rolling offbeat rumble galoppo ottavi walking sub pumping spirale mirino tritono ottaveArcade`), `steps`, `notes`, `idea` |
| `guitar` | `preset` (riffs `thrash gallopRiff groove djentRiff heroic stomp industrial`, rhythms `power8 chug gallop riff djent quarter held`), `steps`, `idea` |
| `arp` | `preset` (`su sugiu pulsar pedale spezzato acid`), `speed` ("16" or "8"), `steps`, `notes`, `idea` |
| `hook` | `preset` (`richiamo discesa eco ostinato domanda neon cyber decade scintilla prog assolo eroico phonk allarme colpi boss segnale anima arcade arcadeB pioggia orizzonte`), `steps`, `notes`, `idea` |
| `pad` | `preset` (`pad stab pump sidechain staccato synco comp power riff ring`), `steps`, `idea` |
| `texture` | `rhythm` (`bar euclid eighth sixteenth`), `idea` |
| `riser` | none (use `{}`) |
| `code` | `code`: one Strudel pattern expression |
| `voice` | none |
| `spoken` | a line: `way` (`passage refrain chop opening`), `text` (`{ "en", "it" }`, a string, `"vocab:<group>"`, or 2 to 4 vocabulary entries `[{ "en", "it" }, …]`), `every` (refrain, chop), `times` (refrain), `slices` and `rhythm` (chop), `before` (passage, opening). The track may keep `voiceOptions: { "phrases": "1" \| "2-3" \| "4-5" \| "6-8" \| "many", "kind": "different" \| "repeated" \| "mixed", "ways": [...], "where": ["quiet", "medium", "busy"], "draw": 0 }`, the voice instrument options it was written with in Compose (voice-placement); `where` (voice-full-controls) lists the kinds of parts its lines go to and its refrains repeat in (quiet only when absent: the parts with at most half the most tracks, or named intro, break or outro; busy: three quarters of the most tracks at least, or named drop or peak; medium: the rest). The app writes it; the compiler reads only `where` |

- **`steps`** on bass, guitar and pad replace the preset rhythm (the preset still sets the sound shape). On arp and hook they are a mask: a step can silence a note, not add one.
- **`notes` on bass and arp** are chord tones: `0` root, `1` third, `2` fifth, `3` top note, `~` rest. They follow the chord of each bar and the key of the section. Bass plays them two octaves below the arp. 16 notes per bar (8 for arp at speed "8").
- **`notes` on hook** are scale degrees of the section key in the hook `mode`: `0` is the key note, `7` the octave in a 7-note scale; negative numbers go below. 8 notes per bar (8ths).
- **Mini-notation in `notes`:** `[a b]` splits one note in two, `<[bar 1] [bar 2]>` alternates bars, `~` rests.
- **`code`** is plain Strudel: `note("a2 [c3 e3]").s("sawtooth").lpf(800)`. No `$:`, `setcpm` or `setcps`: tempo comes from the sections. The app adds the clip lane, the bus and `.analyze`. Inside a JSON string, write `"` as `\"`.

### Ideas

A pattern of a `drums`, `bass`, `guitar`, `arp`, `hook`, `pad` or `texture` track can hold an `idea` instead of written-out steps or notes: a small musical idea, the way a live coder writes it. The compiler writes it in its shortest form. A pattern that names a preset and holds no idea plays the preset's idea (every preset is stored as one); a pattern with `steps` or `notes` and no idea plays exactly as before.

```json
"patterns": {
  "A": { "preset": "rolling" },
  "B": { "idea": { "rhythm": "[~ x x x]*4" } },
  "C": { "idea": { "from": "bline", "sub": 14, "variants": [{ "add": "0 0 4 0 5" }] } }
}
```

| Field | What it says | Example | Code |
| --- | --- | --- | --- |
| `rhythm` | where notes start in a bar (`x` plays, `~` rests) | `"[~ x x x]*4"` | `.struct("[~ x x x]*4")` |
| `per` | `"beat"`: `rhythm` is one cell per beat, repeated for the beats of each bar (works in every meter) | `"beat"` | |
| `half` | with `per: "beat"`, the cell for a half beat (7/8); default the first half of the cell | `"[~ x]"` | |
| `beat` | sequencer steps on a grid; drums: one list per row | `{ "steps": "0,4,11", "grid": 16 }`, `{ "bd": "0,4,11", "grid": 16 }` | `.beat("0,4,11",16)` |
| `degrees` | scale degrees, counted from the key note in octave 4 (hook: its `octave`) | `"<0 2 4 ~>"` | `n("<0 2 4 ~>").scale("A4:minor")` |
| `scale` | mode of the degrees (hook: default its `mode`); the key comes from the section | `"phrygian"` | |
| `chords` | chord names, written in A like the progressions | `"<Am7 F^7>"` | `chord("<Am7 F^7>").voicing()` |
| `voicing` | `{ "anchor", "mode" }`, both optional; without `chords`, the section's progression is voiced | `{ "anchor": "c5", "mode": "below" }` | `.anchor("c5").mode("below").voicing()` |
| `index` | positions inside the voiced chord (arp); without chords, inside the chords of the progression | `"[0 1 2 3]*4"` | `n("[0 1 2 3]*4").chord(…)`, `.arp("[0 1 2 3]*4")` |
| `random` | a seeded random source for indices (arp), sample slices (texture) or values (`on`) | `{ "fn": "irand", "max": 8, "seg": 16, "seed": 3, "cycles": 2 }` | `irand(8).seg(16).rib(3, 2)` |
| `from` | a shared progression of the song (below) | `"bline"` | `n(bline.sub(14))` |
| `add`, `sub` | transposition: degrees for degrees, semitones for notes; a number or a pattern | `14`, `"<0 12>"` | `.sub(14)`, `.transpose(…)` |
| `hold` | `true` holds the chord for the bar (pad, guitar, arp) | `true` | |
| `variants` | prepared variants, one chain function each; commented out until a `variant` step switches one on | `[{ "add": "0 0 4 0 5" }]` | `// .add("0 0 4 0 5")` |

Degrees and indices can also be a polymeter, `"{0 ~ 2 4 1}%16"`: one item per step, 16 steps a bar, so a cell of 5 or 7 values drifts against the bar and restarts at the clip start. A pattern of `add` on degrees (a progression summed over the bars, `"<0 -2 2 -1>"`) starts on its first item at the clip start, like the chords. The material generator (`docs/ENDLESS.md`, Material) writes ideas with these fields only.

Which fields fit which track: `drums` take `beat`; `bass` rhythm, beat, degrees, scale, from, add, sub; `hook` degrees (required, or `from`), scale, rhythm, from, add, sub; `arp` index, chords, voicing, random, from, add, sub, rhythm; `pad` and `guitar` rhythm, beat, chords, voicing, add, hold; `texture` rhythm (`x` is the sample) and random. Every track takes `variants` but drums.

- **Seeded randomness only.** A `random` source needs a `seed` and `cycles` (its loop length in bars): the same song plays the same notes in the app, in exports and in checks. Randomness only chooses indices inside a chord, sample slices, or the values of `lpf`, `hpf`, `pan`, `delay`, `room` or `gain` (`"on": "lpf"` with `"range": [400, 2000]`). Free melody notes are written by hand.
- **Chord names** are those Strudel's voicings know: `Am`, `Am7`, `F^7` (not `Fmaj7`), `G7`, `Dm7b5`, `Csus`…
- **Variants and degrees.** `add` and `sub` in a variant work on degrees (and arp indices); on notes use `transpose`. With variants, degrees are written first and turned into notes after: `bline.sub(14) // .add("0 0 4 0 5")` then `.n().scale("A4:minor")`.
- **Compose.** The step row shows the steps an idea plays; editing it writes the steps and removes the idea from that pattern ("written out").

### Shared progressions

`shared` declares named progressions once; several tracks read them with `from`, each with its own transposition. A progression is scale degrees, or chord names when it starts with a letter.

```json
"shared": { "bline": "<[3 5@15] [3@12 0@4] [5 7@15] 7>" },
"tracks": [
  { "id": "bass", "type": "bass", "patterns": { "A": { "idea": { "from": "bline", "sub": 14, "rhythm": "[x x ~ x]*4" } } }, "clips": [{ "section": 0, "pattern": "A" }] },
  { "id": "lead", "type": "hook", "patterns": { "A": { "idea": { "from": "bline", "sub": 7 } } }, "clips": [{ "section": 0, "pattern": "A" }] }
]
```

The code holds `const bline = "<[3 5@15] [3@12 0@4] [5 7@15] 7>"` once, after the section lanes, and both tracks use it: `n(bline.sub(14))`, `n(bline.sub(7))`. A clip that starts inside the progression reads it with `.late(start)`. Names are letters and digits starting with a letter, not JavaScript words and not names of the compiler (`SECTIONS`, `TEMPO`, `section1`, `clip1`…).

## Clips

```json
{ "section": "Drop", "pattern": "A" }
{ "start": 12, "bars": 8, "pattern": "B", "set": { "gainEnd": 0 } }
```

- **Position:** `section` (name, or index from 0) covers that section; `start` (bar from 0) and `bars` place it anywhere. With `section` plus `bars`, the clip starts at the section and lasts `bars`.
- **`pattern`:** a key of the track's `patterns`.
- **`set`:** settings for this clip only, on top of the track settings.
- Clips on one track cannot overlap; put layered parts on separate tracks.
- In the app, the sections view writes `section` clips and the free timeline writes `start`/`bars` clips; a section clip that is moved or resized becomes a `start`/`bars` clip.
- A clip covering a whole section fades in and out with the section's `fade`. A clip that starts or ends inside a section starts and stops on the bar.
- A clip spanning several sections follows each section's chords and key. Automations (`gainEnd`, `cutoffEnd`) ramp within each section.

## Live build

`build` is an optional list of timed steps. A song with steps starts from silence and builds itself while it plays, in the style of live-coding videos: each change is typed into the code panel during the bar before its step and sounds on the step's bar.

```json
"build": [
  { "at": 0,  "add": "kick", "say": { "en": "just a kick", "it": "solo una cassa" } },
  { "at": 16, "add": "bass", "say": "need bass" },
  { "at": 24, "set": { "track": "bass", "cutoff": 1100 }, "say": "open it up" },
  { "at": 40, "rack": { "track": "arp", "device": "delay", "amount": 0.35 } },
  { "at": 64, "remove": ["kick", "hats"], "say": "breakdown" }
]
```

| Field | Value |
| --- | --- |
| `at` | bar from 0 where the change sounds |
| `add` | track id, or a list: the track starts playing. Tracks named by an `add` step are silent before it; the others play from the start |
| `remove` | track id, or a list: the track stops |
| `set` | `{ "track", …settings }`: settings of that track from now on |
| `pattern` | `{ "track", "to" }`: every clip of the track plays pattern `to` from now on. `{ "track", "level": k }`: every clip plays the variant `k` of its own pattern (`A~1`, `A~2`…, made by Crescendo), `0` the written one |
| `rack` | `{ "track", "device", …values }`: adds a rack device (replaces one of the same kind; a movement device replaces the one of its kind on the same target, so a path on the volume and a path on the filter stay two) |
| `unrack` | `{ "track", "device", "target"? }`: removes the rack devices of that kind; with `target`, only the movement device on that target |
| `hide` | `{ "track", "keys" }`: leaves out of the track's code the functions of these settings (`cutoff`, `reso`, `drive`, `grit`, `room`, `delay`, `env`), so Strudel's defaults apply (natural growth) |
| `reveal` | `{ "track", "keys" }`: brings them back |
| `variant` | `{ "track", "use": k }`: switches on the prepared variant `k` (from 0) of the track's ideas: its line loses the `//` and plays. `"use": null` switches it off |
| `mute` / `unmute` | track id, or a list: the track's lines stay in the code muted with `_$:`, or lose the `_` and play (growth shapes) |
| `solo` / `unsolo` | track id, or a list: the track's lines play alone with `S$:` (Strudel plays only the `S` lines while there are some), or lose the `S` |
| `mask` | `{ "track", "mask": "<1 1 0 1>" }`: a mask per phrase on the track's lines (one value per bar, 1 plays); `"mask": null` takes it away |
| `say` | a short comment, or one per language (`{ "en", "it" }`): shown over the stage for 4 bars, written as `// > …` above the track it changes, and spoken by a voice track |
| `voice` | id of the voice track that speaks this step's comment (default: the first one) |

One step can combine several actions. Steps on the same bar apply in file order. The state at any bar is the song with every step up to that bar applied, so seeking and pausing land on the right version. Clips still decide where a track can play. `node tools/song.mjs steps <file>` lists the steps; `compile <file> --at N` prints the code at bar N.

**Spoken comments.** When a sample exists for a comment, it is spoken once on its step's bar by a track of type `voice`. `npm run voices` (macOS) makes one WAV per phrase and language with the system voice (`say`), in `public/samples/say_en/` and `say_it/` (git-ignored). A step speaks with the first voice track, or with the one named in its `voice` field (`{ "at": 8, "say": "more bass", "voice": "robot" }`); a song with several voice tracks can give each phrase a different sound. Without a voice track, comments use the default voice settings.

A song without `build` can also build itself: the "Live build" switch above the arranger derives steps from its clips (each track comes in where its clips start and leaves where they stop, with a short comment), so it sounds exactly as written. On the timeline, a live build shows hatching where its steps keep a track silent and a diamond where a step changes it.

**Creation date and app version.** `"created": "2026-10-16"` and `"appVersion": "0.6.0"` say when the song was made and with which version of the app (#67). The app writes them when a song is saved from Compose or the radio, `tools/endless.mjs` when it writes songs, and `tools/song-dates.mjs` filled the songs in `songs/` from git. Both are optional.

**Profile.** `"profile": "switch"` (the Live coder profile; or `classic`, `crescendo`) opens and plays the song with that performance profile and the Live build on; it wins over `buildStyle`.

**Configuration.** `"config": { "profile": "switch", "live": true, "options": { "narrated": true, "typing": "fast" } }` is the song's own configuration (song-own-settings): the profile (`classic`, `crescendo`, `switch`), the Live build switch and the profile options that differ from the profile (the controls of `src/live/profiles.js`: comments, technical functions, narrator, typing, growth shape and the others). It is how the song opens, plays and exports, and wins over `profile` and `buildStyle`; a missing part falls back to them. A song with none of the three plays as Classic with the Live build off: as written. Compose writes `config` when a song is saved with a configuration trial (Save, Save as new); a change in Compose alone is a trial kept in the browser, never in the file. The validator reports a wrong profile, a `live` that is not a boolean and an option value out of its list (`config.options.typing`), and warns about unknown fields and options.

**Growth shape.** `"growthShape": { "opening": "full-kick", "pace": "fast", "development": "as-written" }`, each part optional, sets how the song grows with the Live coder profile (with the Crescendo profile, a lead opening names the first track: `slow`, `full-kick`, `filtered`, `broken`, `melodic`, `pad`, `bass`, `chord`, `top`): the song's value wins over its style's weights and over the seed, and a value the song cannot play (a kick opening without drums) falls to the next rule. Openings: `slow`, `full-kick`, `typed`, `broken`, `filtered`, `melodic`, `pad`, `voice` (needs a spoken track with an opening line, never drawn without one), `muted-base`, `mid-set`, `bass` (needs a bass track), `chord` (needs a pad or a guitar), `top` (needs a drum row other than the kick with four hits or more per bar); paces: `slow`, `medium`, `fast`; developments: `by-type`, `as-written`, `masks`, `parameters`, `second-section`, `metamorphosis`. The validator reports a wrong value with its path (`growthShape.opening`). A metamorphosis adds a pattern `skin` to the tracks it rewrites and changes the tempo and key of the sections after its phrase boundary.

**Build style.** `"buildStyle": "crescendo"` (or `"blocks"`) makes the song open and play with that build style of the live build, the Live build on; without it (and without `profile` or `config`) the song plays as written. Crescendo (`src/song/crescendo.js`) ignores the song's own `build` and computes one: it prepends growth sections (`Crescendo`, `Crescendo 2`), may append an ending section (`Strip` or `Stop`), adds pattern variants named `<pattern>~<level>` to the tracks, and writes steps with the actions above. The song file is never changed.

## Voice instrument

A track of type `spoken` plays spoken lines as part of the music (voice-instrument, #39). It is not the narrator: the narrator (`voice` tracks) speaks the comments of a live build; a spoken track plays in the song as written, in exports and in every live build. Its patterns are lines and its clips place them:

```json
{ "id": "words", "type": "spoken", "settings": { "speaker": "fred", "gain": 0.55 },
  "patterns": {
    "open": { "way": "opening", "text": { "en": "the city is still awake", "it": "la città è ancora sveglia" }, "before": "drums" },
    "chop": { "way": "chop", "text": { "en": "signal", "it": "segnale" }, "slices": 8, "rhythm": "0 ~ 1 ~ 2 3 ~ 3" },
    "refrain": { "way": "refrain", "text": "vocab:night", "every": 2 } },
  "clips": [{ "section": "Intro", "pattern": "open" }, { "start": 16, "bars": 8, "pattern": "chop" }, { "section": "Outro", "pattern": "refrain" }] }
```

| Field | Value |
| --- | --- |
| `way` | `opening`: the line once, from the clip's first bar. `passage`: a longer text (up to 12 words), once, at the start of the quietest section the clip covers, lightly treated (no drive, little room, no rack). `refrain`: the line every `every` bars (default 4) in the quiet sections of the clip, each time only if it ends before the section does; with `times`, at most that many starts in the clip, spread over it (the first and the last kept). `chop`: the line cut in `slices` and played on the steps of `rhythm` on every `every` bar of the clip (default every bar) |
| `text` | `{ "en", "it" }` or a string (one language: it plays in that language). Missing: the style's lines for the way (`spoken.lines` of the song's first style that has them), else a line drawn from the vocabulary. `"vocab:<group>"` draws from one group (`dark calm machine night`), leaving out the entries the track's other lines write out. A list of 2 to 4 entries of one group (`[{ "en": "after hours", "it": "a notte fonda" }, …]`, voice-track-tuning) says each entry on its quarter of the bar, in order (`n("a b c ~").s(bank)`); generated songs write their vocabulary lines this way. Drawn lines use the song's seed on their own stream: the same song draws the same line, and the music of a seed does not change. At most 12 words |
| `every` | refrain or chop: bars between two lines, 1 to 64 (a chop without it plays every bar of its clip) |
| `times` | refrain: the most starts in one clip, 1 to 64, spread over the clip with the first and the last kept |
| `slices`, `rhythm` | chop: slices (2 to 32, default 8) and their order, one token per step of the bar (`~` rests), for example `"0 1 0 1 2 2 3 ~"` |
| `before` | passage or opening: a track id; the line ends one beat before that track's next entry (a clip that starts where the track was silent). Without such an entry the line plays from the clip's start |

A **quiet section** has at most half the tracks of the fullest section (voice and spoken tracks left out), or a name with `intro`, `break`, `pausa`, `outro`, `coda` or `fine`. Lines are placed from the clips, so every state of a live build places them on the same bars.

**Code.** Each way is one `$:` line with a mask lane on the bars it starts on, with the voice settings and the rack, on orbit 13 (the second spoken track 14; the narrator speaks on 15 and up): `s("say_en_reed").n(2).late(0.625).mask("<0!6 1 0!49>").stretch(0.9)…orbit(13)`. A drawn line plays its vocabulary entries one per beat: `n("3 1 ~ ~")`. A chop: `.slice(8, "0 ~ 1 ~ 2 3 ~ 3").clip(1)`. A line without its sample on this machine writes only its comment (`no sample: npm run voices`) and stays silent.

**Samples.** `npm run voices` makes every line of the songs, the styles' lines, every vocabulary entry for the speakers of the styles' voice instrument, and the poetic narrator's images; it also writes `public/samples/say_lengths.json` (git-ignored), the length of each sample, used to place the lines. Without it the length is estimated from the words.

**Speakers and language.** A spoken track speaks with its `speaker`, else one of its style's `spoken.speakers`, else any speaker, never the narrator's. Lines follow the app's language when they have a text in it. The speakers are `fred` (English only), `rocko` (English and Italian) and `siri4` (Italian only): in a language a speaker does not speak, the default voice (Samantha, Alice) speaks its lines, with the track's sound. A removed speaker (`albert`, `eddy`, `flo`, `grandma`, `grandpa`, `junior`, `kathy`, `reed`, `sandy`, `shelley`) reads as the default voice, with a validation warning.

**Narrator.** The narrator yields: a step comment on a bar where a spoken line sounds is not spoken, and a step that brings in a spoken track is not narrated. With `"narrator": "poetic"` it speaks where a track comes in (an `add`, a clone or an unmute), a short image from the song's `narrator.lines`, its style's, else the vocabulary's poetic group, in the bar before the entry when the code of the step before still plays there; at the other steps with a comment it says a short image of movement (the key `move`), and the comment itself only when no image exists in the current language.

**Live build.** A spoken track is never thinned and is not part of a Crescendo growth: it enters on the bar of its first line. With the Live coder's `voice` opening, the first spoken track with an opening line is the first sound of the build: the line is said just before the next track comes in, ending a beat or more before it (the bars before it are the time that track's line takes to type).

## Compiled code

`compileSong` writes, in order: `setcpm`, `SECTIONS` and `TEMPO` (read by the player for seeking and tempo changes), one lane per section (`section1 = "<1!8 0!24>"`), then one block per track with its clips. Each clip line ends with `.mask(lane).velocity(lane).orbit(n).analyze("<instrument>")`.

Each idea is written in its shortest exact form: a repeated cell with its repetition (`.struct("[~ x x x]*4")`, `s("[~ hh]*4")`), runs (`"0!6 1 0!5 3 0 1 0"`), sequencer steps when they are shorter (`s("bd").beat("0,7,10",16)`), degrees and chord names as written. Written steps and notes use the same short forms whenever they make the same events. Shared progressions come after the section lanes (`const bline = "…"`).

Songs saved by older versions of the app (scenes with a full state each) are converted with `fromScenes` when loaded. The conversion was checked layer by layer against the old scene compiler before the scene model was removed.
