## 1. Spec

- [x] 1.1 Proposal, design, spec delta, tasks.

## 2. Oscilloscope panel theme

- [ ] 2.1 `.pop-panel` shared styles; `src/pop-panel.js` helper; the Oscilloscope panel on it (D1).
- [ ] 2.2 Faders in the shared rows, value from the row's `output` (D3).
- [ ] 2.3 Hardware: amber pressed buttons, amber fader, readout (D3).
- [ ] 2.4 Light: `--lt-*` tokens and the panel on them (D4).

## 3. Menu

- [ ] 3.1 `#open-menu` with a drawn icon, `#ui-menu` panel with Theme and Language rows; the segments out of the bar (D2).
- [ ] 3.2 Strings in both languages; Guide cards (settings, light theme, new menu card).
- [ ] 3.3 Phone width and the three themes.

## 4. Checks and docs

- [ ] 4.1 `tools/ui-menu.cjs` and every check that pressed the segments (D5).
- [ ] 4.2 `check-settings`: the menu; `check-oscilloscope --panel-only`: hardware fader, amber, light ground.
- [ ] 4.3 Run `check-oscilloscope --panel-only`, `check-settings`, `check-modes`, `check-light-theme`, `test-hardware-theme`, `check:guide`, `npm run build`.
- [ ] 4.4 Screenshots in `notes/header-menu/foto/`; `docs/DESIGN-SYSTEM.md`; DEVLOG.
