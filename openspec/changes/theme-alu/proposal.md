## Why

The owner approved a fourth app theme on 26 November (`#95`), worked out in a design study: a matte light body with thin borders, no glow, square keys, small black screens and one orange accent. Working name **ALU** (from aluminium). This change is the theme alone, in CSS: the layout and the controls stay where they are, so the owner can try it on every tab. Layout and UX ideas of the study (colour-coded encoders, a screen in the player bar, numbered tabs, a key-grid console) come later, after the ongoing layout work.

## What Changes

- **A fourth theme, ALU**, next to NEON, HW and LIGHT (it: CHIARO) in the ☰ "Theme and language" panel and in Settings → Appearance. `data-ui="alu"` on `<html>`, its own file `src/theme-alu.css`, no flash on reload.
- **A light body with a dark variant.** A Variant row (Light, Dark, System) shows under the theme buttons while ALU is on; stored apart (`coding-misk-ui-alu`), so going back to ALU keeps it. `data-alu="dark"` on `<html>` for the dark variant.
- **The look of the controls** from the study's kit: square keys with a 2 px thickness that sink when pressed, pressed segments and chips in ink, thin-slot sliders with a rectangular cap, menus as light fields, lowercase monospaced labels, modules on an 8 px grid, no glow. One orange accent for what plays; red only for on air and record.
- **Screens.** The LCD-like readouts, the code panel and the stage are black screens with thin lines; a new code theme **Alu** (black ground, light text, the four role colours blue, green, white, orange) is what Automatic gives in ALU.
- **The stage, videos and exports do not change**, as in LIGHT: inside the stage the tokens go back to neon's of the look (`--dk-*`), and the stage gets a thin frame instead of a glow.
- **Guide, strings, knowledge and checks**: a Guide card in both languages, `docs/DESIGN-SYSTEM.md`, a token contrast check for ALU (both variants) and `--theme alu` / `alu-dark` in the browser theme check.

**Second step (29 November 2026, phases A and B of the review after the new layouts, `#96`)**:

- **ALU and GRAFITE are two themes.** The picker (☰ panel and Settings → Appearance) lists NEON, HW, LIGHT, ALU and GRAFITE (en GRAPHITE). The Variant row with its System choice goes, and so does the general «Follow the system» option (`coding-misk-ui-follow`): the theme is always chosen directly. A saved System variant or «Follow the system» becomes, once, the theme the system showed at that moment.
- **Phase A, ALU caught up with the new interface**: the ten broken or undressed parts of the review (stage frame and bar, hidden stage strip, resize handle, section tabs, strip and code-menu corners, the code menu's items, «on air» on the phone, states that no longer showed, neon cyan marks, the Settings search's double frame); square small chips, lowercase labels, the slide switch. The stage bar and frame are black and neutral; the section tabs look like the header's tabs, a step smaller, with their number.
- **Phase B, screens and numbers**: the stage bar, the hidden stage strip, the radio's on-air strip and the player's title line are black screens; only the player shows dot-matrix digits (the bar counter). Section views and panels carry a written number by position (01, 02…), no keys to switch views.
- Only appearance, only ALU and GRAFITE; NEON, HW and LIGHT change only in the picker.

**Third step (29 November 2026, phases C, D, E)**:

- **Phase C, coloured knobs**: in ALU and GRAFITE the compact rack row's main control and the radio's four knobs (Chaos, Energy, Complexity, Narrator, where they are today) are real knobs in the four colours, each with its number in the same colour; on a phone they stay sliders with a cap in the knob's colour. The hardware theme keeps its knobs and faders as they are.
- **Phase D, console keys**: the radio console's buttons show their shortcut key in every theme (hidden on phones and touch screens); in ALU and GRAFITE they are square keys.
- **Phase E, coloured code numbers**: in ALU and GRAFITE with the Alu code theme, the numbers the open track's coloured knobs write, and the `.knob(n)` sliders of those knobs, take the knob's colour; other numbers and sliders keep theirs.

**Fourth step (29 November 2026, theme picker)**:

- **Preview tiles instead of a row of keys**: in the ☰ panel the row of five theme keys did not wrap and cut GRAFITE. The picker in the panel and in Settings → Appearance becomes one grid of tiles, three per row, each with a swatch of that theme's colours and its name; the pressed tile has a thick border and a check mark. Layout and Language rows unchanged (design D14).

Not in scope: layout changes, knobs (only the hardware theme turns sliders into knobs), colour-coded encoders, the player screen, numbered tabs, the console as keys, a new stage render. Still later: knobs in ALU (phase C), the console as keys (D), code numbers in the knobs' colours (E), the waveform in the player (backlog).

## Capabilities

### New Capabilities

- `app/theme-alu`: the ALU app theme, its dark variant, its code theme and its checks.

### Modified Capabilities

None in `openspec/specs/`. The open changes `light-theme` and `header-menu` list three themes; this change adds the fourth beside them without changing them.

## Impact

`index.html` (fonts, no-flash script, menu row), `src/main.js` (theme list, variant), `src/settings/settings.js`, `src/theme-alu.css` (new), `src/theme-light.css` (structural rules shared with ALU), `src/code-themes/themes.js` (Alu code theme, Automatic), `src/i18n.js`, `src/guide.js`, `tools/check-alu-theme.mjs` (new), `tools/check-light-theme.cjs` and `.mjs`, `tools/check-settings.cjs`, `tools/check-code-themes.mjs`, `docs/DESIGN-SYSTEM.md`, `docs/knowledge/`.
