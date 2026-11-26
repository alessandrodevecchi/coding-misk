# Proposal

## Why

Step 5 of #95 (`sound-modulation` D16, branch `feat/95-live-knobs`) made every movement device playable by hand, but a turn is heard only from the next note: a held pad changes at its next chord. The hand's gesture is not kept either: Save keeps the last value, not the movement. The owner asked for step 6 after the live-knob tests: the knob acting inside a note, the gesture recorded as a Path, and a strudel.cc link that only carries code strudel.cc can play, while «Copia codice» stays as it is (owner, 2026-11-25).

## What Changes

- **Knob inside the note (live bus).** While the song plays in Compose or on the radio, a knob of a Sweep or an LFO moves notes already sounding, through a page-driven bus offset (`sound-modulation` D7, D15; tasks 6.2, 6.6). Untouched, the bus is 0 and the song sounds as set. Pump and Gate keep acting from the next onset.
- **Gesture recorded as a Path (Compose).** A record dot on the device card records knob moves while the song plays and saves them as the device's Path of offsets (D15, task 6.3). It plays the same in the page, in both exports and in copied code (plain Strudel path line).
- **Radio knob moves into the saved song.** The radio's `knob` commands are already kept per bar in the session; a song saved or opened in Compose from the radio may carry them as a Path in steps (open question 1).
- **`knob(n)` in the code** (task 6.5): the app writes `knob(n)` where a device has a live bus, drawn as the editor's slider widget; a hand-typed `knob(…)` in a code track works the same.
- **«Apri su strudel.cc» cleaned.** The link carries only code strudel.cc plays: app helpers, the live bus calls and `knob(n)` are replaced by their set values or left out, with one comment line saying what changed. «Copia codice» is unchanged.
- **Out of scope:** dragging Path points by hand on the graph, recording on the radio card into the radio song itself, movement devices on drums.

## Capabilities

### New Capabilities

- `app/knobs-in-note`: the live bus offset, the record dot and the recorded Path, `knob(n)`, the radio knob moves carried into a saved song.
- `app/strudel-link`: what the strudel.cc link carries and how it differs from copied code.

### Modified Capabilities

- `app/modulation-devices` (open change `sound-modulation`): tasks 6.1-6.7 move here; D7, D8 and D15 hold as written, with the changes listed in this change's design.

## Impact

- `src/sounds/` (bus driver, `ConstantSourceNode` per live device, reconnect after `reset()`), `src/song/movement.js` and `src/song/compile.js` (`.bmod` for live buses, `knob(n)`), `src/main.js` (record dot, Path from a gesture, the strudel.cc link), `src/radio/track-card.js` and `src/endless/steering.js` (radio knob inside the note, knob moves into a saved song), `src/widgets/app-widgets.js` (knob widget, if the transpiler's hook is missing), `src/i18n.js`, `src/guide.js`.
- Docs: `docs/SONG-FORMAT.md` (a Path of offsets), knowledge (`sound-and-levels`, `decisions`, `checks`), DEVLOG, CHANGELOG.
- Checks: `check:live-knobs` extended, new browser check for the bus (held note moved, Stop and Play, re-evaluation, exports), `check:code` unchanged for songs with no recorded gesture.
- Builds on the unmerged branches `feat/95-live-knobs` and `feat/95-rack-graphs`: code starts after they are in `develop`.
