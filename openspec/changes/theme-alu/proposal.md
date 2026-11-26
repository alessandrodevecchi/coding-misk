## Why

The owner approved a fourth app theme on 26 November (`#95`), worked out in a design study: a matte light body with thin borders, no glow, square keys, small black screens and one orange accent. Working name **ALU** (from aluminium). This change is the theme alone, in CSS: the layout and the controls stay where they are, so the owner can try it on every tab. Layout and UX ideas of the study (colour-coded encoders, a screen in the player bar, numbered tabs, a key-grid console) come later, after the ongoing layout work.

## What Changes

- **A fourth theme, ALU**, next to NEON, HW and LIGHT (it: CHIARO) in the ☰ "Theme and language" panel and in Settings → Appearance. `data-ui="alu"` on `<html>`, its own file `src/theme-alu.css`, no flash on reload.
- **A light body with a dark variant.** A Variant row (Light, Dark, System) shows under the theme buttons while ALU is on; stored apart (`coding-misk-ui-alu`), so going back to ALU keeps it. `data-alu="dark"` on `<html>` for the dark variant.
- **The look of the controls** from the study's kit: square keys with a 2 px thickness that sink when pressed, pressed segments and chips in ink, thin-slot sliders with a rectangular cap, menus as light fields, lowercase monospaced labels, modules on an 8 px grid, no glow. One orange accent for what plays; red only for on air and record.
- **Screens.** The LCD-like readouts, the code panel and the stage are black screens with thin lines; a new code theme **Alu** (black ground, light text, the four role colours blue, green, white, orange) is what Automatic gives in ALU.
- **The stage, videos and exports do not change**, as in LIGHT: inside the stage the tokens go back to neon's of the look (`--dk-*`), and the stage gets a thin frame instead of a glow.
- **Guide, strings, knowledge and checks**: a Guide card in both languages, `docs/DESIGN-SYSTEM.md`, a token contrast check for ALU (both variants) and `--theme alu` / `alu-dark` in the browser theme check.

Not in scope: layout changes, knobs (only the hardware theme turns sliders into knobs), colour-coded encoders, the player screen, numbered tabs, the console as keys, a new stage render.

## Capabilities

### New Capabilities

- `app/theme-alu`: the ALU app theme, its dark variant, its code theme and its checks.

### Modified Capabilities

None in `openspec/specs/`. The open changes `light-theme` and `header-menu` list three themes; this change adds the fourth beside them without changing them.

## Impact

`index.html` (fonts, no-flash script, menu row), `src/main.js` (theme list, variant), `src/settings/settings.js`, `src/theme-alu.css` (new), `src/theme-light.css` (structural rules shared with ALU), `src/code-themes/themes.js` (Alu code theme, Automatic), `src/i18n.js`, `src/guide.js`, `tools/check-alu-theme.mjs` (new), `tools/check-light-theme.cjs` and `.mjs`, `tools/check-settings.cjs`, `tools/check-code-themes.mjs`, `docs/DESIGN-SYSTEM.md`, `docs/knowledge/`.
