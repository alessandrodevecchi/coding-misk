# Tasks

Branch `feat/95-rack-compact` from `feat/95-rack-graphs`.

## 1. Row and details

- [x] 1.1 `main` in `DEVICES` and `mainArg`; `check:device-graphs` checks every device with values has one.
- [x] 1.2 `deviceHtml`: row (switch, name, mini graph, main control, value, icons) and body (large graph, values, Path, code).
- [x] 1.3 Open state per song and track, new device opens alone, Open all / Close all.

## 2. Layout

- [x] 2.1 Empty rack on one line; smaller map.
- [x] 2.2 Phone grid with 44 px controls and order buttons in the details; hardware knob in the row.

## 3. Texts and checks

- [x] 3.1 Strings in English and Italian; Guide card.
- [x] 3.2 Adapt `tools/check-device-graphs.cjs` and `tools/check-live-knobs.cjs`; measure the rack (four devices, empty) at 1300 and 390 px in neon and hardware.
- [x] 3.3 DEVLOG, CHANGELOG, knowledge decisions; pictures in `notes/ui-analisi-2026-11-26/foto/rack-compatto-impl/`.
