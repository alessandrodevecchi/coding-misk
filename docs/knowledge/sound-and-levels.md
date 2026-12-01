---
id: sound-and-levels
related: [sounds, songs, material, export, checks, pitfalls]
code: [src/song/rack.js, src/song/movement.js, src/sounds/duck-guard.js, src/sounds/limiter.js, src/sounds/sound-guard.js, src/sounds/reverb-cache.js, src/sounds/soundfont-fix.js, tools/output-peak.cjs, tools/check-levels.cjs, tools/snapshot-levels.cjs, tests/snapshots/levels.json]
checks: [npm run check:modulation, node tools/check-modulation.cjs, node tools/check-levels.cjs, node tools/snapshot-levels.cjs, node tools/check-export.cjs, npm run check:sound-guard, node tools/check-sounds.cjs]
---

# Sound and levels

## What it is

How loud each part is, how the app keeps it below clipping, and the devices that shape a sound. Read this before adding a sound, a preset, a rack device or a style, and before touching gains.

**Levels.** Every track line ends with `.analyze("<instrument>")`. The browser tools read those analysers and report each instrument's peak per section, before the master. All lines together go to Strudel's master, which the app keeps at 0.6, and then to the output. The audio inside the browser is floating point: a line above 1.0 does not clip by itself. Only the output clips, and an exported file, where a sample cannot go above full scale.

**Master limiter.** The last stage of the output, in the app and in every export (fast and real time, radio, video, fragments): `src/sounds/limiter.js`. The lines are summed, multiplied by the master level and the style's push, and pass a look-ahead peak limiter (an audio worklet): the sound is delayed 5 ms and the gain falls before a peak arrives, so no sample leaves above the ceiling, 0.97 (-0.26 dBFS; 0.95 until v0.6.0-beta.2). It releases in about 0.12 s. Below the ceiling the gain is exactly 1: the sound is unchanged, only 5 ms later (the render page removes that delay from files). A wave shaper after it, the identity up to the ceiling, caps the output at 0.99 whatever happens. The limiter is a safety net: a mix that leans on it hard (the level into it far above the ceiling) loses its peaks and sounds squashed.

**Push.** A style's `headroom` is also how hard its songs push into the limiter: the level into it is multiplied by the headroom (1.3 is +2.3 dB), so the mix gets louder and denser and the output still stays below the ceiling. A song without styles, or whose styles set no `headroom`, pushes none; a song with several styles takes the highest.

**Output peak.** `tools/output-peak.cjs` reads the peak of the master output (an analyser per channel on `destinationGain`, after the limiter) and of the fast export's render and files, and the level into the limiter (`in=` in `check-levels.cjs`: the output the song would have without the limiter). The output is the hard limit: above 1.0 the level tools, `check-transitions.cjs`, `check-spoken-play.cjs` and `check-export.cjs` fail, and name the song, the section or the time. With the limiter it stays at the ceiling (0.97) at most.

**Headroom.** A track line above the headroom of its song's styles is a warning, never a failure by itself. The headroom is 1.0 unless a style recipe sets `headroom` (1.0 to 1.5) for a loud genre; a song with several styles takes the highest. The output limit stays 1.0 whatever the headroom.

**Saturation comes from the sound.** A dirty, saturated sound is made with distortion: `crunch` and `grit` on a track, the `distort` and `shape` rack devices, a driven filter (`drive`). Raising `gain` to get it is a mistake: the line gets louder, the sum at the output goes past 1.0 and the output clips, which sounds harsh and is not the sound a style asks for. Set the level after the distortion with `postgain`.

**Rack.** A track can carry a chain of devices after its instrument (`rack` in the song). Note devices change what is played; sound devices change how it sounds. Each device is one or two Strudel calls.

