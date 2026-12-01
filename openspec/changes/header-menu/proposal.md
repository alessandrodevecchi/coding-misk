## Why

The owner tested the stage's Oscilloscope panel and the top bar on 26 November (`#95`):

- **The Oscilloscope panel ignores the app theme.** In the hardware theme its sliders are plain neon sliders and its pressed buttons glow in the look's pink, while the rest of the hardware app has faders and amber keys. In the light theme the whole panel stays dark neon, because it sits inside the stage, which keeps neon's tokens.
- **The top bar is crowded.** It shows the theme segment (NEON / HW / LIGHT), the language segment (IT / EN) and the gear. Theme and language are changed rarely and take most of the bar, on a phone too.

## What Changes

- **Oscilloscope panel follows the theme.** Hardware: each slider becomes the hardware horizontal fader (the one of the voices' Sound parts) with its value in an amber readout, and the segmented buttons light amber (one visual's own controls; the theme menu keeps the look's accent --a1). Light: the panel takes the light tokens (light ground, dark ink, the look's light accents) although it sits on the dark stage. Neon is unchanged. The Settings card keeps its plain sliders, like the rest of the Settings page.
- **One menu button for theme and language.** The two segments leave the top bar. A new button with a drawn three-line icon, next to the gear, opens a small panel built like the Oscilloscope panel (title, Close, Escape and a click outside close it) with two rows: Theme (NEON, HW, LIGHT) and Language (IT, EN). A choice is stored and applied at once, as today; a reload does not flash. The gear stays.
- **Guide, strings and checks.** The Guide's Settings and Light theme cards say where theme and language are now, a new card describes the menu; new strings in both languages; every browser check that pressed the old segments opens the menu through one shared helper.

Not in scope: changing the Settings page's Appearance card, a hardware look for other stage panels, new themes or languages.

## Capabilities

### New Capabilities

- `app/header-menu`: the top bar's menu button and its theme and language panel; the Oscilloscope panel's theme.

### Modified Capabilities

None in `openspec/specs/`. The open change `oscilloscope-smudge` (`stage/oscilloscope-panel`, "Panel placement") says the panel works in the three themes; this change says how it looks in each.

## Impact

`index.html` (top bar, menu panel), `src/main.js` (menu open and close, Oscilloscope panel), a shared panel helper, `src/visuals/osc-controls.js` (faders), `src/style.css` and `src/theme-light.css`, `src/i18n.js`, `src/guide.js`, `tools/` (a helper for the menu, the checks that pressed the segments), `docs/DESIGN-SYSTEM.md`.
