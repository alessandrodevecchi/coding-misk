## Context

Read on `develop` 839ff6c (2026-11-26).

- The top bar (`index.html`, `.bar .transport`) holds two `.langs` segments, `[data-uitheme]` and `[data-lang]` buttons, and the gear `#open-settings`. `src/main.js` wires every `[data-uitheme]` to `setUi` and every `[data-lang]` to `changeLang` at start-up, and `syncAll` sets their `aria-pressed` (verified).
- The Oscilloscope panel (`#osc-panel`, oscilloscope-smudge D8) is a `role="dialog"` box inside `.stagewrap`, opened by `#osc-btn`, closed by its Close button, Escape and a click outside. Its rows come from `oscRows` (`src/visuals/osc-controls.js`), shared with the Settings card; the sliders carry `data-no-knob`, so the hardware theme leaves them as plain range inputs (verified).
- In the light theme `.stagewrap` sets every token back to neon's (`--dk-*`), so anything inside the stage, the panel included, is dark (verified in `src/theme-light.css`).
- In hardware a pressed `.langs` button takes `color: var(--a1)`, the look's accent (pink for most looks). The hardware keys that latch (`.mode-btn`, `.pb-mode`) use amber `#ffb347` with an `#ff9a1f` glow (verified).
- `src/hardware.js` turns a range input with `data-fader="h"` into a fader (slot, fill, cap) driving the hidden input, keyboard included; the fader is inserted right after the input.

## Decisions

### D1. One panel pattern for both

A class `.pop-panel` carries what the two panels share (ground, border, radius, shadow, head with title and Close, scrolling body, one row per setting); `.osc-panel` keeps only its placement on the stage. A small helper `src/pop-panel.js` binds a button and a panel: `aria-expanded` and `aria-pressed` on the button, Close, Escape and a click outside close it and return focus to the button when closed from the keyboard. The Oscilloscope panel moves to the helper without changing its behaviour.

### D2. The menu

`#open-menu` (`.btn.icon`, drawn three-line SVG, accessible name "Theme and language") sits before the gear. Its panel `#ui-menu` is a child of the sticky `.bar`, under the bar's right edge (on a phone across the bar with 8 px sides). Body: two rows, Theme and Language, each a `.langs` segment with the same `[data-uitheme]` and `[data-lang]` buttons as before, so `setUi`, `changeLang`, `syncAll` and the no-flash script in `index.html` stay as they are. The panel stays open after a choice, so the change is seen; focus starts on the pressed theme button.

Alternative: a native `<dialog>` element. Rejected: the Oscilloscope panel is a positioned box, and the owner asked for the same pattern.

### D3. The Oscilloscope panel in hardware

`oscRows` takes a `fader` option: the stage panel passes it, so its sliders carry `data-fader="h"` and hardware shows the fader while neon and light keep the slider. The Settings card keeps plain sliders, like every other slider of the Settings page. The value is read from the row's `output` rather than the input's next element (the fader now sits between them). Inside `.pop-panel` in hardware: pressed segment buttons amber with the amber glow and pushed in, like `.mode-btn`; the fader fill amber; the value in an amber readout on a dark well; the fader cap outlined on keyboard focus.

### D4. The panels in the light theme

`:root[data-ui="light"]` stores its light tokens a second time as `--lt-*` (`--lt-a1: var(--a1)` and so on), resolved on the root with the look's light accents. `.stagewrap .osc-panel` in light sets the tokens back from `--lt-*` and `color-scheme: light`, so the panel reads like the rest of the light app on the dark stage. The menu is outside the stage and needs nothing.

### D5. Checks press the menu

`tools/ui-menu.cjs` exports `pickUi(page, ui)` and `pickLang(page, lang)`: open the menu if closed, press the button, close it. Every check that clicked `[data-uitheme]` or `[data-lang]` uses them. `check-settings` checks the menu itself (button, panel, Escape, outside click, keyboard, store, no flash on reload); `check-oscilloscope --panel-only` checks the fader in hardware, the amber pressed button and the light ground.

## Risks

- Checks outside the list given by the owner also press the segments; they move to the helper in the same change but are not all run here (slow, audio). The helper keeps their behaviour.