**FM-like effects** (fm-like-effects, #90). Superdough's FM lives inside the synth oscillators, so samples, drums, soundfonts and voices cannot get it. Two rack devices give them an FM-like colour:

- **Fold** (`fold`: Amount, Curve sharp or soft) is superdough's distortion with its `fold` or `sinefold` curve and a level after it, `distortvol(max(1/g, P))`: `g` is the fold's slope at zero (`1 + expm1(amount)/2`, times π/2 for soft), `P` the usual peak of the track type (`FOLD_PEAK` in `src/song/rack.js`). Each note comes out at most at the higher of its own peak and `P`: a line too quiet to fold keeps its level, a folded one comes out near its type's usual peak. Fold acts only on what is loud enough (`g·|x| > 1`): drums, basses and voices fold from Amount 1.5, a quiet pad from about 2.5, and a folded quiet pad gets louder, up to the pad's usual peak. Fold writes the same Strudel stage (`distort`) as Distortion and the track's own drive (Saturation on drums, the guitar's distortion): it takes their place, and with a Distortion device only the later one is heard (the validator warns). Radio voices sometimes get a mild Fold (`DIRECTOR_VERSION` 13).
- **Ring** (`ring`: Frequency, Amount) is `.K(audioin().mul(sine(f).mul(a).add(1 - a)).out())`: a Kabelsalat worklet per note, the sound times `1 − a + a·sin`, never louder. The worklet reads the left channel only (a stereo sample becomes mono) and sits first in the note's chain, before gain and filters. Its label lost "(trial)" when the director started to use it (director-fold-ring): the cost limits live in the director.
- **Fold steps and the FM rise** (director-fold-ring D3): Fold may carry `steps`, one amount per bar in place of `amount` (`.distort("<0.8 1.3 …>")` with a `distortvol` list of the same length, each bar's level from `foldLevel`); the FM device may carry `rise: { to, bars, from }`, the index as `saw.slow(bars).range(from, to')`, `to'` a little over `to` so the last sixteenth reaches it (`riseTop`). Both start on a bar that is a multiple of their length, so the first value plays first.
- **Effect gestures** (director-fold-ring, `DIRECTOR_VERSION` 15): the director puts Fold, Ring and the FM rise on some radio songs, in ranges per track type that keep these level rules (`docs/ENDLESS.md`, Effect gestures).

Cost, measured 2026-10-29 on the owner's Mac while other jobs ran (load 4 to 7; `tools/check-fm-effects.cjs berlin-techno,darksynth`, a radio song stacked to 12 tracks, 30 s of real time per variant). The cost is on the audio thread (the worklet runs a JavaScript function per sample); `compileKabel` on the main thread is 0.02 to 0.1 ms per note, at most 3 ms per second.

| Variant | berlin-techno (55 notes/s): fast export vs plain, real time | darksynth (143 notes/s, already heavy): fast export vs plain, real time |
| --- | --- | --- |
| Plain | 3.3× real time; no underrun | 0.5× real time; 11 underruns (0.06 s) |
| Ring on the lead | ×1.10; no underrun | ×1.24; no underrun |
| Ring on lead, bass, snare | ×1.16; no underrun | ×1.26; 86 underruns (0.46 s) |
| Ring on all 12 | ×2.28; no underrun | ×1.22; 5160 underruns (27.5 s of 30): unplayable |
| Fold on all 12 | ×1.55; no underrun | ×0.72 (noise); 338 underruns (1.8 s) |

Effect gestures (director-fold-ring, measured 2026-11-01 with `tools/check-gestures.cjs`, radio songs as written, profile Classic): 20 songs of darksynth, industrial, berlin-techno and ambient, 23 gestures, each played from a bar inside it with and without it. Output peak at most 0.97 with gestures (0.97 without too, on the same bars); no gesture line louder than without by more than 0.02 (a Ring compared with the same Ring at amount 0: the worklet reads the left channel only, so a stereo texture measured through a mono analyser may read higher with it, up to 0.74 against 0.44 without the worklet). A rising FM index made a bass 12 to 18 % louder before the rise lowered the gain to 0.8; a quiet pad under a Fold rise went from 0.12 to 0.20, so pads take no Fold rise. Real time, 30 s: industrial with metal hits on a texture at 106 notes/s, 0 underruns with the gesture, 1 (0.005 s) without; darksynth with an FM rise at 15 notes/s (a break), 0 underruns either way.

Ring per note is fine on one or two tracks; on every line of a dense song it breaks real time. A finished Ring should run once per track (a worklet on the orbit), not once per note.

