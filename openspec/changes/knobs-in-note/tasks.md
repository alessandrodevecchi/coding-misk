# Tasks

Branch from `develop` after `feat/95-live-knobs` and `feat/95-rack-graphs` are merged. Spec on `docs/95-knobs-in-note`.

## 1. Live bus

- [ ] 1.1 Bus driver in `src/sounds/`: one `ConstantSourceNode` per live bus (9 and up), offset 0 untouched, reconnected after every `reset()` (`sound-modulation` 6.2).
- [ ] 1.2 Writer: `.bmod({ b: N, c, da })` for Sweep and LFO devices in the page's code only; songs without them unchanged byte for byte.
- [ ] 1.3 Compose knob: offset while the hand moves, value written and offset back to 0 over 50 ms on release.
- [ ] 1.4 Radio Movement row: the same offset while the song plays on air, never recorded (6.6).

## 2. Gesture as a Path

- [ ] 2.1 Validator: a device's `path` of offsets (D14 format, 256 points, two movement devices per track) (6.1).
- [ ] 2.2 Record dot on movement cards, recording at sixteenth resolution, thinned, saved on release; graph and clear button; the 8-path limit (6.3).
- [ ] 2.3 Hand wins over the recorded Path until released.
- [ ] 2.4 Radio knob moves saved as step Paths when a radio song is saved or opened in Compose (if question 1 is yes).

## 3. Code

- [ ] 3.1 `knob(n)` written in the page's code, drawn as a slider widget (transpiler hook, else app widget); hand-typed `knob(…)` in code tracks (6.5).
- [ ] 3.2 Exports and copied code never drive a live bus (6.4).
- [ ] 3.3 strudel.cc link: calls strudel.cc cannot run replaced or left out, one comment line; «Copia codice» unchanged.
- [ ] 3.4 Pinned strudel.cc function list and its check.

## 4. Checks and docs

- [ ] 4.1 `check:live-knobs` extended: bus lines only with Sweep or LFO, `knob(n)`, recorded Path code, strudel.cc link code.
- [ ] 4.2 Browser check: a held note moved by the knob, Stop, Play and re-evaluation, gesture replay, fast against real-time export, radio row, no path from the radio while playing (6.7).
- [ ] 4.3 Guide cards (EN and IT), knowledge, `docs/SONG-FORMAT.md`, DEVLOG, CHANGELOG.
- [ ] 4.4 Checklist items for the owner.
