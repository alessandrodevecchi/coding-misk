# Design

## D1. One module, models apart from drawing

`src/widgets/device-graphs.js` holds, for each device, a pure model built from its values (`graphModel(device, args, ctx)`) and a function that turns it into an SVG string (`graphSvg`). No DOM is needed to build a graph, so `check:device-graphs` runs in Node: every device of `DEVICES` has a model, and the SVG changes when any of its values changes. Models reuse the device code's own helpers (`pathPoints`, `pathAmount`, `pathAt`, `gateRuns` shape, the Sweep's exponential rule, `LPDEPTH_SCALE`) so the drawing and the sound follow the same numbers.

Kinds of model:

- **time** (movement devices and Tremolo): a value 0-1 over a window in bars, `f(x)`, optional `ghost(x)` (Path as written), shaded spans (Gate's closed steps), beat marks (Pump), axis labels. The playhead moves on these.
- **static** (filters, delay taps, reverb tail, transfer curves, stepped wave, formants, FM, ring, pan, ADSR): drawn once from the values. Phaser and Pan with motion also animate with the song.
- **steps** (note devices): two 16-step rows, the same four notes before and after the device.

## D2. Playhead from the song's clock

A single `requestAnimationFrame` loop in the module, started on the first graph, walks a live `HTMLCollection` of graph hosts (`getElementsByClassName`), so a card rebuilt by Compose or by the radio is picked up with no registration call. Graphs outside the viewport (an `IntersectionObserver` flag) are skipped. The clock is set by the app (`setGraphClock(() => bar | null)`): the scheduler's cycle (`sched().now()`, one cycle a bar) while playing, `null` when stopped, which hides the playhead and leaves the graph still. The playhead's x is the bar within the graph's window: the bar for a Path (the whole song), the bar since the start of the clip that plays for a Sweep (held at its end after `bars` in "once"), the bar modulo the window otherwise. Only the head line and dot move (two attribute writes per graph per frame); the curve is redrawn only when the values change (a key of the values is kept on the host).

With `prefers-reduced-motion: reduce` the playhead jumps once a beat instead of gliding, and the Phaser and Pan animations stay still.

## D3. Where graphs go

- Compose card: under the main knob for movement devices (the Path's old fixed curve is replaced); first in the card's values for the others; full width; 64 px tall at 400 px, 78 px on desktop.
- Gate: a click on the graph toggles the step under the pointer through the same handler as the step row (the pattern needs one open and one closed step).
- Radio card: a 96 × 30 mini graph next to each knob of the Movement row (`moveRowHtml`); its knob updates the graph at once, before the command is sent.
- Colours come from the theme tokens (`--a1` curve, `--a2` playhead and beats, `--muted` ghost and labels, `--line` frame), so neon, light, hardware and the looks need no extra rule.

## D4. Module map

An info button (drawn "i") on the rack's header row opens a popover with the two rules and one line per movement device; the same text is the Guide card `device-graphs`. Both languages.

## D5. Envelope (`adsr`)

- **Args:** `attack` 0-2 s (0.01), `decay` 0.01-2 s (0.2), `sustain` 0-1 (0.6), `release` 0.01-4 s (0.3), steps 0.01, 0.01, 0.05, 0.01.
- **Kind:** `sound`, with `types: MOVE_TYPES` (bass, guitar, arp, hook, pad, code). Not on drums (their tone has its own Decay and their samples' length is the hit), voice and spoken tracks (the narration's own envelope), texture and riser (noise beds with their own shape). The add menu hides it there; the validator reports it as an error.
- **Code:** `.attack(a).decay(d).sustain(s).release(r)` in rack order.
- **Precedence:** the device wins over the instrument's envelope (a sound preset's `attack`, `decay`, `sustain`, `release`, the voices' Decay knob). The compiler takes the instrument's earlier envelope calls out of each line that carries the device (as a Sweep takes out the cutoff it replaces), so the code shows one envelope. On a code track the user's own calls stay and the device's later calls win in Strudel. A growth that hides or comments the `env` functions (`HIDDEN_FNS.env`) never hides the device's: an explicit device always sounds, as a Path's base.
- Two Envelopes on a track: a warning, the later one wins.

## Rejected

- Canvas graphs: SVG keeps the theme colours through CSS and is easy to compare in Node; at most about 20 graphs are on screen.
- Drawing the Gate's steps only in the graph: the step row stays, the graph adds a second place to click.