**Sound guard.** Some soundfont files are broken upstream. The guard plays a stand-in font instead of silence, and an export names a sound it had to skip. A drum row a kit lacks is mapped to the nearest row by the compiler (`kitRow` in `src/music.js`). It remembers what it learned in the browser, per soundfont library version. It never learns the voice helper's banks (`say_*`): their files are made on this machine while the page runs, so a failed load is tried once more from a fresh address (`freshUrl`: superdough keeps every address's load, a failed one too, in a private cache it cannot clear) and stored `say_*` entries are dropped on load. A sample whose address answers with a page (`text/html`) or an error status is not learned either (`servesAudio`, #82).

**Movement devices** (sound-modulation, #95; `src/song/movement.js`). Strudel reads an effect value at each note's onset, so `.lpf(sine.slow(8))` on a held pad stays frozen for the note. Five rack devices in the "Movement" group move a melodic track (bass, arp, hook, pad, guitar, code) inside its notes, with no random value; at most two per track, one Pump, one Gate, never a Pump and a Gate together. The compiler writes them after the other rack devices of a line, adds the base value a modulator needs when the line has none (the track's own value, else pan 0.5, sends 0.001, the filter at the track's cutoff) and keeps one call per control.

- **Sweep** (Apertura): the target's value per onset follows a ramp aligned to the clip's start (`saw.slow(bars).rangex(from, top)`, `top` a little over `to` so the last sixteenth reaches it; `once` on a longer clip picks `to` after the ramp). On a pad that holds one chord per bar it writes one value per bar and `.env({ c, a: <bar seconds>, s: 1, da: <step to the next bar> })`, so the value glides inside the held note. It replaces the track's cutoff ramp or its own room or delay on the line (the validator warns), and #94's `vary` on the same control steps aside.
- **LFO** (Oscillazione): the filter LFO for the filter (`lpsync(1/rate).lpdepth(depth × 1.8).lpshape(…)`), `.lfo({ c, s, da, sh })` for pan (`da` = 2 × depth: the panner runs from -1 to 1) and the sends (`dc: 0`, `da` = 0.5 × depth: from the send's own value up). Its phase follows the song's bars, not the note (superdough starts the wave at `cycle × sync`). Target volume writes the Tremolo device's tremolo (`tremoloCode`, shared) with a shape, and takes a Tremolo device's calls out of its line (warning); target pitch writes Strudel's vibrato, `.vib(Hz).vibmod(depth × 0.5)` (semitones on every source), its Hz from the section's tempo, always a sine from each note's start.
- **Pump** (Pompa): every kick line (row `bd` of a drums track that plays) in a section where the pumped track plays gets `.duck(<orbit>).duckdepth(d).duckattack(recover)`, several pumped tracks as `"6:9"`; the pumped line is unchanged. In a section with no kick the pumped line dips on the beat instead: `.lfo({ c: 'gain', s: 1/rate, da: depth × gain, dc: -1, sh: 'ramp' })`, from `gain - da` back to `gain`. `src/sounds/duck-guard.js` makes a pumped orbit that has not played yet before the first kick ducks it (superdough otherwise skips the duck and logs an error) and, on the render page, schedules the dip on the audio clock, so two fast exports match.
- **Gate** (Gate ritmico): the gain dips by `depth × gain` on the closed steps of a 16-step pattern, inside held notes: one square gain LFO per closed run (skew = the open share, `phaseoffset` at the run's end), or with `smooth` two triangle LFOs whose sum is a trapezoid with ramps centred on the edges (`gateCode`; superdough has no negative wave, so `-tri_k(v)` is written `tri_(1-k)(v - k) - 1`). A pattern that repeats every 2, 4 or 8 steps is written once per repetition. Why not `struct` or a duck: they retrigger held notes or hold no step.
- **Path** (Percorso, D14): a value follows `[bar, value]` points from the song's start, inside held notes. A path line at the top of the track's block plays Strudel's constant sound `one` into bus 1 to 8 (`.bus(n).dry(0)`, no sound of its own); its notes are cut at every point and bar line (a hold note, or a falling and a rising note per ramp, crossfading over superdough's shortest release of 10 ms), so their summed envelopes are the straight lines between the points and a start in the middle of the song follows from the next bar. The moved line reads the bus over a base: `.lpf(lowest).bmod({ b: n, c: 'lpf', da: span })`; volume scales the line's postgain, `.mul(postgain(lowest)).bmod({ b: n, c: 'postgain', dep: span / lowest })`, before the orbit, so a section's fade and a Gate's dips still act. `one` passes a gain of .3 and `bmod` divides by .3: the bus's 0 to 1 arrives as 0 to 1 times the depth. A base must come before its `bmod` on the line (set after, the depth is wrong). `pathDevice()` writes one from measured points (Decode); limits 16 points a bar, 256 a path, 8 a song.
- **Phase** (Fase, on LFO, Pump and Gate): how late the wave starts, a share of its period (of a step for the Gate). Strudel's `phaseoffset` and `tremolophase` move the wave earlier, so the code holds `1 - phase`; phase 0 writes nothing. The filter LFO has no phase input: with a phase the writer uses the generic `.lfo({ c: 'lpf', … da: depth × 1.8 × cutoff })`. The fast export starts every wave at the note's cycle, as the live player does (`src/render/page.js`), so phases match.

Measured with `tools/check-modulation.cjs` (fast export, 2026-11-24): filter LFO `lpdepth` is linear, a share of the cutoff peak to peak (0.36 swayed about 700 to 1300 Hz around 1000, 1.44 about 290 to 1900); the Sweep's glide rises through a held bar to the next bar's value with no overshoot, where steps alone stay flat; a pumped pad is about 10 dB down in the eighth of a beat after the kick and back within 0.4 dB by the beat's end (beat dip without a kick: 6.4 dB down, 0.4 dB at the end); no device made a line louder than its open filter or its still self by more than 0.02, and the example songs stay below 0.97. Fast and real-time exports of the Pump and Sweep examples agree (`tools/check-export.cjs example-pump,example-sweep`: loudness within 0.02 dB, r ≥ 0.995). Movement parameters (2026-11-24): a Gate's closed steps measure -158 dB and its open ones 0 dB; with smoothing 0.5 the sound fades over the edge (-11 dB just past it) instead of stopping; a Pump dip at phase 0.5 has its low point half a beat later; a tremolo at 1/8 bar sways about 39 dB at depth 1 and phase 0.25 moves its low point a quarter period; a vibrato at depth 1 swings a sine about 90 cents peak to peak. Every superdough LFO starts on the first audio block after the note's onset, so a Gate's edges come about 3 ms late, in playback as in the export. Example 10 exported fast and in real time from the Songs tab: the gated pad and the phased bass dip fall at the same place (lag 0/64 bar).

**Knobs inside the note** (knobs-in-note, step 6 of #95; `src/sounds/live-bus.js`, `src/song/movement.js`, `src/song/strudel-link.js`). While the song plays, the knob of a Sweep on `filter`/`hpf` and of an LFO on `filter`/`pitch` moves the notes already sounding: the page's code (only the page's: `setLiveKnobs(true)` in `main.js` and the grow worker) writes `.knob(n, { c, da })` after the device, a bus modulator on live bus `8 + n` (or `58 + n`, its other generation) driven by a `ConstantSourceNode` that carries 0.3 × the hand's offset (bmod divides by 0.3). LFO: the offset of `depth` on `lpdepth` (`da` = 1.8 × cutoff) or, with a phase, on the generic LFO's depth (`c: 'lfo_<i>', sc: 'depth'`); vibrato on `vibmod`; Sweep: the page sends the filter's own change for the moved `to` at the song's bar, over `da` (the range's span). superdough makes the filter LFO only for a depth above 0, so a live or recorded knob at depth 0 writes `lpdepth(0.002)`. On release the value is written into the song and evaluated; right before that evaluation the knob flips to its other bus at 0, so new notes read the new value and the notes sounding keep the old value plus the hand's offset (no jump). superdough's `reset()` drops the buses: `controller.reset` is wrapped to connect them again. Untouched, the buses are 0; the render page's `.knob` is a stub and the real-time export turns the driver off. Not live (from the next note, as step 5): Pump, Gate, Path `amount`, and the LFO on pan, sends and volume (Strudel clamps those LFOs to their set swing, so a turn up would be cut). With the card's record dot on (off by default on every device: `REC_DOT_DEFAULT` in `main.js`) the moves are saved on release as the device's `path` of offsets (one sample a sixteenth, merged with an earlier gesture from its first bar, thinned at 1 % of the span, at most 256 points), played like a Path on bus 1 to 8; a hand on a knob with a gesture wins (its offset is the hand minus the gesture). The radio's Movement row drives the same bus while the song plays on air and never records; a radio song saved or opened in Compose turns the listener's knob steps into step gestures (`knobMovesToPaths`); a device a step brought in moves onto its track's rack with the gesture when that keeps the song as heard (first step of that device, on bar 0 or an LFO held at depth 0 until the step's bar), so Compose shows it (#96). While a pointer is down on a device's knob (slider, hardware fader or knob, ALU knob) the release waits for the pointer to go up: the 400 ms release after the last move only acts for the keys and the wheel, since a release re-draws the card and a held drag would lose its knob. The radio's Movement row does the same (its console is not drawn while a hand holds a knob, and the value goes on release). «Copia codice» comments the knobs out; «Apri su strudel.cc» leaves them, the app widgets and the decoded top line out, with one comment line, and calls only names of `docs/strudel/strudelcc.json` (`tools/strudel-cc-list.mjs`). Measured with `tools/check-knobs-in-note.cjs`: the level above 1.5 kHz of a held pad chord sways about 7 dB (spread) within the same chord once the knob turns, against 1.2 dB before.

**Envelope** (`adsr`, rack-graphs D5): `.attack().decay().sustain().release()` on bass, guitar, arp, hook, pad and code tracks (the add menu hides it elsewhere, `deviceFits`; the validator errors). It wins over the instrument's envelope: `envelopeFirst` in `src/song/compile.js` takes the earlier `attack`, `decay`, `sustain` and `release` calls of each layer that carries the device off the line, so the code shows one envelope; a code track keeps its own text and the device's later calls win in Strudel. A growth's `hidden`/`commented` `env` leaves the device's calls on its lines. `WRITES.adsr` keeps the sound dice's decay variation away from it.

**Device graphs** (rack-graphs, `src/widgets/device-graphs.js`): every rack device draws its graph from its values, a pure model (`graphModel`) turned into SVG (`graphSvg`), so `check:device-graphs` builds them in Node. Movement devices and Tremolo are time graphs with a playhead; the app's transport frame calls `tickGraphs(bar)` (the scheduler's cycle, one a bar; `null` stopped) and every `.dgraph` host of the page moves its head (hosts carry their device as `data-dg` JSON, so a rebuilt card needs no call; out of view they wait; reduced motion moves once a beat). The radio card's mini graphs take off their song's start (`offset`). Graphs use only theme tokens (`--a1` curve, `--a2` playhead and beats, `--muted`, `--line`).

**Composed drum tones** (`random-sound-params` 2.4, measured with `tools/check-sound-levels.cjs` on the fast export): `.decay(d).sustain(0)` shortens a drum sample and `.speed()` tunes it on every kit tried; a low-pass on a full kick overshoots its peak (0.85 to 0.97 on LinnDrum, AkaiMPC60, AlesisHR16), so the generator gives the kick no cutoff; a tone adds drive only to a track that drives already, since `distortvol(.5)` halves a clean row; variation never varies the distortion of a clean line for the same reason, and `gain` variation only lowers.

## How it connects

- **Sounds** ([sounds.md](sounds.md)): the inventory, and the missing sounds the guard covers.
- **Songs** ([songs.md](songs.md)): `gain`, `postgain` shapes, `drive`, `grit` and `rack` are track settings.
- **Material** ([material.md](material.md)): composed FM sounds stay inside `FM_RANGES` so they stay under clipping.
- **Export** ([export.md](export.md)): exports take the master level, the push and the limiter, so the app volume never changes a file.
- **Checks** ([checks.md](checks.md)): level snapshots need the dev server and are never rewritten without a reason.
- **Reverbs** (`src/sounds/reverb-cache.js`, #82): the page replaces superdough's `createReverb`. Impulse responses are kept per audio context (an LRU of 8, 60 s in all) and reused for the same room size, fade, lowpass and dim; a reused one is put on the reverb in a task of its own, a few to tens of ms sooner than a new one, which waits for its offline filter (superdough drew a new random response each time, so the sound is the same kind of noise). Replacing a playing convolver's buffer can still wait up to 400 ms on the main thread in Chrome under audio load (a new ConvolverNode per response was tried and made Classic song changes slower). A response read from a file is made as before. The fast export's render page keeps superdough's own reverb.

## Options

<!-- generated:rack-devices -->
| Device | Name | Kind | Arguments: range (default) |
| --- | --- | --- | --- |
| `echo` | Echo (it: Eco) | note | count 2-8 (3); time 0.0625/0.125/0.1875/0.25/0.375/0.5 (0.125); feedback 0-0.95 (0.5) |
| `off` | Offset copy (it: Copia sfasata) | note | time 0.0625/0.125/0.1875/0.25/0.375 (0.125); semitones -24-24 (12) |
| `ply` | Repeat notes (it: Ripeti le note) | note | times 2-4 (2) |
| `degrade` | Random drop (it: Togli a caso) | note | amount 0-0.9 (0.3) |
| `rev` | Reverse each bar (it: Al contrario) | note |  |
| `jux` | Stereo reverse (it: Stereo al contrario) | note |  |
| `seg` | Steps (it: Passi) | note | steps 4/8/16 (16) |
| `delay` | Delay | sound | amount 0-1 (0.4); time 0.0625/0.125/0.1875/0.25/0.375/0.5 (0.1875); feedback 0-0.9 (0.45) |
| `reverb` | Reverb (it: Riverbero) | sound | amount 0-1 (0.4); size 0-1 (0.6) |
| `distort` | Distortion (it: Distorsione) | sound | amount 0-8 (2) |
| `shape` | Saturation (it: Saturazione) | sound | amount 0-0.95 (0.4) |
| `crush` | Bit crush | sound | bits 1-16 (6) |
| `coarse` | Sample rate (it: Campionamento basso) | sound | amount 1-32 (8) |
| `phaser` | Phaser | sound | rate 0.1-8 (1); depth 0-1 (0.6) |
| `tremolo` | Tremolo | sound | rate 1-32 (8); depth 0-1 (0.7) |
| `vowel` | Vowel filter (it: Filtro vocale) | sound | vowel a/e/i/o/u (a) |
| `hpf` | High-pass (it: Passa-alto) | sound | cutoff 20-8000 (400); reso 0-20 (0) |
| `lpf` | Low-pass (it: Passa-basso) | sound | cutoff 100-18000 (2000); reso 0-20 (0) |
| `fm` | FM | sound | index 0-4 (1); harmonicity 0.5/0.505/1/1.005/1.01/1.015/1.02/1.41/2/2.01/2.76/3/3.5/4 (1); wave sine/triangle/square/sawtooth/pink/brown (sine); decay 0.05-1 (0.3); sustain 0-1 (0.5); index2 0-3 (0); harmonicity2 1-10 (1) |
| `fold` | Fold (it: Piega) | sound | amount 0.1-3 (1.5); curve sharp/soft (sharp) |
| `ring` | Ring | sound | freq 30-2000 (220); amount 0-1 (0.8) |
| `pan` | Pan (it: Panorama) | sound | position 0-1 (0.5); motion fixed/slow/fast (fixed) |
| `adsr` | Envelope (it: Inviluppo) | sound | attack 0-2 (0.01); decay 0.01-2 (0.2); sustain 0-1 (0.6); release 0.01-4 (0.3) |
| `sweep` | Sweep (it: Apertura) | move | target filter/hpf/room/delay (filter); from 0-18000 (400); to 0-18000 (4000); bars 1/2/4/8/16 (8); curve exp/linear (exp); repeat once/loop (once) |
| `lfo` | LFO (it: Oscillazione) | move | target filter/pan/room/delay/volume/pitch (filter); rate 0.0625/0.125/0.25/0.5/1/2/4 (0.5); depth 0-1 (0.4); shape sine/tri/saw/ramp/square (sine); phase 0-0.95 (0) |
| `pump` | Pump (it: Pompa) | move | depth 0-1 (0.6); recover 0.05-0.5 (0.15); rate 0.25/0.125/0.0625 (0.25); phase 0-0.95 (0) |
| `gate` | Rhythmic gate (it: Gate ritmico) | move | pattern 16 steps x/. (x.x.x.x.x.x.x.x.; presets x.x.x.x.x.x.x.x., ..x...x...x...x., xx.xx.x.xx.xx.x., x.xx.xx.x.xx.xx., x..x..x..x..x.x.); depth 0-1 (0.8); smooth 0/0.1/0.25/0.5 (0.1); phase 0-0.95 (0) |
| `path` | Path (it: Percorso) | move | target filter/hpf/volume/room/delay/pan (filter); points [bar, value] pairs (none); smooth linear/step (linear); amount 0-2 (1) |
<!-- /generated -->

<!-- generated:levels -->
Peak levels per instrument in `tests/snapshots/levels.json` (51 built-in songs, every section): how many sections, median and highest peak. A line above 1.0 is a warning (above its style's `headroom`); the master output and exported files above 1.0 clip and fail the checks.

| Instrument | Sections | Median peak | Highest peak |
| --- | --- | --- | --- |
| `arp` | 103 | 0.16 | 0.69 |
| `bass` | 192 | 0.36 | 0.94 |
| `fx` | 113 | 0.13 | 0.62 |
| `guitar` | 39 | 0.46 | 0.85 |
| `hats` | 201 | 0.31 | 1.24 |
| `hook` | 105 | 0.12 | 0.68 |
| `kick` | 203 | 0.48 | 0.9 |
| `pad` | 148 | 0.18 | 0.44 |
| `riser` | 23 | 0.06 | 0.13 |
| `snare` | 157 | 0.42 | 0.76 |

Snapshot tolerance (`tools/snapshot-levels.cjs`): 0.12 absolute, floor 0.03, per instrument { guitar: 0.25 }; `fx` is recorded, not compared. Master level: `MASTER = .6` in `src/main.js`.
<!-- /generated -->

Targets for a new part, from the snapshots and `docs/COMPOSING.md`:

- Kick and lead parts peak around 0.5. Pads, arps and textures stay lower (0.1 to 0.3).
- No single line above 0.9 unless the style sets a `headroom`. Above the headroom the level tools warn.
- The level into the limiter (`in=`) at or below the ceiling for a clean song: then the limiter never acts. A little above it in the loudest moments is fine; far above (1.2 and more) the peaks are squashed, so lower the loudest lines.
- The master output below 1.0 in every section, and every exported file below full scale. The limiter makes sure of it; the checks still fail on it.
- 4 to 5 tracks at once. More lines raise the sum at the master.
- General MIDI sounds differ a lot: organs and vibraphone are quiet, electric piano is loud. Measure, then set `gain`.
- Heavy drive: set the level with `postgain` after the distortion, not with `gain`.

Measured 2026-10-19 (level-headroom): the hats of `neon-rush-reel` peak at 1.16 to 1.23, and before the limiter its output peaked at 1.13 to 1.23 in the Drop, the Glitch break and the Final: that output clipped. A line above 1.0 is not needed for the output to clip: `drift` and `ferro` stay below 1.0 on every line and their exports reached 1.29 and 1.23. With the limiter every built-in song stays at 0.95 at most, live and in exports; the songs themselves are unchanged. The full list is in `DEVLOG.md` (2026-10-19).

## Example

Measure a new song, then record its snapshot:

```sh
export PLAYWRIGHT_CORE=/opt/homebrew/opt/playwright-cli/libexec/lib/node_modules/@playwright/cli/node_modules/playwright-core
npm run dev    # in another terminal: the tools need http://localhost:5173
node tools/check-levels.cjs my-song                 # peaks per section and instrument, page errors
node tools/snapshot-levels.cjs write my-song        # only once the levels are right, with the reason in the commit
node tools/snapshot-levels.cjs check                # every song against tests/snapshots/levels.json
```

Do not edit files under `src/` while a level tool runs: Vite reloads the page and the rest of the run measures silence. A level that moves once and comes back on a second run is measurement noise (guitars, `fx`): run it twice before changing anything.

## Where to read more

- [docs/COMPOSING.md](../COMPOSING.md#checking-levels): checking levels.
- [docs/MUSIC-ENGINE.md](../MUSIC-ENGINE.md#strudel-gotchas-learned-the-hard-way): gain, velocity and drive gotchas.
- [docs/COMPOSING.md](../COMPOSING.md#the-rack): the rack in Compose.
- `tools/check-sounds.cjs`: fetches and decodes every soundfont zone and sample (long, unattended).
