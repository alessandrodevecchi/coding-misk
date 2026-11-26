# Tasks

Branch `feat/95-hw-compact` from `feat/95-rack-compact`.

## 1. Layout

- [x] 1.1 H1: knob control grid, control columns of 150 px (124 px on a phone), Radio row without the column.
- [x] 1.2 Less margin and gap around knobs.
- [x] 1.3 H2: 40 px knob, smaller display and menu text on a phone.
- [x] 1.4 H3: menus on one line with an ellipsis.
- [x] 1.5 H4: player bar at 52 px, display padding.

## 2. Faders

- [x] 2.1 Volume and its end value in the track panel, Tempo in the Patterns tab as faders; the fader control's layout.

## 3. Checks and docs

- [x] 3.1 `tools/test-hardware-theme.cjs`: the Volume fader (drag, keyboard, display), a knob drag in the new layout.
- [x] 3.2 Run `test-hardware-theme`, `check-light-theme --theme hw`, `check-device-graphs`, `check-live-knobs`, `check-new-song`, `check-fm-lab`, `check-steering` (hardware part), `npm run build`.
- [x] 3.3 Measure Compose, Radio, rack, track panel and the sticky share at 1440 × 900 and 390 × 844, before and after, hardware and neon; pictures in `notes/ui-analisi-2026-11-26/foto/hw-impl/`.
- [x] 3.4 `docs/DESIGN-SYSTEM.md`, DEVLOG, CHANGELOG.
