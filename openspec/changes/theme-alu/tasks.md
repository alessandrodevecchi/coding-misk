## 1. Spec

- [x] 1.1 Proposal, design, spec delta, tasks.

## 2. Theme

- [x] 2.1 `alu` in `UIS`, the variant setting and `data-alu`, the ☰ panel and Settings rows, the no-flash script (D1).
- [x] 2.2 `src/theme-alu.css`: tokens for both variants, fonts (D2, D3).
- [x] 2.3 LIGHT's structural rules shared with ALU (D5).
- [x] 2.4 Controls: keys, segments, chips, sliders, toggles, menus, modules, screens, no glow (D4).
- [x] 2.5 Stage frame, player bar, ☰ panel, Oscilloscope panel, Settings, the rack.
- [x] 2.6 Code theme Alu and Automatic (D6).

## 3. Texts

- [x] 3.1 Strings in both languages; Guide card; `docs/DESIGN-SYSTEM.md`; knowledge.

## 4. Checks

- [x] 4.1 `check:alu-theme` (D7); `check-light-theme.cjs --theme alu|alu-dark`; `check-settings`; `check:code-themes`.
- [x] 4.2 Every tab, the ☰ panel, Settings, the rack, the player bar and the Oscilloscope panel at 1300 and 390 px, pictures.
- [x] 4.3 `check-modes`, `check:guide`, `npm run build`.

## 5. Two themes, phases A and B (29 November 2026)

- [x] 5.1 Spec delta: proposal, design D8-D10, spec.
- [x] 5.2 GRAFITE as a theme; Variant row, System and «Follow the system» removed; migration in `src/theme-pick.js` and the no-flash script; Settings, ☰ panel, strings, Guide, `check-settings`, `check-light-theme`.
- [x] 5.3 Phase A: the ten points, chips, labels, switches (D9).
- [x] 5.4 Phase B: screens, dot digits in the player, numbers on sections and panels (D10).
- [x] 5.5 L1, L2, L3, index and tabs, 1440 and 390 px, ALU and GRAFITE; NEON, LIGHT, HW unchanged (style dump and pictures); `check:alu-theme`, `check-light-theme --theme alu|alu-dark`, `check-settings`, `check:guide`, `check:knowledge`; `docs/DESIGN-SYSTEM.md`, DEVLOG.

## 6. Phases C, D, E (29 November 2026)

- [x] 6.1 Spec delta: proposal, design D11-D13, spec.
- [x] 6.2 Phase C: `.aknob` in `src/hardware.js`, `knobColours` in the rack, the compact row and the radio's four knobs, the phone's coloured caps (D11).
- [x] 6.3 Phase D: letters on the console keys in every theme, square keys in ALU and GRAFITE (D12).
- [x] 6.4 Phase E: knob numbers and `.knob(n)` sliders in the knobs' colours (D13).
- [x] 6.5 ALU and GRAFITE in L1, L2, L3, index and tabs, 1440 and 390 px; NEON, LIGHT, HW unchanged but the letters (style dump, console rows); `check:alu-theme`, `check-light-theme --theme alu|grafite`, `test-hardware-theme`, `check-steering`, `check-code-themes`, `check:guide`, `check:knowledge`, build; Guide, strings, `docs/DESIGN-SYSTEM.md`, DEVLOG.

## 7. Theme picker as preview tiles (29 November 2026)

- [x] 7.1 Spec delta: design D14, spec requirement.
- [x] 7.2 `src/theme-tiles.js` (tiles and swatch values), the ☰ panel and Settings → Appearance, styles in every theme.
- [x] 7.3 `check:alu-theme` compares the swatches with the tokens; `check-settings` checks the tiles (grid, rows, pressed mark, fit at 390 px).
- [x] 7.4 Pictures in the five themes at 1440 and 390 px; Guide, `docs/DESIGN-SYSTEM.md`, DEVLOG.


## 8. Corners (30 November 2026)

- [x] 8.1 Spec requirement «Square corners everywhere in ALU».
- [x] 8.2 An audit of every visible element's corners in the main views (L1-L3, 1440 and 390 px, ALU and GRAFITE); the neon tokens `--r-card` and `--r-row` set to 8 and 6 in ALU, small keys, combos and strips up to 32 px to 4.
- [x] 8.3 The other themes' computed corners compared before and after: unchanged.
- [x] 8.4 Free clips in the clips' full colour (`--alu-keyd`); «Play from this section» measured: already `--alu-keyd`.
- [x] 8.5 Phone rack switch without neon's ring; the pattern legend's «in the song» lowercase.
