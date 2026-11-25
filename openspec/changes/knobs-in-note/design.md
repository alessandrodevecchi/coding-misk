# Design

## Context

- Step 5 (`sound-modulation` D16) writes a knob's value into the song and re-evaluates 150 ms after the move: heard from the next note. A held pad of 4 bars changes only at its next chord.
- Strudel reads effect values at each onset. Inside a note only a modulator moves a value; the Path engine (D14) already moves held notes through a bus read with `.bmod`.
- The radio sends a `knob` command applied on the next bar, kept in the session (a listener's rack step, one value per bar).
- Today the only songs with movement devices are the example songs (`songs/examples/` 03, 07-11), the user's own edits and Decode's held notes (`.lfo` in code tracks, no rack devices). Deferring the bus cost nothing on real songs (owner, 2026-11-25).
- «Copia codice» and «Apri su strudel.cc» share one function today (`leavingCode()` in `src/main.js`): the code with the hidden part written out and the app widgets' calls commented out.

## Decisions

### K1. Live bus for Sweep and LFO (D7, D15)

- One live bus per Sweep or LFO device of the song, numbered after the Path buses (9 and up). The moved line reads it with `.bmod({ b: N, c, da })`, `da` the knob's full range of offset.
- The page drives each bus with one `ConstantSourceNode` whose offset is the hand's distance from the set value (0 untouched). Every bus is reconnected after each `controller.reset()` (Play, Stop, an evaluation that resets).
- When the hand lets go (or 400 ms after the last move, as D16), the set value is written into the song as today and the offset ramps back to 0 over 50 ms while the re-evaluated value takes over: no jump.
- Pump and Gate: no bus. Their values are read at each kick or step, so a turn already acts within a beat (D16). The Path's `amount` stays as in D16 (from the next note): its bus carries the path itself.
- A song with no Sweep or LFO has no live bus line and no `bmod`: its code is byte for byte as before.

### K2. Where the bus calls appear

- **In the page:** the evaluated code carries `knob(n)` (K4) where a device has a live bus.
- **In exports:** both exports play the set value (and a recorded Path, K3); no live bus is ever driven in an export.
- **«Copia codice»:** unchanged (owner): the code as the app shows it, with `knob(n)` commented out like the app widgets today.
- **«Apri su strudel.cc»:** cleaned (K5).

### K3. Record dot and the gesture as a Path (D7, D15)

- Each movement device card in Compose has a record dot next to its knob, off by default. With the dot on and the song playing, knob moves are recorded as offsets from the set value at sixteenth resolution, thinned (`thinPath`, 1 % of the span) and capped at 256 points.
- On release the gesture is saved on the device as `path: { points, smooth: 'linear' }` of offsets, played by the Path engine on its own bus (D14), not by the live bus. The device's card shows the recorded curve on its graph (rack-graphs), with a clear button.
- A device counts its recorded Path inside the song's limit of 8 Path buses; a recording that would pass it is refused with a note.
- A hand on a knob wins over its recorded Path until released (the live offset adds to the recorded one).
- Decode and the generator never write a gesture.

### K4. `knob(n)` (task 6.5)

- The app writes `knob(n)` in place of the device's `bmod` line when the code is shown, where `n` is the live bus. The editor draws it as the slider widget Strudel gives `slider()`; if the transpiler offers no hook for an app function, an app code widget in `src/widgets/app-widgets.js` draws the same slider.
- In a code track the user may type `knob(…)` by hand: it gets a live bus like a device.

### K5. The strudel.cc link

- The link's code is the copied code with every call strudel.cc cannot run replaced: `knob(n)` and the live `bmod` by nothing (the set value is already the base), app helpers and app widgets left out (today they are commented out), the `vox(…)`/`melody(…)` placeholder lines left out.
- The list of what strudel.cc cannot run is measured, not guessed: a check loads the strudel.cc build's function list (pinned version, the catalog's format) and compares it with what the app writes. What is missing is replaced or left out, and the first line of the link's code says so in one comment (`// coding-misk: knobs and app widgets removed for strudel.cc`).
- «Copia codice» keeps the code as it is (with commented app calls), so a user pasting it into the app again keeps everything.

### K6. Radio knob moves into a saved song (open question 1)

- The session already holds each `knob` command with its bar. When a radio song is saved or opened in Compose, each device moved on air gets a Path of offsets in steps (`smooth: 'step'`), one point per command, so the saved song plays as heard.
- Never recorded inside the radio song while it plays (D8 holds): only at save.

## Risks / Trade-offs

- A live bus per device adds one `bmod` and one connection per moved note: the cost is measured on the 12-track radio song (check-arrangement-levels) before shipping.
- `reset()` drops buses: a knob turned during a reset is lost until the next note; the check measures the gap.
- The strudel.cc build moves: the check's pinned list must be updated when strudel.cc changes.

## Open questions for the owner

1. **Radio moves into the saved song (K6):** keep the knob moves made on the radio as a Path when the song is saved or opened in Compose? Recommended: yes, in steps per bar, as heard.
2. **Record dot default:** off on every device (recommended), or on for the device under the hand?
3. **«Apri su strudel.cc»:** a toast saying what was removed each time, or only the comment line in the code (recommended: only the comment line)?

## Estimate

In agent hours, after `feat/95-live-knobs` and `feat/95-rack-graphs` are merged:

- Live bus driver, reconnect, Compose knob inside the note (K1): about 2.5.
- Record dot, Path of offsets, graph and clear, limits (K3): about 2.
- `knob(n)` and its widget (K4): about 1.
- strudel.cc link and its pinned function check (K5): about 1.5.
- Radio knob inside the note and moves into a saved song (K1, K6): about 1.5.
- Checks in Node and in the browser, guide, knowledge, docs: about 1.5.

Total about 10 hours (8.5 without K6).
