# Proposal

## Why

The rack's devices are numbers and menus. A beginner cannot tell from "Recovery 0.15 s" or "Smoothing: Short" what a Pump or a Gate does to the sound, nor tell a Gate from a Path. The owner approved a mockup (#95, "Grafici Movimento") that gives every device a small drawn graph of what it does, with a line that follows the song, and asked for all of it, including the graphs the mockup marked "less useful" and the new Envelope device it proposed.

## What Changes

- **Movement graphs in Compose:** every movement device card (Sweep, LFO, Pump, Gate, Path) shows a live graph under its main knob: the curve of the value over time, redrawn as soon as a knob, slider or menu changes, and a playhead that follows the song while it plays (still when stopped). Pump marks the beats; Gate shades its closed steps and a click on a step of the graph opens or closes it (the pattern changes, as with the step row); Path draws the line as written (dashed) and as the Strength knob makes it.
- **Radio Movement row:** next to each knob of the track card a mini graph (sparkline) of the same device with the playhead.
- **Graphs for every other rack device:** Low-pass and High-pass (frequency response with the cutoff and the resonance peak), Delay and Echo (taps that fade), Reverb (tail), Distortion, Saturation and Fold (transfer curve), Bit crush and Sample rate (stepped wave), Phaser (moving notches), Tremolo (volume wave), Pan (position between left and right), Vowel filter (formant peaks), FM (the FM lab's wave), Ring (product wave), and the note devices (Echo, Offset copy, Repeat notes, Random drop, Reverse, Stereo reverse, Steps) as a 16-step diagram before and after. Each follows the device's current values.
- **Module map:** an info button on the rack opens a short explainer with the two rules of the mockup ("Gate or Path?", "Pump or Gate?"), in English and Italian, and a Guide card.
- **New device Envelope (ADSR):** attack, decay, sustain and release for melodic tracks, with an ADSR graph and four sliders.
- **Out of scope:** dragging points on a graph (the Path's points stay read-only), graphs in the hardware theme's knob faces, graphs on the radio card for non-movement devices.

## Capabilities

### New Capabilities

- `app/device-graphs`: the graph of each rack device, its playhead, the Gate's clickable steps, the radio mini graphs, the module map.
- `app/envelope-device`: the `adsr` rack device, its code, its precedence over the instrument's own envelope, the validator.

### Modified Capabilities

None. The movement devices keep their code (`app/modulation-devices`, open change `sound-modulation`).

## Impact

- New `src/widgets/device-graphs.js` (models and SVG, one shared animation loop); `src/main.js` (rack cards, module map), `src/radio/track-card.js` (mini graphs), `src/song/rack.js` and `src/song/compile.js` (Envelope), `src/style.css`, `src/i18n.js`, `src/guide.js`.
- Docs: `docs/SONG-FORMAT.md`, knowledge (`sound-and-levels`, `decisions`, `checks`), DEVLOG, CHANGELOG.
- Checks: new `check:device-graphs` (no browser) and `tools/check-device-graphs.cjs` (browser); `check:code` unchanged (no song uses the Envelope).
