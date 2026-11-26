# Tasks

Branch from `develop` after `feat/95-live-knobs` and `feat/95-rack-graphs` are merged. Spec on `docs/95-knobs-in-note`.
Built on `feat/95-knobs-in-note` from `feat/95-rack-graphs` (2026-11-26), owner answers: 1 yes, 2 off on every device (`REC_DOT_DEFAULT` in `src/main.js`), 3 only the comment line.

## 1. Live bus

- [x] 1.1 Bus driver in `src/sounds/`: one `ConstantSourceNode` per live bus (9 and up), offset 0 untouched, reconnected after every `reset()` (`sound-modulation` 6.2). `src/sounds/live-bus.js`: two buses per knob (`8 + n` and `58 + n`), flipped right before the evaluation that carries the released value, so the chord sounding keeps the hand's offset and the new notes read 0 (no 50 ms ramp needed); `controller.reset` wrapped to connect them again.
- [x] 1.2 Writer: `.bmod({ b: N, c, da })` for Sweep and LFO devices in the page's code only; songs without them unchanged byte for byte. Written as `.knob(n, { c, da })` (K4), only when `setLiveKnobs(true)` (the page and the grow worker); Node, `check:code` and exports never. Live only where Strudel lets a bus move the value: Sweep on `filter`/`hpf`, LFO on `filter` (on `lpdepth`, or the generic LFO's depth with a phase) and `pitch` (`vibmod`). Not live: the LFO on pan, sends and volume (superdough clamps those LFOs to their set swing, and the tremolo's depth is a gain base), Pump, Gate, Path `amount`: they keep step 5's behaviour. A knob or gesture on a filter LFO at depth 0 writes `lpdepth(0.002)` (superdough makes no LFO at 0).
- [x] 1.3 Compose knob: offset while the hand moves, value written on release (the generation flip in 1.1 in place of the ramp to 0).
- [x] 1.4 Radio Movement row: the same offset while the song plays on air, never recorded (6.6); the flip waits for the command's bar.

## 2. Gesture as a Path

- [x] 2.1 Validator: a device's `path` of offsets (D14 format, 256 points, two movement devices per track) (6.1); offsets within ±the knob's range, only on devices with a live knob, counted with the Paths in the 8 buses.
- [x] 2.2 Record dot on movement cards, recording at sixteenth resolution, thinned, saved on release; graph and clear button; the 8-path limit (6.3). The dot is the first of the card's tools (`recDotHtml`), only on devices with a live knob; the curve under the knob's graph (`knobRecHtml`). A Sweep's gesture plays as the change of the filter it makes, sampled every quarter bar.
- [x] 2.3 Hand wins over the recorded Path until released (its bus carries the hand minus the gesture).
- [x] 2.4 Radio knob moves saved as step Paths when a radio song is saved or opened in Compose (`knobMovesToPaths`).

## 3. Code

- [x] 3.1 `knob(n)` written in the page's code, drawn as a slider widget (transpiler hook, else app widget); hand-typed `knob(…)` in code tracks (6.5). The transpiler's `slider()` hook is name-bound, so `knob` uses its widget-method hook (`registerWidget('knob')`): a slider under the line, -1 to 1 of the knob's range around the set value. A hand-typed `.knob(n)` without options modulates the control just before it by ±100 %.
- [x] 3.2 Exports and copied code never drive a live bus (6.4): the render page's `.knob` is a stub, the real-time export turns the driver off.
- [x] 3.3 strudel.cc link: calls strudel.cc cannot run replaced or left out, one comment line; «Copia codice» unchanged but for the knobs commented out (`src/song/strudel-link.js`).
- [x] 3.4 Pinned strudel.cc function list and its check (`docs/strudel/strudelcc.json`, `tools/strudel-cc-list.mjs`, checked in `check:live-knobs`).

## 4. Checks and docs

- [x] 4.1 `check:live-knobs` extended: bus lines only with Sweep or LFO, `knob(n)`, recorded Path code, strudel.cc link code.
- [x] 4.2 Browser check: `tools/check-knobs-in-note.cjs` (held note moved, release, Stop and Play, re-evaluation, gesture replay, fast against real-time export, radio row, no path from the radio while playing). The cost on the 12-track radio song (design, Risks) was not measured.
- [x] 4.3 Guide cards (EN and IT), knowledge, `docs/SONG-FORMAT.md`, DEVLOG, CHANGELOG.
- [x] 4.4 Checklist items for the owner (`notes/passo6-knobs-in-note/`).
