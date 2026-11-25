# Tasks

Branch `feat/95-rack-graphs` from `feat/95-live-knobs`.

## 1. Graph module

- [x] 1.1 `src/widgets/device-graphs.js`: models for every device (time, static, steps), SVG strings, the shared animation loop, the clock, reduced motion.
- [x] 1.2 `check:device-graphs`: every device has a graph, each value changes it, the Gate's toggle, the Envelope's code, validator and precedence.

## 2. Compose

- [x] 2.1 Graph under the main knob of movement devices (the Path's fixed curve replaced), first in the card for the others; redraw on input.
- [x] 2.2 Gate steps clickable on the graph.
- [x] 2.3 Module map popover and Guide card.

## 3. Radio

- [x] 3.1 Mini graph next to each knob of the Movement row, redrawn while turning.

## 4. Envelope

- [x] 4.1 `adsr` in `DEVICES` with `types`; add menu and validator; compiler precedence and kept calls.
- [x] 4.2 `docs/SONG-FORMAT.md`, knowledge, Guide card.

## 5. Checks and docs

- [x] 5.1 `tools/check-device-graphs.cjs`: pictures in neon, light and hardware at 1300 and 400 px, the playhead moving while playing, no console error.
- [x] 5.2 Every `check:*` and the build; DEVLOG, CHANGELOG, owner checklist.
