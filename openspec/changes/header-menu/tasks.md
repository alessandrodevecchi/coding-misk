## 1. Spec

- [x] 1.1 Proposal, design, spec delta, tasks.

## 2. Oscilloscope panel theme

- [x] 2.1 `.pop-panel` shared styles; `src/pop-panel.js` helper; the Oscilloscope panel on it (D1).
- [x] 2.2 Faders in the panel's rows, value from the row's `output` (D3).
- [x] 2.3 Hardware: amber pressed buttons and fader in the Oscilloscope panel (the theme menu uses --a1), amber LCD readout (D3).
- [x] 2.4 Light: `--lt-*` tokens and the panel on them (D4).

## 3. Menu

- [x] 3.1 `#open-menu` with a drawn icon, `#ui-menu` panel with Theme and Language rows; the segments out of the bar (D2).
- [x] 3.2 Strings in both languages; Guide cards (settings, light theme, new menu card).
- [x] 3.3 Phone width and the three themes.

## 4. Checks and docs

- [x] 4.1 `tools/ui-menu.cjs` and every check that pressed the segments (D5).
- [x] 4.2 `check-settings`: the menu; `check-oscilloscope --panel-only`: hardware fader, amber pressed button, light ground.
- [x] 4.3 Run `check-oscilloscope --panel-only`, `check-settings`, `check-modes`, `check-light-theme`, `test-hardware-theme`, `check:guide`, `npm run build`.
- [x] 4.4 Screenshots in `notes/header-menu/foto/`; `docs/DESIGN-SYSTEM.md`; DEVLOG.
